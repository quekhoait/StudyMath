import base64
import ipaddress
import socket
from urllib.parse import urlparse
from flask import Blueprint, request
from app.services import ai_service, cloudinary_service
from app.services.gemini_service import GeminiService
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

ai_api = Blueprint('ai_api', __name__, url_prefix='/api/ai')
MAX_PDF_BYTES = 25 * 1024 * 1024  # 25MB


def _get_current_user_api_key():
    user = get_current_user()
    if user and user.gemini_api_key and user.gemini_api_key.strip():
        return user.gemini_api_key.strip()
    return None


def _is_safe_external_pdf_url(url: str) -> bool:
    """Chống lỗ hổng SSRF: Chỉ cho phép tải PDF qua HTTPS từ địa chỉ IP public hợp lệ."""
    try:
        parsed = urlparse(url)
        if parsed.scheme != 'https' or not parsed.hostname:
            return False
        hostname = parsed.hostname.lower()
        if hostname in ('localhost', '127.0.0.1', '0.0.0.0', '::1'):
            return False
        addr_infos = socket.getaddrinfo(hostname, 443)
        for info in addr_infos:
            ip_obj = ipaddress.ip_address(info[4][0])
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_multicast
                or ip_obj.is_reserved
            ):
                return False
        return True
    except Exception:
        return False


@ai_api.route('/chat', methods=['POST'])
@role_required('student', 'teacher', 'admin')
def ai_chat():
    """
    Hỏi đáp, hướng dẫn giải Toán THCS tương tác trực tiếp với MathBot AI (Gemini).
    """
    api_key = _get_current_user_api_key()
    if not api_key:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Bạn chưa cấu hình Gemini API Key. Vui lòng cập nhật API Key trong trang Cá nhân (Profile) để sử dụng trợ lý AI.',
            data={'requires_api_key': True},
            status_code=400
        )

    data = request.get_json(silent=True) or {}
    message = data.get('message', '').strip()
    mode = data.get('mode', 'guide')
    history = data.get('history', [])

    if not message:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng nhập câu hỏi hoặc bài toán cho MathBot.',
            status_code=400
        )

    try:
        gemini = GeminiService(api_key=api_key)
        reply = gemini.tutor_math(message, mode=mode, history=history)
        streak_data = None
        try:
            user = get_current_user()
            if user:
                from app.services import streak_service
                streak_data = streak_service.record_study_activity(user.id, activity_type='ai_chat')
        except Exception:
            pass
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Gia sư AI phản hồi thành công.',
            data={
                'role': 'assistant',
                'content': reply,
                'streak': streak_data,
            },
            status_code=200
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Lỗi khi trao đổi với AI: {str(e)}',
            status_code=500
        )


@ai_api.route('/extract', methods=['POST'])
@role_required('admin', 'teacher')
def extract_questions():
    api_key = _get_current_user_api_key()
    if not api_key:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Bạn chưa cấu hình Gemini API Key. Vui lòng cập nhật API Key trong trang Cá nhân (Profile) để sử dụng tính năng cào dữ liệu AI.',
            data={'requires_api_key': True},
            status_code=400
        )

    user = get_current_user()
    data = request.get_json() or {}
    query = data.get('query', '').strip()
    grade = data.get('grade', 9)

    result = ai_service.extract_questions_with_ai(query, int(grade), user.id, api_key=api_key)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Trợ lý AI đã trích xuất thành công {result["count"]} câu hỏi!',
        data=result,
        status_code=200
    )


