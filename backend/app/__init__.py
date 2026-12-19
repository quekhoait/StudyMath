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
        # Tránh kiểm tra từng bảng qua mạng mỗi khi khởi động một worker.
        from sqlalchemy import inspect

        with db.engine.connect() as conn:
            tables = set(inspect(conn).get_table_names())
        if not tables.issuperset(db.metadata.tables):
            db.create_all()

        try:
            _sync_schema()
        except Exception as e:
            print(f"[*] auto_migrate warning: {e}")

    return app


def _sync_schema():
    """Đọc cấu trúc theo nhóm và chỉ cập nhật những mục còn thiếu."""
    from sqlalchemy import inspect, text

    columns = {
        'questions': {'solution_image_url': 'TEXT NULL', 'images_json': 'TEXT NULL'},
        'question_options': {'image_url': 'TEXT NULL'},
        'users': {
            'current_streak': 'INTEGER DEFAULT 0',
            'longest_streak': 'INTEGER DEFAULT 0',
            'last_study_date': 'DATE NULL',
            'streak_freezes': 'INTEGER DEFAULT 0',
            'last_freeze_used_date': 'DATE NULL',
            'ai_provider': "VARCHAR(50) DEFAULT 'gemini'",
            'groq_api_key': 'VARCHAR(255) NULL',
        },
        'exams': {
            'pdf_url': 'TEXT NULL',
            'show_solution_mode': "VARCHAR(50) DEFAULT 'after_submit'",
        },
        'exam_questions': {'section_index': 'INTEGER NULL', 'section_title': 'VARCHAR(255) NULL'},
    }
    indexes = [
        ('exams', 'idx_exams_creator_status', ('created_by', 'status', 'is_public')),
        ('exams', 'idx_exams_public_recent', ('is_public', 'status', 'deleted_at', 'created_at', 'id')),
        ('student_classes', 'idx_student_classes_class', ('class_id', 'student_id')),
        ('notifications', 'idx_notifications_user_recent', ('user_id', 'created_at')),
        ('exam_questions', 'idx_eq_exam_id', ('exam_id',)),
        ('exam_shares', 'idx_es_exam_id', ('exam_id',)),
        ('assignments', 'idx_assign_creator', ('created_by',)),
        ('assignment_targets', 'idx_at_assignment_id', ('assignment_id',)),
        ('assignment_targets', 'idx_at_target_lookup', ('target_type', 'target_id')),
        ('submissions', 'idx_sub_assign_status', ('assignment_id', 'status')),
        ('submissions', 'idx_sub_exam_student', ('exam_id', 'student_id')),
        ('submissions', 'idx_sub_student_status', ('student_id', 'status')),
        ('submission_answers', 'idx_sa_sub_question', ('submission_id', 'question_id')),
        ('question_options', 'idx_qo_question_id', ('question_id',)),
        ('classes', 'idx_classes_teacher_id', ('teacher_id',)),
    ]
    with db.engine.connect() as conn:
        inspector = inspect(conn)
        existing_columns = inspector.get_multi_columns(filter_names=list(columns))
        for (_, table), definitions in existing_columns.items():
            names = {column['name'] for column in definitions}
            for name, definition in columns[table].items():
                if name not in names:
                    conn.execute(text(f'ALTER TABLE {table} ADD COLUMN {name} {definition}'))
                    conn.commit()

        index_tables = sorted({table for table, _, _ in indexes})
        existing_indexes = inspector.get_multi_indexes(filter_names=index_tables)
        for table, name, fields in indexes:
            existing = existing_indexes.get((None, table), [])
            if any(
                index['name'] == name or (
                    tuple(index['column_names']) == fields
                    and 'postgresql_where' not in index.get('dialect_options', {})
                    and 'sqlite_where' not in index.get('dialect_options', {})
                )
                for index in existing
            ):
                continue
            try:
                conn.execute(text(f"CREATE INDEX {name} ON {table} ({', '.join(fields)})"))
                conn.commit()
            except Exception as exc:
                conn.rollback()
                print(f"[*] auto_migrate index {name}: {exc}")
