// Couverture du livre, fidèle à la maquette « Nuit émeraude ».
export default function Couverture({ onOuvrir }: { onOuvrir: () => void }) {
  return (
    <main className="couverture">
      <svg className="couverture-motif" aria-hidden="true">
        <defs>
          <pattern id="etoiles" width="65" height="65" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="var(--motif)" strokeWidth="1.2">
              <rect x="18" y="18" width="29" height="29" />
              <rect x="18" y="18" width="29" height="29" transform="rotate(45 32.5 32.5)" />
              <path d="M0 0L18 18M65 0L47 18M0 65L18 47M65 65L47 47" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#etoiles)" />
      </svg>

      <div className="couverture-medaillon">
        <svg width="170" height="170" viewBox="0 0 100 100" aria-hidden="true">
          <g fill="none" stroke="var(--or)" strokeWidth="1.4">
            <rect x="20" y="20" width="60" height="60" />
            <rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)" />
            <rect x="30" y="30" width="40" height="40" transform="rotate(22.5 50 50)" />
            <rect x="30" y="30" width="40" height="40" transform="rotate(67.5 50 50)" />
          </g>
          <circle cx="50" cy="50" r="12" fill="none" stroke="var(--or-clair)" strokeWidth="1.4" />
          <circle cx="50" cy="50" r="4" fill="var(--or)" />
        </svg>
      </div>

      <div className="couverture-titre">
        <h1>Suivi de mon apprentissage du Qur'an</h1>
        <div className="separateur" aria-hidden="true">
          <span /><i /><span />
        </div>
        <p>Lecture · Tafsir · Méditation</p>
      </div>

      <button className="bouton-contour" onClick={onOuvrir}>Ouvrir le carnet</button>
    </main>
  )
}
