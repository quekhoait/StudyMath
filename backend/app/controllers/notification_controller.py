from flask import Blueprint, request
from app.models.base_model import db
from app.models.notification_model import Notification
from app.utils.auth_helpers import role_required, get_current_user
from app.utils.json import NewPackage, StatusResponse

notification_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')


@notification_bp.route('', methods=['GET'])
@role_required('admin', 'teacher', 'student')
def get_notifications():
    """Lấy danh sách thông báo và số lượng chưa đọc của user hiện tại"""
    user_id = get_current_user().id
    raw_limit = request.args.get('limit', 50, type=int) or 50
    limit = min(max(1, raw_limit), 100)

    notifications = (
        Notification.query.filter_by(user_id=user_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )

    unread_count = Notification.query.filter_by(user_id=user_id, is_read=False).count()

    return NewPackage(
        status=StatusResponse.SUCCESS,
        data={
            'notifications': [n.to_dict() for n in notifications],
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
            'notification': notif.to_dict(),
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
