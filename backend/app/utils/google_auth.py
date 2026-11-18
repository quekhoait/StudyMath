import json
import urllib.request
import urllib.error
from google.oauth2 import id_token
from google.auth.transport import requests as google_transport_requests


def _verify_with_google_userinfo(access_token: str):
    """
    Xác thực Google OAuth2 Access Token bằng endpoint UserInfo chính thức của Google.
    """
    try:
        req = urllib.request.Request(
            'https://www.googleapis.com/oauth2/v3/userinfo',
            headers={'Authorization': f'Bearer {access_token}'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            data = json.loads(response.read().decode('utf-8'))

        email = data.get('email')
        if not email:
            return {'success': False, 'error': 'Không tìm thấy email từ tài khoản Google.'}

        return {
            'success': True,
            'google_id': data.get('sub'),
            'email': email.lower(),
            'name': data.get('name', email),
            'avatar': data.get('picture', None),
            'email_verified': data.get('email_verified', True)
        }
    except urllib.error.HTTPError as e:
        error_body = e.read().decode('utf-8', errors='ignore')
        return {'success': False, 'error': f'Google UserInfo HTTP {e.code}: {error_body}'}
    except Exception as e:
        return {'success': False, 'error': f'Lỗi kết nối tới Google UserInfo: {str(e)}'}


def verify_google_token(token_string, client_id=None):
    """
    Xác thực Google Token: Hỗ trợ linh hoạt cả Google ID Token (JWT 3 đoạn)
    lẫn Google OAuth2 Access Token (bắt đầu bằng ya29... hoặc token dạng bearer).
    """
    if not token_string:
        return {'success': False, 'error': 'Token xác thực Google không được để trống.'}

    token_str = str(token_string).strip()

    # 1. Nếu là Access Token (bắt đầu bằng 'ya29.') -> Ưu tiên gọi UserInfo endpoint
    if token_str.startswith('ya29.'):
        result = _verify_with_google_userinfo(token_str)
        if result.get('success'):
            return result

    # 2. Thử xác thực ID Token (JWT định dạng header.payload.signature)
    try:
        idinfo = id_token.verify_oauth2_token(
            token_str,
            google_transport_requests.Request(),
            client_id
        )

        # Kiểm tra issuer
        if idinfo.get('iss') not in ['accounts.google.com', 'https://accounts.google.com']:
            raise ValueError('Issuer token không hợp lệ.')

        # Kiểm tra audience nếu client_id được cấu hình
        if client_id and idinfo.get('aud') != client_id:
            raise ValueError('Audience không khớp với Client ID của hệ thống.')

        # Kiểm tra email đã xác minh
        if not idinfo.get('email_verified', False):
            raise ValueError('Tài khoản Google này chưa được xác minh email.')

        return {
            'success': True,
            'google_id': idinfo['sub'],
            'email': idinfo['email'].lower(),
            'name': idinfo.get('name', idinfo['email']),
            'avatar': idinfo.get('picture', None),
            'email_verified': True
        }
    except Exception as jwt_err:
        # 3. Dự phòng: nếu không phải ID Token hợp lệ, thử xác thực bằng UserInfo một lần nữa
        userinfo_result = _verify_with_google_userinfo(token_str)
        if userinfo_result.get('success'):
            return userinfo_result

        return {
            'success': False,
            'error': str(jwt_err)
        }
