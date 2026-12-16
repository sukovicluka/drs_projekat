// Skup jednostavnih linijskih ikonica (SVG), boja se nasleđuje od teksta
const PUTANJE = {
  udica: (
    <>
      <path d="M15 3v9.5a5.5 5.5 0 0 1-11 0V10" />
      <path d="M4 10l2.5 2.5" />
      <circle cx="15" cy="3" r="1" />
    </>
  ),
  riba: (
    <>
      <path d="M2.5 12c3-4.5 8.5-6.5 13.5-3.5L21 5v14l-5-3.5C11 18.5 5.5 16.5 2.5 12z" />
      <circle cx="7.5" cy="11" r="0.9" fill="currentColor" />
    </>
  ),
  pocetna: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  korisnici: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" />
      <circle cx="17.5" cy="8.5" r="2.5" />
      <path d="M16.5 13.6c2.8.4 5 2.8 5 5.9" />
    </>
  ),
  zahtev: (
    <>
      <path d="M4 4h16v12H9l-5 4z" />
      <path d="M8 9h8M8 12h5" />
    </>
  ),
  odjava: (
    <>
      <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
      <path d="M10 8l-4 4 4 4M6 12h10" />
    </>
  ),
  potvrda: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  odbij: <path d="M6 6l12 12M18 6L6 18" />,
  lokacija: (
    <>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  sat: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  strelica: <path d="M5 12h14M13 6l6 6-6 6" />,
  pero: (
    <>
      <path d="M4 20l4-1L19 8l-3-3L5 16z" />
      <path d="M14 7l3 3" />
    </>
  ),
  talas: <path d="M2 14c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M12 3v6" />,
  oblak: <path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-.5 8.5z" />,
  obrisi: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13M9 7V4h6v3" />
    </>
  ),
  stit: <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" />,
  zvezda: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />,
  srce: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  slika: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="M20.5 16l-5-5-8.5 8" />
    </>
  ),
  komentar: (
    <>
      <path d="M4 5h16v11H10l-4.5 3.5V16H4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </>
  ),
}

export default function Ikona({ ime, velicina = 20, className = '' }) {
  return (
    <svg
      className={`ikona ${className}`}
      width={velicina}
      height={velicina}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PUTANJE[ime]}
    </svg>
  )
}
