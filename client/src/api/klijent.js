import axios from 'axios'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const KLJUC_TOKENA = 'token'

export const token = {
  procitaj: () => localStorage.getItem(KLJUC_TOKENA),
  sacuvaj: (vrednost) => localStorage.setItem(KLJUC_TOKENA, vrednost),
  obrisi: () => localStorage.removeItem(KLJUC_TOKENA),
}

const api = axios.create({ baseURL: `${API_URL}/api` })

// Svaki zahtev automatski dobija JWT token u zaglavlju
api.interceptors.request.use((config) => {
  const t = token.procitaj()
  if (t) config.headers.Authorization = `Bearer ${t}`
  return config
})

// Ako server odgovori sa 401 za prijavljenog korisnika (istekao ili opozvan token),
// korisnik se odjavljuje na klijentu
api.interceptors.response.use(
  (odgovor) => odgovor,
  (greska) => {
    if (greska.response?.status === 401 && token.procitaj()) {
      token.obrisi()
      window.dispatchEvent(new Event('sesija-istekla'))
    }
    return Promise.reject(greska)
  },
)

// Izvlači poruku greške iz odgovora servera
export function porukaGreske(greska, podrazumevana = 'Došlo je do greške.') {
  return greska.response?.data?.error || podrazumevana
}

export default api
