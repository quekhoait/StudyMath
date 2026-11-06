from datetime import timedelta
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.models import db, User
from app.utils.google_auth import verify_google_token

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not name or not email or not password:
        return jsonify({'message': 'Vui lòng điền đầy đủ họ tên, email và mật khẩu.'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'message': 'Email này đã được đăng ký trong hệ thống.'}), 409

    user = User(
        name=name,
        email=email,
        role='student',
        provider='local',
        email_verified=False
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
    user_dict = user.to_dict()
    return jsonify({
        'message': 'Đăng ký tài khoản thành công!',
        'token': token,
        'user': user_dict,
        'data': {
            'token': token,
            'user': user_dict
        }
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({'message': 'Email hoặc mật khẩu không chính xác.'}), 401

    if not user.is_active:
        return jsonify({'message': 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.'}), 403

    token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
    user_dict = user.to_dict()
    return jsonify({
        'message': f'Chào mừng trở lại, {user.name}!',
        'token': token,
        'user': user_dict,
        'data': {
            'token': token,
            'user': user_dict
        }
    })

@auth_bp.route('/google', methods=['POST'])
def google_auth():
    data = request.get_json() or {}
    credential = data.get('credential')

    if not credential:
        return jsonify({'message': 'Thiếu Google credential token.'}), 400

    client_id = current_app.config.get('GOOGLE_CLIENT_ID')
    verification = verify_google_token(credential, client_id)

    if not verification.get('success'):
        return jsonify({'message': f"Xác thực Google thất bại: {verification.get('error')}"}), 400

    google_id = verification['google_id']
    email = verification['email'].lower()
    name = verification['name']
    avatar = verification['avatar']

    # 1. Tìm theo google_id
    user = User.query.filter_by(google_id=google_id).first()

    if user:
        if not user.is_active:
            return jsonify({'message': 'Tài khoản của bạn đã bị khóa.'}), 403
        if avatar:
            user.avatar = avatar
            db.session.commit()
    else:
        # 2. Tìm theo email
        user_by_email = User.query.filter_by(email=email).first()
        if user_by_email:
            if not user_by_email.is_active:
                return jsonify({'message': 'Tài khoản của bạn đã bị khóa.'}), 403
            user_by_email.google_id = google_id
            if avatar:
                user_by_email.avatar = avatar
            user_by_email.email_verified = True
            db.session.commit()
            user = user_by_email
        else:
            # 3. Tạo tài khoản học sinh mới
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
            db.session.add(user)
            db.session.commit()

    token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=7))
    user_dict = user.to_dict()
    return jsonify({
        'message': f'Đăng nhập Google thành công!',
        'token': token,
        'user': user_dict,
        'data': {
            'token': token,
            'user': user_dict
        }
    })

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_me():
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    user = User.query.get(user_id) if user_id is not None else None
    if not user:
        return jsonify({'message': 'Người dùng không tồn tại.'}), 404
    user_dict = user.to_dict()
    return jsonify({
        'user': user_dict,
        'data': user_dict
    })

@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    return jsonify({'message': 'Đã đăng xuất.'})
