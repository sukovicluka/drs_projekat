import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { porukaGreske } from '../../api/klijent'
import { urlSlikeKorisnika } from '../../api/korisnici'
import {
  dodajUOmiljene,
  komentari as ucitajKomentare,
  lokacija as ucitajLokaciju,
  obrisiLokaciju,
  oceniLokaciju,
  ostaviKomentar,
  ukloniIzOmiljenih,
  urlSlikeKomentara,
  urlSlikeLokacije,
} from '../../api/lokacije'
import Avatar from '../../components/Avatar'
import Ikona from '../../components/Ikona'
import Polje from '../../components/Polje'
import Prognoza from '../../components/Prognoza'
import Zvezdice from '../../components/Zvezdice'
import { useAuth } from '../../context/useAuth'
import { formatirajDatum, formatirajDatumVreme } from '../../utils/format'
import { DOBA_DANA, formatirajOcenu, SEZONE, TEZINE, TIPOVI_VODE, validirajKomentar } from '../../utils/lokacije'
import { validirajSliku } from '../../utils/validacija'

// Ocena i omiljene; autor ne ocenjuje sopstvenu lokaciju, a administrator samo pregleda
function OcenaIOmiljene({ lokacija, promena }) {
  const { korisnik } = useAuth()
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)
  const jeAdmin = korisnik.uloga === 'admin'

  const izvrsi = async (akcija) => {
    setGreska('')
    setSalje(true)
    try {
      promena(await akcija())
    } catch (err) {
      setGreska(porukaGreske(err))
    } finally {
      setSalje(false)
    }
  }

  return (
    <section className="kartica panel-ocena">
      <div className="ocena-velika">
        <strong>{formatirajOcenu(lokacija.prosecna_ocena)}</strong>
        <div>
          <Zvezdice ocena={lokacija.prosecna_ocena} velicina={20} />
          <small className="napomena">
            {lokacija.broj_ocena === 0 ? 'Još nema ocena' : `Broj ocena: ${lokacija.broj_ocena}`}
          </small>
        </div>
      </div>

      {!jeAdmin && !lokacija.moze_da_menja && (
        <div className="moja-ocena">
          <span className="polje-labela">{lokacija.moja_ocena ? 'Vaša ocena' : 'Ocenite lokaciju'}</span>
          <Zvezdice
            ocena={lokacija.moja_ocena}
            velicina={26}
            onemoguceno={salje}
            naIzbor={(o) => izvrsi(() => oceniLokaciju(lokacija.id, o))}
          />
        </div>
      )}
      {lokacija.moze_da_menja && <p className="napomena">Ovo je vaša lokacija, pa je ne možete oceniti.</p>}

      {!jeAdmin && (
        <button
          className={`dugme ${lokacija.omiljena ? 'sekundarno' : ''} puno`}
          disabled={salje}
          onClick={() =>
            izvrsi(() => (lokacija.omiljena ? ukloniIzOmiljenih(lokacija.id) : dodajUOmiljene(lokacija.id)))
          }
        >
          <Ikona ime="srce" velicina={18} className={lokacija.omiljena ? 'srce-puno' : ''} />
          {lokacija.omiljena ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
        </button>
      )}
      <p className="napomena centar">Omiljena kod {lokacija.broj_omiljenih} korisnika</p>

      {greska && <p className="poruka greska">{greska}</p>}
    </section>
  )
}

const PRAZAN_KOMENTAR = { naslov: '', tekst: '' }

