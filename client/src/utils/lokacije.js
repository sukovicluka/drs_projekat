// Nazivi vrednosti koje server čuva kao kodove (isti skupovi kao u modelu Location)

export const TIPOVI_VODE = {
  reka: 'Reka',
  jezero: 'Jezero',
  kanal: 'Kanal',
  more: 'More',
  sljunkara: 'Šljunkara',
  ostalo: 'Ostalo',
}

export const TEZINE = { pocetnik: 'Početnik', srednji: 'Srednji', napredni: 'Napredni' }

export const SEZONE = { prolece: 'Proleće', leto: 'Leto', jesen: 'Jesen', zima: 'Zima' }

export const DOBA_DANA = { jutro: 'Jutro', dan: 'Dan', vece: 'Veče', noc: 'Noć' }

// Validacija na klijentu (ista pravila kao na serveru)

function proveriTekst(greske, kljuc, vrednost, naziv, minimum, maksimum) {
  const v = (vrednost || '').trim()
  if (!v) greske[kljuc] = `${naziv} je obavezno polje.`
  else if (v.length < minimum) greske[kljuc] = `${naziv} mora imati najmanje ${minimum} karaktera.`
  else if (v.length > maksimum) greske[kljuc] = `${naziv} može imati najviše ${maksimum} karaktera.`
}

function proveriKoordinatu(greske, kljuc, vrednost, naziv, granica) {
  const tekst = String(vrednost ?? '').trim().replace(',', '.')
  const broj = Number(tekst)
  if (!tekst || !Number.isFinite(broj)) greske[kljuc] = `${naziv} je obavezna i mora biti broj.`
  else if (broj < -granica || broj > granica) greske[kljuc] = `${naziv} mora biti između -${granica} i ${granica}.`
}

export function validirajLokaciju(podaci, imaSliku) {
  const greske = {}

  proveriTekst(greske, 'naziv', podaci.naziv, 'Naziv', 3, 120)
  proveriKoordinatu(greske, 'latitude', podaci.latitude, 'Geografska širina', 90)
  proveriKoordinatu(greske, 'longitude', podaci.longitude, 'Geografska dužina', 180)

  if (!TIPOVI_VODE[podaci.tip_vode]) greske.tip_vode = 'Izaberite tip vode.'
  if (!TEZINE[podaci.tezina]) greske.tezina = 'Izaberite težinu ribolova.'
  if (!podaci.vrste.length) greske.vrste = 'Izaberite bar jednu ciljnu vrstu ribe.'
  if (!podaci.sezona.length) greske.sezona = 'Izaberite bar jednu sezonu.'
  if (!podaci.doba_dana.length) greske.doba_dana = 'Izaberite bar jedno doba dana.'

  proveriTekst(greske, 'trajanje', podaci.trajanje, 'Trajanje izleta', 1, 50)

  const broj = String(podaci.broj_ribolovaca ?? '').trim()
  if (!/^\d+$/.test(broj) || Number(broj) < 1 || Number(broj) > 50)
    greske.broj_ribolovaca = 'Preporučeni broj ribolovaca mora biti ceo broj od 1 do 50.'

  proveriTekst(greske, 'oprema', podaci.oprema, 'Oprema i mamci', 3, 2000)
  proveriTekst(greske, 'tehnika', podaci.tehnika, 'Koraci i tehnika', 3, 5000)

  if (!imaSliku) greske.slika = 'Slika lokacije je obavezna.'

  return greske
}

export function validirajKomentar(podaci) {
  const greske = {}
  proveriTekst(greske, 'naslov', podaci.naslov, 'Naslov', 1, 120)
  proveriTekst(greske, 'tekst', podaci.tekst, 'Tekst', 1, 2000)
  return greske
}

// Prosečna ocena za prikaz, npr. 4,5
export function formatirajOcenu(ocena) {
  return ocena == null ? '–' : ocena.toLocaleString('sr-Latn-RS', { maximumFractionDigits: 1 })
}
