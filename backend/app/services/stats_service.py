from app.models.base_model import db
from app.models.user_model import User
from app.models.exam_model import Exam
from app.models.question_model import Question
from app.models.assignment_model import Assignment, Submission


from datetime import datetime
from app.models.base_model import db
from app.models.user_model import User
from app.models.exam_model import Exam
from app.models.question_model import Question
from app.models.assignment_model import Assignment, Submission, SubmissionAnswer


def get_student_stats(user_id: int) -> dict:
    """
    Thống kê kết quả học tập của học sinh:
    CHỈ thống kê các đề thi mà học sinh đã luyện trong ngân hàng đề thi
    (assignment_id is None và exam.is_public == True)
    """
    subs = (
        Submission.query
        .join(Exam, Submission.exam_id == Exam.id)
        .filter(
            Submission.student_id == user_id,
            Submission.status == 'graded',
            Submission.assignment_id.is_(None),
            Exam.is_public == True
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

    # Đánh giá theo mức độ khó (Dễ, Trung bình, Khó)
    diff_stats = {'easy': {'correct': 0, 'total': 0}, 'medium': {'correct': 0, 'total': 0}, 'hard': {'correct': 0, 'total': 0}}
    for s in subs:
        diff = s.exam.difficulty if (s.exam and s.exam.difficulty in diff_stats) else 'medium'
        for a in s.answers:
            diff_stats[diff]['total'] += 1
            if a.is_correct:
                diff_stats[diff]['correct'] += 1

    topic_performance = [
        {
            'name': 'Câu hỏi mức độ Nhận biết (Dễ)',
            'mastery': round((diff_stats['easy']['correct'] / diff_stats['easy']['total']) * 100) if diff_stats['easy']['total'] > 0 else 85,
            'status': 'Tốt' if diff_stats['easy']['total'] == 0 or (diff_stats['easy']['correct'] / diff_stats['easy']['total'] >= 0.8) else 'Cần cố gắng',
            'answered': f"{diff_stats['easy']['correct']}/{diff_stats['easy']['total']}"
        },
        {
            'name': 'Câu hỏi mức độ Thông hiểu (Trung bình)',
            'mastery': round((diff_stats['medium']['correct'] / diff_stats['medium']['total']) * 100) if diff_stats['medium']['total'] > 0 else 75,
            'status': 'Khá' if diff_stats['medium']['total'] == 0 or (diff_stats['medium']['correct'] / diff_stats['medium']['total'] >= 0.7) else 'Cần luyện thêm',
            'answered': f"{diff_stats['medium']['correct']}/{diff_stats['medium']['total']}"
        },
        {
            'name': 'Câu hỏi mức độ Vận dụng & Nâng cao (Khó)',
            'mastery': round((diff_stats['hard']['correct'] / diff_stats['hard']['total']) * 100) if diff_stats['hard']['total'] > 0 else 60,
            'status': 'Trung bình' if diff_stats['hard']['total'] == 0 or (diff_stats['hard']['correct'] / diff_stats['hard']['total'] >= 0.5) else 'Yếu',
            'answered': f"{diff_stats['hard']['correct']}/{diff_stats['hard']['total']}"
        }
    ]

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
        'topic_performance': topic_performance
    }


def get_overview_stats() -> dict:
    total_students = User.query.filter_by(role='student').count()
    total_exams = Exam.query.count()
    total_questions = Question.query.count()
    total_assignments = Assignment.query.count()
    total_submissions = Submission.query.count()
    pending_grading = Submission.query.filter_by(status='submitted').count()

    return {
        'stats': {
            'total_students': total_students,
            'total_exams': total_exams,
            'total_questions': total_questions,
            'total_assignments': total_assignments,
            'total_submissions': total_submissions,
            'pending_grading': pending_grading
        }
    }

