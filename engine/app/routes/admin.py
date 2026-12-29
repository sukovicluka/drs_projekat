from flask import Blueprint, request
from flask_jwt_extended import current_user

from ..extensions import db
from ..models import RoleRequest, StatusZahteva, Uloga, User
from ..services import top_liste
from ..services.zahtevi_za_ulogu import GreskaZahteva, obradi_zahtev
from ..utils.dekoratori import role_required

admin_bp = Blueprint("admin", __name__)


@admin_bp.get("/users")
@role_required(Uloga.ADMIN)
def lista_korisnika():
    korisnici = User.query.order_by(User.datum_registracije.desc()).all()
    return {"korisnici": [k.to_dict() for k in korisnici]}


@admin_bp.delete("/users/<int:korisnik_id>")
@role_required(Uloga.ADMIN)
def obrisi_korisnika(korisnik_id):
    korisnik = db.session.get(User, korisnik_id)
    if korisnik is None:
        return {"error": "Korisnik ne postoji."}, 404
    if korisnik.id == current_user.id:
        return {"error": "Ne možete obrisati sopstveni nalog."}, 400

    db.session.delete(korisnik)
    db.session.commit()
    # Sa korisnikom se brišu i njegove lokacije, ocene i omiljene
    top_liste.ponisti_sve()
    return {"poruka": "Korisnički nalog je obrisan."}


@admin_bp.get("/role-requests")
@role_required(Uloga.ADMIN)
def lista_zahteva():
    upit = RoleRequest.query
    status = request.args.get("status")
    if status:
        if status not in (StatusZahteva.NA_CEKANJU, StatusZahteva.ODOBREN, StatusZahteva.ODBIJEN):
            return {"error": "Nepoznat status zahteva."}, 400
        upit = upit.filter_by(status=status)
    zahtevi = upit.order_by(RoleRequest.datum_kreiranja.desc(), RoleRequest.id.desc()).all()
    return {"zahtevi": [z.to_dict() for z in zahtevi]}


@admin_bp.put("/role-requests/<int:zahtev_id>")
@role_required(Uloga.ADMIN)
def odluci_o_zahtevu(zahtev_id):
    zahtev = db.session.get(RoleRequest, zahtev_id)
    if zahtev is None:
        return {"error": "Zahtev ne postoji."}, 404

    podaci = request.get_json(silent=True) or {}
    try:
        obradi_zahtev(zahtev, podaci.get("odluka"), podaci.get("razlog"))
    except GreskaZahteva as greska:
        return {"error": greska.poruka}, greska.status
    return {"poruka": "Odluka je sačuvana, korisnik je obavešten imejlom.", "zahtev": zahtev.to_dict()}
