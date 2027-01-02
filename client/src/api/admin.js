import api from './klijent'

export const listaKorisnika = () => api.get('/admin/users').then((r) => r.data.korisnici)
export const obrisiKorisnika = (id) => api.delete(`/admin/users/${id}`).then((r) => r.data)

export const listaZahteva = (status) =>
  api.get('/admin/role-requests', { params: status ? { status } : {} }).then((r) => r.data.zahtevi)

export const odluciOZahtevu = (id, odluka, razlog) =>
  api.put(`/admin/role-requests/${id}`, { odluka, razlog }).then((r) => r.data.zahtev)

export const statistika = () => api.get('/admin/statistika').then((r) => r.data)
