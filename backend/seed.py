"""
MathMaster Database Seeder
==========================
Tệp reset và nạp tài khoản Quản trị viên (Admin) cho hệ thống MathMaster.

Chức năng:
- Xóa toàn bộ dữ liệu trong cơ sở dữ liệu.
- Đảm bảo cấu trúc các bảng và trường (schema) đầy đủ.
- Chỉ tạo DUY NHẤT một tài khoản Admin ban đầu.

Cách chạy:
    python seed.py
"""

import sys
from sqlalchemy import text
from app import create_app
from app.models import db, User

def run_seed():
    app = create_app()

    with app.app_context():
        print("==================================================")
        print("🚀 BẮT ĐẦU RESET VÀ SEED DỮ LIỆU MATHMASTER")
        print("==================================================")

        try:
            # 1. Đảm bảo toàn bộ bảng trong schema được tạo
            db.create_all()

            # 2. Xóa sạch dữ liệu trong tất cả các bảng (Tắt kiểm tra Foreign Key để xóa an toàn)
            print("⏳ Đang dọn dẹp và xóa sạch dữ liệu cũ...")
            db.session.execute(text("SET FOREIGN_KEY_CHECKS = 0;"))
            
            # Xóa dữ liệu của tất cả các bảng đã đăng ký trong SQLAlchemy metadata
            for table in reversed(db.metadata.sorted_tables):
                db.session.execute(table.delete())

            db.session.execute(text("SET FOREIGN_KEY_CHECKS = 1;"))
            db.session.commit()
            print("✅ Đã xóa toàn bộ dữ liệu cũ thành công!")

            # 3. Tạo duy nhất tài khoản Admin
            print("👤 Đang tạo tài khoản Quản trị viên (Admin)...")
            admin = User(
                name='Admin MathMaster',
                email='admin@mathmaster.vn',
                role='admin',
                provider='local',
                email_verified=True,
                is_active=True,
                gemini_api_key=None
            )
            admin.set_password('Admin@123')
            db.session.add(admin)
            db.session.commit()

            print("==================================================")
            print("🎉 SEED HOÀN TẤT THÀNH CÔNG!")
            print("==================================================")
            print("Thông tin tài khoản Admin duy nhất:")
            print(" - Email   : admin@mathmaster.vn")
            print(" - Mật khẩu: Admin@123")
            print(" - Vai trò : admin (Toàn quyền quản trị)")
            print("==================================================")

        except Exception as e:
            db.session.rollback()
            print(f"❌ Đã xảy ra lỗi trong quá trình seed: {str(e)}")
            import traceback
            traceback.print_exc()
            sys.exit(1)

if __name__ == '__main__':
    run_seed()
