from datetime import datetime, date, timedelta
from collections import defaultdict
from typing import Optional
from sqlalchemy import func
from sqlalchemy.orm import joinedload, selectinload
from app.models.base_model import db
from app.models.user_model import User, SchoolClass, class_students
from app.models.exam_model import Exam
from app.models.question_model import Question
from app.models.assignment_model import Assignment, AssignmentTarget, Submission, SubmissionAnswer


def get_student_stats(user_id: int) -> dict:
    """
    Thống kê kết quả học tập của học sinh:
    CHỈ thống kê các đề thi mà học sinh đã luyện trong ngân hàng đề thi
    (assignment_id is None và exam.is_public == True).
    Sử dụng eager loading (joinedload / selectinload) loại bỏ hoàn toàn N+1 queries.
    """
    subs = (
        Submission.query
        .join(Exam, Submission.exam_id == Exam.id)
        .options(
            joinedload(Submission.exam).selectinload(Exam.questions),
            selectinload(Submission.answers).joinedload(SubmissionAnswer.question),
        )
        .filter(
            Submission.student_id == user_id,
            Submission.status == 'graded',
            Submission.assignment_id.is_(None),
            Exam.is_public == True,
            Exam.deleted_at.is_(None),
        )
        .order_by(Submission.submitted_at.desc(), Submission.id.desc())
        .all()
    )

    total_exams = len(subs)
    total_questions = sum(len(s.answers) for s in subs)
    correct_questions = sum(sum(1 for a in s.answers if a.is_correct) for s in subs)
    average_score = round(sum(s.score or 0.0 for s in subs) / total_exams, 2) if total_exams > 0 else 0.0
    highest_score = round(max((s.score or 0.0 for s in subs), default=0.0), 2)
    accuracy_rate = round((correct_questions / total_questions) * 100, 1) if total_questions > 0 else 0.0

    history = []
    for s in subs:
        exam = s.exam
        total_q = len(s.answers) if s.answers else (len(exam.questions) if exam and exam.questions else 0)
        correct_q = sum(1 for a in s.answers if a.is_correct)
        incorrect_q = total_q - correct_q

        history.append({
            'submission_id': s.id,
            'exam_id': exam.id if exam else None,
            'exam_title': exam.title if exam else 'Đề luyện thi',
            'grade': exam.grade if exam else 9,
            'difficulty': exam.difficulty if exam else 'medium',
            'duration_minutes': exam.duration_minutes if exam else 45,
            'score': s.score if s.score is not None else 0.0,
            'total_score': exam.total_score if exam else 10.0,
            'submitted_at': s.submitted_at.strftime('%Y-%m-%d %H:%M') if s.submitted_at else (s.created_at.strftime('%Y-%m-%d %H:%M') if s.created_at else None),
            'total_questions': total_q,
            'correct_count': correct_q,
            'incorrect_count': incorrect_q,
            'status': s.status
        })

    # Đánh giá theo mức độ khó (Dễ, Trung bình, Khó) dựa trên câu hỏi thực tế đã làm
    diff_stats = {
        'easy': {'correct': 0, 'total': 0},
        'medium': {'correct': 0, 'total': 0},
        'hard': {'correct': 0, 'total': 0}
    }
    for s in subs:
        for a in s.answers:
            diff = None
            if a.question and a.question.difficulty:
                diff = a.question.difficulty
            elif s.exam and s.exam.difficulty:
                diff = s.exam.difficulty

            if diff == 'very_hard':
                diff = 'hard'
            if diff not in diff_stats:
                diff = 'medium'

            diff_stats[diff]['total'] += 1
            if a.is_correct:
                diff_stats[diff]['correct'] += 1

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
            'title': s.exam.title if s.exam else 'Đề thi'
        })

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

    return {
        'summary': {
            'total_exams_done': total_exams,
            'total_questions': total_questions,
            'correct_questions': correct_questions,
            'average_score': average_score,
            'highest_score': highest_score,
            'accuracy_rate': accuracy_rate,
        },
        'history': history,
        'topic_performance': topic_performance,
        'weekly_scores': weekly_scores,
        'ai_advice': ai_advice,
        'streak': streak_info,
    }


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

    # 1. Thống kê số lượng cốt lõi
    # - Tổng số đề trong Quản lý đề thi của giáo viên:
    #   + Do chính giáo viên tạo (created_by == user_id)
    #   + Bỏ các đề đã bị xóa mềm (deleted_at.is_(None))
    #   + Bỏ các đề giao riêng cho lớp học (Exam.type != 'assignment')
    if is_admin:
        admin_exams_count = Exam.query.filter(
            Exam.created_by == user_id,
            Exam.deleted_at.is_(None),
            Exam.type != 'assignment'
        ).count() if user_id else 0
        total_exams_created = admin_exams_count if admin_exams_count > 0 else Exam.query.filter(
            Exam.deleted_at.is_(None),
            Exam.type != 'assignment'
        ).count()
    else:
        total_exams_created = Exam.query.filter(
            Exam.created_by == user_id,
            Exam.deleted_at.is_(None),
            Exam.type != 'assignment'
        ).count() if user_id else 0

    # - Lớp học quản lý
    if is_admin:
        managed_classes = SchoolClass.query.order_by(SchoolClass.grade.asc(), SchoolClass.name.asc()).all()
    else:
        managed_classes = SchoolClass.query.filter_by(teacher_id=user_id).order_by(SchoolClass.grade.asc(), SchoolClass.name.asc()).all() if user_id else []

    total_classes = len(managed_classes)
    class_ids = [c.id for c in managed_classes]

    # - Tổng số đề đã giao cho học sinh (assignments)
    if is_admin:
        assignments_query = Assignment.query
    else:
        assignments_query = Assignment.query.filter_by(created_by=user_id) if user_id else Assignment.query.filter(Assignment.id == -1)
    assignments = assignments_query.all()
    total_assignments_assigned = len(assignments)

    # - Số bài cần chấm (status == 'submitted')
    if is_admin:
        pending_grading = Submission.query.filter_by(status='submitted').count()
    else:
        assignment_ids = [a.id for a in assignments]
        if assignment_ids:
            pending_grading = Submission.query.filter(
                Submission.assignment_id.in_(assignment_ids),
                Submission.status == 'submitted'
            ).count()
        else:
            pending_grading = 0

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
        bulk_subs = Submission.query.filter(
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

            sorted_subs = sorted(subs, key=lambda x: x.created_at or datetime.min, reverse=True)
            latest_sub = sorted_subs[0] if sorted_subs else None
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

    # Biểu đồ 2: Tỷ lệ hoàn thành & nộp bài tập
    if is_admin:
        graded_count = Submission.query.filter_by(status='graded').count()
    else:
        assignment_ids = [a.id for a in assignments]
        graded_count = Submission.query.filter(Submission.assignment_id.in_(assignment_ids), Submission.status == 'graded').count() if assignment_ids else 0

    chart_submissions = [
        {'name': 'Đã chấm điểm', 'value': graded_count, 'color': '#10B981'},
        {'name': 'Đang chờ chấm', 'value': pending_grading, 'color': '#F59E0B'},
    ]

    # Biểu đồ 3: So sánh điểm trung bình giữa các lớp
    chart_classes = []
    for c in managed_classes:
        c_students = [ev for ev in student_evaluations if ev['class_id'] == c.id]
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
    recent_assignments = assignments[-6:] if assignments else []
    recent_ids = [a.id for a in recent_assignments]
    recent_subs_map = defaultdict(list)
    if recent_ids:
        for r_sub in Submission.query.filter(Submission.assignment_id.in_(recent_ids)).all():
            recent_subs_map[r_sub.assignment_id].append(r_sub)

    for a in recent_assignments:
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
