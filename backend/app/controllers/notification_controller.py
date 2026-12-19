from flask import Blueprint, request
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload
from app.models.assignment_model import Assignment, Submission
from app.models.exam_model import Exam
from app.models.base_model import db
from app.models.notification_model import Notification
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

notification_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')


def _serialize_notifications(notifications):
    items = [notification.to_dict() for notification in notifications]
    # Thông báo cũ có thể chứa điểm từ trước khi giáo viên đổi chế độ.
    graded = [item for item in items if item['type'] == 'assignment_graded']
    if not graded or get_current_user().role != 'student':
        return items

    ids = [(item['data'] or {}).get('submission_id') for item in graded]
    submissions = Submission.query.options(
        joinedload(Submission.exam).load_only(Exam.show_solution_mode),
        joinedload(Submission.assignment).joinedload(Assignment.exam).load_only(Exam.show_solution_mode),
    ).filter(
        Submission.student_id == get_current_user().id,
        Submission.id.in_([sid for sid in ids if isinstance(sid, int)]),
    )
    visible = {sub.id for sub in submissions if not sub.results_hidden}
    for item, sid in zip(graded, ids):
        if not isinstance(sid, int) or sid not in visible:
            item['title'] = 'Bài làm đã nộp'
            item['message'] = 'Bạn đã nộp bài thành công.'
            item['data'] = None
    return items


@notification_bp.route('', methods=['GET'])
@role_required('admin', 'teacher', 'student')
def get_notifications():
    """Lấy danh sách thông báo và số lượng chưa đọc của user hiện tại"""
    user_id = get_current_user().id
    raw_limit = request.args.get('limit', 50, type=int) or 50
    limit = min(max(1, raw_limit), 100)

    unread = (
        select(func.count(Notification.id))
        .where(Notification.user_id == user_id, Notification.is_read.is_(False))
        .correlate(None).scalar_subquery()
    )
    rows = (
        db.session.query(Notification, unread).filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )

    unread_count = rows[0][1] if rows else 0

    return NewPackage(
        status=StatusResponse.SUCCESS,
        data={
            'notifications': _serialize_notifications(notification for notification, _ in rows),
            'unread_count': unread_count
        },
        message='Lấy danh sách thông báo thành công'
    )


@notification_bp.route('/<int:notif_id>/read', methods=['PATCH'])
@role_required('admin', 'teacher', 'student')
def mark_as_read(notif_id):
    """Đánh dấu đã đọc một thông báo"""
    user_id = get_current_user().id
    notif = Notification.query.filter_by(id=notif_id, user_id=user_id).first()

    if not notif:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không tìm thấy thông báo',
            status_code=404
        )

    notif.is_read = True
    db.session.commit()

    unread_count = Notification.query.filter_by(user_id=user_id, is_read=False).count()

    return NewPackage(
        status=StatusResponse.SUCCESS,
        data={
            'notification': _serialize_notifications([notif])[0],
            'unread_count': unread_count
        },
        message='Đã đánh dấu thông báo là đã đọc'
    )


@notification_bp.route('/read-all', methods=['PATCH'])
@role_required('admin', 'teacher', 'student')
def mark_all_as_read():
    """Đánh dấu tất cả thông báo của user hiện tại là đã đọc"""
    user_id = get_current_user().id

    Notification.query.filter_by(user_id=user_id, is_read=False).update(
        {Notification.is_read: True}, synchronize_session='fetch'
    )
    db.session.commit()

    return NewPackage(
        status=StatusResponse.SUCCESS,
        data={'unread_count': 0},
        message='Đã đánh dấu tất cả thông báo là đã đọc'
    )


@notification_bp.route('/<int:notif_id>', methods=['DELETE'])
@role_required('admin', 'teacher', 'student')
def delete_notification(notif_id):
    """Xóa một thông báo"""
    user_id = get_current_user().id
    notif = Notification.query.filter_by(id=notif_id, user_id=user_id).first()

    if not notif:
        return NewPackage(
            status=StatusResponse.ERROR,
            message='Không tìm thấy thông báo',
            status_code=404
        )

    db.session.delete(notif)
    db.session.commit()

    unread_count = Notification.query.filter_by(user_id=user_id, is_read=False).count()

    return NewPackage(
        status=StatusResponse.SUCCESS,
        data={'unread_count': unread_count},
        message='Xóa thông báo thành công'
    )
