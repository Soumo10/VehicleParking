# backend/tasks.py
"""
Celery tasks for:
- Daily reminders
- Monthly activity reports
- CSV export (user-triggered)
"""
from __future__ import annotations
import csv
import os
from datetime import datetime, timedelta, timezone
from io import StringIO

from celery.schedules import crontab

from .database import celery, db
from .models import User, Reservation, ParkingLot

# --------------------------
# Utility "senders" (stub)
# Replace with real email/SMS/Chat webhook integrations
# --------------------------

def _send_email(to_email: str, subject: str, html: str):
    # TODO: integrate with real provider (SendGrid/SES/SMTP)
    print(f"[EMAIL] to={to_email} subj={subject}\n{html[:120]}...")

def _send_chat_message(text: str):
    # TODO: integrate Google Chat webhook or Slack webhook
    print(f"[CHAT] {text}")

def _fmt(dt):
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC") if dt else "-"

# --------------------------
# CSV Export
# --------------------------

@celery.task(bind=True)
def export_user_history_csv_task(self, user_id: int) -> str:
    # Query within task context
    rows = (
        Reservation.query.filter_by(user_id=user_id)
        .order_by(Reservation.id.asc())
        .all()
    )
    # Build CSV in memory
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow(["reservation_id", "lot_name", "spot_id", "start", "end", "cost"])
    for r in rows:
        lot = ParkingLot.query.get(r.lot_id)
        writer.writerow([
            r.id,
            lot.prime_location_name if lot else "",
            r.spot_id,
            _fmt(r.parking_timestamp),
            _fmt(r.leaving_timestamp),
            r.parking_cost if r.parking_cost is not None else ""
        ])

    # Persist to a file (per task)
    exports_dir = os.path.abspath(os.path.join(os.getcwd(), "exports"))
    os.makedirs(exports_dir, exist_ok=True)
    filename = f"user_{user_id}_history_{int(datetime.now(timezone.utc).timestamp())}.csv"
    path = os.path.join(exports_dir, filename)
    with open(path, "w", newline="", encoding="utf-8") as f:
        f.write(output.getvalue())

    # Return path as task result (routes will serve it)
    return path

# --------------------------
# Daily Reminders
# --------------------------

@celery.task
def send_daily_reminders_task():
    """
    Send reminders to all users who:
      - registered but have 0 reservations, OR
      - haven't parked in the last N days
    """
    now = datetime.now(timezone.utc)
    lookback_days = 7
    lb = now - timedelta(days=lookback_days)

    users = User.query.filter(User.role == "user", User.is_active == True).all()
    for u in users:
        last = (
            Reservation.query.filter_by(user_id=u.id)
            .order_by(Reservation.parking_timestamp.desc())
            .first()
        )
        should_nudge = (last is None) or (last.parking_timestamp < lb)
        if should_nudge:
            msg = (f"Hi {u.username}, need parking today? "
                   f"Book a spot in the app. (last activity: "
                   f"{_fmt(last.parking_timestamp) if last else '— no history —'})")
            # Choose any one channel (email/chat/SMS)
            if u.email:
                _send_email(u.email, "Parking reminder", f"<p>{msg}</p>")
            _send_chat_message(msg)

# --------------------------
# Monthly Reports
# --------------------------

@celery.task
def send_monthly_reports_task():
    """
    On the 1st day of month:
      - compute prior month’s summary
      - send report to each user via email
    """
    now = datetime.now(timezone.utc)
    # previous month boundaries
    first_this_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    last_month_end = first_this_month - timedelta(seconds=1)
    last_month_start = last_month_end.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    users = User.query.filter(User.role == "user", User.is_active == True).all()
    for u in users:
        # get reservations in last month
        rows = (
            Reservation.query.filter(
                Reservation.user_id == u.id,
                Reservation.parking_timestamp >= last_month_start,
                Reservation.parking_timestamp <= last_month_end,
            ).all()
        )
        total_cost = sum((r.parking_cost or 0.0) for r in rows if r.leaving_timestamp)
        most_used_lot_id = None
        if rows:
            from collections import Counter
            cnt = Counter(r.lot_id for r in rows)
            most_used_lot_id = max(cnt, key=cnt.get)
        most_used_lot_name = (
            ParkingLot.query.get(most_used_lot_id).prime_location_name
            if most_used_lot_id else "-"
        )
        html = f"""
        <h3>Your Parking Report</h3>
        <p>Period: {last_month_start.date()} → {last_month_end.date()}</p>
        <p>Total sessions: {len(rows)}</p>
        <p>Most used lot: {most_used_lot_name}</p>
        <p>Total spent: ₹{round(total_cost, 2)}</p>
        """
        if u.email:
            _send_email(u.email, "Monthly Parking Activity Report", html)

# --------------------------
# Celery Beat Schedule (if you run celery beat)
# --------------------------

# If you launch a celery beat process, this sets up the schedule:
celery.conf.beat_schedule = {
    "daily-reminders-18-00": {
        "task": "backend.tasks.send_daily_reminders_task",
        # Every day at 18:00 IST (13:30 UTC) -> crontab uses server timezone; adjust accordingly.
        "schedule": crontab(hour=18, minute=0),
    },
    "monthly-reports-1st-09-00": {
        "task": "backend.tasks.send_monthly_reports_task",
        "schedule": crontab(hour=9, minute=0, day_of_month="1"),
    },
}
