"""Algoritam ocene povoljnosti dana za ribolov (0-100).

Ocena = 0.40 * T + 0.35 * V + 0.25 * P, gde je svaki parametar ocenjen na skali 0-100:

- T (temperatura): koristi se srednja dnevna temperatura vazduha t = (min + max) / 2.
  Između 12 i 22 °C ocena je 100, jer je tada većina slatkovodnih riba (šaran, smuđ, som) najaktivnija.
  Ispod 12 °C ocena linearno pada do 0 na 0 °C (riba usporava metabolizam i slabo uzima mamac),
  a iznad 22 °C linearno pada do 0 na 32 °C (manje kiseonika u vodi, riba se povlači u dubinu).
- V (vetar): koristi se najveća dnevna brzina vetra v (km/h).
  Do 15 km/h ocena je 100 (slab vetar talasa površinu i obogaćuje vodu kiseonikom),
  a zatim linearno pada do 0 na 40 km/h, kada je zabacivanje otežano, a boravak u čamcu nebezbedan.
- P (stabilnost pritiska): koristi se dnevna promena pritiska Δp = max - min (hPa).
  Do 2 hPa ocena je 100 (stabilno vreme), a zatim linearno pada do 0 na 10 hPa.
  Nagla promena pritiska znači dolazak fronta, a riba tada obično prestaje da uzima mamac.

Ako neki parametar nedostaje u prognozi, njegova težina se raspoređuje na ostale (deli se zbirom
težina dostupnih parametara), pa ocena ostaje na skali 0-100.

Modul ne zavisi od Flask-a, jer ga izvršava zaseban worker proces.
"""

TEZINE = {"temperatura": 0.40, "vetar": 0.35, "pritisak": 0.25}

KATEGORIJE = (
    (70, "povoljni", "Povoljni uslovi"),
    (40, "umereni", "Umereni uslovi"),
    (0, "nepovoljni", "Nepovoljni uslovi"),
)


def _linearno(x, x0, x1):
    """Vrednost 100 u tački x0, 0 u tački x1, linearno između, ograničeno na 0-100."""
    vrednost = 100 * (x1 - x) / (x1 - x0)
    return max(0.0, min(100.0, vrednost))


def ocena_temperature(t):
    if t < 12:
        return _linearno(t, 12, 0)
    if t > 22:
        return _linearno(t, 22, 32)
    return 100.0


def ocena_vetra(v):
    return 100.0 if v <= 15 else _linearno(v, 15, 40)


def ocena_pritiska(promena):
    return 100.0 if promena <= 2 else _linearno(promena, 2, 10)


def kategorija(ocena):
    for prag, kod, naziv in KATEGORIJE:
        if ocena >= prag:
            return kod, naziv
    return KATEGORIJE[-1][1:]


def _preporuka(kod, delovi, dan):
    """Kratka preporuka na osnovu kategorije i najslabijeg parametra."""
    if kod == "povoljni":
        return "Odlični uslovi za ribolov, iskoristite ovaj dan."

    najslabiji = min(delovi, key=delovi.get)
    if najslabiji == "temperatura":
        t = (dan["temperatura_min"] + dan["temperatura_max"]) / 2
        razlog = "hladno je, pa je riba slabo aktivna" if t < 12 else "toplo je, pa se riba povlači u dubinu"
    elif najslabiji == "vetar":
        razlog = "jak vetar otežava zabacivanje i boravak na vodi"
    else:
        razlog = "nagla promena pritiska smanjuje aktivnost ribe"

    if kod == "umereni":
        return f"Ribolov je moguć, ali {razlog}. Birajte zaklonjena mesta i strpljivo čekajte."
    return f"Bolje odložite izlet: {razlog}."


def oceni_dan(dan):
    """Računa ocenu, kategoriju i preporuku za jedan dan prognoze."""
    delovi = {}
    if dan.get("temperatura_min") is not None and dan.get("temperatura_max") is not None:
        delovi["temperatura"] = ocena_temperature((dan["temperatura_min"] + dan["temperatura_max"]) / 2)
    if dan.get("vetar_brzina_max") is not None:
        delovi["vetar"] = ocena_vetra(dan["vetar_brzina_max"])
    if dan.get("pritisak_promena") is not None:
        delovi["pritisak"] = ocena_pritiska(dan["pritisak_promena"])

    if not delovi:
        return {"ocena": None, "kategorija": None, "kategorija_naziv": None, "preporuka": None}

    zbir_tezina = sum(TEZINE[k] for k in delovi)
    ocena = round(sum(TEZINE[k] * v for k, v in delovi.items()) / zbir_tezina)
    kod, naziv = kategorija(ocena)
    return {
        "ocena": ocena,
        "kategorija": kod,
        "kategorija_naziv": naziv,
        "preporuka": _preporuka(kod, delovi, dan),
        # Ocene pojedinačnih parametara, da bi se ocena mogla objasniti
        "delovi": {k: round(v) for k, v in delovi.items()},
    }


def oceni_dane(dani):
    """Ulazna funkcija za worker proces: svakom danu prognoze dodaje ocenu povoljnosti."""
    return [{**dan, **oceni_dan(dan)} for dan in dani]
