# celery_config.py

broker_url = "redis://localhost:6379/0"
result_backend = "redis://localhost:6379/1"

# IMPORTANT: correct key name is "timezone" (lowercase)
timezone = "Asia/Kolkata"

# Use local timezone instead of UTC for beat schedules
enable_utc = False

# Retry broker connection on startup
broker_connection_retry_on_startup = True


# Celery Beat schedules
# - Daily reminders in evening
# - Monthly report on 1st day
from celery.schedules import crontab

beat_schedule = {
    "daily-reminders-every-2-min": {
        "task": "application.tasks.send_daily_reminders_task",
        "schedule": crontab(minute="*/2"),
    },
	"monthly-reports-1st-09-00": {
		"task": "application.tasks.send_monthly_reports_task",
		"schedule": crontab(day_of_month="1", hour=9, minute=0),
	},
}
