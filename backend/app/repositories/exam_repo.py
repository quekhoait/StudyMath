from typing import Optional
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload, joinedload
from app.models.base_model import db
from app.models.exam_model import Exam, ExamQuestion, ExamShare
from app.models.question_model import Question
from app.models.user_model import User
from app.repositories import base_repo


def get_by_id(exam_id: int, eager_questions: bool = False) -> Optional[Exam]:
    stmt = select(Exam).where(Exam.id == exam_id, Exam.deleted_at.is_(None)).options(
        joinedload(Exam.author),
        selectinload(Exam.shares),
    )
    if eager_questions:
        stmt = stmt.options(
            selectinload(Exam.questions).joinedload(ExamQuestion.question).selectinload(Question.options)
        )
    else:
        stmt = stmt.options(selectinload(Exam.questions))
    return db.session.scalar(stmt)


def filter_exams(
    grade: Optional[int] = None,
    type_: Optional[str] = None,
    difficulty: Optional[str] = None,
    status: Optional[str] = None,
    current_user_id: Optional[int] = None,
    current_user_role: Optional[str] = None,
    current_user_email: Optional[str] = None,
    scope: Optional[str] = None,
    page: int = 1,
    per_page: int = 10,
    cards: bool = False,
):
    stmt = select(Exam).where(Exam.deleted_at.is_(None))

    if grade:
        stmt = stmt.where(Exam.grade == grade)
    if type_:
        stmt = stmt.where(Exam.type == type_)
    if difficulty:
        stmt = stmt.where(Exam.difficulty == difficulty)

    if status:
        stmt = stmt.where(Exam.status == status)

    # Quyền xem / quản lý đề thi:
    if current_user_role == 'admin':
        # Đối với Admin: xem được tất cả đề thi trong hệ thống (công khai, chờ duyệt, bị từ chối, và riêng tư của các giáo viên/lớp)
        if scope == 'public':
            stmt = stmt.where(Exam.is_public == True, Exam.status == 'published')
        elif scope == 'pending':
            stmt = stmt.where(Exam.status == 'pending_review')
        elif scope == 'rejected':
            stmt = stmt.where(Exam.status == 'rejected')
        elif scope == 'private':
            stmt = stmt.where(Exam.status == 'private')
        # Khi scope == 'all' hoặc mặc định: Admin xem toàn bộ đề thi (không lọc ẩn đề private của giáo viên)
    elif current_user_role == 'teacher':
        # Ở vai trò Giáo viên:
        if scope == 'public':
            # Ngân hàng đề thi công khai chung
            stmt = stmt.where(Exam.is_public == True, Exam.status == 'published')
        elif scope == 'assignment':
            # Đề thi giao riêng cho lớp học
            stmt = stmt.where(Exam.created_by == current_user_id, Exam.type == 'assignment')
        else:
            # Quản lý đề thi của giáo viên:
            # CHỈ lấy đề thi do chính giáo viên đó tạo (created_by == current_user_id)
            # KHÔNG lấy toàn bộ đề thi hệ thống (không lấy đề của người khác)
            # KHÔNG lấy đề thi giáo viên đó giao riêng cho lớp học (Exam.type != 'assignment')
            stmt = stmt.where(
                Exam.created_by == current_user_id,
                Exam.type != 'assignment'
            )
    elif current_user_role == 'student' and current_user_email:
        # Học sinh:
        shared_exam_subquery = select(ExamShare.exam_id).where(ExamShare.email == current_user_email.strip().lower())
        if scope == 'shared':
            # Chỉ lấy các đề / bài học được chia sẻ riêng qua email
            stmt = stmt.where(Exam.id.in_(shared_exam_subquery))
        else:
            # Ngân hàng đề thi: Chỉ lấy các đề công khai đã được Admin duyệt
            stmt = stmt.where(Exam.is_public == True, Exam.status == 'published')
    else:
        # Khách vãng lai: chỉ thấy đề thi public
        stmt = stmt.where(Exam.is_public == True, Exam.status == 'published')

    page = max(1, int(page or 1))
    per_page = min(max(1, int(per_page or 10)), 100)
    offset = (page - 1) * per_page
    count_stmt = stmt.with_only_columns(func.count(Exam.id))
    question_count = (
        select(func.count()).select_from(ExamQuestion)
        .where(ExamQuestion.exam_id == Exam.id)
        .scalar_subquery().label('questions_count')
    )
    stmt = stmt.order_by(Exam.created_at.desc(), Exam.id.desc()).offset(offset).limit(per_page)
    if cards:
        stmt = stmt.with_only_columns(
            Exam.id, Exam.title, Exam.grade, Exam.difficulty, Exam.type,
            Exam.duration_minutes, Exam.total_score, User.name.label('author_name'),
            func.nullif(Exam.pdf_url, '').is_not(None).label('has_pdf'),
            question_count,
        ).outerjoin(User, User.id == Exam.created_by)
        items = [dict(row) for row in db.session.execute(stmt).mappings()]
    else:
        stmt = stmt.add_columns(question_count).options(
            joinedload(Exam.author).load_only(User.name),
            selectinload(Exam.shares).load_only(ExamShare.email, ExamShare.exam_id),
        )
        items = db.session.execute(stmt).all()

    if len(items) < per_page and (items or not offset):
        total = offset + len(items)
    else:
        total = db.session.scalar(count_stmt)
    return items, total


def save(exam: Exam) -> Exam:
    return base_repo.save(exam)


def save_share(share: ExamShare) -> ExamShare:
    return base_repo.save(share)


def delete_by_id(exam_id: int) -> bool:
    return base_repo.delete_by_id(Exam, exam_id)
