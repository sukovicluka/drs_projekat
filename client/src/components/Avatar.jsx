import { useState } from 'react'

// Slika profila, a ako je nema, krug sa inicijalima korisnika;
// boja kruga zavisi od imena da bi svaki korisnik bio prepoznatljiv
const BOJE = ['#12506b', '#1b8a8f', '#5c7f4a', '#b5652e', '#6b4e8a', '#2f6f9f']

export default function Avatar({ ime = '', prezime = '', velicina = 36, slika = null }) {
  // Pamti se adresa slike koja nije uspela da se učita, da bi se tada prikazali inicijali
  const [neuspela, setNeuspela] = useState(null)

  if (slika && neuspela !== slika) {
    return (
      <img
        className="avatar"
        src={slika}
        alt={`${ime} ${prezime}`}
        width={velicina}
        height={velicina}
        onError={() => setNeuspela(slika)}
      />
    )
  }

  const inicijali = `${ime[0] || ''}${prezime[0] || ''}`.toUpperCase()
  const zbir = [...`${ime}${prezime}`].reduce((s, z) => s + z.charCodeAt(0), 0)
  return (
    <span
      className="avatar"
      style={{
        width: velicina,
        height: velicina,
        fontSize: velicina * 0.38,
        background: BOJE[zbir % BOJE.length],
      }}
    >
      {inicijali}
    </span>
  )
}
