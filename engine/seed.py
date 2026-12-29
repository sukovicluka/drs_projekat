"""Početni podaci: administratorski nalog, test korisnici, šifarnici i test lokacije.

Pokretanje: python seed.py (može više puta, postojeći podaci se preskaču).
"""
import struct
import zlib
from datetime import date
from decimal import Decimal

VRSTE_RIBE = (
    "Amur", "Babuška", "Bandar", "Bucov", "Brancin", "Cipal", "Deverika", "Grgeč", "Kečiga", "Klen",
    "Linjak", "Mrena", "Orada", "Pastrmka", "Skobalj", "Smuđ", "Som", "Šaran", "Štuka", "Zubatac",
)

OZNAKE = (
    ("nocni_ribolov", "Noćni ribolov"),
    ("besplatno", "Besplatno"),
    ("pogodno_za_decu", "Pogodno za decu"),
    ("potrebna_dozvola", "Potrebna dozvola"),
)


def napravi_korisnika(db, User, email, lozinka, **podaci):
    if User.query.filter_by(email=email).first():
        print(f"Preskačem, već postoji: {email}")
        return
    korisnik = User(email=email, **podaci)
    korisnik.postavi_lozinku(lozinka)
    db.session.add(korisnik)
    print(f"Kreiran korisnik: {email} ({podaci['uloga']})")


