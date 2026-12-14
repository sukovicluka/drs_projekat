"""Slanje imejlova u zasebnom worker procesu (multiprocessing).

HTTP zahtev samo ubaci poruku u red (multiprocessing.Queue) i odmah vraća odgovor,
a worker proces u pozadini preuzima poruke iz reda i šalje ih preko SMTP-a.
Worker se pokreće pri prvom slanju i radi dok radi i server.
"""
import multiprocessing
import smtplib
import threading
from email.message import EmailMessage

from flask import current_app

# "spawn" pokreće potpuno nov Python proces, što je bezbedno i kada server koristi niti
_kontekst = multiprocessing.get_context("spawn")
_red = None
_proces = None
_brava = threading.Lock()


def _posalji(smtp, primalac, naslov, tekst):
    if not smtp["host"]:
        print(f"[email] SMTP nije podešen, poruka za {primalac} nije poslata: {naslov}", flush=True)
        return

    poruka = EmailMessage()
    poruka["From"] = smtp["posiljalac"] or smtp["korisnik"]
    poruka["To"] = primalac
    poruka["Subject"] = naslov
    poruka.set_content(tekst)

    with smtplib.SMTP(smtp["host"], smtp["port"], timeout=20) as server:
        server.starttls()
        if smtp["korisnik"]:
            server.login(smtp["korisnik"], smtp["lozinka"])
        server.send_message(poruka)
    print(f"[email] Poslato na {primalac}: {naslov}", flush=True)


def _petlja_workera(red, smtp):
    """Glavna petlja worker procesa: čeka poruke iz reda i šalje ih jednu po jednu."""
    while True:
        posao = red.get()
        if posao is None:  # signal za gašenje
            break
        try:
            _posalji(smtp, posao["primalac"], posao["naslov"], posao["tekst"])
        except Exception as greska:
            # Greška pri slanju jedne poruke ne sme da obori worker
            print(f"[email] Greška pri slanju na {posao['primalac']}: {greska}", flush=True)


def _obezbedi_workera():
    global _red, _proces
    with _brava:
        if _proces is not None and _proces.is_alive():
            return
        smtp = {
            "host": current_app.config["SMTP_HOST"],
            "port": current_app.config["SMTP_PORT"],
            "korisnik": current_app.config["SMTP_KORISNIK"],
            "lozinka": current_app.config["SMTP_LOZINKA"],
            "posiljalac": current_app.config["SMTP_POSILJALAC"],
        }
        _red = _kontekst.Queue()
        _proces = _kontekst.Process(target=_petlja_workera, args=(_red, smtp), daemon=True, name="email-worker")
        _proces.start()


def posalji_email(primalac, naslov, tekst):
    """Stavlja imejl u red za slanje i odmah se vraća (ne blokira HTTP zahtev)."""
    _obezbedi_workera()
    _red.put({"primalac": primalac, "naslov": naslov, "tekst": tekst})
