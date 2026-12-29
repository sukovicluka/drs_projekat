import api from './klijent'

export const najpopularnijeLokacije = () => api.get('/top/lokacije').then((r) => r.data.lokacije)
export const topAutori = () => api.get('/top/autori').then((r) => r.data.autori)
