from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.dto.auth_dto import RegisterRequestDto, LoginRequestDto, GoogleAuthRequestDto, UpdateProfileRequestDto
from app.services import auth_service
from app.utils.json import NewPackage, StatusResponse

auth_api = Blueprint('auth_api', __name__, url_prefix='/api/auth')


@auth_api.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    validated_data = RegisterRequestDto().load(data)
    result = auth_service.register(validated_data)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đăng ký tài khoản thành công!',
        data=result,
        status_code=201
    )


@auth_api.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    validated_data = LoginRequestDto().load(data)
    result = auth_service.login(validated_data)
    user_name = result.get('user', {}).get('name', '')
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Chào mừng trở lại, {user_name}!',
        data=result,
        status_code=200
    )


@auth_api.route('/google', methods=['POST'])
def google_auth():
    data = request.get_json() or {}
    validated_data = GoogleAuthRequestDto().load(data)
    result = auth_service.login_with_google(validated_data['credential'])
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đăng nhập Google thành công!',
        data=result,
        status_code=200
    )


@auth_api.route('/me', methods=['GET'])
@jwt_required()
def get_me():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    result = auth_service.get_me(user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy thông tin người dùng thành công.',
        data=result,
        status_code=200
    )


@auth_api.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    validated_data = UpdateProfileRequestDto().load(data)
    result = auth_service.update_profile(user_id, validated_data)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Cập nhật thông tin cá nhân thành công!',
        data=result,
        status_code=200
    )


@auth_api.route('/logout', methods=['POST'])
def logout():
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đăng xuất thành công!',
        status_code=200
    )

