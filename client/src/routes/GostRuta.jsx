import { Navigate, Outlet } from 'react-router-dom'
import AuthRaspored from '../components/AuthRaspored'
import { useAuth } from '../context/useAuth'

// Stranice za prijavu i registraciju nisu dostupne već prijavljenom korisniku
export default function GostRuta() {
  const { korisnik, ucitava } = useAuth()
  if (ucitava) return <div className="ucitavanje"><span className="spiner" /></div>
  if (korisnik) return <Navigate to="/" replace />
  return (
    <AuthRaspored>
      <Outlet />
    </AuthRaspored>
  )
}
