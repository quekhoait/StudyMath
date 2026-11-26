from app.controllers.auth_controller import auth_api
from app.controllers.exam_controller import exam_api
from app.controllers.question_controller import question_api
from app.controllers.assignment_controller import assignment_api
from app.controllers.stats_controller import stats_api
from app.controllers.ai_controller import ai_api
from app.controllers.user_controller import user_api
from app.controllers.class_controller import class_api
from app.controllers.grade_controller import grade_api
from app.controllers.upload_controller import upload_api
from app.controllers.notification_controller import notification_bp

controllers_blueprints = [
    auth_api,
    exam_api,
    question_api,
    assignment_api,
    stats_api,
    ai_api,
    user_api,
    class_api,
    grade_api,
    upload_api,
    notification_bp,
]

__all__ = [
    'auth_api',
    'exam_api',
    'question_api',
    'assignment_api',
    'stats_api',
    'ai_api',
    'user_api',
    'class_api',
    'grade_api',
    'upload_api',
    'notification_bp',
    'controllers_blueprints',
]
