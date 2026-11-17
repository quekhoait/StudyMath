from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from app.dto.question_dto import CreateQuestionDto
from app.dto.pagination_dto import PaginationQueryDto
from app.services import question_service
from app.utils.auth_helpers import role_required
from app.utils.json import NewPackage, StatusResponse

question_api = Blueprint('question_api', __name__, url_prefix='/api/questions')


@question_api.route('', methods=['GET'])
def get_questions():
    query_params = request.args.to_dict()
    validated_params = PaginationQueryDto().load(query_params)
    result = question_service.get_questions(validated_params)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy danh sách câu hỏi thành công.',
        data=result,
        status_code=200
    )


@question_api.route('', methods=['POST'])
@role_required('admin', 'teacher')
def create_question():
    raw_id = get_jwt_identity()
    user_id = int(raw_id)
    data = request.get_json() or {}
    validated_data = CreateQuestionDto().load(data)
    result = question_service.create_question(validated_data, user_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã tạo câu hỏi thành công!',
        data=result,
        status_code=201
    )


@question_api.route('/<int:question_id>', methods=['DELETE'])
@role_required('admin', 'teacher')
def delete_question(question_id):
    question_service.delete_question(question_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Đã xóa câu hỏi thành công.',
        status_code=200
    )


@question_api.route('/<int:question_id>/solution', methods=['GET'])
def get_question_solution(question_id):
    result = question_service.get_question_solution(question_id)
    return NewPackage(
        status=StatusResponse.SUCCESS,
        message='Lấy đáp án và lời giải chi tiết thành công.',
        data=result,
        status_code=200
    )


