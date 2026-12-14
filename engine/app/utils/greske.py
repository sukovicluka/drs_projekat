from werkzeug.exceptions import HTTPException

from ..extensions import db


def registruj_obradu_gresaka(app):
    """Sve greške se vraćaju u JSON formatu {"error": "poruka"}."""

    poruke = {
        400: "Neispravan zahtev.",
        401: "Potrebna je prijava.",
        403: "Nemate dozvolu za ovu akciju.",
        404: "Traženi resurs ne postoji.",
        405: "Metoda nije dozvoljena.",
        413: "Poslati fajl je prevelik.",
    }

    @app.errorhandler(HTTPException)
    def http_greska(greska):
        return {"error": poruke.get(greska.code, greska.description)}, greska.code

    @app.errorhandler(Exception)
    def neocekivana_greska(greska):
        db.session.rollback()
        app.logger.exception("Neočekivana greška: %s", greska)
        return {"error": "Došlo je do greške na serveru."}, 500
