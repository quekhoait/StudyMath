from flask import Blueprint, request
from app.services import user_service
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

user_api = Blueprint('user_api', __name__, url_prefix='/api/users')


@user_api.route('', methods=['GET'])
@role_required('admin')
def get_users():
    params = request.args.to_dict()
    result = user_service.get_users(params)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách người dùng thành công.',
        data=result,
        status_code=200
    )


@user_api.route('', methods=['POST'])
@role_required('admin')
def create_user():
    data = request.get_json() or {}
    result = user_service.create_user(data)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã tạo người dùng mới thành công!',
        data=result,
        status_code=201
    )


@user_api.route('/<int:user_id>/toggle-active', methods=['PATCH'])
@role_required('admin')
def toggle_active(user_id):
    current_user = get_current_user()
    result = user_service.toggle_user_active(user_id, current_user=current_user)
    status_str = "kích hoạt" if result['is_active'] else "khóa"
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Đã {status_str} tài khoản người dùng {result["name"]} thành công.',
        data=result,
        status_code=200
    )


@user_api.route('/<int:user_id>', methods=['DELETE'])
@role_required('admin')
def delete_user(user_id):
    current_user = get_current_user()
    user_service.delete_user(user_id, current_user=current_user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa người dùng thành công.',
        status_code=200
    )


@user_api.route('/classes', methods=['GET'])
@role_required('admin', 'teacher')
def get_classes():
    result = user_service.get_classes()
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách lớp học thành công.',
        data=result,
        status_code=200
    )


@user_api.route('/students', methods=['GET'])
@role_required('admin', 'teacher')
def get_students():
    result = user_service.get_users({'role': 'student', 'per_page': 100})
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách học sinh thành công.',
        data=result['items'],
        status_code=200
    )


@user_api.route('/teachers', methods=['GET'])
@role_required('admin')
def get_teachers():
    result = user_service.get_users({'role': 'teacher', 'per_page': 100})
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách giáo viên thành công.',
        data=result['items'],
        status_code=200
    )
