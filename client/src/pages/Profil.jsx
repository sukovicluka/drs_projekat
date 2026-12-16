import { useRef, useState } from 'react'
import { porukaGreske } from '../api/klijent'
import { izmeniProfil, obrisiSliku, postaviSliku, promeniLozinku, urlSlikeKorisnika } from '../api/korisnici'
import Avatar from '../components/Avatar'
import Ikona from '../components/Ikona'
import Polje from '../components/Polje'
import { useAuth } from '../context/useAuth'
import { formatirajDatum } from '../utils/format'
import { NAZIVI_ULOGA } from '../utils/uloge'
import { validirajKorisnika, validirajPromenuLozinke, validirajSliku } from '../utils/validacija'

const NAZIVI_POLA = { muski: 'Muški', zenski: 'Ženski' }

// Polja profila koja korisnik može da menja (uloga se menja samo preko zahteva administratoru)
function podaciZaFormu(k) {
  return {
    ime: k.ime,
    prezime: k.prezime,
    email: k.email,
    datum_rodjenja: k.datum_rodjenja,
    pol: k.pol,
    drzava: k.drzava,
    ulica: k.ulica,
    broj: k.broj,
  }
}

// Gornja kartica: slika profila i osnovni podaci o nalogu
function SlikaProfila() {
  const { korisnik, azuriraj, verzijaSlike } = useAuth()
  const ulaz = useRef(null)
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)

  const izvrsi = async (akcija) => {
    setGreska('')
    setSalje(true)
    try {
      azuriraj(await akcija())
    } catch (err) {
      setGreska(porukaGreske(err, 'Slika nije sačuvana.'))
    } finally {
      setSalje(false)
    }
  }

  const naIzborFajla = (e) => {
    const fajl = e.target.files[0]
    // Vrednost se briše da bi ponovni izbor istog fajla opet pokrenuo događaj
    e.target.value = ''
    if (!fajl) return
    const greskaSlike = validirajSliku(fajl)
    if (greskaSlike) {
      setGreska(greskaSlike)
      return
    }
    izvrsi(() => postaviSliku(fajl))
  }

  const naBrisanje = () => {
    if (window.confirm('Da li želite da uklonite sliku profila?')) izvrsi(obrisiSliku)
  }

  return (
    <section className="kartica istaknuta profil-zaglavlje">
      <Avatar
        ime={korisnik.ime}
        prezime={korisnik.prezime}
        velicina={104}
        slika={korisnik.ima_sliku ? urlSlikeKorisnika(korisnik.id, verzijaSlike) : null}
      />
      <div className="profil-osnovno">
        <span className={`oznaka-uloge ${korisnik.uloga}`}>{NAZIVI_ULOGA[korisnik.uloga]}</span>
        <h2>{korisnik.ime} {korisnik.prezime}</h2>
        <p className="napomena">
          {korisnik.email} · Član od {formatirajDatum(korisnik.datum_registracije)}
        </p>

        <div className="akcije">
          <input ref={ulaz} type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden onChange={naIzborFajla} />
          <button className="dugme sekundarno" onClick={() => ulaz.current.click()} disabled={salje}>
            {salje ? 'Čuvanje...' : korisnik.ima_sliku ? 'Promeni sliku' : 'Dodaj sliku'}
          </button>
          {korisnik.ima_sliku && (
            <button className="dugme tekstualno" onClick={naBrisanje} disabled={salje}>
              Ukloni sliku
            </button>
          )}
        </div>
        <p className="pomoc">JPG, PNG, GIF ili WEBP, najviše 2 MB.</p>
        {greska && <p className="poruka greska">{greska}</p>}
      </div>
    </section>
  )
}

