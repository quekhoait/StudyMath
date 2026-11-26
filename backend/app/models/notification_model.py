from datetime import datetime
import json
from app.models.base_model import db, BaseModel


class Notification(BaseModel):
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    title = db.Column(db.String(255), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), nullable=False, default='system')  # 'new_assignment', 'assignment_submitted', 'assignment_graded', 'system'
    data = db.Column(db.Text, nullable=True)  # JSON-encoded extra payload
    is_read = db.Column(db.Boolean, default=False, nullable=False, index=True)

    user = db.relationship('User', backref=db.backref('notifications', lazy='dynamic', cascade='all, delete-orphan'))

    def set_data(self, data_obj):
        if data_obj is not None:
            self.data = json.dumps(data_obj, ensure_ascii=False)
        else:
            self.data = None

    def get_data(self):
        if not self.data:
            return {}
        try:
            return json.loads(self.data)
        except Exception:
            return {}

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'type': self.type,
            'data': self.get_data(),
            'is_read': self.is_read,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None,
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S') if self.updated_at else None,
        }
