import json

from flask import Blueprint, current_app, request
from flask_jwt_extended import current_user, jwt_required
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload, undefer

from ..extensions import db
from ..models import Comment, Favorite, FishSpecies, Location, Rating, Tag, Uloga
from ..services import top_liste
from ..services.prognoza import prognoza_za_lokaciju
from ..workers.ocena_worker import izracunaj_ocene
from ..services.lokacije import (
    primeni_podatke,
    statistika_lokacija,
    validiraj_komentar,
    validiraj_lokaciju,
)
from ..utils.dekoratori import role_required
from ..utils.slike import GreskaSlike, posalji_sliku, procitaj_sliku

locations_bp = Blueprint("locations", __name__)

# Ocenjivanje, omiljene i komentari su namenjeni ribolovcima i autorima (ne administratoru)
KORISNICI_PLATFORME = (Uloga.RIBOLOVAC, Uloga.AUTOR)


def _ucitaj_lokaciju(lokacija_id):
    lokacija = db.session.get(Location, lokacija_id)
    if lokacija is None:
        return None, ({"error": "Lokacija ne postoji."}, 404)
    return lokacija, None


def _podaci_iz_forme():
    """Lokacija se šalje kao multipart forma: polje 'podaci' (JSON) i fajl 'slika'."""
    try:
        podaci = json.loads(request.form.get("podaci", ""))
    except ValueError:
        return None
    return podaci if isinstance(podaci, dict) else None


def _detalji(lokacija):
    podaci = lokacija.to_dict_detalji(statistika_lokacija([lokacija.id])[lokacija.id])
    ocena = Rating.query.filter_by(korisnik_id=current_user.id, lokacija_id=lokacija.id).first()
    podaci["moja_ocena"] = ocena.ocena if ocena else None
    podaci["omiljena"] = db.session.get(Favorite, (current_user.id, lokacija.id)) is not None
    podaci["moze_da_menja"] = lokacija.autor_id == current_user.id
    return podaci


@locations_bp.get("/sifarnici")
@jwt_required()
def sifarnici():
    """Vrste ribe i oznake za formu lokacije."""
    return {
        "vrste": [v.to_dict() for v in FishSpecies.query.order_by(FishSpecies.naziv).all()],
        "oznake": [o.to_dict() for o in Tag.query.order_by(Tag.id).all()],
    }


@locations_bp.get("")
@jwt_required()
def lista_lokacija():
    upit = Location.query.options(
        selectinload(Location.vrste), selectinload(Location.oznake), selectinload(Location.autor)
    )

    # ?omiljene=1 vraća samo lokacije iz liste omiljenih prijavljenog korisnika
    if request.args.get("omiljene") == "1":
        upit = upit.join(Favorite, Favorite.lokacija_id == Location.id).filter(
            Favorite.korisnik_id == current_user.id
        )
    autor_id = request.args.get("autor_id", type=int)
    if autor_id is not None:
        upit = upit.filter(Location.autor_id == autor_id)

    lokacije = upit.order_by(Location.datum_kreiranja.desc(), Location.id.desc()).all()
    statistika = statistika_lokacija([l.id for l in lokacije])
    moje_omiljene = {
        f.lokacija_id for f in Favorite.query.filter_by(korisnik_id=current_user.id).all()
    }

    rezultat = []
    for lokacija in lokacije:
        podaci = lokacija.to_dict(statistika[lokacija.id])
        podaci["omiljena"] = lokacija.id in moje_omiljene
        rezultat.append(podaci)
    return {"lokacije": rezultat}


@locations_bp.get("/<int:lokacija_id>")
@jwt_required()
def detalji_lokacije(lokacija_id):
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska
    return {"lokacija": _detalji(lokacija)}


