import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { porukaGreske } from '../../api/klijent'
import { dodajUOmiljene, listaLokacija, ukloniIzOmiljenih } from '../../api/lokacije'
import Ikona from '../../components/Ikona'
import KarticaLokacije from '../../components/KarticaLokacije'
import { useAuth } from '../../context/useAuth'
import { TIPOVI_VODE } from '../../utils/lokacije'

export default function Lokacije() {
  const { korisnik } = useAuth()
  const jeAutor = korisnik.uloga === 'autor'
  // Administrator samo pregleda lokacije, nema listu omiljenih
  const imaOmiljene = korisnik.uloga !== 'admin'

  const [prikaz, setPrikaz] = useState('sve')
  const [lokacije, setLokacije] = useState([])
  const [ucitava, setUcitava] = useState(true)
  const [greska, setGreska] = useState('')
  const [pretraga, setPretraga] = useState('')
  const [tipVode, setTipVode] = useState('')

  useEffect(() => {
    let aktivno = true
    const filteri = prikaz === 'omiljene' ? { omiljene: '1' } : prikaz === 'moje' ? { autor_id: korisnik.id } : {}
    listaLokacija(filteri)
      .then((l) => aktivno && setLokacije(l))
      .catch((err) => aktivno && setGreska(porukaGreske(err)))
      .finally(() => aktivno && setUcitava(false))
    return () => {
      aktivno = false
    }
  }, [prikaz, korisnik.id])

  const promeniPrikaz = (novi) => {
    if (novi === prikaz) return
    setUcitava(true)
    setGreska('')
    setPrikaz(novi)
  }

  const naOmiljene = async (l) => {
    setGreska('')
    try {
      const nova = l.omiljena ? await ukloniIzOmiljenih(l.id) : await dodajUOmiljene(l.id)
      setLokacije((lista) =>
        lista
          .map((x) => (x.id === l.id ? { ...x, omiljena: nova.omiljena, broj_omiljenih: nova.broj_omiljenih } : x))
          // U prikazu omiljenih, uklonjena lokacija odmah nestaje iz liste
          .filter((x) => prikaz !== 'omiljene' || x.omiljena),
      )
    } catch (err) {
      setGreska(porukaGreske(err))
    }
  }

  const upit = pretraga.trim().toLowerCase()
  const prikazane = lokacije.filter(
    (l) =>
      (!tipVode || l.tip_vode === tipVode) &&
      (!upit || `${l.naziv} ${l.vrste.map((v) => v.naziv).join(' ')}`.toLowerCase().includes(upit)),
  )

  const PRIKAZI = [
    { vrednost: 'sve', naziv: 'Sve lokacije' },
    ...(imaOmiljene ? [{ vrednost: 'omiljene', naziv: 'Omiljene' }] : []),
    ...(jeAutor ? [{ vrednost: 'moje', naziv: 'Moje lokacije' }] : []),
  ]

  return (
    <>
      <div className="zaglavlje-stranice">
        <div>
          <p className="nadnaslov">Ribolovne lokacije</p>
          <h1>Gde se peca</h1>
        </div>
        {jeAutor && (
          <Link to="/lokacije/nova" className="dugme">
            <Ikona ime="plus" velicina={18} /> Nova lokacija
          </Link>
        )}
      </div>

      <div className="traka-filtera">
        <div className="filteri">
          {PRIKAZI.map((p) => (
            <button
              key={p.vrednost}
              className={`cip ${prikaz === p.vrednost ? 'aktivan' : ''}`}
              onClick={() => promeniPrikaz(p.vrednost)}
            >
              {p.naziv}
            </button>
          ))}
        </div>
        <div className="filteri-desno">
          <select value={tipVode} onChange={(e) => setTipVode(e.target.value)} aria-label="Tip vode">
            <option value="">Svi tipovi vode</option>
            {Object.entries(TIPOVI_VODE).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <input
            className="pretraga"
            type="search"
            placeholder="Pretraga po nazivu ili ribi"
            value={pretraga}
            onChange={(e) => setPretraga(e.target.value)}
          />
        </div>
      </div>

      {greska && <p className="poruka greska">{greska}</p>}

      {ucitava ? (
        <div className="ucitavanje"><span className="spiner" /></div>
      ) : prikazane.length === 0 ? (
        <div className="prazno-stanje">
          <Ikona ime="lokacija" velicina={36} />
          <p>
            {lokacije.length === 0
              ? prikaz === 'omiljene'
                ? 'Još nemate omiljenih lokacija. Dodajte ih klikom na srce.'
                : prikaz === 'moje'
                  ? 'Još niste objavili nijednu lokaciju.'
                  : 'Još nema objavljenih lokacija.'
              : 'Nema lokacija koje odgovaraju pretrazi.'}
          </p>
        </div>
      ) : (
        <div className="mreza-lokacija">
          {prikazane.map((l) => (
            <KarticaLokacije key={l.id} lokacija={l} naOmiljene={imaOmiljene ? naOmiljene : null} />
          ))}
        </div>
      )}
    </>
  )
}
