import os
import re
from urllib.parse import urlparse
import cloudinary
import cloudinary.uploader
from flask import current_app

def _init_cloudinary():
    cloud_name = current_app.config.get('CLOUDINARY_CLOUD_NAME') or os.getenv('CLOUDINARY_CLOUD_NAME')
    api_key = current_app.config.get('CLOUDINARY_API_KEY') or os.getenv('CLOUDINARY_API_KEY')
    api_secret = current_app.config.get('CLOUDINARY_API_SECRET') or os.getenv('CLOUDINARY_API_SECRET')

    cloudinary.config(
        cloud_name=cloud_name,
        api_key=api_key,
        api_secret=api_secret,
        secure=True
    )

def upload_file(file_obj_or_path, resource_type: str = 'auto', folder: str = 'studymath') -> str:
    """
    Tải file (ảnh, PDF, video,...) lên Cloudinary.
    Hỗ trợ file object, binary path, hoặc chuỗi base64 Data URI ('data:image/png;base64,...')
    """
    _init_cloudinary()
    response = cloudinary.uploader.upload(
        file_obj_or_path,
        resource_type=resource_type,
        folder=folder
    )
    return response.get('secure_url')


def extract_public_id_from_url(url: str):
    """
    Trích xuất (public_id, resource_type) từ URL Cloudinary.
    Trả về (None, None) nếu không phải URL Cloudinary hợp lệ.
    """
    if not url or not isinstance(url, str):
        return None, None
    url = url.strip()
    if 'res.cloudinary.com' not in url:
        return None, None

    try:
        parsed = urlparse(url)
        # Đường dẫn chuẩn: /<cloud_name>/<resource_type>/upload/[v123456/]<public_id>.<ext>
        match = re.match(r'^/[^/]+/(image|raw|video)/upload/(?:v\d+/)?(.+)$', parsed.path)
        if not match:
            return None, None
        resource_type = match.group(1)
        path_after_upload = match.group(2)
        if resource_type in ('image', 'video'):
            public_id = os.path.splitext(path_after_upload)[0]
        else:
            public_id = path_after_upload
        return public_id, resource_type
    except Exception:
        return None, None


def delete_file_by_url(url: str) -> bool:
    """
    Xóa tệp (ảnh hoặc PDF) trên Cloudinary dựa theo secure_url.
    Không ném lỗi nếu URL không thuộc Cloudinary hoặc đã bị xóa trước đó.
    """
    public_id, resource_type = extract_public_id_from_url(url)
    if not public_id:
        return False

    try:
        _init_cloudinary()
        res = cloudinary.uploader.destroy(public_id, resource_type=resource_type or 'image')
        return res.get('result') in ('ok', 'not found')
    except Exception:
        return False
