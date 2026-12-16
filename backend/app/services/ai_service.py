from app.models.base_model import db
from app.models.ai_model import AiImportJob, AiImportResult
from app.models.question_model import Question, QuestionOption
from app.services.gemini_service import GeminiService
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def extract_questions_with_ai(
    query: str, grade: int, user_id: int, api_key: str = None, provider: str = 'gemini', question_type: str = 'single'
) -> dict:
    if not query:
        raise AppException(ErrorCode.AI_QUERY_REQUIRED)

    service = GeminiService(api_key=api_key, provider=provider)
    questions = service.extract_questions(query, grade=int(grade), question_type=question_type)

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

    for item in questions:
        res = AiImportResult(
            job_id=job.id,
            content=item.get('content', ''),
            type=item.get('type', 'single'),
            difficulty=item.get('difficulty', 'medium'),
            options_json=item.get('options', []),
            solution=item.get('solution', ''),
            status='pending'
        )
        db.session.add(res)

    db.session.commit()

    return {
        'job_id': job.id,
        'count': len(questions),
        'questions': questions
    }

