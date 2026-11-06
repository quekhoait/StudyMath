from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, AiImportJob, AiImportResult, Question, QuestionOption
from app.services.gemini_service import GeminiService
from app.utils.auth_helpers import role_required

ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')

@ai_bp.route('/chat', methods=['POST'])
@jwt_required()
def ai_chat():
    data = request.get_json() or {}
    message = data.get('message', '').strip()
    mode = data.get('mode', 'guide')

    if not message:
        return jsonify({'message': 'Vui lòng nhập câu hỏi cho MathBot.'}), 400

    service = GeminiService()
    reply = service.tutor_math(message, mode)

    return jsonify({
        'data': {
            'role': 'assistant',
            'content': reply
        }
    })

@ai_bp.route('/search', methods=['POST'])
@role_required('admin', 'teacher')
def ai_search():
    data = request.get_json() or {}
    query = data.get('query', '').strip()
    grade = data.get('grade', 9)

    if not query:
        return jsonify({'message': 'Vui lòng nhập từ khóa tìm kiếm tài liệu.'}), 400

    service = GeminiService()
    questions = service.extract_questions(query, grade=int(grade))

    # Tự động lưu thành job để kiểm duyệt
    raw_id = get_jwt_identity()
    user_id = int(raw_id) if raw_id is not None else None
    job = AiImportJob(
        created_by=user_id,
        query=query,
        grade=int(grade),
        status='completed',
        result_count=len(questions),
        approved_count=0
    )
    db.session.add(job)
    db.session.flush()

    saved_results = []
    for q in questions:
        res = AiImportResult(
            job_id=job.id,
            content=q.get('content', ''),
            type=q.get('type', 'single'),
            difficulty=q.get('difficulty', 'medium'),
            options_json=q.get('options', []),
            solution=q.get('solution', ''),
            source_url="https://violet.vn/toan-thcs",
            status='pending'
        )
        db.session.add(res)
        saved_results.append(res)

    db.session.commit()

    return jsonify({
        'message': f'AI đã trích xuất thành công {len(questions)} câu hỏi.',
        'data': [r.to_dict() for r in saved_results]
    })

@ai_bp.route('/import-jobs', methods=['GET'])
@role_required('admin', 'teacher')
def get_import_jobs():
    jobs = AiImportJob.query.order_by(AiImportJob.created_at.desc()).all()
    return jsonify({'data': [j.to_dict() for j in jobs]})

