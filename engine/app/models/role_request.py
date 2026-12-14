from datetime import datetime

from ..extensions import db


class StatusZahteva:
    NA_CEKANJU = "na_cekanju"
    ODOBREN = "odobren"
    ODBIJEN = "odbijen"


class RoleRequest(db.Model):
    """Zahtev ribolovca da mu se dodeli uloga autora."""

    __tablename__ = "role_requests"

    id = db.Column(db.Integer, primary_key=True)
    korisnik_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status = db.Column(db.String(20), nullable=False, default=StatusZahteva.NA_CEKANJU)
    razlog_odbijanja = db.Column(db.Text, nullable=True)
    datum_kreiranja = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    datum_odluke = db.Column(db.DateTime, nullable=True)

    korisnik = db.relationship("User", back_populates="zahtevi")

    def to_dict(self):
        return {
            "id": self.id,
            "status": self.status,
            "razlog_odbijanja": self.razlog_odbijanja,
            "datum_kreiranja": self.datum_kreiranja.isoformat(),
            "datum_odluke": self.datum_odluke.isoformat() if self.datum_odluke else None,
            "korisnik": {
                "id": self.korisnik.id,
                "ime": self.korisnik.ime,
                "prezime": self.korisnik.prezime,
                "email": self.korisnik.email,
            },
        }