function Komentari({ lokacijaId }) {
  const { korisnik, verzijaSlike } = useAuth()
  const mozeDaKomentarise = korisnik.uloga !== 'admin'
  const ulaz = useRef(null)

  const [komentari, setKomentari] = useState(null)
  const [podaci, setPodaci] = useState(PRAZAN_KOMENTAR)
  const [slika, setSlika] = useState(null)
  const [greske, setGreske] = useState({})
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)

  useEffect(() => {
    let aktivno = true
    ucitajKomentare(lokacijaId)
      .then((k) => aktivno && setKomentari(k))
      .catch((err) => aktivno && setGreska(porukaGreske(err)))
    return () => {
      aktivno = false
    }
  }, [lokacijaId])

  const promena = (e) => setPodaci({ ...podaci, [e.target.name]: e.target.value })

  const naIzborSlike = (e) => {
    const fajl = e.target.files[0] || null
    const greskaSlike = fajl ? validirajSliku(fajl) : null
    setGreske({ ...greske, slika: greskaSlike })
    setSlika(greskaSlike ? null : fajl)
    if (greskaSlike) e.target.value = ''
  }

  const ukloniSliku = () => {
    setSlika(null)
    ulaz.current.value = ''
  }

  const naSlanje = async (e) => {
    e.preventDefault()
    setGreska('')
    const noveGreske = validirajKomentar(podaci)
    setGreske(noveGreske)
    if (Object.keys(noveGreske).length) return

    setSalje(true)
    try {
      const novi = await ostaviKomentar(lokacijaId, podaci, slika)
      setKomentari((lista) => [novi, ...(lista || [])])
      setPodaci(PRAZAN_KOMENTAR)
      ukloniSliku()
    } catch (err) {
      setGreske(err.response?.data?.polja || {})
      setGreska(porukaGreske(err, 'Komentar nije objavljen.'))
    } finally {
      setSalje(false)
    }
  }

  return (
    <section className="kartica">
      <div className="kartica-zaglavlje">
        <span className="kartica-ikona tirkiz"><Ikona ime="komentar" velicina={22} /></span>
        <div className="kartica-naslov">
          <h2>Komentari {komentari && <span className="cip-broj">{komentari.length}</span>}</h2>
          <p className="napomena">Iskustva ribolovaca sa ove lokacije.</p>
        </div>
      </div>

      {mozeDaKomentarise && (
        <form className="forma-komentara" onSubmit={naSlanje} noValidate>
          <Polje label="Naslov" greska={greske.naslov}>
            <input name="naslov" value={podaci.naslov} onChange={promena} maxLength={120} />
          </Polje>
          <Polje label="Tekst" greska={greske.tekst}>
            <textarea name="tekst" rows={3} value={podaci.tekst} onChange={promena} maxLength={2000} />
          </Polje>
          <Polje label="Slika ulova (opciono)" greska={greske.slika}>
            <input
              ref={ulaz}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={naIzborSlike}
            />
          </Polje>
          {slika && (
            <p className="pomoc">
              Izabrano: {slika.name}{' '}
              <button type="button" className="dugme tekstualno" onClick={ukloniSliku}>Ukloni</button>
            </p>
          )}
          {greska && <p className="poruka greska">{greska}</p>}
          <button className="dugme" type="submit" disabled={salje}>
            {salje ? 'Slanje...' : 'Objavi komentar'}
          </button>
        </form>
      )}

      {komentari === null ? (
        !greska && <div className="ucitavanje malo"><span className="spiner" /></div>
      ) : komentari.length === 0 ? (
        <p className="napomena">Još nema komentara.</p>
      ) : (
        <ul className="lista-komentara">
          {komentari.map((k) => (
            <li key={k.id} className="komentar">
              <Avatar
                ime={k.korisnik.ime}
                prezime={k.korisnik.prezime}
                slika={k.korisnik.ima_sliku ? urlSlikeKorisnika(k.korisnik.id, verzijaSlike) : null}
              />
              <div className="komentar-telo">
                <div className="komentar-meta">
                  <strong>{k.korisnik.ime} {k.korisnik.prezime}</strong>
                  <small className="napomena">{formatirajDatumVreme(k.datum)}</small>
                </div>
                <h4>{k.naslov}</h4>
                <p>{k.tekst}</p>
                {k.ima_sliku && (
                  <a href={urlSlikeKomentara(k.id)} target="_blank" rel="noreferrer">
                    <img className="slika-ulova" src={urlSlikeKomentara(k.id)} alt={`Ulov: ${k.naslov}`} loading="lazy" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function LokacijaDetalji() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [lokacija, setLokacija] = useState(null)
  const [greska, setGreska] = useState('')
  const [brise, setBrise] = useState(false)

  useEffect(() => {
    let aktivno = true
    ucitajLokaciju(id)
      .then((l) => aktivno && setLokacija(l))
      .catch((err) => aktivno && setGreska(porukaGreske(err, 'Lokacija nije pronađena.')))
    return () => {
      aktivno = false
    }
  }, [id])

  const naBrisanje = async () => {
    if (!window.confirm(`Da li ste sigurni da želite da obrišete lokaciju „${lokacija.naziv}“?`)) return
    setBrise(true)
    try {
      await obrisiLokaciju(lokacija.id)
      navigate('/lokacije', { replace: true })
    } catch (err) {
      setGreska(porukaGreske(err))
      setBrise(false)
    }
  }

  if (!lokacija) {
    return greska ? (
      <>
        <p className="poruka greska">{greska}</p>
        <Link to="/lokacije">Nazad na lokacije</Link>
      </>
    ) : (
      <div className="ucitavanje"><span className="spiner" /></div>
    )
  }

  const l = lokacija
  return (
    <>
      <Link to="/lokacije" className="link-nazad">← Sve lokacije</Link>

      <section className="lokacija-hero">
        <img src={urlSlikeLokacije(l)} alt={l.naziv} />
        <div className="lokacija-hero-tekst">
          <span className="oznaka-vode">{TIPOVI_VODE[l.tip_vode]}</span>
          <h1>{l.naziv}</h1>
          <p>
            Objavio/la {l.autor.ime} {l.autor.prezime} · {formatirajDatum(l.datum_kreiranja)}
          </p>
        </div>
      </section>

      {greska && <p className="poruka greska">{greska}</p>}

      {l.moze_da_menja && (
        <div className="akcije akcije-vlasnika">
          <Link to={`/lokacije/${l.id}/izmena`} className="dugme sekundarno">
            <Ikona ime="pero" velicina={16} /> Izmeni lokaciju
          </Link>
          <button className="dugme opasno" onClick={naBrisanje} disabled={brise}>
            <Ikona ime="obrisi" velicina={16} /> {brise ? 'Brisanje...' : 'Obriši lokaciju'}
          </button>
        </div>
      )}

      <div className="lokacija-raspored">
        <div>
          <section className="kartica">
            <dl className="podaci-lista">
              <div><dt>Koordinate</dt><dd>{l.latitude.toFixed(4)}, {l.longitude.toFixed(4)}</dd></div>
              <div><dt>Težina</dt><dd><span className={`tezina ${l.tezina}`}>{TEZINE[l.tezina]}</span></dd></div>
              <div><dt>Sezona</dt><dd>{l.sezona.map((s) => SEZONE[s]).join(', ')}</dd></div>
              <div><dt>Doba dana</dt><dd>{l.doba_dana.map((d) => DOBA_DANA[d]).join(', ')}</dd></div>
              <div><dt>Trajanje izleta</dt><dd>{l.trajanje}</dd></div>
              <div><dt>Preporučen broj ribolovaca</dt><dd>{l.broj_ribolovaca}</dd></div>
            </dl>
          </section>

          <section className="kartica">
            <h3>Ciljna riba</h3>
            <div className="oznake veliko">
              {l.vrste.map((v) => (
                <span key={v.id} className="oznaka riba"><Ikona ime="riba" velicina={15} /> {v.naziv}</span>
              ))}
            </div>
            {l.oznake.length > 0 && (
              <>
                <h3 className="razmak-gore">Dodatne oznake</h3>
                <div className="oznake veliko">
                  {l.oznake.map((o) => (
                    <span key={o.id} className="oznaka">{o.naziv}</span>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="kartica">
            <h3>Oprema i mamci</h3>
            <p className="tekst-blok">{l.oprema}</p>
            <h3 className="razmak-gore">Koraci i tehnika ribolova</h3>
            <p className="tekst-blok">{l.tehnika}</p>
          </section>
        </div>

        <aside>
          <OcenaIOmiljene lokacija={l} promena={setLokacija} />
        </aside>
      </div>

      {/* Ključ pravi novu komponentu za drugu lokaciju, pa se stanje prognoze ne prenosi */}
      <Prognoza key={l.id} lokacijaId={l.id} />

      <Komentari lokacijaId={l.id} />
    </>
  )
}
