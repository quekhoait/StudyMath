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
                '/upload', '/grades', '/subjects'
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
        r"^https:\/\/.*\.vercel\.app$",
        r"^https:\/\/.*\.onrender\.com$",
    ]

    custom_origins = os.getenv("CORS_ORIGINS") or app.config.get("CORS_ORIGINS", "")
    if custom_origins:
        for orig in custom_origins.split(","):
            orig = orig.strip()
            if orig and orig not in allowed_origins:
                allowed_origins.append(orig)

    # Khởi tạo CORS cho phép Frontend truy cập toàn diện mọi route
    CORS(
        app,
        resources={
            r"/*": {
                "origins": allowed_origins,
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
        """Xử lý triệt để mọi OPTIONS preflight request cho CORS"""
        if request.method == "OPTIONS":
            response = make_response()
            response.status_code = 204
            origin = request.headers.get("Origin")
            if origin:
                response.headers["Access-Control-Allow-Origin"] = origin
                response.headers["Access-Control-Allow-Credentials"] = "true"
                response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
                response.headers["Access-Control-Allow-Headers"] = request.headers.get(
                    "Access-Control-Request-Headers", "Content-Type, Authorization, X-Requested-With, Accept"
                )
                response.headers["Access-Control-Max-Age"] = "86400"
            return response

    @app.after_request
    def add_cors_headers(response):
        """Bổ sung header CORS vào mọi response (kể cả response lỗi 4xx, 5xx)"""
        origin = request.headers.get("Origin")
        if origin:
            is_allowed = (
                origin in allowed_origins
                or bool(re.match(r"^https:\/\/.*\.vercel\.app$", origin))
                or bool(re.match(r"^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$", origin))
                or bool(re.match(r"^https:\/\/.*\.onrender\.com$", origin))
                or "*" in allowed_origins
            )
            if is_allowed:
                response.headers["Access-Control-Allow-Origin"] = origin
                response.headers["Access-Control-Allow-Credentials"] = "true"
                response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
                response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization, X-Requested-With, Accept"
        return response

    # Tự động tạo MySQL database nếu cần
    ensure_mysql_database(app.config.get('SQLALCHEMY_DATABASE_URI', ''))

    # Khởi tạo Database & JWT
    db.init_app(app)
    jwt = JWTManager(app)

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
        except Exception as e:
            print(f"[*] auto_migrate warning: {e}")

    return app