def napravi_sliku(nebo, voda, sirina=640, visina=360):
    """Pravi jednostavnu PNG sliku (nebo, horizont i voda sa talasima) bez dodatnih biblioteka."""

    def mesaj(a, b, t):
        return bytes(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

    horizont = int(visina * 0.45)
    redovi = []
    for y in range(visina):
        if y < horizont:
            boja = mesaj((250, 236, 214), nebo, 1 - y / horizont)
            red = boja * sirina
        else:
            t = (y - horizont) / (visina - horizont)
            boja = mesaj(voda, (11, 42, 60), t * 0.8)
            # Svetliji talasi u pravilnim razmacima
            if (y - horizont) % 18 in (0, 1):
                svetla = mesaj(boja, (255, 255, 255), 0.25)
                red = b"".join(svetla if (x // 40 + y // 18) % 2 else boja for x in range(sirina))
            else:
                red = boja * sirina
        redovi.append(b"\x00" + red)

    def blok(tip, podaci):
        return (
            struct.pack(">I", len(podaci)) + tip + podaci
            + struct.pack(">I", zlib.crc32(tip + podaci) & 0xFFFFFFFF)
        )

    return (
        b"\x89PNG\r\n\x1a\n"
        + blok(b"IHDR", struct.pack(">IIBBBBB", sirina, visina, 8, 2, 0, 0, 0))
        + blok(b"IDAT", zlib.compress(b"".join(redovi), 9))
        + blok(b"IEND", b"")
    )


TEST_LOKACIJE = (
    {
        "autor": "petar@test.rs",
        "naziv": "Dunav kod Banatske Palanke",
        "latitude": 44.8226, "longitude": 21.3385,
        "tip_vode": "reka", "tezina": "srednji",
        "vrste": ("Som", "Smuđ", "Šaran", "Deverika"),
        "oznake": ("nocni_ribolov", "potrebna_dozvola"),
        "sezona": ["prolece", "leto", "jesen"], "doba_dana": ["jutro", "vece", "noc"],
        "trajanje": "Ceo dan ili noćenje", "broj_ribolovaca": 4,
        "oprema": "Jači štap za soma (3 m, 100–300 g), mašinica sa kočnicom, upredenica 0,30 mm. "
                  "Mamci: glista u buketu, pijavica, živa riba za smuđa.",
        "tehnika": "1. Postaviti se na ivicu dubokog kanala ispod sprudova.\n"
                   "2. Za soma loviti sa dna ili bućkalicom u sumrak.\n"
                   "3. Smuđa tražiti uz kamenjar, varalicom vođenom po dnu.",
        "slika": ((120, 170, 200), (40, 110, 140)),
    },
    {
        "autor": "petar@test.rs",
        "naziv": "Savsko jezero, Beograd",
        "latitude": 44.7877, "longitude": 20.4114,
        "tip_vode": "jezero", "tezina": "pocetnik",
        "vrste": ("Šaran", "Babuška", "Deverika", "Štuka"),
        "oznake": ("besplatno", "pogodno_za_decu"),
        "sezona": ["prolece", "leto", "jesen"], "doba_dana": ["jutro", "dan"],
        "trajanje": "3–4 sata", "broj_ribolovaca": 2,
        "oprema": "Feeder ili plovak, najlon 0,20 mm, udice br. 10–14. Mamci: kukuruz, crvi, hrana za primamljivanje.",
        "tehnika": "1. Zahraniti mesto pre početka.\n2. Loviti na 15–25 m od obale.\n"
                   "3. Na Adi je ribolov dozvoljen samo na označenim mestima.",
        "slika": ((150, 190, 215), (60, 140, 150)),
    },
    {
        "autor": "petar@test.rs",
        "naziv": "Kanal DTD kod Kaća",
        "latitude": 45.2869, "longitude": 19.9417,
        "tip_vode": "kanal", "tezina": "srednji",
        "vrste": ("Amur", "Šaran", "Linjak"),
        "oznake": ("potrebna_dozvola",),
        "sezona": ["leto", "jesen"], "doba_dana": ["jutro", "vece"],
        "trajanje": "4–6 sati", "broj_ribolovaca": 3,
        "oprema": "Šaranski štap 3,6 m, bojli i pelete, montaža sa olovom 80 g.",
        "tehnika": "1. Loviti uz trsku na suprotnoj strani kanala.\n2. Koristiti bojli 15–20 mm.\n"
                   "3. Amura privlačiti kukuruzom šećercem.",
        "slika": ((170, 200, 190), (70, 120, 90)),
    },
    {
        "autor": "ana@test.rs",
        "naziv": "Zlatarsko jezero",
        "latitude": 43.4227, "longitude": 19.8064,
        "tip_vode": "jezero", "tezina": "napredni",
        "vrste": ("Pastrmka", "Klen", "Grgeč"),
        "oznake": ("potrebna_dozvola",),
        "sezona": ["prolece", "jesen"], "doba_dana": ["jutro", "vece"],
        "trajanje": "Vikend", "broj_ribolovaca": 2,
        "oprema": "Spinning štap 2,4 m, varalice 5–12 g (blinkeri, voblerići), fluorokarbon 0,22 mm.",
        "tehnika": "1. Loviti sa čamca uz strme obale.\n2. Varalicu voditi sporo, na različitim dubinama.\n"
                   "3. Pastrmka je najaktivnija rano ujutru.",
        "slika": ((140, 170, 210), (30, 90, 120)),
    },
    {
        "autor": "ana@test.rs",
        "naziv": "Šljunkara kod Kovina",
        "latitude": 44.7476, "longitude": 20.9764,
        "tip_vode": "sljunkara", "tezina": "pocetnik",
        "vrste": ("Šaran", "Štuka", "Bandar"),
        "oznake": ("besplatno", "pogodno_za_decu", "nocni_ribolov"),
        "sezona": ["prolece", "leto"], "doba_dana": ["jutro", "dan", "vece"],
        "trajanje": "Pola dana", "broj_ribolovaca": 3,
        "oprema": "Plovak ili lagani feeder, crvi i kukuruz; za štuku žive ribice ili gumene varalice.",
        "tehnika": "1. Plićaci uz obalu su dobri za decu.\n2. Štuku tražiti uz potopljeno granje.\n"
                   "3. Šarana loviti na dubini 3–5 m.",
        "slika": ((200, 200, 180), (90, 140, 120)),
    },
    {
        "autor": "ana@test.rs",
        "naziv": "Bokokotorski zaliv, Herceg Novi",
        "latitude": 42.4531, "longitude": 18.5375,
        "tip_vode": "more", "tezina": "srednji",
        "vrste": ("Brancin", "Orada", "Cipal", "Zubatac"),
        "oznake": ("nocni_ribolov",),
        "sezona": ["leto", "jesen", "zima"], "doba_dana": ["vece", "noc"],
        "trajanje": "3–5 sati", "broj_ribolovaca": 2,
        "oprema": "Surfcasting ili spinning štap, mamci: morski crv, sipa, škampi; varalice za brancina.",
        "tehnika": "1. Loviti sa mola i stena u sumrak.\n2. Brancina varalicom uz penu talasa.\n"
                   "3. Oradu na crva sa dna, na peskovitom terenu.",
        "slika": ((110, 160, 220), (20, 90, 160)),
    },
)

# (email korisnika, naziv lokacije, ocena)
TEST_OCENE = (
    ("marko@test.rs", "Dunav kod Banatske Palanke", 5),
    ("jelena@test.rs", "Dunav kod Banatske Palanke", 4),
    ("marko@test.rs", "Savsko jezero, Beograd", 4),
    ("ana@test.rs", "Savsko jezero, Beograd", 3),
    ("jelena@test.rs", "Zlatarsko jezero", 5),
    ("petar@test.rs", "Zlatarsko jezero", 4),
    ("marko@test.rs", "Šljunkara kod Kovina", 3),
    ("petar@test.rs", "Bokokotorski zaliv, Herceg Novi", 5),
)

TEST_OMILJENE = (
    ("marko@test.rs", "Dunav kod Banatske Palanke"),
    ("marko@test.rs", "Zlatarsko jezero"),
    ("jelena@test.rs", "Savsko jezero, Beograd"),
    ("petar@test.rs", "Zlatarsko jezero"),
)

TEST_KOMENTARI = (
    ("marko@test.rs", "Dunav kod Banatske Palanke", "Odličan som",
     "Prošle subote som od 12 kg na pijavicu, oko ponoći. Preporuka za noćni ribolov."),
    ("jelena@test.rs", "Dunav kod Banatske Palanke", "Dobar pristup obali",
     "Lako se dolazi kolima do same vode, ima mesta za više ribolovaca."),
    ("marko@test.rs", "Zlatarsko jezero", "Pastrmka na blinker",
     "Ujutru su bile aktivne, najbolje na srebrni blinker od 8 g."),
)

# (email korisnika, naziv lokacije, vrsta ribe, težina u kg, dužina u cm, datum ulova)
TEST_ULOVI = (
    ("marko@test.rs", "Dunav kod Banatske Palanke", "Som", "12.00", "118.0", date(2026, 9, 12)),
    ("jelena@test.rs", "Dunav kod Banatske Palanke", "Smuđ", "3.40", "68.5", date(2026, 10, 3)),
    ("petar@test.rs", "Dunav kod Banatske Palanke", "Šaran", "7.80", "74.0", date(2026, 6, 20)),
    ("marko@test.rs", "Savsko jezero, Beograd", "Šaran", "4.25", "61.0", date(2026, 5, 17)),
    ("jelena@test.rs", "Kanal DTD kod Kaća", "Amur", "9.10", "86.0", date(2026, 8, 8)),
    ("marko@test.rs", "Zlatarsko jezero", "Pastrmka", "1.35", "47.5", date(2026, 4, 25)),
    ("ana@test.rs", "Šljunkara kod Kovina", "Šaran", "5.60", "66.0", date(2026, 5, 30)),
    ("petar@test.rs", "Bokokotorski zaliv, Herceg Novi", "Brancin", "2.70", "62.0", date(2026, 11, 14)),
)


def napravi_sifarnike(db, FishSpecies, Tag):
    for naziv in VRSTE_RIBE:
        if not FishSpecies.query.filter_by(naziv=naziv).first():
            db.session.add(FishSpecies(naziv=naziv))
    for kod, naziv in OZNAKE:
        if not Tag.query.filter_by(kod=kod).first():
            db.session.add(Tag(kod=kod, naziv=naziv))
    db.session.commit()


def napravi_lokacije(db, modeli):
    User, Location, FishSpecies, Tag, Rating, Favorite, Comment, Catch = modeli
    korisnik = {u.email: u for u in User.query.all()}

    for podaci in TEST_LOKACIJE:
        if Location.query.filter_by(naziv=podaci["naziv"]).first():
            print(f"Preskačem lokaciju, već postoji: {podaci['naziv']}")
            continue
        podaci = dict(podaci)
        autor = korisnik.get(podaci.pop("autor"))
        if autor is None:
            continue
        vrste = FishSpecies.query.filter(FishSpecies.naziv.in_(podaci.pop("vrste"))).all()
        oznake = Tag.query.filter(Tag.kod.in_(podaci.pop("oznake"))).all()
        nebo, voda = podaci.pop("slika")
        db.session.add(Location(
            autor=autor, vrste=vrste, oznake=oznake,
            slika=napravi_sliku(nebo, voda), slika_tip="image/png", **podaci,
        ))
        print(f"Kreirana lokacija: {podaci['naziv']}")
    db.session.commit()

    lokacija = {l.naziv: l for l in Location.query.all()}

    def par(email, naziv):
        # Test korisnik ili lokacija su možda obrisani u međuvremenu, tada se zapis preskače
        return korisnik.get(email), lokacija.get(naziv)

    for email, naziv, ocena in TEST_OCENE:
        k, l = par(email, naziv)
        if k is None or l is None:
            continue
        if not Rating.query.filter_by(korisnik_id=k.id, lokacija_id=l.id).first():
            db.session.add(Rating(korisnik_id=k.id, lokacija_id=l.id, ocena=ocena))
    for email, naziv in TEST_OMILJENE:
        k, l = par(email, naziv)
        if k is None or l is None:
            continue
        if db.session.get(Favorite, (k.id, l.id)) is None:
            db.session.add(Favorite(korisnik_id=k.id, lokacija_id=l.id))
    for email, naziv, naslov, tekst in TEST_KOMENTARI:
        k, l = par(email, naziv)
        if k is None or l is None:
            continue
        if not Comment.query.filter_by(korisnik_id=k.id, lokacija_id=l.id, naslov=naslov).first():
            db.session.add(Comment(korisnik_id=k.id, lokacija_id=l.id, naslov=naslov, tekst=tekst))
    for email, naziv, naziv_vrste, tezina, duzina, datum in TEST_ULOVI:
        k, l = par(email, naziv)
        vrsta = FishSpecies.query.filter_by(naziv=naziv_vrste).first()
        if k is None or l is None or vrsta is None:
            continue
        if not Catch.query.filter_by(
            korisnik_id=k.id, lokacija_id=l.id, vrsta_id=vrsta.id, datum_ulova=datum
        ).first():
            db.session.add(Catch(
                korisnik_id=k.id, lokacija_id=l.id, vrsta_id=vrsta.id,
                tezina_kg=Decimal(tezina), duzina_cm=Decimal(duzina), datum_ulova=datum,
            ))
    db.session.commit()


def main():
    from app import create_app
    from app.extensions import db
    from app.models import Catch, Comment, Favorite, FishSpecies, Location, Rating, Tag, Uloga, User
    from app.services import top_liste

    app = create_app()
    with app.app_context():
        zajednicko = {"drzava": "Srbija", "ulica": "Bulevar oslobođenja", "broj": "1"}

        napravi_korisnika(
            db, User, app.config["ADMIN_EMAIL"], app.config["ADMIN_LOZINKA"],
            ime="Admin", prezime="Platforme", datum_rodjenja=date(1990, 1, 1),
            pol="muski", uloga=Uloga.ADMIN, **zajednicko,
        )
        napravi_korisnika(
            db, User, "marko@test.rs", "Test1234",
            ime="Marko", prezime="Marković", datum_rodjenja=date(1995, 5, 12),
            pol="muski", uloga=Uloga.RIBOLOVAC, **zajednicko,
        )
        napravi_korisnika(
            db, User, "jelena@test.rs", "Test1234",
            ime="Jelena", prezime="Jovanović", datum_rodjenja=date(1998, 9, 3),
            pol="zenski", uloga=Uloga.RIBOLOVAC, **zajednicko,
        )
        napravi_korisnika(
            db, User, "petar@test.rs", "Test1234",
            ime="Petar", prezime="Petrović", datum_rodjenja=date(1988, 3, 20),
            pol="muski", uloga=Uloga.AUTOR, **zajednicko,
        )
        napravi_korisnika(
            db, User, "ana@test.rs", "Test1234",
            ime="Ana", prezime="Anić", datum_rodjenja=date(1992, 7, 8),
            pol="zenski", uloga=Uloga.AUTOR, **zajednicko,
        )
        db.session.commit()

        napravi_sifarnike(db, FishSpecies, Tag)
        napravi_lokacije(db, (User, Location, FishSpecies, Tag, Rating, Favorite, Comment, Catch))
        # Podaci su upisani mimo ruta, pa se keš ovde ručno briše
        top_liste.ponisti_sve()


if __name__ == "__main__":
    main()
