from datetime import datetime
from collections import defaultdict
from typing import Optional
from sqlalchemy import or_
from sqlalchemy.orm import joinedload, selectinload
from app.models.base_model import db
from app.models.assignment_model import Assignment, AssignmentTarget, Submission, SubmissionAnswer, Grade
from app.models.exam_model import Exam, ExamQuestion
from app.models.question_model import Question
from app.models.user_model import User, SchoolClass, class_students
from app.repositories import assignment_repo, user_repo
from app.services.question_answers import OBJECTIVE_TYPES, answer_key, display_answer, grade_answer, objective_exam_score
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def get_assignments(user_id: int) -> list:
    user = user_repo.get_by_id(user_id)
    if not user:
        raise AppException(ErrorCode.USER_NOT_FOUND)

    eager_opts = (
        joinedload(Assignment.creator),
        selectinload(Assignment.targets),
        selectinload(Assignment.submissions),
        joinedload(Assignment.exam)
        .selectinload(Exam.questions)
        .joinedload(ExamQuestion.question)
        .selectinload(Question.options),
    )

    if user.role == 'admin':
        assignments = Assignment.query.options(*eager_opts).order_by(Assignment.created_at.desc()).all()
    elif user.role == 'teacher':
        assignments = (
            Assignment.query.options(*eager_opts)
            .filter_by(created_by=user.id)
            .order_by(Assignment.created_at.desc())
            .all()
        )
    else:
        student_class_ids = [c.id for c in user.classes]
        assignments = (
            Assignment.query.options(*eager_opts)
            .join(AssignmentTarget, Assignment.id == AssignmentTarget.assignment_id)
            .filter(
                or_(
                    (AssignmentTarget.target_type == 'class') & (AssignmentTarget.target_id.in_(student_class_ids if student_class_ids else [-1])),
                    (AssignmentTarget.target_type == 'student') & (AssignmentTarget.target_id == user.id)
                )
            )
            .distinct()
            .order_by(Assignment.due_at.asc())
            .all()
        )

    if not assignments:
        return []

    assignment_ids = [a.id for a in assignments]

    # Batch load tất cả lớp học & học sinh liên quan thay vì N+1 queries trong vòng lặp
    referenced_class_ids = set()
    referenced_student_ids = set()
    for a in assignments:
        for t in a.targets:
            if t.target_type == 'class':
                referenced_class_ids.add(t.target_id)
            elif t.target_type == 'student':
                referenced_student_ids.add(t.target_id)

    class_map = {}
    class_students_map = defaultdict(list)
    if referenced_class_ids:
        for cls in SchoolClass.query.filter(SchoolClass.id.in_(referenced_class_ids)).all():
            class_map[cls.id] = cls
        sc_rows = (
            db.session.query(class_students.c.class_id, User)
            .join(User, User.id == class_students.c.student_id)
            .filter(class_students.c.class_id.in_(referenced_class_ids))
            .all()
        )
        for cid, st_user in sc_rows:
            class_students_map[cid].append(st_user)

    # Batch load toàn bộ Submissions kèm Grade & Answers trong 1 query
    all_subs = (
        Submission.query
        .options(
            joinedload(Submission.student),
            joinedload(Submission.grade_obj),
            selectinload(Submission.answers),
        )
        .filter(Submission.assignment_id.in_(assignment_ids))
        .all()
    )
    subs_by_assignment = defaultdict(dict)
    for sub in all_subs:
        subs_by_assignment[sub.assignment_id][sub.student_id] = sub
        referenced_student_ids.add(sub.student_id)

    student_user_map = {}
    if referenced_student_ids:
        for st in User.query.filter(User.id.in_(referenced_student_ids)).all():
            student_user_map[st.id] = st

    result = []
    for a in assignments:
        a_dict = a.to_dict()

        class_target = next((t for t in a.targets if t.target_type == 'class'), None)
        student_targets = [t for t in a.targets if t.target_type == 'student']

        is_class = class_target is not None
        target_students = []
        class_name = None
        class_id = class_target.target_id if class_target else None

        if is_class:
            cls = class_map.get(class_target.target_id)
            if cls:
                class_name = cls.name
                class_id = cls.id
                target_students = class_students_map.get(cls.id, [])
        elif student_targets:
            target_students = [
                student_user_map[t.target_id]
                for t in student_targets
                if t.target_id in student_user_map
            ]

        sub_map = subs_by_assignment.get(a.id, {})
        if not target_students and sub_map:
            target_students = [
                student_user_map[sid]
                for sid in sub_map.keys()
                if sid in student_user_map
            ]

        # Bảo mật: Học sinh không cần thấy danh sách và điểm bài nộp của toàn bộ bạn cùng lớp
        students_list = []
        for s in target_students:
            sub = sub_map.get(s.id)
            has_sub = sub is not None and sub.status in ['submitted', 'graded']
            if user.role in ('admin', 'teacher'):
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
            else:
                students_list.append({'id': s.id, 'has_submitted': has_sub})

        a_dict['is_class'] = is_class
        a_dict['class_id'] = class_id
        a_dict['class_name'] = class_name
        a_dict['target_students'] = students_list if user.role in ('admin', 'teacher') else []
        a_dict['submitted_count'] = sum(1 for s in students_list if s['has_submitted'])
        a_dict['total_assigned'] = len(students_list)

        if a.exam:
            can_see_correct = user.role in ['admin', 'teacher']
            a_dict['exam'] = a.exam.to_dict(
                include_questions=True,
                include_correct=can_see_correct,
                include_shares=(user.role == 'admin' or a.exam.created_by == user.id)
            )

        if user.role == 'student':
            my_sub = sub_map.get(user.id)
            if my_sub:
                sub_dict = my_sub.to_dict()
                if my_sub.grade_obj:
                    sub_dict['feedback'] = my_sub.grade_obj.feedback
                    sub_dict['graded_at'] = my_sub.grade_obj.graded_at.strftime('%Y-%m-%d %H:%M') if my_sub.grade_obj.graded_at else None
                sub_dict['answers'] = {sa.question_id: sa.answer for sa in my_sub.answers}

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
    pdf_url = data.get('pdf_url')
    if pdf_url and isinstance(pdf_url, str) and pdf_url.startswith('data:'):
        try:
            from app.services import cloudinary_service
            uploaded_url = cloudinary_service.upload_file(pdf_url, resource_type='raw', folder='studymath/assignments')
            if uploaded_url:
                pdf_url = uploaded_url
        except Exception:
            pass

    assignment = Assignment(
        title=title,
        description=data.get('description', ''),
        exam_id=int(exam_id) if exam_id else None,
        due_at=due_at,
        allow_late=data.get('allow_late', True),
        created_by=user_id,
        pdf_url=pdf_url
    )
    db.session.add(assignment)
    db.session.flush()

    creator_user = user_repo.get_by_id(user_id)
    targets = data.get('targets', [])
    if not targets:
        raw_cid = int(data.get('class_id', 1))
        if creator_user and creator_user.role != 'admin':
            cls_check = SchoolClass.query.get(raw_cid)
            if not cls_check or cls_check.teacher_id != creator_user.id:
                raise AppException("Bạn không có quyền giao bài tập vào lớp học này.", status_code=403)
        t = AssignmentTarget(
            assignment_id=assignment.id,
            target_type='class',
            target_id=raw_cid
        )
        db.session.add(t)
    else:
        for target in targets:
            t_type = target.get('target_type') or target.get('type') or 'class'
            t_id = int(target.get('target_id') or target.get('id') or 1)
            if t_type == 'class' and creator_user and creator_user.role != 'admin':
                cls_check = SchoolClass.query.get(t_id)
                if not cls_check or cls_check.teacher_id != creator_user.id:
                    raise AppException("Bạn không có quyền giao bài tập vào lớp học của giáo viên khác.", status_code=403)
            t = AssignmentTarget(
                assignment_id=assignment.id,
                target_type=t_type,
                target_id=t_id
            )
            db.session.add(t)

    db.session.commit()

    # Gửi thông báo WebSocket tới các học sinh được giao bài tập
    try:
        from app.utils.socket_manager import send_notification_to_users
        from app.models.user_model import User, SchoolClass

        target_student_ids = set()
        for t in assignment.targets:
            if t.target_type == 'class':
                school_class = SchoolClass.query.get(t.target_id)
                if school_class and school_class.students:
                    for st in school_class.students:
                        target_student_ids.add(st.id)
            elif t.target_type == 'student':
                target_student_ids.add(t.target_id)

        if target_student_ids:
            creator = User.query.get(user_id)
            teacher_name = creator.name if creator else "Thầy/Cô"
            due_str = assignment.due_at.strftime('%H:%M %d/%m/%Y') if assignment.due_at else 'Không giới hạn'
            title = f"Bài tập mới: {assignment.title}"
            msg = f"Thầy/Cô {teacher_name} vừa giao bài tập '{assignment.title}'. Hạn nộp: {due_str}"
            send_notification_to_users(
                list(target_student_ids),
                title=title,
                message=msg,
                notif_type='new_assignment',
                data={
                    'assignment_id': assignment.id,
                    'title': assignment.title,
                    'due_at': str(assignment.due_at) if assignment.due_at else None
                }
            )
    except Exception as e:
        print(f"[WebSocket] Lỗi khi gửi thông báo bài tập mới: {e}")

    return assignment.to_dict()


