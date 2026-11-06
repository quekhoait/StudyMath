from .auth_routes import auth_bp
from .user_routes import user_bp
from .question_routes import question_bp
from .exam_routes import exam_bp
from .assignment_routes import assignment_bp
from .grade_routes import grade_bp
from .stats_routes import stats_bp
from .ai_routes import ai_bp

__all__ = [
    'auth_bp',
    'user_bp',
    'question_bp',
    'exam_bp',
    'assignment_bp',
    'grade_bp',
    'stats_bp',
    'ai_bp'
]

