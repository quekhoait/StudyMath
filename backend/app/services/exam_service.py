import json
import random
from collections import defaultdict
from datetime import datetime
from math import isfinite
from typing import Optional, List
from sqlalchemy import select, func
from sqlalchemy.orm import joinedload, selectinload
from app.models.base_model import db
from app.models.exam_model import Exam, ExamQuestion, ExamShare
from app.models.assignment_model import Submission, SubmissionAnswer
from app.models.question_model import Question, QuestionOption
from app.models.user_model import User
from app.repositories import exam_repo, user_repo
from app.services.question_answers import (
    OBJECTIVE_TYPES, display_answer, grade_answer, objective_exam_score, read_statements, validate_question_options,
)
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def _validate_objective_question(data, question_type, *, new=False):
    if not question_type and data.get('options'):
        question_type = 'single'
    if question_type not in (*OBJECTIVE_TYPES, 'single'):
        return
    if (new or 'content' in data) and not str(data.get('content') or '').strip():
        raise AppException('Vui lòng nhập nội dung câu hỏi.')
    try:
        score = float(data.get('score', 1))
    except (ValueError, TypeError):
        score = 0.0
    if not isfinite(score) or score <= 0:
        raise AppException('Điểm câu hỏi phải lớn hơn 0.')
    if new or 'options' in data:
        validate_question_options(question_type, data.get('options', []))


def _get_section_fields(data):
    index = data.get('section_index')
    if index is not None and (type(index) is not int or not 1 <= index <= 2147483647):
        raise AppException('Số thứ tự phần trong đề không hợp lệ.')
    title = data.get('section_title')
    if index is not None and isinstance(title, str):
        title = title.strip()[:255] or None
    else:
        title = None
    return {
        'section_index': index,
        'section_title': title,
    }


def _normalize_question_images(q_data: dict):
    """Chuẩn hóa danh sách ảnh kèm chú thích của câu hỏi."""
    raw_images = q_data.get('images')
    normalized = []
    if isinstance(raw_images, list):
        for item in raw_images:
            if isinstance(item, dict) and item.get('url'):
                normalized.append({
                    'url': str(item.get('url')).strip(),
                    'caption': str(item.get('caption') or '').strip()
                })
            elif isinstance(item, str) and item.strip():
                normalized.append({'url': item.strip(), 'caption': ''})
    elif q_data.get('image_url'):
        normalized.append({'url': str(q_data.get('image_url')).strip(), 'caption': ''})

    first_url = normalized[0]['url'] if normalized else None
    images_json = json.dumps(normalized, ensure_ascii=False) if normalized else None
    return images_json, first_url, bool(normalized)


def _process_shared_emails(exam_id: int, shared_emails_input) -> list:
    """Xử lý danh sách email học sinh được chia sẻ đề thi riêng tư"""
    if not shared_emails_input:
        return []

    if isinstance(shared_emails_input, str):
        emails = [e.strip().lower() for e in shared_emails_input.replace(';', ',').split(',') if e.strip()]
    elif isinstance(shared_emails_input, list):
        emails = [str(e).strip().lower() for e in shared_emails_input if str(e).strip()]
    else:
        emails = []

    added_emails = []
    for email in set(emails):
        # Kiểm tra xem học sinh đã có trong hệ thống chưa
        student = user_repo.get_by_email(email)

        # Tránh trùng lặp
        existing = ExamShare.query.filter_by(exam_id=exam_id, email=email).first()
        if not existing:
            share = ExamShare(
                exam_id=exam_id,
                email=email,
                student_id=student.id if student else None
            )
            db.session.add(share)
            added_emails.append(email)

    return added_emails


def _notify_shared_students(exam: Exam, added_emails: list, teacher: Optional[User] = None):
    """Gửi thông báo tới các học sinh vừa được chia sẻ riêng đề thi."""
    if not added_emails:
        return
    try:
        from app.utils.socket_manager import send_notification_to_users
        student_ids = []
        for email in added_emails:
            student = user_repo.get_by_email(email)
            if student and student.id != exam.created_by:
                student_ids.append(student.id)
        if student_ids:
            teacher_name = teacher.name if teacher else 'Giáo viên'
            send_notification_to_users(
                student_ids,
                title=f"Bạn được chia sẻ đề thi riêng: {exam.title}",
                message=f"{teacher_name} vừa chia sẻ riêng đề thi '{exam.title}' (Toán {exam.grade}) cho bạn.",
                notif_type='exam_shared',
                data={
                    'exam_id': exam.id,
                    'exam_title': exam.title,
                    'teacher_name': teacher_name,
                }
            )
    except Exception:
        pass


def _notify_admins_exam_pending(exam: Exam, teacher: Optional[User] = None):
    """Gửi thông báo tới Admin khi có giáo viên gửi đề thi yêu cầu duyệt công khai."""
    try:
        from app.utils.socket_manager import send_notification_to_users
        admin_ids = [u.id for u in User.query.filter_by(role='admin', is_active=True).all()]
        if admin_ids:
            teacher_name = teacher.name if teacher else 'Giáo viên'
            send_notification_to_users(
                admin_ids,
                title=f"Yêu cầu duyệt đề công khai: {exam.title}",
                message=f"Giáo viên {teacher_name} vừa gửi đề thi '{exam.title}' (Toán {exam.grade}) chờ duyệt công khai.",
                notif_type='exam_pending_review',
                data={
                    'exam_id': exam.id,
                    'exam_title': exam.title,
                    'teacher_name': teacher_name,
                }
            )
    except Exception:
        pass


