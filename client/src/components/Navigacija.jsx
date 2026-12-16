import { Link, NavLink, useNavigate } from 'react-router-dom'
import { urlSlikeKorisnika } from '../api/korisnici'
import { useAuth } from '../context/useAuth'
import Avatar from './Avatar'
import { NAZIVI_ULOGA } from '../utils/uloge'
import Ikona from './Ikona'

export default function Navigacija() {
  const { korisnik, odjavi, verzijaSlike } = useAuth()
  const navigate = useNavigate()

  if (!korisnik) return null

  const naOdjavu = async () => {
    await odjavi()
    navigate('/prijava')
  }

  return (
    <header className="navigacija">
      <div className="navigacija-unutra">
        <Link to="/" className="logo">
          <span className="logo-znak"><Ikona ime="riba" velicina={20} /></span>
          Na vodi
        </Link>

        <nav className="meni">
          <NavLink to="/" end><Ikona ime="pocetna" velicina={18} /> Početna</NavLink>
          <NavLink to="/lokacije"><Ikona ime="lokacija" velicina={18} /> Lokacije</NavLink>
          {korisnik.uloga === 'admin' && (
            <>
              <NavLink to="/admin/korisnici"><Ikona ime="korisnici" velicina={18} /> Korisnici</NavLink>
              <NavLink to="/admin/zahtevi"><Ikona ime="zahtev" velicina={18} /> Zahtevi</NavLink>
            </>
          )}
        </nav>

        <div className="nalog">
          <Link to="/profil" className="nalog-link" title="Moj profil">
            <Avatar
              ime={korisnik.ime}
              prezime={korisnik.prezime}
              velicina={34}
              slika={korisnik.ima_sliku ? urlSlikeKorisnika(korisnik.id, verzijaSlike) : null}
            />
            <div className="nalog-tekst">
              <strong>{korisnik.ime} {korisnik.prezime}</strong>
              <small>{NAZIVI_ULOGA[korisnik.uloga]}</small>
            </div>
          </Link>
          <button className="dugme-ikona" onClick={naOdjavu} title="Odjava" aria-label="Odjava">
            <Ikona ime="odjava" velicina={19} />
          </button>
        </div>
      </div>
    </header>
  )
}
