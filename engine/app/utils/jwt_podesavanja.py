from ..extensions import db
from ..models import User
from ..services import crna_lista_tokena


def registruj_jwt_callback_funkcije(jwt):
    @jwt.token_in_blocklist_loader
    def token_na_crnoj_listi(jwt_zaglavlje, jwt_podaci):
        return crna_lista_tokena.je_na_crnoj_listi(jwt_podaci["jti"])

    @jwt.user_lookup_loader
    def ucitaj_korisnika(jwt_zaglavlje, jwt_podaci):
        # Korisnik se uvek čita iz baze, pa se promena uloge
        # ili brisanje naloga odmah odražava na postojeće tokene
        return db.session.get(User, int(jwt_podaci["sub"]))

    @jwt.user_lookup_error_loader
    def korisnik_ne_postoji(jwt_zaglavlje, jwt_podaci):
        return {"error": "Korisnički nalog više ne postoji."}, 401

    @jwt.expired_token_loader
    def token_istekao(jwt_zaglavlje, jwt_podaci):
        return {"error": "Sesija je istekla, prijavite se ponovo."}, 401

    @jwt.revoked_token_loader
    def token_opozvan(jwt_zaglavlje, jwt_podaci):
        return {"error": "Odjavljeni ste, prijavite se ponovo."}, 401

    @jwt.invalid_token_loader
    def token_neispravan(razlog):
        return {"error": "Neispravan token."}, 401

    @jwt.unauthorized_loader
    def token_nedostaje(razlog):
        return {"error": "Potrebna je prijava."}, 401
