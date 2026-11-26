import os
import re
from flask import Blueprint, request
from app.services import cloudinary_service
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

upload_api = Blueprint('upload_api', __name__, url_prefix='/api/upload')

ALLOWED_EXTENSIONS = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.pdf'}
ALLOWED_DATA_PREFIXES = (
    'data:image/png;base64,',
    'data:image/jpeg;base64,',
    'data:image/jpg;base64,',
    'data:image/webp;base64,',
    'data:image/gif;base64,',
    'data:application/pdf;base64,',
)
MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25MB


def _sanitize_folder(raw_folder: str) -> str:
    """Chỉ cho phép upload vào thư mục con hợp lệ bên trong `studymath/` (chống path traversal)."""
    if not raw_folder:
        return 'studymath/uploads'
    cleaned = re.sub(r'[^a-zA-Z0-9_/-]', '', str(raw_folder)).strip('/')
    if '..' in cleaned:
        return 'studymath/uploads'
    if not cleaned.startswith('studymath'):
        cleaned = f'studymath/{cleaned}' if cleaned else 'studymath/uploads'
    return cleaned[:80]


@upload_api.route('', methods=['POST'])
@role_required('admin', 'teacher', 'student')
def upload_file_endpoint():
    """
    Endpoint chung tải ảnh hoặc tài liệu PDF lên Cloudinary (có kiểm tra định dạng & kích thước).
    """
    folder = _sanitize_folder(request.form.get('folder') or 'studymath/uploads')
    resource_type = request.form.get('resource_type') or 'auto'
    if resource_type not in ('auto', 'image', 'raw'):
        resource_type = 'auto'

    target = None
    if 'file' in request.files:
        file = request.files['file']
        if not file.filename:
            return NewPackage(
                status=StatusResponse.ERROR,
                message='Vui lòng chọn file hợp lệ để tải lên.',
                status_code=400
            )
        ext = os.path.splitext(file.filename.lower())[1]
        if ext not in ALLOWED_EXTENSIONS:
            return NewPackage(
                status=StatusResponse.ERROR,
                message='Định dạng tệp không được hỗ trợ. Chỉ chấp nhận ảnh (PNG, JPG, WEBP, GIF) hoặc PDF.',
                status_code=400
            )
        file.seek(0, os.SEEK_END)
        size = file.tell()
        file.seek(0)
        if size > MAX_UPLOAD_BYTES:
            return NewPackage(
                status=StatusResponse.ERROR,
                message='Kích thước tệp vượt quá giới hạn 25MB.',
                status_code=400
            )
        target = file
    else:
        body = request.get_json(silent=True) or {}
        raw_data = body.get('data_url') or body.get('image') or body.get('file')
        if body.get('folder'):
            folder = _sanitize_folder(body.get('folder'))
        if body.get('resource_type') in ('auto', 'image', 'raw'):
            resource_type = body.get('resource_type')

        if raw_data and isinstance(raw_data, str):
            if not raw_data.startswith(ALLOWED_DATA_PREFIXES):
                return NewPackage(
                    status=StatusResponse.ERROR,
                    message='Dữ liệu tải lên phải là Data URI hợp lệ của hình ảnh hoặc PDF.',
                    status_code=400
                )
            if len(raw_data) > int(MAX_UPLOAD_BYTES * 1.4):
                return NewPackage(
                    status=StatusResponse.ERROR,
                    message='Dung lượng dữ liệu tải lên vượt quá 25MB.',
                    status_code=400
                )
            target = raw_data

    if not target:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không tìm thấy dữ liệu file hoặc data_url để tải lên.',
            status_code=400
        )

    try:
        url = cloudinary_service.upload_file(target, resource_type=resource_type, folder=folder)
        return NewPackage(
            status=StatusResponse.SUCCESS,
            message='Tải file lên Cloudinary thành công.',
            data={'url': url},
            status_code=200
        )
    except Exception:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không thể tải tệp lên máy chủ lưu trữ lúc này. Vui lòng thử lại.',
            status_code=500
        )
