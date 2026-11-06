from typing import TypeVar, Optional, Type, List
from sqlalchemy import select
from app.models.base_model import db
from app.models.soft_delete_model import SoftDeleteModel

T = TypeVar('T')


def get_by_id(model: Type[T], entity_id: int, include_deleted: bool = False) -> Optional[T]:
    """Lấy 1 bản ghi theo ID."""
    stmt = select(model).where(model.id == entity_id)
    if not include_deleted and issubclass(model, SoftDeleteModel):
        stmt = stmt.where(model.deleted_at.is_(None))
    return db.session.scalar(stmt)


def get_all(model: Type[T], include_deleted: bool = False) -> List[T]:
    """Lấy tất cả bản ghi (mặc định loại trừ bản ghi đã xóa mềm)."""
    stmt = select(model)
    if not include_deleted and issubclass(model, SoftDeleteModel):
        stmt = stmt.where(model.deleted_at.is_(None))
    return list(db.session.scalars(stmt).all())


def save(entity: T) -> T:
    """Thêm mới hoặc Cập nhật 1 bản ghi vào cơ sở dữ liệu."""
    db.session.add(entity)
    db.session.commit()
    db.session.refresh(entity)
    return entity


def save_all(entities: List[T]) -> List[T]:
    """Thêm mới hoặc Cập nhật danh sách bản ghi."""
    db.session.add_all(entities)
    db.session.commit()
    return entities


def delete(entity: T, hard_delete: bool = False) -> bool:
    """Xóa entity (mặc định xóa mềm nếu model kế thừa SoftDeleteModel)."""
    if not hard_delete and isinstance(entity, SoftDeleteModel):
        entity.soft_delete()
    else:
        db.session.delete(entity)
    db.session.commit()
    return True


def delete_by_id(model: Type[T], entity_id: int, hard_delete: bool = False) -> bool:
    """Xóa bản ghi theo ID."""
    entity = get_by_id(model, entity_id, include_deleted=True)
    if entity:
        return delete(entity, hard_delete=hard_delete)
    return False


def restore(entity: T) -> bool:
    """Khôi phục bản ghi đã bị xóa mềm."""
    if isinstance(entity, SoftDeleteModel):
        entity.restore()
        db.session.commit()
        return True
    return False


def restore_by_id(model: Type[T], entity_id: int) -> bool:
    """Khôi phục bản ghi đã xóa mềm theo ID."""
    entity = get_by_id(model, entity_id, include_deleted=True)
    if entity:
        return restore(entity)
    return False

