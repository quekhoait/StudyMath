from datetime import datetime
from app.models.base_model import db
from app.models.assignment_model import Assignment, AssignmentTarget, Submission, SubmissionAnswer, Grade
from app.models.user_model import User
from app.repositories import assignment_repo, user_repo
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def get_assignments(user_id: int) -> list:
    user = user_repo.get_by_id(user_id)
    if not user:
        raise AppException(ErrorCode.USER_NOT_FOUND)

    from sqlalchemy import or_

    if user.role == 'admin':
        assignments = Assignment.query.order_by(Assignment.created_at.desc()).all()
    elif user.role == 'teacher':
        # Giáo viên quản lý các bài tập do chính mình tạo
        assignments = Assignment.query.filter_by(created_by=user.id).order_by(Assignment.created_at.desc()).all()
    else:
        # Học sinh: lấy các bài tập giao cho lớp của học sinh hoặc giao riêng cho học sinh
        student_class_ids = [c.id for c in user.classes]
        assigned_query = Assignment.query.join(AssignmentTarget, Assignment.id == AssignmentTarget.assignment_id).filter(
            or_(
                (AssignmentTarget.target_type == 'class') & (AssignmentTarget.target_id.in_(student_class_ids if student_class_ids else [-1])),
                (AssignmentTarget.target_type == 'student') & (AssignmentTarget.target_id == user.id)
            )
        ).distinct().order_by(Assignment.due_at.asc()).all()
        assignments = assigned_query

    from app.models.user_model import SchoolClass

    result = []
    for a in assignments:
        a_dict = a.to_dict()

        # Phân tích target: Cả lớp hay học sinh riêng
        class_target = next((t for t in a.targets if t.target_type == 'class'), None)
        student_targets = [t for t in a.targets if t.target_type == 'student']

        is_class = class_target is not None
        target_students = []
        class_name = None
        class_id = class_target.target_id if class_target else None

        if is_class:
            cls = SchoolClass.query.get(class_target.target_id)
            if cls:
                class_name = cls.name
                class_id = cls.id
                target_students = list(cls.students.all()) if hasattr(cls.students, 'all') else list(cls.students)
        elif student_targets:
            s_ids = [t.target_id for t in student_targets]
            target_students = User.query.filter(User.id.in_(s_ids)).all() if s_ids else []

        # Lấy bài nộp
        sub_records = Submission.query.filter_by(assignment_id=a.id).all()
        sub_map = {sub.student_id: sub for sub in sub_records}

        if not target_students and sub_records:
            sub_student_ids = [sub.student_id for sub in sub_records]
            target_students = User.query.filter(User.id.in_(sub_student_ids)).all()

        students_list = []
        for s in target_students:
            sub = sub_map.get(s.id)
            has_sub = sub is not None and sub.status in ['submitted', 'graded']
            students_list.append({
                'id': s.id,
                'name': s.name,
                'email': s.email,
                'avatar': s.avatar,
                'has_submitted': has_sub,
                'submission_id': sub.id if sub else None,
                'status': sub.status if sub else 'not_submitted',
                'score': sub.score if sub else None,
                'submitted_at': sub.submitted_at.strftime('%Y-%m-%d %H:%M') if (sub and sub.submitted_at) else None,
                'is_late': sub.is_late if sub else False,
                'file_url': sub.file_url if sub else None
            })

        a_dict['is_class'] = is_class
        a_dict['class_id'] = class_id
        a_dict['class_name'] = class_name
        a_dict['target_students'] = students_list
        a_dict['submitted_count'] = sum(1 for s in students_list if s['has_submitted'])
        a_dict['total_assigned'] = len(students_list)

        if a.exam:
            # Gửi kèm câu hỏi để học sinh làm trắc nghiệm trực tuyến (ẩn đáp án đúng)
            a_dict['exam'] = a.exam.to_dict(include_questions=True, include_correct=(user.role in ['admin', 'teacher']))

        if user.role == 'student':
            my_sub = sub_map.get(user.id)
            if my_sub:
                sub_dict = my_sub.to_dict()
                if my_sub.grade_obj:
                    sub_dict['feedback'] = my_sub.grade_obj.feedback
                    sub_dict['graded_at'] = my_sub.grade_obj.graded_at.strftime('%Y-%m-%d %H:%M') if my_sub.grade_obj.graded_at else None
                # Đính kèm danh sách câu trả lời đã lưu để học sinh xem lại và chỉnh sửa khi chưa chấm
                sub_dict['answers'] = {sa.question_id: sa.answer for sa in my_sub.answers}

                # NẾU BÀI CHƯA ĐƯỢC GIÁO VIÊN CHẤM: Học sinh không thấy điểm số liền
                if my_sub.status != 'graded':
                    sub_dict['score'] = None

                a_dict['my_submission'] = sub_dict
                a_dict['my_submission_status'] = my_sub.status
            else:
                a_dict['my_submission'] = None
                a_dict['my_submission_status'] = 'not_submitted'

        result.append(a_dict)

    return result


