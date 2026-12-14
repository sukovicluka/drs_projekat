import { useCallback, useEffect, useState } from 'react'
import * as authApi from '../api/auth'
import { token } from '../api/klijent'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }) {
  const [korisnik, setKorisnik] = useState(null)
  // Ako postoji sačuvan token, korisnik se prvo učitava sa servera
  const [ucitava, setUcitava] = useState(() => Boolean(token.procitaj()))

  // Osvežava podatke o korisniku sa servera (npr. posle promene uloge)
  const osvezi = useCallback(async () => {
    try {
      const k = await authApi.trenutniKorisnik()
      setKorisnik(k)
      return k
    } catch {
      token.obrisi()
      setKorisnik(null)
      return null
    }
  }, [])

  useEffect(() => {
    if (token.procitaj()) {
      osvezi().finally(() => setUcitava(false))
    }

    const naIstekSesije = () => setKorisnik(null)
    window.addEventListener('sesija-istekla', naIstekSesije)
    return () => window.removeEventListener('sesija-istekla', naIstekSesije)
  }, [osvezi])

  const prijavi = async (email, lozinka) => {
    const podaci = await authApi.prijava(email, lozinka)
    token.sacuvaj(podaci.token)
    setKorisnik(podaci.korisnik)
    return podaci.korisnik
  }

  const odjavi = async () => {
    try {
      await authApi.odjava()
    } finally {
      token.obrisi()
      setKorisnik(null)
    }
  }

  return (
    <AuthContext.Provider value={{ korisnik, ucitava, prijavi, odjavi, osvezi }}>
      {children}
    </AuthContext.Provider>
  )
}
