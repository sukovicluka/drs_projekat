from flask import Flask

from .config import Config
from .extensions import cors, db, jwt, migrate, redis_klijent, socketio


def create_app(config_klasa=Config):
    app = Flask(__name__)
    app.config.from_object(config_klasa)
    # Srpska slova u JSON odgovorima ostaju čitljiva (bez \u kodova)
    app.json.ensure_ascii = False

    # Inicijalizacija ekstenzija
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    redis_klijent.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    socketio.init_app(
        app,
        cors_allowed_origins=app.config["CORS_ORIGINS"],
        async_mode="threading",
    )

    # Modeli moraju biti učitani da bi ih Flask-Migrate video
    from . import models  # noqa: F401

    from .utils.jwt_podesavanja import registruj_jwt_callback_funkcije
    registruj_jwt_callback_funkcije(jwt)

    from .routes import registruj_blueprinte
    registruj_blueprinte(app)

    from .utils.greske import registruj_obradu_gresaka
    registruj_obradu_gresaka(app)

    # Registracija WebSocket događaja
    from .sockets import dogadjaji  # noqa: F401

    return app
