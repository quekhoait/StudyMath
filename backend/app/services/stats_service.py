from datetime import datetime
from collections import defaultdict
from typing import Optional
from sqlalchemy import case, func, select
from sqlalchemy.orm import load_only
from app.models.base_model import db
from app.models.user_model import User, SchoolClass, class_students
from app.models.exam_model import Exam, ExamQuestion
from app.models.question_model import Question
from app.models.assignment_model import Assignment, AssignmentTarget, Submission, SubmissionAnswer


def get_student_stats(user_id: int, *, summary_only: bool = False) -> dict:
    # Một dòng cho mỗi lần luyện đề, kể cả lần không có câu trả lời.
    practice = (
        db.session.query(Submission)
        .join(Exam, Submission.exam_id == Exam.id)
        .outerjoin(SubmissionAnswer, SubmissionAnswer.submission_id == Submission.id)
        .filter(
            Submission.student_id == user_id,
            Submission.status == 'graded',
            Submission.assignment_id.is_(None),
            Exam.is_public.is_(True),
            Exam.show_solution_mode.is_distinct_from('never'),
            Exam.deleted_at.is_(None),
        )
    )
    correct = func.count(case((SubmissionAnswer.is_correct.is_(True), 1)))
    columns = [
        Submission.score,
        func.count(SubmissionAnswer.is_correct).label('marked'),
        correct.label('correct'),
    ]
    if not summary_only:
        exam_size = (
            select(func.count()).select_from(ExamQuestion)
            .where(ExamQuestion.exam_id == Exam.id).scalar_subquery()
        )
        columns.extend([
            Submission.id, Submission.exam_id, Submission.submitted_at, Submission.created_at,
            Exam.title, Exam.grade, Exam.difficulty, Exam.duration_minutes, Exam.total_score,
            func.count(SubmissionAnswer.id).label('answered'),
            case((func.count(SubmissionAnswer.id) == 0, exam_size)).label('exam_size'),
        ])
    query = practice.with_entities(*columns).group_by(Submission.id, Exam.id)
    if summary_only:
        attempts = query.subquery()
        score = func.coalesce(attempts.c.score, 0.0)
        total_exams, total_questions, correct_questions, average, highest = db.session.query(
            func.count(), func.coalesce(func.sum(attempts.c.marked), 0),
            func.coalesce(func.sum(attempts.c.correct), 0), func.avg(score), func.max(score),
        ).one()
        # PostgreSQL trả về NUMERIC khi cộng các giá trị COUNT.
        total_questions = int(total_questions)
        correct_questions = int(correct_questions)
        average_score = round(float(average or 0), 2)
        highest_score = round(float(highest or 0), 2)
    else:
        subs = query.order_by(Submission.submitted_at.desc(), Submission.id.desc()).all()
        total_exams = len(subs)
        total_questions = sum(s.marked for s in subs)
        correct_questions = sum(s.correct for s in subs)
        average_score = round(sum(s.score or 0.0 for s in subs) / total_exams, 2) if total_exams else 0.0
        highest_score = round(max((s.score or 0.0 for s in subs), default=0.0), 2)
    accuracy_rate = round(correct_questions / total_questions * 100, 1) if total_questions else 0.0

    # Lời khuyên động từ kết quả thực tế
    if total_exams == 0:
        ai_advice = "Bạn chưa hoàn thành bài luyện đề nào trong Ngân hàng đề thi. Hãy chọn một đề thi và bắt đầu làm bài để AI phân tích năng lực toán học của bạn!"
    elif average_score >= 8.5:
        ai_advice = f"Phong độ học tập rất xuất sắc! Điểm trung bình của bạn đạt {average_score}/10đ với tỷ lệ làm đúng {accuracy_rate}%. Hãy tiếp tục thử sức với các đề thi nâng cao để duy trì phong độ!"
    elif average_score >= 6.5:
        ai_advice = f"Kết quả khá tốt! Điểm trung bình hiện tại là {average_score}/10đ ({accuracy_rate}% chính xác). Bạn nên tập trung ôn thêm các dạng câu hỏi vận dụng để bứt phá lên mức 9+!"
    else:
        ai_advice = f"Điểm trung bình hiện tại là {average_score}/10đ ({accuracy_rate}% chính xác). Hãy xem lại các câu làm sai trong lịch sử làm bài và nhờ trợ lý AI MathBot hướng dẫn phương pháp giải từng bước."

    from app.services import streak_service
    streak_info = streak_service.get_streak_status(user_id)

    result = {
        'summary': {
            'total_exams_done': total_exams,
            'total_questions': total_questions,
            'correct_questions': correct_questions,
            'average_score': average_score,
            'highest_score': highest_score,
            'accuracy_rate': accuracy_rate,
        },
        'ai_advice': ai_advice,
        'streak': streak_info,
    }
    if summary_only:
        return result

    history = []
    for s in subs:
        total_q = s.answered or s.exam_size
        submitted_at = s.submitted_at or s.created_at
        history.append({
            'submission_id': s.id,
            'exam_id': s.exam_id,
            'exam_title': s.title,
            'grade': s.grade,
            'difficulty': s.difficulty,
            'duration_minutes': s.duration_minutes,
            'score': s.score if s.score is not None else 0.0,
            'total_score': s.total_score,
            'submitted_at': submitted_at.strftime('%Y-%m-%d %H:%M') if submitted_at else None,
            'total_questions': total_q,
            'correct_count': s.correct,
            'incorrect_count': s.marked - s.correct,
            'status': 'graded',
        })

    diff_stats = {level: {'correct': 0, 'total': 0} for level in ('easy', 'medium', 'hard')}
    if total_questions:
        difficulty = func.coalesce(func.nullif(Question.difficulty, ''), Exam.difficulty)
        counts = (
            practice.outerjoin(Question, Question.id == SubmissionAnswer.question_id)
            .filter(SubmissionAnswer.is_correct.is_not(None))
            .with_entities(difficulty, func.count(SubmissionAnswer.id), correct)
            .group_by(difficulty)
        )
        for level, total, passed in counts:
            if level == 'very_hard':
                level = 'hard'
            if level not in diff_stats:
                level = 'medium'
            diff_stats[level]['total'] += total
            diff_stats[level]['correct'] += passed

    def evaluate_diff_performance(name: str, stat: dict) -> dict:
        tot = stat['total']
        cor = stat['correct']
        if tot == 0:
            return {
                'name': name,
                'mastery': 0,
                'status': 'Chưa làm bài',
                'answered': '0/0'
            }
        pct = round((cor / tot) * 100)
        if pct >= 85:
            status_text = 'Xuất sắc'
        elif pct >= 70:
            status_text = 'Tốt'
        elif pct >= 50:
            status_text = 'Khá'
        elif pct >= 35:
            status_text = 'Trung bình'
        else:
            status_text = 'Cần cố gắng'

        return {
            'name': name,
            'mastery': pct,
            'status': status_text,
            'answered': f"{cor}/{tot}"
        }

    topic_performance = [
        evaluate_diff_performance('Câu hỏi mức độ Nhận biết (Dễ)', diff_stats['easy']),
        evaluate_diff_performance('Câu hỏi mức độ Thông hiểu (Trung bình)', diff_stats['medium']),
        evaluate_diff_performance('Câu hỏi mức độ Vận dụng & Nâng cao (Khó)', diff_stats['hard']),
    ]

    # Điểm các lần làm bài gần nhất (tối đa 7 bài)
    recent_subs = subs[:7]
    weekly_scores = []
    for s in reversed(recent_subs):
        date_label = s.submitted_at.strftime('%d/%m') if s.submitted_at else (s.created_at.strftime('%d/%m') if s.created_at else '')
        weekly_scores.append({
            'date': date_label,
            'score': round(s.score or 0.0, 1),
            'title': s.title
        })

    result.update(history=history, topic_performance=topic_performance, weekly_scores=weekly_scores)
    return result


