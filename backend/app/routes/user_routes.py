from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.models import db, User, SchoolClass
from app.utils.auth_helpers import role_required

user_bp = Blueprint('users', __name__, url_prefix='/api')

@user_bp.route('/users', methods=['GET'])
@role_required('admin', 'teacher')
def get_users():
    search = request.args.get('search', '').strip().lower()
    role = request.args.get('role', 'student')

    query = User.query.filter_by(role=role)
    if search:
        query = query.filter((User.name.ilike(f'%{search}%')) | (User.email.ilike(f'%{search}%')))

    users = query.order_by(User.created_at.desc()).all()
    return jsonify({'data': [u.to_dict() for u in users]})

@user_bp.route('/users/<int:user_id>/toggle-active', methods=['PATCH'])
@role_required('admin')
def toggle_user_active(user_id):
    user = User.query.get_or_404(user_id)
    user.is_active = not user.is_active
    db.session.commit()
    status_str = "mở khóa" if user.is_active else "khóa"
    return jsonify({
        'message': f'Đã {status_str} tài khoản {user.name}.',
        'data': user.to_dict()
    })

@user_bp.route('/classes', methods=['GET'])
@jwt_required()
def get_classes():
    grade = request.args.get('grade', type=int)
    query = SchoolClass.query
    if grade:
        query = query.filter_by(grade=grade)
    classes = query.order_by(SchoolClass.grade, SchoolClass.name).all()
    return jsonify({'data': [c.to_dict() for c in classes]})

@user_bp.route('/classes', methods=['POST'])
@role_required('admin', 'teacher')
def create_class():
    data = request.get_json() or {}
    name = data.get('name')
    grade = data.get('grade')
    description = data.get('description', '')
    teacher_id = data.get('teacher_id')

    if not name or not grade:
        return jsonify({'message': 'Thiếu tên lớp hoặc khối lớp.'}), 400

    new_class = SchoolClass(
        name=name,
        grade=int(grade),
        description=description,
        teacher_id=teacher_id
    )
    db.session.add(new_class)
    db.session.commit()

    return jsonify({
        'message': 'Tạo lớp học thành công.',
        'data': new_class.to_dict()
    }), 201

