// Višestruki izbor preko čipova (npr. sezone, vrste ribe, oznake).
// opcije: [{ vrednost, naziv }], izabrane: niz izabranih vrednosti
export default function IzborCipova({ opcije, izabrane, promena }) {
  const prebaci = (vrednost) =>
    promena(izabrane.includes(vrednost) ? izabrane.filter((v) => v !== vrednost) : [...izabrane, vrednost])

  return (
    <div className="izbor-cipova">
      {opcije.map((o) => (
        <button
          key={o.vrednost}
          type="button"
          className={`cip ${izabrane.includes(o.vrednost) ? 'aktivan' : ''}`}
          aria-pressed={izabrane.includes(o.vrednost)}
          onClick={() => prebaci(o.vrednost)}
        >
          {o.naziv}
        </button>
      ))}
    </div>
  )
}
