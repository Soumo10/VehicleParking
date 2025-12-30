Vehicle Parking Management System

A full-stack Smart Vehicle Parking System built using Flask, Vue.js, SQLAlchemy, Redis, and Celery, supporting real-time parking management, role-based authentication, background jobs, scheduled email notifications, and CSV exports.

🧱 Tech Stack

Frontend: HTML, CSS, JavaScript, Vue.js, Bootstrap, Chart.js
Backend: Flask (REST API), SQLAlchemy ORM
Authentication: JWT (JSON Web Tokens)
Database: SQLite (default, easily replaceable)
Async Jobs: Celery
Scheduler: Celery Beat
Broker / Cache: Redis
Email: Flask-Mail (SMTP Debug for local testing)

One-Time Setup

From the project root:

1️⃣ Create virtual environment
python -m venv .venv

2️⃣ Activate virtual environment (Windows)
.venv\Scripts\activate

3️⃣ Install dependencies
pip install -r requirements.txt

🔴 Running Redis (REQUIRED)

Redis is used for:

Celery message broker

Celery result backend

Optional caching

Start Redis (Windows)
cd C:\Users\soumy\Downloads\Redis-x64-5.0.14.1
redis-server.exe


You should see:

Ready to accept connections

📧 SMTP Email Setup (Local Testing)

For local testing, emails are printed to terminal, not actually sent.

Start SMTP debug server
bash start_smtp_debug.sh


Defaults:

Host: localhost

Port: 1025

No password required

Used for:

Daily reminder emails

Monthly report emails

CSV export notification emails

🚀 Running the Application (ALL SERVICES)

You must run 4 services in separate terminals.

🟢 Terminal 1 — Redis
redis-server.exe

🟢 Terminal 2 — Flask Backend
cd VehicleParking
.venv\Scripts\activate
python app.py


Runs at:

http://127.0.0.1:5000


This serves:

REST APIs

Vue SPA frontend

🟢 Terminal 3 — Celery Worker (Windows-Safe)

Handles:

CSV export

Email sending

Background tasks

⚠️ Important (Windows): Use -P solo

cd VehicleParking
.venv\Scripts\activate
celery -A celery_worker.celery worker -l info -P solo

🟢 Terminal 4 — Celery Beat (Scheduler)

Handles:

Daily reminders

Monthly reports

cd VehicleParking
.venv\Scripts\activate
celery -A celery_worker.celery beat -l info --schedule celerybeat-schedule


If beat fails:

del celerybeat-schedule
del celerybeat-schedule.db


Then restart beat.

⏰ Scheduled Jobs Configuration

Defined in celery_config.py

Daily Reminder (Testing Mode – Every 2 Minutes)
crontab(minute="*/2")

Monthly Report (1st of Month at 9 AM IST)
crontab(day_of_month="1", hour=9, minute=0)


Timezone:

timezone = "Asia/Kolkata"
enable_utc = False

🧪 How to Verify Everything Works
✅ 1. Verify Celery Worker

Look for:

[tasks]
  . application.tasks.send_daily_reminders_task
  . application.tasks.send_monthly_reports_task

✅ 2. Verify Daily Email Job

Every 2 minutes, you should see:

Celery Beat

Scheduler: Sending due task daily-reminders-every-2-min


Celery Worker

Task send_daily_reminders_task succeeded


SMTP Debug Terminal

Email content printed

✅ 3. Verify Monthly Job (Manual Trigger)
celery -A celery_worker.celery call application.tasks.send_monthly_reports_task

✅ 4. Verify CSV Export (End-to-End)

Open browser → http://127.0.0.1:5000

Login as user

Click Export CSV

Watch Celery worker logs

Check:

instance/exports/


CSV file present → ✅ Working



<!-- # VehicleParking

This project uses:
- Flask (API) + SQLite
- Redis (cache + Celery broker/results)
- Celery worker (async jobs) + Celery beat (scheduled jobs)
- SMTP (for emails). For local demo, use the provided SMTP debug server.

## Prerequisites

- `python3` installed
- Redis installed (`redis-server`, `redis-cli`)

On macOS (Homebrew): `brew install redis`

## One-time setup

From the project root:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Running the app (local demo)

You will usually run 3–4 processes (in separate terminals).

### Terminal A — Redis (required)

```bash
redis-server --port 6379
```

Verify Redis is up (in any terminal):

```bash
redis-cli ping
```

Expected output: `PONG`

### Terminal B — SMTP debug server (optional but recommended)

If you want emails to work locally (reminders/reports/CSV export), start the debug SMTP server.
It prints outgoing emails to the terminal.

```bash
source .venv/bin/activate
bash start_smtp_debug.sh
```