@locations_bp.get("/<int:lokacija_id>/prognoza")
@jwt_required()
def prognoza_lokacije(lokacija_id):
    """Prognoza za lokaciju sa ocenom povoljnosti po danu.

    Odgovor je uvek 200 (osim za nepostojeću lokaciju): kada prognoza nije dostupna,
    polje "dostupna" je false i postoji napomena, pa klijent prikazuje poruku, a ostatak stranice radi.
    """
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska

    podaci = prognoza_za_lokaciju(lokacija)
    if podaci["dani"]:
        try:
            podaci["dani"] = izracunaj_ocene(podaci["dani"])
        except Exception as g:
            # Prognoza se prikazuje i kada izračunavanje ocene ne uspe
            current_app.logger.exception("Ocena povoljnosti nije izračunata: %s", g)
            podaci["dani"] = [{**d, "ocena": None, "kategorija": None, "preporuka": None} for d in podaci["dani"]]
    return {"prognoza": podaci}


@locations_bp.post("")
@role_required(Uloga.AUTOR)
def kreiraj_lokaciju():
    podaci = _podaci_iz_forme()
    if podaci is None:
        return {"error": "Neispravan format zahteva."}, 400

    ocisceno, greske = validiraj_lokaciju(podaci)
    slika = tip = None
    try:
        slika, tip = procitaj_sliku(request.files.get("slika"))
    except GreskaSlike as g:
        # Slika lokacije je obavezna pri kreiranju
        greske["slika"] = "Slika lokacije je obavezna." if "nije poslata" in g.poruka else g.poruka
    if greske:
        return {"error": "Podaci nisu ispravni.", "polja": greske}, 400

    lokacija = Location(autor_id=current_user.id, slika=slika, slika_tip=tip)
    primeni_podatke(lokacija, ocisceno)
    db.session.add(lokacija)
    db.session.commit()
    top_liste.ponisti_sve()
    return {"poruka": "Lokacija je objavljena.", "lokacija": _detalji(lokacija)}, 201


@locations_bp.put("/<int:lokacija_id>")
@role_required(Uloga.AUTOR)
def izmeni_lokaciju(lokacija_id):
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska
    if lokacija.autor_id != current_user.id:
        return {"error": "Lokaciju može da izmeni samo njen autor."}, 403

    podaci = _podaci_iz_forme()
    if podaci is None:
        return {"error": "Neispravan format zahteva."}, 400

    ocisceno, greske = validiraj_lokaciju(podaci)
    # Pri izmeni je nova slika opciona; ako nije poslata, ostaje postojeća
    nova_slika = None
    fajl = request.files.get("slika")
    if fajl is not None and fajl.filename:
        try:
            nova_slika = procitaj_sliku(fajl)
        except GreskaSlike as g:
            greske["slika"] = g.poruka
    if greske:
        return {"error": "Podaci nisu ispravni.", "polja": greske}, 400

    primeni_podatke(lokacija, ocisceno)
    if nova_slika:
        lokacija.slika, lokacija.slika_tip = nova_slika
    db.session.commit()
    top_liste.ponisti_sve()
    return {"poruka": "Izmene su sačuvane.", "lokacija": _detalji(lokacija)}


@locations_bp.delete("/<int:lokacija_id>")
@role_required(Uloga.AUTOR)
def obrisi_lokaciju(lokacija_id):
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska
    if lokacija.autor_id != current_user.id:
        return {"error": "Lokaciju može da obriše samo njen autor."}, 403

    db.session.delete(lokacija)
    db.session.commit()
    top_liste.ponisti_sve()
    return {"poruka": "Lokacija je obrisana."}


@locations_bp.get("/<int:lokacija_id>/slika")
def slika_lokacije(lokacija_id):
    # Javna ruta jer je pregledač učitava preko <img> taga, koji ne šalje JWT zaglavlje
    lokacija = Location.query.options(undefer(Location.slika)).filter_by(id=lokacija_id).first()
    if lokacija is None:
        return {"error": "Slika ne postoji."}, 404
    return posalji_sliku(lokacija.slika, lokacija.slika_tip)


