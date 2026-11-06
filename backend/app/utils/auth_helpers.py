from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app.models import User

def role_required(*allowed_roles):
    """
    Decorator kiểm tra JWT và vai trò người dùng (admin, teacher, student).
    """
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            verify_jwt_in_request()
            raw_id = get_jwt_identity()
            user_id = int(raw_id) if raw_id is not None else None
            user = User.query.get(user_id) if user_id is not None else None

            if not user:
                return jsonify({'message': 'Người dùng không tồn tại.'}), 401

            if not user.is_active:
                return jsonify({'message': 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.'}), 403

            if user.role not in allowed_roles:
                return jsonify({'message': 'Bạn không có quyền truy cập chức năng này.'}), 403

            return fn(*args, **kwargs)
        return decorator
    return wrapper

