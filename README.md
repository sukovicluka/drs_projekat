# Platforma za razmenu ribolovnih lokacija i ulova

Projekat iz predmeta Distribuirani računarski sistemi 2026/2027.

## Arhitektura

| Komponenta | Tehnologija | Port |
|---|---|---|
| Client | React + Vite (u Docker-u serviran preko nginx-a) | 3000 (Docker), 5173 (razvoj) |
| Engine | Python Flask + Flask-SocketIO | 5000 |
| Database | MySQL 8 (SQLAlchemy ORM, Flask-Migrate) | 3307 → 3306 |
| Redis | Redis 7 | 6380 → 6379 |

Klijent komunicira isključivo sa Engine-om (REST + WebSocket). Engine je jedini koji pristupa bazi i Redis-u.

```
drs_projekat/
├── engine/            # Flask aplikacija
│   ├── app/
│   │   ├── models/    # SQLAlchemy modeli
│   │   ├── routes/    # REST rute (blueprint-ovi)
│   │   ├── services/  # poslovna logika (zaštita prijave, crna lista, zahtevi)
│   │   ├── workers/   # zasebni procesi (multiprocessing)
│   │   ├── sockets/   # WebSocket događaji
│   │   └── utils/     # dekoratori, validacija, obrada grešaka
│   ├── migrations/    # Alembic migracije
│   ├── seed.py        # početni podaci
│   ├── run.py         # pokretanje tokom razvoja
│   └── wsgi.py        # ulazna tačka za gunicorn i flask CLI
├── client/            # React aplikacija
│   └── src/
│       ├── api/       # pozivi ka Engine-u (axios)
│       ├── context/   # stanje prijavljenog korisnika
│       ├── routes/    # zaštićene rute
│       ├── pages/     # stranice
│       └── components/
└── docker-compose.yml
```

## Pokretanje preko Docker-a

```bash
cp engine/.env.example engine/.env      # popuniti SMTP podatke
cp .env.example .env                    # opciono, adrese za više računara
docker compose up -d --build
```

Aplikacija je dostupna na http://localhost:3000. Engine pri pokretanju sam primenjuje migracije i ubacuje početne podatke.

## Pokretanje tokom razvoja

```bash
# baza i Redis
docker compose up -d db redis

# Engine
cd engine
cp .env.example .env
pipenv install
pipenv run flask --app wsgi db upgrade
pipenv run python seed.py
pipenv run python run.py

# Client (u drugom terminalu)
cd client
cp .env.example .env
npm install
npm run dev
```

Seed pravi i šifarnike (vrste ribe, oznake lokacija) i šest test lokacija sa ocenama, omiljenima i komentarima.

Nova migracija posle izmene modela: `pipenv run flask --app wsgi db migrate -m "opis"`, pa `db upgrade`.

## Test nalozi (seed.py)

| Email | Lozinka | Uloga |
|---|---|---|
| admin@ribolov.rs | Admin123! | admin |
| petar@test.rs | Test1234 | autor |
| ana@test.rs | Test1234 | autor |
| marko@test.rs | Test1234 | ribolovac |
| jelena@test.rs | Test1234 | ribolovac |

## Pokretanje na više računara

Svaka komponenta dobija adrese ostalih kroz env promenljive:

- računar sa bazom (i Redis-om): `docker compose up -d db redis`
- računar sa Engine-om: u `engine/.env` upisati `DATABASE_URL` i `REDIS_URL` sa IP adresom računara sa bazom,
  a `CORS_ORIGINS` sa adresom klijenta
- računar sa klijentom: `VITE_API_URL` (ili `ENGINE_URL` u `.env` pri Docker build-u) sa IP adresom Engine-a

## REST API

Sve rute imaju prefiks `/api`. Zaštićene rute zahtevaju zaglavlje `Authorization: Bearer <token>`.
Greške se vraćaju kao `{"error": "poruka"}`, a greške validacije dodatno sadrže `polja`.

