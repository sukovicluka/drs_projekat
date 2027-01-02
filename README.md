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

Seed pravi i šifarnike (vrste ribe, oznake lokacija) i šest test lokacija sa ocenama, omiljenima, komentarima i ulovima.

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

Projekat se klonira na sva tri računara, koji moraju biti u istoj mreži. Primer adresa:

| Računar | Komponente | Primer IP adrese | Portovi koji moraju biti dostupni |
|---|---|---|---|
| 1 | MySQL i Redis | 192.168.1.10 | 3307, 6380 |
| 2 | Engine | 192.168.1.11 | 5000 |
| 3 | Client | 192.168.1.12 | 3000 |

Prave adrese se dobijaju komandom `ipconfig` (Windows) ili `ip addr` (Linux). Na svakom računaru se podešava
`.env` u korenu projekta (kopija `.env.example`), a komande se pokreću ovim redom.

**Računar 1 (baza i Redis)**

```bash
docker compose up -d db redis
```

**Računar 2 (Engine)**: pored `.env` u korenu potreban je i `engine/.env` (JWT i SMTP podaci).

```
# .env u korenu projekta
DATABASE_URL=mysql+pymysql://root:root@192.168.1.10:3307/drs_ribolov
REDIS_URL=redis://192.168.1.10:6380/0
CLIENT_URL=http://192.168.1.12:3000
```

```bash
docker compose up -d --build --no-deps engine
```

**Računar 3 (Client)**

```
# .env u korenu projekta
ENGINE_URL=http://192.168.1.11:5000
```

```bash
docker compose up -d --build --no-deps client
```

Aplikacija se otvara na adresi `http://192.168.1.12:3000`.

- `--no-deps` sprečava da se na istom računaru pokrenu i servisi od kojih komponenta zavisi (npr. lokalna baza).
- Lozinka u `DATABASE_URL` mora biti ista kao `MYSQL_ROOT_PASSWORD` na računaru sa bazom.
- `CLIENT_URL` mora biti tačno adresa koja se otvara u pregledaču, inače CORS odbija zahteve i WebSocket konekciju.
- `ENGINE_URL` se ugrađuje u klijent pri build-u, pa je posle promene adrese potreban ponovni `--build`.
- Ako konekcija ne uspeva, proveriti da li zaštitni zid (firewall) propušta navedene portove.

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
| GET | `/locations/<id>/prognoza` | prijavljeni | prognoza za 5 dana sa ocenom povoljnosti po danu (uvek 200, vidi polja `dostupna` i `aktuelna`) |
| GET | `/top/lokacije` | prijavljeni | pet najpopularnijih lokacija (iz keša) |
| GET | `/top/autori` | prijavljeni | pet najbolje ocenjenih autora (iz keša) |
| POST | `/role-requests` | ribolovac | zahtev za ulogu autora |
| GET | `/role-requests/moj` | prijavljeni | poslednji sopstveni zahtev |
| GET | `/admin/users` | admin | lista svih korisnika |
| GET | `/admin/statistika` | admin | broj korisnika (autora i ribolovaca, bez administratora) i broj lokacija |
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
  zajedno sa ocenama, omiljenima, komentarima i ulovima na njima (`ON DELETE CASCADE`). Brišu se i ocene, omiljene, komentari i ulovi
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
| `kes:top:lokacije` | 5 min | pet najpopularnijih lokacija |
| `kes:top:autori` | 5 min | pet najbolje ocenjenih autora |
| `kes:prognoza:sveza:<lat>:<lon>` | 30 min | sveža prognoza (koordinate zaokružene na dve decimale) |
| `kes:prognoza:rezerva:<lat>:<lon>` | 3 dana | poslednja uspešno preuzeta prognoza, za prikaz kada API nije dostupan |
| `cb:open_meteo` | bez TTL-a | stanje circuit breaker-a (heš sa poljima `stanje`, `greske`, `otvoren_do`) |
| `cb:open_meteo:proba` | 60 s | obezbeđuje da u poluotvorenom stanju prođe samo jedan probni poziv |

JWT token traje 60 minuta. To je dovoljno za jednu sesiju rada, a dovoljno kratko da ukraden token
brzo postane neupotrebljiv. Ključ na crnoj listi živi tačno onoliko koliko bi token još važio,
pa se Redis sam čisti.

### Keširanje i invalidacija

Koristi se cache-aside pristup (`services/kes.py`): podatak se prvo traži u Redis-u, a ako ga nema,
računa se iz baze i upisuje sa TTL-om. Keš se briše odmah posle uspešnog upisa u bazu, pa sledeći zahtev
dobija sveže podatke. TTL od 5 minuta (`KES_TOP_LISTE_SEKUNDI`) je dodatna zaštita: ako se keš upiše baš u trenutku
promene, zastareo podatak ostaje najviše toliko.

| Promena | Lokacije | Autori |
|---|---|---|
| dodavanje, izmena ili brisanje lokacije | briše se | briše se |
| nova ili izmenjena ocena | briše se | briše se |
| dodavanje u omiljene i uklanjanje iz omiljenih | briše se | – |
| izmena podataka na profilu | briše se | briše se |
| promena slike profila | – | briše se |
| brisanje korisničkog naloga | briše se | briše se |

