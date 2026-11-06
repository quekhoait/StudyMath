from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Assignment, AssignmentTarget, Submission, SubmissionAnswer, User
from app.utils.auth_helpers import role_required

assignment_bp = Blueprint('assignments', __name__, url_prefix='/api/assignments')

@assignment_bp.route('', methods=['GET'])
@jwt_required()
def get_assignments():
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    user = User.query.get(user_id)

    if user.role in ['admin', 'teacher']:
        assignments = Assignment.query.order_by(Assignment.created_at.desc()).all()
    else:
        assignments = Assignment.query.order_by(Assignment.due_at.asc()).all()

    result = []
    for a in assignments:
        a_dict = a.to_dict()
        if user.role == 'student':
            my_sub = Submission.query.filter_by(assignment_id=a.id, student_id=user.id).first()
            a_dict['my_submission'] = my_sub.to_dict() if my_sub else None
            a_dict['my_submission_status'] = my_sub.status if my_sub else None
        result.append(a_dict)

    return jsonify({'data': result})

@assignment_bp.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_assignment():
    data = request.get_json() or {}
    title = data.get('title')
    description = data.get('description', '')
    due_at_str = data.get('due_at')
    allow_late = data.get('allow_late', True)
    targets_data = data.get('targets', [])

    if not title or not due_at_str:
        return jsonify({'message': 'Thiếu tiêu đề hoặc hạn nộp.'}), 400

    try:
        due_at = datetime.fromisoformat(due_at_str.replace('Z', ''))
    except Exception:
        due_at = datetime.utcnow()

    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    assignment = Assignment(
        title=title,
        description=description,
        due_at=due_at,
        allow_late=allow_late,
        created_by=user_id
    )
    db.session.add(assignment)
    db.session.flush()

    for t in targets_data:
        target = AssignmentTarget(
            assignment_id=assignment.id,
            target_type=t.get('type', 'class'),
            target_id=t.get('id', 1)
        )
        db.session.add(target)

    db.session.commit()
    return jsonify({
        'message': 'Đã giao bài tập thành công!',
        'data': assignment.to_dict()
    }), 201

@assignment_bp.route('/<int:assignment_id>/submit', methods=['POST'])
@jwt_required()
def submit_assignment(assignment_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    assignment = Assignment.query.get_or_404(assignment_id)
    data = request.get_json() or {}

    file_url = data.get('file_url')
    answers = data.get('answers', [])

    sub = Submission.query.filter_by(assignment_id=assignment.id, student_id=user_id).first()
    if not sub:
        sub = Submission(
            assignment_id=assignment.id,
            student_id=user_id,
            started_at=datetime.utcnow(),
            status='submitted',
            submitted_at=datetime.utcnow(),
            file_url=file_url,
            is_late=datetime.utcnow() > assignment.due_at
        )
        db.session.add(sub)
    else:
        sub.status = 'submitted'
        sub.submitted_at = datetime.utcnow()
        sub.file_url = file_url or sub.file_url

    db.session.commit()
    return jsonify({
        'message': 'Đã nộp bài giải thành công!',
        'data': sub.to_dict()
    })

