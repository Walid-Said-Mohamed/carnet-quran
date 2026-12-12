import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db.ts'

// Grille des versets : doré = mémorisé, losange = tafsir lu, trait = note.
export default function Versets({ sourate, total }: { sourate: number; total: number }) {
  const lignes = useLiveQuery(() => db.versets.where('sourate').equals(sourate).toArray(), [sourate])
  const parVerset = new Map(lignes?.map((v) => [v.verset, v]))
  const nbMem = lignes?.filter((v) => v.memorise).length ?? 0
  const nbTaf = lignes?.filter((v) => v.tafsirLu).length ?? 0

  return (
    <section aria-labelledby="titre-versets">
      <div className="section-titre">
        <h2 id="titre-versets">Versets</h2>
        <span className="badge">{nbMem} mémorisés · {nbTaf} tafsir</span>
      </div>
      <div className="versets-legende" aria-hidden="true">
        <span><i className="legende-mem" />Mémorisé</span>
        <span><i className="legende-taf" />Tafsir lu</span>
        <span><i className="legende-note" />Note</span>
      </div>
      <ol className="versets">
        {Array.from({ length: total }, (_, i) => {
          const n = i + 1
          const v = parVerset.get(n)
          const etats = [v?.memorise && 'mémorisé', v?.tafsirLu && 'tafsir lu', v?.note && 'note'].filter(Boolean)
          return (
            <li key={n}>
              <button
                className={v?.memorise ? 'verset memorise' : 'verset'}
                aria-label={['Verset ' + n, ...etats].join(', ')}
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
    </section>
  )
}
