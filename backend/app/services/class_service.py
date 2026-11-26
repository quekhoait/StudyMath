from typing import List, Optional
from collections import defaultdict
from sqlalchemy import select
from sqlalchemy.orm import joinedload, selectinload
from app.models.base_model import db
from app.models.user_model import User, SchoolClass
from app.models.assignment_model import Assignment, AssignmentTarget, Submission
from app.repositories import user_repo
from app.utils.exception import AppException
from app.errors.error_code import ErrorCode


def get_classes_for_user(current_user: User) -> List[dict]:
    query = SchoolClass.query.options(joinedload(SchoolClass.teacher))
    if current_user.role == 'admin':
        classes = query.order_by(SchoolClass.grade.asc(), SchoolClass.name.asc()).all()
    elif current_user.role == 'student':
        classes = current_user.classes
        return [c.to_dict(include_students=False) for c in classes]
    else:
        # Giáo viên chỉ xem lớp của mình
        classes = query.filter_by(teacher_id=current_user.id).order_by(SchoolClass.grade.asc(), SchoolClass.name.asc()).all()

    return [c.to_dict(include_students=True) for c in classes]


def get_class_detail(class_id: int, current_user: User) -> dict:
    c = SchoolClass.query.get(class_id)
    if not c:
        raise AppException("Lớp học không tồn tại.", status_code=404)

    if current_user.role != 'admin' and c.teacher_id != current_user.id:
        raise AppException("Bạn không có quyền quản lý lớp học này.", status_code=403)

    return c.to_dict(include_students=True)


def create_class(data: dict, current_user: User) -> dict:
    name = data.get('name', '').strip()
    grade = int(data.get('grade', 9))
    description = data.get('description', '')

    if not name:
        raise AppException("Tên lớp học không được để trống.", status_code=400)

    # Nếu admin tạo có thể chọn teacher_id, giáo viên tạo thì mặc định gán cho chính mình
    teacher_id = data.get('teacher_id') if current_user.role == 'admin' and data.get('teacher_id') else current_user.id

    new_class = SchoolClass(
        name=name,
        grade=grade,
        description=description,
        teacher_id=teacher_id
    )
    db.session.add(new_class)
    db.session.commit()
    return new_class.to_dict(include_students=True)


def add_student_by_email(class_id: int, data: dict, current_user: User) -> dict:
    """
    Thêm học sinh vào lớp học theo Email.
    Nếu học sinh chưa có tài khoản, tự động tạo tài khoản học sinh.
    """
    c = SchoolClass.query.get(class_id)
    if not c:
        raise AppException("Lớp học không tồn tại.", status_code=404)

    if current_user.role != 'admin' and c.teacher_id != current_user.id:
        raise AppException("Bạn không có quyền thêm học sinh vào lớp học này.", status_code=403)

    email = data.get('email', '').strip().lower()
    name = data.get('name', '').strip()

    if not email:
        raise AppException("Vui lòng cung cấp email của học sinh.", status_code=400)

    # 1. Tìm hoặc tạo học sinh
    student = user_repo.get_by_email(email)
    if not student:
        default_name = name or email.split('@')[0].capitalize()
        student = User(
            name=default_name,
            email=email,
            role='student',
            provider='local',
            email_verified=True,
            is_active=True
        )
        student.set_password('123456')
        db.session.add(student)
        db.session.flush()

    # 2. Kiểm tra xem học sinh đã có trong lớp chưa
    if student in c.students:
        raise AppException(f"Học sinh {student.name} ({email}) đã có trong lớp này rồi.", status_code=409)

    c.students.append(student)
    db.session.commit()

    return {
        'class': c.to_dict(include_students=True),
        'student': student.to_dict()
    }


def remove_student_from_class(class_id: int, student_id: int, current_user: User) -> bool:
    c = SchoolClass.query.get(class_id)
    if not c:
        raise AppException("Lớp học không tồn tại.", status_code=404)

    if current_user.role != 'admin' and c.teacher_id != current_user.id:
        raise AppException("Bạn không có quyền quản lý lớp học này.", status_code=403)

    student = user_repo.get_by_id(student_id)
    if not student:
        raise AppException("Học sinh không tồn tại.", status_code=404)

    if student in c.students:
        c.students.remove(student)
        db.session.commit()
        return True

    return False


def delete_class(class_id: int, current_user: User) -> bool:
    c = SchoolClass.query.get(class_id)
    if not c:
        raise AppException("Lớp học không tồn tại.", status_code=404)

    if current_user.role != 'admin' and c.teacher_id != current_user.id:
        raise AppException("Bạn không có quyền xóa lớp học này.", status_code=403)

    db.session.delete(c)
    db.session.commit()
    return True


