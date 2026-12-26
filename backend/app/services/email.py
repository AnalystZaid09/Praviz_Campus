import asyncio
import html
import logging
from typing import List

import httpx

from app.core.config import settings

logger = logging.getLogger("praviz.email")

RESEND_ENDPOINT = "https://api.resend.com/emails"


def _wrap_html(title: str, body_html: str) -> str:
    return f"""
    <div style="font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;padding:24px;color:#071A36">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
        <div style="background:#071A36;padding:20px 24px;color:#ffffff">
          <div style="font-size:11px;letter-spacing:1.5px;color:#F59E0B;font-weight:800;text-transform:uppercase">
            Praviz Technologies Campus
          </div>
          <h2 style="margin:6px 0 0;font-size:20px;color:#ffffff">{html.escape(title)}</h2>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.6;color:#334155">
          {body_html}
        </div>
        <div style="background:#f1f5f9;padding:14px 24px;font-size:11px;color:#64748b">
          Praviz Technologies · Founders: Pranjal Joshi &amp; Syed Zaid Ali · Bhopal, India
        </div>
      </div>
    </div>
    """


async def send_email(to_emails: List[str], subject: str, title: str, body_html: str) -> bool:
    recipients = [e.strip() for e in to_emails if e and "@" in e]
    if not recipients:
        return False
    if not settings.email_enabled:
        logger.info("Email skipped (RESEND_API_KEY not set): %s -> %s", subject, recipients)
        return False

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            resp = await client.post(
                RESEND_ENDPOINT,
                headers={"Authorization": f"Bearer {settings.RESEND_API_KEY.strip()}"},
                json={
                    "from": settings.EMAIL_FROM,
                    "to": recipients,
                    "subject": subject,
                    "html": _wrap_html(title, body_html),
                },
            )
        if resp.status_code in (200, 201):
            logger.info("Sent email '%s' to %d recipient(s).", subject, len(recipients))
            return True
        logger.warning("Resend error (%s): %s", resp.status_code, resp.text)
        return False
    except Exception as exc:
        logger.warning("Email delivery failed: %s", exc)
        return False


def fire_and_forget_email(to_emails: List[str], subject: str, title: str, body_html: str) -> None:
    """Schedule email non-blockingly so API requests return immediately."""
    try:
        asyncio.create_task(send_email(to_emails, subject, title, body_html))
    except RuntimeError:
        pass


def send_welcome_email(name: str, email: str) -> None:
    campus_url = f"{settings.FRONTEND_URL.rstrip('/')}/campus"
    body = (
        f"<p>Hi <strong>{html.escape(name)}</strong>,</p>"
        "<p>Welcome to <strong>Praviz Technologies Campus</strong>! Your free account is ready with instant access to interview questions, cheat sheets, roadmaps, and all 11 career tools.</p>"
        f'<p><a href="{html.escape(campus_url)}" style="display:inline-block;background:#F59E0B;color:#071A36;font-weight:800;padding:10px 18px;border-radius:10px;text-decoration:none">Enter Main Campus →</a></p>'
    )
    fire_and_forget_email([email], "Welcome to Praviz Technologies Campus!", "Your Campus Account Is Ready", body)


def send_order_receipt_email(order_doc: dict) -> None:
    campus_url = f"{settings.FRONTEND_URL.rstrip('/')}/campus/classes"
    items_html = "".join(
        f"<li><strong>{html.escape(i.get('title', 'Course'))}</strong> — ₹{round(float(i.get('price', 0)))}</li>"
        for i in (order_doc.get("items") or [])
    )
    body = (
        f"<p>Hi <strong>{html.escape(order_doc.get('student_name', 'Student'))}</strong>,</p>"
        f"<p>Your order <strong>{html.escape(order_doc.get('order_id', ''))}</strong> is confirmed and unlocked!</p>"
        f"<ul>{items_html}</ul>"
        f"<p><strong>Total Paid:</strong> ₹{round(float(order_doc.get('total_amount', 0)))}</p>"
        f'<p><a href="{html.escape(campus_url)}" style="display:inline-block;background:#00B4D8;color:#071A36;font-weight:800;padding:10px 18px;border-radius:10px;text-decoration:none">View Live Classes &amp; Courses →</a></p>'
    )
    fire_and_forget_email(
        [order_doc.get("student_email", "")],
        f"Receipt & Access Unlocked — {order_doc.get('order_id', '')}",
        "Enrollment Confirmed!",
        body,
    )


def send_referral_earned_email(referrer_name: str, referrer_email: str, refund_amount: float, used_slots: int) -> None:
    portal_url = f"{settings.FRONTEND_URL.rstrip('/')}/campus/portal"
    body = (
        f"<p>Hi <strong>{html.escape(referrer_name)}</strong>,</p>"
        f"<p>Great news! A friend enrolled using your referral code. You earned <strong>₹{refund_amount:.2f}</strong> pending refund cashback (Slot <strong>{used_slots}/3</strong>).</p>"
        f'<p><a href="{html.escape(portal_url)}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:800;padding:10px 18px;border-radius:10px;text-decoration:none">Track Referral Payouts →</a></p>'
    )
    fire_and_forget_email(
        [referrer_email],
        f"You Earned ₹{refund_amount:.2f} Referral Cashback!",
        "Referral Reward Earned!",
        body,
    )