- **Najpopularnije lokacije** se rangiraju po prosečnoj oceni, a pri istoj oceni po broju omiljenih.
- **Ocena autora** je srednja vrednost prosečnih ocena njegovih ocenjenih lokacija. Svaka ocenjena lokacija vredi jednako,
  a neocenjene se ne računaju. Pri istoj oceni prednost ima autor sa više dobijenih ocena.

## Prognoza za ribolov

Engine preuzima prognozu sa Open-Meteo po koordinatama lokacije (`services/prognoza.py`), za 5 dana:
minimalnu i maksimalnu temperaturu vazduha, najveću brzinu i preovlađujući pravac vetra i atmosferski pritisak
(prosek i dnevna promena, izračunati iz satnih vrednosti). Poziv ima timeout od 5 s.

Tok jednog zahteva:
1. Ako u kešu postoji sveža prognoza, vraća se ona i API se ne poziva.
2. Inače, ako circuit breaker dozvoljava, prognoza se preuzima i upisuje u keš kao sveža (30 min) i kao rezervna kopija (3 dana).
3. Ako API ne odgovori ili je circuit breaker otvoren, vraća se rezervna kopija uz napomenu da možda nije aktuelna
   (`aktuelna: false`). Ako ni nje nema, vraća se `dostupna: false` i poruka da prognoza trenutno nije dostupna.

Na stranici lokacije prognoza se učitava posebnim zahtevom, pa njena greška ne utiče na ostatak stranice.

**TTL:** sveža prognoza važi 30 minuta, jer Open-Meteo osvežava modele na sat vremena, pa češći pozivi ne donose nove podatke.
Rezervna kopija živi 3 dana, jer posle toga prognoza za naredne dane gubi smisao.

### Circuit breaker

Sopstvena implementacija (`services/circuit_breaker.py`). Stanje je u Redis-u, pa ga dele sve niti i procesi Engine-a.

| Stanje | Ponašanje | Prelaz |
|---|---|---|
| zatvoren | pozivi idu normalno, uzastopne greške se broje | posle 3 uzastopne greške → otvoren |
| otvoren | API se ne poziva, odmah se koristi rezervna kopija | posle 60 s → poluotvoren |
| poluotvoren | propušta se samo jedan probni poziv | uspeh → zatvoren, neuspeh → otvoren |

Greškom se smatraju timeout, greška mreže, HTTP greška i neočekivan format odgovora. Pragovi se menjaju u `.env`
(`CB_PRAG_GRESAKA`, `CB_VREME_OTVORENOSTI_SEKUNDI`). Prag od 3 greške ne otvara prekidač zbog jedne slučajne greške,
a 60 s je dovoljno da se spoljni servis oporavi, a opet kratko da se sveži podaci brzo vrate.

### Ocena povoljnosti

Računa se za svaki dan prognoze (`services/povoljnost.py`):

```
ocena = 0.40 · T + 0.35 · V + 0.25 · P     (svaki parametar 0-100, rezultat se zaokružuje na ceo broj)
```

| Parametar | Ulaz | 100 poena | 0 poena | Obrazloženje |
|---|---|---|---|---|
| T, temperatura (40%) | t = (min + max) / 2 | 12 °C ≤ t ≤ 22 °C | t ≤ 0 °C ili t ≥ 32 °C | većina slatkovodnih riba je najaktivnija na umerenoj temperaturi; na hladnoći usporava, a na vrućini se povlači u dubinu |
| V, vetar (35%) | najveća brzina v (km/h) | v ≤ 15 | v ≥ 40 | slab vetar talasa vodu i obogaćuje je kiseonikom, a jak otežava zabacivanje i boravak na vodi |
| P, stabilnost pritiska (25%) | Δp = max − min u toku dana (hPa) | Δp ≤ 2 | Δp ≥ 10 | nagla promena pritiska znači dolazak fronta, kada riba slabo uzima mamac |

Između granica ocena parametra se menja linearno. Ako neki parametar nedostaje, ocena se računa iz ostalih
(deli se zbirom njihovih težina). Kategorije: 0–39 nepovoljni, 40–69 umereni, 70–100 povoljni uslovi.
Preporuka zavisi od kategorije i od parametra sa najnižom ocenom.

Primer: t = 5.65 °C (T = 47), v = 9 km/h (V = 100), Δp = 4 hPa (P = 75) daje 0.40 · 47 + 0.35 · 100 + 0.25 · 75 ≈ 73, povoljni uslovi.

## Procesi

Imejl obaveštenja (odluka o zahtevu za ulogu autora) šalje zaseban worker proces (`multiprocessing`).
HTTP zahtev samo stavlja poruku u `multiprocessing.Queue` i odmah vraća odgovor, a worker proces
preuzima poruke iz reda i šalje ih preko SMTP-a (npr. Gmail sa app password-om).

Ocenu povoljnosti računa zaseban worker proces (`workers/ocena_worker.py`). Koristi se `multiprocessing.Pool`
sa jednim procesom, koji se pravi pri prvom zahtevu i ostaje aktivan. Ruta za prognozu mu šalje dane prognoze
i čeka rezultat najviše 10 s. Ako izračunavanje ne uspe, prognoza se i dalje prikazuje, samo bez ocene.
