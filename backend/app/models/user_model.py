from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from app.models.base_model import db, BaseModel

# Bảng quan hệ nhiều-nhiều giữa học sinh và lớp học
class_students = db.Table(
    'student_classes',
    db.Column('student_id', db.Integer, db.ForeignKey('users.id'), primary_key=True),
    db.Column('class_id', db.Integer, db.ForeignKey('classes.id'), primary_key=True),
    db.Column('joined_at', db.DateTime, default=datetime.utcnow)
)


class User(BaseModel):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=True)
    role = db.Column(db.String(50), default='student', nullable=False, index=True)  # 'admin', 'teacher', 'student'
    google_id = db.Column(db.String(191), unique=True, nullable=True)
    avatar = db.Column(db.String(500), nullable=True)
    provider = db.Column(db.String(50), default='local')  # 'local', 'google'
    is_active = db.Column(db.Boolean, default=True, index=True)
    email_verified = db.Column(db.Boolean, default=False)
    gemini_api_key = db.Column(db.String(255), nullable=True)
    ai_provider = db.Column(db.String(50), default='gemini')  # 'gemini', 'groq'
    groq_api_key = db.Column(db.String(255), nullable=True)

    # Hệ thống giữ chuỗi học tập (Streak)
    current_streak = db.Column(db.Integer, default=0)
    longest_streak = db.Column(db.Integer, default=0)
    last_study_date = db.Column(db.Date, nullable=True)
    streak_freezes = db.Column(db.Integer, default=0)
    last_freeze_used_date = db.Column(db.Date, nullable=True)

    # Relationships
    classes = db.relationship('SchoolClass', secondary=class_students, backref=db.backref('students', lazy='dynamic'))
    submissions = db.relationship('Submission', backref='student', lazy=True)

    def set_password(self, password):
        if password:
            self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        if not self.password_hash:
            return False
        return check_password_hash(self.password_hash, password)

    @property
    def selected_ai_provider(self):
        # Keep the provider slot selected by existing users. Groq needs its own key.
        return 'groq' if self.ai_provider in ('groq', 'deepseek') else 'gemini'

    def to_dict(self, include_sensitive: bool = False):
        provider_name = self.selected_ai_provider
        has_gemini = bool(self.gemini_api_key and self.gemini_api_key.strip())
        has_groq = bool(self.groq_api_key and self.groq_api_key.strip())
        has_active_ai_key = has_groq if provider_name == 'groq' else has_gemini

        data = {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'role': self.role,
            'avatar': self.avatar,
            'provider': self.provider,
            'is_active': self.is_active,
            'email_verified': self.email_verified,
            'ai_provider': provider_name,
            'has_ai_api_key': has_active_ai_key,
            'has_gemini_api_key': has_gemini,
            'has_groq_api_key': has_groq,
            'current_streak': self.current_streak or 0,
            'longest_streak': self.longest_streak or 0,
            'streak_freezes': self.streak_freezes or 0,
            'last_study_date': self.last_study_date.isoformat() if self.last_study_date else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if hasattr(self, 'updated_at') and self.updated_at else None
        }
        if include_sensitive:
            data['gemini_api_key'] = self.gemini_api_key
            data['groq_api_key'] = self.groq_api_key
            data['google_id'] = self.google_id
        return data


class SchoolClass(BaseModel):
    __tablename__ = 'classes'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    grade = db.Column(db.Integer, nullable=False, index=True)  # 6, 7, 8, 9
    description = db.Column(db.Text, nullable=True)
    teacher_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True, index=True)

    teacher = db.relationship('User', foreign_keys=[teacher_id])

    def to_dict(self, include_students=False):
        data = {
            'id': self.id,
            'name': self.name,
            'grade': self.grade,
            'description': self.description,
            'teacher': self.teacher.to_dict() if self.teacher else None,
            'students_count': self.students.count() if hasattr(self, 'students') else 0
        }
        if include_students and hasattr(self, 'students'):
            data['students'] = [s.to_dict() for s in self.students]
        return data