// Pregled ličnih podataka, a posle klika na "Izmeni" forma za izmenu
function LicniPodaci() {
  const { korisnik, azuriraj } = useAuth()
  const [izmena, setIzmena] = useState(false)
  const [podaci, setPodaci] = useState(() => podaciZaFormu(korisnik))
  const [greske, setGreske] = useState({})
  const [greska, setGreska] = useState('')
  const [poruka, setPoruka] = useState('')
  const [salje, setSalje] = useState(false)

  const promena = (e) => setPodaci({ ...podaci, [e.target.name]: e.target.value })

  const zapocniIzmenu = () => {
    setPodaci(podaciZaFormu(korisnik))
    setGreske({})
    setGreska('')
    setPoruka('')
    setIzmena(true)
  }

  const naSlanje = async (e) => {
    e.preventDefault()
    setGreska('')

    const noveGreske = validirajKorisnika(podaci, false)
    setGreske(noveGreske)
    if (Object.keys(noveGreske).length) return

    setSalje(true)
    try {
      azuriraj(await izmeniProfil(podaci))
      setIzmena(false)
      setPoruka('Profil je sačuvan.')
    } catch (err) {
      setGreske(err.response?.data?.polja || {})
      setGreska(porukaGreske(err, 'Profil nije sačuvan.'))
    } finally {
      setSalje(false)
    }
  }

  return (
    <section className="kartica">
      <div className="kartica-zaglavlje">
        <span className="kartica-ikona"><Ikona ime="korisnici" velicina={22} /></span>
        <div className="kartica-naslov">
          <h2>Lični podaci</h2>
          <p className="napomena">Podaci koje ste uneli pri registraciji.</p>
        </div>
        {!izmena && (
          <button className="dugme sekundarno" onClick={zapocniIzmenu}>
            <Ikona ime="pero" velicina={16} /> Izmeni
          </button>
        )}
      </div>

      {poruka && !izmena && <p className="poruka uspeh"><Ikona ime="potvrda" /> {poruka}</p>}

      {!izmena ? (
        <dl className="podaci-lista">
          <div><dt>Ime</dt><dd>{korisnik.ime}</dd></div>
          <div><dt>Prezime</dt><dd>{korisnik.prezime}</dd></div>
          <div><dt>Email</dt><dd>{korisnik.email}</dd></div>
          <div><dt>Datum rođenja</dt><dd>{formatirajDatum(korisnik.datum_rodjenja)}</dd></div>
          <div><dt>Pol</dt><dd>{NAZIVI_POLA[korisnik.pol]}</dd></div>
          <div><dt>Država</dt><dd>{korisnik.drzava}</dd></div>
          <div><dt>Ulica i broj</dt><dd>{korisnik.ulica} {korisnik.broj}</dd></div>
        </dl>
      ) : (
        <form onSubmit={naSlanje} noValidate>
          <div className="red">
            <Polje label="Ime" greska={greske.ime}>
              <input name="ime" value={podaci.ime} onChange={promena} autoComplete="given-name" />
            </Polje>
            <Polje label="Prezime" greska={greske.prezime}>
              <input name="prezime" value={podaci.prezime} onChange={promena} autoComplete="family-name" />
            </Polje>
          </div>
          <Polje label="Email" greska={greske.email}>
            <input name="email" type="email" value={podaci.email} onChange={promena} autoComplete="email" />
          </Polje>
          <div className="red">
            <Polje label="Datum rođenja" greska={greske.datum_rodjenja}>
              <input name="datum_rodjenja" type="date" value={podaci.datum_rodjenja} onChange={promena} />
            </Polje>
            <Polje label="Pol" greska={greske.pol}>
              <select name="pol" value={podaci.pol} onChange={promena}>
                <option value="muski">Muški</option>
                <option value="zenski">Ženski</option>
              </select>
            </Polje>
          </div>
          <Polje label="Država" greska={greske.drzava}>
            <input name="drzava" value={podaci.drzava} onChange={promena} autoComplete="country-name" />
          </Polje>
          <div className="red">
            <Polje label="Ulica" greska={greske.ulica}>
              <input name="ulica" value={podaci.ulica} onChange={promena} autoComplete="address-line1" />
            </Polje>
            <Polje label="Broj" greska={greske.broj} className="usko">
              <input name="broj" value={podaci.broj} onChange={promena} />
            </Polje>
          </div>

          {greska && <p className="poruka greska">{greska}</p>}

          <div className="akcije">
            <button className="dugme" type="submit" disabled={salje}>
              {salje ? 'Čuvanje...' : 'Sačuvaj izmene'}
            </button>
            <button className="dugme tekstualno" type="button" onClick={() => setIzmena(false)} disabled={salje}>
              Otkaži
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

const PRAZNA_LOZINKA = { stara_lozinka: '', nova_lozinka: '', potvrda_lozinke: '' }

function PromenaLozinke() {
  const [podaci, setPodaci] = useState(PRAZNA_LOZINKA)
  const [greske, setGreske] = useState({})
  const [greska, setGreska] = useState('')
  const [poruka, setPoruka] = useState('')
  const [salje, setSalje] = useState(false)

  const promena = (e) => setPodaci({ ...podaci, [e.target.name]: e.target.value })

  const naSlanje = async (e) => {
    e.preventDefault()
    setGreska('')
    setPoruka('')

    const noveGreske = validirajPromenuLozinke(podaci)
    setGreske(noveGreske)
    if (Object.keys(noveGreske).length) return

    setSalje(true)
    try {
      await promeniLozinku(podaci.stara_lozinka, podaci.nova_lozinka)
      setPodaci(PRAZNA_LOZINKA)
      setPoruka('Lozinka je promenjena.')
    } catch (err) {
      setGreske(err.response?.data?.polja || {})
      setGreska(porukaGreske(err, 'Lozinka nije promenjena.'))
    } finally {
      setSalje(false)
    }
  }

  return (
    <section className="kartica">
      <div className="kartica-zaglavlje">
        <span className="kartica-ikona narandzasta"><Ikona ime="stit" velicina={22} /></span>
        <div className="kartica-naslov">
          <h2>Promena lozinke</h2>
          <p className="napomena">Radi sigurnosti, potrebno je uneti i trenutnu lozinku.</p>
        </div>
      </div>

      <form onSubmit={naSlanje} noValidate>
        <Polje label="Trenutna lozinka" greska={greske.stara_lozinka}>
          <input name="stara_lozinka" type="password" value={podaci.stara_lozinka} onChange={promena} autoComplete="current-password" />
        </Polje>
        <div className="red">
          <Polje label="Nova lozinka" greska={greske.nova_lozinka}>
            <input name="nova_lozinka" type="password" value={podaci.nova_lozinka} onChange={promena} autoComplete="new-password" />
          </Polje>
          <Polje label="Potvrda nove lozinke" greska={greske.potvrda_lozinke}>
            <input name="potvrda_lozinke" type="password" value={podaci.potvrda_lozinke} onChange={promena} autoComplete="new-password" />
          </Polje>
        </div>
        <p className="pomoc">Najmanje 8 karaktera, bar jedno slovo i jedna cifra.</p>

        {greska && <p className="poruka greska">{greska}</p>}
        {poruka && <p className="poruka uspeh"><Ikona ime="potvrda" /> {poruka}</p>}

        <div className="akcije">
          <button className="dugme" type="submit" disabled={salje}>
            {salje ? 'Čuvanje...' : 'Promeni lozinku'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default function Profil() {
  return (
    <div className="profil">
      <div className="zaglavlje-stranice">
        <div>
          <p className="nadnaslov">Nalog</p>
          <h1>Moj profil</h1>
        </div>
      </div>

      <SlikaProfila />
      <LicniPodaci />
      <PromenaLozinke />
    </div>
  )
}
