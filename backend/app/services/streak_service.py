from datetime import datetime, timedelta, timezone
from typing import Optional
from app.models.base_model import db
from app.models.user_model import User

# Múi giờ Việt Nam (UTC+7)
VN_TZ = timezone(timedelta(hours=7))


def get_vn_today():
    """Trả về ngày hiện tại theo múi giờ Việt Nam (UTC+7)."""
    return datetime.now(VN_TZ).date()


def get_streak_badge(streak: int) -> dict:
    """Xếp hạng huy hiệu Ngọn lửa theo số ngày duy trì chuỗi."""
    s = int(streak or 0)
    if s >= 30:
        return {'tier': 'diamond', 'name': 'Ngọn lửa Kim Cương', 'min_days': 30}
    if s >= 14:
        return {'tier': 'gold', 'name': 'Ngọn lửa Vàng', 'min_days': 14}
    if s >= 7:
        return {'tier': 'silver', 'name': 'Ngọn lửa Bạc', 'min_days': 7}
    if s >= 1:
        return {'tier': 'bronze', 'name': 'Ngọn lửa Đồng', 'min_days': 1}
    return {'tier': 'none', 'name': 'Chưa thắp lửa', 'min_days': 0}


def _next_milestone(cur: int) -> int:
    if cur < 7:
        return 7
    if cur < 14:
        return 14
    if cur < 30:
        return 30
    return ((cur // 30) + 1) * 30


def sync_user_streak(user: User, commit: bool = True) -> dict:
    """
    Kiểm tra và đồng bộ trạng thái chuỗi của học sinh theo ngày UTC+7:
    - Nếu bỏ lỡ >= 1 ngày và còn Đóng băng chuỗi (Streak Freeze) đủ bù: tự động dùng Freeze để bảo vệ chuỗi.
    - Nếu không đủ Freeze: reset current_streak về 0, giữ nguyên longest_streak.
    """
    today_vn = get_vn_today()
    changed = False

    if user.current_streak is None:
        user.current_streak = 0
        changed = True
    if user.longest_streak is None:
        user.longest_streak = 0
        changed = True
    if user.streak_freezes is None:
        user.streak_freezes = 0
        changed = True

    if user.last_study_date and user.current_streak > 0:
        delta = (today_vn - user.last_study_date).days
        if delta > 1:
            missed_days = delta - 1
            if user.streak_freezes >= missed_days:
                user.streak_freezes -= missed_days
                user.last_study_date = today_vn - timedelta(days=1)
                user.last_freeze_used_date = today_vn - timedelta(days=1)
                changed = True
            else:
                user.current_streak = 0
                changed = True

    if changed and commit:
        db.session.commit()

    cur = user.current_streak or 0
    longest = max(user.longest_streak or 0, cur)
    yesterday_vn = today_vn - timedelta(days=1)

    return {
        'current_streak': cur,
        'longest_streak': longest,
        'streak_freezes': user.streak_freezes or 0,
        'studied_today': user.last_study_date == today_vn,
        'last_study_date': user.last_study_date.isoformat() if user.last_study_date else None,
        'freeze_used_recently': user.last_freeze_used_date == yesterday_vn,
        'badge': get_streak_badge(cur),
        'best_badge': get_streak_badge(longest),
        'next_milestone': _next_milestone(cur),
    }


def get_streak_status(user_id: int) -> Optional[dict]:
    user = User.query.get(user_id)
    if not user:
        return None
    return sync_user_streak(user, commit=True)


def record_study_activity(user_id: int, activity_type: str = 'study') -> Optional[dict]:
    """
    Ghi nhận 1 hoạt động học tập hợp lệ trong ngày (nộp bài tập, hoàn thành đề, hoặc hỏi MathBot AI).
    Mỗi ngày chỉ tăng tối đa +1. Đạt mốc 7, 14, 30 ngày sẽ tặng Streak Freeze.
    """
    user = User.query.get(user_id)
    if not user:
        return None

    sync_user_streak(user, commit=False)
    today_vn = get_vn_today()
    just_incremented = False
    reward_granted = 0

    if user.last_study_date != today_vn:
        user.current_streak = (user.current_streak or 0) + 1
        user.last_study_date = today_vn
        user.longest_streak = max(user.longest_streak or 0, user.current_streak)
        just_incremented = True

        # Thưởng Đóng băng chuỗi khi đạt các mốc 7, 14, 30 ngày liên tiếp
        if user.current_streak in (7, 14):
            reward_granted = 1
            user.streak_freezes = (user.streak_freezes or 0) + 1
        elif user.current_streak >= 30 and user.current_streak % 30 == 0:
            reward_granted = 2
            user.streak_freezes = (user.streak_freezes or 0) + 2

    db.session.commit()
    status = sync_user_streak(user, commit=False)
    status['just_incremented'] = just_incremented
    status['reward_granted'] = reward_granted
    status['activity_type'] = activity_type
    return status
