import os
import re
from flask import Flask, jsonify, request, make_response
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from app.config import Config
from app.models.base_model import db
from app.controllers import controllers_blueprints
from app.utils.exception import init_error_handlers
from app.utils.json import NewPackage, StatusResponse


class PrefixMiddleware:
    """Tự động điều hướng các request không có tiền tố /api (ví dụ /auth/login) thành /api/auth/login"""
    def __init__(self, wsgi_app):
        self.wsgi_app = wsgi_app

    def __call__(self, environ, start_response):
        path_info = environ.get('PATH_INFO', '')
        if not path_info.startswith('/api') and path_info not in ('/health', '/', ''):
            known_prefixes = (
                '/auth', '/exams', '/questions', '/assignments',
                '/statistics', '/ai', '/users', '/classes',
                '/upload', '/grades', '/subjects', '/notifications'
            )
            for prefix in known_prefixes:
                if path_info.startswith(prefix):
                    environ['PATH_INFO'] = '/api' + path_info
                    break
        return self.wsgi_app(environ, start_response)


def ensure_mysql_database(uri: str):
    """Tự động tạo database MySQL nếu chưa tồn tại"""
    if not uri or not uri.startswith('mysql'):
        return
    try:
        import pymysql
        from urllib.parse import urlparse, unquote

        clean_uri = uri.replace('mysql+pymysql://', 'mysql://')
        parsed = urlparse(clean_uri)

        user = unquote(parsed.username) if parsed.username else 'root'
        password = unquote(parsed.password) if parsed.password else ''
        host = parsed.hostname or '127.0.0.1'
        if host == 'localhost':
            host = '127.0.0.1'
        port = parsed.port or 3306
        dbname = parsed.path.lstrip('/')

        if dbname:
            conn = pymysql.connect(
                host=host,
                port=port,
                user=user,
                password=password,
                charset='utf8mb4'
            )
            with conn.cursor() as cursor:
                cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{dbname}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
            conn.commit()
            conn.close()
            print(f">>> [MySQL] Đã kiểm tra/khởi tạo cơ sở dữ liệu '{dbname}' thành công!")
    except Exception as e:
        print(f">>> [MySQL] Thông báo kết nối: {e}")


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Middleware tự động điều hướng nếu gọi thiếu /api (ví dụ /auth/login -> /api/auth/login)
    app.wsgi_app = PrefixMiddleware(app.wsgi_app)

    # Danh sách các domain được phép truy cập CORS
    allowed_origins = [
        "https://study-math-two.vercel.app",
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ]

    custom_origins = os.getenv("CORS_ORIGINS") or app.config.get("CORS_ORIGINS", "")
    if custom_origins:
        for orig in custom_origins.split(","):
            orig = orig.strip()
            if orig and orig not in allowed_origins:
                allowed_origins.append(orig)

    def _is_origin_allowed(origin: str) -> bool:
        if not origin:
            return False
        if origin in allowed_origins or "*" in allowed_origins:
            return True
        if re.match(r"^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$", origin):
            return True
        if re.match(r"^https:\/\/study-math[a-z0-9-]*\.vercel\.app$", origin):
            return True
        return False

    # Khởi tạo CORS cho phép Frontend được cấp phép truy cập
    CORS(
        app,
        resources={
            r"/*": {
                "origins": allowed_origins + [r"^https:\/\/study-math[a-z0-9-]*\.vercel\.app$"],
                "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
                "expose_headers": ["Content-Type", "Authorization"],
                "supports_credentials": True,
                "max_age": 86400,
            }
        },
    )

    @app.before_request
    def handle_preflight():
        """Xử lý OPTIONS preflight request với kiểm tra Origin chặt chẽ"""
        if request.method == "OPTIONS":
            response = make_response()
            response.status_code = 204
            origin = request.headers.get("Origin")
            if origin and _is_origin_allowed(origin):
                response.headers["Access-Control-Allow-Origin"] = origin
                response.headers["Access-Control-Allow-Credentials"] = "true"
                response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
                response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Requested-With, Accept"
                response.headers["Access-Control-Max-Age"] = "86400"
                response.headers["Vary"] = "Origin"
            return response

    @app.after_request
    def add_cors_and_security_headers(response):
        """Bổ sung header CORS hợp lệ và Security Headers vào mọi response"""
        origin = request.headers.get("Origin")
        if origin and _is_origin_allowed(origin):
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Requested-With, Accept"
            response.headers["Vary"] = "Origin"

        # Bảo mật HTTP Headers chống MIME-sniffing & Clickjacking
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    # Tự động tạo MySQL database nếu cần
    ensure_mysql_database(app.config.get('SQLALCHEMY_DATABASE_URI', ''))

    # Khởi tạo Database & JWT
    db.init_app(app)
    jwt = JWTManager(app)

    # Khởi tạo WebSocket Socket Manager (flask-sock)
    from app.utils.socket_manager import sock
    sock.init_app(app)

    @jwt.unauthorized_loader
    def unauthorized_response(callback):
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Yêu cầu token xác thực (Unauthenticated).',
            status_code=401
        )

    @jwt.invalid_token_loader
    def invalid_token_response(callback):
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Token không hợp lệ hoặc đã hết hạn.',
            status_code=401
        )

    # Khởi tạo Global Exception Handler (chuẩn EventBooking)
    init_error_handlers(app)

    # Đăng ký các Controller Blueprints theo kiến trúc phân tầng
    for bp in controllers_blueprints:
        app.register_blueprint(bp)

    @app.route('/health')
    def health_check():
        return jsonify({
            'status': 'ok',
            'app': 'MathMaster Flask Backend',
            'architecture': 'EventBooking-like Layered Architecture'
        })

    with app.app_context():
        db.create_all()
        # Tự động đồng bộ các cột mới trong Model vào Database nếu chưa tồn tại
        try:
            from sqlalchemy import inspect, text
            inspector = inspect(db.engine)
            tables = inspector.get_table_names()
            if 'questions' in tables:
                q_cols = {c['name'] for c in inspector.get_columns('questions')}
                if 'solution_image_url' not in q_cols:
                    with db.engine.connect() as conn:
                        conn.execute(text("ALTER TABLE questions ADD COLUMN solution_image_url TEXT NULL"))
                        conn.commit()
                if 'images_json' not in q_cols:
                    with db.engine.connect() as conn:
                        conn.execute(text("ALTER TABLE questions ADD COLUMN images_json TEXT NULL"))
                        conn.commit()
            if 'question_options' in tables:
                opt_cols = {c['name'] for c in inspector.get_columns('question_options')}
                if 'image_url' not in opt_cols:
                    with db.engine.connect() as conn:
                        conn.execute(text("ALTER TABLE question_options ADD COLUMN image_url TEXT NULL"))
                        conn.commit()
            if 'users' in tables:
                u_cols = {c['name'] for c in inspector.get_columns('users')}
                user_alters = [
                    ("current_streak", "ALTER TABLE users ADD COLUMN current_streak INTEGER DEFAULT 0"),
                    ("longest_streak", "ALTER TABLE users ADD COLUMN longest_streak INTEGER DEFAULT 0"),
                    ("last_study_date", "ALTER TABLE users ADD COLUMN last_study_date DATE NULL"),
                    ("streak_freezes", "ALTER TABLE users ADD COLUMN streak_freezes INTEGER DEFAULT 0"),
                    ("last_freeze_used_date", "ALTER TABLE users ADD COLUMN last_freeze_used_date DATE NULL"),
                    ("ai_provider", "ALTER TABLE users ADD COLUMN ai_provider VARCHAR(50) DEFAULT 'gemini'"),
                    ("groq_api_key", "ALTER TABLE users ADD COLUMN groq_api_key VARCHAR(255) NULL"),
                ]
                for col_name, sql in user_alters:
                    if col_name not in u_cols:
                        with db.engine.connect() as conn:
                            conn.execute(text(sql))
                            conn.commit()
            if 'exams' in tables:
                e_cols = {c['name'] for c in inspector.get_columns('exams')}
                if 'pdf_url' not in e_cols:
                    with db.engine.connect() as conn:
                        conn.execute(text("ALTER TABLE exams ADD COLUMN pdf_url TEXT NULL"))
                        conn.commit()
                if 'show_solution_mode' not in e_cols:
                    with db.engine.connect() as conn:
                        conn.execute(text("ALTER TABLE exams ADD COLUMN show_solution_mode VARCHAR(50) DEFAULT 'after_submit'"))
                        conn.commit()

            if 'exam_questions' in tables:
                exam_question_cols = {column['name'] for column in inspector.get_columns('exam_questions')}
                if 'section_index' not in exam_question_cols:
                    with db.engine.begin() as conn:
                        conn.execute(text("ALTER TABLE exam_questions ADD COLUMN section_index INTEGER NULL"))
                if 'section_title' not in exam_question_cols:
                    with db.engine.begin() as conn:
                        conn.execute(text("ALTER TABLE exam_questions ADD COLUMN section_title VARCHAR(255) NULL"))

            # Tự động bổ sung các Index tối ưu hiệu năng cho CSDL hiện hữu
            perf_indexes = [
                ("exams", "idx_exams_creator_status", "CREATE INDEX idx_exams_creator_status ON exams (created_by, status, is_public)"),
                ("exam_questions", "idx_eq_exam_id", "CREATE INDEX idx_eq_exam_id ON exam_questions (exam_id)"),
                ("exam_shares", "idx_es_exam_id", "CREATE INDEX idx_es_exam_id ON exam_shares (exam_id)"),
                ("assignments", "idx_assign_creator", "CREATE INDEX idx_assign_creator ON assignments (created_by)"),
                ("assignment_targets", "idx_at_assignment_id", "CREATE INDEX idx_at_assignment_id ON assignment_targets (assignment_id)"),
                ("assignment_targets", "idx_at_target_lookup", "CREATE INDEX idx_at_target_lookup ON assignment_targets (target_type, target_id)"),
                ("submissions", "idx_sub_assign_status", "CREATE INDEX idx_sub_assign_status ON submissions (assignment_id, status)"),
                ("submissions", "idx_sub_exam_student", "CREATE INDEX idx_sub_exam_student ON submissions (exam_id, student_id)"),
                ("submissions", "idx_sub_student_status", "CREATE INDEX idx_sub_student_status ON submissions (student_id, status)"),
                ("submission_answers", "idx_sa_sub_question", "CREATE INDEX idx_sa_sub_question ON submission_answers (submission_id, question_id)"),
                ("question_options", "idx_qo_question_id", "CREATE INDEX idx_qo_question_id ON question_options (question_id)"),
                ("classes", "idx_classes_teacher_id", "CREATE INDEX idx_classes_teacher_id ON classes (teacher_id)"),
            ]
            for tbl, idx_name, ddl in perf_indexes:
                if tbl in tables:
                    existing_idx = {ix['name'] for ix in inspector.get_indexes(tbl)}
                    if idx_name not in existing_idx:
                        try:
                            with db.engine.connect() as conn:
                                conn.execute(text(ddl))
                                conn.commit()
                        except Exception:
                            pass
        except Exception as e:
            print(f"[*] auto_migrate warning: {e}")

    return app
