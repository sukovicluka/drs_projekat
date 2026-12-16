import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Navigacija from './components/Navigacija'
import { AuthProvider } from './context/AuthContext'
import AdminKorisnici from './pages/admin/AdminKorisnici'
import AdminZahtevi from './pages/admin/AdminZahtevi'
import LokacijaDetalji from './pages/lokacije/LokacijaDetalji'
import LokacijaForma from './pages/lokacije/LokacijaForma'
import Lokacije from './pages/lokacije/Lokacije'
import Pocetna from './pages/Pocetna'
import Prijava from './pages/Prijava'
import Profil from './pages/Profil'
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
            <Route path="/profil" element={<Profil />} />
            <Route path="/lokacije" element={<Lokacije />} />
            <Route path="/lokacije/:id" element={<LokacijaDetalji />} />
          </Route>

          {/* Objavljivanje i izmena lokacija: samo autor (vlasništvo proverava i server) */}
          <Route element={<ZasticenaRuta uloge={['autor']} />}>
            <Route path="/lokacije/nova" element={<LokacijaForma />} />
            <Route path="/lokacije/:id/izmena" element={<LokacijaForma />} />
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
