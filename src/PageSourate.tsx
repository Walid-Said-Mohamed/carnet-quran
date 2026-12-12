import { useLiveQuery } from 'dexie-react-hooks'
import { basculer, db } from './db.ts'
import Notes from './Notes.tsx'
import Versets from './Versets.tsx'
import { SOURATES } from './sourates.ts'

type Props = { n: number; onAller: (n: number) => void; onSommaire: () => void }

export default function PageSourate({ n, onAller, onSommaire }: Props) {
  const s = SOURATES[n - 1]
  const taches = useLiveQuery(() => db.modeleTaches.orderBy('ordre').toArray())
  const coches = useLiveQuery(() => db.coches.where('sourate').equals(n).toArray(), [n])
  const faites = new Set(coches?.map((c) => c.tache))
  const nbFaites = taches?.filter((t) => faites.has(t.id)).length ?? 0

  return (
    <main className="page page-sourate">
      <button className="lien" onClick={onSommaire}>‹ Sommaire</button>
      <header className="arche">
        <span className="arabe arche-arabe" lang="ar">{s.arabe}</span>
        <h1>{s.translit}</h1>
        <span className="arche-detail">Sourate {s.n} · {s.fr} · {s.versets} versets · {s.revelation}</span>
      </header>

      <section aria-labelledby="titre-taches">
        <div className="section-titre">
          <h2 id="titre-taches">Tâches</h2>
          {taches && <span className="badge">{nbFaites} / {taches.length}</span>}
        </div>
        <ul className="taches">
          {taches?.map((t) => {
            const cochee = faites.has(t.id)
            return (
              <li key={t.id}>
                <button aria-pressed={cochee} onClick={() => basculer(n, t.id, cochee)}>
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                    {cochee ? (
                      <>
                        <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" fill="var(--or)" />
                        <path d="M8 12.3l2.8 2.8L16.2 9.5" fill="none" stroke="var(--vert-nuit)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                      </>
                    ) : (
                      <rect x="5.5" y="5.5" width="13" height="13" transform="rotate(45 12 12)" fill="none" stroke="var(--or)" strokeWidth="1.6" />
                    )}
                  </svg>
                  <span className={cochee ? 'tache-faite' : undefined}>{t.libelle}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <Versets sourate={n} total={s.versets} />

      <Notes key={n} sourate={n} />

      <nav className="pied" aria-label="Sourates précédente et suivante">
        {n > 1 ? <button className="lien" onClick={() => onAller(n - 1)}>‹ {SOURATES[n - 2].translit}</button> : <span />}
        <span className="pied-page">page {s.n}</span>
        {n < 114 ? <button className="lien" onClick={() => onAller(n + 1)}>{SOURATES[n].translit} ›</button> : <span />}
      </nav>
    </main>
  )
}