def get_overview_stats(current_user: Optional[User] = None) -> dict:
    """
    Thống kê tổng quan dành cho Giáo viên / Quản trị viên:
    - Tổng số đề giáo viên tạo
    - Tổng số đề đã giao cho học sinh
    - Số lượng học sinh
    - Số lượng lớp học
    - Số bài cần chấm
    - Đánh giá tình trạng của từng học sinh trong lớp học dựa trên kết quả bài tập đã giao
    - Dữ liệu trực quan hóa vẽ biểu đồ thống kê
    """
    is_admin = current_user and current_user.role == 'admin'
    user_id = current_user.id if current_user else None

    exams = Exam.query.filter(Exam.deleted_at.is_(None), Exam.type != 'assignment')
    if is_admin:
        own_count, all_count = exams.with_entities(
            func.count(case((Exam.created_by == user_id, 1))), func.count(Exam.id)
        ).one()
        total_exams_created = own_count or all_count
    else:
        total_exams_created = exams.filter(Exam.created_by == user_id).count() if user_id else 0

    # - Lớp học quản lý
    if is_admin:
        managed_classes = SchoolClass.query.order_by(SchoolClass.grade.asc(), SchoolClass.name.asc()).all()
    else:
        managed_classes = SchoolClass.query.filter_by(teacher_id=user_id).order_by(SchoolClass.grade.asc(), SchoolClass.name.asc()).all() if user_id else []

    total_classes = len(managed_classes)
    class_ids = [c.id for c in managed_classes]

    assignments_query = db.session.query(Assignment.id, Assignment.title)
    submissions = db.session.query(Submission.status, func.count(Submission.id))
    if not is_admin:
        owned = Assignment.created_by == user_id if user_id else False
        assignments_query = assignments_query.filter(owned)
        submissions = submissions.join(Assignment, Submission.assignment_id == Assignment.id).filter(owned)
    total_count = assignments_query.with_entities(func.count(Assignment.id)).correlate(None).scalar_subquery()
    recent_assignments = (
        assignments_query.add_columns(total_count.label('total'))
        .order_by(Assignment.created_at.desc(), Assignment.id.desc()).limit(6).all()
    )
    total_assignments_assigned = recent_assignments[0].total if recent_assignments else 0
    status_counts = dict(
        submissions.filter(Submission.status.in_(('submitted', 'graded'))).group_by(Submission.status).all()
    )
    pending_grading = status_counts.get('submitted', 0)
    graded_count = status_counts.get('graded', 0)

    # 2. Đánh giá tình trạng từng học sinh trong lớp học thông qua bài tập (Batch-loaded tối ưu hiệu năng)
    student_evaluations = []
    seen_student_ids = set()
    classes_list = []

    # Batch load toàn bộ AssignmentTarget của các lớp được quản lý trong 1 query
    class_assignment_map = defaultdict(list)
    all_class_assignment_ids = set()
    if class_ids:
        ct_rows = AssignmentTarget.query.filter(
            AssignmentTarget.target_type == 'class',
            AssignmentTarget.target_id.in_(class_ids)
        ).all()
        for ct in ct_rows:
            class_assignment_map[ct.target_id].append(ct.assignment_id)
            all_class_assignment_ids.add(ct.assignment_id)

    # Batch load danh sách học sinh thuộc tất cả các lớp quản lý trong 1 query
    students_by_class = defaultdict(list)
    all_managed_student_ids = set()
    if class_ids:
        sc_rows = (
            db.session.query(class_students.c.class_id, User)
            .options(load_only(User.id, User.name, User.email, User.avatar))
            .join(User, User.id == class_students.c.student_id)
            .filter(class_students.c.class_id.in_(class_ids))
            .all()
        )
        for cid, st_user in sc_rows:
            students_by_class[cid].append(st_user)
            all_managed_student_ids.add(st_user.id)

    # Batch load toàn bộ bài nộp (Submission) liên quan trong 1 query thay vì M*N queries
    subs_by_student_and_assign = defaultdict(list)
    if all_managed_student_ids and all_class_assignment_ids:
        bulk_subs = db.session.query(
            Submission.student_id, Submission.assignment_id, Submission.status,
            Submission.score, Submission.created_at,
        ).filter(
            Submission.student_id.in_(all_managed_student_ids),
            Submission.assignment_id.in_(all_class_assignment_ids)
        ).all()
        for sub in bulk_subs:
            subs_by_student_and_assign[(sub.student_id, sub.assignment_id)].append(sub)

    for c in managed_classes:
        classes_list.append({
            'id': c.id,
            'name': c.name,
            'grade': c.grade
        })

        class_assignment_ids = class_assignment_map.get(c.id, [])
        total_assigned_to_class = len(class_assignment_ids)
        students_in_class = students_by_class.get(c.id, [])

        for s in students_in_class:
            seen_student_ids.add(s.id)

            subs = []
            for aid in class_assignment_ids:
                subs.extend(subs_by_student_and_assign.get((s.id, aid), []))

            submitted_count = len(subs)
            graded_subs = [sub for sub in subs if sub.status == 'graded' and sub.score is not None]
            scores = [sub.score for sub in graded_subs]
            avg_score = round(sum(scores) / len(scores), 1) if scores else 0.0

            latest_sub = max(subs, key=lambda x: x.created_at or datetime.min, default=None)
            latest_score = latest_sub.score if latest_sub and latest_sub.score is not None else None

            completion_rate = round((submitted_count / total_assigned_to_class) * 100) if total_assigned_to_class > 0 else 0

            # Phân loại tình trạng học sinh
            if total_assigned_to_class == 0:
                status = 'no_assignment'
                status_label = 'Chưa giao bài'
                ai_evaluation = f'Lớp {c.name} hiện chưa được giao bài tập nào.'
            elif submitted_count == 0:
                status = 'no_submission'
                status_label = 'Chưa nộp bài'
                ai_evaluation = f'Chưa hoàn thành bài nào trong {total_assigned_to_class} bài tập được giao. Cần nhắc nhở nộp bài.'
            elif avg_score < 5.0 or (completion_rate < 50 and total_assigned_to_class >= 2):
                status = 'warning'
                status_label = 'Cần chú ý'
                ai_evaluation = f'Điểm trung bình {avg_score}đ (tỷ lệ nộp {completion_rate}%). Học sinh có nguy cơ hổng kiến thức, cần kèm cặp thêm.'
            elif avg_score >= 8.5 and completion_rate >= 80:
                status = 'excellent'
                status_label = 'Xuất sắc'
                ai_evaluation = f'Nắm vững kiến thức, hoàn thành {submitted_count}/{total_assigned_to_class} bài với điểm TB {avg_score}đ.'
            elif avg_score >= 6.5:
                status = 'good'
                status_label = 'Khá - Tốt'
                ai_evaluation = f'Tiếp thu bài tốt, điểm TB {avg_score}đ. Tiếp tục duy trì phong độ.'
            else:
                status = 'average'
                status_label = 'Trung bình'
                ai_evaluation = f'Điểm trung bình {avg_score}đ. Cần rèn luyện thêm các dạng bài chưa vững.'

            student_evaluations.append({
                'student_id': s.id,
                'name': s.name,
                'email': s.email,
                'avatar': s.avatar,
                'class_id': c.id,
                'class_name': c.name,
                'grade': c.grade,
                'total_assigned': total_assigned_to_class,
                'submitted_count': submitted_count,
                'completion_rate': completion_rate,
                'avg_score': avg_score,
                'latest_score': latest_score,
                'status': status,
                'status_label': status_label,
                'ai_evaluation': ai_evaluation
            })

    # Nếu admin và trong lớp chưa có học sinh, nhưng hệ thống có học sinh đăng ký
    if is_admin and not student_evaluations:
        all_students = User.query.filter_by(role='student').all()
        for s in all_students:
            seen_student_ids.add(s.id)
            student_evaluations.append({
                'student_id': s.id,
                'name': s.name,
                'email': s.email,
                'avatar': s.avatar,
                'class_id': None,
                'class_name': 'Chưa xếp lớp',
                'grade': None,
                'total_assigned': 0,
                'submitted_count': 0,
                'completion_rate': 0,
                'avg_score': 0.0,
                'latest_score': None,
                'status': 'no_assignment',
                'status_label': 'Chưa xếp lớp',
                'ai_evaluation': 'Học sinh đã đăng ký tài khoản nhưng chưa được xếp vào lớp học.'
            })

    total_students = len(seen_student_ids) if seen_student_ids else (User.query.filter_by(role='student').count() if is_admin else 0)

    # 3. Dữ liệu vẽ biểu đồ thống kê
    # Biểu đồ 1: Phân bố xếp loại học sinh theo kết quả bài tập
    perf_counts = {
        'excellent': 0,
        'good': 0,
        'average': 0,
        'warning': 0,
        'no_submission': 0,
    }
    for ev in student_evaluations:
        st = ev['status']
        if st in perf_counts:
            perf_counts[st] += 1

    chart_performance = [
        {'name': 'Xuất sắc (8.5 - 10đ)', 'count': perf_counts['excellent'], 'color': '#10B981'},
        {'name': 'Khá - Tốt (6.5 - 8.4đ)', 'count': perf_counts['good'], 'color': '#3B82F6'},
        {'name': 'Trung bình (5.0 - 6.4đ)', 'count': perf_counts['average'], 'color': '#F59E0B'},
        {'name': 'Cần chú ý (< 5.0đ)', 'count': perf_counts['warning'], 'color': '#EF4444'},
        {'name': 'Chưa nộp bài', 'count': perf_counts['no_submission'], 'color': '#8B5CF6'},
    ]

    # Biểu đồ 2: Tỷ lệ hoàn thành và nộp bài tập
    chart_submissions = [
        {'name': 'Đã chấm điểm', 'value': graded_count, 'color': '#10B981'},
        {'name': 'Đang chờ chấm', 'value': pending_grading, 'color': '#F59E0B'},
    ]

    # Biểu đồ 3: So sánh điểm trung bình giữa các lớp
    chart_classes = []
    evaluations_by_class = defaultdict(list)
    for evaluation in student_evaluations:
        evaluations_by_class[evaluation['class_id']].append(evaluation)
    for c in managed_classes:
        c_students = evaluations_by_class[c.id]
        scores = [ev['avg_score'] for ev in c_students if ev['avg_score'] > 0]
        c_avg = round(sum(scores) / len(scores), 1) if scores else 0.0
        c_completion = round(sum(ev['completion_rate'] for ev in c_students) / len(c_students)) if c_students else 0
        chart_classes.append({
            'className': c.name,
            'avgScore': c_avg,
            'studentsCount': len(c_students),
            'completionRate': c_completion
        })

    # Biểu đồ 4: Điểm trung bình các bài tập đã giao gần nhất (Batch query 1 lần)
    chart_assignments = []
    recent_ids = [a.id for a in recent_assignments]
    recent_subs_map = defaultdict(list)
    if recent_ids:
        for r_sub in db.session.query(Submission.assignment_id, Submission.status, Submission.score).filter(
            Submission.assignment_id.in_(recent_ids)
        ):
            recent_subs_map[r_sub.assignment_id].append(r_sub)

    for a in reversed(recent_assignments):
        a_subs = recent_subs_map.get(a.id, [])
        a_scores = [s.score for s in a_subs if s.score is not None and s.status == 'graded']
        a_avg = round(sum(a_scores) / len(a_scores), 1) if a_scores else 0.0
        chart_assignments.append({
            'title': a.title[:18] + ('...' if len(a.title) > 18 else ''),
            'fullTitle': a.title,
            'submissions': len(a_subs),
            'avgScore': a_avg
        })

    return {
        'stats': {
            'total_exams_created': total_exams_created,
            'total_assignments_assigned': total_assignments_assigned,
            'total_students': total_students,
            'total_classes': total_classes,
            'pending_grading': pending_grading,
        },
        'classes': classes_list,
        'student_evaluations': student_evaluations,
        'charts': {
            'performance': chart_performance,
            'submissions': chart_submissions,
            'classes': chart_classes,
            'assignments': chart_assignments,
        }
    }