def _can_access_exam(exam: Exam, current_user: Optional[User]) -> bool:
    """Kiểm tra quyền xem/làm đề thi (công khai, riêng tư được chia sẻ, bài tập lớp, hoặc tác giả/admin)."""
    if exam.is_public and exam.status == 'published':
        return True

    if not current_user:
        return False

    if current_user.role == 'admin' or exam.created_by == current_user.id:
        return True

    user_email = (current_user.email or '').strip().lower()
    if user_email and any(s.email == user_email for s in exam.shares):
        return True

    # Kiểm tra nếu đề thi được gắn vào bài tập (Assignment) giao cho lớp/học sinh này
    if current_user.role == 'student':
        from app.models.assignment_model import Assignment, AssignmentTarget
        from sqlalchemy import or_
        student_class_ids = [c.id for c in current_user.classes]
        assigned = (
            Assignment.query
            .join(AssignmentTarget, Assignment.id == AssignmentTarget.assignment_id)
            .filter(
                Assignment.exam_id == exam.id,
                or_(
                    (AssignmentTarget.target_type == 'class') & (AssignmentTarget.target_id.in_(student_class_ids if student_class_ids else [-1])),
                    (AssignmentTarget.target_type == 'student') & (AssignmentTarget.target_id == current_user.id)
                )
            )
            .first()
        )
        if assigned:
            return True

    return False


def _shared_attempts(student: User):
    """Chỉ lấy lượt làm đề đã nộp của học sinh còn được chia sẻ trực tiếp."""
    return (
        select(Submission).join(Submission.exam)
        .where(
            Submission.student_id == student.id,
            Submission.assignment_id.is_(None),
            Submission.status.in_(('submitted', 'graded')),
            Exam.deleted_at.is_(None),
            Exam.shares.any(ExamShare.email == student.email.strip().lower()),
        )
    )


def _add_shared_history(items: list, student: User):
    # Tải tóm tắt tất cả đề trên trang trong một truy vấn, chưa tải nội dung bài làm.
    by_exam = {item['id']: item for item in items}
    for item in items:
        item['history'] = []
    stmt = (
        _shared_attempts(student)
        .where(Submission.exam_id.in_(by_exam.keys()))
        .with_only_columns(Submission.exam_id, Submission.id, Submission.submitted_at, Submission.score)
        .order_by(Submission.submitted_at.desc(), Submission.id.desc())
    )
    for exam_id, submission_id, submitted_at, score in db.session.execute(stmt):
        item = by_exam[exam_id]
        item['history'].append({
            'id': submission_id,
            'submitted_at': submitted_at.isoformat() + 'Z' if submitted_at else None,
            'score': None if item['show_solution_mode'] == 'never' else score,
        })


def get_shared_attempt(exam_id: int, submission_id: int, student: User) -> dict:
    # Lịch sử chỉ trả về bài làm của học sinh, kể cả khi giáo viên ẩn kết quả.
    stmt = (
        _shared_attempts(student)
        .where(Submission.exam_id == exam_id, Submission.id == submission_id)
        .options(
            joinedload(Submission.exam).load_only(Exam.show_solution_mode, Exam.total_score)
            .selectinload(Exam.questions).load_only(ExamQuestion.question_id, ExamQuestion.order_index),
            selectinload(Submission.answers).joinedload(SubmissionAnswer.question).selectinload(Question.options),
        )
    )
    sub = db.session.scalar(stmt)
    if sub is None:
        raise AppException("Không tìm thấy lượt làm bài được chia sẻ.", status_code=404)

    order = {eq.question_id: eq.order_index for eq in sub.exam.questions}
    questions = []
    for answer in sorted(sub.answers, key=lambda a: (order.get(a.question_id) or 0, a.id)):
        question = answer.question
        if not question:
            continue
        options = []
        if question.type in ('single', 'true_false', 'true_false_group'):
            options = [
                option.to_dict(include_correct=False)
                for option in sorted(question.options, key=lambda opt: opt.label)
            ]
        questions.append({
            'id': question.id,
            'content': question.content,
            'type': question.type,
            'images': question.get_images(),
            'options': options,
            'student_answer': display_answer(question, answer.answer),
            'statement_answers': read_statements(answer.answer) if question.type == 'true_false_group' else None,
        })
    return {
        'id': sub.id,
        'score': None if sub.exam.results_hidden else sub.score,
        'total_score': sub.exam.total_score,
        'file_url': sub.file_url,
        'questions': questions,
    }


