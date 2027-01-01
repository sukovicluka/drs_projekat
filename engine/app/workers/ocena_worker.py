"""Izračunavanje ocene povoljnosti u zasebnom worker procesu (multiprocessing).

Koristi se multiprocessing.Pool sa jednim procesom koji se pravi pri prvom zahtevu i ostaje
aktivan, pa se novi proces ne pokreće za svaki zahtev. HTTP zahtev šalje dane prognoze workeru
i čeka rezultat, uz ograničeno vreme čekanja.
"""
import multiprocessing
import threading

from ..services.povoljnost import oceni_dane

# "spawn" pokreće potpuno nov Python proces, što je bezbedno i kada server koristi niti
_kontekst = multiprocessing.get_context("spawn")
_pool = None
_brava = threading.Lock()

# Najduže vreme čekanja na rezultat workera (sekunde)
VREME_CEKANJA = 10


def _obezbedi_pool():
    global _pool
    with _brava:
        if _pool is None:
            _pool = _kontekst.Pool(processes=1)
        return _pool


def izracunaj_ocene(dani):
    """Šalje dane prognoze worker procesu i vraća ih sa dodatom ocenom, kategorijom i preporukom."""
    return _obezbedi_pool().apply_async(oceni_dane, (dani,)).get(timeout=VREME_CEKANJA)
