import { useState } from 'react'
import Ikona from './Ikona'

// Prikaz ocene zvezdicama; ako je zadat naIzbor, korisnik može da izabere ocenu od 1 do 5
export default function Zvezdice({ ocena = 0, naIzbor, velicina = 18, onemoguceno = false }) {
  const [hover, setHover] = useState(0)
  const prikaz = hover || Math.round(ocena || 0)

  if (!naIzbor) {
    return (
      <span className="zvezdice" aria-label={`Ocena ${ocena ?? 0} od 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Ikona key={i} ime="zvezda" velicina={velicina} className={i <= prikaz ? 'puna' : ''} />
        ))}
      </span>
    )
  }

  return (
    <span className="zvezdice izbor" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={onemoguceno}
          onMouseEnter={() => setHover(i)}
          onClick={() => naIzbor(i)}
          aria-label={`Ocena ${i}`}
          title={`Ocena ${i}`}
        >
          <Ikona ime="zvezda" velicina={velicina} className={i <= prikaz ? 'puna' : ''} />
        </button>
      ))}
    </span>
  )
}
