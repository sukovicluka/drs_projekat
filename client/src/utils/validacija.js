// Validacija na klijentu (ista pravila kao na serveru)

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function proveriTekst(greske, kljuc, vrednost, naziv, maks) {
  const v = (vrednost || '').trim()
  if (!v) greske[kljuc] = `${naziv} je obavezno polje.`
  else if (v.length > maks) greske[kljuc] = `${naziv} može imati najviše ${maks} karaktera.`
}

export function validirajEmail(email) {
  const v = (email || '').trim()
  if (!v) return 'Email je obavezno polje.'
  if (v.length > 120 || !EMAIL_REGEX.test(v)) return 'Email nije u ispravnom formatu.'
  return null
}

export function validirajLozinku(lozinka) {
  if (!lozinka || lozinka.length < 8) return 'Lozinka mora imati najmanje 8 karaktera.'
  if (lozinka.length > 128) return 'Lozinka može imati najviše 128 karaktera.'
  if (!/[A-Za-z]/.test(lozinka) || !/\d/.test(lozinka))
    return 'Lozinka mora sadržati bar jedno slovo i bar jednu cifru.'
  return null
}

export function validirajKorisnika(podaci, saLozinkom = true) {
  const greske = {}

  proveriTekst(greske, 'ime', podaci.ime, 'Ime', 50)
  proveriTekst(greske, 'prezime', podaci.prezime, 'Prezime', 50)
  proveriTekst(greske, 'drzava', podaci.drzava, 'Država', 60)
  proveriTekst(greske, 'ulica', podaci.ulica, 'Ulica', 100)
  proveriTekst(greske, 'broj', podaci.broj, 'Broj', 10)

  const greskaEmaila = validirajEmail(podaci.email)
  if (greskaEmaila) greske.email = greskaEmaila

  if (!podaci.datum_rodjenja) {
    greske.datum_rodjenja = 'Datum rođenja je obavezan.'
  } else {
    const datum = new Date(podaci.datum_rodjenja)
    const danas = new Date()
    danas.setHours(0, 0, 0, 0)
    if (Number.isNaN(datum.getTime()) || datum.getFullYear() < 1900) {
      greske.datum_rodjenja = 'Datum rođenja nije ispravan.'
    } else if (datum >= danas) {
      greske.datum_rodjenja = 'Datum rođenja mora biti u prošlosti.'
    }
  }

  if (!['muski', 'zenski'].includes(podaci.pol)) greske.pol = 'Izaberite pol.'

  if (saLozinkom) {
    const greskaLozinke = validirajLozinku(podaci.lozinka)
    if (greskaLozinke) greske.lozinka = greskaLozinke
    if (podaci.lozinka !== podaci.potvrda_lozinke) greske.potvrda_lozinke = 'Lozinke se ne poklapaju.'
  }

  return greske
}

export function validirajPromenuLozinke({ stara_lozinka, nova_lozinka, potvrda_lozinke }) {
  const greske = {}
  if (!stara_lozinka) greske.stara_lozinka = 'Unesite trenutnu lozinku.'
  const greskaLozinke = validirajLozinku(nova_lozinka)
  if (greskaLozinke) greske.nova_lozinka = greskaLozinke
  else if (nova_lozinka === stara_lozinka) greske.nova_lozinka = 'Nova lozinka mora se razlikovati od trenutne.'
  if (nova_lozinka !== potvrda_lozinke) greske.potvrda_lozinke = 'Lozinke se ne poklapaju.'
  return greske
}

// Ista ograničenja kao na serveru: JPG, PNG, GIF ili WEBP, najviše 2 MB
const DOZVOLJENI_TIPOVI_SLIKE = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
export const MAKS_VELICINA_SLIKE = 2 * 1024 * 1024

export function validirajSliku(fajl) {
  if (!fajl) return 'Izaberite sliku.'
  if (!DOZVOLJENI_TIPOVI_SLIKE.includes(fajl.type)) return 'Dozvoljeni formati slike su JPG, PNG, GIF i WEBP.'
  if (fajl.size > MAKS_VELICINA_SLIKE) return 'Slika može imati najviše 2 MB.'
  return null
}
