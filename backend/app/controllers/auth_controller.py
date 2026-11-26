from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError
from app.dto.auth_dto import (
    RegisterRequestDto,
    LoginRequestDto,
    GoogleAuthRequestDto,
    UpdateProfileRequestDto,
    VerifyEmailRequestDto,
    ResendOTPRequestDto,
    SendOtpRequestDto,
    UserResponseDto,
)
from app.services import auth_service
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.exception import AppException
from app.utils.json import NewPackage, StatusResponse

auth_api = Blueprint('auth_api', __name__, url_prefix='/api/auth')


@auth_api.route("/verify-otp", methods=["POST"])
def verify_otp():
    try:
        data = request.get_json() or {}
        validated_data = VerifyEmailRequestDto().load(data)
        user_response = auth_service.verify_email_otp(validated_data)
        result = UserResponseDto().dump(user_response)

        return NewPackage(
            status=StatusResponse.SUCCESS,
            message="Xác thực email thành công!",
            data=result,
            status_code=200,
        )
    except ValidationError as e:
        return NewPackage(
            status=StatusResponse.ERROR,
            message="Dữ liệu xác thực không hợp lệ.",
            data=e.messages,
            status_code=400,
        )
    except AppException as e:
        return NewPackage(
            status=StatusResponse.ERROR,
            message=e.message,
            status_code=e.status_code,
        )


@auth_api.route("/send-otp", methods=["POST"])
@auth_api.route("/resend-otp", methods=["POST"])
def resend_otp():
    try:
        data = request.get_json() or {}
        validated_data = ResendOTPRequestDto().load(data)
        response = auth_service.re_send_otp(validated_data.email)
        result = response.get("message", "Đã gửi mã OTP xác thực thành công!")
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message=result,
            data=response,
            status_code=200,
        )
    except ValidationError as e:
        return NewPackage(
            status=StatusResponse.ERROR,
            message="Dữ liệu email không hợp lệ.",
            data=e.messages,
            status_code=400,
        )
    except AppException as e:
        return NewPackage(
            status=StatusResponse.ERROR,
            message=e.message,
            status_code=e.status_code,
        )


@auth_api.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    validated_dto = RegisterRequestDto().load(data)
    result = auth_service.register(validated_dto)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đăng ký tài khoản thành công!',
        data=result,
        status_code=201
    )


@auth_api.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    validated_dto = LoginRequestDto().load(data)
    result = auth_service.login(validated_dto)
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
    validated_dto = GoogleAuthRequestDto().load(data)
    result = auth_service.login_with_google(validated_dto)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đăng nhập Google thành công!',
        data=result,
        status_code=200
    )


@auth_api.route('/me', methods=['GET'])
@role_required('admin', 'teacher', 'student')
def get_me():
    user = get_current_user()
    result = auth_service.get_me(user.id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy thông tin người dùng thành công.',
        data=result,
        status_code=200
    )


@auth_api.route('/profile', methods=['PUT'])
@role_required('admin', 'teacher', 'student')
def update_profile():
    user = get_current_user()
    data = request.get_json() or {}
    validated_dto = UpdateProfileRequestDto().load(data)
    result = auth_service.update_profile(user.id, validated_dto)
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