def get_class_assignments(class_id: int, current_user: User) -> List[dict]:
    """
    Lấy danh sách các bài tập đã giao cho lớp học.
    Bao gồm:
    - Bài tập giao cho cả lớp (target_type = 'class')
    - Hoặc bài tập giao riêng cho các học sinh trong lớp này (target_type = 'student')
    Tối ưu hiệu năng: Batch load toàn bộ Assignments & Submissions không bị lỗi N+1 queries.
    """
    c = SchoolClass.query.get(class_id)
    if not c:
        raise AppException("Lớp học không tồn tại.", status_code=404)

    if current_user.role != 'admin' and c.teacher_id != current_user.id:
        raise AppException("Bạn không có quyền xem thông tin lớp học này.", status_code=403)

    class_students = list(c.students.all()) if hasattr(c.students, 'all') else list(c.students)
    class_student_ids = [s.id for s in class_students]
    student_map = {s.id: s for s in class_students}

    # 1. Tìm assignments giao cho cả lớp
    class_targets = AssignmentTarget.query.filter_by(target_type='class', target_id=class_id).all()
    class_assignment_ids = {t.assignment_id for t in class_targets}

    # 2. Tìm assignments giao riêng cho từng học sinh trong lớp
    student_targets = []
    if class_student_ids:
        student_targets = AssignmentTarget.query.filter(
            AssignmentTarget.target_type == 'student',
            AssignmentTarget.target_id.in_(class_student_ids)
        ).all()
    student_assignment_ids = {t.assignment_id for t in student_targets}

    all_assignment_ids = class_assignment_ids.union(student_assignment_ids)
    if not all_assignment_ids:
        return []

    assignments = (
        Assignment.query
        .options(
            joinedload(Assignment.creator),
            joinedload(Assignment.exam),
            selectinload(Assignment.targets),
            selectinload(Assignment.submissions),
        )
        .filter(Assignment.id.in_(all_assignment_ids))
        .order_by(Assignment.created_at.desc())
        .all()
    )

    # Batch load toàn bộ bài nộp của học sinh trong lớp cho các bài tập này trong 1 query duy nhất
    subs_by_assignment = defaultdict(dict)
    if class_student_ids:
        all_subs = Submission.query.filter(
            Submission.assignment_id.in_(all_assignment_ids),
            Submission.student_id.in_(class_student_ids),
        ).all()
        for sub in all_subs:
            subs_by_assignment[sub.assignment_id][sub.student_id] = sub

    student_targets_by_assignment = defaultdict(set)
    for t in student_targets:
        student_targets_by_assignment[t.assignment_id].add(t.target_id)

    result = []
    for a in assignments:
        a_dict = a.to_dict()
        is_whole_class = a.id in class_assignment_ids

        if is_whole_class:
            assigned_students = class_students
            target_description = "Toàn bộ lớp"
            assigned_student_names = [s.name for s in class_students]
        else:
            assigned_ids_for_this_a = student_targets_by_assignment.get(a.id, set())
            assigned_students = [student_map[sid] for sid in assigned_ids_for_this_a if sid in student_map]
            assigned_student_names = [s.name for s in assigned_students]
            target_description = ", ".join(assigned_student_names) if assigned_student_names else "Học sinh chọn lọc"

        sub_map = subs_by_assignment.get(a.id, {})
        students_progress = []
        submitted_count = 0

        for student in assigned_students:
            sub = sub_map.get(student.id)
            has_sub = sub is not None and sub.status in ['submitted', 'graded']
            if has_sub:
                submitted_count += 1

            students_progress.append({
                'student_id': student.id,
                'student_name': student.name,
                'student_email': student.email,
                'student_avatar': student.avatar,
                'has_submitted': has_sub,
                'status': sub.status if sub else 'not_submitted',
                'score': sub.score if sub else None,
                'submission_id': sub.id if sub else None,
                'submitted_at': sub.submitted_at.strftime('%Y-%m-%d %H:%M') if (sub and sub.submitted_at) else None,
                'is_late': sub.is_late if sub else False,
                'file_url': sub.file_url if sub else None
            })

        a_dict['is_whole_class'] = is_whole_class
        a_dict['target_description'] = target_description
        a_dict['assigned_student_names'] = assigned_student_names
        a_dict['total_assigned'] = len(assigned_students)
        a_dict['submitted_count'] = submitted_count
        a_dict['students_progress'] = students_progress

        result.append(a_dict)

    return result