def create_assignment(data: dict, user_id: int) -> dict:
    title = data.get('title', '').strip()
    if not title:
        raise AppException("Tiêu đề bài tập không được để trống.", status_code=400)

    due_at_str = data.get('due_at')
    try:
        due_at = datetime.fromisoformat(due_at_str.replace('Z', ''))
    except Exception:
        due_at = datetime.utcnow()

    exam_id = data.get('exam_id')

    assignment = Assignment(
        title=title,
        description=data.get('description', ''),
        exam_id=int(exam_id) if exam_id else None,
        due_at=due_at,
        allow_late=data.get('allow_late', True),
        created_by=user_id,
        pdf_url=data.get('pdf_url')
    )
    db.session.add(assignment)
    db.session.flush()

    targets = data.get('targets', [])
    if not targets:
        # Mặc định giao cho lớp 1 hoặc tất cả
        t = AssignmentTarget(
            assignment_id=assignment.id,
            target_type='class',
            target_id=int(data.get('class_id', 1))
        )
        db.session.add(t)
    else:
        for target in targets:
            t = AssignmentTarget(
                assignment_id=assignment.id,
                target_type=target.get('target_type') or target.get('type') or 'class',
                target_id=int(target.get('target_id') or target.get('id') or 1)
            )
            db.session.add(t)

    db.session.commit()
    return assignment.to_dict()


def update_assignment(assignment_id: int, data: dict, user_id: int) -> dict:
    assignment = assignment_repo.get_by_id(assignment_id)
    if not assignment:
        raise AppException(ErrorCode.ASSIGNMENT_NOT_FOUND)

    title = data.get('title', '').strip()
    if not title:
        raise AppException("Tiêu đề bài tập không được để trống.", status_code=400)

    assignment.title = title
    if 'description' in data:
        assignment.description = data.get('description', '')

    if 'exam_id' in data:
        exam_id = data.get('exam_id')
        assignment.exam_id = int(exam_id) if exam_id else None

    if 'due_at' in data and data.get('due_at'):
        due_at_str = str(data.get('due_at'))
        try:
            assignment.due_at = datetime.fromisoformat(due_at_str.replace('Z', ''))
        except Exception:
            pass

    if 'allow_late' in data:
        assignment.allow_late = bool(data.get('allow_late'))

    if 'pdf_url' in data:
        assignment.pdf_url = data.get('pdf_url')

    # Cập nhật targets nếu có gửi lên
    if 'targets' in data:
        AssignmentTarget.query.filter_by(assignment_id=assignment.id).delete()
        targets = data.get('targets', [])
        for target in targets:
            t = AssignmentTarget(
                assignment_id=assignment.id,
                target_type=target.get('target_type') or target.get('type') or 'class',
                target_id=int(target.get('target_id') or target.get('id') or 1)
            )
            db.session.add(t)

    db.session.commit()
    return assignment.to_dict()


def delete_assignment(assignment_id: int) -> bool:
    assignment = assignment_repo.get_by_id(assignment_id)
    if not assignment:
        raise AppException(ErrorCode.ASSIGNMENT_NOT_FOUND)

    db.session.delete(assignment)
    db.session.commit()
    return True


