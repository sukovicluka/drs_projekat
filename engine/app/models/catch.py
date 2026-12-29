from datetime import datetime

from sqlalchemy.dialects.mysql import LONGBLOB

from ..extensions import db


class Catch(db.Model):
    """Zapis u dnevniku ulova: jedna ulovljena riba na nekoj lokaciji."""

    __tablename__ = "catches"

    id = db.Column(db.Integer, primary_key=True)
    # Brisanjem korisnika ili lokacije brišu se i povezani ulovi
    korisnik_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    lokacija_id = db.Column(db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True)
    # Vrsta je iz šifarnika, da bi najčešće ulovljena vrsta mogla tačno da se izračuna
    vrsta_id = db.Column(db.Integer, db.ForeignKey("fish_species.id"), nullable=False, index=True)

    # Decimalni tip čuva tačnu vrednost, što je važno pri poređenju rekordnih ulova
    tezina_kg = db.Column(db.Numeric(6, 2), nullable=False)
    duzina_cm = db.Column(db.Numeric(5, 1), nullable=False)
    datum_ulova = db.Column(db.Date, nullable=False)

    # Slika ulova je opciona
    slika = db.deferred(db.Column(db.LargeBinary().with_variant(LONGBLOB(), "mysql"), nullable=True))
    slika_tip = db.Column(db.String(50), nullable=True)
    datum_kreiranja = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    lokacija = db.relationship("Location", back_populates="ulovi")
    korisnik = db.relationship("User")
    vrsta = db.relationship("FishSpecies")

    def to_dict(self):
        return {
            "id": self.id,
            "lokacija": {"id": self.lokacija.id, "naziv": self.lokacija.naziv},
            "korisnik": {"id": self.korisnik.id, "ime": self.korisnik.ime, "prezime": self.korisnik.prezime},
            "vrsta": self.vrsta.to_dict(),
            "tezina_kg": float(self.tezina_kg),
            "duzina_cm": float(self.duzina_cm),
            "datum_ulova": self.datum_ulova.isoformat(),
            "ima_sliku": self.slika_tip is not None,
        }
