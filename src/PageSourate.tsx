import { useLiveQuery } from 'dexie-react-hooks'
import { basculer, db } from './db.ts'
import Losange from './Losange.tsx'
import Meditations from './Meditations.tsx'
import Notes from './Notes.tsx'
import RefTafsir from './RefTafsir.tsx'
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
                  <Losange coche={cochee} />
                  <span className={cochee ? 'tache-faite' : undefined}>{t.libelle}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <Versets key={'versets' + n} sourate={n} total={s.versets} />

      <RefTafsir key={'ref' + n} sourate={n} />

      <Notes key={n} sourate={n} />

      <Meditations sourate={n} />

      <nav className="pied" aria-label="Sourates précédente et suivante">
        {n > 1 ? <button className="lien" onClick={() => onAller(n - 1)}>‹ {SOURATES[n - 2].translit}</button> : <span />}
        <span className="pied-page">page {s.n}</span>
        {n < 114 ? <button className="lien" onClick={() => onAller(n + 1)}>{SOURATES[n].translit} ›</button> : <span />}
      </nav>
    </main>
  )
}
