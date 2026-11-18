import random
from datetime import datetime
from typing import Optional, List
from sqlalchemy import select, func
from app.models.base_model import db
from app.models.exam_model import Exam, ExamQuestion, ExamShare
from app.models.assignment_model import Submission, SubmissionAnswer
from app.models.question_model import Question, QuestionOption
from app.models.user_model import User
from app.repositories import exam_repo, user_repo
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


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


def get_exams(params: dict, current_user: Optional[User] = None) -> dict:
    grade = params.get('grade')
    type_ = params.get('type')
    difficulty = params.get('difficulty')
    status = params.get('status')
    scope = params.get('scope')
    page = int(params.get('page', 1))
    per_page = int(params.get('per_page', 10))

    user_id = current_user.id if current_user else None
    user_role = current_user.role if current_user else None
    user_email = current_user.email if current_user else None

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
        per_page=per_page
    )

    items = []
    for e in exams:
        d = e.to_dict()
        if user_email and any(s.email == user_email.strip().lower() for s in e.shares):
            d['is_shared_with_me'] = True
        items.append(d)

    return {
        'items': items,
        'total': total,
        'page': page,
        'per_page': per_page
    }


def get_exam_detail(exam_id: int, is_admin: bool = False, current_user: Optional[User] = None) -> dict:
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    # Kiểm tra quyền truy cập đối với đề Private
    if not exam.is_public and exam.status == 'private':
        user_role = current_user.role if current_user else None
        user_id = current_user.id if current_user else None
        user_email = current_user.email.strip().lower() if current_user else None

        can_access = False
        if exam.created_by == user_id:
            can_access = True
        elif user_email and any(s.email == user_email for s in exam.shares):
            can_access = True

        if not can_access:
            raise AppException("Đề thi này được giáo viên đặt chế độ Riêng tư (Private). Bạn không nằm trong danh sách email được cấp quyền.", status_code=403)

    return exam.to_dict(include_questions=True, include_correct=is_admin)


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
        pdf_url=data.get('pdf_url'),
        show_solution_mode=data.get('show_solution_mode', 'after_submit')
    )
    exam = exam_repo.save(exam)

    # Thêm câu hỏi (hỗ trợ cả câu hỏi trắc nghiệm và câu hỏi tự luận cùng lúc)
    mcq_list = data.get('mcq_questions') or data.get('questions') or []
    essay_list = data.get('essay_questions') or []

    if mcq_list and essay_list and mcq_list != essay_list:
        raw_questions = list(mcq_list) + list(essay_list)
    else:
        raw_questions = mcq_list or essay_list

    for idx, q_data in enumerate(raw_questions, start=1):
        q_id = q_data.get('id') or q_data.get('question_id')
        if q_id:
            eq = ExamQuestion(
                exam_id=exam.id,
                question_id=int(q_id),
                order_index=idx,
                score=float(q_data.get('score', 1.0))
            )
            db.session.add(eq)
        elif q_data.get('content'):
            # Tạo câu hỏi mới cho đề thi (Trắc nghiệm hoặc Tự luận)
            q_options = q_data.get('options', [])
            q_type = q_data.get('type') or ('single' if q_options else 'essay')

            new_q = Question(
                content=q_data.get('content').strip(),
                solution=q_data.get('solution', '').strip(),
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
                    is_correct=bool(opt.get('is_correct', False))
                )
                db.session.add(new_opt)

            eq = ExamQuestion(
                exam_id=exam.id,
                question_id=new_q.id,
                order_index=idx,
                score=float(q_data.get('score', 1.0))
            )
            db.session.add(eq)

    # Xử lý chia sẻ riêng qua email nếu là Private
    if visibility == 'private' and data.get('shared_emails'):
        _process_shared_emails(exam.id, data.get('shared_emails'))

    db.session.commit()
    return exam.to_dict(include_questions=True, include_correct=True)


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

    if question_count < 1:
        raise AppException("Số lượng câu hỏi phải từ 1 trở lên.", status_code=400)

    # 1. Lọc câu hỏi khả dụng
    query = Question.query.filter(
        Question.deleted_at.is_(None),
        Question.status == 'published'
    )

    topic_id = data.get('topic_id')
    chapter_id = data.get('chapter_id')
    if topic_id:
        query = query.filter(Question.topic_id == int(topic_id))
    elif chapter_id:
        query = query.filter(Question.chapter_id == int(chapter_id))

    available_questions = query.all()

    if len(available_questions) < question_count:
        fallback_query = Question.query.filter(
            Question.deleted_at.is_(None),
            Question.status == 'published'
        )
        available_questions = fallback_query.all()

    if not available_questions:
        raise AppException("Ngân hàng câu hỏi hiện chưa có câu hỏi nào để tạo đề.", status_code=400)

    # 2. Thuật toán chọn câu hỏi
    selected_questions = []
    if difficulty == 'mixed' and len(available_questions) >= question_count:
        easy_target = max(1, int(question_count * 0.4))
        med_target = max(1, int(question_count * 0.4))
        hard_target = max(1, question_count - easy_target - med_target)

        easy_pool = [q for q in available_questions if q.difficulty == 'easy']
        med_pool = [q for q in available_questions if q.difficulty == 'medium']
        hard_pool = [q for q in available_questions if q.difficulty in ['hard', 'very_hard']]

        selected_questions.extend(random.sample(easy_pool, min(len(easy_pool), easy_target)))
        selected_questions.extend(random.sample(med_pool, min(len(med_pool), med_target)))
        selected_questions.extend(random.sample(hard_pool, min(len(hard_pool), hard_target)))

        remaining_needed = question_count - len(selected_questions)
        if remaining_needed > 0:
            picked_ids = {q.id for q in selected_questions}
            remaining_pool = [q for q in available_questions if q.id not in picked_ids]
            selected_questions.extend(random.sample(remaining_pool, min(len(remaining_pool), remaining_needed)))
    else:
        target_pool = [q for q in available_questions if q.difficulty == difficulty] if difficulty in ['easy', 'medium', 'hard'] else available_questions
        if len(target_pool) >= question_count:
            selected_questions = random.sample(target_pool, question_count)
        else:
            selected_questions = list(target_pool)
            needed = question_count - len(selected_questions)
            picked_ids = {q.id for q in selected_questions}
            rest_pool = [q for q in available_questions if q.id not in picked_ids]
            selected_questions.extend(random.sample(rest_pool, min(len(rest_pool), needed)))

    actual_count = len(selected_questions)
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
        pdf_url=data.get('pdf_url'),
        show_solution_mode=data.get('show_solution_mode', 'after_submit')
    )
    db.session.add(exam)
    db.session.flush()

    for idx, q in enumerate(selected_questions, start=1):
        eq = ExamQuestion(
            exam_id=exam.id,
            question_id=q.id,
            order_index=idx,
            score=score_per_question
        )
        db.session.add(eq)

    # 4. Gắn danh sách email học sinh nếu là Private
    if visibility == 'private' and shared_emails:
        _process_shared_emails(exam.id, shared_emails)

    db.session.commit()
    return exam.to_dict(include_questions=True)