def get_exams(params: dict, current_user: Optional[User] = None) -> dict:
    grade = params.get('grade')
    type_ = params.get('type')
    difficulty = params.get('difficulty')
    status = params.get('status')
    scope = params.get('scope')
    page = max(1, int(params.get('page', 1) or 1))
    per_page = min(max(1, int(params.get('per_page', 10) or 10)), 100)

    user_id = current_user.id if current_user else None
    user_role = current_user.role if current_user else None
    user_email = current_user.email if current_user else None

    cards = params.get('view') == 'cards'
    exams, total = exam_repo.filter_exams(
        grade=int(grade) if grade else None,
        type_=type_,
        difficulty=difficulty,
        status=status,
        current_user_id=user_id,
        current_user_role=user_role,
        current_user_email=user_email,
        scope=scope,
        page=page,
        per_page=per_page,
        cards=cards,
    )

    if cards:
        items = exams
    else:
        items = []
        for exam, question_count in exams:
            can_manage = bool(current_user and (user_role == 'admin' or exam.created_by == user_id))
            data = exam.to_dict(include_shares=can_manage, questions_count=question_count)
            if user_email and any(s.email == user_email.strip().lower() for s in exam.shares):
                data['is_shared_with_me'] = True
            items.append(data)
        if scope == 'shared' and user_role == 'student' and items:
            _add_shared_history(items, current_user)

    return {
        'items': items,
        'total': total,
        'page': page,
        'per_page': per_page
    }


def get_exam_detail(exam_id: int, is_admin: bool = False, current_user: Optional[User] = None) -> dict:
    exam = exam_repo.get_by_id(exam_id, eager_questions=True)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if not _can_access_exam(exam, current_user):
        raise AppException(
            "Đề thi này ở chế độ Riêng tư hoặc chưa xuất bản. Bạn không có quyền truy cập đề thi này.",
            status_code=403
        )

    can_manage = bool(current_user and (
        current_user.role == 'admin' or (current_user.role == 'teacher' and exam.created_by == current_user.id)
    ))
    return exam.to_dict(include_questions=True, include_correct=can_manage, include_shares=can_manage)


def create_exam(data: dict, user_id: int) -> dict:
    title = data.get('title', '').strip()
    if not title:
        raise AppException("Tiêu đề đề thi không được để trống.", status_code=400)

    creator = user_repo.get_by_id(user_id)
    visibility = data.get('visibility', 'public')  # 'public' hoặc 'private'

    if visibility == 'private':
        status = 'private'
        is_public = False
    else:
        # Nếu giáo viên đăng đề công khai: chuyển trạng thái chờ admin duyệt
        if creator and creator.role == 'teacher':
            status = 'pending_review'
            is_public = False
        else:
            status = 'published'
            is_public = True

    pdf_url = data.get('pdf_url')
    if pdf_url and isinstance(pdf_url, str) and pdf_url.startswith('data:'):
        try:
            from app.services import cloudinary_service
            uploaded_url = cloudinary_service.upload_file(pdf_url, resource_type='raw', folder='studymath/exams')
            if uploaded_url:
                pdf_url = uploaded_url
        except Exception:
            # Giữ nguyên chuỗi base64 vì cột MySQL đã là LONGTEXT
            pass

    exam = Exam(
        title=title,
        description=data.get('description', ''),
        grade=int(data.get('grade', 9)),
        duration_minutes=int(data.get('duration_minutes', 45)),
        total_score=float(data.get('total_score', 10.0)),
        difficulty=data.get('difficulty', 'medium'),
        type=data.get('type', 'test'),
        created_by=user_id,
        is_public=is_public,
        status=status,
        pdf_url=pdf_url,
        show_solution_mode=data.get('show_solution_mode', 'after_submit')
    )
    db.session.add(exam)
    db.session.flush()

    # Thêm câu hỏi của các phần trong cùng giao dịch với đề thi.
    mcq_list = data.get('mcq_questions') or data.get('questions') or []
    essay_list = data.get('essay_questions') or []

    if mcq_list and essay_list and mcq_list != essay_list:
        raw_questions = list(mcq_list) + list(essay_list)
    else:
        raw_questions = mcq_list or essay_list

    for idx, q_data in enumerate(raw_questions, start=1):
        q_id = q_data.get('id') or q_data.get('question_id')
        if not q_id:
            _validate_objective_question(q_data, q_data.get('type'), new=True)
        if q_id:
            eq = ExamQuestion(
                exam_id=exam.id,
                question_id=int(q_id),
                order_index=idx,
                **_get_section_fields(q_data),
                score=float(q_data.get('score', 1.0))
            )
            db.session.add(eq)
        elif q_data.get('content'):
            # Tạo câu hỏi mới cho đề thi (Trắc nghiệm hoặc Tự luận)
            q_options = q_data.get('options', [])
            q_type = q_data.get('type') or ('single' if q_options else 'essay')

            images_json, first_img_url, has_img = _normalize_question_images(q_data)
            new_q = Question(
                content=q_data.get('content').strip(),
                solution=q_data.get('solution', '').strip(),
                image_url=first_img_url,
                images_json=images_json,
                has_image=has_img,
                solution_image_url=q_data.get('solution_image_url'),
                type=q_type,
                difficulty=q_data.get('difficulty', exam.difficulty or 'medium'),
                status='published',
                created_by=user_id
            )
            db.session.add(new_q)
            db.session.flush()

            # Nếu là trắc nghiệm có options A, B, C, D
            for opt in q_options:
                new_opt = QuestionOption(
                    question_id=new_q.id,
                    label=opt.get('label', 'A'),
                    content=opt.get('content', '').strip(),
                    image_url=opt.get('image_url') or None,
                    is_correct=bool(opt.get('is_correct', False))
                )
                db.session.add(new_opt)

            eq = ExamQuestion(
                exam_id=exam.id,
                question_id=new_q.id,
                order_index=idx,
                **_get_section_fields(q_data),
                score=float(q_data.get('score', 1.0))
            )
            db.session.add(eq)

    # Xử lý chia sẻ riêng qua email nếu là Private
    added_share_emails = []
    if visibility == 'private' and data.get('shared_emails'):
        added_share_emails = _process_shared_emails(exam.id, data.get('shared_emails'))

    db.session.commit()

    if added_share_emails:
        _notify_shared_students(exam, added_share_emails, creator)
    if exam.status == 'pending_review':
        _notify_admins_exam_pending(exam, creator)

    return exam.to_dict(include_questions=True, include_correct=True, include_shares=True)