def _can_teacher_manage_submission(sub: Submission, teacher: User) -> bool:
    """Kiểm tra giáo viên có quyền xem/chấm bài nộp này không (tránh IDOR giữa các giáo viên)."""
    if teacher.role == 'admin':
        return True
    if sub.assignment and sub.assignment.created_by == teacher.id:
        return True
    if sub.exam and sub.exam.created_by == teacher.id:
        return True
    if sub.assignment:
        class_target_ids = [t.target_id for t in sub.assignment.targets if t.target_type == 'class']
        if class_target_ids:
            owns_class = SchoolClass.query.filter(
                SchoolClass.id.in_(class_target_ids),
                SchoolClass.teacher_id == teacher.id
            ).first()
            if owns_class:
                return True
    return False


def update_assignment(assignment_id: int, data: dict, user_id: int) -> dict:
    assignment = assignment_repo.get_by_id(assignment_id)
    if not assignment:
        raise AppException(ErrorCode.ASSIGNMENT_NOT_FOUND)

    current_user = user_repo.get_by_id(user_id)
    if current_user and current_user.role != 'admin' and assignment.created_by != current_user.id:
        raise AppException("Bạn không có quyền chỉnh sửa bài tập của giáo viên khác.", status_code=403)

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
            t_type = target.get('target_type') or target.get('type') or 'class'
            t_id = int(target.get('target_id') or target.get('id') or 1)
            if t_type == 'class' and current_user and current_user.role != 'admin':
                target_cls = SchoolClass.query.get(t_id)
                if not target_cls or target_cls.teacher_id != current_user.id:
                    raise AppException("Bạn không có quyền giao bài tập vào lớp học của giáo viên khác.", status_code=403)
            t = AssignmentTarget(
                assignment_id=assignment.id,
                target_type=t_type,
                target_id=t_id
            )
            db.session.add(t)

    db.session.commit()

    # Gửi thông báo WebSocket tới các học sinh được giao bài tập
    try:
        from app.utils.socket_manager import send_notification_to_users

        target_student_ids = set()
        for t in assignment.targets:
            if t.target_type == 'class':
                school_class = SchoolClass.query.get(t.target_id)
                if school_class and school_class.students:
                    for st in school_class.students:
                        target_student_ids.add(st.id)
            elif t.target_type == 'student':
                target_student_ids.add(t.target_id)

        if target_student_ids:
            teacher_name = current_user.name if current_user else "Thầy/Cô"
            due_str = assignment.due_at.strftime('%H:%M %d/%m/%Y') if assignment.due_at else 'Không giới hạn'
            title = f"Cập nhật bài tập: {assignment.title}"
            msg = f"Thầy/Cô {teacher_name} vừa cập nhật bài tập '{assignment.title}'. Hạn nộp: {due_str}"
            send_notification_to_users(
                list(target_student_ids),
                title=title,
                message=msg,
                notif_type='new_assignment',
                data={
                    'assignment_id': assignment.id,
                    'title': assignment.title,
                    'due_at': str(assignment.due_at) if assignment.due_at else None
                }
            )
    except Exception as e:
        print(f"[WebSocket] Lỗi khi gửi thông báo bài tập mới: {e}")

    return assignment.to_dict()


