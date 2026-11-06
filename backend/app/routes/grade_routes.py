from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Submission, Grade
from app.utils.auth_helpers import role_required

grade_bp = Blueprint('grades', __name__, url_prefix='/api')

@grade_bp.route('/submissions', methods=['GET'])
@role_required('admin', 'teacher')
def get_submissions():
    status = request.args.get('status')
    query = Submission.query
    if status:
        query = query.filter_by(status=status)
    submissions = query.order_by(Submission.started_at.desc()).all()
    return jsonify({'data': [s.to_dict() for s in submissions]})

@grade_bp.route('/grades', methods=['POST'])
@role_required('admin', 'teacher')
def create_grade():
    data = request.get_json() or {}
    submission_id = data.get('submission_id')
    total_score = data.get('total_score')
    feedback = data.get('feedback', '')

    if submission_id is None or total_score is None:
        return jsonify({'message': 'Thiếu submission_id hoặc total_score.'}), 400

    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    sub = Submission.query.get_or_404(submission_id)

    grade = Grade.query.filter_by(submission_id=sub.id).first()
    if not grade:
        grade = Grade(
            submission_id=sub.id,
            graded_by=user_id,
            total_score=float(total_score),
            feedback=feedback,
            graded_at=datetime.utcnow()
        )
        db.session.add(grade)
    else:
        grade.total_score = float(total_score)
        grade.feedback = feedback
        grade.graded_by = user_id
        grade.graded_at = datetime.utcnow()

    sub.score = float(total_score)
    sub.status = 'graded'
    db.session.commit()

    return jsonify({
        'message': 'Đã chấm điểm thành công!',
        'data': grade.to_dict()
    })

