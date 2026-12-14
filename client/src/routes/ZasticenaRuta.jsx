import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Propušta samo prijavljene korisnike, a ako su zadate uloge, samo korisnike sa tim ulogama.
// Primer: <Route element={<ZasticenaRuta uloge={['admin']} />}> ... </Route>
export default function ZasticenaRuta({ uloge }) {
  const { korisnik, ucitava } = useAuth()
  const lokacija = useLocation()

  if (ucitava) return <div className="ucitavanje"><span className="spiner" /></div>

  if (!korisnik) return <Navigate to="/prijava" replace state={{ sa: lokacija.pathname }} />

  if (uloge && !uloge.includes(korisnik.uloga)) {
    return (
      <main className="sadrzaj">
        <p className="poruka greska">Nemate dozvolu za pristup ovoj stranici.</p>
      </main>
    )
  }

  return (
    <main className="sadrzaj">
      <Outlet />
    </main>
  )
}
