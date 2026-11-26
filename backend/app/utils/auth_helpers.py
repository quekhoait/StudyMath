from functools import wraps
from typing import Optional
from flask import request
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app.models import User
from app.utils.json import NewPackage, StatusResponse


def get_current_user(optional: bool = False) -> Optional[User]:
    """
    Lấy User hiện tại có cache gắn chặt theo đúng đối tượng HTTP `request` hiện hành,
    tránh truy vấn lại bảng `users` nhiều lần trong cùng 1 request và không bị rò rỉ qua `app_context`.
    """
    req_obj = request._get_current_object()
    if getattr(req_obj, '_current_user_loaded', False):
        return getattr(req_obj, '_current_user', None)

    verify_jwt_in_request(optional=optional)
    raw_id = get_jwt_identity()
    if raw_id is None:
        setattr(req_obj, '_current_user', None)
        setattr(req_obj, '_current_user_loaded', True)
        return None

    try:
        user_id = int(raw_id)
    except (TypeError, ValueError):
        setattr(req_obj, '_current_user', None)
        setattr(req_obj, '_current_user_loaded', True)
        return None

    user = User.query.get(user_id)
    setattr(req_obj, '_current_user', user)
    setattr(req_obj, '_current_user_loaded', True)
    return user


def role_required(*allowed_roles):
    """
    Decorator kiểm tra JWT, trạng thái hoạt động và vai trò người dùng (admin, teacher, student).
    Đồng thời lưu `g.current_user` để controller/service tái sử dụng mà không cần query lại DB.
    """
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            user = get_current_user(optional=False)

            if not user:
                return NewPackage(
                    status=StatusResponse.ERROR,
                    message='Người dùng không tồn tại hoặc phiên đăng nhập không hợp lệ.',
                    status_code=401
                )

            if not user.is_active:
                return NewPackage(
                    status=StatusResponse.ERROR,
                    message='Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.',
                    status_code=403
                )

            if allowed_roles and user.role not in allowed_roles:
                return NewPackage(
                    status=StatusResponse.ERROR,
                    message='Bạn không có quyền truy cập chức năng này.',
                    status_code=403
                )

            return fn(*args, **kwargs)
        return decorator
    return wrapper


