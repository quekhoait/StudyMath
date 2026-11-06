from datetime import datetime
from app.models.base_model import db, BaseModel


class SoftDeleteModel(BaseModel):
    """
    Model hỗ trợ xóa mềm (Soft Delete) theo chuẩn EventBooking.
    """
    __abstract__ = True

    deleted_at = db.Column(db.DateTime, nullable=True)

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None

    def soft_delete(self):
        self.deleted_at = datetime.utcnow()

    def restore(self):
        self.deleted_at = None

