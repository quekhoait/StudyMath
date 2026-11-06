from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func

db = SQLAlchemy()


class BaseModel(db.Model):
    """
    Base Model trừu tượng cung cấp các cột thời gian chuẩn hóa.
    """
    __abstract__ = True

    created_at = db.Column(db.DateTime, default=datetime.utcnow, server_default=func.now())
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, server_default=func.now())

