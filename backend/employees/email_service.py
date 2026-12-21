
import os
import smtplib

from email.message import EmailMessage
from urllib.parse import quote


def send_invitation_email(
    employee_name: str,
    employee_email: str,
    invitation_token: str
):
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_username = os.getenv("SMTP_USERNAME")
    smtp_password = os.getenv("SMTP_PASSWORD")
    smtp_from_email = os.getenv("SMTP_FROM_EMAIL")
    frontend_url = os.getenv(
        "FRONTEND_BASE_URL",
        "http://localhost:5173"
    )

    required_settings = [
        smtp_host,
        smtp_username,
        smtp_password,
        smtp_from_email
    ]

    if not all(required_settings):
        raise RuntimeError("Email configuration is incomplete")

    invitation_link = (
        f"{frontend_url}/accept-invitation"
        f"?token={quote(invitation_token)}"
    )

    message = EmailMessage()
    message["Subject"] = "Welcome to iWorkforce - Complete Your Registration"
    message["From"] = smtp_from_email
    message["To"] = employee_email

    message.set_content(
        f"""
Hello {employee_name},

Welcome to iWorkforce!

Your employee account has been created.

Please open the link below to complete your registration
and create your password:

{invitation_link}

This invitation link is valid for 48 hours.

If you did not expect this invitation, please contact your HR team.

Regards,
iWorkforce Team
"""
    )

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        server.starttls()
        server.login(smtp_username, smtp_password)
        server.send_message(message)
