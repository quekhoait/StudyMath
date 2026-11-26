import json
import logging
import threading
from collections import defaultdict
from flask import request
from flask_sock import Sock
from flask_jwt_extended import decode_token

logger = logging.getLogger('socket_manager')

sock = Sock()

_socket_lock = threading.Lock()
# Mapping: user_id -> set of active ws connections
_connected_sockets = defaultdict(set)


def register_socket(user_id: int, ws):
    with _socket_lock:
        _connected_sockets[user_id].add(ws)
        logger.info(f"[WebSocket] User {user_id} connected. Active connections for user: {len(_connected_sockets[user_id])}")


def unregister_socket(user_id: int, ws):
    with _socket_lock:
        if user_id in _connected_sockets:
            _connected_sockets[user_id].discard(ws)
            if not _connected_sockets[user_id]:
                del _connected_sockets[user_id]
        logger.info(f"[WebSocket] User {user_id} disconnected.")


def send_notification_to_user(user_id: int, title: str, message: str, notif_type: str = 'system', data: dict = None):
    """
    Tạo record Notification trong DB và gửi real-time qua WebSocket cho user_id
    """
    from app.models.base_model import db
    from app.models.notification_model import Notification

    try:
        notif = Notification(
            user_id=user_id,
            title=title,
            message=message,
            type=notif_type,
            is_read=False
        )
        notif.set_data(data)
        db.session.add(notif)
        db.session.commit()

        payload_str = json.dumps({
            'type': 'notification',
            'notification': notif.to_dict()
        }, ensure_ascii=False)

        # Gửi qua socket nếu user đang online
        with _socket_lock:
            active_sockets = list(_connected_sockets.get(user_id, []))

        for ws in active_sockets:
            try:
                ws.send(payload_str)
            except Exception as e:
                logger.warning(f"[WebSocket] Gửi thông báo tới user {user_id} thất bại: {e}")
                unregister_socket(user_id, ws)

        return notif
    except Exception as e:
        logger.error(f"[WebSocket] Lỗi khi tạo và gửi thông báo cho user {user_id}: {e}")
        db.session.rollback()
        return None


def send_notification_to_users(user_ids: list, title: str, message: str, notif_type: str = 'system', data: dict = None):
    """
    Tạo record Notification trong DB và gửi real-time qua WebSocket cho danh sách user_ids
    """
    from app.models.base_model import db
    from app.models.notification_model import Notification

    if not user_ids:
        return []

    created_notifs = []
    try:
        for uid in set(user_ids):
            notif = Notification(
                user_id=uid,
                title=title,
                message=message,
                type=notif_type,
                is_read=False
            )
            notif.set_data(data)
            db.session.add(notif)
            created_notifs.append(notif)

        db.session.commit()

        # Phát thông báo qua socket
        for notif in created_notifs:
            payload_str = json.dumps({
                'type': 'notification',
                'notification': notif.to_dict()
            }, ensure_ascii=False)

            with _socket_lock:
                active_sockets = list(_connected_sockets.get(notif.user_id, []))

            for ws in active_sockets:
                try:
                    ws.send(payload_str)
                except Exception as e:
                    logger.warning(f"[WebSocket] Gửi tới user {notif.user_id} thất bại: {e}")
                    unregister_socket(notif.user_id, ws)

        return created_notifs
    except Exception as e:
        logger.error(f"[WebSocket] Lỗi khi gửi thông báo tới danh sách users: {e}")
        db.session.rollback()
        return []


def _authenticate_ws_token(token: str):
    """Giải mã JWT và kiểm tra tài khoản còn hoạt động trước khi chấp nhận kết nối WebSocket."""
    from app.models.user_model import User
    decoded = decode_token(token)
    uid = int(decoded.get('sub'))
    user = User.query.get(uid)
    if not user or not user.is_active:
        raise ValueError("Tài khoản không tồn tại hoặc đã bị khóa.")
    return uid


@sock.route('/ws')
def ws_endpoint(ws):
    """
    WebSocket endpoint hỗ trợ đăng ký nhận thông báo thời gian thực.
    Client có thể gửi token qua query param `?token=...` hoặc message đầu tiên `{"type": "authenticate", "token": "..."}`.
    Kết nối chưa xác thực sẽ tự động đóng sau 10 giây để chống cạn kiệt tài nguyên (DoS).
    """
    user_id = None
    token = request.args.get('token')

    if token:
        try:
            user_id = _authenticate_ws_token(token)
            register_socket(user_id, ws)
            ws.send(json.dumps({'type': 'authenticated', 'user_id': user_id}))
        except Exception as e:
            logger.warning(f"[WebSocket] Token trong query param không hợp lệ: {e}")

    try:
        while True:
            # Nếu chưa xác thực, chỉ chờ tối đa 10s cho gói tin authenticate đầu tiên
            msg_str = ws.receive(timeout=None if user_id else 10)
            if msg_str is None:
                break

            if len(msg_str) > 8192:
                continue

            try:
                msg = json.loads(msg_str)
            except Exception:
                if not user_id:
                    break
                continue

            msg_type = msg.get('type')

            if msg_type == 'authenticate':
                auth_token = msg.get('token')
                if not auth_token:
                    ws.send(json.dumps({'type': 'error', 'message': 'Thiếu token xác thực.'}))
                    if not user_id:
                        break
                    continue
                try:
                    new_user_id = _authenticate_ws_token(auth_token)
                    if user_id and new_user_id != user_id:
                        unregister_socket(user_id, ws)
                    user_id = new_user_id
                    register_socket(user_id, ws)
                    ws.send(json.dumps({'type': 'authenticated', 'user_id': user_id}))
                except Exception:
                    ws.send(json.dumps({'type': 'error', 'message': 'Token xác thực không hợp lệ hoặc đã hết hạn.'}))
                    if not user_id:
                        break

            elif msg_type == 'ping':
                if not user_id:
                    break
                ws.send(json.dumps({'type': 'pong'}))
            else:
                if not user_id:
                    break

    except Exception as e:
        logger.info(f"[WebSocket] Socket connection closed or error: {e}")
    finally:
        if user_id:
            unregister_socket(user_id, ws)
