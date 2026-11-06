from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.dto.assignment_dto import CreateAssignmentDto, SubmitAssignmentDto, GradeSubmissionDto
from app.services import assignment_service
from app.repositories import user_repo
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

assignment_api = Blueprint('assignment_api', __name__, url_prefix='/api/assignments')


@assignment_api.route('', methods=['GET'])
@jwt_required()
def get_assignments():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    result = assignment_service.get_assignments(user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách bài tập thành công.',
        data=result,
        status_code=200
    )


@assignment_api.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_assignment():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    result = assignment_service.create_assignment(data, user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã giao bài tập thành công!',
        data=result,
        status_code=201
    )


@assignment_api.route('/<int:assignment_id>', methods=['PUT'])
@role_required('admin', 'teacher')
def update_assignment(assignment_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    result = assignment_service.update_assignment(assignment_id, data, user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã cập nhật bài tập thành công!',
        data=result,
        status_code=200
    )


@assignment_api.route('/<int:assignment_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def delete_assignment(assignment_id):
    assignment_service.delete_assignment(assignment_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa bài tập thành công.',
        status_code=200
    )


@assignment_api.route('/<int:assignment_id>/submit', methods=['POST'])
@jwt_required()
def submit_assignment(assignment_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    validated_data = SubmitAssignmentDto().load(data)
    result = assignment_service.submit_assignment(assignment_id, user_id, validated_data)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Nộp bài tập thành công!',
        data=result,
        status_code=200
    )


@assignment_api.route('/grade', methods=['POST'])
@role_required('admin', 'teacher')
def grade_submission():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    validated_data = GradeSubmissionDto().load(data)
    result = assignment_service.grade_submission(validated_data, user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã chấm điểm bài tập thành công!',
        data=result,
        status_code=200
    )


@assignment_api.route('/submissions/<int:submission_id>', methods=['GET'])
@jwt_required()
def get_submission_detail(submission_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    result = assignment_service.get_submission_detail(submission_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy chi tiết bài nộp thành công.',
        data=result,
        status_code=200
    )