def generate_exam_by_count(data: dict, user_id: int) -> dict:
    """
    Tự động tạo đề thi gồm số lượng câu hỏi chỉ định từ ngân hàng câu hỏi.
    Hỗ trợ quyền Public (chờ duyệt) và Private (chia sẻ qua email học sinh).
    """
    title = data.get('title', '').strip()
    grade = int(data.get('grade', 9))
    question_count = int(data.get('question_count', 10))
    duration_minutes = int(data.get('duration_minutes', 45))
    total_score = float(data.get('total_score', 10.0))
    difficulty = data.get('difficulty', 'medium')
    type_ = data.get('type', 'test')
    visibility = data.get('visibility', 'public')
    shared_emails = data.get('shared_emails')

    creator = user_repo.get_by_id(user_id)

    if not title:
        title = f"Đề thi trắc nghiệm Toán {grade} - {question_count} câu ({datetime.now().strftime('%d/%m/%Y')})"

    if question_count < 1 or question_count > 100:
        raise AppException("Số lượng câu hỏi phải từ 1 đến 100 câu.", status_code=400)

    # 1. Lọc danh sách (id, difficulty) nhẹ thay vì nạp toàn bộ bảng Question vào RAM
    base_stmt = select(Question.id, Question.difficulty).where(
        Question.deleted_at.is_(None),
        Question.status == 'published'
    )

    topic_id = data.get('topic_id')
    chapter_id = data.get('chapter_id')
    filtered_stmt = base_stmt
    if topic_id:
        filtered_stmt = filtered_stmt.where(Question.topic_id == int(topic_id))
    elif chapter_id:
        filtered_stmt = filtered_stmt.where(Question.chapter_id == int(chapter_id))

    available_rows = db.session.execute(filtered_stmt).all()

    if len(available_rows) < question_count and (topic_id or chapter_id):
        available_rows = db.session.execute(base_stmt).all()

    if not available_rows:
        raise AppException("Ngân hàng câu hỏi hiện chưa có câu hỏi nào để tạo đề.", status_code=400)

    # 2. Thuật toán chọn ngẫu nhiên ID câu hỏi
    selected_ids = []
    if difficulty == 'mixed' and len(available_rows) >= question_count:
        easy_target = max(1, int(question_count * 0.4))
        med_target = max(1, int(question_count * 0.4))
        hard_target = max(1, question_count - easy_target - med_target)

        easy_pool = [r[0] for r in available_rows if r[1] == 'easy']
        med_pool = [r[0] for r in available_rows if r[1] == 'medium']
        hard_pool = [r[0] for r in available_rows if r[1] in ['hard', 'very_hard']]

        selected_ids.extend(random.sample(easy_pool, min(len(easy_pool), easy_target)))
        selected_ids.extend(random.sample(med_pool, min(len(med_pool), med_target)))
        selected_ids.extend(random.sample(hard_pool, min(len(hard_pool), hard_target)))

        remaining_needed = question_count - len(selected_ids)
        if remaining_needed > 0:
            picked_set = set(selected_ids)
            remaining_pool = [r[0] for r in available_rows if r[0] not in picked_set]
            selected_ids.extend(random.sample(remaining_pool, min(len(remaining_pool), remaining_needed)))
    else:
        target_pool = (
            [r[0] for r in available_rows if r[1] == difficulty]
            if difficulty in ['easy', 'medium', 'hard']
            else [r[0] for r in available_rows]
        )
        if len(target_pool) >= question_count:
            selected_ids = random.sample(target_pool, question_count)
        else:
            selected_ids = list(target_pool)
            needed = question_count - len(selected_ids)
            picked_set = set(selected_ids)
            rest_pool = [r[0] for r in available_rows if r[0] not in picked_set]
            selected_ids.extend(random.sample(rest_pool, min(len(rest_pool), needed)))

    actual_count = len(selected_ids)
    score_per_question = round(total_score / actual_count, 2) if actual_count > 0 else 1.0

    # 3. Phân quyền Public / Private
    if visibility == 'private':
        status = 'private'
        is_public = False
    else:
        if creator and creator.role == 'teacher':
            status = 'pending_review'
            is_public = False
        else:
            status = 'published'
            is_public = True

    pdf_url = data.get('pdf_url')
    if pdf_url and isinstance(pdf_url, str) and pdf_url.startswith('data:'):
        try:
            from app.services import cloudinary_service
            uploaded_url = cloudinary_service.upload_file(pdf_url, resource_type='raw', folder='studymath/exams')
            if uploaded_url:
                pdf_url = uploaded_url
        except Exception:
            pass

    exam = Exam(
        title=title,
        description=f"Đề thi gồm {actual_count} câu hỏi môn Toán lớp {grade}.",
        grade=grade,
        duration_minutes=duration_minutes,
        total_score=total_score,
        difficulty=difficulty if difficulty != 'mixed' else 'medium',
        type=type_,
        created_by=user_id,
        is_public=is_public,
        status=status,
        pdf_url=pdf_url,
        show_solution_mode=data.get('show_solution_mode', 'after_submit')
    )
    db.session.add(exam)
    db.session.flush()

    for idx, qid in enumerate(selected_ids, start=1):
        eq = ExamQuestion(
            exam_id=exam.id,
            question_id=qid,
            order_index=idx,
            score=score_per_question
        )
        db.session.add(eq)

    # 4. Gắn danh sách email học sinh nếu là Private
    added_share_emails = []
    if visibility == 'private' and shared_emails:
        added_share_emails = _process_shared_emails(exam.id, shared_emails)

    db.session.commit()

    if added_share_emails:
        _notify_shared_students(exam, added_share_emails, creator)
    if exam.status == 'pending_review':
        _notify_admins_exam_pending(exam, creator)

    return exam.to_dict(include_questions=True, include_shares=True)


