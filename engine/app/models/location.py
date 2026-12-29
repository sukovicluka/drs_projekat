from datetime import datetime

from sqlalchemy.dialects.mysql import LONGBLOB

from ..extensions import db


class TipVode:
    REKA = "reka"
    JEZERO = "jezero"
    KANAL = "kanal"
    MORE = "more"
    SLJUNKARA = "sljunkara"
    OSTALO = "ostalo"

    SVE = (REKA, JEZERO, KANAL, MORE, SLJUNKARA, OSTALO)


class Tezina:
    POCETNIK = "pocetnik"
    SREDNJI = "srednji"
    NAPREDNI = "napredni"

    SVE = (POCETNIK, SREDNJI, NAPREDNI)


SEZONE = ("prolece", "leto", "jesen", "zima")
DOBA_DANA = ("jutro", "dan", "vece", "noc")


# Veze više-prema-više: lokacija ima jednu ili više ciljnih vrsta ribe i nula ili više oznaka
lokacija_vrste = db.Table(
    "location_fish_species",
    db.Column("location_id", db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), primary_key=True),
    db.Column("fish_species_id", db.Integer, db.ForeignKey("fish_species.id", ondelete="CASCADE"), primary_key=True),
)

lokacija_oznake = db.Table(
    "location_tags",
    db.Column("location_id", db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), primary_key=True),
    db.Column("tag_id", db.Integer, db.ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True),
)


class FishSpecies(db.Model):
    """Šifarnik vrsta ribe (koristi se za ciljnu ribu lokacije i dnevnik ulova)."""

    __tablename__ = "fish_species"

    id = db.Column(db.Integer, primary_key=True)
    naziv = db.Column(db.String(60), nullable=False, unique=True)

    def to_dict(self):
        return {"id": self.id, "naziv": self.naziv}


class Tag(db.Model):
    """Dodatne oznake lokacije (noćni ribolov, besplatno, pogodno za decu, potrebna dozvola)."""

    __tablename__ = "tags"

    id = db.Column(db.Integer, primary_key=True)
    kod = db.Column(db.String(30), nullable=False, unique=True)
    naziv = db.Column(db.String(60), nullable=False)

    def to_dict(self):
        return {"id": self.id, "kod": self.kod, "naziv": self.naziv}


class Location(db.Model):
    __tablename__ = "locations"

    id = db.Column(db.Integer, primary_key=True)
    # Brisanjem autora brišu se i njegove lokacije (sa ocenama, omiljenima, komentarima i ulovima)
    autor_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    naziv = db.Column(db.String(120), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    tip_vode = db.Column(db.String(20), nullable=False)
    # Lista vrednosti iz SEZONE, odnosno DOBA_DANA
    sezona = db.Column(db.JSON, nullable=False)
    doba_dana = db.Column(db.JSON, nullable=False)
    trajanje = db.Column(db.String(50), nullable=False)
    tezina = db.Column(db.String(20), nullable=False)
    broj_ribolovaca = db.Column(db.Integer, nullable=False)
    oprema = db.Column(db.Text, nullable=False)
    tehnika = db.Column(db.Text, nullable=False)

    # Slika se ne učitava uz ostale kolone, već samo kada se traži (lista lokacija ostaje brza)
    slika = db.deferred(db.Column(db.LargeBinary().with_variant(LONGBLOB(), "mysql"), nullable=False))
    slika_tip = db.Column(db.String(50), nullable=False)

    datum_kreiranja = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    datum_izmene = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    autor = db.relationship("User", back_populates="lokacije")
    vrste = db.relationship("FishSpecies", secondary=lokacija_vrste, order_by="FishSpecies.naziv")
    oznake = db.relationship("Tag", secondary=lokacija_oznake, order_by="Tag.id")
    ocene = db.relationship("Rating", back_populates="lokacija", cascade="all, delete-orphan", passive_deletes=True)
    omiljene = db.relationship("Favorite", back_populates="lokacija", cascade="all, delete-orphan", passive_deletes=True)
    komentari = db.relationship("Comment", back_populates="lokacija", cascade="all, delete-orphan", passive_deletes=True)
    ulovi = db.relationship("Catch", back_populates="lokacija", cascade="all, delete-orphan", passive_deletes=True)

    def to_dict(self, statistika=None):
        """Osnovni podaci za listu; statistika je rečnik sa prosečnom ocenom i brojevima."""
        statistika = statistika or {}
        return {
            "id": self.id,
            "naziv": self.naziv,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "tip_vode": self.tip_vode,
            "tezina": self.tezina,
            "vrste": [v.to_dict() for v in self.vrste],
            "oznake": [o.to_dict() for o in self.oznake],
            "autor": {"id": self.autor.id, "ime": self.autor.ime, "prezime": self.autor.prezime},
            "prosecna_ocena": statistika.get("prosecna_ocena"),
            "broj_ocena": statistika.get("broj_ocena", 0),
            "broj_omiljenih": statistika.get("broj_omiljenih", 0),
            # Verzija slike menja adresu slike posle izmene lokacije
            "slika_verzija": int(self.datum_izmene.timestamp()),
            "datum_kreiranja": self.datum_kreiranja.isoformat(),
        }

    def to_dict_detalji(self, statistika=None):
        podaci = self.to_dict(statistika)
        podaci.update(
            {
                "sezona": self.sezona,
                "doba_dana": self.doba_dana,
                "trajanje": self.trajanje,
                "broj_ribolovaca": self.broj_ribolovaca,
                "oprema": self.oprema,
                "tehnika": self.tehnika,
                "datum_izmene": self.datum_izmene.isoformat(),
            }
        )
        return podaci


class Rating(db.Model):
    """Ocena lokacije od 1 do 5. Jedan korisnik ima najviše jednu ocenu po lokaciji."""

    __tablename__ = "ratings"
    __table_args__ = (db.UniqueConstraint("korisnik_id", "lokacija_id", name="uq_ocena_korisnik_lokacija"),)

    id = db.Column(db.Integer, primary_key=True)
    korisnik_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    lokacija_id = db.Column(db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True)
    ocena = db.Column(db.SmallInteger, nullable=False)
    datum = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    lokacija = db.relationship("Location", back_populates="ocene")


class Favorite(db.Model):
    """Lokacija u listi omiljenih nekog korisnika."""

    __tablename__ = "favorites"

    korisnik_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    lokacija_id = db.Column(db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), primary_key=True, index=True)
    datum = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    lokacija = db.relationship("Location", back_populates="omiljene")


class Comment(db.Model):
    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    lokacija_id = db.Column(db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True)
    korisnik_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    naslov = db.Column(db.String(120), nullable=False)
    tekst = db.Column(db.Text, nullable=False)
    # Slika ulova je opciona
    slika = db.deferred(db.Column(db.LargeBinary().with_variant(LONGBLOB(), "mysql"), nullable=True))
    slika_tip = db.Column(db.String(50), nullable=True)
    datum = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    lokacija = db.relationship("Location", back_populates="komentari")
    korisnik = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "naslov": self.naslov,
            "tekst": self.tekst,
            # Tip slike postoji samo ako postoji i slika, pa se slika ne učitava radi ove provere
            "ima_sliku": self.slika_tip is not None,
            "datum": self.datum.isoformat(),
            "korisnik": {
                "id": self.korisnik.id,
                "ime": self.korisnik.ime,
                "prezime": self.korisnik.prezime,
                "ima_sliku": self.korisnik.slika_tip is not None,
            },
        }
