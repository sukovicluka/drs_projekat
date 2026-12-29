"""Keširanje u Redis-u (cache-aside).

Podatak se prvo traži u kešu. Ako ga nema, računa se iz izvora i upisuje sa TTL-om.
Vrednosti se čuvaju kao JSON, a svi ključevi imaju prefiks "kes:".
"""
import json

from ..extensions import redis_klijent


def _kljuc(naziv):
    return f"kes:{naziv}"


def procitaj(naziv):
    """Vraća vrednost iz keša, ili None ako ključ ne postoji ili je istekao."""
    vrednost = redis_klijent.get(_kljuc(naziv))
    return None if vrednost is None else json.loads(vrednost)


def upisi(naziv, vrednost, ttl):
    """Upisuje vrednost u keš; ključ se sam briše posle ttl sekundi."""
    redis_klijent.set(_kljuc(naziv), json.dumps(vrednost), ex=ttl)


def obrisi(*nazivi):
    """Invalidacija: sledeće čitanje ponovo računa podatak iz izvora."""
    redis_klijent.delete(*(_kljuc(n) for n in nazivi))


def procitaj_ili_izracunaj(naziv, ttl, izracunaj):
    vrednost = procitaj(naziv)
    if vrednost is None:
        vrednost = izracunaj()
        upisi(naziv, vrednost, ttl)
    return vrednost
