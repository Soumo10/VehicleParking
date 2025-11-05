# app.py
import os
from flask import Flask, render_template

# --- Local Application Imports ---
# Import extensions and blueprints from your 'application' package
from application.database import db, jwt
from application.routes import api
from application.models import ensure_admin
from application.config import LocalDevelopmentConfig # Use this for local testing

# If you have a Celery setup, you would import its initializer here
# from application.celery_init import init_celery

def create_app(config_object=LocalDevelopmentConfig):
    """
    Application Factory: Creates and configures the Flask application.
    This pattern is great for managing different environments (dev, prod, test).
    """
    app = Flask(__name__, instance_relative_config=True, static_folder="static", template_folder="templates")

    # --- 1. Load Configuration ---
    # Load all settings from the specified config object
    app.config.from_object(config_object)

    # --- 2. Initialize Extensions ---
    # Bind extensions like the database and JWT to the Flask app
    db.init_app(app)
    jwt.init_app(app)
    # init_celery(app) # Uncomment if you have Celery

    # --- 3. Register Blueprints ---
    # Register the API routes. All routes in routes.py will be prefixed with /api
    app.register_blueprint(api, url_prefix="/api")

    # --- 4. Setup Tasks (Database & Admin User) ---
    # Use app_context to safely interact with the application configuration and database
    with app.app_context():
        # Create all database tables if they don't exist
        db.create_all()
        
        # Ensure the default admin user exists on startup
        ensure_admin(
            username=app.config["DEFAULT_ADMIN_USERNAME"],
            password=app.config["DEFAULT_ADMIN_PASSWORD"],
            email=app.config["DEFAULT_ADMIN_EMAIL"]
        )

    # --- 5. Frontend Route ---
    # This single "catch-all" route handles serving your Vue.js application.
    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def catch_all(path):
        """
        Serves the index.html file for any non-API request.
        This allows the Vue Router on the frontend to handle its own routes.
        """
        return render_template("index.html")

    return app

# --- 6. Create and Run the App ---
# Create the app instance using the factory
app = create_app()

# This block ensures the server only runs when the script is executed directly
# (i.e., `python app.py`)
if __name__ == "__main__":
    # app.run() starts the Flask development server
    # debug=True enables auto-reloading and an interactive debugger in the browser
    app.run(debug=True)