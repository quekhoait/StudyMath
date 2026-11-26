from flask import Blueprint, request
from sqlalchemy import or_
from sqlalchemy.orm import joinedload
from app.models.assignment_model import Assignment, Submission
from app.models.exam_model import Exam
from app.services import assignment_service
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

grade_api = Blueprint('grade_api', __name__, url_prefix='/api')


@grade_api.route('/submissions', methods=['GET'])
@role_required('admin', 'teacher')
def get_submissions():
    user = get_current_user()
    status = request.args.get('status')
    assignment_id = request.args.get('assignment_id')
    limit = min(max(1, request.args.get('limit', 100, type=int) or 100), 500)

    query = Submission.query.options(
        joinedload(Submission.student),
        joinedload(Submission.assignment),
        joinedload(Submission.exam),
        joinedload(Submission.grade_obj),
    )

    # Phân quyền chặt chẽ: Giáo viên chỉ xem bài nộp thuộc bài tập hoặc đề thi của chính mình
    if user.role == 'teacher':
        my_assign_ids = [a.id for a in Assignment.query.with_entities(Assignment.id).filter_by(created_by=user.id).all()]
        my_exam_ids = [e.id for e in Exam.query.with_entities(Exam.id).filter_by(created_by=user.id).all()]
        query = query.filter(
            or_(
                Submission.assignment_id.in_(my_assign_ids if my_assign_ids else [-1]),
                Submission.exam_id.in_(my_exam_ids if my_exam_ids else [-1]),
            )
        )

    if status:
        query = query.filter(Submission.status == status)
    if assignment_id:
        query = query.filter(Submission.assignment_id == int(assignment_id))

    items = query.order_by(Submission.started_at.desc()).limit(limit).all()
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách bài nộp thành công.',
        data=[s.to_dict() for s in items],
        status_code=200
    )


@grade_api.route('/submissions/<int:submission_id>', methods=['GET'])
@role_required('admin', 'teacher', 'student')
def get_submission_detail(submission_id):
    user = get_current_user()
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
    user = get_current_user()
    data = request.get_json() or {}
    result = assignment_service.grade_submission(data, user.id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã lưu điểm và nhận xét cho học sinh thành công!',
        data=result,
        status_code=200
    )


