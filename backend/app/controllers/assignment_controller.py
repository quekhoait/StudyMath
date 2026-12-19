from flask import Blueprint, request
from app.dto.assignment_dto import CreateAssignmentDto, SubmitAssignmentDto, GradeSubmissionDto
from app.services import assignment_service
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

assignment_api = Blueprint('assignment_api', __name__, url_prefix='/api/assignments')


@assignment_api.route('', methods=['GET'])
@role_required('admin', 'teacher', 'student')
def get_assignments():
    user = get_current_user()
    view = request.args.get('view')
    if view == 'summary' and user.role == 'student':
        result = assignment_service.get_student_assignment_summary(user.id)
    elif view == 'cards' and user.role == 'student':
        result = assignment_service.get_student_assignment_cards(user.id)
    else:
        result = assignment_service.get_assignments(user.id, cards=view == 'cards')
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách bài tập thành công.',
        data=result,
        status_code=200
    )


@assignment_api.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_assignment():
    user = get_current_user()
    data = request.get_json() or {}
    result = assignment_service.create_assignment(data, user.id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã giao bài tập thành công!',
        data=result,
        status_code=201
    )


@assignment_api.route('/<int:assignment_id>', methods=['PUT'])
@role_required('admin', 'teacher')
def update_assignment(assignment_id):
    user = get_current_user()
    data = request.get_json() or {}
    result = assignment_service.update_assignment(assignment_id, data, user.id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã cập nhật bài tập thành công!',
        data=result,
        status_code=200
    )


@assignment_api.route('/<int:assignment_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def delete_assignment(assignment_id):
    user = get_current_user()
    assignment_service.delete_assignment(assignment_id, current_user=user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa bài tập thành công.',
        status_code=200
    )


@assignment_api.route('/<int:assignment_id>/submit', methods=['POST'])
@role_required('student', 'teacher', 'admin')
def submit_assignment(assignment_id):
    user = get_current_user()
    data = request.get_json() or {}
    validated_data = SubmitAssignmentDto().load(data)
    result = assignment_service.submit_assignment(assignment_id, user.id, validated_data)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Nộp bài tập thành công!',
        data=result,
        status_code=200
    )


@assignment_api.route('/grade', methods=['POST'])
@role_required('admin', 'teacher')
def grade_submission():
    user = get_current_user()
    data = request.get_json() or {}
    validated_data = GradeSubmissionDto().load(data)
    result = assignment_service.grade_submission(validated_data, user.id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã chấm điểm bài tập thành công!',
        data=result,
        status_code=200
    )


@assignment_api.route('/submissions/<int:submission_id>', methods=['GET'])
@role_required('admin', 'teacher', 'student')
def get_submission_detail(submission_id):
    user = get_current_user()
    result = assignment_service.get_submission_detail(submission_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy chi tiết bài nộp thành công.',
        data=result,
        status_code=200
    )
