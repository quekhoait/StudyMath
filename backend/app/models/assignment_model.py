from datetime import datetime
from sqlalchemy.dialects.mysql import LONGTEXT
from app.models.base_model import db, BaseModel


class Assignment(BaseModel):
    __tablename__ = 'assignments'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=True)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=True, index=True)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True, index=True)
    start_at = db.Column(db.DateTime, default=datetime.utcnow)
    due_at = db.Column(db.DateTime, nullable=False, index=True)
    allow_late = db.Column(db.Boolean, default=True)
    pdf_url = db.Column(db.Text().with_variant(LONGTEXT, 'mysql'), nullable=True)

    creator = db.relationship('User', foreign_keys=[created_by])
    exam = db.relationship('Exam', foreign_keys=[exam_id])
    targets = db.relationship('AssignmentTarget', backref='assignment', lazy=True, cascade='all, delete-orphan')
    submissions = db.relationship('Submission', backref='assignment', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'pdf_url': self.pdf_url,
            'exam_id': self.exam_id,
            'start_at': self.start_at.strftime('%Y-%m-%d %H:%M') if self.start_at else None,
            'due_at': self.due_at.strftime('%Y-%m-%d %H:%M') if self.due_at else None,
            'allow_late': self.allow_late,
            'creator': {'id': self.creator.id, 'name': self.creator.name} if self.creator else None,
            'exam': self.exam.to_dict() if self.exam else None,
            'submissions_count': len(self.submissions),
            'targets': [t.to_dict() for t in self.targets]
        }


class AssignmentTarget(BaseModel):
    __tablename__ = 'assignment_targets'
    __table_args__ = (
        db.Index('idx_assignment_target_lookup', 'target_type', 'target_id'),
    )

    id = db.Column(db.Integer, primary_key=True)
    assignment_id = db.Column(db.Integer, db.ForeignKey('assignments.id'), nullable=False, index=True)
    target_type = db.Column(db.String(50), default='class')  # 'class', 'student'
    target_id = db.Column(db.Integer, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'assignment_id': self.assignment_id,
            'target_type': self.target_type,
            'target_id': self.target_id
        }


class Submission(BaseModel):
    __tablename__ = 'submissions'
    __table_args__ = (
        db.Index('idx_submissions_assignment_status', 'assignment_id', 'status'),
        db.Index('idx_submissions_exam_student', 'exam_id', 'student_id'),
        db.Index('idx_submissions_student_status', 'student_id', 'status'),
    )

    id = db.Column(db.Integer, primary_key=True)
    assignment_id = db.Column(db.Integer, db.ForeignKey('assignments.id'), nullable=True, index=True)
    exam_id = db.Column(db.Integer, db.ForeignKey('exams.id'), nullable=True, index=True)
    student_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    submitted_at = db.Column(db.DateTime, nullable=True)
    score = db.Column(db.Float, nullable=True)
    status = db.Column(db.String(50), default='in_progress', index=True)  # 'in_progress', 'submitted', 'graded'
    is_late = db.Column(db.Boolean, default=False)
    file_url = db.Column(db.Text().with_variant(LONGTEXT, 'mysql'), nullable=True)

    exam = db.relationship('Exam', foreign_keys=[exam_id])
    answers = db.relationship('SubmissionAnswer', backref='submission', lazy=True, cascade='all, delete-orphan')
    grade_obj = db.relationship('Grade', backref='submission', uselist=False, cascade='all, delete-orphan')

    @property
    def results_hidden(self):
        if self.exam and self.exam.results_hidden:
            return True
        return bool(self.assignment and self.assignment.exam and self.assignment.exam.results_hidden)

    def receipt(self):
        return {'submission_id': self.id, 'show_solution_mode': 'never'}

    def to_dict(self):
        return {
            'id': self.id,
            'assignment_id': self.assignment_id,
            'exam_id': self.exam_id,
            'student_id': self.student_id,
            'student_name': self.student.name if self.student else None,
            'student_email': self.student.email if self.student else None,
            'assignment_title': self.assignment.title if self.assignment else None,
            'exam_title': self.exam.title if self.exam else None,
            'started_at': self.started_at.strftime('%Y-%m-%d %H:%M') if self.started_at else None,
            'submitted_at': self.submitted_at.strftime('%Y-%m-%d %H:%M') if self.submitted_at else None,
            'score': self.score,
            'status': self.status,
            'is_late': self.is_late,
            'file_url': self.file_url,
            'feedback': self.grade_obj.feedback if self.grade_obj else None,
            'grade': self.grade_obj.to_dict() if self.grade_obj else None
        }


class SubmissionAnswer(BaseModel):
    __tablename__ = 'submission_answers'
    __table_args__ = (
        db.Index('idx_submission_answers_sub_q', 'submission_id', 'question_id'),
    )

    id = db.Column(db.Integer, primary_key=True)
    submission_id = db.Column(db.Integer, db.ForeignKey('submissions.id'), nullable=False, index=True)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False, index=True)
    answer = db.Column(db.Text, nullable=True)
    is_correct = db.Column(db.Boolean, nullable=True)
    score = db.Column(db.Float, nullable=True)
    feedback = db.Column(db.Text, nullable=True)

    question = db.relationship('Question')

    def to_dict(self):
        return {
            'id': self.id,
            'submission_id': self.submission_id,
            'question_id': self.question_id,
            'answer': self.answer,
            'is_correct': self.is_correct,
            'score': self.score,
            'feedback': self.feedback
        }


class Grade(BaseModel):
    __tablename__ = 'grades'

    id = db.Column(db.Integer, primary_key=True)
    submission_id = db.Column(db.Integer, db.ForeignKey('submissions.id'), unique=True, nullable=False)
    graded_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    total_score = db.Column(db.Float, nullable=False)
    feedback = db.Column(db.Text, nullable=True)
    graded_at = db.Column(db.DateTime, default=datetime.utcnow)

    grader = db.relationship('User', foreign_keys=[graded_by])

    def to_dict(self):
        return {
            'id': self.id,
            'submission_id': self.submission_id,
            'graded_by': self.graded_by,
            'total_score': self.total_score,
            'feedback': self.feedback,
            'graded_at': self.graded_at.strftime('%Y-%m-%d %H:%M') if self.graded_at else None
        }

