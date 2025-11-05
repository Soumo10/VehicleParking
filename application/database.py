# application/database.py
import importlib
try:
    _flask_sqlalchemy = importlib.import_module("flask_sqlalchemy")
    SQLAlchemy = getattr(_flask_sqlalchemy, "SQLAlchemy")
except ImportError as e:
    raise ImportError("Missing dependency 'Flask-SQLAlchemy'. Install with: pip install Flask-SQLAlchemy") from e

try:
    _flask_jwt_extended = importlib.import_module("flask_jwt_extended")
    JWTManager = getattr(_flask_jwt_extended, "JWTManager")
except ImportError as e:
    raise ImportError("Missing dependency 'Flask-JWT-Extended'. Install with: pip install Flask-JWT-Extended") from e

try:
    _celery_mod = importlib.import_module("celery")
    Celery = getattr(_celery_mod, "Celery")
except ImportError as e:
    raise ImportError("Missing dependency 'celery'. Install with: pip install celery") from e

try:
    _redis_mod = importlib.import_module("redis")
    redis = _redis_mod
except ImportError as e:
    raise ImportError("Missing dependency 'redis'. Install with: pip install redis") from e
db = SQLAlchemy()
jwt = JWTManager()

# Redis client
redis_client = redis.Redis(host="localhost", port=6379, db=0)

# Celery app (global instance)
celery = Celery(
    __name__,
    broker="redis://localhost:6379/0",
    backend="redis://localhost:6379/0"
)

def init_celery(app=None):
    """
    Initialize celery with Flask app config.
    """
    if app:
        celery.conf.update(app.config)
    return celery