"""Vremenska prognoza za ribolovnu lokaciju (Open-Meteo).

Tok jednog zahteva:
1. Ako u kešu postoji sveža prognoza (TTL KES_PROGNOZA_SEKUNDI), vraća se ona, bez poziva API-ja.
2. Ako je nema, a circuit breaker dozvoljava poziv, prognoza se preuzima sa Open-Meteo (uz timeout)
   i upisuje u keš dva puta: kao sveža i kao rezervna kopija sa dužim TTL-om.
3. Ako API ne odgovori ili je circuit breaker otvoren, vraća se rezervna kopija (poslednji uspešan
   podatak) uz napomenu da možda nije aktuelna. Ako ni nje nema, prognoza nije dostupna.

Greška u prognozi nikada ne izaziva grešku cele rute, pa ostatak stranice lokacije radi normalno.
"""
import json
import socket
import time
import urllib.error
import urllib.parse
import urllib.request

from flask import current_app

from . import kes
from .circuit_breaker import CircuitBreaker

NAPOMENA_ZASTARELO = "Vremenski servis trenutno nije dostupan. Prikazan je poslednji preuzeti podatak, koji možda nije aktuelan."
PORUKA_NEDOSTUPNO = "Prognoza trenutno nije dostupna. Pokušajte ponovo kasnije."


class GreskaApija(Exception):
    """Open-Meteo nije odgovorio, odgovorio je greškom ili je poslao neočekivan sadržaj."""


def _circuit_breaker():
    return CircuitBreaker(
        "open_meteo",
        current_app.config["CB_PRAG_GRESAKA"],
        current_app.config["CB_VREME_OTVORENOSTI_SEKUNDI"],
    )


def _kljuc(lat, lon):
    # Koordinate se zaokružuju na dve decimale (oko 1 km), pa bliske lokacije dele isti keš.
    # Vremenski model ionako ima rezoluciju od nekoliko kilometara
    return f"{lat:.2f}:{lon:.2f}"


def _preuzmi_sa_apija(lat, lon):
    """Jedan poziv ka Open-Meteo. Vraća sirov JSON odgovor ili baca GreskaApija."""
    parametri = {
        "latitude": lat,
        "longitude": lon,
        "daily": "temperature_2m_max,temperature_2m_min,wind_speed_10m_max,wind_direction_10m_dominant",
        # Pritisak ne postoji kao dnevna vrednost, pa se računa iz satnih vrednosti
        "hourly": "pressure_msl",
        "wind_speed_unit": "kmh",
        "timezone": "auto",
        "forecast_days": current_app.config["PROGNOZA_BROJ_DANA"],
    }
    url = f"{current_app.config['OPEN_METEO_URL']}?{urllib.parse.urlencode(parametri)}"
    try:
        with urllib.request.urlopen(url, timeout=current_app.config["PROGNOZA_TIMEOUT_SEKUNDI"]) as odgovor:
            return json.loads(odgovor.read().decode("utf-8"))
    except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError, ValueError) as greska:
        raise GreskaApija(str(greska)) from greska


def _zaokruzi(vrednost, decimale=1):
    return None if vrednost is None else round(float(vrednost), decimale)


def _obradi_odgovor(odgovor):
    """Iz odgovora API-ja pravi listu dana sa parametrima koji se prikazuju korisniku."""
    try:
        dnevno = odgovor["daily"]
        satno = odgovor["hourly"]

        # Satne vrednosti pritiska grupišu se po danu (vreme je oblika "2026-12-29T13:00")
        pritisak_po_danu = {}
        for vreme, pritisak in zip(satno["time"], satno["pressure_msl"]):
            if pritisak is not None:
                pritisak_po_danu.setdefault(vreme[:10], []).append(float(pritisak))

        dani = []
        for i, datum in enumerate(dnevno["time"]):
            pritisci = pritisak_po_danu.get(datum, [])
            dani.append(
                {
                    "datum": datum,
                    "temperatura_min": _zaokruzi(dnevno["temperature_2m_min"][i]),
                    "temperatura_max": _zaokruzi(dnevno["temperature_2m_max"][i]),
                    "vetar_brzina_max": _zaokruzi(dnevno["wind_speed_10m_max"][i]),
                    "vetar_pravac": _zaokruzi(dnevno["wind_direction_10m_dominant"][i], 0),
                    "pritisak_prosek": _zaokruzi(sum(pritisci) / len(pritisci)) if pritisci else None,
                    # Razlika najvišeg i najnižeg pritiska u toku dana: mera stabilnosti pritiska
                    "pritisak_promena": _zaokruzi(max(pritisci) - min(pritisci)) if pritisci else None,
                }
            )
    except (KeyError, IndexError, TypeError, ValueError) as greska:
        raise GreskaApija(f"Neočekivan format odgovora: {greska}") from greska

    if not dani:
        raise GreskaApija("Odgovor ne sadrži nijedan dan prognoze.")
    return dani


def prognoza_za_lokaciju(lokacija):
    """Vraća rečnik sa prognozom lokacije.

    Polja odgovora:
    - dostupna: da li postoji ikakav podatak za prikaz
    - aktuelna: False ako je prikazan poslednji sačuvani podatak jer API nije dostupan
    - dani, preuzeto (UNIX vreme preuzimanja sa API-ja), napomena
    """
    kljuc = _kljuc(lokacija.latitude, lokacija.longitude)
    kljuc_svezi = f"prognoza:sveza:{kljuc}"
    kljuc_rezerva = f"prognoza:rezerva:{kljuc}"

    sveza = kes.procitaj(kljuc_svezi)
    if sveza is not None:
        return {"dostupna": True, "aktuelna": True, **sveza, "napomena": None}

    cb = _circuit_breaker()
    if cb.dozvoli_poziv():
        try:
            dani = _obradi_odgovor(_preuzmi_sa_apija(lokacija.latitude, lokacija.longitude))
        except GreskaApija as greska:
            cb.zabelezi_neuspeh()
            current_app.logger.warning("Open-Meteo nije dostupan: %s", greska)
        else:
            cb.zabelezi_uspeh()
            podatak = {"dani": dani, "preuzeto": int(time.time())}
            kes.upisi(kljuc_svezi, podatak, current_app.config["KES_PROGNOZA_SEKUNDI"])
            kes.upisi(kljuc_rezerva, podatak, current_app.config["KES_PROGNOZA_REZERVA_SEKUNDI"])
            return {"dostupna": True, "aktuelna": True, **podatak, "napomena": None}

    # API nije dostupan (greška ili otvoren circuit breaker): poslednji uspešan podatak
    rezerva = kes.procitaj(kljuc_rezerva)
    if rezerva is not None:
        return {"dostupna": True, "aktuelna": False, **rezerva, "napomena": NAPOMENA_ZASTARELO}
    return {"dostupna": False, "aktuelna": False, "dani": [], "preuzeto": None, "napomena": PORUKA_NEDOSTUPNO}
