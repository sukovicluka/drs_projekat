// Krug sa inicijalima korisnika; boja zavisi od imena da bi svaki korisnik bio prepoznatljiv
const BOJE = ['#12506b', '#1b8a8f', '#5c7f4a', '#b5652e', '#6b4e8a', '#2f6f9f']

export default function Avatar({ ime = '', prezime = '', velicina = 36 }) {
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
