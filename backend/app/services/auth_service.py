import random
from datetime import datetime, timedelta, timezone
from flask import current_app
from flask_jwt_extended import create_access_token
from marshmallow import ValidationError
from werkzeug.security import generate_password_hash, check_password_hash
from app.models.base_model import db
from app.models.user_model import User
from app.repositories import user_repo, otp_repo
from app.services import email_service
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode
from app.utils.google_auth import verify_google_token
from app.dto.auth_dto import (
    RegisterDto, LoginDto, GoogleAuthDto, UserProfileDto,
    SendOtpDto, VerifyOtpDto
)


def send_otp(send_otp_data: SendOtpDto) -> dict:
    """Gửi mã xác thực OTP 6 số về email của người dùng"""
    if isinstance(send_otp_data, dict):
        send_otp_data = SendOtpDto(**send_otp_data)

    try:
        email = send_otp_data.email.strip().lower()

        # Nếu là gửi OTP để đăng ký, kiểm tra email đã được tạo tài khoản chưa
        if send_otp_data.purpose == "register":
            existing_user = user_repo.find_one(email=email)
            if existing_user:
                raise AppException("Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.", status_code=400)

        # Sinh mã OTP ngẫu nhiên gồm 6 chữ số
        otp_code = f"{random.randint(100000, 999999)}"
        otp_hash = generate_password_hash(otp_code)
        expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)

        # Lưu thông tin OTP vào cơ sở dữ liệu qua otp_repo
        otp_repo.create_email_otp(
            user_id=None,
            email=email,
            otp_code_hash=otp_hash,
            expires_at=expires_at
        )

        # Gửi email thực tế qua Gmail SMTP
        email_sent = email_service.send_otp_email(email, otp_code)

        db.session.commit()

        print(f">>> [OTP Sended] Email: {email} | Mã OTP: {otp_code} | Đã gửi SMTP: {email_sent}", flush=True)

        return {
            'email': email,
            'expires_in_minutes': 5,
            'message': 'Mã OTP đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư!'
        }
    except (AppException, ValidationError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        raise AppException(f"Failed to send OTP: {str(e)}", status_code=500)


def re_send_otp(email: str) -> dict:
    """Gửi lại mã xác thực OTP về email"""
    if not email:
        raise AppException("Email không được để trống.", status_code=400)

    try:
        clean_email = email.strip().lower()

        # Sinh mã OTP ngẫu nhiên gồm 6 chữ số
        otp_code = f"{random.randint(100000, 999999)}"
        otp_hash = generate_password_hash(otp_code)
        expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)

        # Lưu thông tin OTP vào cơ sở dữ liệu qua otp_repo
        otp_repo.create_email_otp(
            user_id=None,
            email=clean_email,
            otp_code_hash=otp_hash,
            expires_at=expires_at
        )

        # Gửi email thực tế qua Gmail SMTP
        email_service.send_otp_email(clean_email, otp_code)

        db.session.commit()

        print(f">>> [Resend OTP] Đã gửi mã OTP {otp_code} tới {clean_email}", flush=True)

        return {
            'email': clean_email,
            'message': 'Đã gửi mã OTP thành công. Vui lòng kiểm tra email của bạn!'
        }
    except (AppException, ValidationError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        raise AppException(f"Failed to resend OTP: {str(e)}", status_code=500)


def verify_email_otp(data) -> dict:
    """Xác thực mã OTP của email và cập nhật trạng thái nếu đã có user"""
    if isinstance(data, dict):
        email = data.get('email', '')
        otp = data.get('otp', '')
    else:
        email = getattr(data, 'email', '')
        otp = getattr(data, 'otp', '')

    try:
        clean_email = email.strip().lower()
        clean_otp = str(otp).strip()

        active_otp = otp_repo.get_active_otp(clean_email)
        if not active_otp:
            raise AppException("Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng nhấn gửi lại mã.", status_code=400)

        if not check_password_hash(active_otp.otp_code_hash, clean_otp):
            raise AppException("Mã OTP không chính xác. Vui lòng kiểm tra lại.", status_code=400)

        # Đánh dấu OTP đã được sử dụng thành công
        otp_repo.mark_otp_as_used(active_otp)

        # Nếu user đã tồn tại, cập nhật email_verified = True
        user = user_repo.find_one(email=clean_email)
        if user:
            user_repo.update_user(user, email_verified=True)

        db.session.commit()

        if user:
            res_dict = user.to_dict()
            res_dict['verified'] = True
            return res_dict

        return {
            'email': clean_email,
            'email_verified': True,
            'verified': True,
            'message': 'Xác thực email thành công!'
        }
    except (AppException, ValidationError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        raise AppException(f"Failed to verify email OTP: {str(e)}", status_code=500)


def verify_otp(verify_otp_data: VerifyOtpDto) -> dict:
    """Alias cho verify_email_otp"""
    return verify_email_otp(verify_otp_data)


def register(register_data: RegisterDto) -> dict:
    if isinstance(register_data, dict):
        register_data = RegisterDto(**register_data)

    try:
        email = register_data.email.strip().lower()
        existing_user = user_repo.find_one(email=email)
        if existing_user:
            raise AppException(ErrorCode.USER_ALREADY_EXISTS)

        # 1. Kiểm tra mã OTP nếu người dùng gửi kèm lúc bấm Đăng ký
        if register_data.otp:
            active_otp = otp_repo.get_active_otp(email)
            if not active_otp:
                # Kiểm tra nếu OTP vừa được verify xong
                last_used = otp_repo.find_otp_laster_by_email(email)
                if not (last_used and last_used.is_used):
                    raise AppException("Mã OTP đã hết hạn hoặc không tồn tại. Vui lòng lấy mã mới.", status_code=400)
            else:
                if not check_password_hash(active_otp.otp_code_hash, register_data.otp.strip()):
                    raise AppException("Mã OTP không chính xác. Vui lòng kiểm tra lại.", status_code=400)
                otp_repo.mark_otp_as_used(active_otp)
        else:
            # Nếu không truyền otp, kiểm tra xem email này đã từng xác thực OTP thành công chưa
            last_used = otp_repo.find_otp_laster_by_email(email)
            if not (last_used and last_used.is_used):
                raise AppException("Vui lòng nhận và xác thực mã OTP trước khi hoàn tất đăng ký.", status_code=400)

        user = user_repo.create_user(
            name=register_data.name.strip(),
            email=email,
            password=register_data.password,
            role=register_data.role or 'student',
            provider='local',
            email_verified=True,
            is_active=True
        )
        db.session.commit()

        token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
        return {
            'token': token,
            'user': user.to_dict()
        }
    except (AppException, ValidationError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        raise AppException(f"Failed to register user: {str(e)}", status_code=500)


def login(login_data: LoginDto) -> dict:
    if isinstance(login_data, dict):
        login_data = LoginDto(**login_data)

    try:
        email = login_data.email.strip().lower()
        user = user_repo.find_one(email=email)
        if not user or not user.check_password(login_data.password):
            raise AppException(ErrorCode.INVALID_CREDENTIALS)

        if not user.is_active:
            raise AppException(ErrorCode.ACCOUNT_LOCKED)

        token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
        return {
            'token': token,
            'user': user.to_dict()
        }
    except (AppException, ValidationError):
        raise
    except Exception as e:
        raise AppException(f"Failed to login: {str(e)}", status_code=500)


def login_with_google(google_data: GoogleAuthDto) -> dict:
    if isinstance(google_data, str):
        google_data = GoogleAuthDto(credential=google_data)
    elif isinstance(google_data, dict):
        google_data = GoogleAuthDto(**google_data)

    try:
        credential = google_data.credential
        if not credential:
            raise AppException("Thiếu mã chứng thực Google credential token.", status_code=400)

        client_id = current_app.config.get('GOOGLE_CLIENT_ID')
        verification = verify_google_token(credential, client_id)

        if not verification.get('success'):
            raise AppException(f"Xác thực Google thất bại: {verification.get('error')}", status_code=400)

        google_id = verification['google_id']
        email = verification['email'].lower()
        name = verification['name']
        avatar = verification.get('avatar')

        # 1. Tìm theo google_id
        user = user_repo.find_one(google_id=google_id)

        if not user:
            # 2. Tìm theo email nếu chưa liên kết google_id
            user = user_repo.find_one(email=email)

        # Nếu user đã tồn tại
        if user:
            if not user.is_active:
                raise AppException(ErrorCode.ACCOUNT_LOCKED)

            # Cập nhật thông tin avatar, google_id nếu thiếu
            update_data = {'email_verified': True}
            if not user.google_id:
                update_data['google_id'] = google_id
            if avatar and not user.avatar:
                update_data['avatar'] = avatar

            # Nếu tài khoản chưa có vai trò (hoặc role rỗng)
            if not user.role:
                if google_data.role:
                    update_data['role'] = google_data.role
                else:
                    return {
                        'requires_role': True,
                        'message': 'Vui lòng chọn vai trò (Học sinh hoặc Giáo viên) để hoàn tất.',
                        'email': email,
                        'name': name,
                        'avatar': avatar,
                        'credential': credential
                    }

            user_repo.update_user(user, **update_data)
        else:
            # Tài khoản mới chưa từng tồn tại:
            # Nếu chưa chọn role, yêu cầu client chọn vai trò (Học sinh / Giáo viên)
            if not google_data.role:
                return {
                    'requires_role': True,
                    'message': 'Chào mừng bạn! Vui lòng chọn vai trò (Học sinh hoặc Giáo viên) để tiếp tục.',
                    'email': email,
                    'name': name,
                    'avatar': avatar,
                    'credential': credential
                }

            # Tạo user mới với role người dùng đã chọn
            user = user_repo.create_user(
                name=name,
                email=email,
                role=google_data.role,
                google_id=google_id,
                avatar=avatar,
                provider='google',
                email_verified=True,
                is_active=True
            )

        db.session.commit()

        token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
        return {
            'token': token,
            'user': user.to_dict()
        }
    except (AppException, ValidationError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        raise AppException(f"Failed to authenticate with Google: {str(e)}", status_code=500)


def get_me(user_id: int) -> dict:
    user = user_repo.find_one(id=user_id)
    if not user:
        raise AppException(ErrorCode.USER_NOT_FOUND)
    return user.to_dict()


def update_profile(user_id: int, profile_data: UserProfileDto):
    if isinstance(profile_data, dict):
        profile_data = UserProfileDto(**profile_data)

    try:
        user = user_repo.find_one(id=user_id)
        if not user:
            raise AppException("User not found", status_code=404)

        # Kiểm tra mật khẩu hiện tại nếu muốn đổi mật khẩu mới
        if profile_data.new_password:
            if not profile_data.current_password or not user.check_password(profile_data.current_password):
                raise AppException("Mật khẩu hiện tại không đúng.", status_code=400)

        print(
            f"Updating profile for user {user_id} with data: {profile_data}", flush=True
        )

        updated_profile = user_repo.update_user_profile(user, profile_data)

        print(f"Updated profile for user {user_id}: {updated_profile}", flush=True)
        db.session.commit()
        return updated_profile
    except (AppException, ValidationError):
        db.session.rollback()
        raise
    except Exception as e:
        db.session.rollback()
        raise AppException(f"Failed to update profile: {str(e)}", status_code=500)


