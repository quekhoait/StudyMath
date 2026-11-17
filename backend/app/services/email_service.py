import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from flask import current_app


def send_otp_email(recipient_email: str, otp_code: str) -> bool:
    """Gửi email chứa mã xác thực OTP qua SMTP Gmail"""
    mail_server = current_app.config.get("MAIL_SERVER", "smtp.gmail.com")
    mail_port = int(current_app.config.get("MAIL_PORT", 587))
    mail_user = current_app.config.get("MAIL_USERNAME", "").strip()
    mail_password = current_app.config.get("MAIL_PASSWORD", "").strip()

    print(f">>> [Email OTP] Đang gửi mã OTP {otp_code} tới {recipient_email}...", flush=True)

    if not mail_user or not mail_password:
        print(">>> [Email OTP Cảnh báo] Chưa cấu hình EMAIL_HOST_USER hoặc EMAIL_HOST_PASSWORD trong .env.", flush=True)
        return False

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"[{otp_code}] Mã xác thực tài khoản MathMaster"
        msg["From"] = f"MathMaster <{mail_user}>"
        msg["To"] = recipient_email

        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 25px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
            <div style="text-align: center; margin-bottom: 20px;">
                <h2 style="color: #4f46e5; margin: 0; font-size: 24px;">MathMaster - Nền tảng Học Toán THCS</h2>
            </div>
            <p style="font-size: 15px; color: #334155; line-height: 1.5;">Xin chào,</p>
            <p style="font-size: 15px; color: #334155; line-height: 1.5;">Bạn đang thực hiện đăng ký tài khoản tại <b>MathMaster</b>. Dưới đây là mã xác thực OTP của bạn:</p>
            <div style="text-align: center; margin: 30px 0;">
                <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #4f46e5; background: #eef2ff; padding: 12px 28px; border-radius: 8px; border: 1px dashed #6366f1;">
                    {otp_code}
                </span>
            </div>
            <p style="font-size: 14px; color: #64748b; text-align: center;">Mã xác thực có hiệu lực trong vòng <b>5 phút</b>. Vui lòng không chia sẻ mã này cho bất kỳ ai để bảo vệ tài khoản của bạn.</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 25px 0;">
            <p style="font-size: 12px; color: #94a3b8; text-align: center;">Nếu bạn không yêu cầu mã này, vui lòng bỏ qua email.</p>
        </div>
        """

        msg.attach(MIMEText(html_content, "html"))

        server = smtplib.SMTP(mail_server, mail_port, timeout=15)
        server.starttls()
        server.login(mail_user, mail_password)
        server.sendmail(mail_user, recipient_email, msg.as_string())
        server.quit()
        print(f">>> [Email OTP Thành công] Đã gửi mã OTP tới {recipient_email}!", flush=True)
        return True
    except Exception as e:
        print(f">>> [Email OTP Lỗi] Gửi mail thất bại: {str(e)}", flush=True)
        return False
