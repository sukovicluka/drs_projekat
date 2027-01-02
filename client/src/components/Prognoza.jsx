import { useEffect, useState } from 'react'
import { prognoza as ucitajPrognozu } from '../api/lokacije'
import Ikona from './Ikona'

const STRANE_SVETA = ['S', 'SI', 'I', 'JI', 'J', 'JZ', 'Z', 'SZ']

// Pravac vetra je ugao (0° = sever) iz kog vetar duva
function stranaSveta(stepeni) {
  return STRANE_SVETA[Math.round(stepeni / 45) % 8]
}

// Datum stiže kao "2026-12-30" (lokalni datum lokacije), pa se ne pretvara kroz UTC
function formatirajDan(datum) {
  const [g, m, d] = datum.split('-').map(Number)
  return new Date(g, m - 1, d).toLocaleDateString('sr-Latn-RS', { weekday: 'short', day: 'numeric', month: 'numeric' })
}

function formatirajVreme(unix) {
  return new Date(unix * 1000).toLocaleString('sr-Latn-RS', { dateStyle: 'short', timeStyle: 'short' })
}

function DanPrognoze({ dan }) {
  return (
    <li className="dan-prognoze">
      <strong className="dan-naziv">{formatirajDan(dan.datum)}</strong>

      {dan.ocena !== null && dan.ocena !== undefined ? (
        <div className={`ocena-povoljnosti ${dan.kategorija}`}>
          <span className="ocena-broj">{dan.ocena}</span>
          <small>{dan.kategorija_naziv}</small>
        </div>
      ) : (
        <p className="napomena">Ocena nije dostupna.</p>
      )}

      <dl className="parametri-prognoze">
        <div>
          <dt>Temperatura</dt>
          <dd>{dan.temperatura_min ?? '–'} / {dan.temperatura_max ?? '–'} °C</dd>
        </div>
        <div>
          <dt>Vetar</dt>
          <dd>
            {dan.vetar_brzina_max ?? '–'} km/h
            {dan.vetar_pravac !== null && (
              <span className="pravac-vetra" title={`Duva iz pravca ${dan.vetar_pravac}°`}>
                {/* Strelica pokazuje kuda vetar duva (suprotno od pravca iz kog dolazi) */}
                <span style={{ transform: `rotate(${dan.vetar_pravac + 90}deg)` }}>
                  <Ikona ime="strelica" velicina={14} />
                </span>
                {stranaSveta(dan.vetar_pravac)}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt>Pritisak</dt>
          <dd>
            {dan.pritisak_prosek ?? '–'} hPa
            {dan.pritisak_promena !== null && <small> (±{dan.pritisak_promena})</small>}
          </dd>
        </div>
      </dl>

      {dan.preporuka && <p className="preporuka">{dan.preporuka}</p>}
    </li>
  )
}

// Prognoza i ocena povoljnosti; učitava se nezavisno od ostatka stranice lokacije
export default function Prognoza({ lokacijaId }) {
  const [podaci, setPodaci] = useState(null)
  const [greska, setGreska] = useState(false)

  useEffect(() => {
    let aktivno = true
    ucitajPrognozu(lokacijaId)
      .then((p) => aktivno && setPodaci(p))
      .catch(() => aktivno && setGreska(true))
    return () => {
      aktivno = false
    }
  }, [lokacijaId])

  let sadrzaj
  if (greska) {
    sadrzaj = <p className="poruka greska"><Ikona ime="oblak" /> Prognoza trenutno nije dostupna.</p>
  } else if (podaci === null) {
    sadrzaj = <div className="ucitavanje malo"><span className="spiner" /></div>
  } else if (!podaci.dostupna) {
    sadrzaj = <p className="poruka info"><Ikona ime="oblak" /> {podaci.napomena}</p>
  } else {
    sadrzaj = (
      <>
        {!podaci.aktuelna && (
          <p className="poruka upozorenje">
            <Ikona ime="sat" /> {podaci.napomena} Preuzeto: {formatirajVreme(podaci.preuzeto)}.
          </p>
        )}
        <ul className="prognoza-dani">
          {podaci.dani.map((d) => (
            <DanPrognoze key={d.datum} dan={d} />
          ))}
        </ul>
      </>
    )
  }

  return (
    <section className="kartica">
      <div className="kartica-zaglavlje">
        <span className="kartica-ikona"><Ikona ime="oblak" velicina={22} /></span>
        <div className="kartica-naslov">
          <h2>Prognoza za ribolov</h2>
          <p className="napomena">
            Vremenski uslovi i ocena povoljnosti (0–100) za naredne dane.
            {podaci?.dostupna && podaci.aktuelna && ` Ažurirano: ${formatirajVreme(podaci.preuzeto)}.`}
          </p>
        </div>
      </div>
      {sadrzaj}
    </section>
  )
}
