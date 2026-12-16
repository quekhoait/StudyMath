import base64
import ipaddress
import socket
from urllib.parse import urlparse
from flask import Blueprint, request
from app.services import ai_service, cloudinary_service
from app.services.gemini_service import GeminiService, PDF_SECTION_TYPES
from app.utils.exception import AppException
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

ai_api = Blueprint('ai_api', __name__, url_prefix='/api/ai')
MAX_PDF_BYTES = 25 * 1024 * 1024  # 25MB


def _get_current_user_ai_config():
    user = get_current_user()
    if not user:
        return None, 'gemini'
    provider = user.selected_ai_provider
    raw_key = user.groq_api_key if provider == 'groq' else user.gemini_api_key
    if raw_key and raw_key.strip():
        return raw_key.strip(), provider
    return None, provider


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
    data = request.get_json(silent=True) or {}
    api_key, provider = _get_current_user_ai_config()
    if not api_key:
        provider_label = 'Groq' if provider == 'groq' else 'Google Gemini'
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Bạn chưa cấu hình API Key cho {provider_label}. Vui lòng cập nhật trong trang Hồ sơ.',
            data={'requires_api_key': True, 'provider': provider},
            status_code=400
        )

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
        gemini = GeminiService(api_key=api_key, provider=provider)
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
    except AppException:
        raise
    except Exception:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không thể trao đổi với gia sư AI. Vui lòng thử lại.',
            status_code=500
        )


@ai_api.route('/extract', methods=['POST'])
@role_required('admin', 'teacher')
def extract_questions():
    data = request.get_json() or {}
    api_key, provider = _get_current_user_ai_config()
    if not api_key:
        provider_label = 'Groq' if provider == 'groq' else 'Google Gemini'
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Bạn chưa cấu hình API Key cho {provider_label}. Vui lòng cập nhật trong trang Hồ sơ.',
            data={'requires_api_key': True, 'provider': provider},
            status_code=400
        )

    user = get_current_user()
    query = data.get('query', '').strip()
    grade = data.get('grade', 9)
    question_type = data.get('question_type', 'single')
    if question_type not in ('single', 'true_false_group', 'short_answer'):
        raise AppException('Dạng câu hỏi AI không hợp lệ.')

    result = ai_service.extract_questions_with_ai(
        query, int(grade), user.id, api_key=api_key, provider=provider, question_type=question_type
    )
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
    api_key, provider = _get_current_user_ai_config()
    if not api_key:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Bạn chưa cấu hình API Key cho mô hình AI đang chọn. Vui lòng cập nhật trong trang Hồ sơ.',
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

    body = request.get_json(silent=True) or {}
    mode = request.form.get('mode') or body.get('mode', 'all')
    save_pdf_to_cloud = (request.form.get('save_pdf_to_cloud') or body.get('save_pdf_to_cloud')) in ['true', True, '1']
    section_types = ()
    if mode == 'sections':
        selected = request.form.getlist('section_types') if raw_file is not None else body.get('section_types', [])
        if not isinstance(selected, list) or any(item not in PDF_SECTION_TYPES for item in selected):
            raise AppException('Dạng câu hỏi dùng để quét PDF không hợp lệ.', status_code=400)
        section_types = tuple(dict.fromkeys(selected))

    try:
        gemini = GeminiService(api_key=api_key, provider=provider)
        if mode == 'sections':
            parsed_exam = gemini.scan_pdf_exam(pdf_base64, mode=mode, section_types=section_types)
        else:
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

        if mode == 'sections':
            msg = f'Đã trích xuất {mcq_count + essay_count} câu hỏi từ PDF.'
        elif mode == 'mcq':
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
    except AppException:
        raise
    except Exception:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không thể phân tích file PDF. Vui lòng thử lại.',
            status_code=500
        )


@ai_api.route('/format-math', methods=['POST'])
@role_required('admin', 'teacher')
def format_math():
    """
    Sử dụng AI Gemini để nhận diện và sửa các công thức toán học bị vỡ, xáo trộn
    do copy-paste từ PDF/Word, chuyển thành định dạng LaTeX KaTeX ($...$).
    """
    data = request.get_json(silent=True) or {}
    api_key, provider = _get_current_user_ai_config()
    if not api_key:
        provider_label = 'Groq' if provider == 'groq' else 'Google Gemini'
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Bạn chưa cấu hình API Key cho {provider_label}.',
            data={'requires_api_key': True, 'provider': provider},
            status_code=400
        )

    text = data.get('text', '').strip()
    if not text:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng cung cấp nội dung văn bản hoặc công thức cần sửa.',
            status_code=400
        )

    try:
        gemini = GeminiService(api_key=api_key, provider=provider)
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
    except AppException:
        raise
    except Exception:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không thể chuẩn hóa công thức. Vui lòng thử lại.',
            status_code=500
        )


@ai_api.route('/generate-geometry', methods=['POST'])
@role_required('admin', 'teacher', 'student')
def generate_geometry():
    """
    Phân tích mô tả hình học tiếng Việt bằng Gemini API để trả về cấu hình hình vẽ 2D/3D.
    """
    data = request.get_json(silent=True) or {}
    api_key, provider = _get_current_user_ai_config()
    if not api_key:
        provider_label = 'Groq' if provider == 'groq' else 'Google Gemini'
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Bạn chưa cấu hình API Key cho {provider_label}.',
            data={'requires_api_key': True, 'provider': provider},
            status_code=400
        )

    description = (data.get('description') or '').strip()
    if not description:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng nhập mô tả hình cần vẽ.',
            status_code=400
        )

    try:
        gemini = GeminiService(api_key=api_key, provider=provider)
        spec = gemini.generate_geometry_spec(description)
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Đã phân tích mô tả hình học thành công.',
            data=spec,
            status_code=200
        )
    except AppException:
        raise
    except Exception:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không thể phân tích mô tả hình học. Vui lòng thử lại.',
            status_code=500
        )


@ai_api.route('/generate-3d-scene', methods=['POST'])
@role_required('admin', 'teacher', 'student')
def generate_3d_scene():
    """
    Tạo mô hình hình học không gian 3D tương tác thực tế từ mô tả bằng Gemini AI.
    """
    data = request.get_json(silent=True) or {}
    api_key, provider = _get_current_user_ai_config()
    if not api_key:
        provider_label = 'Groq' if provider == 'groq' else 'Google Gemini'
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Bạn chưa cấu hình API Key cho {provider_label}.',
            data={'requires_api_key': True, 'provider': provider},
            status_code=400
        )

    description = (data.get('description') or '').strip()
    if not description:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng nhập mô tả hình không gian 3D cần dựng.',
            status_code=400
        )

    try:
        gemini = GeminiService(api_key=api_key, provider=provider)
        scene = gemini.generate_3d_scene(description)
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Đã dựng mô hình không gian 3D thành công!',
            data=scene,
            status_code=200
        )
    except AppException:
        raise
    except Exception:
        import traceback
        traceback.print_exc()
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không thể dựng mô hình 3D bằng AI. Vui lòng thử lại.',
            status_code=500
        )
