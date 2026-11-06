from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from app.services import ai_service
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

ai_api = Blueprint('ai_api', __name__, url_prefix='/api/ai')


@ai_api.route('/extract', methods=['POST'])
@role_required('admin', 'teacher')
def extract_questions():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    query = data.get('query', '').strip()
    grade = data.get('grade', 9)

    result = ai_service.extract_questions_with_ai(query, int(grade), user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message=f'Trợ lý AI đã trích xuất thành công {result["count"]} câu hỏi!',
        data=result,
        status_code=200
    )

