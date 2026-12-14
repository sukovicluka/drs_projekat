import { useEffect, useState } from 'react'
import { listaKorisnika, obrisiKorisnika } from '../../api/admin'
import { porukaGreske } from '../../api/klijent'
import Avatar from '../../components/Avatar'
import Ikona from '../../components/Ikona'
import { useAuth } from '../../context/useAuth'
import { formatirajDatum } from '../../utils/format'
import { NAZIVI_ULOGA } from '../../utils/uloge'

const FILTERI = [
  { vrednost: '', naziv: 'Svi' },
  { vrednost: 'ribolovac', naziv: 'Ribolovci' },
  { vrednost: 'autor', naziv: 'Autori' },
  { vrednost: 'admin', naziv: 'Administratori' },
]

export default function AdminKorisnici() {
  const { korisnik: ja } = useAuth()
  const [korisnici, setKorisnici] = useState([])
  const [ucitava, setUcitava] = useState(true)
  const [greska, setGreska] = useState('')
  const [poruka, setPoruka] = useState('')
  const [filter, setFilter] = useState('')
  const [pretraga, setPretraga] = useState('')

  useEffect(() => {
    listaKorisnika()
      .then(setKorisnici)
      .catch((err) => setGreska(porukaGreske(err)))
      .finally(() => setUcitava(false))
  }, [])

  const naBrisanje = async (k) => {
    if (!window.confirm(`Da li ste sigurni da želite da obrišete nalog korisnika ${k.ime} ${k.prezime}?`)) return
    setGreska('')
    setPoruka('')
    try {
      await obrisiKorisnika(k.id)
      setKorisnici((lista) => lista.filter((x) => x.id !== k.id))
      setPoruka(`Nalog korisnika ${k.email} je obrisan.`)
    } catch (err) {
      setGreska(porukaGreske(err))
    }
  }

  const broj = (uloga) => korisnici.filter((k) => !uloga || k.uloga === uloga).length
  const upit = pretraga.trim().toLowerCase()
  const prikazani = korisnici.filter(
    (k) =>
      (!filter || k.uloga === filter) &&
      (!upit || `${k.ime} ${k.prezime} ${k.email}`.toLowerCase().includes(upit)),
  )

  return (
    <>
      <div className="zaglavlje-stranice">
        <div>
          <p className="nadnaslov">Administracija</p>
          <h1>Korisnici platforme</h1>
        </div>
        <input
          className="pretraga"
          type="search"
          placeholder="Pretraga po imenu ili email-u"
          value={pretraga}
          onChange={(e) => setPretraga(e.target.value)}
        />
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
      {poruka && <p className="poruka uspeh"><Ikona ime="potvrda" /> {poruka}</p>}

      {ucitava ? (
        <div className="ucitavanje"><span className="spiner" /></div>
      ) : (
        <div className="kartica bez-paddinga">
          <div className="tabela-omotac">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Korisnik</th>
                  <th>Uloga</th>
                  <th>Država</th>
                  <th>Član od</th>
                  <th aria-label="Akcije"></th>
                </tr>
              </thead>
              <tbody>
                {prikazani.map((k) => (
                  <tr key={k.id}>
                    <td>
                      <div className="korisnik-celija">
                        <Avatar ime={k.ime} prezime={k.prezime} />
                        <div>
                          <strong>{k.ime} {k.prezime}</strong>
                          <small>{k.email}</small>
                        </div>
                      </div>
                    </td>
                    <td><span className={`oznaka-uloge ${k.uloga}`}>{NAZIVI_ULOGA[k.uloga]}</span></td>
                    <td>{k.drzava}</td>
                    <td className="napomena">{formatirajDatum(k.datum_registracije)}</td>
                    <td className="desno">
                      {k.id === ja.id ? (
                        <span className="napomena">Vi</span>
                      ) : (
                        <button className="dugme-ikona opasno" onClick={() => naBrisanje(k)} title="Obriši nalog" aria-label="Obriši nalog">
                          <Ikona ime="obrisi" velicina={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {prikazani.length === 0 && (
                  <tr>
                    <td colSpan={5} className="prazno">Nema korisnika koji odgovaraju pretrazi.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
