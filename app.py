# app.py
from application.app_factory import create_app
from application.config import LocalDevelopmentConfig

# --- 6. Create and Run the App ---
# Create the app instance using the factory
app = create_app(LocalDevelopmentConfig)

# This block ensures the server only runs when the script is executed directly
# (i.e., `python app.py`)
if __name__ == "__main__":
    # app.run() starts the Flask development server
    # debug=True enables auto-reloading and an interactive debugger in the browser
    app.run(debug=True)