import re
from datetime import date, datetime

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
DOZVOLJENI_POLOVI = ("muski", "zenski")


def _tekst(podaci, kljuc):
    vrednost = podaci.get(kljuc)
    return vrednost.strip() if isinstance(vrednost, str) else ""


def _proveri_duzinu(greske, kljuc, vrednost, naziv, maks):
    if not vrednost:
        greske[kljuc] = f"{naziv} je obavezno polje."
    elif len(vrednost) > maks:
        greske[kljuc] = f"{naziv} može imati najviše {maks} karaktera."


def parsiraj_datum(vrednost):
    try:
        return datetime.strptime(vrednost, "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return None


def validiraj_korisnicke_podatke(podaci, sa_lozinkom=True):
    """Proverava podatke korisnika pri registraciji (i izmeni profila, bez lozinke).

    Vraća rečnik grešaka po poljima, prazan rečnik znači da su podaci ispravni.
    """
    greske = {}

    _proveri_duzinu(greske, "ime", _tekst(podaci, "ime"), "Ime", 50)
    _proveri_duzinu(greske, "prezime", _tekst(podaci, "prezime"), "Prezime", 50)
    _proveri_duzinu(greske, "drzava", _tekst(podaci, "drzava"), "Država", 60)
    _proveri_duzinu(greske, "ulica", _tekst(podaci, "ulica"), "Ulica", 100)
    _proveri_duzinu(greske, "broj", _tekst(podaci, "broj"), "Broj", 10)

    email = _tekst(podaci, "email")
    if not email:
        greske["email"] = "Email je obavezno polje."
    elif len(email) > 120 or not EMAIL_REGEX.match(email):
        greske["email"] = "Email nije u ispravnom formatu."

    datum = parsiraj_datum(podaci.get("datum_rodjenja"))
    if datum is None:
        greske["datum_rodjenja"] = "Datum rođenja je obavezan (format GGGG-MM-DD)."
    elif datum >= date.today():
        greske["datum_rodjenja"] = "Datum rođenja mora biti u prošlosti."
    elif datum.year < 1900:
        greske["datum_rodjenja"] = "Datum rođenja nije ispravan."

    if podaci.get("pol") not in DOZVOLJENI_POLOVI:
        greske["pol"] = "Pol mora biti 'muski' ili 'zenski'."

    if sa_lozinkom:
        greska = greska_lozinke(podaci.get("lozinka"))
        if greska:
            greske["lozinka"] = greska

    return greske


def greska_lozinke(lozinka):
    """Pravila za lozinku (registracija i promena lozinke). Vraća poruku greške ili None."""
    if not isinstance(lozinka, str) or len(lozinka) < 8:
        return "Lozinka mora imati najmanje 8 karaktera."
    if len(lozinka) > 128:
        return "Lozinka može imati najviše 128 karaktera."
    if not re.search(r"[A-Za-z]", lozinka) or not re.search(r"\d", lozinka):
        return "Lozinka mora sadržati bar jedno slovo i bar jednu cifru."
    return None