def delete_assignment(assignment_id: int, current_user: Optional[User] = None) -> bool:
    assignment = assignment_repo.get_by_id(assignment_id)
    if not assignment:
        raise AppException(ErrorCode.ASSIGNMENT_NOT_FOUND)

    if current_user and current_user.role != 'admin' and assignment.created_by != current_user.id:
        raise AppException("Bạn không có quyền xóa bài tập của giáo viên khác.", status_code=403)

    db.session.delete(assignment)
    db.session.commit()
    return True


def submit_assignment(assignment_id: int, user_id: int, data: dict) -> dict:
    assignment = assignment_repo.get_by_id(assignment_id)
    if not assignment:
        raise AppException(ErrorCode.ASSIGNMENT_NOT_FOUND)

    student = user_repo.get_by_id(user_id)
    if not student:
        raise AppException(ErrorCode.USER_NOT_FOUND)

    # Kiểm tra quyền nộp bài: học sinh phải thuộc lớp được giao hoặc được giao đích danh
    if student.role == 'student':
        student_class_ids = {c.id for c in student.classes}
        is_assigned = any(
            (t.target_type == 'class' and t.target_id in student_class_ids)
            or (t.target_type == 'student' and t.target_id == student.id)
            for t in assignment.targets
        )
        if not is_assigned:
            raise AppException("Bạn không nằm trong danh sách học sinh được giao bài tập này.", status_code=403)

    now = datetime.utcnow()
    is_overdue = bool(assignment.due_at and now > assignment.due_at)
    if is_overdue and not assignment.allow_late:
        raise AppException("Bài tập đã quá hạn nộp và giáo viên không cho phép nộp muộn.", status_code=400)

    sub = Submission.query.filter_by(assignment_id=assignment.id, student_id=user_id).first()

    # Nếu bài làm đã được giáo viên chấm điểm thì KHÔNG cho sửa
    if sub and sub.status == 'graded':
        raise AppException("Bài làm đã được giáo viên chấm điểm, bạn không thể chỉnh sửa bài nộp nữa.", status_code=400)

    if not sub:
        sub = Submission(
            assignment_id=assignment.id,
            student_id=user_id,
            started_at=now,
            status='submitted',
            submitted_at=now,
            file_url=data.get('file_url')
        )
        db.session.add(sub)
        db.session.flush()
    else:
        sub.submitted_at = now
        sub.status = 'submitted'
        if data.get('file_url') is not None:
            sub.file_url = data.get('file_url')

    sub.is_late = is_overdue

    # Nếu bài tập có đề thi trắc nghiệm và học sinh gửi câu trả lời
    answers_map = data.get('answers')
    if answers_map and assignment.exam and assignment.exam.questions:
        correct_count = 0
        earned_points = 0.0
        existing_ans_map = {
            sa.question_id: sa
            for sa in SubmissionAnswer.query.filter_by(submission_id=sub.id).all()
        }
        for eq in assignment.exam.questions:
            q = eq.question
            if not q:
                continue
            answer = answers_map.get(str(q.id), answers_map.get(q.id))
            user_ans, is_correct, fraction = grade_answer(q, answer)
            correct_count += int(is_correct)
            question_score = eq.score * fraction
            earned_points += question_score

            ans_record = existing_ans_map.get(q.id)
            if not ans_record:
                ans_record = SubmissionAnswer(
                    submission_id=sub.id,
                    question_id=q.id,
                    answer=user_ans,
                    is_correct=is_correct,
                    score=question_score
                )
                db.session.add(ans_record)
            else:
                ans_record.answer = user_ans
                ans_record.is_correct = is_correct
                ans_record.score = question_score

        sub.score = objective_exam_score(assignment.exam, correct_count, earned_points)
        sub.status = 'submitted'

    db.session.commit()

    try:
        from app.services import streak_service
        streak_service.record_study_activity(user_id, activity_type='assignment')
    except Exception:
        pass

    # Gửi thông báo WebSocket tới giáo viên khi học sinh nộp bài
    try:
        from app.utils.socket_manager import send_notification_to_user

        student_name = student.name if student else f"Học sinh #{user_id}"
        teacher_id = assignment.created_by

        if teacher_id:
            class_target = next((t for t in assignment.targets if t.target_type == 'class'), None)
            if class_target:
                school_class = SchoolClass.query.get(class_target.target_id)
                total_students = school_class.students.count() if (school_class and hasattr(school_class, 'students')) else 0
                class_name = school_class.name if school_class else f"Lớp #{class_target.target_id}"

                submitted_count = Submission.query.filter_by(assignment_id=assignment.id).filter(
                    Submission.status.in_(['submitted', 'graded'])
                ).count()

                notif_title = f"Học sinh đã nộp bài: {assignment.title}"
                notif_msg = f"Học sinh {student_name} vừa nộp bài tập '{assignment.title}' ({class_name}). Hiện đã có {submitted_count}/{total_students} học sinh hoàn thành."
                send_notification_to_user(
                    teacher_id,
                    title=notif_title,
                    message=notif_msg,
                    notif_type='assignment_submitted',
                    data={
                        'assignment_id': assignment.id,
                        'submission_id': sub.id,
                        'student_id': user_id,
                        'student_name': student_name,
                        'class_id': class_target.target_id,
                        'class_name': class_name,
                        'submitted_count': submitted_count,
                        'total_students': total_students
                    }
                )
            else:
                total_assigned = len(assignment.targets) if assignment.targets else 1
                submitted_count = Submission.query.filter_by(assignment_id=assignment.id).filter(
                    Submission.status.in_(['submitted', 'graded'])
                ).count()

                notif_title = f"Học sinh đã nộp bài: {assignment.title}"
                notif_msg = f"Học sinh {student_name} vừa nộp bài tập '{assignment.title}'. Hiện đã có {submitted_count}/{total_assigned} học sinh hoàn thành."
                send_notification_to_user(
                    teacher_id,
                    title=notif_title,
                    message=notif_msg,
                    notif_type='assignment_submitted',
                    data={
                        'assignment_id': assignment.id,
                        'submission_id': sub.id,
                        'student_id': user_id,
                        'student_name': student_name,
                        'submitted_count': submitted_count,
                        'total_students': total_assigned
                    }
                )
    except Exception as e:
        print(f"[WebSocket] Lỗi khi gửi thông báo nộp bài tới giáo viên: {e}")

    res_dict = sub.to_dict()
    if sub.status != 'graded':
        res_dict['score'] = None
    return res_dict


