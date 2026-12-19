import os
import urllib.parse
from datetime import timedelta
from dotenv import load_dotenv
from sqlalchemy.engine import make_url

load_dotenv()


def normalize_database_url(database_url: str | None) -> str | None:
    if not database_url:
        return database_url

    database_url = database_url.strip()
    driver, _, _ = database_url.partition("://")
    if driver not in {"postgres", "postgresql", "postgresql+psycopg2", "postgresql+psycopg"}:
        return database_url

    url = make_url(database_url)
    if driver in {"postgres", "postgresql"}:
        # Supabase URIs omit the driver. Use the installed psycopg2 dependency.
        url = url.set(drivername="postgresql+psycopg2")

    if (url.host or "").lower().endswith((".supabase.co", ".pooler.supabase.com")):
        if "sslmode" not in url.query:
            url = url.update_query_dict({"sslmode": "require"})

    return url.render_as_string(hide_password=False)


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "mathmaster-secret-key-default")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "mathmaster-jwt-secret-key-default")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)
    MAX_CONTENT_LENGTH = 50 * 1024 * 1024  # 50MB cho upload file PDF & hình ảnh

    # -------------------------------------------------------------
    # Cấu hình cơ sở dữ liệu: PostgreSQL, MySQL và SQLite
    # -------------------------------------------------------------
    database_url = normalize_database_url(os.getenv("DATABASE_URL"))

    # Đọc cấu hình MySQL từ biến môi trường
    db_name = os.getenv("DATABASE_NAME") or os.getenv("DB_NAME")
    if db_name and not database_url:
        db_user = (os.getenv("DATABASE_USER") or os.getenv("DB_USER", "root")).strip('"\'')
        db_password = (os.getenv("DATABASE_PASSWORD") or os.getenv("DB_PASSWORD", "")).strip('"\'')
        db_host = (os.getenv("DATABASE_HOST") or os.getenv("DB_HOST", "127.0.0.1")).strip('"\'')
        db_port = str(os.getenv("DATABASE_PORT") or os.getenv("DB_PORT", "3306")).strip('"\'')
        db_name = db_name.strip('"\'')

        # Mã hóa mật khẩu an toàn phòng trường hợp có ký tự đặc biệt (@, #, $, :)
        encoded_password = urllib.parse.quote_plus(db_password) if db_password else ""

        # Trên Windows, dùng 127.0.0.1 tránh lỗi IPv6 WinError 10013 của localhost
        if db_host.lower() == 'localhost':
            db_host = '127.0.0.1'

        database_url = f"mysql+pymysql://{db_user}:{encoded_password}@{db_host}:{db_port}/{db_name}?charset=utf8mb4"

    SQLALCHEMY_DATABASE_URI = database_url or "sqlite:///mathmaster.db"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = (
        {
            "pool_pre_ping": True,
        }
        if SQLALCHEMY_DATABASE_URI.startswith("sqlite")
        else {
            "pool_recycle": 280,
            "pool_pre_ping": True,
            "pool_size": int(os.getenv("DB_POOL_SIZE", "10")),
            "max_overflow": int(os.getenv("DB_MAX_OVERFLOW", "20")),
            "pool_timeout": 30,
        }
    )

    # Google OAuth
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")

    # Gemini API
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

    # Cloudinary
    CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME", "")
    CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY", "")
    CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET", "")

    # CORS Allowed Origins (ngăn cách bởi dấu phẩy nếu có nhiều domain)
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "")

    # Cấu hình Email SMTP (Gmail)
    MAIL_SERVER = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    MAIL_PORT = int(os.getenv("MAIL_PORT", 587))
    MAIL_USE_TLS = os.getenv("MAIL_USE_TLS", "True").lower() in ["true", "1", "yes"]
    MAIL_USERNAME = (os.getenv("EMAIL_HOST_USER") or os.getenv("MAIL_USERNAME", "")).strip()
    MAIL_PASSWORD = (os.getenv("EMAIL_HOST_PASSWORD") or os.getenv("MAIL_PASSWORD", "")).strip()
    MAIL_DEFAULT_SENDER = os.getenv("MAIL_DEFAULT_SENDER", MAIL_USERNAME)
