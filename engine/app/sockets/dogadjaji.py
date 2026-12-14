"""WebSocket događaji.

Klijent se povezuje sa JWT tokenom: io(URL, { auth: { token } }).
Svaki korisnik ulazi u sobu "korisnik_<id>", a administratori i u sobu "admin".
"""
from flask_jwt_extended import decode_token
from flask_socketio import join_room

from ..extensions import db, socketio
from ..models import Uloga, User
from ..services import crna_lista_tokena


@socketio.on("connect")
def povezivanje(auth):
    token = (auth or {}).get("token")
    if not token:
        return False

    try:
        podaci = decode_token(token)
    except Exception:
        return False

    if crna_lista_tokena.je_na_crnoj_listi(podaci["jti"]):
        return False

    korisnik = db.session.get(User, int(podaci["sub"]))
    if korisnik is None:
        return False

    join_room(f"korisnik_{korisnik.id}")
    if korisnik.uloga == Uloga.ADMIN:
        join_room("admin")
    return True
