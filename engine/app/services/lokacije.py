"""Poslovna logika ribolovnih lokacija: validacija unosa i statistika (ocene, omiljene)."""
import math

from sqlalchemy import func

from ..extensions import db
from ..models import DOBA_DANA, SEZONE, Favorite, FishSpecies, Rating, Tag, Tezina, TipVode


def _tekst(podaci, kljuc):
    vrednost = podaci.get(kljuc)
    return vrednost.strip() if isinstance(vrednost, str) else ""


def _broj(vrednost):
    """Pretvara vrednost u realan broj; vraća None ako to nije konačan broj."""
    if isinstance(vrednost, bool):
        return None
    if isinstance(vrednost, str):
        vrednost = vrednost.strip().replace(",", ".")
    try:
        broj = float(vrednost)
    except (TypeError, ValueError):
        return None
    return broj if math.isfinite(broj) else None


def _ceo_broj(vrednost):
    if isinstance(vrednost, bool):
        return None
    if isinstance(vrednost, int):
        return vrednost
    if isinstance(vrednost, str) and vrednost.strip().isdigit():
        return int(vrednost.strip())
    return None


def _lista_izbora(greske, kljuc, vrednost, dozvoljene, poruka_prazno):
    """Proverava listu vrednosti iz zadatog skupa (npr. sezone). Vraća listu bez duplikata."""
    if not isinstance(vrednost, list) or not vrednost:
        greske[kljuc] = poruka_prazno
        return []
    if any(v not in dozvoljene for v in vrednost):
        greske[kljuc] = "Izabrana je nepostojeća vrednost."
        return []
    # Redosled se čuva kao u šifarniku (npr. proleće, leto, jesen, zima)
    return [v for v in dozvoljene if v in vrednost]


def _proveri_tekst(greske, kljuc, vrednost, naziv, minimum, maksimum):
    if not vrednost:
        greske[kljuc] = f"{naziv} je obavezno polje."
    elif len(vrednost) < minimum:
        greske[kljuc] = f"{naziv} mora imati najmanje {minimum} karaktera."
    elif len(vrednost) > maksimum:
        greske[kljuc] = f"{naziv} može imati najviše {maksimum} karaktera."


