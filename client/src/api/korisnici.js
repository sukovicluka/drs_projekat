import api, { API_URL } from './klijent'

// Profil prijavljenog korisnika
export const izmeniProfil = (podaci) => api.put('/users/me', podaci).then((r) => r.data.korisnik)

export const promeniLozinku = (staraLozinka, novaLozinka) =>
  api.put('/users/me/lozinka', { stara_lozinka: staraLozinka, nova_lozinka: novaLozinka }).then((r) => r.data)

export const postaviSliku = (fajl) => {
  const forma = new FormData()
  forma.append('slika', fajl)
  return api.put('/users/me/slika', forma).then((r) => r.data.korisnik)
}

export const obrisiSliku = () => api.delete('/users/me/slika').then((r) => r.data.korisnik)

// Adresa slike profila; verzija menja adresu posle izmene slike, pa pregledač ne prikazuje staru
export const urlSlikeKorisnika = (id, verzija = '') => `${API_URL}/api/users/${id}/slika?v=${verzija}`
