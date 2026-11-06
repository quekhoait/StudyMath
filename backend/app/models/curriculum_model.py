from app.models.base_model import db, BaseModel


class Subject(BaseModel):
    __tablename__ = 'subjects'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    grade = db.Column(db.Integer, nullable=False)  # 6, 7, 8, 9
    semester = db.Column(db.Integer, nullable=True)
    description = db.Column(db.Text, nullable=True)

    chapters = db.relationship('Chapter', backref='subject', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'grade': self.grade,
            'semester': self.semester,
            'description': self.description,
            'chapters': [c.to_dict() for c in self.chapters]
        }


class Chapter(BaseModel):
    __tablename__ = 'chapters'

    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    order_index = db.Column(db.Integer, default=0)

    topics = db.relationship('Topic', backref='chapter', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'subject_id': self.subject_id,
            'name': self.name,
            'order_index': self.order_index,
            'topics': [t.to_dict() for t in self.topics]
        }


class Topic(BaseModel):
    __tablename__ = 'topics'

    id = db.Column(db.Integer, primary_key=True)
    chapter_id = db.Column(db.Integer, db.ForeignKey('chapters.id'), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=True)
    order_index = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            'id': self.id,
            'chapter_id': self.chapter_id,
            'name': self.name,
            'description': self.description,
            'order_index': self.order_index
        }

