from datetime import datetime

from ..extensions import db, socketio
from ..models import RoleRequest, StatusZahteva, Uloga
from ..workers.email_worker import posalji_email


class GreskaZahteva(Exception):
    def __init__(self, poruka, status=400):
        super().__init__(poruka)
        self.poruka = poruka
        self.status = status


def kreiraj_zahtev(korisnik):
    if korisnik.uloga != Uloga.RIBOLOVAC:
        raise GreskaZahteva("Zahtev za ulogu autora može poslati samo ribolovac.", 403)

    postojeci = RoleRequest.query.filter_by(
        korisnik_id=korisnik.id, status=StatusZahteva.NA_CEKANJU
    ).first()
    if postojeci:
        raise GreskaZahteva("Već imate zahtev koji čeka odluku administratora.", 409)

    zahtev = RoleRequest(korisnik_id=korisnik.id)
    db.session.add(zahtev)
    db.session.commit()

    # Administratori odmah vide novi zahtev (WebSocket soba "admin")
    socketio.emit("novi_zahtev", zahtev.to_dict(), to="admin")
    return zahtev


def obradi_zahtev(zahtev, odluka, razlog):
    if zahtev.status != StatusZahteva.NA_CEKANJU:
        raise GreskaZahteva("O ovom zahtevu je već odlučeno.", 409)

    if odluka not in (StatusZahteva.ODOBREN, StatusZahteva.ODBIJEN):
        raise GreskaZahteva("Odluka mora biti 'odobren' ili 'odbijen'.")

    razlog = (razlog or "").strip()
    if odluka == StatusZahteva.ODBIJEN and not razlog:
        raise GreskaZahteva("Pri odbijanju zahteva obavezno je navesti razlog.")
    if len(razlog) > 1000:
        raise GreskaZahteva("Razlog može imati najviše 1000 karaktera.")

    korisnik = zahtev.korisnik
    zahtev.status = odluka
    zahtev.datum_odluke = datetime.utcnow()
    if odluka == StatusZahteva.ODOBREN:
        korisnik.uloga = Uloga.AUTOR
        zahtev.razlog_odbijanja = None
    else:
        zahtev.razlog_odbijanja = razlog
    db.session.commit()

    _obavesti_korisnika(korisnik, odluka, razlog)

    # Ostali administratori odmah vide da je zahtev obrađen
    socketio.emit("zahtev_obradjen", zahtev.to_dict(), to="admin")
    return zahtev


def _obavesti_korisnika(korisnik, odluka, razlog):
    if odluka == StatusZahteva.ODOBREN:
        naslov = "Zahtev za ulogu autora je odobren"
        tekst = (
            f"Poštovani/a {korisnik.ime},\n\n"
            "vaš zahtev za dodelu uloge autora je odobren. "
            "Od sada možete da objavljujete ribolovne lokacije na platformi.\n\n"
            "Srdačan pozdrav,\nTim platforme za ribolov"
        )
    else:
        naslov = "Zahtev za ulogu autora je odbijen"
        tekst = (
            f"Poštovani/a {korisnik.ime},\n\n"
            "vaš zahtev za dodelu uloge autora je odbijen.\n\n"
            f"Razlog: {razlog}\n\n"
            "Srdačan pozdrav,\nTim platforme za ribolov"
        )
    posalji_email(korisnik.email, naslov, tekst)