def approve_exam(exam_id: int) -> dict:
    """Quản trị viên duyệt đề thi công khai từ giáo viên"""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    exam.status = 'published'
    exam.is_public = True
    db.session.commit()
    return exam.to_dict()


def reject_exam(exam_id: int, reason: str = '') -> dict:
    """Quản trị viên từ chối đề thi công khai"""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    exam.status = 'rejected'
    exam.is_public = False
    db.session.commit()
    return exam.to_dict()


def share_exam_with_emails(exam_id: int, emails_input) -> list:
    """Giáo viên thêm email học sinh được chia sẻ đề thi Private"""
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    added = _process_shared_emails(exam.id, emails_input)
    db.session.commit()
    return [s.email for s in exam.shares]


def remove_shared_email(exam_id: int, email: str, current_user: User) -> list:
    """Xóa email học sinh khỏi quyền truy cập đề thi Private"""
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
    return exam.to_dict(include_questions=True, include_correct=True)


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
            if q_id:
                # Nếu câu hỏi đã có ID
                existing_q = Question.query.get(int(q_id))
                if existing_q:
                    if q_data.get('content'):
                        existing_q.content = q_data['content'].strip()
                    if 'solution' in q_data:
                        existing_q.solution = q_data.get('solution', '').strip()
                    if 'solution_image_url' in q_data:
                        existing_q.solution_image_url = q_data.get('solution_image_url')
                    if q_data.get('options'):
                        QuestionOption.query.filter_by(question_id=existing_q.id).delete()
                        for opt in q_data['options']:
                            new_opt = QuestionOption(
                                question_id=existing_q.id,
                                label=opt.get('label', 'A'),
                                content=opt.get('content', '').strip(),
                                is_correct=bool(opt.get('is_correct', False))
                            )
                            db.session.add(new_opt)

                eq = ExamQuestion(
                    exam_id=exam.id,
                    question_id=int(q_id),
                    order_index=idx,
                    score=float(q_data.get('score', 1.0))
                )
                db.session.add(eq)
            elif q_data.get('content'):
                # Tạo câu hỏi mới
                q_options = q_data.get('options', [])
                q_type = q_data.get('type') or ('single' if q_options else 'essay')

                new_q = Question(
                    content=q_data.get('content').strip(),
                    solution=q_data.get('solution', '').strip(),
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
                        is_correct=bool(opt.get('is_correct', False))
                    )
                    db.session.add(new_opt)

                eq = ExamQuestion(
                    exam_id=exam.id,
                    question_id=new_q.id,
                    order_index=idx,
                    score=float(q_data.get('score', 1.0))
                )
                db.session.add(eq)

    db.session.commit()
    return exam.to_dict(include_questions=True, include_correct=True)