def grade_submission(data: dict, grader_id: int) -> dict:
    sub = Submission.query.get(data['submission_id'])
    if not sub:
        raise AppException(ErrorCode.SUBMISSION_NOT_FOUND)

    grader = user_repo.get_by_id(grader_id)
    if grader and not _can_teacher_manage_submission(sub, grader):
        raise AppException("Bạn không có quyền chấm điểm bài nộp thuộc lớp/đề thi của giáo viên khác.", status_code=403)

    raw_score = float(data['total_score'])
    max_allowed = float(sub.exam.total_score) if (sub.exam and sub.exam.total_score) else 100.0
    if raw_score < 0 or raw_score > max(max_allowed, 10.0):
        raise AppException(f"Điểm số không hợp lệ (phải nằm trong khoảng 0 đến {max(max_allowed, 10.0)}).", status_code=400)

    grade = Grade.query.filter_by(submission_id=sub.id).first()
    if not grade:
        grade = Grade(
            submission_id=sub.id,
            graded_by=grader_id,
            total_score=raw_score,
            feedback=data.get('feedback', ''),
            graded_at=datetime.utcnow()
        )
        db.session.add(grade)
    else:
        grade.graded_by = grader_id
        grade.total_score = raw_score
        grade.feedback = data.get('feedback', '')
        grade.graded_at = datetime.utcnow()

    sub.score = raw_score
    sub.status = 'graded'
    db.session.commit()

    # Gửi thông báo WebSocket tới học sinh khi giáo viên chấm bài
    try:
        from app.utils.socket_manager import send_notification_to_user
        student_id = sub.student_id
        assignment_obj = sub.assignment
        assign_title = assignment_obj.title if assignment_obj else (sub.exam.title if sub.exam else "Bài tập")
        notif_title = f"Bài tập đã được chấm điểm: {assign_title}"
        notif_msg = f"Bài làm '{assign_title}' của bạn đã được giáo viên chấm điểm: {sub.score}đ."
        send_notification_to_user(
            student_id,
            title=notif_title,
            message=notif_msg,
            notif_type='assignment_graded',
            data={
                'assignment_id': sub.assignment_id,
                'submission_id': sub.id,
                'score': sub.score
            }
        )
    except Exception as e:
        print(f"[WebSocket] Lỗi khi gửi thông báo chấm điểm tới học sinh: {e}")

    return grade.to_dict()