def approve_exam(exam_id: int) -> dict:
    """Quản trị viên duyệt đề thi công khai từ giáo viên"""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    exam.status = 'published'
    exam.is_public = True
    db.session.commit()

    if exam.created_by:
        try:
            from app.utils.socket_manager import send_notification_to_user
            send_notification_to_user(
                exam.created_by,
                title=f"Đề thi đã được duyệt công khai: {exam.title}",
                message=f"Quản trị viên đã duyệt đề thi '{exam.title}' lên Ngân hàng đề công khai.",
                notif_type='exam_approved',
                data={'exam_id': exam.id, 'exam_title': exam.title, 'status': 'published'}
            )
        except Exception:
            pass

    return exam.to_dict(include_shares=True)


def reject_exam(exam_id: int, reason: str = '') -> dict:
    """Quản trị viên từ chối đề thi công khai"""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    exam.status = 'rejected'
    exam.is_public = False
    db.session.commit()

    if exam.created_by:
        try:
            from app.utils.socket_manager import send_notification_to_user
            reason_txt = f" Lý do: {reason.strip()}" if reason and reason.strip() else ""
            send_notification_to_user(
                exam.created_by,
                title=f"Đề thi bị từ chối duyệt: {exam.title}",
                message=f"Đề thi '{exam.title}' chưa được duyệt công khai.{reason_txt}",
                notif_type='exam_rejected',
                data={'exam_id': exam.id, 'exam_title': exam.title, 'status': 'rejected', 'reason': reason}
            )
        except Exception:
            pass

    return exam.to_dict(include_shares=True)


def share_exam_with_emails(exam_id: int, emails_input, current_user: Optional[User] = None) -> list:
    """Chia sẻ trực tiếp qua email, độc lập với trạng thái xuất bản của đề."""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if current_user and current_user.role != 'admin' and exam.created_by != current_user.id:
        raise AppException("Bạn không có quyền chia sẻ đề thi của giáo viên khác.", status_code=403)

    added_emails = _process_shared_emails(exam.id, emails_input)
    db.session.commit()

    if added_emails:
        _notify_shared_students(exam, added_emails, current_user)

    return [s.email for s in ExamShare.query.filter_by(exam_id=exam.id).all()]


def remove_shared_email(exam_id: int, email: str, current_user: User) -> list:
    """Gỡ chia sẻ riêng cho một email, giữ nguyên trạng thái xuất bản."""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if current_user.role != 'admin' and exam.created_by != current_user.id:
        raise AppException("Bạn không có quyền quản lý chia sẻ đề thi này.", status_code=403)

    clean_email = email.lower().strip()
    ExamShare.query.filter_by(exam_id=exam.id, email=clean_email).delete()
    db.session.commit()
    return [s.email for s in exam.shares]


def change_exam_visibility(exam_id: int, visibility: str, current_user: User) -> dict:
    """Chuyển đổi trạng thái Public hoặc Private cho đề thi"""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if current_user.role != 'admin' and exam.created_by != current_user.id:
        raise AppException("Bạn không có quyền thay đổi trạng thái đề thi này.", status_code=403)

    v = visibility.lower().strip()
    if v == 'private':
        exam.status = 'private'
        exam.is_public = False
    elif v == 'public':
        if current_user.role == 'teacher':
            exam.status = 'pending_review'
            exam.is_public = False
        else:
            exam.status = 'published'
            exam.is_public = True
    else:
        raise AppException("Trạng thái hiển thị không hợp lệ.", status_code=400)

    db.session.commit()
    return exam.to_dict(include_questions=True, include_correct=True, include_shares=True)