@ai_api.route('/scan-pdf', methods=['POST'])
@role_required('admin', 'teacher')
def scan_pdf_exam():
    """
    Quét tài liệu PDF đề thi bằng Gemini 2.5 Flash để soạn đề gồm cả Trắc nghiệm & Tự luận.
    Đồng thời tự động lưu trữ file PDF lên Cloudinary để làm tài liệu đính kèm đề thi.
    """
    api_key = _get_current_user_api_key()
    if not api_key:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Bạn chưa cấu hình Gemini API Key. Vui lòng cập nhật API Key trong trang Cá nhân (Profile) để sử dụng tính năng quét đề AI.',
            data={'requires_api_key': True},
            status_code=400
        )

    pdf_base64 = None
    pdf_url = None

    raw_file = None
    existing_pdf_url = None

    if 'file' in request.files:
        file = request.files['file']
        if not file.filename:
            return NewPackage(
                status=StatusResponse.ERROR,
                message='Vui lòng chọn file PDF hợp lệ.',
                status_code=400
            )
        file_bytes = file.read(MAX_PDF_BYTES + 1)
        if len(file_bytes) > MAX_PDF_BYTES:
            return NewPackage(
                status=StatusResponse.ERROR,
                message='Dung lượng file PDF không được vượt quá 25MB.',
                status_code=400
            )
        pdf_base64 = base64.b64encode(file_bytes).decode('utf-8')
        raw_file = file
    else:
        body = request.get_json(silent=True) or {}
        pdf_base64 = body.get('pdf_base64') or body.get('pdf_data')
        existing_pdf_url = body.get('pdf_url')
        if existing_pdf_url and str(existing_pdf_url).startswith('http'):
            if not _is_safe_external_pdf_url(str(existing_pdf_url)):
                return NewPackage(
                    status=StatusResponse.ERROR,
                    message='Liên kết file PDF không hợp lệ hoặc không an toàn (chỉ hỗ trợ HTTPS công khai).',
                    status_code=400
                )
            pdf_url = existing_pdf_url
            if not pdf_base64:
                try:
                    import urllib.request
                    with urllib.request.urlopen(existing_pdf_url, timeout=20) as url_resp:
                        url_bytes = url_resp.read(MAX_PDF_BYTES + 1)
                        if len(url_bytes) > MAX_PDF_BYTES:
                            return NewPackage(
                                status=StatusResponse.ERROR,
                                message='Dung lượng file PDF từ liên kết vượt quá giới hạn 25MB.',
                                status_code=400
                            )
                        pdf_base64 = base64.b64encode(url_bytes).decode('utf-8')
                except Exception:
                    return NewPackage(
                        status=StatusResponse.ERROR,
                        message='Không thể tải dữ liệu file PDF từ liên kết được cung cấp.',
                        status_code=400
                    )

    if not pdf_base64:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng cung cấp file PDF hoặc dữ liệu base64 của đề thi.',
            status_code=400
        )

    mode = request.form.get('mode') or (request.get_json(silent=True) or {}).get('mode', 'all')
    save_pdf_to_cloud = (request.form.get('save_pdf_to_cloud') or (request.get_json(silent=True) or {}).get('save_pdf_to_cloud')) in ['true', True, '1']

    try:
        gemini = GeminiService(api_key=api_key)
        parsed_exam = gemini.scan_pdf_exam(pdf_base64, mode=mode)

        # Chỉ lưu file PDF lên Cloudinary nếu người dùng yêu cầu rõ ràng (chế độ Chỉ file PDF)
        # Các hình thức tạo đề Trắc nghiệm / Tự luận chỉ đọc tạm file và trích xuất câu hỏi, không lưu PDF lên cloud
        if save_pdf_to_cloud and not pdf_url:
            try:
                if raw_file:
                    raw_file.seek(0)
                    pdf_url = cloudinary_service.upload_file(raw_file, resource_type='raw', folder='studymath/exams')
                elif pdf_base64:
                    raw_data_uri = pdf_base64 if pdf_base64.startswith('data:') else f'data:application/pdf;base64,{pdf_base64}'
                    pdf_url = cloudinary_service.upload_file(raw_data_uri, resource_type='raw', folder='studymath/exams')
            except Exception:
                pdf_url = existing_pdf_url
        else:
            pdf_url = None

        parsed_exam['pdf_url'] = pdf_url

        mcq_count = len(parsed_exam.get('mcq_questions', []))
        essay_count = len(parsed_exam.get('essay_questions', []))

        if mode == 'mcq':
            msg = f'AI đã quét và trích xuất thành công {mcq_count} câu trắc nghiệm!'
        elif mode == 'essay':
            msg = f'AI đã quét và trích xuất thành công {essay_count} câu tự luận!'
        else:
            msg = f'AI đã quét và soạn xong đề thi: {mcq_count} câu trắc nghiệm & {essay_count} câu tự luận!'

        return NewPackage(
            status=StatusResponse.SUCCESS,
            message=msg,
            data=parsed_exam,
            status_code=200
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Không thể phân tích file PDF: {str(e)}',
            status_code=500
        )


