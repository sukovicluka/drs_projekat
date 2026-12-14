import api from './klijent'

export const registracija = (podaci) => api.post('/auth/register', podaci).then((r) => r.data)
export const prijava = (email, lozinka) => api.post('/auth/login', { email, lozinka }).then((r) => r.data)
export const odjava = () => api.post('/auth/logout').then((r) => r.data)
export const trenutniKorisnik = () => api.get('/auth/me').then((r) => r.data.korisnik)
