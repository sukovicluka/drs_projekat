import Ikona from './Ikona'
import Talasi from './Talasi'

// Raspored za prijavu i registraciju: vizuelni deo sa leve, forma sa desne strane
export default function AuthRaspored({ children }) {
  return (
    <div className="auth">
      <aside className="auth-vizual">
        <div className="auth-vizual-sadrzaj">
          <div className="logo logo-svetli">
            <span className="logo-znak"><Ikona ime="riba" velicina={22} /></span>
            Na vodi
          </div>

          <h1 className="auth-naslov">
            Pronađi svoje <em>mesto</em> na vodi.
          </h1>
          <p className="auth-podnaslov">
            Platforma na kojoj ribolovci dele proverene lokacije, beleže ulov i prate uslove za ribolov.
          </p>

          <ul className="auth-prednosti">
            <li><Ikona ime="lokacija" /> Ribolovne lokacije sa tačnim koordinatama</li>
            <li><Ikona ime="riba" /> Dnevnik ulova i rekordi svake lokacije</li>
            <li><Ikona ime="oblak" /> Prognoza i ocena povoljnosti za ribolov</li>
          </ul>
        </div>
        <Talasi />
      </aside>

      <section className="auth-forma">
        <div className="auth-forma-sadrzaj">{children}</div>
      </section>
    </div>
  )
}