def submit_assignment(assignment_id: int, user_id: int, data: dict) -> dict:
    assignment = assignment_repo.get_by_id(assignment_id)
    if not assignment:
        raise AppException(ErrorCode.ASSIGNMENT_NOT_FOUND)

    sub = Submission.query.filter_by(assignment_id=assignment.id, student_id=user_id).first()
    
    # Nếu bài làm đã được giáo viên chấm điểm thì KHÔNG cho sửa
    if sub and sub.status == 'graded':
        raise AppException("Bài làm đã được giáo viên chấm điểm, bạn không thể chỉnh sửa bài nộp nữa.", status_code=400)

    if not sub:
        sub = Submission(
            assignment_id=assignment.id,
            student_id=user_id,
            started_at=datetime.utcnow(),
            status='submitted',
            submitted_at=datetime.utcnow(),
            file_url=data.get('file_url')
        )
        db.session.add(sub)
        db.session.flush()
    else:
        sub.submitted_at = datetime.utcnow()
        sub.status = 'submitted'
        if data.get('file_url') is not None:
            sub.file_url = data.get('file_url')

    if datetime.utcnow() > assignment.due_at:
        sub.is_late = True

    # Nếu bài tập có đề thi trắc nghiệm và học sinh gửi câu trả lời
    answers_map = data.get('answers')
    if answers_map and assignment.exam and assignment.exam.questions:
        total_questions = len(assignment.exam.questions)
        correct_count = 0
        for eq in assignment.exam.questions:
            q = eq.question
            user_ans = str(answers_map.get(str(q.id)) or answers_map.get(q.id) or '').strip()

            is_correct = False
            correct_opt = next((opt.label for opt in q.options if opt.is_correct), None)

            if correct_opt and user_ans.upper() == correct_opt.upper():
                is_correct = True
                correct_count += 1

            ans_record = SubmissionAnswer.query.filter_by(submission_id=sub.id, question_id=q.id).first()
            if not ans_record:
                ans_record = SubmissionAnswer(
                    submission_id=sub.id,
                    question_id=q.id,
                    answer=user_ans,
                    is_correct=is_correct,
                    score=eq.score if is_correct else 0.0
                )
                db.session.add(ans_record)
            else:
                ans_record.answer = user_ans
                ans_record.is_correct = is_correct
                ans_record.score = eq.score if is_correct else 0.0

        # Lưu điểm trắc nghiệm nhưng để trạng thái là 'submitted' (Chờ giáo viên chấm / duyệt)
        score = round((correct_count / total_questions) * assignment.exam.total_score, 2) if total_questions > 0 else 0.0
        sub.score = score
        sub.status = 'submitted'

    db.session.commit()
    res_dict = sub.to_dict()
    # Nếu chưa chấm chính thức thì không trả điểm về cho học sinh ngay
    if sub.status != 'graded':
        res_dict['score'] = None
    return res_dict


def grade_submission(data: dict, grader_id: int) -> dict:
    sub = Submission.query.get(data['submission_id'])
    if not sub:
        raise AppException(ErrorCode.SUBMISSION_NOT_FOUND)

    grade = Grade.query.filter_by(submission_id=sub.id).first()
    if not grade:
        grade = Grade(
            submission_id=sub.id,
            graded_by=grader_id,
            total_score=float(data['total_score']),
            feedback=data.get('feedback', ''),
            graded_at=datetime.utcnow()
        )
        db.session.add(grade)
    else:
        grade.total_score = float(data['total_score'])
        grade.feedback = data.get('feedback', '')
        grade.graded_at = datetime.utcnow()

    sub.score = float(data['total_score'])
    sub.status = 'graded'
    db.session.commit()

    return grade.to_dict()


