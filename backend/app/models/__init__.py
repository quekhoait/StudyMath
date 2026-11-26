from app.models.base_model import db, BaseModel
from app.models.soft_delete_model import SoftDeleteModel
from app.models.user_model import User, SchoolClass, class_students
from app.models.curriculum_model import Subject, Chapter, Topic
from app.models.question_model import Question, QuestionOption
from app.models.exam_model import Exam, ExamQuestion, ExamShare
from app.models.assignment_model import (
    Assignment, AssignmentTarget, Submission, SubmissionAnswer, Grade
)
from app.models.ai_model import AiImportJob, AiImportResult
from app.models.otp_model import EmailOTP
from app.models.notification_model import Notification

__all__ = [
    'db',
    'BaseModel',
    'SoftDeleteModel',
    'User',
    'SchoolClass',
    'class_students',
    'Subject',
    'Chapter',
    'Topic',
    'Question',
    'QuestionOption',
    'Exam',
    'ExamQuestion',
    'ExamShare',
    'Assignment',
    'AssignmentTarget',
    'Submission',
    'SubmissionAnswer',
    'Grade',
    'AiImportJob',
    'AiImportResult',
    'EmailOTP',
    'Notification',
]

