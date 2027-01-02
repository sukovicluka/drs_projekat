import api, { API_URL } from './klijent'

export const sifarnici = () => api.get('/locations/sifarnici').then((r) => r.data)

// filteri: { omiljene: '1' } ili { autor_id: id }
export const listaLokacija = (filteri = {}) => api.get('/locations', { params: filteri }).then((r) => r.data.lokacije)

export const lokacija = (id) => api.get(`/locations/${id}`).then((r) => r.data.lokacija)

// Lokacija se šalje kao multipart forma: podaci kao JSON i (opciono pri izmeni) slika
function forma(podaci, slika) {
  const f = new FormData()
  f.append('podaci', JSON.stringify(podaci))
  if (slika) f.append('slika', slika)
  return f
}

export const kreirajLokaciju = (podaci, slika) =>
  api.post('/locations', forma(podaci, slika)).then((r) => r.data.lokacija)

export const izmeniLokaciju = (id, podaci, slika) =>
  api.put(`/locations/${id}`, forma(podaci, slika)).then((r) => r.data.lokacija)

export const obrisiLokaciju = (id) => api.delete(`/locations/${id}`).then((r) => r.data)

export const oceniLokaciju = (id, ocena) => api.put(`/locations/${id}/ocena`, { ocena }).then((r) => r.data.lokacija)

export const dodajUOmiljene = (id) => api.post(`/locations/${id}/omiljene`).then((r) => r.data.lokacija)
export const ukloniIzOmiljenih = (id) => api.delete(`/locations/${id}/omiljene`).then((r) => r.data.lokacija)

export const komentari = (id) => api.get(`/locations/${id}/komentari`).then((r) => r.data.komentari)

export const ostaviKomentar = (id, { naslov, tekst }, slika) => {
  const f = new FormData()
  f.append('naslov', naslov)
  f.append('tekst', tekst)
  if (slika) f.append('slika', slika)
  return api.post(`/locations/${id}/komentari`, f).then((r) => r.data.komentar)
}

export const urlSlikeLokacije = (l) => `${API_URL}/api/locations/${l.id}/slika?v=${l.slika_verzija}`
export const urlSlikeKomentara = (id) => `${API_URL}/api/locations/komentari/${id}/slika`

// Prognoza sa ocenom povoljnosti; učitava se posebno, pa greška ne utiče na ostatak stranice
export const prognoza = (id) => api.get(`/locations/${id}/prognoza`).then((r) => r.data.prognoza)
