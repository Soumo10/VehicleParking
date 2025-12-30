"""Celery entrypoint.

Run worker:
  celery -A celery_worker.celery worker -l info

Run beat:
  celery -A celery_worker.celery beat -l info

(You can run both in separate terminals.)
"""

from application.app_factory import create_app
from application.config import LocalDevelopmentConfig

# Create Flask app (also initializes Celery and registers tasks)
flask_app = create_app(LocalDevelopmentConfig)

# Expose Celery app for the CLI
celery = flask_app.extensions["celery"]

# Ensure tasks are imported/registered
import application.tasks  # noqa: F401