def validiraj_lokaciju(podaci):
    """Proverava podatke lokacije (bez slike).

    Vraća par (ocisceni_podaci, greske). Ako je rečnik grešaka prazan, podaci su ispravni.
    """
    greske = {}
    rezultat = {}

    rezultat["naziv"] = _tekst(podaci, "naziv")
    _proveri_tekst(greske, "naziv", rezultat["naziv"], "Naziv", 3, 120)

    # Koordinate su obavezne jer predstavljaju stvarni položaj lokacije (koriste se za prognozu)
    lat = _broj(podaci.get("latitude"))
    if lat is None:
        greske["latitude"] = "Geografska širina je obavezna i mora biti broj."
    elif not -90 <= lat <= 90:
        greske["latitude"] = "Geografska širina mora biti između -90 i 90."
    rezultat["latitude"] = lat

    lon = _broj(podaci.get("longitude"))
    if lon is None:
        greske["longitude"] = "Geografska dužina je obavezna i mora biti broj."
    elif not -180 <= lon <= 180:
        greske["longitude"] = "Geografska dužina mora biti između -180 i 180."
    rezultat["longitude"] = lon

    rezultat["tip_vode"] = podaci.get("tip_vode")
    if rezultat["tip_vode"] not in TipVode.SVE:
        greske["tip_vode"] = "Izaberite tip vode."

    rezultat["tezina"] = podaci.get("tezina")
    if rezultat["tezina"] not in Tezina.SVE:
        greske["tezina"] = "Izaberite težinu ribolova."

    rezultat["sezona"] = _lista_izbora(greske, "sezona", podaci.get("sezona"), SEZONE, "Izaberite bar jednu sezonu.")
    rezultat["doba_dana"] = _lista_izbora(
        greske, "doba_dana", podaci.get("doba_dana"), DOBA_DANA, "Izaberite bar jedno doba dana."
    )

    rezultat["trajanje"] = _tekst(podaci, "trajanje")
    _proveri_tekst(greske, "trajanje", rezultat["trajanje"], "Trajanje izleta", 1, 50)

    broj = _ceo_broj(podaci.get("broj_ribolovaca"))
    if broj is None or not 1 <= broj <= 50:
        greske["broj_ribolovaca"] = "Preporučeni broj ribolovaca mora biti ceo broj od 1 do 50."
    rezultat["broj_ribolovaca"] = broj

    rezultat["oprema"] = _tekst(podaci, "oprema")
    _proveri_tekst(greske, "oprema", rezultat["oprema"], "Oprema i mamci", 3, 2000)

    rezultat["tehnika"] = _tekst(podaci, "tehnika")
    _proveri_tekst(greske, "tehnika", rezultat["tehnika"], "Koraci i tehnika", 3, 5000)

    # Ciljna riba: jedna ili više vrsta iz šifarnika
    vrste_id = podaci.get("vrste")
    rezultat["vrste"] = []
    if not isinstance(vrste_id, list) or not vrste_id:
        greske["vrste"] = "Izaberite bar jednu ciljnu vrstu ribe."
    elif any(_ceo_broj(v) is None for v in vrste_id):
        greske["vrste"] = "Izabrana je nepostojeća vrsta ribe."
    else:
        ids = {_ceo_broj(v) for v in vrste_id}
        vrste = FishSpecies.query.filter(FishSpecies.id.in_(ids)).all()
        if len(vrste) != len(ids):
            greske["vrste"] = "Izabrana je nepostojeća vrsta ribe."
        rezultat["vrste"] = vrste

    # Dodatne oznake nisu obavezne
    oznake_id = podaci.get("oznake", [])
    rezultat["oznake"] = []
    if not isinstance(oznake_id, list) or any(_ceo_broj(o) is None for o in oznake_id):
        greske["oznake"] = "Izabrana je nepostojeća oznaka."
    elif oznake_id:
        ids = {_ceo_broj(o) for o in oznake_id}
        oznake = Tag.query.filter(Tag.id.in_(ids)).all()
        if len(oznake) != len(ids):
            greske["oznake"] = "Izabrana je nepostojeća oznaka."
        rezultat["oznake"] = oznake

    return rezultat, greske


def primeni_podatke(lokacija, podaci):
    """Upisuje proverene podatke u model lokacije."""
    for polje in (
        "naziv", "latitude", "longitude", "tip_vode", "tezina", "sezona", "doba_dana",
        "trajanje", "broj_ribolovaca", "oprema", "tehnika", "vrste", "oznake",
    ):
        setattr(lokacija, polje, podaci[polje])


def statistika_lokacija(ids):
    """Prosečna ocena, broj ocena i broj omiljenih za više lokacija, u dva upita (bez upita po lokaciji)."""
    statistika = {i: {"prosecna_ocena": None, "broj_ocena": 0, "broj_omiljenih": 0} for i in ids}
    if not ids:
        return statistika

    ocene = (
        db.session.query(Rating.lokacija_id, func.avg(Rating.ocena), func.count(Rating.id))
        .filter(Rating.lokacija_id.in_(ids))
        .group_by(Rating.lokacija_id)
    )
    for lokacija_id, prosek, broj in ocene:
        statistika[lokacija_id]["prosecna_ocena"] = round(float(prosek), 2)
        statistika[lokacija_id]["broj_ocena"] = broj

    omiljene = (
        db.session.query(Favorite.lokacija_id, func.count())
        .filter(Favorite.lokacija_id.in_(ids))
        .group_by(Favorite.lokacija_id)
    )
    for lokacija_id, broj in omiljene:
        statistika[lokacija_id]["broj_omiljenih"] = broj

    return statistika


def validiraj_komentar(podaci):
    greske = {}
    naslov = _tekst(podaci, "naslov")
    tekst = _tekst(podaci, "tekst")
    _proveri_tekst(greske, "naslov", naslov, "Naslov", 1, 120)
    _proveri_tekst(greske, "tekst", tekst, "Tekst", 1, 2000)
    return {"naslov": naslov, "tekst": tekst}, greske