def update_exam(exam_id: int, data: dict, current_user: User) -> dict:
    """
    Chỉnh sửa đề thi.
    ĐIỀU KIỆN: Chỉ được phép chỉnh sửa đề khi còn ở chế độ riêng tư (private) và chưa gửi cho email nào.
    """
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if current_user.role != 'admin' and exam.created_by != current_user.id:
        raise AppException("Bạn không có quyền chỉnh sửa đề thi này.", status_code=403)

    # Kiểm tra điều kiện: chế độ riêng tư và chưa gửi cho email nào
    is_private = (exam.status == 'private') or (not exam.is_public)
    has_shared_emails = len(exam.shares) > 0

    if not is_private or has_shared_emails:
        raise AppException(
            "Chỉ được phép chỉnh sửa đề thi khi đề đang ở chế độ Riêng tư (Private) và chưa chia sẻ tới bất kỳ email học sinh nào.",
            status_code=400
        )

    title = data.get('title', '').strip()
    if title:
        exam.title = title

    if 'description' in data:
        exam.description = data.get('description', '')
    if 'grade' in data:
        exam.grade = int(data.get('grade', exam.grade))
    if 'duration_minutes' in data:
        exam.duration_minutes = int(data.get('duration_minutes', exam.duration_minutes))
    if 'total_score' in data:
        exam.total_score = float(data.get('total_score', exam.total_score))
    if 'difficulty' in data:
        exam.difficulty = data.get('difficulty', exam.difficulty)
    if 'show_solution_mode' in data:
        exam.show_solution_mode = data.get('show_solution_mode', exam.show_solution_mode)
    if 'type' in data:
        exam.type = data.get('type', exam.type)

    # Cập nhật PDF URL
    if data.get('type') == 'pdf' or exam.type == 'pdf':
        exam.pdf_url = data.get('pdf_url', exam.pdf_url)
    elif 'pdf_url' in data and not data.get('pdf_url'):
        exam.pdf_url = None

    # Cập nhật danh sách câu hỏi nếu được cung cấp
    if 'questions' in data or 'essay_questions' in data or 'mcq_questions' in data:
        # Xóa các liên kết ExamQuestion hiện tại
        ExamQuestion.query.filter_by(exam_id=exam.id).delete()

        mcq_list = data.get('mcq_questions') or data.get('questions') or []
        essay_list = data.get('essay_questions') or []

        if mcq_list and essay_list and mcq_list != essay_list:
            raw_questions = list(mcq_list) + list(essay_list)
        else:
            raw_questions = mcq_list or essay_list

        for idx, q_data in enumerate(raw_questions, start=1):
            q_id = q_data.get('id') or q_data.get('question_id')
            if not q_id:
                _validate_objective_question(q_data, q_data.get('type'), new=True)
            if q_id:
                # Nếu câu hỏi đã có ID
                existing_q = Question.query.get(int(q_id))
                if existing_q:
                    _validate_objective_question(q_data, existing_q.type)
                    if q_data.get('content'):
                        existing_q.content = q_data['content'].strip()
                    if 'solution' in q_data:
                        existing_q.solution = q_data.get('solution', '').strip()
                    if 'images' in q_data or 'image_url' in q_data:
                        images_json, first_img_url, has_img = _normalize_question_images(q_data)
                        existing_q.image_url = first_img_url
                        existing_q.images_json = images_json
                        existing_q.has_image = has_img
                    if 'solution_image_url' in q_data:
                        existing_q.solution_image_url = q_data.get('solution_image_url')
                    if q_data.get('options'):
                        QuestionOption.query.filter_by(question_id=existing_q.id).delete()
                        for opt in q_data['options']:
                            new_opt = QuestionOption(
                                question_id=existing_q.id,
                                label=opt.get('label', 'A'),
                                content=opt.get('content', '').strip(),
                                image_url=opt.get('image_url') or None,
                                is_correct=bool(opt.get('is_correct', False))
                            )
                            db.session.add(new_opt)

                eq = ExamQuestion(
                    exam_id=exam.id,
                    question_id=int(q_id),
                    order_index=idx,
                    **_get_section_fields(q_data),
                    score=float(q_data.get('score', 1.0))
                )
                db.session.add(eq)
            elif q_data.get('content'):
                # Tạo câu hỏi mới
                q_options = q_data.get('options', [])
                q_type = q_data.get('type') or ('single' if q_options else 'essay')
                images_json, first_img_url, has_img = _normalize_question_images(q_data)

                new_q = Question(
                    content=q_data.get('content').strip(),
                    solution=q_data.get('solution', '').strip(),
                    image_url=first_img_url,
                    images_json=images_json,
                    has_image=has_img,
                    solution_image_url=q_data.get('solution_image_url'),
                    type=q_type,
                    difficulty=q_data.get('difficulty', exam.difficulty or 'medium'),
                    status='published',
                    created_by=current_user.id
                )
                db.session.add(new_q)
                db.session.flush()

                for opt in q_options:
                    new_opt = QuestionOption(
                        question_id=new_q.id,
                        label=opt.get('label', 'A'),
                        content=opt.get('content', '').strip(),
                        image_url=opt.get('image_url') or None,
                        is_correct=bool(opt.get('is_correct', False))
                    )
                    db.session.add(new_opt)

                eq = ExamQuestion(
                    exam_id=exam.id,
                    question_id=new_q.id,
                    order_index=idx,
                    **_get_section_fields(q_data),
                    score=float(q_data.get('score', 1.0))
                )
                db.session.add(eq)

    db.session.commit()
    return exam.to_dict(include_questions=True, include_correct=True)


