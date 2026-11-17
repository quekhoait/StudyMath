from flask import Blueprint
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.services import stats_service
from app.repositories import user_repo
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

stats_api = Blueprint('stats_api', __name__, url_prefix='/api/statistics')


@stats_api.route('/my', methods=['GET'])
@jwt_required()
def get_my_stats():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    result = stats_service.get_student_stats(user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy thống kê học tập thành công.',
        data=result,
        status_code=200
    )


@stats_api.route('/submissions/<int:submission_id>', methods=['GET'])
@jwt_required()
def get_submission_detail(submission_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    from app.services import assignment_service
    result = assignment_service.get_submission_detail(submission_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy chi tiết bài làm luyện thi thành công.',
        data=result,
        status_code=200
    )


@stats_api.route('/overview', methods=['GET'])
@role_required('admin', 'teacher')
def get_overview_stats():
    result = stats_service.get_overview_stats()
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy số liệu tổng quan hệ thống thành công.',
        data=result,
        status_code=200
    )

