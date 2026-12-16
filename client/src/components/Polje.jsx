// Polje forme sa labelom i porukom greške.
// Za grupu dugmadi (npr. čipove) koristi se grupa={true}: tada omotač nije <label>,
// jer bi klik na tekst labele aktivirao prvo dugme u grupi
export default function Polje({ label, greska, className = '', grupa = false, children }) {
  const Omotac = grupa ? 'div' : 'label'
  return (
    <Omotac className={`polje ${greska ? 'neispravno' : ''} ${className}`} role={grupa ? 'group' : undefined} aria-label={grupa ? label : undefined}>
      <span className="polje-labela">{label}</span>
      {children}
      {greska && <small className="greska-polja">{greska}</small>}
    </Omotac>
  )
}