def delete_exam(exam_id: int, current_user: Optional[User] = None) -> bool:
    exam = exam_repo.get_by_id(exam_id, eager_questions=True)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if current_user and current_user.role != 'admin' and exam.created_by != current_user.id:
        raise AppException("Bạn không có quyền xóa đề thi của giáo viên/quản trị viên khác.", status_code=403)

    # Thu thập các URL ảnh / PDF chỉ thuộc riêng đề thi này để dọn dẹp trên Cloudinary
    urls_to_delete = set()
    if exam.pdf_url and 'res.cloudinary.com' in exam.pdf_url:
        other_pdf_count = Exam.query.filter(
            Exam.id != exam.id,
            Exam.is_deleted == False,
            Exam.pdf_url == exam.pdf_url
        ).count()
        if other_pdf_count == 0:
            urls_to_delete.add(exam.pdf_url)

    for eq in exam.questions:
        q = eq.question
        if not q:
            continue
        other_q_count = (
            db.session.query(ExamQuestion)
            .join(Exam, ExamQuestion.exam_id == Exam.id)
            .filter(
                ExamQuestion.question_id == q.id,
                Exam.id != exam.id,
                Exam.is_deleted == False
            )
            .count()
        )
        if other_q_count == 0:
            if q.image_url:
                urls_to_delete.add(q.image_url)
            for img in q.get_images():
                if img.get('url'):
                    urls_to_delete.add(img['url'])
            if q.solution_image_url:
                urls_to_delete.add(q.solution_image_url)
            for opt in q.options:
                if opt.image_url:
                    urls_to_delete.add(opt.image_url)

    success = exam_repo.delete_by_id(exam_id)
    if not success:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if urls_to_delete:
        from app.services import cloudinary_service
        for url in urls_to_delete:
            cloudinary_service.delete_file_by_url(url)

    return True


def toggle_publish_exam(exam_id: int, current_user: Optional[User] = None) -> dict:
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    if current_user and current_user.role != 'admin' and exam.created_by != current_user.id:
        raise AppException("Bạn không có quyền thay đổi trạng thái xuất bản của đề thi này.", status_code=403)

    if exam.is_public:
        exam.is_public = False
        exam.status = 'private'
    else:
        # Giáo viên bật công khai phải chờ Quản trị viên duyệt (không được tự vượt quyền lên 'published')
        if current_user and current_user.role == 'teacher':
            exam.is_public = False
            exam.status = 'pending_review'
        else:
            exam.is_public = True
            exam.status = 'published'

    db.session.commit()
    if exam.status == 'pending_review':
        _notify_admins_exam_pending(exam, current_user)
    return exam.to_dict(include_shares=True)


def start_exam(exam_id: int, user_id: int) -> dict:
    exam = exam_repo.get_by_id(exam_id, eager_questions=True)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    user = user_repo.get_by_id(user_id)
    if not _can_access_exam(exam, user):
        raise AppException("Bạn không có quyền làm đề thi này.", status_code=403)

    sub = Submission.query.filter_by(exam_id=exam.id, student_id=user_id, status='in_progress').first()
    if not sub:
        sub = Submission(
            exam_id=exam.id,
            student_id=user_id,
            started_at=datetime.utcnow(),
            status='in_progress'
        )
        db.session.add(sub)
        db.session.commit()

    return {
        'submission': sub.receipt() if user.role == 'student' and exam.results_hidden else sub.to_dict(),
        'exam': exam.to_dict(include_questions=True, include_correct=False)
    }


def submit_exam(exam_id: int, user_id: int, answers_map: dict = None, file_url: Optional[str] = None) -> dict:
    answers_map = answers_map or {}
    exam = exam_repo.get_by_id(exam_id, eager_questions=True)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    user = user_repo.get_by_id(user_id)
    if not _can_access_exam(exam, user):
        raise AppException("Bạn không có quyền nộp bài cho đề thi này.", status_code=403)

    hide_results = user.role == 'student' and exam.results_hidden
    sub = Submission.query.filter_by(exam_id=exam.id, student_id=user_id, status='in_progress').first()
    if not sub:
        sub = Submission(
            exam_id=exam.id,
            student_id=user_id,
            started_at=datetime.utcnow(),
            status='in_progress'
        )
        db.session.add(sub)
        db.session.flush()

    if file_url:
        sub.file_url = file_url

    total_questions = len(exam.questions)
    correct_count = 0
    earned_points = 0.0
    has_essay = False

    # Xử lý đề thi chỉ PDF (không có câu hỏi con trên hệ thống)
    if total_questions == 0:
        sub.score = None
        sub.status = 'submitted'
        sub.submitted_at = datetime.utcnow()
        db.session.commit()
        if hide_results:
            return sub.receipt()
        return {
            'submission': sub.to_dict(),
            'submission_id': sub.id,
            'score': None,
            'correct_count': 0,
            'total_questions': 0,
            'message': 'Đã nộp bài giải PDF thành công!'
        }

    existing_ans_map = {
        sa.question_id: sa
        for sa in SubmissionAnswer.query.filter_by(submission_id=sub.id).all()
    }

    for eq in exam.questions:
        q = eq.question
        if not q:
            continue
        answer = answers_map.get(str(q.id), answers_map.get(q.id))

        # Kiểm tra nếu là câu hỏi tự luận
        is_essay = q.type == 'essay' or (not q.options and q.type not in OBJECTIVE_TYPES)
        if is_essay:
            user_ans = str(answer or '').strip()
            has_essay = True
            is_correct = None
            q_score = None
        else:
            user_ans, is_correct, fraction = grade_answer(q, answer)
            correct_count += int(is_correct)
            q_score = eq.score * fraction
            earned_points += q_score

        ans_record = existing_ans_map.get(q.id)
        if not ans_record:
            ans_record = SubmissionAnswer(
                submission_id=sub.id,
                question_id=q.id,
                answer=user_ans,
                is_correct=is_correct,
                score=q_score
            )
            db.session.add(ans_record)
        else:
            ans_record.answer = user_ans
            ans_record.is_correct = is_correct
            ans_record.score = q_score

    # Tính điểm trắc nghiệm
    score = objective_exam_score(exam, earned_points) if not has_essay else None
    sub.score = score
    sub.submitted_at = datetime.utcnow()
    sub.status = 'graded' if not has_essay else 'submitted'

    db.session.commit()

    try:
        from app.services import streak_service
        streak_service.record_study_activity(user_id, activity_type='exam')
    except Exception:
        pass

    if hide_results:
        return sub.receipt()

    review_data = None
    try:
        from app.services import assignment_service
        review_data = assignment_service.get_submission_detail(sub.id, user)
    except Exception:
        pass

    return {
        'submission': sub.to_dict(),
        'submission_id': sub.id,
        'score': score,
        'correct_count': correct_count,
        'total_questions': total_questions,
        'review': review_data,
        'show_solution_mode': exam.show_solution_mode or 'after_submit'
    }


