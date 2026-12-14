import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registracija } from '../api/auth'
import { porukaGreske } from '../api/klijent'
import Ikona from '../components/Ikona'
import Polje from '../components/Polje'
import { validirajKorisnika } from '../utils/validacija'

const POCETNO = {
  ime: '',
  prezime: '',
  email: '',
  lozinka: '',
  potvrda_lozinke: '',
  datum_rodjenja: '',
  pol: '',
  drzava: '',
  ulica: '',
  broj: '',
}

export default function Registracija() {
  const navigate = useNavigate()
  const [podaci, setPodaci] = useState(POCETNO)
  const [greske, setGreske] = useState({})
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)

  const promena = (e) => setPodaci({ ...podaci, [e.target.name]: e.target.value })

  const naSlanje = async (e) => {
    e.preventDefault()
    setGreska('')

    const noveGreske = validirajKorisnika(podaci)
    setGreske(noveGreske)
    if (Object.keys(noveGreske).length) return

    setSalje(true)
    try {
      // Potvrda lozinke služi samo za proveru na klijentu
      const { potvrda_lozinke: _potvrda, ...zaSlanje } = podaci
      await registracija(zaSlanje)
      navigate('/prijava', { state: { registrovan: true } })
    } catch (err) {
      setGreske(err.response?.data?.polja || {})
      setGreska(porukaGreske(err, 'Registracija nije uspela.'))
    } finally {
      setSalje(false)
    }
  }

  return (
    <>
      <p className="nadnaslov">Novi nalog</p>
      <h2 className="forma-naslov">Registracija</h2>
      <p className="forma-opis">Nalog se otvara sa ulogom ribolovca. Ulogu autora možete zatražiti kasnije.</p>

      <form onSubmit={naSlanje} noValidate>
        <fieldset>
          <legend>Lični podaci</legend>
          <div className="red">
            <Polje label="Ime" greska={greske.ime}>
              <input name="ime" value={podaci.ime} onChange={promena} autoComplete="given-name" />
            </Polje>
            <Polje label="Prezime" greska={greske.prezime}>
              <input name="prezime" value={podaci.prezime} onChange={promena} autoComplete="family-name" />
            </Polje>
          </div>
          <div className="red">
            <Polje label="Datum rođenja" greska={greske.datum_rodjenja}>
              <input name="datum_rodjenja" type="date" value={podaci.datum_rodjenja} onChange={promena} />
            </Polje>
            <Polje label="Pol" greska={greske.pol}>
              <select name="pol" value={podaci.pol} onChange={promena}>
                <option value="">Izaberite...</option>
                <option value="muski">Muški</option>
                <option value="zenski">Ženski</option>
              </select>
            </Polje>
          </div>
        </fieldset>

        <fieldset>
          <legend>Adresa</legend>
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
        </fieldset>

        <fieldset>
          <legend>Pristupni podaci</legend>
          <Polje label="Email" greska={greske.email}>
            <input name="email" type="email" value={podaci.email} onChange={promena} placeholder="ime@primer.rs" autoComplete="email" />
          </Polje>
          <div className="red">
            <Polje label="Lozinka" greska={greske.lozinka}>
              <input name="lozinka" type="password" value={podaci.lozinka} onChange={promena} autoComplete="new-password" />
            </Polje>
            <Polje label="Potvrda lozinke" greska={greske.potvrda_lozinke}>
              <input name="potvrda_lozinke" type="password" value={podaci.potvrda_lozinke} onChange={promena} autoComplete="new-password" />
            </Polje>
          </div>
          <p className="pomoc">Najmanje 8 karaktera, bar jedno slovo i jedna cifra.</p>
        </fieldset>

        {greska && <p className="poruka greska">{greska}</p>}

        <button className="dugme puno" type="submit" disabled={salje}>
          {salje ? 'Slanje...' : <>Napravi nalog <Ikona ime="strelica" velicina={18} /></>}
        </button>
      </form>

      <p className="forma-dno">
        Već imate nalog? <Link to="/prijava">Prijavite se</Link>
      </p>
    </>
  )
}
