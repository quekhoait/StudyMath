from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.assignment_model import Submission, Grade
from app.services import assignment_service
from app.repositories import user_repo
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

grade_api = Blueprint('grade_api', __name__, url_prefix='/api')


@grade_api.route('/submissions', methods=['GET'])
@role_required('admin', 'teacher')
def get_submissions():
    status = request.args.get('status')
    assignment_id = request.args.get('assignment_id')

    query = Submission.query.order_by(Submission.started_at.desc())
    if status:
        query = query.filter_by(status=status)
    if assignment_id:
        query = query.filter_by(assignment_id=int(assignment_id))

    items = query.all()
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách bài nộp thành công.',
        data=[s.to_dict() for s in items],
        status_code=200
    )


@grade_api.route('/submissions/<int:submission_id>', methods=['GET'])
@jwt_required()
def get_submission_detail(submission_id):
    raw_id = get_jwt_identity()
    user = user_repo.get_by_id(int(raw_id))
    result = assignment_service.get_submission_detail(submission_id, user)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy chi tiết kết quả bài làm thành công.',
        data=result,
        status_code=200
    )


@grade_api.route('/grades', methods=['POST'])
@role_required('admin', 'teacher')
def create_grade():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    result = assignment_service.grade_submission(data, user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã lưu điểm và nhận xét cho học sinh thành công!',
        data=result,
        status_code=200
    )