@locations_bp.put("/<int:lokacija_id>/ocena")
@role_required(*KORISNICI_PLATFORME)
def oceni_lokaciju(lokacija_id):
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska
    # Lokaciju ocenjuju ostali korisnici, autor ne ocenjuje sopstvenu lokaciju
    if lokacija.autor_id == current_user.id:
        return {"error": "Ne možete oceniti sopstvenu lokaciju."}, 403

    vrednost = (request.get_json(silent=True) or {}).get("ocena")
    if isinstance(vrednost, bool) or not isinstance(vrednost, int) or not 1 <= vrednost <= 5:
        return {"error": "Ocena mora biti ceo broj od 1 do 5.", "polja": {"ocena": "Izaberite ocenu od 1 do 5."}}, 400

    # Jedna ocena po korisniku: ako ocena već postoji, menja se
    ocena = Rating.query.filter_by(korisnik_id=current_user.id, lokacija_id=lokacija.id).first()
    if ocena:
        ocena.ocena = vrednost
    else:
        db.session.add(Rating(korisnik_id=current_user.id, lokacija_id=lokacija.id, ocena=vrednost))
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return {"error": "Ocena je već zabeležena, pokušajte ponovo."}, 409
    top_liste.ponisti_sve()

    return {"poruka": "Ocena je sačuvana.", "lokacija": _detalji(lokacija)}


@locations_bp.post("/<int:lokacija_id>/omiljene")
@role_required(*KORISNICI_PLATFORME)
def dodaj_u_omiljene(lokacija_id):
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska
    if db.session.get(Favorite, (current_user.id, lokacija.id)) is None:
        db.session.add(Favorite(korisnik_id=current_user.id, lokacija_id=lokacija.id))
        try:
            db.session.commit()
        except IntegrityError:
            # Istovremeni dupli zahtev: lokacija je već u omiljenima
            db.session.rollback()
        # Broj omiljenih utiče samo na listu lokacija, ne i na ocene autora
        top_liste.ponisti_lokacije()
    return {"poruka": "Lokacija je dodata u omiljene.", "lokacija": _detalji(lokacija)}


@locations_bp.delete("/<int:lokacija_id>/omiljene")
@role_required(*KORISNICI_PLATFORME)
def ukloni_iz_omiljenih(lokacija_id):
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska
    omiljena = db.session.get(Favorite, (current_user.id, lokacija.id))
    if omiljena:
        db.session.delete(omiljena)
        db.session.commit()
        top_liste.ponisti_lokacije()
    return {"poruka": "Lokacija je uklonjena iz omiljenih.", "lokacija": _detalji(lokacija)}


@locations_bp.get("/<int:lokacija_id>/komentari")
@jwt_required()
def komentari_lokacije(lokacija_id):
    _, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska
    komentari = (
        Comment.query.options(selectinload(Comment.korisnik))
        .filter_by(lokacija_id=lokacija_id)
        .order_by(Comment.datum.desc(), Comment.id.desc())
        .all()
    )
    return {"komentari": [k.to_dict() for k in komentari]}


@locations_bp.post("/<int:lokacija_id>/komentari")
@role_required(*KORISNICI_PLATFORME)
def ostavi_komentar(lokacija_id):
    lokacija, greska = _ucitaj_lokaciju(lokacija_id)
    if greska:
        return greska

    podaci, greske = validiraj_komentar(request.form)
    slika = tip = None
    fajl = request.files.get("slika")
    if fajl is not None and fajl.filename:
        try:
            slika, tip = procitaj_sliku(fajl)
        except GreskaSlike as g:
            greske["slika"] = g.poruka
    if greske:
        return {"error": "Podaci nisu ispravni.", "polja": greske}, 400

    komentar = Comment(
        lokacija_id=lokacija.id, korisnik_id=current_user.id, slika=slika, slika_tip=tip, **podaci
    )
    db.session.add(komentar)
    db.session.commit()
    return {"poruka": "Komentar je objavljen.", "komentar": komentar.to_dict()}, 201


@locations_bp.get("/komentari/<int:komentar_id>/slika")
def slika_komentara(komentar_id):
    komentar = Comment.query.options(undefer(Comment.slika)).filter_by(id=komentar_id).first()
    if komentar is None or komentar.slika is None:
        return {"error": "Slika ne postoji."}, 404
    return posalji_sliku(komentar.slika, komentar.slika_tip)
