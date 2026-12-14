from flask import Blueprint, request
from flask_jwt_extended import create_access_token, current_user, get_jwt, jwt_required

from ..extensions import db
from ..models import Uloga, User
from ..services import crna_lista_tokena, zastita_prijave
from ..utils.validacija import parsiraj_datum, validiraj_korisnicke_podatke

auth_bp = Blueprint("auth", __name__)


def _poruka_blokade(sekundi):
    minuta = max(1, (sekundi + 59) // 60)
    return f"Previše neuspešnih pokušaja prijave. Pokušajte ponovo za {minuta} min."


@auth_bp.post("/register")
def registracija():
    podaci = request.get_json(silent=True) or {}

    greske = validiraj_korisnicke_podatke(podaci)
    if greske:
        return {"error": "Podaci nisu ispravni.", "polja": greske}, 400

    email = podaci["email"].strip().lower()
    if User.query.filter_by(email=email).first():
        return {"error": "Korisnik sa ovim email-om već postoji.", "polja": {"email": "Email je zauzet."}}, 409

    korisnik = User(
        ime=podaci["ime"].strip(),
        prezime=podaci["prezime"].strip(),
        email=email,
        datum_rodjenja=parsiraj_datum(podaci["datum_rodjenja"]),
        pol=podaci["pol"],
        drzava=podaci["drzava"].strip(),
        ulica=podaci["ulica"].strip(),
        broj=podaci["broj"].strip(),
        uloga=Uloga.RIBOLOVAC,
    )
    korisnik.postavi_lozinku(podaci["lozinka"])
    db.session.add(korisnik)
    db.session.commit()

    return {"poruka": "Registracija je uspešna.", "korisnik": korisnik.to_dict()}, 201


@auth_bp.post("/login")
def prijava():
    podaci = request.get_json(silent=True) or {}
    email = podaci.get("email").strip().lower() if isinstance(podaci.get("email"), str) else ""
    lozinka = podaci.get("lozinka") if isinstance(podaci.get("lozinka"), str) else ""

    if not email or not lozinka:
        return {"error": "Email i lozinka su obavezni."}, 400

    # Provera da li je pristup privremeno blokiran
    preostalo = zastita_prijave.preostalo_blokade(email)
    if preostalo:
        return {"error": _poruka_blokade(preostalo)}, 429

    korisnik = User.query.filter_by(email=email).first()
    if korisnik is None or not korisnik.proveri_lozinku(lozinka):
        preostalo_pokusaja = zastita_prijave.zabelezi_neuspeh(email)
        if preostalo_pokusaja == 0:
            return {"error": _poruka_blokade(zastita_prijave.preostalo_blokade(email))}, 429
        return {
            "error": f"Pogrešan email ili lozinka. Preostalo pokušaja: {preostalo_pokusaja}.",
            "preostalo_pokusaja": preostalo_pokusaja,
        }, 401

    zastita_prijave.resetuj(email)
    token = create_access_token(identity=str(korisnik.id), additional_claims={"uloga": korisnik.uloga})
    return {"token": token, "korisnik": korisnik.to_dict()}


@auth_bp.post("/logout")
@jwt_required()
def odjava():
    podaci = get_jwt()
    crna_lista_tokena.dodaj(podaci["jti"], podaci["exp"])
    return {"poruka": "Uspešno ste se odjavili."}


@auth_bp.get("/me")
@jwt_required()
def trenutni_korisnik():
    return {"korisnik": current_user.to_dict()}