@ai_api.route('/format-math', methods=['POST'])
@role_required('admin', 'teacher')
def format_math():
    """
    Sử dụng AI Gemini để nhận diện và sửa các công thức toán học bị vỡ, xáo trộn
    do copy-paste từ PDF/Word, chuyển thành định dạng LaTeX KaTeX ($...$).
    """
    api_key = _get_current_user_api_key()
    if not api_key:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Bạn chưa cấu hình Gemini API Key. Vui lòng cập nhật API Key trong trang Cá nhân (Profile) để sử dụng AI sửa công thức.',
            data={'requires_api_key': True},
            status_code=400
        )

    data = request.get_json(silent=True) or {}
    text = data.get('text', '').strip()
    if not text:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng cung cấp nội dung văn bản hoặc công thức cần sửa.',
            status_code=400
        )

    try:
        gemini = GeminiService(api_key=api_key)
        formatted = gemini.format_math_text(text)
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Đã chuẩn hóa công thức Toán sang định dạng LaTeX thành công!',
            data={
                'original': text,
                'formatted': formatted
            },
            status_code=200
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Lỗi khi chuẩn hóa công thức: {str(e)}',
            status_code=500
        )


@ai_api.route('/generate-geometry', methods=['POST'])
@role_required('admin', 'teacher', 'student')
def generate_geometry():
    """
    Phân tích mô tả hình học tiếng Việt bằng Gemini API để trả về cấu hình hình vẽ 2D/3D.
    """
    api_key = _get_current_user_api_key()
    if not api_key:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Bạn chưa cấu hình Gemini API Key. Vui lòng cập nhật API Key để sử dụng tính năng vẽ hình AI.',
            data={'requires_api_key': True},
            status_code=400
        )

    data = request.get_json(silent=True) or {}
    description = (data.get('description') or '').strip()
    if not description:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng nhập mô tả hình cần vẽ.',
            status_code=400
        )

    try:
        gemini = GeminiService(api_key=api_key)
        spec = gemini.generate_geometry_spec(description)
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Đã phân tích mô tả hình học thành công.',
            data=spec,
            status_code=200
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Lỗi khi phân tích hình học bằng AI: {str(e)}',
            status_code=500
        )


@ai_api.route('/generate-3d-scene', methods=['POST'])
@role_required('admin', 'teacher', 'student')
def generate_3d_scene():
    """
    Tạo mô hình hình học không gian 3D tương tác thực tế từ mô tả bằng Gemini AI.
    """
    api_key = _get_current_user_api_key()
    if not api_key:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Bạn chưa cấu hình Gemini API Key. Vui lòng cập nhật API Key trong Hồ sơ để dùng tính năng AI tạo hình 3D.',
            data={'requires_api_key': True},
            status_code=400
        )

    data = request.get_json(silent=True) or {}
    description = (data.get('description') or '').strip()
    if not description:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng nhập mô tả hình không gian 3D cần dựng.',
            status_code=400
        )

    try:
        gemini = GeminiService(api_key=api_key)
        scene = gemini.generate_3d_scene(description)
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Đã dựng mô hình không gian 3D thành công!',
            data=scene,
            status_code=200
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Lỗi khi dựng mô hình 3D bằng AI: {str(e)}',
            status_code=500
        )
