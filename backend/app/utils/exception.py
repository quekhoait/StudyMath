from werkzeug.exceptions import HTTPException
from marshmallow import ValidationError
from app.errors.error_code import ErrorCode
from app.utils.json import NewPackage, StatusResponse


class AppException(Exception):
    """
    Ngoại lệ nghiệp vụ tùy chỉnh theo mô hình EventBooking.
    Có thể truyền ErrorCode enum hoặc chuỗi message kèm status_code.
    """

    def __init__(self, error: str | ErrorCode, *args, status_code: int = None):
        super().__init__()
        self.error_code = error if isinstance(error, ErrorCode) else None

        if isinstance(error, ErrorCode):
            raw_message = error.message
            self.status_code = status_code or error.status_code
        else:
            raw_message = str(error)
            self.status_code = status_code or 400

        if args:
            try:
                self.message = raw_message % args
            except TypeError:
                self.message = raw_message
        else:
            self.message = raw_message


def init_error_handlers(app):
    """
    Đăng ký Global Error Handlers cho toàn bộ Flask Application.
    """

    @app.errorhandler(AppException)
    def handle_app_exception(e: AppException):
        return NewPackage(
            status=StatusResponse.ERROR,
            message=e.message,
            status_code=e.status_code,
        )

    @app.errorhandler(ValidationError)
    def handle_validation_error(e: ValidationError):
        first_err = "Dữ liệu không hợp lệ."
        if isinstance(e.messages, dict):
            for field, msgs in e.messages.items():
                if isinstance(msgs, list) and len(msgs) > 0:
                    first_err = f"{field}: {msgs[0]}"
                    break
        elif isinstance(e.messages, list) and len(e.messages) > 0:
            first_err = str(e.messages[0])

        return NewPackage(
            status=StatusResponse.ERROR,
            message=first_err,
            data=e.messages,
            status_code=400,
        )

    @app.errorhandler(HTTPException)
    def handle_http_exception(e: HTTPException):
        return NewPackage(
            status=StatusResponse.ERROR,
            message=e.description,
            status_code=e.code or 500,
        )

    @app.errorhandler(Exception)
    def handle_generic_exception(e: Exception):
        app.logger.error(f"[MathMaster Unhandled Exception] {str(e)}", exc_info=True)
        return NewPackage(
            status=StatusResponse.ERROR,
            message=ErrorCode.INTERNAL_SERVER_ERROR.message,
            status_code=500,
        )

