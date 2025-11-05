import os
from datetime import timedelta  # Add this import

# Use a base directory to make file paths reliable and OS-agnostic
basedir = os.path.abspath(os.path.dirname(__file__))

class Config:
    """
    Base configuration class. Contains default settings and settings
    common to all environments.
    """
    # --- Basic App Settings ---
    DEBUG = False
    
    # --- Security Settings ---
    # It's crucial that this is a long, random, and secret string.
    # We load it from an environment variable for security, with a default for local development.
    SECRET_KEY = os.environ.get('SECRET_KEY', 'a-very-secret-default-key-for-dev-only')
    
    # --- Database Settings ---
    # This setting is deprecated and should be False to avoid unnecessary overhead.
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # --- Default Admin Credentials ---
    # Load from environment variables for flexibility, with hardcoded defaults as a fallback.
    DEFAULT_ADMIN_USERNAME = os.environ.get('ADMIN_USER', 'Soumo')
    DEFAULT_ADMIN_PASSWORD = os.environ.get('ADMIN_PASS', '12345')
    DEFAULT_ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'soumo123@gmail.com')

    # --- JWT Settings ---
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-jwt-secret-key-change-in-production')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=12)  # FIXED: Set proper expiration
    # Optional: Add these for better JWT security
    JWT_ALGORITHM = 'HS256'
    JWT_TOKEN_LOCATION = ['headers']
    JWT_HEADER_NAME = 'Authorization'
    JWT_HEADER_TYPE = 'Bearer'


class LocalDevelopmentConfig(Config):
    """
    Configuration for local development. Inherits from the base Config.
    """
    DEBUG = True
    
    # Use a simple SQLite database for easy setup during development.
    SQLALCHEMY_DATABASE_URI = 'sqlite:///VehicleParking.sqlite3'


class ProductionConfig(Config):
    """
    Configuration for production. Inherits from the base Config.
    """
    # In a production environment, you would use a more robust database like PostgreSQL
    # and load its connection string from an environment variable.
    # For example:
    # SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL')
    
    # Ensure DEBUG is explicitly False in production.
    DEBUG = False