import { Link } from 'react-router-dom'
import { urlSlikeLokacije } from '../api/lokacije'
import { formatirajOcenu, TEZINE, TIPOVI_VODE } from '../utils/lokacije'
import Ikona from './Ikona'
import Zvezdice from './Zvezdice'

// Kartica lokacije u listi; srce je prikazano samo korisnicima koji mogu da imaju omiljene
export default function KarticaLokacije({ lokacija: l, naOmiljene }) {
  return (
    <article className="kartica-lokacije">
      <Link to={`/lokacije/${l.id}`} className="kartica-lokacije-slika">
        <img src={urlSlikeLokacije(l)} alt={l.naziv} loading="lazy" />
        <span className="oznaka-vode">{TIPOVI_VODE[l.tip_vode]}</span>
      </Link>
      {naOmiljene && (
        <button
          className={`dugme-srce ${l.omiljena ? 'aktivno' : ''}`}
          onClick={() => naOmiljene(l)}
          title={l.omiljena ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
          aria-label={l.omiljena ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
          aria-pressed={l.omiljena}
        >
          <Ikona ime="srce" velicina={18} />
        </button>
      )}

      <div className="kartica-lokacije-telo">
        <h3>
          <Link to={`/lokacije/${l.id}`}>{l.naziv}</Link>
        </h3>
        <div className="ocena-red">
          <Zvezdice ocena={l.prosecna_ocena} velicina={15} />
          <strong>{formatirajOcenu(l.prosecna_ocena)}</strong>
          <span className="napomena">({l.broj_ocena})</span>
          <span className={`tezina ${l.tezina}`}>{TEZINE[l.tezina]}</span>
        </div>
        <p className="napomena vrste-tekst">
          <Ikona ime="riba" velicina={15} /> {l.vrste.map((v) => v.naziv).join(', ')}
        </p>
        {l.oznake.length > 0 && (
          <div className="oznake">
            {l.oznake.map((o) => (
              <span key={o.id} className="oznaka">{o.naziv}</span>
            ))}
          </div>
        )}
        <p className="kartica-lokacije-dno napomena">
          <span>{l.autor.ime} {l.autor.prezime}</span>
          <span><Ikona ime="srce" velicina={14} /> {l.broj_omiljenih}</span>
        </p>
      </div>
    </article>
  )
}
