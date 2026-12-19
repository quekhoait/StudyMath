from datetime import datetime
from sqlalchemy.dialects.mysql import LONGTEXT
from app.models.base_model import db, BaseModel
from app.models.soft_delete_model import SoftDeleteModel


class Exam(SoftDeleteModel):
    __tablename__ = 'exams'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=True)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True, index=True)
    type = db.Column(db.String(50), default='test', index=True)  # 'practice', 'test', 'assignment'
    duration_minutes = db.Column(db.Integer, default=45)
    total_score = db.Column(db.Float, default=10.0)
    difficulty = db.Column(db.String(50), default='medium', index=True)
    grade = db.Column(db.Integer, default=9, index=True)
    semester = db.Column(db.Integer, nullable=True)
    is_public = db.Column(db.Boolean, default=True, index=True)
    status = db.Column(db.String(50), default='published', index=True)  # 'published', 'pending_review', 'private', 'draft', 'rejected'
    pdf_url = db.Column(db.Text().with_variant(LONGTEXT, 'mysql'), nullable=True)
    show_solution_mode = db.Column(db.String(50), default='after_submit')  # 'during', 'after_submit', 'never'

    # Relationships
    questions = db.relationship('ExamQuestion', backref='exam', lazy=True, cascade='all, delete-orphan')
    shares = db.relationship('ExamShare', backref='exam', lazy=True, cascade='all, delete-orphan')
    author = db.relationship('User', foreign_keys=[created_by])

    @property
    def results_hidden(self):
        return self.show_solution_mode == 'never'

    def to_dict(self, include_questions=False, include_correct=False, include_shares=False, *, questions_count=None):
        data = {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'type': self.type,
            'duration_minutes': self.duration_minutes,
            'total_score': self.total_score,
            'difficulty': self.difficulty,
            'grade': self.grade,
            'semester': self.semester,
            'is_public': self.is_public,
            'status': self.status,
            'pdf_url': self.pdf_url,
            'show_solution_mode': self.show_solution_mode or 'after_submit',
            'created_by': self.created_by,
            'author_name': self.author.name if self.author else None,
            'questions_count': len(self.questions) if questions_count is None else questions_count,
            'shared_emails': [s.email for s in self.shares] if include_shares else [],
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
        if include_questions:
            can_see_correct = include_correct or (self.show_solution_mode == 'during')
            data['questions'] = [
                {
                    **eq.question.to_dict(include_correct=can_see_correct),
                    'order_index': eq.order_index,
                    'section_index': eq.section_index,
                    'section_title': eq.section_title,
                    'score': eq.score
                }
                for eq in sorted(self.questions, key=lambda x: x.order_index)
                if eq.question is not None
            ]
        return data


class ExamQuestion(BaseModel):
    __tablename__ = 'exam_questions'

    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=False, index=True)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False, index=True)
    order_index = db.Column(db.Integer, default=1)
    section_index = db.Column(db.Integer, nullable=True)
    section_title = db.Column(db.String(255), nullable=True)
    score = db.Column(db.Float, default=1.0)

    question = db.relationship('Question')


class ExamShare(BaseModel):
    """
    Lưu quyền truy cập đề thi Private dành riêng cho các email học sinh được chia sẻ.
    """
    __tablename__ = 'exam_shares'

    id = db.Column(db.Integer, primary_key=True)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=False, index=True)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True, index=True)
    email = db.Column(db.String(150), nullable=False, index=True)
    shared_at = db.Column(db.DateTime, default=datetime.utcnow)

    student = db.relationship('User', foreign_keys=[student_id])

    def to_dict(self):
        return {
            'id': self.id,
            'exam_id': self.exam_id,
            'student_id': self.student_id,
            'email': self.email,
            'shared_at': self.shared_at.isoformat() if self.shared_at else None
        }
