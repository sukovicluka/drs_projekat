"""Praćenje neuspešnih prijava u Redis-u.

Ključevi:
  prijava:neuspeh:<email>  broj neuspešnih pokušaja (TTL = trajanje blokade)
  prijava:blokada:<email>  postoji dok traje blokada (TTL = trajanje blokade)
"""
from flask import current_app

from ..extensions import redis_klijent


def _kljuc_neuspeh(email):
    return f"prijava:neuspeh:{email}"


def _kljuc_blokada(email):
    return f"prijava:blokada:{email}"


def preostalo_blokade(email):
    """Vraća broj sekundi do isteka blokade, ili 0 ako korisnik nije blokiran."""
    ttl = redis_klijent.ttl(_kljuc_blokada(email))
    return ttl if ttl and ttl > 0 else 0


def zabelezi_neuspeh(email):
    """Beleži neuspešan pokušaj i vraća broj preostalih pokušaja (0 znači da je blokiran)."""
    max_pokusaja = current_app.config["LOGIN_MAX_POKUSAJA"]
    trajanje = current_app.config["LOGIN_BLOKADA_SEKUNDI"]

    broj = redis_klijent.incr(_kljuc_neuspeh(email))
    if broj == 1:
        # Brojač ističe sam od sebe, pa stari neuspesi ne utiču na nove pokušaje
        redis_klijent.expire(_kljuc_neuspeh(email), trajanje)

    if broj >= max_pokusaja:
        redis_klijent.set(_kljuc_blokada(email), 1, ex=trajanje)
        redis_klijent.delete(_kljuc_neuspeh(email))
        return 0

    return max_pokusaja - broj


def resetuj(email):
    redis_klijent.delete(_kljuc_neuspeh(email))
