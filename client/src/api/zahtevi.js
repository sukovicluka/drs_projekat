import api from './klijent'

// Zahtev za ulogu autora (ribolovac)
export const posaljiZahtev = () => api.post('/role-requests').then((r) => r.data.zahtev)
export const mojZahtev = () => api.get('/role-requests/moj').then((r) => r.data.zahtev)
