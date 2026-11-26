from typing import Optional, List, Tuple
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from app.models.base_model import db
from app.models.question_model import Question, QuestionOption
from app.repositories import base_repo


def get_by_id(question_id: int) -> Optional[Question]:
    stmt = (
        select(Question)
        .where(Question.id == question_id, Question.deleted_at.is_(None))
        .options(selectinload(Question.options))
    )
    return db.session.scalar(stmt)


def filter_questions(
    grade: Optional[int] = None,
    topic_id: Optional[int] = None,
    difficulty: Optional[str] = None,
    type_: Optional[str] = None,
    page: int = 1,
    per_page: int = 20
) -> Tuple[List[Question], int]:
    page = max(1, int(page or 1))
    per_page = min(max(1, int(per_page or 20)), 100)
    stmt = select(Question).where(Question.deleted_at.is_(None))

    if topic_id:
        stmt = stmt.where(Question.topic_id == topic_id)
    if difficulty:
        stmt = stmt.where(Question.difficulty == difficulty)
    if type_:
        stmt = stmt.where(Question.type == type_)

    # Count total
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = db.session.scalar(count_stmt) or 0

    # Pagination + Eager load options tránh N+1 queries
    stmt = (
        stmt.options(selectinload(Question.options))
        .order_by(Question.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    items = list(db.session.scalars(stmt).all())

    return items, total


def save(question: Question) -> Question:
    return base_repo.save(question)


def delete_by_id(question_id: int) -> bool:
    return base_repo.delete_by_id(Question, question_id)

