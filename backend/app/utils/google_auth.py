import os
from google.oauth2 import id_token
from google.auth.transport import requests

def verify_google_token(token_string, client_id):
    """
    Xác thực Google ID Token do Google Identity Services (GIS) trả về.
    Bắt buộc kiểm tra: signature, iss, exp, aud, email_verified.
    """
    try:
        idinfo = id_token.verify_oauth2_token(
            token_string,
            requests.Request(),
            client_id
        )

        # Kiểm tra issuer
        if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
            raise ValueError('Issuer token không hợp lệ.')

        # Kiểm tra audience
        if idinfo['aud'] != client_id:
            raise ValueError('Audience không khớp với Client ID của hệ thống.')

        # Kiểm tra email đã xác minh
        if not idinfo.get('email_verified', False):
            raise ValueError('Tài khoản Google này chưa được xác minh email.')

        return {
            'success': True,
            'google_id': idinfo['sub'],
            'email': idinfo['email'],
            'name': idinfo.get('name', idinfo['email']),
            'avatar': idinfo.get('picture', None),
            'email_verified': True
        }
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }

