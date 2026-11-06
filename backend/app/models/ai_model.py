from app.models.base_model import db, BaseModel


class AiImportJob(BaseModel):
    __tablename__ = 'ai_import_jobs'

    id = db.Column(db.Integer, primary_key=True)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    query = db.Column(db.String(500), nullable=False)
    grade = db.Column(db.Integer, nullable=True)
    chapter_id = db.Column(db.Integer, nullable=True)
    topic_id = db.Column(db.Integer, nullable=True)
    status = db.Column(db.String(50), default='completed')  # 'pending', 'running', 'completed', 'failed'
    result_count = db.Column(db.Integer, default=0)
    approved_count = db.Column(db.Integer, default=0)

    results = db.relationship('AiImportResult', backref='job', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'query': self.query,
            'grade': self.grade,
            'status': self.status,
            'result_count': self.result_count,
            'approved_count': self.approved_count,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M') if self.created_at else None,
            'results': [r.to_dict() for r in self.results]
        }


class AiImportResult(BaseModel):
    __tablename__ = 'ai_import_results'

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey('ai_import_jobs.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=True)
    content = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), default='single')
    difficulty = db.Column(db.String(50), default='medium')
    options_json = db.Column(db.JSON, nullable=True)
    solution = db.Column(db.Text, nullable=True)
    source_url = db.Column(db.String(500), nullable=True)
    status = db.Column(db.String(50), default='pending')  # 'pending', 'approved', 'rejected'
    reviewed_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'job_id': self.job_id,
            'content': self.content,
            'type': self.type,
            'difficulty': self.difficulty,
            'options': self.options_json or [],
            'solution': self.solution,
            'source_url': self.source_url,
            'status': self.status
        }

