import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listaZahteva, statistika } from '../api/admin'
import { porukaGreske } from '../api/klijent'
import { mojZahtev, posaljiZahtev } from '../api/zahtevi'
import Ikona from '../components/Ikona'
import Talasi from '../components/Talasi'
import TopListe from '../components/TopListe'
import { useAuth } from '../context/useAuth'
import { NAZIVI_ULOGA } from '../utils/uloge'

function pozdrav() {
  const sat = new Date().getHours()
  if (sat < 5) return 'Laku noć'
  if (sat < 12) return 'Dobro jutro'
  if (sat < 18) return 'Dobar dan'
  return 'Dobro veče'
}

// Koraci do uloge autora; aktivni korak zavisi od statusa poslednjeg zahteva
function KoraciZahteva({ zahtev }) {
  const korak = !zahtev || zahtev.status === 'odbijen' ? 1 : zahtev.status === 'na_cekanju' ? 2 : 3
  const koraci = [
    { naslov: 'Pošaljite zahtev', opis: 'Jednim klikom, bez dodatnih podataka.' },
    { naslov: 'Administrator odlučuje', opis: 'Zahtev se pregleda u najkraćem roku.' },
    { naslov: 'Stiže imejl', opis: 'Obaveštenje o odluci na vašu adresu.' },
  ]
  return (
    <ol className="koraci">
      {koraci.map((k, i) => (
        <li key={k.naslov} className={i + 1 < korak ? 'zavrsen' : i + 1 === korak ? 'aktivan' : ''}>
          <span className="korak-broj">{i + 1 < korak ? <Ikona ime="potvrda" velicina={16} /> : i + 1}</span>
          <div>
            <strong>{k.naslov}</strong>
            <small>{k.opis}</small>
          </div>
        </li>
      ))}
    </ol>
  )
}

// Deo za ribolovca: slanje zahteva za ulogu autora i prikaz statusa
function PostaniAutor() {
  const { osvezi } = useAuth()
  const [zahtev, setZahtev] = useState(null)
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)

  useEffect(() => {
    mojZahtev()
      .then(async (z) => {
        setZahtev(z)
        // Ako je zahtev u međuvremenu odobren, osvežava se uloga korisnika
        if (z?.status === 'odobren') await osvezi()
      })
      .catch(() => {})
  }, [osvezi])

  const naSlanje = async () => {
    setGreska('')
    setSalje(true)
    try {
      setZahtev(await posaljiZahtev())
    } catch (err) {
      setGreska(porukaGreske(err))
    } finally {
      setSalje(false)
    }
  }

  const naCekanju = zahtev?.status === 'na_cekanju'

  return (
    <section className="kartica istaknuta">
      <div className="kartica-zaglavlje">
        <span className="kartica-ikona narandzasta"><Ikona ime="pero" velicina={22} /></span>
        <div>
          <h2>Postanite autor</h2>
          <p className="napomena">
            Kao ribolovac pregledate lokacije i beležite ulov. Kao autor možete i da objavljujete sopstvene
            ribolovne lokacije.
          </p>
        </div>
      </div>

      <KoraciZahteva zahtev={zahtev} />

      {naCekanju && (
        <p className="poruka info"><Ikona ime="sat" /> Vaš zahtev čeka odluku administratora.</p>
      )}
      {zahtev?.status === 'odbijen' && (
        <div className="poruka greska">
          <Ikona ime="odbij" />
          <div>
            Poslednji zahtev je odbijen.
            <div className="razlog">„{zahtev.razlog_odbijanja}“</div>
          </div>
        </div>
      )}
      {greska && <p className="poruka greska">{greska}</p>}

      {!naCekanju && (
        <button className="dugme" onClick={naSlanje} disabled={salje}>
          {salje ? 'Slanje...' : zahtev?.status === 'odbijen' ? 'Pošalji novi zahtev' : 'Pošalji zahtev za ulogu autora'}
        </button>
      )}
    </section>
  )
}

