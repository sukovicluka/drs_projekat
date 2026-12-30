import os
from datetime import timedelta

from dotenv import load_dotenv

# Učitavanje promenljivih iz .env fajla (ako postoji)
load_dotenv()


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "promeni-me")

    # Baza podataka (MySQL preko PyMySQL drajvera)
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL", "mysql+pymysql://root:root@localhost:3306/drs_ribolov"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True, "pool_recycle": 280}

    # Redis
    REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # JWT: token traje 60 minuta, dovoljno za jednu sesiju rada,
    # a dovoljno kratko da ukradeni token brzo postane neupotrebljiv
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "promeni-me-jwt")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=int(os.getenv("JWT_TRAJANJE_MINUTA", "60")))

    # Zaštita prijave: posle 3 neuspešna pokušaja blokada od 15 minuta
    LOGIN_MAX_POKUSAJA = int(os.getenv("LOGIN_MAX_POKUSAJA", "3"))
    LOGIN_BLOKADA_SEKUNDI = int(os.getenv("LOGIN_BLOKADA_SEKUNDI", "900"))

    # Keš top lista: 5 minuta. Promene ionako odmah brišu keš, a TTL je dodatna zaštita
    # koja ograničava koliko dugo zastareo podatak može da ostane
    KES_TOP_LISTE_SEKUNDI = int(os.getenv("KES_TOP_LISTE_SEKUNDI", "300"))

    # Vremenska prognoza (Open-Meteo)
    OPEN_METEO_URL = os.getenv("OPEN_METEO_URL", "https://api.open-meteo.com/v1/forecast")
    # Ako API ne odgovori za 5 sekundi, poziv se prekida i računa kao neuspeh
    PROGNOZA_TIMEOUT_SEKUNDI = float(os.getenv("PROGNOZA_TIMEOUT_SEKUNDI", "5"))
    # Broj dana prognoze (specifikacija traži 3 do 5)
    PROGNOZA_BROJ_DANA = int(os.getenv("PROGNOZA_BROJ_DANA", "5"))
    # Sveža prognoza važi 30 minuta: Open-Meteo osvežava modele na sat vremena,
    # pa češći pozivi ne donose nove podatke, a 30 minuta drži prikaz dovoljno aktuelnim
    KES_PROGNOZA_SEKUNDI = int(os.getenv("KES_PROGNOZA_SEKUNDI", "1800"))
    # Poslednji uspešan podatak čuva se 3 dana, za prikaz kada API nije dostupan
    KES_PROGNOZA_REZERVA_SEKUNDI = int(os.getenv("KES_PROGNOZA_REZERVA_SEKUNDI", "259200"))

    # Circuit breaker: posle 3 uzastopna neuspeha veza se otvara na 60 sekundi,
    # a zatim se jednim probnim pozivom proverava da li je API ponovo dostupan
    CB_PRAG_GRESAKA = int(os.getenv("CB_PRAG_GRESAKA", "3"))
    CB_VREME_OTVORENOSTI_SEKUNDI = int(os.getenv("CB_VREME_OTVORENOSTI_SEKUNDI", "60"))

    # Dozvoljeni origin-i klijenta (CORS i WebSocket), odvojeni zarezom
    CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")]

    # SMTP za slanje imejlova (npr. Gmail sa app password-om)
    SMTP_HOST = os.getenv("SMTP_HOST", "")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_KORISNIK = os.getenv("SMTP_KORISNIK", "")
    SMTP_LOZINKA = os.getenv("SMTP_LOZINKA", "")
    SMTP_POSILJALAC = os.getenv("SMTP_POSILJALAC", "")

    # Maksimalna veličina zahteva (slike): 5 MB
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024

    # Početni administratorski nalog (koristi ga seed.py)
    ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@ribolov.rs")
    ADMIN_LOZINKA = os.getenv("ADMIN_LOZINKA", "Admin123!")
