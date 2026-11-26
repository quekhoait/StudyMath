from flask import Blueprint, request
from app.services import class_service
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

class_api = Blueprint('class_api', __name__, url_prefix='/api/classes')


@class_api.route('', methods=['GET'])
@role_required('admin', 'teacher', 'student')
def get_classes():
    user = get_current_user()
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
    user = get_current_user()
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
    user = get_current_user()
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
    user = get_current_user()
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
    user = get_current_user()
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
    user = get_current_user()
    class_service.remove_student_from_class(class_id, student_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa học sinh khỏi lớp học thành công.',
        status_code=200
    )


@class_api.route('/<int:class_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def delete_class(class_id):
    user = get_current_user()
    class_service.delete_class(class_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa lớp học thành công.',
        status_code=200
    )


