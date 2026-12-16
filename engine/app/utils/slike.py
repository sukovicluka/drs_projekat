import hashlib
import io

from flask import send_file

# Najveća dozvoljena veličina jedne slike (2 MB)
MAKS_VELICINA_SLIKE = 2 * 1024 * 1024

# Tip slike se određuje po prvim bajtovima sadržaja, a ne po imenu fajla
# ili po tipu koji je poslao klijent, jer se ta dva podatka lako lažiraju
_POTPISI = (
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"GIF87a", "image/gif"),
    (b"GIF89a", "image/gif"),
)


class GreskaSlike(Exception):
    def __init__(self, poruka):
        super().__init__(poruka)
        self.poruka = poruka


def _odredi_tip(sadrzaj):
    for potpis, tip in _POTPISI:
        if sadrzaj.startswith(potpis):
            return tip
    if len(sadrzaj) >= 12 and sadrzaj[:4] == b"RIFF" and sadrzaj[8:12] == b"WEBP":
        return "image/webp"
    return None


def procitaj_sliku(fajl):
    """Čita sliku poslatu kroz multipart formu i proverava tip i veličinu.

    Vraća par (sadrzaj, tip). Ako slika nije ispravna, baca GreskaSlike.
    """
    if fajl is None or not fajl.filename:
        raise GreskaSlike("Slika nije poslata.")

    # Čita se jedan bajt više od dozvoljenog, da bi se prekoračenje otkrilo
    # bez učitavanja celog fajla u memoriju
    sadrzaj = fajl.read(MAKS_VELICINA_SLIKE + 1)
    if not sadrzaj:
        raise GreskaSlike("Poslati fajl je prazan.")
    if len(sadrzaj) > MAKS_VELICINA_SLIKE:
        raise GreskaSlike("Slika može imati najviše 2 MB.")

    tip = _odredi_tip(sadrzaj)
    if tip is None:
        raise GreskaSlike("Dozvoljeni formati slike su JPG, PNG, GIF i WEBP.")
    return sadrzaj, tip


def posalji_sliku(sadrzaj, tip):
    """Vraća sliku iz baze kao HTTP odgovor.

    ETag je heš sadržaja: pregledač pri svakom prikazu pita server da li se slika
    promenila i dobija 304 bez sadržaja ako nije, a novu sliku čim je zamenjena.
    """
    return send_file(
        io.BytesIO(sadrzaj),
        mimetype=tip,
        etag=hashlib.md5(sadrzaj).hexdigest(),
        conditional=True,
        max_age=0,
    )
