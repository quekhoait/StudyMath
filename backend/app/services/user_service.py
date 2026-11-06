from app.models.user_model import User
from app.repositories import user_repo
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def get_users(params: dict) -> dict:
    role = params.get('role')
    search = params.get('search')
    page = int(params.get('page', 1))
    per_page = int(params.get('per_page', 20))

    items, total = user_repo.filter_users(
        role=role,
        search=search,
        page=page,
        per_page=per_page
    )

    return {
        'items': [u.to_dict() for u in items],
        'total': total,
        'page': page,
        'per_page': per_page
    }


def create_user(data: dict) -> dict:
    email = data.get('email', '').strip().lower()
    name = data.get('name', '').strip()
    password = data.get('password', '123456')
    role = data.get('role', 'student')

    if user_repo.get_by_email(email):
        raise AppException(ErrorCode.USER_ALREADY_EXISTS)

    user = User(
        name=name,
        email=email,
        role=role,
        provider='local',
        email_verified=True,
        is_active=True
    )
    user.set_password(password)
    user = user_repo.save(user)
    return user.to_dict()


def toggle_user_active(user_id: int) -> dict:
    user = user_repo.get_by_id(user_id)
    if not user:
        raise AppException(ErrorCode.USER_NOT_FOUND)

    user.is_active = not user.is_active
    user = user_repo.save(user)
    return user.to_dict()


def delete_user(user_id: int) -> bool:
    user = user_repo.get_by_id(user_id)
    if not user:
        raise AppException(ErrorCode.USER_NOT_FOUND)

    if user.role == 'admin':
        raise AppException("Không thể xóa tài khoản Quản trị viên tối cao.", status_code=400)

    user_repo.delete_by_id(user_id)
    return True


def get_classes() -> list:
    classes = user_repo.get_all_classes()
    return [c.to_dict() for c in classes]

