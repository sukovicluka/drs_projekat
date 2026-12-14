import redis
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_socketio import SocketIO
from flask_sqlalchemy import SQLAlchemy


class RedisKlijent:
    """Omotač oko redis klijenta koji se inicijalizuje tek kada se napravi aplikacija."""

    def __init__(self):
        self._klijent = None

    def init_app(self, app):
        self._klijent = redis.Redis.from_url(app.config["REDIS_URL"], decode_responses=True)

    def __getattr__(self, naziv):
        if self._klijent is None:
            raise RuntimeError("Redis klijent nije inicijalizovan.")
        return getattr(self._klijent, naziv)


db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()
socketio = SocketIO()
redis_klijent = RedisKlijent()
