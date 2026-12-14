"""Crna lista JWT tokena u Redis-u (odjava sa sistema).

Ključ: jwt:crna_lista:<jti>, TTL = preostalo trajanje tokena,
pa se ključ sam briše kada token ionako istekne.
"""
import time

from ..extensions import redis_klijent


def _kljuc(jti):
    return f"jwt:crna_lista:{jti}"


def dodaj(jti, vreme_isteka):
    preostalo = int(vreme_isteka - time.time())
    if preostalo > 0:
        redis_klijent.set(_kljuc(jti), 1, ex=preostalo)


def je_na_crnoj_listi(jti):
    return redis_klijent.exists(_kljuc(jti)) == 1
