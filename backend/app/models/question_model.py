from app.models.base_model import db, BaseModel
from app.models.soft_delete_model import SoftDeleteModel


class Question(SoftDeleteModel):
    __tablename__ = 'questions'

    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=True)
    chapter_id = db.Column(db.Integer, db.ForeignKey('chapters.id'), nullable=True)
    topic_id = db.Column(db.Integer, db.ForeignKey('topics.id'), nullable=True)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    type = db.Column(db.String(50), default='single')  # 'single', 'multiple', 'true_false', 'fill', 'essay'
    content = db.Column(db.Text, nullable=False)
    difficulty = db.Column(db.String(50), default='medium')  # 'easy', 'medium', 'hard', 'very_hard'
    has_image = db.Column(db.Boolean, default=False)
    image_url = db.Column(db.String(500), nullable=True)
    source = db.Column(db.String(500), nullable=True)
    ai_generated = db.Column(db.Boolean, default=False)
    status = db.Column(db.String(50), default='published')  # 'draft', 'pending_review', 'published', 'rejected'
    solution = db.Column(db.Text, nullable=True)
    solution_image_url = db.Column(db.Text, nullable=True)

    options = db.relationship('QuestionOption', backref='question', lazy=True, cascade='all, delete-orphan')

    def to_dict(self, include_correct=True):
        return {
            'id': self.id,
            'subject_id': self.subject_id,
            'chapter_id': self.chapter_id,
            'topic_id': self.topic_id,
            'type': self.type,
            'content': self.content,
            'difficulty': self.difficulty,
            'has_image': self.has_image,
            'image_url': self.image_url,
            'source': self.source,
            'ai_generated': self.ai_generated,
            'status': self.status,
            'solution': self.solution if include_correct else None,
            'solution_image_url': self.solution_image_url if include_correct else None,
            'options': [opt.to_dict(include_correct) for opt in self.options],
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class QuestionOption(BaseModel):
    __tablename__ = 'question_options'

    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    label = db.Column(db.String(10), nullable=False)  # 'A', 'B', 'C', 'D'
    content = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, default=False)

    def to_dict(self, include_correct=True):
        data = {
            'id': self.id,
            'question_id': self.question_id,
            'label': self.label,
            'content': self.content,
        }
        if include_correct:
            data['is_correct'] = self.is_correct
        return data

