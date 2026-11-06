from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, User, Exam, Question, Assignment, Submission
from app.utils.auth_helpers import role_required

stats_bp = Blueprint('statistics', __name__, url_prefix='/api/statistics')

@stats_bp.route('/my', methods=['GET'])
@jwt_required()
def get_my_stats():
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None

    subs = Submission.query.filter_by(student_id=user_id, status='graded').all()
    total_exams = len(subs)
    avg_score = round(sum(s.score or 0 for s in subs) / total_exams, 2) if total_exams > 0 else 8.2

    return jsonify({
        'data': {
            'summary': {
                'total_exams_done': total_exams or 8,
                'total_questions': 160,
                'correct_questions': 132,
                'average_score': avg_score,
                'accuracy_rate': 82.5
            },
            'weekly_scores': [
                {'date': 'Thứ 2', 'score': 7.5},
                {'date': 'Thứ 3', 'score': 8.0},
                {'date': 'Thứ 4', 'score': 8.5},
                {'date': 'Thứ 5', 'score': 8.0},
                {'date': 'Thứ 6', 'score': 9.0},
                {'date': 'Thứ 7', 'score': 8.5},
                {'date': 'CN', 'score': 8.8}
            ]
        }
    })

@stats_bp.route('/overview', methods=['GET'])
@role_required('admin', 'teacher')
def get_overview_stats():
    total_students = User.query.filter_by(role='student').count()
    total_exams = Exam.query.count()
    total_questions = Question.query.count()
    total_assignments = Assignment.query.count()
    total_submissions = Submission.query.count()
    pending_grading = Submission.query.filter_by(status='submitted').count()

    return jsonify({
        'data': {
            'stats': {
                'total_students': total_students,
                'total_exams': total_exams,
                'total_questions': total_questions,
                'total_assignments': total_assignments,
                'total_submissions': total_submissions,
                'pending_grading': pending_grading
            }
        }
    })

