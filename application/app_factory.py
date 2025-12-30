import os

from flask import Flask, render_template

from .celery_init import celery_init_app
from .config import LocalDevelopmentConfig
from .database import db, jwt
from .models import ensure_admin


def create_app(config_object=LocalDevelopmentConfig):
    """Create and configure the Flask application."""
    app = Flask(
        __name__,
        instance_relative_config=True,
        static_folder="../static",
        template_folder="../templates",
    )

    # --- 1. Load Configuration ---
    app.config.from_object(config_object)

    # --- 2. Initialize Extensions ---
    db.init_app(app)
    jwt.init_app(app)

    # Celery (with Flask app-context tasks)
    celery_init_app(app)

    # --- 3. Register Blueprints ---
    from .routes import api

    app.register_blueprint(api, url_prefix="/api")

    # --- 4. Setup Tasks (Database & Admin User) ---
    with app.app_context():
        db.create_all()
        ensure_admin(
            username=app.config["DEFAULT_ADMIN_USERNAME"],
            password=app.config["DEFAULT_ADMIN_PASSWORD"],
            email=app.config["DEFAULT_ADMIN_EMAIL"],
        )

        # Ensure instance exports dir exists (used by CSV export task)
        try:
            exports_dir = os.path.join(app.instance_path, "exports")
            os.makedirs(exports_dir, exist_ok=True)
        except Exception:
            pass

    # --- 5. Frontend Route ---
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def catch_all(path):
        return render_template("index.html")

    return app
