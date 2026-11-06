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
- **Database**: SQLite (chạy ngay lập tức không cần cài database server) hoặc PostgreSQL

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

* Backend tự động tạo cơ sở dữ liệu `mathmaster.db` và nạp sẵn toàn bộ dữ liệu mẫu (Admin, Giáo viên, Học sinh, Đề thi, Câu hỏi Toán).
* API chạy tại: **`http://127.0.0.1:8000/api`**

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
