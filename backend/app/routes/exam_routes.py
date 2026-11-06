from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Exam, ExamQuestion, Question, Submission, SubmissionAnswer, User
from app.utils.auth_helpers import role_required

exam_bp = Blueprint('exams', __name__, url_prefix='/api/exams')

@exam_bp.route('', methods=['GET'])
def get_exams():
    grade = request.args.get('grade')
    difficulty = request.args.get('difficulty')
    search = request.args.get('search', '').strip().lower()

    query = Exam.query.filter_by(status='published')
    if grade and grade != 'all':
        query = query.filter_by(grade=int(grade))
    if difficulty and difficulty != 'all':
        query = query.filter_by(difficulty=difficulty)
    if search:
        query = query.filter(Exam.title.ilike(f'%{search}%'))

    exams = query.order_by(Exam.created_at.desc()).all()
    return jsonify({'data': [e.to_dict() for e in exams]})

@exam_bp.route('/<int:exam_id>', methods=['GET'])
@jwt_required()
def get_exam_detail(exam_id):
    exam = Exam.query.get_or_404(exam_id)
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    user = User.query.get(user_id)
    is_admin = user and user.role in ['admin', 'teacher']

    return jsonify({
        'data': exam.to_dict(include_questions=True, include_correct=is_admin)
    })

@exam_bp.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_exam():
    data = request.get_json() or {}
    title = data.get('title')
    grade = data.get('grade', 9)
    duration = data.get('duration_minutes', 45)
    total_score = data.get('total_score', 10.0)
    difficulty = data.get('difficulty', 'medium')
    type_ = data.get('type', 'test')

    if not title:
        return jsonify({'message': 'Tiêu đề đề thi là bắt buộc.'}), 400

    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    exam = Exam(
        title=title,
        grade=int(grade),
        duration_minutes=int(duration),
        total_score=float(total_score),
        difficulty=difficulty,
        type=type_,
        created_by=user_id,
        is_public=True,
        status='published'
    )
    db.session.add(exam)
    db.session.commit()

    return jsonify({
        'message': 'Đã tạo đề thi thành công!',
        'data': exam.to_dict()
    }), 201

@exam_bp.route('/<int:exam_id>/start', methods=['POST'])
@jwt_required()
def start_exam(exam_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    exam = Exam.query.get_or_404(exam_id)

    # Check for in-progress submission
    sub = Submission.query.filter_by(exam_id=exam.id, student_id=user_id, status='in_progress').first()
    if not sub:
        sub = Submission(
            exam_id=exam.id,
            student_id=user_id,
            started_at=datetime.utcnow(),
            status='in_progress'
        )
        db.session.add(sub)
        db.session.commit()

    return jsonify({
        'message': 'Bắt đầu làm bài.',
        'data': {
            'submission': sub.to_dict(),
            'exam': exam.to_dict(include_questions=True, include_correct=False)
        }
    })

@exam_bp.route('/<int:exam_id>/submit', methods=['POST'])
@jwt_required()
def submit_exam(exam_id):
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    data = request.get_json() or {}
    answers_map = data.get('answers', {}) # {question_id: answer_val}

    exam = Exam.query.get_or_404(exam_id)
    sub = Submission.query.filter_by(exam_id=exam.id, student_id=user_id, status='in_progress').first()
    if not sub:
        sub = Submission(
            exam_id=exam.id,
            student_id=user_id,
            started_at=datetime.utcnow(),
            status='in_progress'
        )
        db.session.add(sub)
        db.session.flush()

    total_earned = 0.0
    correct_count = 0

    for eq in exam.questions:
        q = eq.question
        user_ans = str(answers_map.get(str(q.id), answers_map.get(q.id, ''))).strip().upper()
        is_corr = False
        earned = 0.0

        if q.type in ['single', 'true_false']:
            correct_opt = next((o for o in q.options if o.is_correct), None)
            if correct_opt and user_ans == correct_opt.label.upper():
                is_corr = True
                earned = eq.score
                total_earned += earned
                correct_count += 1

        ans_record = SubmissionAnswer(
            submission_id=sub.id,
            question_id=q.id,
            answer=user_ans,
            is_correct=is_corr,
            score=earned
        )
        db.session.add(ans_record)

    sub.status = 'submitted'
    sub.submitted_at = datetime.utcnow()
    sub.score = round(total_earned, 2)
    db.session.commit()

    return jsonify({
        'message': 'Đã nộp bài thi thành công!',
        'data': {
            'submission_id': sub.id,
            'score': sub.score,
            'total_score': exam.total_score,
            'correct_count': correct_count,
            'total_questions': len(exam.questions)
        }
    })

