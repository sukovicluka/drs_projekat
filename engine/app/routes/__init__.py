from .admin import admin_bp
from .auth import auth_bp
from .health import health_bp
from .role_requests import role_requests_bp


def registruj_blueprinte(app):
    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(role_requests_bp, url_prefix="/api/role-requests")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
