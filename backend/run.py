import os
from app import create_app

app = create_app()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8000))
    debug_mode = os.environ.get('FLASK_DEBUG', '0').lower() in ('1', 'true', 'yes')
    print(f"==================================================")
    print(f" MathMaster Flask Backend is running! (debug={debug_mode})")
    print(f" API Base URL: http://127.0.0.1:{port}/api")
    print(f"==================================================")
    app.run(host='0.0.0.0', port=port, debug=debug_mode)

