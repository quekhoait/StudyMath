from typing import Optional, List, Tuple
from sqlalchemy import or_
from app.models.base_model import db
from app.models.user_model import User, SchoolClass
from app.dto.auth_dto import UserProfileDto


def find_one(**kwargs) -> Optional[User]:
    """Tìm 1 user theo thuộc tính tùy biến (ví dụ: find_one(id=1), find_one(email='a@b.com'))"""
    return User.query.filter_by(**kwargs).first()


def find_by_id(user_id: int) -> Optional[User]:
    return User.query.filter_by(id=user_id).first()


def find_by_email(email: str) -> Optional[User]:
    if not email:
        return None
    return User.query.filter_by(email=email.strip().lower()).first()


def find_by_google_id(google_id: str) -> Optional[User]:
    if not google_id:
        return None
    return User.query.filter_by(google_id=google_id).first()


def create_user(
    name: str,
    email: str,
    password: Optional[str] = None,
    role: str = 'student',
    provider: str = 'local',
    google_id: Optional[str] = None,
    avatar: Optional[str] = None,
    email_verified: bool = False,
    is_active: bool = True
) -> User:
    user = User(
        name=name,
        email=email.strip().lower(),
        role=role,
        provider=provider,
        google_id=google_id,
        avatar=avatar,
        email_verified=email_verified,
        is_active=is_active
    )
    if password:
        user.set_password(password)

    db.session.add(user)
    db.session.flush()
    return user


def update_user_profile(user: User, profile_data: UserProfileDto) -> User:
    """Cập nhật thông tin profile của user từ UserProfileDto"""
    if profile_data.name is not None and profile_data.name.strip():
        user.name = profile_data.name.strip()
    if profile_data.avatar is not None:
        user.avatar = profile_data.avatar
    if profile_data.new_password:
        user.set_password(profile_data.new_password)
    if hasattr(profile_data, 'gemini_api_key') and profile_data.gemini_api_key is not None:
        key_val = profile_data.gemini_api_key.strip()
        user.gemini_api_key = key_val if key_val else None
    if hasattr(profile_data, 'ai_provider') and profile_data.ai_provider in ('gemini', 'groq'):
        user.ai_provider = profile_data.ai_provider
    if hasattr(profile_data, 'groq_api_key') and profile_data.groq_api_key is not None:
        groq_key = profile_data.groq_api_key.strip()
        user.groq_api_key = groq_key if groq_key else None

    db.session.flush()
    return user


def update_user(user: User, **kwargs) -> User:
    """Cập nhật các trường tùy biến của user"""
    for key, value in kwargs.items():
        if hasattr(user, key):
            setattr(user, key, value)
    db.session.flush()
    return user


# Aliases tương thích ngược
get_by_id = find_by_id
get_by_email = find_by_email
get_by_google_id = find_by_google_id


def get_all_by_role(role: str) -> List[User]:
    return User.query.filter_by(role=role).all()


def filter_users(
    role: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    per_page: int = 20
) -> Tuple[List[User], int]:
    query = User.query

    if role and role != 'all':
        query = query.filter_by(role=role)

    if search:
        kw = f"%{search.strip().lower()}%"
        query = query.filter(or_(User.name.ilike(kw), User.email.ilike(kw)))

    total = query.count()
    items = query.order_by(User.created_at.desc()).offset((page - 1) * per_page).limit(per_page).all()

    return items, total


def get_all_classes() -> List[SchoolClass]:
    return SchoolClass.query.all()


def save(user: User) -> User:
    db.session.add(user)
    db.session.flush()
    return user


def delete_by_id(user_id: int) -> bool:
    user = find_by_id(user_id)
    if user:
        db.session.delete(user)
        db.session.flush()
        return True
    return False

