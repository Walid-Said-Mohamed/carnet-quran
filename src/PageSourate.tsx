import { useLiveQuery } from 'dexie-react-hooks'
import { useRef } from 'react'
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

  // Glisser vers la gauche = sourate suivante, vers la droite = précédente.
  // Jamais pendant l'écriture, dans une fenêtre ouverte, ni pendant une sélection de texte.
  const depart = useRef<{ x: number; y: number } | null>(null)
  const debut = (e: React.TouchEvent) => {
    const cible = e.target as Element
    depart.current = e.touches.length === 1 && !cible.closest('input, textarea, select, [contenteditable="true"], dialog')
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null
  }
  const fin = (e: React.TouchEvent) => {
    const d = depart.current
    depart.current = null
    if (!d || window.getSelection()?.toString()) return
    const dx = e.changedTouches[0].clientX - d.x
    const dy = e.changedTouches[0].clientY - d.y
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) / 2) return
    if (dx < 0 && n < 114) onAller(n + 1)
    if (dx > 0 && n > 1) onAller(n - 1)
  }

  return (
    <main className="page page-sourate" onTouchStart={debut} onTouchEnd={fin}>
      <button className="lien" onClick={onSommaire}>‹ Sommaire</button>
      <header className="arche">
        <span className="arabe arche-arabe" lang="ar">{s.arabe}</span>
        <h1>{s.translit}</h1>
        <span className="arche-detail">Sourate {s.n} · {s.fr} · {s.versets} versets · {s.revelation}</span>
      </header>
      <div className="frise" aria-hidden="true" />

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
        <span className="pied-page"><span className="visuellement-cache">page </span>{s.n}</span>
        {n < 114 ? <button className="lien" onClick={() => onAller(n + 1)}>{SOURATES[n].translit} ›</button> : <span />}
      </nav>
    </main>
  )
}
