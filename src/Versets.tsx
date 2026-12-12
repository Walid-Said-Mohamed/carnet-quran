import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from './db.ts'
import FicheVerset from './FicheVerset.tsx'

// Au-delà de ce nombre, la grille est repliée au départ pour ne pas allonger la page.
const LONGUE = 60

// Grille des versets : doré = mémorisé, losange = tafsir lu, trait = note.
export default function Versets({ sourate, total }: { sourate: number; total: number }) {
  const lignes = useLiveQuery(() => db.versets.where('sourate').equals(sourate).toArray(), [sourate])
  const [ouvert, setOuvert] = useState<number | null>(null)
  const [deplie, setDeplie] = useState(total <= LONGUE)
  const parVerset = new Map(lignes?.map((v) => [v.verset, v]))
  const nbMem = lignes?.filter((v) => v.memorise).length ?? 0
  const nbTaf = lignes?.filter((v) => v.tafsirLu).length ?? 0

  return (
    <section aria-labelledby="titre-versets">
      <div className="section-titre">
        <h2 id="titre-versets">Versets</h2>
        <span className="badge">{nbMem} mémorisés · {nbTaf} tafsir</span>
      </div>
      {total > LONGUE && (
        <button className="bouton-contour versets-plier" aria-expanded={deplie} aria-controls="grille-versets" onClick={() => setDeplie(!deplie)}>
          {deplie ? 'Replier les versets' : `Afficher les ${total} versets`}
        </button>
      )}
      {deplie && (<>
      <div className="versets-legende" aria-hidden="true">
        <span><i className="legende-mem" />Mémorisé</span>
        <span><i className="legende-taf" />Tafsir lu</span>
        <span><i className="legende-note" />Note</span>
      </div>
      <ol className="versets" id="grille-versets">
        {Array.from({ length: total }, (_, i) => {
          const n = i + 1
          const v = parVerset.get(n)
          const etats = [v?.memorise && 'mémorisé', v?.tafsirLu && 'tafsir lu', v?.note && 'note'].filter(Boolean)
          return (
            <li key={n}>
              <button
                className={v?.memorise ? 'verset memorise' : 'verset'}
                aria-label={['Verset ' + n, ...etats].join(', ')}
                onClick={() => setOuvert(n)}
              >
                {n}
                <span className="verset-marques" aria-hidden="true">
                  <i className={v?.tafsirLu ? 'marque-taf' : undefined} />
                  <i className={v?.note ? 'marque-note' : undefined} />
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      </>)}
      {ouvert !== null && (
        <FicheVerset sourate={sourate} verset={ouvert} total={total} ligne={parVerset.get(ouvert)} onAller={setOuvert} onFermer={() => setOuvert(null)} />
      )}
    </section>
  )
}
