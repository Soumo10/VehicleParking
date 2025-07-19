class config():
    DEBUG = False
    SQLALCHEMY_TRACK_MODIFICATIONS = True

class LocalDevelopmentConfig(config):
    #congifuration
    SQLALCHEMY_DATABASE_URI = 'sqlite:///VehicleParking.sqlite3'
    DEBUG = True

    #Config for Security
    SECRET_KEY = 'secret'
    SECURITY_PASSWORD_HASH = 'bcrypt'
    SECURITY_PASSWORD_SALT = 'your_secure_random_salt'
    SECURITY_TOKEN_AUTHENTICATION_HEADER = 'Authentication token'
    WTF_CSRF_ENABLED = False
    SECURITY_TOKEN_AUTHENTICATION_HEADER = "Authentication-Token"