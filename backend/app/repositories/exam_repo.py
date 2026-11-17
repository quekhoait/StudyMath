from typing import Optional, List, Tuple
from sqlalchemy import select, func, or_
from app.models.base_model import db
from app.models.exam_model import Exam, ExamQuestion, ExamShare
from app.repositories import base_repo


def get_by_id(exam_id: int) -> Optional[Exam]:
    return base_repo.get_by_id(Exam, exam_id)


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
    per_page: int = 10
) -> Tuple[List[Exam], int]:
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
        # Đối với Admin: chỉ nhìn thấy các đề mà giáo viên muốn chuyển qua public (chờ duyệt, đã công khai, bị từ chối)
        # hoặc đề do chính Admin tạo, KHÔNG nhìn thấy các đề riêng tư (private) của giáo viên.
        stmt = stmt.where(
            or_(
                Exam.created_by == current_user_id,
                Exam.status.in_(['pending_review', 'published', 'rejected']),
                Exam.is_public == True
            )
        )
    elif current_user_role == 'teacher':
        # Ở vai trò Giáo viên:
        # Nếu yêu cầu xem kho đề công khai:
        if scope == 'public':
            stmt = stmt.where(Exam.is_public == True, Exam.status == 'published')
        elif scope == 'all':
            stmt = stmt.where(
                or_(
                    Exam.is_public == True,
                    Exam.created_by == current_user_id
                )
            )
        else:
            # Mặc định trong Quản lý đề thi: Giáo viên CHỈ quản lý các đề do chính mình tạo
            stmt = stmt.where(Exam.created_by == current_user_id)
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

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = db.session.scalar(count_stmt) or 0

    stmt = stmt.order_by(Exam.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    items = list(db.session.scalars(stmt).all())

    return items, total


def save(exam: Exam) -> Exam:
    return base_repo.save(exam)


def save_share(share: ExamShare) -> ExamShare:
    return base_repo.save(share)


def delete_by_id(exam_id: int) -> bool:
    return base_repo.delete_by_id(Exam, exam_id)
