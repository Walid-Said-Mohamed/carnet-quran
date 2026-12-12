import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from './db.ts'
import { sauvegardeAncienne } from './sauvegarde.ts'
import { SOURATES } from './sourates.ts'

// Ignore majuscules, accents, apostrophes et tirets : « fatiha » trouve « Al-Fatihah ».
const simplifier = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[̀-ͯ'’\-\s]/g, '')

type Props = { onChoisir: (n: number) => void; onFermer: () => void; onReglages: () => void; onMeditations: () => void; onJournal: () => void }

export default function Sommaire({ onChoisir, onFermer, onReglages, onMeditations, onJournal }: Props) {
  const [recherche, setRecherche] = useState('')
  const q = simplifier(recherche)
  const taches = useLiveQuery(() => db.modeleTaches.toCollection().primaryKeys())
  const coches = useLiveQuery(() => db.coches.toArray())
  const nbAutres = useLiveQuery(async () => (await db.notes.count()) + (await db.versets.count()) + (await db.meditations.count()) + (await db.journal.count()))
  const rappel = (coches?.length || nbAutres) && sauvegardeAncienne()
  const parSourate = new Map<number, number>()
  for (const c of coches ?? []) if (taches?.includes(c.tache)) parSourate.set(c.sourate, (parSourate.get(c.sourate) ?? 0) + 1)
  const liste = q
    ? SOURATES.filter((s) => String(s.n) === q || [s.translit, s.fr, s.arabe].some((t) => simplifier(t).includes(q)))
    : SOURATES

  return (
    <main className="page">
      <header className="sommaire-entete">
        <div className="entete-liens">
          <button className="lien" onClick={onFermer}>‹ Couverture</button>
          <button className="lien" onClick={onMeditations}>Méditations</button>
          <button className="lien" onClick={onJournal}>Journal</button>
          <button className="lien" onClick={onReglages}>Réglages</button>
        </div>
        <h1>Sommaire</h1>
        <div className="separateur" aria-hidden="true"><span /><i /><span /></div>
      </header>

      {rappel ? (
        <button className="rappel" onClick={onReglages}>Pense à sauvegarder ton carnet (Réglages › Sauvegarde)</button>
      ) : null}

      <label className="recherche">
        <span className="visuellement-cache">Rechercher une sourate</span>
        <input
          type="search"
          placeholder="Rechercher par nom ou numéro"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
      </label>

      <ol className="sommaire-liste">
        {liste.map((s) => (
          <li key={s.n}>
            <button onClick={() => onChoisir(s.n)}>
              <span className="sommaire-numero">{s.n}</span>
              <span className="sommaire-noms">
                <span className="sommaire-translit">{s.translit}</span>
                <span className="sommaire-detail">{s.fr}</span>
                <span className="sommaire-detail">{s.versets} versets · {s.revelation}</span>
              </span>
              <span className="arabe sommaire-arabe" lang="ar">{s.arabe}</span>
              {taches && (
                <span className={parSourate.get(s.n) === taches.length ? 'sommaire-progres complet' : 'sommaire-progres'}>
                  {parSourate.get(s.n) ?? 0}/{taches.length}
                </span>
              )}
            </button>
          </li>
        ))}
      </ol>
      {liste.length === 0 && <p className="vide">Aucune sourate trouvée.</p>}
    </main>
  )
}
