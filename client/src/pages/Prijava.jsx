import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { porukaGreske } from '../api/klijent'
import Ikona from '../components/Ikona'
import Polje from '../components/Polje'
import { useAuth } from '../context/useAuth'
import { validirajEmail } from '../utils/validacija'

export default function Prijava() {
  const { prijavi } = useAuth()
  const navigate = useNavigate()
  const lokacija = useLocation()

  const [email, setEmail] = useState('')
  const [lozinka, setLozinka] = useState('')
  const [greske, setGreske] = useState({})
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)

  const naSlanje = async (e) => {
    e.preventDefault()
    setGreska('')

    const noveGreske = {}
    const greskaEmaila = validirajEmail(email)
    if (greskaEmaila) noveGreske.email = greskaEmaila
    if (!lozinka) noveGreske.lozinka = 'Lozinka je obavezna.'
    setGreske(noveGreske)
    if (Object.keys(noveGreske).length) return

    setSalje(true)
    try {
      await prijavi(email.trim(), lozinka)
      navigate(lokacija.state?.sa || '/', { replace: true })
    } catch (err) {
      setGreska(porukaGreske(err, 'Prijava nije uspela.'))
    } finally {
      setSalje(false)
    }
  }

  return (
    <>
      <p className="nadnaslov">Dobro došli nazad</p>
      <h2 className="forma-naslov">Prijava</h2>
      <p className="forma-opis">Unesite email i lozinku da biste nastavili.</p>

      {lokacija.state?.registrovan && (
        <p className="poruka uspeh"><Ikona ime="potvrda" /> Registracija je uspešna, sada se možete prijaviti.</p>
      )}

      <form onSubmit={naSlanje} noValidate>
        <Polje label="Email" greska={greske.email}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ime@primer.rs"
            autoComplete="email"
            autoFocus
          />
        </Polje>
        <Polje label="Lozinka" greska={greske.lozinka}>
          <input
            type="password"
            value={lozinka}
            onChange={(e) => setLozinka(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </Polje>

        {greska && <p className="poruka greska">{greska}</p>}

        <button className="dugme puno" type="submit" disabled={salje}>
          {salje ? 'Prijavljivanje...' : <>Prijavi se <Ikona ime="strelica" velicina={18} /></>}
        </button>
      </form>

      <p className="forma-dno">
        Nemate nalog? <Link to="/registracija">Napravite ga</Link>
      </p>
    </>
  )
}
