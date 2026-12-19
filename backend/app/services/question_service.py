from typing import Optional
from app.models.base_model import db
from app.models.question_model import Question, QuestionOption
from app.models.exam_model import Exam, ExamQuestion
from app.models.assignment_model import Submission
from app.models.user_model import User
from app.repositories import question_repo
from app.services.question_answers import answer_key, validate_question_options
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def get_questions(params: dict, current_user: Optional[User] = None) -> dict:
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

    include_correct = bool(current_user and current_user.role in ('admin', 'teacher'))
    return {
        'items': [q.to_dict(include_correct=include_correct) for q in items],
        'total': total,
        'page': page,
        'per_page': per_page
    }


def create_question(data: dict, user_id: int) -> dict:
    validate_question_options(data.get('type', 'single'), data.get('options', []))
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


def delete_question(question_id: int, current_user: Optional[User] = None) -> bool:
    q = question_repo.get_by_id(question_id)
    if not q:
        raise AppException(ErrorCode.QUESTION_NOT_FOUND)

    if current_user and current_user.role != 'admin' and q.created_by != current_user.id:
        raise AppException("Bạn không có quyền xóa câu hỏi của giáo viên/quản trị viên khác.", status_code=403)

    success = question_repo.delete_by_id(question_id)
    if not success:
        raise AppException(ErrorCode.QUESTION_NOT_FOUND)
    return True


def get_question_solution(question_id: int, current_user: Optional[User] = None, exam_id: Optional[int] = None) -> dict:
    q = question_repo.get_by_id(question_id)
    if not q:
        raise AppException(ErrorCode.QUESTION_NOT_FOUND)

    if not current_user:
        raise AppException("Yêu cầu đăng nhập để xem lời giải.", status_code=401)

    # Kiểm tra quyền xem đáp án của học sinh dựa theo chế độ hiển thị của đề thi (chống gian lận)
    if current_user.role == 'student':
        from app.services.exam_service import _can_access_exam

        eq_query = ExamQuestion.query.join(Exam, ExamQuestion.exam_id == Exam.id).filter(
            ExamQuestion.question_id == question_id,
            Exam.deleted_at.is_(None)
        )
        if exam_id is not None:
            eq_query = eq_query.filter(ExamQuestion.exam_id == int(exam_id))

        linked_eqs = eq_query.all()
        if exam_id is None and any(eq.exam.results_hidden for eq in linked_eqs):
            raise AppException("Hãy mở lời giải từ đề thi được phép xem đáp án.", status_code=403)
        can_view = False
        for eq in linked_eqs:
            exam = eq.exam
            if not exam or exam.results_hidden or not _can_access_exam(exam, current_user):
                continue
            mode = exam.show_solution_mode or 'after_submit'
            if mode == 'during':
                can_view = True
                break
            elif mode == 'after_submit':
                has_submitted = Submission.query.filter(
                    Submission.exam_id == exam.id,
                    Submission.student_id == current_user.id,
                    Submission.status.in_(['submitted', 'graded'])
                ).first()
                if has_submitted:
                    can_view = True
                    break

        if not can_view:
            raise AppException(
                "Đáp án và lời giải chỉ được hiển thị sau khi nộp bài hoặc theo cấu hình của giáo viên.",
                status_code=403
            )

    return {
        'id': q.id,
        'type': q.type,
        'content': q.content,
        'solution': q.solution,
        'correct_answer': answer_key(q),
        **({'options': [opt.to_dict() for opt in q.options]} if q.type == 'true_false_group' else {}),
    }



