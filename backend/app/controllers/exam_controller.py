from flask import Blueprint, request
from flask_jwt_extended import jwt_required
from app.dto.exam_dto import CreateExamDto, SubmitExamDto
from app.dto.pagination_dto import PaginationQueryDto
from app.services import exam_service
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

exam_api = Blueprint('exam_api', __name__, url_prefix='/api/exams')


@exam_api.route('', methods=['GET'])
@jwt_required(optional=True)
def get_exams():
    current_user = get_current_user(optional=True)

    query_params = request.args.to_dict()
    validated_params = PaginationQueryDto().load(query_params)
    result = exam_service.get_exams(validated_params, current_user=current_user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách đề thi thành công.',
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>', methods=['GET'])
@jwt_required(optional=True)
def get_exam_detail(exam_id):
    current_user = get_current_user(optional=True)
    is_admin = bool(current_user and current_user.role == 'admin')

    result = exam_service.get_exam_detail(exam_id, is_admin=is_admin, current_user=current_user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy chi tiết đề thi thành công.',
        data=result,
        status_code=200
    )


@exam_api.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_exam():
    user = get_current_user()
    data = request.get_json() or {}
    result = exam_service.create_exam(data, user.id)
    msg = 'Đã tạo đề thi thành công!'
    if result.get('status') == 'pending_review':
        msg = 'Đề thi công khai đã được gửi lên hệ thống và đang chờ Quản trị viên duyệt.'
    elif result.get('status') == 'private':
        msg = 'Đã tạo đề thi Riêng tư (Private) và phân quyền cho học sinh thành công!'

    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=msg,
        data=result,
        status_code=201
    )


@exam_api.route('/<int:exam_id>', methods=['PUT'])
@role_required('admin', 'teacher')
def update_exam(exam_id):
    user = get_current_user()
    data = request.get_json() or {}
    result = exam_service.update_exam(exam_id, data, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã cập nhật đề thi thành công!',
        data=result,
        status_code=200
    )


@exam_api.route('/generate', methods=['POST'])
@role_required('admin', 'teacher')
def generate_exam():
    """Tự động tạo đề thi gồm N câu hỏi từ ngân hàng đề"""
    user = get_current_user()
    data = request.get_json() or {}
    result = exam_service.generate_exam_by_count(data, user.id)

    msg = f'Đã tự động tạo đề thi thành công gồm {result["questions_count"]} câu hỏi!'
    if result.get('status') == 'pending_review':
        msg += ' (Đề đang chờ Quản trị viên duyệt công khai)'
    elif result.get('status') == 'private':
        msg += ' (Chế độ Riêng tư đã chia sẻ cho học sinh)'

    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=msg,
        data=result,
        status_code=201
    )


@exam_api.route('/<int:exam_id>/approve', methods=['PATCH'])
@role_required('admin')
def approve_exam(exam_id):
    """Admin duyệt đề thi công khai từ giáo viên"""
    result = exam_service.approve_exam(exam_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã duyệt xuất bản đề thi "{result["title"]}" lên cộng đồng học tập!',
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/reject', methods=['PATCH'])
@role_required('admin')
def reject_exam(exam_id):
    """Admin từ chối đề thi công khai"""
    data = request.get_json() or {}
    result = exam_service.reject_exam(exam_id, reason=data.get('reason', ''))
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã từ chối duyệt đề thi "{result["title"]}".',
        data=result,
        status_code=200
    )


@exam_api.route('/shared-direct', methods=['GET'])
@role_required('admin', 'teacher')
def get_shared_exams_direct():
    """Lấy danh sách các đề thi được giáo viên chia sẻ trực tiếp cho học sinh kèm thông tin chi tiết"""
    user = get_current_user()
    result = exam_service.get_shared_exams_with_students(user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách đề thi đã chia sẻ thành công.',
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/share', methods=['POST'])
@role_required('admin', 'teacher')
def share_exam(exam_id):
    """Giáo viên chia sẻ đề thi Private tới danh sách email học sinh"""
    user = get_current_user()
    data = request.get_json() or {}
    emails = data.get('emails') or data.get('shared_emails') or []
    added = exam_service.share_exam_with_emails(exam_id, emails, current_user=user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã cập nhật danh sách chia sẻ quyền làm bài thi thành công.',
        data={'shared_emails': added},
        status_code=200
    )


@exam_api.route('/<int:exam_id>/share', methods=['DELETE'])
@role_required('admin', 'teacher')
def remove_share_email(exam_id):
    """Xóa một email học sinh khỏi danh sách chia sẻ Private"""
    user = get_current_user()
    data = request.get_json() or {}
    email = data.get('email', '').strip()
    updated_emails = exam_service.remove_shared_email(exam_id, email, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã gỡ chia sẻ riêng cho {email}.',
        data={'shared_emails': updated_emails},
        status_code=200
    )


@exam_api.route('/<int:exam_id>/visibility', methods=['PATCH'])
@role_required('admin', 'teacher')
def change_visibility(exam_id):
    """Chuyển đổi trạng thái Public hoặc Private cho đề thi"""
    user = get_current_user()
    data = request.get_json() or {}
    visibility = data.get('visibility', 'public')
    result = exam_service.change_exam_visibility(exam_id, visibility, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã cập nhật chế độ hiển thị đề thi thành công.',
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def delete_exam(exam_id):
    user = get_current_user()
    exam_service.delete_exam(exam_id, current_user=user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa đề thi thành công.',
        status_code=200
    )


@exam_api.route('/<int:exam_id>/toggle-publish', methods=['PATCH'])
@role_required('admin', 'teacher')
def toggle_publish(exam_id):
    user = get_current_user()
    result = exam_service.toggle_publish_exam(exam_id, current_user=user)
    if result.get('status') == 'pending_review':
        msg = 'Đã gửi yêu cầu xuất bản công khai chờ Quản trị viên duyệt.'
    else:
        status_str = "xuất bản" if result['is_public'] else "chuyển về riêng tư"
        msg = f'Đã {status_str} đề thi thành công.'
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=msg,
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/start', methods=['POST'])
@role_required('student', 'teacher', 'admin')
def start_exam(exam_id):
    user = get_current_user()
    result = exam_service.start_exam(exam_id, user.id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Bắt đầu làm bài.',
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/history/<int:submission_id>', methods=['GET'])
@role_required('student')
def get_shared_attempt(exam_id, submission_id):
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã tải bài làm.',
        data=exam_service.get_shared_attempt(exam_id, submission_id, get_current_user()),
        status_code=200
    )


@exam_api.route('/<int:exam_id>/my-submission', methods=['GET'])
@role_required('student', 'teacher', 'admin')
def get_my_submission(exam_id):
    user = get_current_user()
    from app.models.assignment_model import Submission
    sub = Submission.query.filter_by(exam_id=exam_id, student_id=user.id).order_by(Submission.id.desc()).first()
    if sub and user.role == 'student' and sub.results_hidden:
        sub = None
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy bài làm gần nhất thành công.',
        data=sub.to_dict() if sub else None,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/submit', methods=['POST'])
@role_required('student', 'teacher', 'admin')
def submit_exam(exam_id):
    user = get_current_user()
    data = request.get_json() or {}
    validated_data = SubmitExamDto().load(data)
    result = exam_service.submit_exam(
        exam_id,
        user.id,
        validated_data.get('answers', {}),
        file_url=validated_data.get('file_url')
    )
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Nộp bài thi thành công!',
        data=result,
        status_code=200
    )
