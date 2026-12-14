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
