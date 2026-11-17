from flask import Blueprint, request
from app.services import cloudinary_service
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

upload_api = Blueprint('upload_api', __name__, url_prefix='/api/upload')

@upload_api.route('', methods=['POST'])
@role_required('admin', 'teacher', 'student')
def upload_file_endpoint():
    """
    Endpoint chung tải ảnh hoặc tài liệu lên Cloudinary.
    Nhận:
    - multipart/form-data với field 'file'
    - hoặc JSON: { 'data_url': 'data:image/...;base64,...', 'folder': '...' }
    """
    folder = request.form.get('folder') or 'studymath/uploads'
    resource_type = request.form.get('resource_type') or 'auto'

    target = None
    if 'file' in request.files:
        file = request.files['file']
        if not file.filename:
            return NewPackage(
                status=StatusResponse.ERROR,
                message='Vui lòng chọn file hợp lệ để tải lên.',
                status_code=400
            )
        target = file
    else:
        body = request.get_json(silent=True) or {}
        target = body.get('data_url') or body.get('image') or body.get('file')
        if body.get('folder'):
            folder = body.get('folder')
        if body.get('resource_type'):
            resource_type = body.get('resource_type')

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
    except Exception as e:
        return NewPackage(
            status=StatusResponse.ERROR,
            message=f'Lỗi khi tải file lên Cloudinary: {str(e)}',
            status_code=500
        )
