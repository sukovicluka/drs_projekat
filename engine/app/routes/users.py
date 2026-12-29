from flask import Blueprint, request
from flask_jwt_extended import current_user, jwt_required

from ..extensions import db
from ..models import User
from ..services import top_liste
from ..utils.slike import GreskaSlike, posalji_sliku, procitaj_sliku
from ..utils.validacija import greska_lozinke, parsiraj_datum, validiraj_korisnicke_podatke

users_bp = Blueprint("users", __name__)


@users_bp.put("/me")
@jwt_required()
def izmeni_profil():
    """Izmena podataka sopstvenog profila. Uloga se ovde ne menja (menja je samo administrator)."""
    podaci = request.get_json(silent=True) or {}

    greske = validiraj_korisnicke_podatke(podaci, sa_lozinkom=False)
    if greske:
        return {"error": "Podaci nisu ispravni.", "polja": greske}, 400

    email = podaci["email"].strip().lower()
    zauzet = User.query.filter(User.email == email, User.id != current_user.id).first()
    if zauzet:
        return {"error": "Korisnik sa ovim email-om već postoji.", "polja": {"email": "Email je zauzet."}}, 409

    current_user.ime = podaci["ime"].strip()
    current_user.prezime = podaci["prezime"].strip()
    current_user.email = email
    current_user.datum_rodjenja = parsiraj_datum(podaci["datum_rodjenja"])
    current_user.pol = podaci["pol"]
    current_user.drzava = podaci["drzava"].strip()
    current_user.ulica = podaci["ulica"].strip()
    current_user.broj = podaci["broj"].strip()
    db.session.commit()
    # Ime autora se prikazuje u obe top liste
    top_liste.ponisti_sve()

    return {"poruka": "Profil je sačuvan.", "korisnik": current_user.to_dict()}


@users_bp.put("/me/lozinka")
@jwt_required()
def promeni_lozinku():
    podaci = request.get_json(silent=True) or {}
    stara = podaci.get("stara_lozinka") if isinstance(podaci.get("stara_lozinka"), str) else ""
    nova = podaci.get("nova_lozinka")

    greske = {}
    if not stara:
        greske["stara_lozinka"] = "Unesite trenutnu lozinku."
    elif not current_user.proveri_lozinku(stara):
        greske["stara_lozinka"] = "Trenutna lozinka nije tačna."

    greska = greska_lozinke(nova)
    if greska:
        greske["nova_lozinka"] = greska
    elif stara and nova == stara:
        greske["nova_lozinka"] = "Nova lozinka mora se razlikovati od trenutne."

    if greske:
        return {"error": "Lozinka nije promenjena.", "polja": greske}, 400

    current_user.postavi_lozinku(nova)
    db.session.commit()
    return {"poruka": "Lozinka je promenjena."}


@users_bp.put("/me/slika")
@jwt_required()
def postavi_sliku():
    try:
        sadrzaj, tip = procitaj_sliku(request.files.get("slika"))
    except GreskaSlike as greska:
        return {"error": greska.poruka}, 400

    current_user.slika = sadrzaj
    current_user.slika_tip = tip
    db.session.commit()
    top_liste.ponisti_autore()
    return {"poruka": "Slika profila je sačuvana.", "korisnik": current_user.to_dict()}


@users_bp.delete("/me/slika")
@jwt_required()
def obrisi_sliku():
    current_user.slika = None
    current_user.slika_tip = None
    db.session.commit()
    top_liste.ponisti_autore()
    return {"poruka": "Slika profila je uklonjena.", "korisnik": current_user.to_dict()}


@users_bp.get("/<int:korisnik_id>/slika")
def slika_korisnika(korisnik_id):
    # Ruta je javna jer je pregledač učitava preko <img> taga, koji ne šalje JWT zaglavlje
    korisnik = db.session.get(User, korisnik_id)
    if korisnik is None or korisnik.slika is None:
        return {"error": "Slika ne postoji."}, 404
    return posalji_sliku(korisnik.slika, korisnik.slika_tip)
