from datetime import datetime, timezone
from typing import Optional
from app.models.base_model import db
from app.models.otp_model import EmailOTP


def create_email_otp(user_id, email: str, otp_code_hash: str, expires_at: datetime) -> EmailOTP:
    email_otp = EmailOTP(
        user_id=user_id,
        email=email.strip().lower(),
        otp_code_hash=otp_code_hash,
        expires_at=expires_at,
        is_used=False,
    )
    db.session.add(email_otp)
    db.session.flush()
    return email_otp


def find_otp_laster_by_email(email: str) -> Optional[EmailOTP]:
    return EmailOTP.query.filter_by(email=email.strip().lower()).order_by(EmailOTP.id.desc()).first()


def get_active_otp(email: str) -> Optional[EmailOTP]:
    return (
        EmailOTP.query.filter(
            EmailOTP.email == email.strip().lower(),
            EmailOTP.expires_at > datetime.now(timezone.utc),
            EmailOTP.is_used == False
        )
        .order_by(EmailOTP.created_at.desc())
        .first()
    )


def mark_otp_as_used(otp_record: EmailOTP) -> EmailOTP:
    otp_record.is_used = True
    db.session.flush()
    return otp_record
