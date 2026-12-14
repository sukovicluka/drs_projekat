from flask import Blueprint
from flask_jwt_extended import current_user, jwt_required

from ..models import RoleRequest, Uloga
from ..services.zahtevi_za_ulogu import GreskaZahteva, kreiraj_zahtev
from ..utils.dekoratori import role_required

role_requests_bp = Blueprint("role_requests", __name__)


@role_requests_bp.post("")
@role_required(Uloga.RIBOLOVAC)
def posalji_zahtev():
    try:
        zahtev = kreiraj_zahtev(current_user)
    except GreskaZahteva as greska:
        return {"error": greska.poruka}, greska.status
    return {"poruka": "Zahtev je poslat administratoru.", "zahtev": zahtev.to_dict()}, 201


@role_requests_bp.get("/moj")
@jwt_required()
def moj_poslednji_zahtev():
    zahtev = (
        RoleRequest.query.filter_by(korisnik_id=current_user.id)
        .order_by(RoleRequest.datum_kreiranja.desc(), RoleRequest.id.desc())
        .first()
    )
    return {"zahtev": zahtev.to_dict() if zahtev else None}
