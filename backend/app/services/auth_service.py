from datetime import timedelta
from flask import current_app
from flask_jwt_extended import create_access_token
from app.models.user_model import User
from app.repositories import user_repo
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode
from app.utils.google_auth import verify_google_token


def register(data: dict) -> dict:
    email = data.get('email', '').strip().lower()
    name = data.get('name', '').strip()
    password = data.get('password', '')
    role = data.get('role', 'student')

    existing_user = user_repo.get_by_email(email)
    if existing_user:
        raise AppException(ErrorCode.USER_ALREADY_EXISTS)

    user = User(
        name=name,
        email=email,
        role=role,
        provider='local',
        email_verified=False,
        is_active=True
    )
    user.set_password(password)
    user = user_repo.save(user)

    token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
    user_dict = user.to_dict()

    return {
        'token': token,
        'user': user_dict
    }


def login(data: dict) -> dict:
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    user = user_repo.get_by_email(email)
    if not user or not user.check_password(password):
        raise AppException(ErrorCode.INVALID_CREDENTIALS)

    if not user.is_active:
        raise AppException(ErrorCode.ACCOUNT_LOCKED)

    token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
    user_dict = user.to_dict()

    return {
        'token': token,
        'user': user_dict
    }


def login_with_google(credential: str) -> dict:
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
    user = user_repo.get_by_google_id(google_id)

    if user:
        if not user.is_active:
            raise AppException(ErrorCode.ACCOUNT_LOCKED)
        if avatar:
            user.avatar = avatar
            user_repo.save(user)
    else:
        # 2. Tìm theo email
        user = user_repo.get_by_email(email)
        if user:
            if not user.is_active:
                raise AppException(ErrorCode.ACCOUNT_LOCKED)
            user.google_id = google_id
            if avatar:
                user.avatar = avatar
            user.email_verified = True
            user_repo.save(user)
        else:
            # 3. Tạo học sinh mới
            user = User(
                name=name,
                email=email,
                role='student',
                google_id=google_id,
                avatar=avatar,
                provider='google',
                email_verified=True,
                is_active=True
            )
            user = user_repo.save(user)

    token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
    user_dict = user.to_dict()

    return {
        'token': token,
        'user': user_dict
    }


def get_me(user_id: int) -> dict:
    user = user_repo.get_by_id(user_id)
    if not user:
        raise AppException(ErrorCode.USER_NOT_FOUND)
    return user.to_dict()


def update_profile(user_id: int, data: dict) -> dict:
    user = user_repo.get_by_id(user_id)
    if not user:
        raise AppException(ErrorCode.USER_NOT_FOUND)

    name = data.get('name')
    avatar = data.get('avatar')
    current_password = data.get('current_password')
    new_password = data.get('new_password')

    if name:
        user.name = name
    if avatar:
        user.avatar = avatar

    if new_password:
        if not current_password or not user.check_password(current_password):
            raise AppException("Mật khẩu hiện tại không đúng.", status_code=400)
        user.set_password(new_password)

    user = user_repo.save(user)
    return user.to_dict()

