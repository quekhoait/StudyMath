from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from app.config import Config
from app.models.base_model import db
from app.controllers import controllers_blueprints
from app.utils.exception import init_error_handlers
from app.utils.json import NewPackage, StatusResponse
from app.database import seed_initial_data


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

    # Khởi tạo CORS cho phép Frontend truy cập
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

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
        seed_initial_data()

    return app
