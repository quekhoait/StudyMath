import os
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
