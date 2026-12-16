from datetime import datetime

from sqlalchemy.dialects.mysql import LONGBLOB
from werkzeug.security import check_password_hash, generate_password_hash

from ..extensions import db


class Uloga:
    RIBOLOVAC = "ribolovac"
    AUTOR = "autor"
    ADMIN = "admin"

    SVE = (RIBOLOVAC, AUTOR, ADMIN)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    ime = db.Column(db.String(50), nullable=False)
    prezime = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(120), nullable=False, unique=True, index=True)
    lozinka_hash = db.Column(db.String(255), nullable=False)
    datum_rodjenja = db.Column(db.Date, nullable=False)
    pol = db.Column(db.String(10), nullable=False)
    drzava = db.Column(db.String(60), nullable=False)
    ulica = db.Column(db.String(100), nullable=False)
    broj = db.Column(db.String(10), nullable=False)
    uloga = db.Column(db.String(20), nullable=False, default=Uloga.RIBOLOVAC)

    # Slika profila se čuva u bazi kao BLOB (dozvoljeno prema odgovoru asistenta).
    # Učitava se tek kada se traži, a ne uz svaki upit nad korisnicima
    slika = db.deferred(db.Column(db.LargeBinary().with_variant(LONGBLOB(), "mysql"), nullable=True))
    slika_tip = db.Column(db.String(50), nullable=True)

    datum_registracije = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    zahtevi = db.relationship(
        "RoleRequest",
        back_populates="korisnik",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    lokacije = db.relationship(
        "Location",
        back_populates="autor",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    def postavi_lozinku(self, lozinka):
        # Lozinka se nikada ne čuva u čitljivom obliku, samo njen heš
        self.lozinka_hash = generate_password_hash(lozinka)

    def proveri_lozinku(self, lozinka):
        return check_password_hash(self.lozinka_hash, lozinka)

    def to_dict(self):
        return {
            "id": self.id,
            "ime": self.ime,
            "prezime": self.prezime,
            "email": self.email,
            "datum_rodjenja": self.datum_rodjenja.isoformat(),
            "pol": self.pol,
            "drzava": self.drzava,
            "ulica": self.ulica,
            "broj": self.broj,
            "uloga": self.uloga,
            "ima_sliku": self.slika_tip is not None,
            "datum_registracije": self.datum_registracije.isoformat(),
        }
