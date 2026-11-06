from enum import Enum


class ErrorCode(Enum):
    """
    Định nghĩa mã lỗi và thông điệp chuẩn hóa cho hệ thống MathMaster.
    Format: KEY = (message, status_code)
    """

    # ==========================================
    # 1. Xác thực & Người dùng (Auth & User)
    # ==========================================
    UNAUTHORIZED = ("Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn.", 401)
    FORBIDDEN = ("Bạn không có quyền thực hiện thao tác này.", 403)
    ACCOUNT_LOCKED = ("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.", 403)
    USER_NOT_FOUND = ("Người dùng không tồn tại trong hệ thống.", 404)
    USER_ALREADY_EXISTS = ("Email này đã được đăng ký tài khoản.", 409)
    WRONG_PASSWORD = ("Mật khẩu không chính xác.", 400)
    INVALID_CREDENTIALS = ("Email hoặc mật khẩu không chính xác.", 401)
    INVALID_TOKEN = ("Token không hợp lệ hoặc đã hết hạn.", 401)

    # ==========================================
    # 2. Dữ liệu & Hệ thống chung (System & Common)
    # ==========================================
    INVALID_INPUT = ("Dữ liệu gửi lên không hợp lệ.", 400)
    NOT_FOUND = ("Tài nguyên yêu cầu không tồn tại.", 404)
    ALREADY_EXISTS = ("Dữ liệu đã tồn tại trong hệ thống.", 409)
    INTERNAL_SERVER_ERROR = ("Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.", 500)
    FILE_TOO_LARGE = ("Kích thước tệp vượt quá giới hạn cho phép.", 400)
    INVALID_FILE_TYPE = ("Định dạng tệp không được hỗ trợ.", 400)

    # ==========================================
    # 3. Ngân hàng câu hỏi (Questions)
    # ==========================================
    QUESTION_NOT_FOUND = ("Câu hỏi không tồn tại.", 404)
    QUESTION_CONTENT_REQUIRED = ("Nội dung câu hỏi không được để trống.", 400)
    TOPIC_NOT_FOUND = ("Chuyên đề toán học không tồn tại.", 404)
    CHAPTER_NOT_FOUND = ("Chương học không tồn tại.", 404)

    # ==========================================
    # 4. Đề thi & Luyện tập (Exams & Practice)
    # ==========================================
    EXAM_NOT_FOUND = ("Đề thi không tồn tại.", 404)
    EXAM_TITLE_REQUIRED = ("Tiêu đề đề thi là bắt buộc.", 400)
    EXAM_NOT_PUBLISHED = ("Đề thi chưa được công bố.", 400)
    EXAM_ALREADY_SUBMITTED = ("Bài thi này đã được nộp trước đó.", 400)

    # ==========================================
    # 5. Bài tập & Chấm điểm (Assignments & Grades)
    # ==========================================
    ASSIGNMENT_NOT_FOUND = ("Bài tập được giao không tồn tại.", 404)
    ASSIGNMENT_EXPIRED = ("Hạn nộp bài tập đã kết thúc và không cho phép nộp muộn.", 400)
    SUBMISSION_NOT_FOUND = ("Bài làm của học sinh không tồn tại.", 404)
    SUBMISSION_ALREADY_GRADED = ("Bài làm đã được chấm điểm trước đó.", 400)

    # ==========================================
    # 6. Trợ lý AI & Nhập liệu (AI Assistant)
    # ==========================================
    AI_QUERY_REQUIRED = ("Vui lòng nhập từ khóa tìm kiếm tài liệu.", 400)
    AI_GENERATION_FAILED = ("Trợ lý AI tạm thời không thể xử lý yêu cầu. Vui lòng thử lại.", 502)

    def __init__(self, message: str, status_code: int):
        self.message = message
        self.status_code = status_code