| Metoda | Ruta | Pristup | Opis |
|---|---|---|---|
| POST | `/auth/register` | svi | registracija (uloga `ribolovac`) |
| POST | `/auth/login` | svi | prijava, vraća JWT |
| POST | `/auth/logout` | prijavljeni | odjava (token na crnu listu) |
| GET | `/auth/me` | prijavljeni | podaci prijavljenog korisnika |
| PUT | `/users/me` | prijavljeni | izmena sopstvenog profila (sva polja iz registracije, bez lozinke i uloge) |
| PUT | `/users/me/lozinka` | prijavljeni | promena lozinke `{"stara_lozinka": "...", "nova_lozinka": "..."}` |
| PUT | `/users/me/slika` | prijavljeni | slika profila (multipart polje `slika`, JPG/PNG/GIF/WEBP, najviše 2 MB) |
| DELETE | `/users/me/slika` | prijavljeni | uklanjanje slike profila |
| GET | `/users/<id>/slika` | svi | slika profila (javna, jer je `<img>` učitava bez JWT zaglavlja) |
| GET | `/locations/sifarnici` | prijavljeni | vrste ribe i dodatne oznake (za formu lokacije) |
| GET | `/locations?omiljene=1&autor_id=` | prijavljeni | lista lokacija (opciono samo omiljene ili lokacije jednog autora) |
| GET | `/locations/<id>` | prijavljeni | detalji lokacije, sa prosečnom ocenom, sopstvenom ocenom i oznakom omiljene |
| POST | `/locations` | autor | nova lokacija (multipart: `podaci` kao JSON i obavezna `slika`) |
| PUT | `/locations/<id>` | autor te lokacije | izmena (multipart: `podaci` kao JSON, `slika` opciono) |
| DELETE | `/locations/<id>` | autor te lokacije | brisanje lokacije (sa ocenama, omiljenima i komentarima) |
| GET | `/locations/<id>/slika` | svi | slika lokacije |
| PUT | `/locations/<id>/ocena` | ribolovac, autor (ne autor te lokacije) | ocena `{"ocena": 1-5}`, ponovno slanje menja postojeću ocenu |
| POST / DELETE | `/locations/<id>/omiljene` | ribolovac, autor | dodavanje u omiljene i uklanjanje iz omiljenih |
| GET | `/locations/<id>/komentari` | prijavljeni | komentari lokacije, najnoviji prvi |
| POST | `/locations/<id>/komentari` | ribolovac, autor | komentar (multipart: `naslov`, `tekst`, opciono `slika` ulova) |
| GET | `/locations/komentari/<id>/slika` | svi | slika ulova iz komentara |
| POST | `/role-requests` | ribolovac | zahtev za ulogu autora |
| GET | `/role-requests/moj` | prijavljeni | poslednji sopstveni zahtev |
| GET | `/admin/users` | admin | lista svih korisnika |
| DELETE | `/admin/users/<id>` | admin | brisanje korisničkog naloga |
| GET | `/admin/role-requests?status=` | admin | lista zahteva (`na_cekanju`, `odobren`, `odbijen`) |
| PUT | `/admin/role-requests/<id>` | admin | odluka `{"odluka": "odobren"/"odbijen", "razlog": "..."}` |

### Ribolovne lokacije: pravila i odluke

- Lokaciju objavljuje samo korisnik sa ulogom `autor`. Menja je i briše isključivo autor te lokacije.
- Koordinate su obavezne: latitude od -90 do 90, longitude od -180 do 180.
- Tip vode se bira sa liste (reka, jezero, kanal, more, šljunkara, ostalo). Težina može biti početnik, srednji ili napredni.
  Ciljna riba je jedna ili više vrsta iz šifarnika. Sezona i doba dana su jedna ili više vrednosti.
  Preporučeni broj ribolovaca je od 1 do 50.
- Slika lokacije je obavezna pri objavi (specifikacija kao opcionu navodi samo sliku ulova). Pri izmeni je nova slika opciona.
- Slike se čuvaju u bazi (BLOB). Dozvoljeni su JPG, PNG, GIF i WEBP do 2 MB, a tip se proverava po sadržaju fajla.
- Ocenjuju ostali korisnici, ocenom od 1 do 5. Autor ne ocenjuje sopstvenu lokaciju, a jedan korisnik ima jednu ocenu po lokaciji.
- Ocenjivanje, omiljene i komentari su za ribolovce i autore. Administrator lokacije samo pregleda.
- **Brisanje autora:** kada administrator obriše nalog autora, brišu se i sve njegove lokacije,
  zajedno sa ocenama, omiljenima i komentarima na njima (`ON DELETE CASCADE`). Brišu se i ocene, omiljene i komentari
  koje je obrisani korisnik ostavio na tuđim lokacijama. Tako u bazi ne ostaju lokacije bez autora.

### WebSocket

Klijent se povezuje sa tokenom: `io(URL, { auth: { token } })`. Konekcija bez ispravnog tokena se odbija.
Administratori su u sobi `admin` i primaju događaje `novi_zahtev` i `zahtev_obradjen`.

## Redis

| Ključ | TTL | Namena |
|---|---|---|
| `prijava:neuspeh:<email>` | 15 min | broj neuspešnih prijava |
| `prijava:blokada:<email>` | 15 min | blokada posle 3 neuspešne prijave |
| `jwt:crna_lista:<jti>` | preostalo trajanje tokena | odjavljeni tokeni |

JWT token traje 60 minuta. To je dovoljno za jednu sesiju rada, a dovoljno kratko da ukraden token
brzo postane neupotrebljiv. Ključ na crnoj listi živi tačno onoliko koliko bi token još važio,
pa se Redis sam čisti.

## Procesi

Imejl obaveštenja (odluka o zahtevu za ulogu autora) šalje zaseban worker proces (`multiprocessing`).
HTTP zahtev samo stavlja poruku u `multiprocessing.Queue` i odmah vraća odgovor, a worker proces
preuzima poruke iz reda i šalje ih preko SMTP-a (npr. Gmail sa app password-om).
