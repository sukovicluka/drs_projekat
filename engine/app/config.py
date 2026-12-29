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