// Deo za administratora: brojke i brzi linkovi
function AdminPregled() {
  const [brojke, setBrojke] = useState(null)
  const [naCekanju, setNaCekanju] = useState(null)

  useEffect(() => {
    statistika().then(setBrojke).catch(() => setBrojke(null))
    listaZahteva('na_cekanju').then((z) => setNaCekanju(z.length)).catch(() => setNaCekanju(0))
  }, [])

  const broj = (kljuc) => (brojke ? brojke[kljuc] : '–')

  return (
    <>
      <div className="statistike">
        <div className="stat">
          <span className="stat-ikona"><Ikona ime="korisnici" /></span>
          <strong>{broj('broj_korisnika')}</strong>
          <small>Ukupno korisnika</small>
        </div>
        <div className="stat">
          <span className="stat-ikona tirkiz"><Ikona ime="pero" /></span>
          <strong>{broj('broj_autora')}</strong>
          <small>Autora</small>
        </div>
        <div className="stat">
          <span className="stat-ikona zelena"><Ikona ime="riba" /></span>
          <strong>{broj('broj_ribolovaca')}</strong>
          <small>Ribolovaca</small>
        </div>
        <div className="stat">
          <span className="stat-ikona tirkiz"><Ikona ime="lokacija" /></span>
          <strong>{broj('broj_lokacija')}</strong>
          <small>Lokacija</small>
        </div>
        <div className={`stat ${naCekanju ? 'upozorenje' : ''}`}>
          <span className="stat-ikona narandzasta"><Ikona ime="zahtev" /></span>
          <strong>{naCekanju ?? '–'}</strong>
          <small>Zahteva na čekanju</small>
        </div>
      </div>

      <div className="brzi-linkovi">
        <Link to="/admin/zahtevi" className="kartica link-kartica">
          <span className="kartica-ikona narandzasta"><Ikona ime="zahtev" velicina={22} /></span>
          <div>
            <h3>Zahtevi za ulogu autora</h3>
            <p className="napomena">Odobravajte i odbijajte zahteve u realnom vremenu.</p>
          </div>
          <Ikona ime="strelica" className="link-strelica" />
        </Link>
        <Link to="/admin/korisnici" className="kartica link-kartica">
          <span className="kartica-ikona"><Ikona ime="korisnici" velicina={22} /></span>
          <div>
            <h3>Korisnici platforme</h3>
            <p className="napomena">Pregled svih naloga i brisanje korisnika.</p>
          </div>
          <Ikona ime="strelica" className="link-strelica" />
        </Link>
      </div>
    </>
  )
}

export default function Pocetna() {
  const { korisnik } = useAuth()

  return (
    <>
      <section className="hero">
        <div className="hero-sadrzaj">
          <span className="oznaka-uloge svetla">{NAZIVI_ULOGA[korisnik.uloga]}</span>
          <h1>{pozdrav()}, {korisnik.ime}.</h1>
          <p>
            {korisnik.uloga === 'admin'
              ? 'Pregled stanja na platformi i zahteva koji čekaju vašu odluku.'
              : 'Bistra voda i dobar ulov. Lepo je videti vas ponovo.'}
          </p>
        </div>
        <Ikona ime="riba" velicina={140} className="hero-riba" />
        <Talasi />
      </section>

      {korisnik.uloga === 'ribolovac' && <PostaniAutor />}

      {korisnik.uloga === 'autor' && (
        <section className="kartica istaknuta">
          <div className="kartica-zaglavlje">
            <span className="kartica-ikona tirkiz"><Ikona ime="lokacija" velicina={22} /></span>
            <div>
              <h2>Vi ste autor</h2>
              <p className="napomena">Imate pravo da objavljujete ribolovne lokacije na platformi.</p>
            </div>
          </div>
          <div className="akcije">
            <Link to="/lokacije/nova" className="dugme"><Ikona ime="plus" velicina={18} /> Nova lokacija</Link>
            <Link to="/lokacije" className="dugme sekundarno">Sve lokacije</Link>
          </div>
        </section>
      )}

      {korisnik.uloga === 'admin' && <AdminPregled />}

      <TopListe />
    </>
  )
}