Defaults (see application/mail.py):
- SMTP host: `localhost`
- SMTP port: `1025`

## Configuring email (SMTP) properly

The app sends emails for:
- Daily reminders
- Monthly activity reports
- CSV export completion (attachment)

Email settings are controlled via environment variables (see application/mail.py).

### SMTP environment variables

- `SMTP_SERVER_HOST` (default: `localhost`)
- `SMTP_SERVER_PORT` (default: `1025`)
- `SENDER_ADDRESS` (default: `parkingapp@donotreply.in`)
- `SENDER_PASSWORD` (default: empty)
- `SMTP_USE_TLS` (STARTTLS, typical for port 587): `0/1`
- `SMTP_USE_SSL` (implicit TLS, typical for port 465): `0/1`

Important:
- The local SMTP debug server does NOT require a password. Leave `SENDER_PASSWORD` empty.
- For real SMTP providers you will usually need TLS/SSL and valid credentials.

### Option A (recommended for demos): local SMTP debug

Terminal B:

```bash
source .venv/bin/activate
bash start_smtp_debug.sh
```

No extra configuration needed.

### Option B: real SMTP provider

Set environment variables before starting Flask/Celery.

Example (STARTTLS on port 587):

```bash
export SMTP_SERVER_HOST="smtp.yourprovider.com"
export SMTP_SERVER_PORT="587"
export SMTP_USE_TLS="1"
export SMTP_USE_SSL="0"
export SENDER_ADDRESS="your_email@domain.com"
export SENDER_PASSWORD="your_password_or_app_password"
```

Example (implicit SSL on port 465):

```bash
export SMTP_SERVER_HOST="smtp.yourprovider.com"
export SMTP_SERVER_PORT="465"
export SMTP_USE_TLS="0"
export SMTP_USE_SSL="1"
export SENDER_ADDRESS="your_email@domain.com"
export SENDER_PASSWORD="your_password_or_app_password"
```

Notes:
- If you use Gmail, you typically must use an “App Password” (requires 2FA) instead of your normal password.
- Never commit real SMTP passwords to Git. Use environment variables locally.

### Terminal C — Flask API

```bash
source .venv/bin/activate
python3 app.py
```

App will run at: `http://127.0.0.1:5000`

### Terminal D — Celery worker (required for async jobs)

Use a unique worker name (`-n`) to avoid “DuplicateNodenameWarning”.

```bash
source .venv/bin/activate
celery -A celery_worker.celery worker -l info -n worker1@%h
```

### Terminal E — Celery beat (required for scheduled jobs)

```bash
source .venv/bin/activate
celery -A celery_worker.celery beat -l info --schedule celerybeat-schedule
```

If Celery beat errors due to an old schedule DB, delete it and re-run:

```bash
rm -f celerybeat-schedule celerybeat-schedule.db
```

## Backend jobs (what runs where)

### 1) Daily reminders (scheduled)

- Task: `application.tasks.send_daily_reminders_task`
- Scheduler: Celery beat
- Config: celery_config.py

By default it runs daily at 19:00 (Asia/Kolkata).

Environment options:
- `REMINDER_LOOKBACK_DAYS` (default: 7)
- `REMINDER_NEW_LOT_HOURS` (default: 24)
- Optional Google Chat webhook: set `GOOGLE_CHAT_WEBHOOK_URL`

### 2) Monthly activity report (scheduled)

- Task: `application.tasks.send_monthly_reports_task`
- Scheduler: Celery beat
- Config: celery_config.py

By default it runs on the 1st day of every month at 09:00 (Asia/Kolkata).

### 3) CSV export (user-triggered async job)

- Task: `application.tasks.export_user_history_csv_task`
- Triggered by the user dashboard button “Export CSV”
- Runs on: Celery worker
- Output files stored in: `instance/exports/`

API endpoints used by the UI:
- Trigger: `POST /api/jobs/export-csv`
- Status: `GET /api/jobs/status/<task_id>`
- Download: `GET /api/jobs/download/<task_id>`

## Quick verification checklist

1) Start Redis + Flask + Celery worker (and SMTP debug if you want emails).
2) Open `http://127.0.0.1:5000`
3) Register a user → login
4) Click “Export CSV” on the user dashboard → wait for “Ready” → Download
	- Confirm a file appears under `instance/exports/`

## Manually running the scheduled tasks (optional)

If you don’t want to wait for the schedule, you can run tasks manually (requires Redis + worker):

```bash
source .venv/bin/activate
celery -A celery_worker.celery call application.tasks.send_daily_reminders_task
celery -A celery_worker.celery call application.tasks.send_monthly_reports_task
``` -->