import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("mysticai.mailer")

# Console mode keeps the last emails in memory (development and tests only).
OUTBOX: list[dict] = []


def send_email(to: str, subject: str, text: str) -> None:
    """Never raises: a failed email must not break the request that triggered it."""
    try:
        if settings.email_backend == "smtp":
            msg = EmailMessage()
            msg["From"] = settings.email_from
            msg["To"] = to
            msg["Subject"] = subject
            msg.set_content(text)
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
                if settings.smtp_starttls:
                    server.starttls()
                if settings.smtp_user:
                    server.login(settings.smtp_user, settings.smtp_password)
                server.send_message(msg)
            return
        OUTBOX.append({"to": to, "subject": subject, "text": text})
        del OUTBOX[:-50]
        line = "=" * 60
        print(f"\n{line}\nEMAIL (console mode, not really sent)\nTo: {to}\nSubject: {subject}\n\n{text}\n{line}\n", flush=True)
    except Exception:
        logger.exception("Could not send email")