def get_shared_exams_with_students(current_user: User) -> List[dict]:
    """
    Lấy danh sách các đề thi được giáo viên chia sẻ trực tiếp (ExamShare),
    kèm thông tin đề thi và học sinh được chia sẻ (Batch-loaded chống N+1 queries).
    """
    if not current_user:
        raise AppException("Yêu cầu đăng nhập.", status_code=401)

    is_admin = current_user.role == 'admin'

    subquery = select(ExamShare.exam_id).distinct()
    stmt = (
        select(Exam)
        .options(
            joinedload(Exam.author),
            selectinload(Exam.questions),
            selectinload(Exam.shares).joinedload(ExamShare.student).selectinload(User.classes),
        )
        .where(
            Exam.deleted_at.is_(None),
            Exam.id.in_(subquery)
        )
    )

    if not is_admin:
        stmt = stmt.where(Exam.created_by == current_user.id)

    stmt = stmt.order_by(Exam.updated_at.desc())
    exams = list(db.session.scalars(stmt).unique().all())
    if not exams:
        return []

    exam_ids = [e.id for e in exams]

    # Liên kết các share chưa có student_id qua email trong 1 query batch
    missing_emails = {
        s.email.strip().lower()
        for e in exams
        for s in e.shares
        if not s.student and s.email
    }
    email_user_map = {}
    if missing_emails:
        matched_users = (
            User.query.options(selectinload(User.classes))
            .filter(User.email.in_(missing_emails))
            .all()
        )
        email_user_map = {u.email.lower(): u for u in matched_users}

    all_student_ids = set()
    dirty_shares = False
    for exam in exams:
        for share in exam.shares:
            st = share.student
            if not st and share.email:
                st = email_user_map.get(share.email.strip().lower())
                if st:
                    share.student_id = st.id
                    share.student = st
                    dirty_shares = True
            if st:
                all_student_ids.add(st.id)

    # Batch load bài nộp mới nhất cho từng cặp (exam_id, student_id)
    latest_sub_map = {}
    if exam_ids and all_student_ids:
        all_subs = (
            Submission.query
            .filter(
                Submission.exam_id.in_(exam_ids),
                Submission.student_id.in_(all_student_ids)
            )
            .order_by(Submission.id.asc())
            .all()
        )
        for s in all_subs:
            latest_sub_map[(s.exam_id, s.student_id)] = s

    result = []
    for exam in exams:
        exam_dict = exam.to_dict(include_shares=True)
        sorted_shares = sorted(
            exam.shares,
            key=lambda sh: sh.shared_at or datetime.min,
            reverse=True
        )

        shared_students = []
        submitted_count = 0
        graded_count = 0
        total_score_sum = 0.0

        for share in sorted_shares:
            student = share.student
            student_info = {
                'share_id': share.id,
                'email': share.email,
                'shared_at': share.shared_at.strftime('%Y-%m-%d %H:%M') if share.shared_at else None,
                'student_id': student.id if student else None,
                'student_name': student.name if student else 'Chưa đăng ký tài khoản',
                'student_avatar': student.avatar if student else None,
                'classes': [c.name for c in student.classes] if student and hasattr(student, 'classes') else [],
                'submission': None
            }

            if student:
                sub = latest_sub_map.get((exam.id, student.id))
                if sub:
                    has_sub = sub.status in ['submitted', 'graded']
                    if has_sub:
                        submitted_count += 1
                    if sub.status == 'graded' and sub.score is not None:
                        graded_count += 1
                        total_score_sum += sub.score

                    student_info['submission'] = {
                        'id': sub.id,
                        'status': sub.status,
                        'score': sub.score,
                        'submitted_at': sub.submitted_at.strftime('%Y-%m-%d %H:%M') if sub.submitted_at else None,
                        'is_late': sub.is_late
                    }

            shared_students.append(student_info)

        exam_dict['shared_students'] = shared_students
        exam_dict['total_shared'] = len(shared_students)
        exam_dict['submitted_count'] = submitted_count
        exam_dict['graded_count'] = graded_count
        exam_dict['average_score'] = round(total_score_sum / graded_count, 1) if graded_count > 0 else None

        result.append(exam_dict)

    if dirty_shares:
        try:
            db.session.commit()
        except Exception:
            db.session.rollback()

    return result

