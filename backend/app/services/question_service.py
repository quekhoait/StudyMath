from app.models.base_model import db
from app.models.question_model import Question, QuestionOption
from app.repositories import question_repo
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def get_questions(params: dict) -> dict:
    grade = params.get('grade')
    topic_id = params.get('topic_id')
    difficulty = params.get('difficulty')
    type_ = params.get('type')
    page = params.get('page', 1)
    per_page = params.get('per_page', 20)

    items, total = question_repo.filter_questions(
        grade=int(grade) if grade else None,
        topic_id=int(topic_id) if topic_id else None,
        difficulty=difficulty,
        type_=type_,
        page=page,
        per_page=per_page
    )

    return {
        'items': [q.to_dict() for q in items],
        'total': total,
        'page': page,
        'per_page': per_page
    }


def create_question(data: dict, user_id: int) -> dict:
    q = Question(
        content=data['content'],
        type=data.get('type', 'single'),
        difficulty=data.get('difficulty', 'medium'),
        solution=data.get('solution', ''),
        created_by=user_id,
        subject_id=data.get('subject_id'),
        chapter_id=data.get('chapter_id'),
        topic_id=data.get('topic_id'),
        status='published'
    )
    db.session.add(q)
    db.session.flush()

    for opt_data in data.get('options', []):
        opt = QuestionOption(
            question_id=q.id,
            label=opt_data.get('label', ''),
            content=opt_data.get('content', ''),
            is_correct=opt_data.get('is_correct', False)
        )
        db.session.add(opt)

    db.session.commit()
    return q.to_dict()


def delete_question(question_id: int) -> bool:
    success = question_repo.delete_by_id(question_id)
    if not success:
        raise AppException(ErrorCode.QUESTION_NOT_FOUND)
    return True


def get_question_solution(question_id: int) -> dict:
    q = Question.query.get(question_id)
    if not q:
        raise AppException(ErrorCode.QUESTION_NOT_FOUND)

    correct_opt = next((opt.label for opt in q.options if opt.is_correct), None)
    return {
        'id': q.id,
        'type': q.type,
        'content': q.content,
        'solution': q.solution,
        'correct_answer': correct_opt,
    }


