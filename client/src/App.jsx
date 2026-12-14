import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Navigacija from './components/Navigacija'
import { AuthProvider } from './context/AuthContext'
import AdminKorisnici from './pages/admin/AdminKorisnici'
import AdminZahtevi from './pages/admin/AdminZahtevi'
import Pocetna from './pages/Pocetna'
import Prijava from './pages/Prijava'
import Registracija from './pages/Registracija'
import GostRuta from './routes/GostRuta'
import ZasticenaRuta from './routes/ZasticenaRuta'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navigacija />
        <Routes>
          {/* Dostupno samo neprijavljenim korisnicima (sopstveni raspored preko celog ekrana) */}
          <Route element={<GostRuta />}>
            <Route path="/prijava" element={<Prijava />} />
            <Route path="/registracija" element={<Registracija />} />
          </Route>

          {/* Dostupno svim prijavljenim korisnicima */}
          <Route element={<ZasticenaRuta />}>
            <Route path="/" element={<Pocetna />} />
          </Route>

          {/* Dostupno samo administratoru */}
          <Route element={<ZasticenaRuta uloge={['admin']} />}>
            <Route path="/admin/korisnici" element={<AdminKorisnici />} />
            <Route path="/admin/zahtevi" element={<AdminZahtevi />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
