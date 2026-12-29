import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { porukaGreske } from '../api/klijent'
import { urlSlikeKorisnika } from '../api/korisnici'
import { urlSlikeLokacije } from '../api/lokacije'
import { najpopularnijeLokacije, topAutori } from '../api/topListe'
import { useAuth } from '../context/useAuth'
import { formatirajOcenu, TIPOVI_VODE } from '../utils/lokacije'
import Avatar from './Avatar'
import Ikona from './Ikona'

// Učitava jednu listu; greška u jednoj listi ne utiče na drugu ni na ostatak stranice
function useLista(ucitaj) {
  const [lista, setLista] = useState(null)
  const [greska, setGreska] = useState('')

  useEffect(() => {
    let aktivno = true
    ucitaj()
      .then((l) => aktivno && setLista(l))
      .catch((err) => aktivno && setGreska(porukaGreske(err, 'Lista trenutno nije dostupna.')))
    return () => {
      aktivno = false
    }
  }, [ucitaj])

  return { lista, greska }
}

function TopLista({ naslov, opis, ikona, bojaIkone = '', podaci, prazno, prikazStavke }) {
  const { lista, greska } = podaci
  return (
    <section className="kartica top-lista">
      <div className="kartica-zaglavlje">
        <span className={`kartica-ikona ${bojaIkone}`}><Ikona ime={ikona} velicina={22} /></span>
        <div>
          <h2>{naslov}</h2>
          <p className="napomena">{opis}</p>
        </div>
      </div>

      {greska ? (
        <p className="poruka greska">{greska}</p>
      ) : lista === null ? (
        <div className="ucitavanje malo"><span className="spiner" /></div>
      ) : lista.length === 0 ? (
        <p className="napomena">{prazno}</p>
      ) : (
        <ol>
          {lista.map((stavka, i) => (
            <li key={stavka.id}>
              <span className="top-mesto">{i + 1}</span>
              {prikazStavke(stavka)}
              <span className="top-ocena">
                <Ikona ime="zvezda" velicina={16} /> {formatirajOcenu(stavka.prosecna_ocena)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

// Najpopularnije lokacije i najbolje ocenjeni autori (server ih čita iz keša)
export default function TopListe() {
  const { verzijaSlike } = useAuth()
  const lokacije = useLista(najpopularnijeLokacije)
  const autori = useLista(topAutori)

  return (
    <div className="top-liste">
      <TopLista
        naslov="Najpopularnije lokacije"
        opis="Po prosečnoj oceni i broju omiljenih."
        ikona="lokacija"
        bojaIkone="tirkiz"
        podaci={lokacije}
        prazno="Još nema ocenjenih lokacija."
        prikazStavke={(l) => (
          <>
            <img className="top-slika" src={urlSlikeLokacije(l)} alt="" loading="lazy" />
            <div className="top-tekst">
              <Link to={`/lokacije/${l.id}`}>{l.naziv}</Link>
              <small>{TIPOVI_VODE[l.tip_vode]} · omiljena kod {l.broj_omiljenih}</small>
            </div>
          </>
        )}
      />
      <TopLista
        naslov="Top autori"
        opis="Po prosečnoj oceni objavljenih lokacija."
        ikona="pero"
        bojaIkone="narandzasta"
        podaci={autori}
        prazno="Još nema ocenjenih autora."
        prikazStavke={(a) => (
          <>
            <Avatar
              ime={a.ime}
              prezime={a.prezime}
              velicina={44}
              slika={a.ima_sliku ? urlSlikeKorisnika(a.id, verzijaSlike) : null}
            />
            <div className="top-tekst">
              <strong>{a.ime} {a.prezime}</strong>
              <small>Ocenjenih lokacija: {a.broj_ocenjenih_lokacija}</small>
            </div>
          </>
        )}
      />
    </div>
  )
}
