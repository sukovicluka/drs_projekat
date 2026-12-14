"""Početni podaci: administratorski nalog i nekoliko test korisnika.

Pokretanje: python seed.py (može više puta, postojeći korisnici se preskaču).
"""
from datetime import date


def napravi_korisnika(db, User, email, lozinka, **podaci):
    if User.query.filter_by(email=email).first():
        print(f"Preskačem, već postoji: {email}")
        return
    korisnik = User(email=email, **podaci)
    korisnik.postavi_lozinku(lozinka)
    db.session.add(korisnik)
    print(f"Kreiran korisnik: {email} ({podaci['uloga']})")


def main():
    from app import create_app
    from app.extensions import db
    from app.models import Uloga, User

    app = create_app()
    with app.app_context():
        zajednicko = {"drzava": "Srbija", "ulica": "Bulevar oslobođenja", "broj": "1"}

        napravi_korisnika(
            db, User, app.config["ADMIN_EMAIL"], app.config["ADMIN_LOZINKA"],
            ime="Admin", prezime="Platforme", datum_rodjenja=date(1990, 1, 1),
            pol="muski", uloga=Uloga.ADMIN, **zajednicko,
        )
        napravi_korisnika(
            db, User, "marko@test.rs", "Test1234",
            ime="Marko", prezime="Marković", datum_rodjenja=date(1995, 5, 12),
            pol="muski", uloga=Uloga.RIBOLOVAC, **zajednicko,
        )
        napravi_korisnika(
            db, User, "jelena@test.rs", "Test1234",
            ime="Jelena", prezime="Jovanović", datum_rodjenja=date(1998, 9, 3),
            pol="zenski", uloga=Uloga.RIBOLOVAC, **zajednicko,
        )
        napravi_korisnika(
            db, User, "petar@test.rs", "Test1234",
            ime="Petar", prezime="Petrović", datum_rodjenja=date(1988, 3, 20),
            pol="muski", uloga=Uloga.AUTOR, **zajednicko,
        )
        db.session.commit()


if __name__ == "__main__":
    main()
