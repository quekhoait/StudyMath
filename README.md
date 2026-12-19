# MathMaster – Nền Tảng Học Tập & Luyện Thi Toán THCS Tích Hợp AI

[![Flask](https://img.shields.io/badge/Flask-3.0-black?logo=flask)](https://flask.palletsprojects.com)
[![Python](https://img.shields.io/badge/Python-3.12-blue?logo=python)](https://python.org)
[![React](https://img.shields.io/badge/React-19-cyan?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://typescriptlang.org)

## Giới Thiệu

MathMaster là website học tập và luyện thi môn Toán cấp 2 (lớp 6, 7, 8, 9) tích hợp AI, được xây dựng với:
- **Backend**: **Python 3.12 + Flask** (RESTful API, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-CORS)
- **Frontend**: **React + TypeScript + Tailwind CSS + shadcn/ui + KaTeX**
- **AI Engine**: **Google Gemini 1.5** (Tìm kiếm, trích xuất, phân loại câu hỏi và Trợ lý giải Toán MathBot)
- **Database**: Supabase PostgreSQL hoặc SQLite khi chạy cục bộ

---

## 1. Khởi động Backend (Python Flask)

Mở PowerShell tại thư mục `backend`:

```powershell
cd D:\Project\StudyMath\backend

# 1. Cài đặt các thư viện Python
pip install -r requirements.txt

# 2. Khởi chạy Flask Server
python run.py
```

* Khi không có cấu hình cơ sở dữ liệu, backend dùng SQLite tại `backend/instance/mathmaster.db`.
* Backend tự tạo các bảng còn thiếu khi khởi động.
* API chạy tại: **`http://127.0.0.1:8000/api`**

### Kết nối Supabase

Trong Supabase Dashboard, mở **Connect → Session pooler** (cổng `5432`) và đặt URI PostgreSQL vào `DATABASE_URL` trong `backend/.env` hoặc biến môi trường của dịch vụ Flask. Kiểu kết nối này dùng được trên mạng IPv4. Nếu mật khẩu chứa ký tự đặc biệt, mã hoá phần mật khẩu theo chuẩn URL. Backend mặc định dùng `sslmode=require` với endpoint Supabase và giữ nguyên `sslmode` bạn đặt trong URL. [Tài liệu kết nối PostgreSQL của Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres)

Với project dành riêng cho MathMaster, tắt **Enable Data API** trước khi tạo hoặc nhập bảng vì frontend truy cập dữ liệu qua Flask. [Tài liệu bảo mật Data API](https://supabase.com/docs/guides/api/securing-your-api#disable-the-data-api)

Khi chuyển dữ liệu từ Aiven PostgreSQL, dừng các tiến trình ghi vào Aiven, dùng `pg_dump` để xuất schema và dữ liệu rồi dùng `pg_restore --single-transaction --no-owner --no-privileges` để nhập vào project Supabase đích chưa có bảng MathMaster. Sau khi đối chiếu số bản ghi và kiểm tra đăng nhập, đổi `DATABASE_URL` của dịch vụ Flask sang Supabase và giữ bản sao lưu Aiven để có thể khôi phục. [Hướng dẫn chuyển PostgreSQL sang Supabase](https://supabase.com/kb/guides/migrate-from-postgres)

---

## 2. Khởi động Frontend (React)

Mở một cửa sổ PowerShell mới tại thư mục `frontend`:

```powershell
cd D:\Project\StudyMath\frontend

# 1. Cài đặt thư viện
npm install --legacy-peer-deps

# 2. Chạy giao diện dev server
npm run dev
```

* Truy cập website tại: **`http://localhost:3000`**

---

## 3. Tài khoản mẫu đăng nhập

| Vai trò | Email | Mật khẩu | Chức năng |
|---------|-------|-----------|-----------|
| **Admin** | `admin@mathmaster.vn` | `Admin@123` | Quản lý học sinh, đề thi, duyệt đề AI, chấm bài |
| **Giáo viên** | `teacher@mathmaster.vn` | `Teacher@123` | Giao bài tập cho lớp, tạo câu hỏi, chấm điểm |
| **Học sinh** | `student1@mathmaster.vn` | `Student@123` | Luyện đề bấm giờ, nộp bài, hỏi trợ lý AI |

* Hoặc đăng nhập 1-click bằng **Google Sign-In** trên giao diện.

---

## 4. Danh sách các API chính

* `POST /api/auth/login`: Đăng nhập email/mật khẩu
* `POST /api/auth/google`: Đăng nhập Google GIS ID Token
* `GET  /api/exams`: Danh sách đề thi theo khối lớp 6-9
* `POST /api/exams/<id>/start`: Bắt đầu làm bài thi
* `POST /api/exams/<id>/submit`: Nộp bài và tính điểm tự động
* `GET  /api/assignments`: Danh sách bài tập được giao
* `POST /api/assignments/<id>/submit`: Nộp bài tập về nhà
* `POST /api/grades`: Giáo viên chấm bài & nhận xét
* `POST /api/ai/chat`: Chat với gia sư MathBot AI
* `POST /api/ai/search`: AI thu thập và trích xuất câu hỏi từ Internet
