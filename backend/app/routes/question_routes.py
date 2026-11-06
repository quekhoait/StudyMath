from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Question, QuestionOption
from app.utils.auth_helpers import role_required

question_bp = Blueprint('questions', __name__, url_prefix='/api/questions')

@question_bp.route('', methods=['GET'])
@jwt_required()
def get_questions():
    grade = request.args.get('grade', type=int)
    difficulty = request.args.get('difficulty')
    type_ = request.args.get('type')
    status = request.args.get('status', 'published')

    query = Question.query.filter_by(status=status)
    if difficulty and difficulty != 'all':
        query = query.filter_by(difficulty=difficulty)
    if type_ and type_ != 'all':
        query = query.filter_by(type=type_)

    questions = query.order_by(Question.created_at.desc()).all()
    return jsonify({'data': [q.to_dict(include_correct=True) for q in questions]})

@question_bp.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_question():
    data = request.get_json() or {}
    content = data.get('content')
    type_ = data.get('type', 'single')
    difficulty = data.get('difficulty', 'medium')
    solution = data.get('solution', '')
    options_data = data.get('options', [])

    if not content:
        return jsonify({'message': 'Nội dung câu hỏi không được để trống.'}), 400

    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None

    q = Question(
        content=content,
        type=type_,
        difficulty=difficulty,
        solution=solution,
        created_by=user_id,
        status='published'
    )
    db.session.add(q)
    db.session.flush()

    for opt in options_data:
        label = opt.get('label', 'A')
        opt_content = opt.get('content', '')
        is_correct = opt.get('is_correct', False)
        if opt_content:
            new_opt = QuestionOption(
                question_id=q.id,
                label=label,
                content=opt_content,
                is_correct=is_correct
            )
            db.session.add(new_opt)

    db.session.commit()
    return jsonify({
        'message': 'Đã tạo câu hỏi thành công!',
        'data': q.to_dict(include_correct=True)
    }), 201

@question_bp.route('/<int:q_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def delete_question(q_id):
    q = Question.query.get_or_404(q_id)
    db.session.delete(q)
    db.session.commit()
    return jsonify({'message': 'Đã xóa câu hỏi.'})