def delete_exam(exam_id: int) -> bool:
    success = exam_repo.delete_by_id(exam_id)
    if not success:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)
    return True


def toggle_publish_exam(exam_id: int) -> dict:
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

    exam.is_public = not exam.is_public
    exam.status = 'published' if exam.is_public else 'draft'
    db.session.commit()
    return exam.to_dict()


def start_exam(exam_id: int, user_id: int) -> dict:
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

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
        'submission': sub.to_dict(),
        'exam': exam.to_dict(include_questions=True, include_correct=False)
    }


def submit_exam(exam_id: int, user_id: int, answers_map: dict = None, file_url: Optional[str] = None) -> dict:
    answers_map = answers_map or {}
    exam = exam_repo.get_by_id(exam_id)
    if not exam:
        raise AppException(ErrorCode.EXAM_NOT_FOUND)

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
    has_essay = False

    # Xử lý đề thi chỉ PDF (không có câu hỏi con trên hệ thống)
    if total_questions == 0:
        sub.score = None
        sub.status = 'submitted'
        sub.submitted_at = datetime.utcnow()
        db.session.commit()
        return {
            'submission': sub.to_dict(),
            'submission_id': sub.id,
            'score': None,
            'correct_count': 0,
            'total_questions': 0,
            'message': 'Đã nộp bài giải PDF thành công!'
        }

    for eq in exam.questions:
        q = eq.question
        user_ans = str(answers_map.get(str(q.id)) or answers_map.get(q.id) or '').strip()

        # Kiểm tra nếu là câu hỏi tự luận
        is_essay = (q.type == 'essay') or (not q.options)
        if is_essay:
            has_essay = True
            is_correct = None
            q_score = None
        else:
            is_correct = False
            correct_opt = next((opt.label for opt in q.options if opt.is_correct), None)
            if correct_opt and user_ans.upper() == correct_opt.upper():
                is_correct = True
                correct_count += 1
            q_score = eq.score if is_correct else 0.0

        ans_record = SubmissionAnswer.query.filter_by(submission_id=sub.id, question_id=q.id).first()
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
    score = round((correct_count / total_questions) * exam.total_score, 2) if total_questions > 0 and not has_essay else None
    sub.score = score
    sub.submitted_at = datetime.utcnow()
    sub.status = 'graded' if not has_essay else 'submitted'

    db.session.commit()

    user = user_repo.get_by_id(user_id)
    review_data = None
    try:
        from app.services import assignment_service
        review_data = assignment_service.get_submission_detail(sub.id, user)
        # Nếu giáo viên cài đặt "never" (Không hiển thị đáp án), ẩn đáp án đúng và lời giải
        if exam.show_solution_mode == 'never' and review_data and 'questions' in review_data:
            for q_rev in review_data['questions']:
                q_rev['correct_answer'] = None
                q_rev['solution'] = None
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
