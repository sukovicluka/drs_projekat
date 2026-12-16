import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { porukaGreske } from '../../api/klijent'
import {
  izmeniLokaciju,
  kreirajLokaciju,
  lokacija as ucitajLokaciju,
  sifarnici as ucitajSifarnike,
  urlSlikeLokacije,
} from '../../api/lokacije'
import Ikona from '../../components/Ikona'
import IzborCipova from '../../components/IzborCipova'
import Polje from '../../components/Polje'
import { DOBA_DANA, SEZONE, TEZINE, TIPOVI_VODE, validirajLokaciju } from '../../utils/lokacije'
import { validirajSliku } from '../../utils/validacija'

const POCETNO = {
  naziv: '',
  latitude: '',
  longitude: '',
  tip_vode: '',
  vrste: [],
  sezona: [],
  doba_dana: [],
  trajanje: '',
  tezina: '',
  broj_ribolovaca: '',
  oprema: '',
  tehnika: '',
  oznake: [],
}

// Pretvara rečnik naziva u opcije za čipove
const opcije = (recnik) => Object.entries(recnik).map(([vrednost, naziv]) => ({ vrednost, naziv }))

function izLokacije(l) {
  return {
    naziv: l.naziv,
    latitude: String(l.latitude),
    longitude: String(l.longitude),
    tip_vode: l.tip_vode,
    vrste: l.vrste.map((v) => v.id),
    sezona: l.sezona,
    doba_dana: l.doba_dana,
    trajanje: l.trajanje,
    tezina: l.tezina,
    broj_ribolovaca: String(l.broj_ribolovaca),
    oprema: l.oprema,
    tehnika: l.tehnika,
    oznake: l.oznake.map((o) => o.id),
  }
}

