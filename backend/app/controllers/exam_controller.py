from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.dto.exam_dto import CreateExamDto, SubmitExamDto
from app.dto.pagination_dto import PaginationQueryDto
from app.services import exam_service, auth_service
from app.repositories import user_repo
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

exam_api = Blueprint('exam_api', __name__, url_prefix='/api/exams')


@exam_api.route('', methods=['GET'])
@jwt_required(optional=True)
def get_exams():
    raw_id = get_jwt_identity()
    current_user = user_repo.get_by_id(int(raw_id)) if raw_id else None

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
    raw_id = get_jwt_identity()
    current_user = user_repo.get_by_id(int(raw_id)) if raw_id else None
    is_admin = current_user and current_user.role in ['admin', 'teacher']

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
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    result = exam_service.create_exam(data, user_id)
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
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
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
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    result = exam_service.generate_exam_by_count(data, user_id)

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


@exam_api.route('/<int:exam_id>/share', methods=['POST'])
@role_required('admin', 'teacher')
def share_exam(exam_id):
    """Giáo viên chia sẻ đề thi Private tới danh sách email học sinh"""
    data = request.get_json() or {}
    emails = data.get('emails') or data.get('shared_emails') or []
    added = exam_service.share_exam_with_emails(exam_id, emails)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã chia sẻ quyền làm bài thi cho {len(added)} email học sinh thành công.',
        data={'shared_emails': added},
        status_code=200
    )


@exam_api.route('/<int:exam_id>/share', methods=['DELETE'])
@role_required('admin', 'teacher')
def remove_share_email(exam_id):
    """Xóa một email học sinh khỏi danh sách chia sẻ Private"""
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    data = request.get_json() or {}
    email = data.get('email', '').strip()
    updated_emails = exam_service.remove_shared_email(exam_id, email, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã xóa email {email} khỏi quyền truy cập đề thi.',
        data={'shared_emails': updated_emails},
        status_code=200
    )


@exam_api.route('/<int:exam_id>/visibility', methods=['PATCH'])
@role_required('admin', 'teacher')
def change_visibility(exam_id):
    """Chuyển đổi trạng thái Public hoặc Private cho đề thi"""
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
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
    exam_service.delete_exam(exam_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa đề thi thành công.',
        status_code=200
    )


@exam_api.route('/<int:exam_id>/toggle-publish', methods=['PATCH'])
@role_required('admin', 'teacher')
def toggle_publish(exam_id):
    result = exam_service.toggle_publish_exam(exam_id)
    status_str = "xuất bản" if result['is_public'] else "ẩn"
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã {status_str} đề thi thành công.',
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/start', methods=['POST'])
@jwt_required()
def start_exam(exam_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    result = exam_service.start_exam(exam_id, user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Bắt đầu làm bài.',
        data=result,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/my-submission', methods=['GET'])
@jwt_required()
def get_my_submission(exam_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    from app.models.assignment_model import Submission
    sub = Submission.query.filter_by(exam_id=exam_id, student_id=user_id).order_by(Submission.id.desc()).first()
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy bài làm gần nhất thành công.',
        data=sub.to_dict() if sub else None,
        status_code=200
    )


@exam_api.route('/<int:exam_id>/submit', methods=['POST'])
@jwt_required()
def submit_exam(exam_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    validated_data = SubmitExamDto().load(data)
    result = exam_service.submit_exam(
        exam_id,
        user_id,
        validated_data.get('answers', {}),
        file_url=validated_data.get('file_url')
    )
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Nộp bài thi thành công!',
        data=result,
        status_code=200
    )
