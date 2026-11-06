"""
MathMaster Database Initialization & Seeding helper
"""
from app.models import db, User

def seed_initial_data():
    """
    Tự động nạp dữ liệu mẫu nếu chưa có dữ liệu.
    """
    try:
        existing_admin = User.query.filter_by(email='admin@mathmaster.vn').first()
        if existing_admin:
            return  # Đã có dữ liệu

        from seed import run_seed
        run_seed(refresh=False)
    except Exception as e:
        print(f">>> [Database Seeder] Bỏ qua seeder tự động: {e}")
