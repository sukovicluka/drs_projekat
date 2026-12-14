import { useEffect, useState } from 'react'
import { listaZahteva, odluciOZahtevu } from '../../api/admin'
import { porukaGreske } from '../../api/klijent'
import Avatar from '../../components/Avatar'
import Ikona from '../../components/Ikona'
import { napraviSocket } from '../../socket'
import { formatirajDatumVreme } from '../../utils/format'

const FILTERI = [
  { vrednost: 'na_cekanju', naziv: 'Na čekanju' },
  { vrednost: 'odobren', naziv: 'Odobreni' },
  { vrednost: 'odbijen', naziv: 'Odbijeni' },
  { vrednost: '', naziv: 'Svi' },
]

const NAZIVI_STATUSA = { na_cekanju: 'Na čekanju', odobren: 'Odobren', odbijen: 'Odbijen' }

// Ubacuje ili zamenjuje zahtev u listi (po id-ju) i sortira od najnovijeg
function azuriraj(lista, zahtev) {
  const bez = lista.filter((z) => z.id !== zahtev.id)
  return [zahtev, ...bez].sort((a, b) => b.id - a.id)
}

function KarticaZahteva({ zahtev, nov, naOdluku }) {
  const [odbijanje, setOdbijanje] = useState(false)
  const [razlog, setRazlog] = useState('')
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)

  const odluci = async (odluka) => {
    setGreska('')
    if (odluka === 'odbijen') {
      if (!razlog.trim()) return setGreska('Unesite razlog odbijanja.')
      if (razlog.length > 1000) return setGreska('Razlog može imati najviše 1000 karaktera.')
    }
    setSalje(true)
    try {
      naOdluku(await odluciOZahtevu(zahtev.id, odluka, razlog.trim()))
    } catch (err) {
      setGreska(porukaGreske(err))
    } finally {
      setSalje(false)
    }
  }

  const k = zahtev.korisnik
  return (
    <article className={`kartica zahtev ${zahtev.status} ${nov ? 'nov' : ''}`}>
      <div className="zahtev-zaglavlje">
        <div className="korisnik-celija">
          <Avatar ime={k.ime} prezime={k.prezime} velicina={42} />
          <div>
            <strong>{k.ime} {k.prezime}</strong>
            <small>{k.email}</small>
          </div>
        </div>
        <div className="zahtev-meta">
          <span className={`status ${zahtev.status}`}>{NAZIVI_STATUSA[zahtev.status]}</span>
          <small><Ikona ime="sat" velicina={14} /> {formatirajDatumVreme(zahtev.datum_kreiranja)}</small>
        </div>
      </div>

      {zahtev.status === 'odbijen' && (
        <p className="razlog-odbijanja"><strong>Razlog:</strong> {zahtev.razlog_odbijanja}</p>
      )}

      {zahtev.status === 'na_cekanju' && (
        <div className="zahtev-akcije">
          {odbijanje && (
            <label className="polje">
              <span className="polje-labela">Razlog odbijanja</span>
              <textarea
                placeholder="Korisnik će ovaj razlog dobiti imejlom."
                value={razlog}
                onChange={(e) => setRazlog(e.target.value)}
                rows={3}
                autoFocus
              />
            </label>
          )}
          {greska && <p className="poruka greska">{greska}</p>}
          <div className="akcije">
            {!odbijanje ? (
              <>
                <button className="dugme uspeh" disabled={salje} onClick={() => odluci('odobren')}>
                  <Ikona ime="potvrda" velicina={18} /> Odobri
                </button>
                <button className="dugme sekundarno" disabled={salje} onClick={() => setOdbijanje(true)}>
                  <Ikona ime="odbij" velicina={18} /> Odbij
                </button>
              </>
            ) : (
              <>
                <button className="dugme opasno" disabled={salje} onClick={() => odluci('odbijen')}>Potvrdi odbijanje</button>
                <button className="dugme tekstualno" disabled={salje} onClick={() => setOdbijanje(false)}>Otkaži</button>
              </>
            )}
          </div>
        </div>
      )}
    </article>
  )
}

export default function AdminZahtevi() {
  const [zahtevi, setZahtevi] = useState([])
  const [filter, setFilter] = useState('na_cekanju')
  const [ucitava, setUcitava] = useState(true)
  const [greska, setGreska] = useState('')
  const [povezan, setPovezan] = useState(false)
  const [novi, setNovi] = useState(() => new Set())

  // Početno učitavanje svih zahteva (filtrira se na klijentu)
  useEffect(() => {
    listaZahteva()
      .then(setZahtevi)
      .catch((err) => setGreska(porukaGreske(err)))
      .finally(() => setUcitava(false))
  }, [])

  // WebSocket: novi i obrađeni zahtevi stižu u realnom vremenu
  useEffect(() => {
    const socket = napraviSocket()
    socket.on('connect', () => setPovezan(true))
    socket.on('disconnect', () => setPovezan(false))
    socket.on('novi_zahtev', (z) => {
      setZahtevi((lista) => azuriraj(lista, z))
      // Novi zahtev se kratko ističe animacijom
      setNovi((s) => new Set(s).add(z.id))
      setTimeout(() => setNovi((s) => { const n = new Set(s); n.delete(z.id); return n }), 4000)
    })
    socket.on('zahtev_obradjen', (z) => setZahtevi((lista) => azuriraj(lista, z)))
    return () => socket.disconnect()
  }, [])

  const prikazani = filter ? zahtevi.filter((z) => z.status === filter) : zahtevi
  const broj = (status) => zahtevi.filter((z) => !status || z.status === status).length

  return (
    <>
      <div className="zaglavlje-stranice">
        <div>
          <p className="nadnaslov">Administracija</p>
          <h1>Zahtevi za ulogu autora</h1>
        </div>
        <span className={`uzivo ${povezan ? 'aktivno' : ''}`}>
          <span className="uzivo-tacka" />
          {povezan ? 'Uživo' : 'Povezivanje...'}
        </span>
      </div>

      <div className="filteri">
        {FILTERI.map((f) => (
          <button
            key={f.vrednost}
            className={`cip ${filter === f.vrednost ? 'aktivan' : ''}`}
            onClick={() => setFilter(f.vrednost)}
          >
            {f.naziv} <span className="cip-broj">{broj(f.vrednost)}</span>
          </button>
        ))}
      </div>

      {greska && <p className="poruka greska">{greska}</p>}
      {ucitava ? (
        <div className="ucitavanje"><span className="spiner" /></div>
      ) : prikazani.length === 0 ? (
        <div className="prazno-stanje">
          <Ikona ime="talas" velicina={44} />
          <p>Mirna voda, nema zahteva u ovoj kategoriji.</p>
        </div>
      ) : (
        <div className="lista-zahteva">
          {prikazani.map((z) => (
            <KarticaZahteva
              key={z.id}
              zahtev={z}
              nov={novi.has(z.id)}
              naOdluku={(n) => setZahtevi((l) => azuriraj(l, n))}
            />
          ))}
        </div>
      )}
    </>
  )
}
