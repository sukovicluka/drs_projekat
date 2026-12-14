// Polje forme sa labelom i porukom greške
export default function Polje({ label, greska, className = '', children }) {
  return (
    <label className={`polje ${greska ? 'neispravno' : ''} ${className}`}>
      <span className="polje-labela">{label}</span>
      {children}
      {greska && <small className="greska-polja">{greska}</small>}
    </label>
  )
}