def get_submission_detail(submission_id: int, current_user: User) -> dict:
    sub = Submission.query.get(submission_id)
    if not sub:
        raise AppException("Bài nộp không tồn tại.", status_code=404)

    # Nếu là student, chỉ được xem bài của chính mình
    if current_user.role == 'student' and sub.student_id != current_user.id:
        raise AppException("Bạn không có quyền xem bài làm này.", status_code=403)

    exam = sub.exam or (sub.assignment.exam if sub.assignment else None)

    sub_answers = {sa.question_id: sa for sa in sub.answers}
    questions_review = []

    if exam and exam.questions:
        sorted_eqs = sorted(exam.questions, key=lambda x: x.order_index or 0)
        for idx, eq in enumerate(sorted_eqs, start=1):
            q = eq.question
            sa = sub_answers.get(q.id)

            correct_opt = next((opt for opt in q.options if opt.is_correct), None)
            student_answer = sa.answer if sa else None
            is_correct = sa.is_correct if sa else False
            score = sa.score if sa else 0.0

            options_data = []
            for opt in q.options:
                options_data.append({
                    'id': opt.id,
                    'label': opt.label,
                    'content': opt.content,
                    'is_correct': opt.is_correct
                })

            questions_review.append({
                'order_index': idx,
                'question_id': q.id,
                'content': q.content,
                'type': q.type,
                'difficulty': q.difficulty,
                'image_url': q.image_url,
                'solution': q.solution,
                'solution_image_url': getattr(q, 'solution_image_url', None),
                'options': options_data,
                'correct_answer': correct_opt.label if correct_opt else None,
                'student_answer': student_answer,
                'is_correct': is_correct,
                'score': score,
                'max_score': eq.score,
                'feedback': sa.feedback if sa else None
            })
    elif sub.answers:
        for idx, sa in enumerate(sub.answers, start=1):
            q = sa.question
            correct_opt = next((opt for opt in q.options if opt.is_correct), None) if q and q.options else None
            options_data = []
            if q and q.options:
                for opt in q.options:
                    options_data.append({
                        'id': opt.id,
                        'label': opt.label,
                        'content': opt.content,
                        'is_correct': opt.is_correct
                    })

            questions_review.append({
                'order_index': idx,
                'question_id': q.id if q else sa.question_id,
                'content': q.content if q else 'Câu hỏi',
                'type': q.type if q else 'essay',
                'difficulty': q.difficulty if q else 'medium',
                'image_url': q.image_url if q else None,
                'solution': q.solution if q else None,
                'solution_image_url': getattr(q, 'solution_image_url', None) if q else None,
                'options': options_data,
                'correct_answer': correct_opt.label if correct_opt else None,
                'student_answer': sa.answer,
                'is_correct': sa.is_correct,
                'score': sa.score,
                'max_score': sa.score or 1.0,
                'feedback': sa.feedback
            })

    is_student_ungraded = (current_user.role == 'student' and sub.status != 'graded')

    if is_student_ungraded:
        for qr in questions_review:
            qr['is_correct'] = None
            qr['correct_answer'] = None
            qr['solution'] = None
            qr['solution_image_url'] = None
            qr['score'] = None
            for opt in qr.get('options', []):
                opt['is_correct'] = False

    total_mcq = len(questions_review)
    correct_mcq = sum(1 for q in questions_review if q.get('is_correct') is True)
    wrong_mcq = sum(1 for q in questions_review if q.get('is_correct') is False and q.get('student_answer'))
    unanswered_mcq = sum(1 for q in questions_review if not q.get('student_answer'))

    return {
        'id': sub.id,
        'student': sub.student.to_dict() if sub.student else None,
        'assignment': {
            'id': sub.assignment.id,
            'title': sub.assignment.title,
            'description': sub.assignment.description,
            'due_at': sub.assignment.due_at.strftime('%Y-%m-%d %H:%M') if sub.assignment.due_at else None
        } if sub.assignment else None,
        'exam': {
            'id': exam.id,
            'title': exam.title,
            'grade': exam.grade,
            'duration_minutes': exam.duration_minutes,
            'total_score': exam.total_score
        } if exam else None,
        'status': sub.status,
        'score': None if is_student_ungraded else sub.score,
        'file_url': sub.file_url,
        'started_at': sub.started_at.strftime('%Y-%m-%d %H:%M') if sub.started_at else None,
        'submitted_at': sub.submitted_at.strftime('%Y-%m-%d %H:%M') if sub.submitted_at else None,
        'is_late': sub.is_late,
        'feedback': None if is_student_ungraded else (sub.grade_obj.feedback if sub.grade_obj else None),
        'grade': None if is_student_ungraded else (sub.grade_obj.to_dict() if sub.grade_obj else None),
        'stats': None if is_student_ungraded else {
            'total_questions': total_mcq,
            'correct_count': correct_mcq,
            'wrong_count': wrong_mcq,
            'unanswered_count': unanswered_mcq
        },
        'questions': questions_review,
        'questions_review': questions_review
    }
