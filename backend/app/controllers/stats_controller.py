from flask import Blueprint, request
from app.services import stats_service
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

stats_api = Blueprint('stats_api', __name__, url_prefix='/api/statistics')


@stats_api.route('/streak', methods=['GET'])
@role_required('student', 'teacher', 'admin')
def get_my_streak():
    user = get_current_user()
    from app.services import streak_service
    result = streak_service.get_streak_status(user.id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy thông tin chuỗi học tập thành công.',
        data=result,
        status_code=200
    )


@stats_api.route('/my', methods=['GET'])
@role_required('student', 'teacher', 'admin')
def get_my_stats():
    user = get_current_user()
    result = stats_service.get_student_stats(user.id, summary_only=request.args.get('view') == 'summary')
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy thống kê học tập thành công.',
        data=result,
        status_code=200
    )


@stats_api.route('/submissions/<int:submission_id>', methods=['GET'])
@role_required('student', 'teacher', 'admin')
def get_submission_detail(submission_id):
    user = get_current_user()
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
    user = get_current_user()
    result = stats_service.get_overview_stats(current_user=user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy số liệu tổng quan hệ thống thành công.',
        data=result,
        status_code=200
    )