export default function LokacijaForma() {
  const { id } = useParams()
  const jeIzmena = Boolean(id)
  const navigate = useNavigate()

  const [sifarnici, setSifarnici] = useState(null)
  const [postojeca, setPostojeca] = useState(null)
  const [podaci, setPodaci] = useState(POCETNO)
  const [slika, setSlika] = useState(null)
  const [greske, setGreske] = useState({})
  const [greska, setGreska] = useState('')
  const [salje, setSalje] = useState(false)

  useEffect(() => {
    let aktivno = true
    Promise.all([ucitajSifarnike(), jeIzmena ? ucitajLokaciju(id) : null])
      .then(([s, l]) => {
        if (!aktivno) return
        setSifarnici(s)
        if (l) {
          if (!l.moze_da_menja) {
            setGreska('Lokaciju može da izmeni samo njen autor.')
            return
          }
          setPostojeca(l)
          setPodaci(izLokacije(l))
        }
      })
      .catch((err) => aktivno && setGreska(porukaGreske(err)))
    return () => {
      aktivno = false
    }
  }, [id, jeIzmena])

  // Pregled izabrane slike pre slanja
  const pregledSlike = useMemo(() => (slika ? URL.createObjectURL(slika) : null), [slika])
  useEffect(() => () => pregledSlike && URL.revokeObjectURL(pregledSlike), [pregledSlike])

  const promena = (e) => setPodaci({ ...podaci, [e.target.name]: e.target.value })
  const postavi = (kljuc) => (vrednost) => setPodaci({ ...podaci, [kljuc]: vrednost })

  const naIzborSlike = (e) => {
    const fajl = e.target.files[0] || null
    const greskaSlike = fajl ? validirajSliku(fajl) : null
    setGreske({ ...greske, slika: greskaSlike })
    if (greskaSlike) {
      e.target.value = ''
      setSlika(null)
    } else {
      setSlika(fajl)
    }
  }

  const naSlanje = async (e) => {
    e.preventDefault()
    setGreska('')

    // Pri izmeni postojeća slika ostaje ako se ne izabere nova
    const noveGreske = validirajLokaciju(podaci, Boolean(slika || postojeca))
    setGreske(noveGreske)
    if (Object.keys(noveGreske).length) {
      setGreska('Proverite označena polja.')
      return
    }

    const zaSlanje = {
      ...podaci,
      latitude: Number(podaci.latitude.trim().replace(',', '.')),
      longitude: Number(podaci.longitude.trim().replace(',', '.')),
      broj_ribolovaca: Number(podaci.broj_ribolovaca),
    }

    setSalje(true)
    try {
      const l = jeIzmena ? await izmeniLokaciju(id, zaSlanje, slika) : await kreirajLokaciju(zaSlanje, slika)
      navigate(`/lokacije/${l.id}`, { replace: jeIzmena })
    } catch (err) {
      setGreske(err.response?.data?.polja || {})
      setGreska(porukaGreske(err, 'Lokacija nije sačuvana.'))
      setSalje(false)
    }
  }

  if (!sifarnici || (jeIzmena && !postojeca)) {
    return greska ? (
      <>
        <p className="poruka greska">{greska}</p>
        <Link to="/lokacije">Nazad na lokacije</Link>
      </>
    ) : (
      <div className="ucitavanje"><span className="spiner" /></div>
    )
  }

  const prikazSlike = pregledSlike || (postojeca ? urlSlikeLokacije(postojeca) : null)

  return (
    <div className="forma-lokacije">
      <Link to={jeIzmena ? `/lokacije/${id}` : '/lokacije'} className="link-nazad">← Nazad</Link>
      <div className="zaglavlje-stranice">
        <div>
          <p className="nadnaslov">{jeIzmena ? 'Izmena lokacije' : 'Nova lokacija'}</p>
          <h1>{jeIzmena ? postojeca.naziv : 'Objavite ribolovnu lokaciju'}</h1>
        </div>
      </div>

      <form onSubmit={naSlanje} noValidate>
        <section className="kartica">
          <fieldset>
            <legend>Osnovni podaci</legend>
            <Polje label="Naziv lokacije" greska={greske.naziv}>
              <input name="naziv" value={podaci.naziv} onChange={promena} placeholder="npr. Dunav kod Banatske Palanke" maxLength={120} />
            </Polje>
            <div className="red">
              <Polje label="Geografska širina (latitude)" greska={greske.latitude}>
                <input name="latitude" inputMode="decimal" value={podaci.latitude} onChange={promena} placeholder="od -90 do 90, npr. 44.8226" />
              </Polje>
              <Polje label="Geografska dužina (longitude)" greska={greske.longitude}>
                <input name="longitude" inputMode="decimal" value={podaci.longitude} onChange={promena} placeholder="od -180 do 180, npr. 21.3385" />
              </Polje>
            </div>
            <p className="pomoc">Koordinate predstavljaju stvarni položaj lokacije i koriste se za vremensku prognozu.</p>
            <div className="red razmak-gore">
              <Polje label="Tip vode" greska={greske.tip_vode}>
                <select name="tip_vode" value={podaci.tip_vode} onChange={promena}>
                  <option value="">Izaberite...</option>
                  {opcije(TIPOVI_VODE).map((o) => (
                    <option key={o.vrednost} value={o.vrednost}>{o.naziv}</option>
                  ))}
                </select>
              </Polje>
              <Polje label="Težina ribolova" greska={greske.tezina}>
                <select name="tezina" value={podaci.tezina} onChange={promena}>
                  <option value="">Izaberite...</option>
                  {opcije(TEZINE).map((o) => (
                    <option key={o.vrednost} value={o.vrednost}>{o.naziv}</option>
                  ))}
                </select>
              </Polje>
            </div>
          </fieldset>

          <fieldset>
            <legend>Ciljna riba</legend>
            <Polje grupa label="Izaberite jednu ili više vrsta" greska={greske.vrste}>
              <IzborCipova
                opcije={sifarnici.vrste.map((v) => ({ vrednost: v.id, naziv: v.naziv }))}
                izabrane={podaci.vrste}
                promena={postavi('vrste')}
              />
            </Polje>
          </fieldset>

          <fieldset>
            <legend>Kada i koliko</legend>
            <Polje grupa label="Preporučena sezona" greska={greske.sezona}>
              <IzborCipova opcije={opcije(SEZONE)} izabrane={podaci.sezona} promena={postavi('sezona')} />
            </Polje>
            <Polje grupa label="Preporučeno doba dana" greska={greske.doba_dana}>
              <IzborCipova opcije={opcije(DOBA_DANA)} izabrane={podaci.doba_dana} promena={postavi('doba_dana')} />
            </Polje>
            <div className="red">
              <Polje label="Preporučeno trajanje izleta" greska={greske.trajanje}>
                <input name="trajanje" value={podaci.trajanje} onChange={promena} placeholder="npr. 4–6 sati" maxLength={50} />
              </Polje>
              <Polje label="Preporučen broj ribolovaca" greska={greske.broj_ribolovaca}>
                <input name="broj_ribolovaca" type="number" min={1} max={50} step={1} value={podaci.broj_ribolovaca} onChange={promena} />
              </Polje>
            </div>
          </fieldset>

          <fieldset>
            <legend>Kako se peca</legend>
            <Polje label="Oprema i mamci" greska={greske.oprema}>
              <textarea name="oprema" rows={3} value={podaci.oprema} onChange={promena} maxLength={2000} />
            </Polje>
            <Polje label="Koraci / tehnika ribolova" greska={greske.tehnika}>
              <textarea name="tehnika" rows={5} value={podaci.tehnika} onChange={promena} maxLength={5000} />
            </Polje>
          </fieldset>

          <fieldset>
            <legend>Dodatne oznake</legend>
            <Polje grupa label="Opciono" greska={greske.oznake}>
              <IzborCipova
                opcije={sifarnici.oznake.map((o) => ({ vrednost: o.id, naziv: o.naziv }))}
                izabrane={podaci.oznake}
                promena={postavi('oznake')}
              />
            </Polje>
          </fieldset>

          <fieldset>
            <legend>Slika lokacije</legend>
            <div className="izbor-slike">
              {prikazSlike ? (
                <img src={prikazSlike} alt="Pregled slike lokacije" />
              ) : (
                <span className="izbor-slike-prazno"><Ikona ime="slika" velicina={32} /></span>
              )}
              <Polje label={jeIzmena ? 'Nova slika (opciono)' : 'Slika'} greska={greske.slika}>
                <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={naIzborSlike} />
                <span className="pomoc">JPG, PNG, GIF ili WEBP, najviše 2 MB.</span>
              </Polje>
            </div>
          </fieldset>
        </section>

        {greska && <p className="poruka greska">{greska}</p>}

        <div className="akcije">
          <button className="dugme" type="submit" disabled={salje}>
            {salje ? 'Čuvanje...' : jeIzmena ? 'Sačuvaj izmene' : 'Objavi lokaciju'}
          </button>
          <Link to={jeIzmena ? `/lokacije/${id}` : '/lokacije'} className="dugme tekstualno">Otkaži</Link>
        </div>
      </form>
    </div>
  )
}
