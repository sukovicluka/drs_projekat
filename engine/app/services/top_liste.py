"""Najpopularnije lokacije i top lista autora, keširane u Redis-u.

Keširaju se samo podaci koji su isti za sve korisnike (bez oznake omiljene i sopstvene ocene).
"""
from flask import current_app
from sqlalchemy import func, or_
from sqlalchemy.orm import selectinload

from ..extensions import db
from ..models import Favorite, Location, Rating, User
from . import kes
from .lokacije import statistika_lokacija

KES_LOKACIJE = "top:lokacije"
KES_AUTORI = "top:autori"
VELICINA_LISTE = 5


def _izracunaj_lokacije():
    """Rangiranje po prosečnoj oceni, a pri istoj oceni po broju omiljenih."""
    ocene = (
        db.session.query(Rating.lokacija_id, func.avg(Rating.ocena).label("prosek"))
        .group_by(Rating.lokacija_id)
        .subquery()
    )
    omiljene = (
        db.session.query(Favorite.lokacija_id, func.count().label("broj"))
        .group_by(Favorite.lokacija_id)
        .subquery()
    )
    lokacije = (
        Location.query.options(
            selectinload(Location.vrste), selectinload(Location.oznake), selectinload(Location.autor)
        )
        .outerjoin(ocene, ocene.c.lokacija_id == Location.id)
        .outerjoin(omiljene, omiljene.c.lokacija_id == Location.id)
        # Lokacija bez ocena i bez omiljenih nije popularna, pa ne ulazi u listu
        .filter(or_(ocene.c.prosek.isnot(None), omiljene.c.broj.isnot(None)))
        # MySQL pri opadajućem redosledu NULL stavlja na kraj, pa su neocenjene lokacije poslednje
        .order_by(ocene.c.prosek.desc(), omiljene.c.broj.desc(), Location.id)
        .limit(VELICINA_LISTE)
        .all()
    )
    statistika = statistika_lokacija([l.id for l in lokacije])
    return [l.to_dict(statistika[l.id]) for l in lokacije]


def _izracunaj_autore():
    """Ocena autora je srednja vrednost prosečnih ocena njegovih ocenjenih lokacija.

    Svaka ocenjena lokacija vredi jednako, bez obzira na broj ocena. Neocenjene se ne računaju.
    """
    po_lokaciji = (
        db.session.query(
            Location.autor_id,
            func.avg(Rating.ocena).label("prosek"),
            func.count(Rating.id).label("broj_ocena"),
        )
        .join(Rating, Rating.lokacija_id == Location.id)
        .group_by(Location.id, Location.autor_id)
        .subquery()
    )
    prosek_autora = func.avg(po_lokaciji.c.prosek)
    redovi = (
        db.session.query(User, prosek_autora, func.count())
        .join(po_lokaciji, po_lokaciji.c.autor_id == User.id)
        .group_by(User.id)
        # Pri istoj oceni prednost ima autor sa više dobijenih ocena
        .order_by(prosek_autora.desc(), func.sum(po_lokaciji.c.broj_ocena).desc(), User.id)
        .limit(VELICINA_LISTE)
        .all()
    )
    return [
        {
            "id": autor.id,
            "ime": autor.ime,
            "prezime": autor.prezime,
            "ima_sliku": autor.slika_tip is not None,
            "prosecna_ocena": round(float(prosek), 2),
            "broj_ocenjenih_lokacija": broj,
        }
        for autor, prosek, broj in redovi
    ]


def najpopularnije_lokacije():
    return kes.procitaj_ili_izracunaj(KES_LOKACIJE, current_app.config["KES_TOP_LISTE_SEKUNDI"], _izracunaj_lokacije)


def top_autori():
    return kes.procitaj_ili_izracunaj(KES_AUTORI, current_app.config["KES_TOP_LISTE_SEKUNDI"], _izracunaj_autore)


# Invalidacija se poziva tek posle commit-a, da se u keš ne bi vratili stari podaci iz baze

def ponisti_lokacije():
    kes.obrisi(KES_LOKACIJE)


def ponisti_autore():
    kes.obrisi(KES_AUTORI)


def ponisti_sve():
    kes.obrisi(KES_LOKACIJE, KES_AUTORI)
