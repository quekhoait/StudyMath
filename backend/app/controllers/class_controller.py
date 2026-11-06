from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services import class_service
from app.repositories import user_repo
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

class_api = Blueprint('class_api', __name__, url_prefix='/api/classes')


@class_api.route('', methods=['GET'])
@jwt_required()
def get_classes():
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    result = class_service.get_classes_for_user(user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách lớp học thành công.',
        data=result,
        status_code=200
    )


@class_api.route('/<int:class_id>', methods=['GET'])
@role_required('admin', 'teacher')
def get_class_detail(class_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    result = class_service.get_class_detail(class_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy chi tiết lớp học thành công.',
        data=result,
        status_code=200
    )


@class_api.route('/<int:class_id>/assignments', methods=['GET'])
@role_required('admin', 'teacher')
def get_class_assignments(class_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    result = class_service.get_class_assignments(class_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách bài tập của lớp thành công.',
        data=result,
        status_code=200
    )


@class_api.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_class():
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    data = request.get_json() or {}
    result = class_service.create_class(data, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã tạo lớp học "{result["name"]}" thành công!',
        data=result,
        status_code=201
    )


@class_api.route('/<int:class_id>/students', methods=['POST'])
@role_required('admin', 'teacher')
def add_student(class_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    data = request.get_json() or {}
    result = class_service.add_student_by_email(class_id, data, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã thêm học sinh "{result["student"]["name"]}" ({result["student"]["email"]}) vào lớp thành công!',
        data=result,
        status_code=200
    )


@class_api.route('/<int:class_id>/students/<int:student_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def remove_student(class_id, student_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    class_service.remove_student_from_class(class_id, student_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa học sinh khỏi lớp học thành công.',
        status_code=200
    )


@class_api.route('/<int:class_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def delete_class(class_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    class_service.delete_class(class_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa lớp học thành công.',
        status_code=200
    )

