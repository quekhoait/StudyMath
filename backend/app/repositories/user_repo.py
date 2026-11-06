from typing import Optional, List, Tuple
from sqlalchemy import select, func, or_
from app.models.base_model import db
from app.models.user_model import User, SchoolClass
from app.repositories import base_repo


def get_by_id(user_id: int) -> Optional[User]:
    return base_repo.get_by_id(User, user_id)


def get_by_email(email: str) -> Optional[User]:
    if not email:
        return None
    stmt = select(User).where(User.email == email.strip().lower())
    return db.session.scalar(stmt)


def get_by_google_id(google_id: str) -> Optional[User]:
    if not google_id:
        return None
    stmt = select(User).where(User.google_id == google_id)
    return db.session.scalar(stmt)


def get_all_by_role(role: str) -> List[User]:
    stmt = select(User).where(User.role == role)
    return list(db.session.scalars(stmt).all())


def filter_users(
    role: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    per_page: int = 20
) -> Tuple[List[User], int]:
    stmt = select(User)

    if role and role != 'all':
        stmt = stmt.where(User.role == role)

    if search:
        kw = f"%{search.strip().lower()}%"
        stmt = stmt.where(or_(User.name.ilike(kw), User.email.ilike(kw)))

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = db.session.scalar(count_stmt) or 0

    stmt = stmt.order_by(User.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    items = list(db.session.scalars(stmt).all())

    return items, total


def get_all_classes() -> List[SchoolClass]:
    return list(db.session.scalars(select(SchoolClass)).all())


def save(user: User) -> User:
    return base_repo.save(user)


def delete_by_id(user_id: int) -> bool:
    user = get_by_id(user_id)
    if user:
        db.session.delete(user)
        db.session.commit()
        return True
    return False
