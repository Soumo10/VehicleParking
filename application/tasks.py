# application/tasks.py
"""
Celery tasks for:
- Daily reminders
- Monthly activity reports
- CSV export (user-triggered)
"""

from __future__ import annotations

import csv
import os
from collections import Counter
from datetime import datetime, timedelta, timezone
from io import StringIO

import requests
from celery import shared_task
from flask import current_app

from .database import db
from .mail import send_csv_export, send_daily_reminder, send_email
from .models import ParkingLot, Reservation, User

# -------------------------------------------------------------------
# Timezone helpers
# -------------------------------------------------------------------

# Simple fixed-offset IST timezone (no DST in India)
IST = timezone(timedelta(hours=5, minutes=30))


def _as_utc_aware(dt: datetime | None) -> datetime | None:
    """Coerce a datetime to UTC-aware (assume UTC if naive)."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _to_ist(dt: datetime | None) -> datetime | None:
    if not dt:
        return None
    # ensure it has tzinfo; assume UTC if naive
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(IST)


def _fmt(dt: datetime | None) -> str:
    """
    Format a datetime in IST for user-facing strings (emails / CSV).
    """
    ist = _to_ist(dt)
    return ist.strftime("%Y-%m-%d %H:%M:%S IST") if ist else "-"


def _send_google_chat_message(text: str) -> bool:
    """Send a message via Google Chat incoming webhook (optional)."""
    webhook_url = os.environ.get("GOOGLE_CHAT_WEBHOOK_URL")
    if not webhook_url:
        return False
    try:
        resp = requests.post(webhook_url, json={"text": text}, timeout=10)
        return 200 <= resp.status_code < 300
    except Exception:
        return False


# -------------------------------------------------------------------
# CSV Export (user-triggered async job)
# -------------------------------------------------------------------

@shared_task(bind=True)
def export_user_history_csv_task(self, user_id: int) -> dict:
    """
    Build a CSV containing all reservations for the given user and
    store it on disk. Returns the file path as the task result.

    Frontend flow:
      - POST /api/jobs/export-csv   -> gets task_id
      - (optional) /api/jobs/status/<task_id>
      - /api/jobs/download/<task_id> to actually download the CSV
    """
    # Query within task context
    rows = (
        Reservation.query.filter_by(user_id=user_id)
        .order_by(Reservation.id.asc())
        .all()
    )

    # Build CSV in memory
    output = StringIO()
    writer = csv.writer(output)

    # Header – matches “slot_id, spot_id, timestamps, cost …” idea
    writer.writerow([
        "reservation_id",
        "lot_name",
        "spot_id",
        "spot_name",
        "start_time_ist",
        "end_time_ist",
        "parking_cost",
    ])

    for r in rows:
        lot = ParkingLot.query.get(r.lot_id)
        writer.writerow([
            r.id,
            lot.prime_location_name if lot else "",
            r.spot_id,
            r.spot_name,
            _fmt(r.parking_timestamp),
            _fmt(r.leaving_timestamp),
            (r.parking_cost if r.parking_cost is not None else ""),
        ])

    # Persist to a file (per task)
    try:
        exports_dir = os.path.join(current_app.instance_path, "exports")
    except Exception:
        exports_dir = os.path.abspath(os.path.join(os.getcwd(), "instance", "exports"))
    os.makedirs(exports_dir, exist_ok=True)

    timestamp = int(datetime.now(timezone.utc).timestamp())
    filename = f"user_{user_id}_history_{timestamp}.csv"
    path = os.path.join(exports_dir, filename)

    with open(path, "w", newline="", encoding="utf-8") as f:
        f.write(output.getvalue())

    # Notify user by email that export is ready (attachment + optional link)
    user = User.query.get(user_id)
    if user and user.email:
        base_url = os.environ.get("APP_PUBLIC_URL", "http://localhost:5000")
        download_url = f"{base_url}/api/jobs/download/{self.request.id}"
        send_csv_export(user.email, user.username, path, download_url=download_url)

    # Return metadata (routes will validate user and serve file)
    return {"user_id": user_id, "path": path, "filename": filename}


# -------------------------------------------------------------------
# Daily Reminders
# -------------------------------------------------------------------

@shared_task
def send_daily_reminders_task():
    """
    Send reminders to all users who:
      - registered but have 0 reservations, OR
      - haven't parked in the last N days.

    This is designed to be run once per day in the evening (IST)
    by Celery Beat according to the schedule below.
    """
    now_utc = datetime.now(timezone.utc)
    lookback_days = int(os.environ.get("REMINDER_LOOKBACK_DAYS", "7"))
    lb = now_utc - timedelta(days=lookback_days)

    new_lot_hours = int(os.environ.get("REMINDER_NEW_LOT_HOURS", "24"))
    new_lot_lb = now_utc - timedelta(hours=new_lot_hours)
    has_new_lot = ParkingLot.query.filter(ParkingLot.created_at >= new_lot_lb).count() > 0

    users = User.query.filter(
        User.role == "user",
        User.is_active == True  # noqa: E712
    ).all()

    for u in users:
        # Skip users who currently have an active reservation
        active = Reservation.query.filter_by(user_id=u.id, leaving_timestamp=None).first()
        if active is not None:
            continue

        last = (
            Reservation.query.filter_by(user_id=u.id)
            .order_by(Reservation.parking_timestamp.desc())
            .first()
        )

        last_ts_utc = _as_utc_aware(last.parking_timestamp) if last else None

        # "Not visited recently": either never, or older than lookback window
        should_nudge = (last is None) or (
            last_ts_utc is not None and last_ts_utc < lb
        )

        if should_nudge or has_new_lot:
            # Choose any one channel (email/chat/SMS). Default: email.
            if u.email:
                send_daily_reminder(u.email, u.username)

            # Optional: Google Chat webhook
            last_str = _fmt(last_ts_utc) if last else "— no history —"
            msg = f"Hi {u.username}, need parking today? (last activity: {last_str})"
            if has_new_lot:
                msg += " New parking lots were added recently — check the app."
            _send_google_chat_message(msg)


# -------------------------------------------------------------------
# Monthly Reports
# -------------------------------------------------------------------

@shared_task
def send_monthly_reports_task():
    """
    On the 1st day of each month (IST):
      - compute the previous month’s summary for each user
      - send report via email.
    """
    now_utc = datetime.now(timezone.utc)
    now_ist = _to_ist(now_utc)

    # previous month boundaries in IST
    first_this_month_ist = now_ist.replace(
        day=1, hour=0, minute=0, second=0, microsecond=0
    )
    last_month_end_ist = first_this_month_ist - timedelta(seconds=1)
    last_month_start_ist = last_month_end_ist.replace(
        day=1, hour=0, minute=0, second=0, microsecond=0
    )

    # But DB datetimes are stored in UTC, so convert back to UTC when querying
    last_month_start_utc = last_month_start_ist.astimezone(timezone.utc)
    last_month_end_utc = last_month_end_ist.astimezone(timezone.utc)

    users = User.query.filter(
        User.role == "user",
        User.is_active == True  # noqa: E712
    ).all()

    for u in users:
        rows = Reservation.query.filter(
            Reservation.user_id == u.id,
            Reservation.parking_timestamp >= last_month_start_utc,
            Reservation.parking_timestamp <= last_month_end_utc,
        ).all()

        total_cost = sum((r.parking_cost or 0.0) for r in rows if r.leaving_timestamp)

        most_used_lot_name = "-"
        if rows:
            cnt = Counter(r.lot_id for r in rows)
            most_used_lot_id = max(cnt, key=cnt.get)
            lot = ParkingLot.query.get(most_used_lot_id)
            if lot:
                most_used_lot_name = lot.prime_location_name

        html = (
            f"<h2>Monthly Parking Activity Report</h2>"
            f"<p>Hi {u.username},</p>"
            f"<p><b>Period:</b> {last_month_start_ist.date()} → {last_month_end_ist.date()}</p>"
            f"<ul>"
            f"<li><b>Total bookings:</b> {len(rows)}</li>"
            f"<li><b>Most used lot:</b> {most_used_lot_name}</li>"
            f"<li><b>Total spent:</b> ₹{round(total_cost, 2)}</li>"
            f"</ul>"
        )

        if u.email:
            send_email(u.email, "Monthly Parking Activity Report", html, content="html")