def get_submission_detail(submission_id: int, current_user: User) -> dict:
    sub = (
        Submission.query
        .options(
            joinedload(Submission.student),
            joinedload(Submission.grade_obj),
            joinedload(Submission.assignment).selectinload(Assignment.targets),
            joinedload(Submission.exam)
            .selectinload(Exam.questions)
            .joinedload(ExamQuestion.question)
            .selectinload(Question.options),
            selectinload(Submission.answers)
            .joinedload(SubmissionAnswer.question)
            .selectinload(Question.options),
        )
        .filter(Submission.id == submission_id)
        .first()
    )
    if not sub:
        raise AppException("Bài nộp không tồn tại.", status_code=404)

    if not current_user:
        raise AppException("Yêu cầu đăng nhập.", status_code=401)

    # Phân quyền xem chi tiết bài nộp:
    if current_user.role == 'student':
        if sub.student_id != current_user.id:
            raise AppException("Bạn không có quyền xem bài làm của học sinh khác.", status_code=403)
    elif current_user.role == 'teacher':
        if not _can_teacher_manage_submission(sub, current_user):
            raise AppException("Bạn không có quyền xem bài nộp thuộc lớp/đề thi của giáo viên khác.", status_code=403)

    exam = sub.exam or (sub.assignment.exam if sub.assignment else None)
    sub_answers = {sa.question_id: sa for sa in sub.answers}
    questions_review = []

    if exam and exam.questions:
        sorted_eqs = sorted(exam.questions, key=lambda x: x.order_index or 0)
        for idx, eq in enumerate(sorted_eqs, start=1):
            q = eq.question
            if not q:
                continue
            sa = sub_answers.get(q.id)

            student_answer = display_answer(q, sa.answer) if sa else None
            is_correct = sa.is_correct if sa else False
            score = sa.score if sa else 0.0

            options_data = []
            for opt in q.options if q.type != 'short_answer' else []:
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
                'correct_answer': answer_key(q),
                'student_answer': student_answer,
                'is_correct': is_correct,
                'score': score,
                'max_score': eq.score,
                'feedback': sa.feedback if sa else None
            })
    elif sub.answers:
        for idx, sa in enumerate(sub.answers, start=1):
            q = sa.question
            options_data = []
            if q and q.options and q.type != 'short_answer':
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
                'correct_answer': answer_key(q) if q else None,
                'student_answer': display_answer(q, sa.answer) if q else sa.answer,
                'is_correct': sa.is_correct,
                'score': sa.score,
                'max_score': sa.score or 1.0,
                'feedback': sa.feedback
            })

    is_student_ungraded = (current_user.role == 'student' and sub.status != 'graded')
    hide_solution_never = (current_user.role == 'student' and exam and exam.show_solution_mode == 'never')

    if is_student_ungraded:
        for qr in questions_review:
            qr['is_correct'] = None
            qr['correct_answer'] = None
            qr['solution'] = None
            qr['solution_image_url'] = None
            qr['score'] = None
            for opt in qr.get('options', []):
                if qr['type'] in OBJECTIVE_TYPES:
                    opt.pop('is_correct', None)
                else:
                    opt['is_correct'] = False
    elif hide_solution_never:
        # Chế độ "Không hiển thị đáp án" (never): chỉ cho biết điểm tổng, tuyệt đối ẩn đáp án đúng & lời giải
        for qr in questions_review:
            qr['correct_answer'] = None
            qr['solution'] = None
            qr['solution_image_url'] = None
            for opt in qr.get('options', []):
                if qr['type'] in OBJECTIVE_TYPES:
                    opt.pop('is_correct', None)
                else:
                    opt['is_correct'] = False

    total_mcq = len(questions_review)
    correct_mcq = sum(1 for q in questions_review if q.get('is_correct') is True)
    wrong_mcq = sum(1 for q in questions_review if q.get('is_correct') is False and q.get('student_answer'))
    unanswered_mcq = sum(1 for q in questions_review if not q.get('student_answer'))

    return {
        'id': sub.id,
        'student': sub.student.to_dict(include_sensitive=False) if sub.student else None,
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
            'total_score': exam.total_score,
            'show_solution_mode': exam.show_solution_mode or 'after_submit',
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
