import os
from app import create_app

app = create_app()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8000))
    print(f"==================================================")
    print(f" MathMaster Flask Backend is running!")
    print(f" API Base URL: http://127.0.0.1:{port}/api")
    print(f" Accounts:")
    print(f" - Admin:   admin@mathmaster.vn / Admin@123")
    print(f" - Teacher: teacher@mathmaster.vn / Teacher@123")
    print(f" - Student: student1@mathmaster.vn / Student@123")
    print(f"==================================================")
    app.run(host='0.0.0.0', port=port, debug=True)

