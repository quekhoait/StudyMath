import base64
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from app.services import ai_service, cloudinary_service
from app.services.gemini_service import GeminiService
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

ai_api = Blueprint('ai_api', __name__, url_prefix='/api/ai')


@ai_api.route('/chat', methods=['POST'])
@role_required('student', 'teacher', 'admin')
def ai_chat():
    """
    Hỏi đáp, hướng dẫn giải Toán THCS tương tác trực tiếp với MathBot AI (Gemini).
    """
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
        gemini = GeminiService()
        reply = gemini.tutor_math(message, mode=mode, history=history)
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Gia sư AI phản hồi thành công.',
            data={
                'role': 'assistant',
                'content': reply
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
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    query = data.get('query', '').strip()
    grade = data.get('grade', 9)

    result = ai_service.extract_questions_with_ai(query, int(grade), user_id)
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
        file_bytes = file.read()
        pdf_base64 = base64.b64encode(file_bytes).decode('utf-8')
        raw_file = file
    else:
        body = request.get_json(silent=True) or {}
        pdf_base64 = body.get('pdf_base64') or body.get('pdf_data')
        existing_pdf_url = body.get('pdf_url')
        if existing_pdf_url and str(existing_pdf_url).startswith('http'):
            pdf_url = existing_pdf_url

    if not pdf_base64:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng cung cấp file PDF hoặc dữ liệu base64 của đề thi.',
            status_code=400
        )

    try:
        gemini = GeminiService()
        parsed_exam = gemini.scan_pdf_exam(pdf_base64)

        # Upload tài liệu lên Cloudinary nếu chưa có URL
        if not pdf_url:
            try:
                if raw_file:
                    raw_file.seek(0)
                    pdf_url = cloudinary_service.upload_file(raw_file, resource_type='raw', folder='studymath/exams')
                elif pdf_base64:
                    raw_data_uri = pdf_base64 if pdf_base64.startswith('data:') else f'data:application/pdf;base64,{pdf_base64}'
                    pdf_url = cloudinary_service.upload_file(raw_data_uri, resource_type='raw', folder='studymath/exams')
            except Exception:
                pdf_url = existing_pdf_url

        parsed_exam['pdf_url'] = pdf_url

        mcq_count = len(parsed_exam.get('mcq_questions', []))
        essay_count = len(parsed_exam.get('essay_questions', []))

        return NewPackage(
            status=StatusResponse.SUCCESS,
            message=f'AI đã quét và soạn xong đề thi: {mcq_count} câu trắc nghiệm & {essay_count} câu tự luận!',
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
    data = request.get_json(silent=True) or {}
    text = data.get('text', '').strip()
    if not text:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Vui lòng cung cấp nội dung văn bản hoặc công thức cần sửa.',
            status_code=400
        )

    try:
        gemini = GeminiService()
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
