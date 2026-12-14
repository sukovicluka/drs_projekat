// Dekorativni talasi na dnu tamnih sekcija
export default function Talasi({ className = '' }) {
  return (
    <svg className={`talasi ${className}`} viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
      <path
        className="talas-1"
        d="M0 64c120 22 240 33 360 22s240-44 360-44 240 33 360 44 240 0 360-22v56H0z"
      />
      <path
        className="talas-2"
        d="M0 88c160-18 320-27 480-14s320 40 480 40 320-26 480-40v46H0z"
      />
    </svg>
  )
}
