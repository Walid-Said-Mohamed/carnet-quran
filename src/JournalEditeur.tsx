import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db, type EntreeJournal } from './db.ts'
import { ChampEtiquettes } from './MeditationEditeur.tsx'
import { Editeur } from './Notes.tsx'
import { SOURATES } from './sourates.ts'

const maj = (id: number, changement: Partial<EntreeJournal>) =>
  db.journal.update(id, { ...changement, modifie: new Date().toISOString() })

// Une entrée sans titre, texte, étiquette ni lien ne sert à rien : on l'efface en fermant.
const supprimerSiVide = (id: number) =>
  db.transaction('rw', db.journal, async () => {
    const e = await db.journal.get(id)
    if (e && !e.titre.trim() && !e.html && e.etiquettes.length === 0 && !e.sourate) await db.journal.delete(id)
  })

// Éditeur plein écran d'une entrée du journal, enregistré au fil de la saisie (même présentation que les méditations).
export default function JournalEditeur({ id, onFermer }: { id: number; onFermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [e, setE] = useState<EntreeJournal | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  // Les étiquettes sont communes au journal et aux méditations.
  const toutes = useLiveQuery(async () => {
    const [j, m] = await Promise.all([db.journal.orderBy('etiquettes').uniqueKeys(), db.meditations.orderBy('etiquettes').uniqueKeys()])
    return [...new Set([...j, ...m] as string[])].sort((a, b) => a.localeCompare(b, 'fr'))
  })

  useEffect(() => {
    db.journal.get(id).then((x) => setE(x ?? null))
    ref.current?.showModal()
  }, [id])

  const changer = (changement: Partial<EntreeJournal>) => {
    setE((x) => (x ? { ...x, ...changement } : x))
    maj(id, changement)
  }
  const fermer = () => {
    onFermer()
    setTimeout(() => supprimerSiVide(id)) // après l'enregistrement du texte en attente
  }

  const s = e?.sourate ? SOURATES[e.sourate - 1] : null

  return (
    <dialog ref={ref} className="editeur-meditation" aria-labelledby="titre-editeur-journal" onClose={fermer}>
      <div className="editeur-meditation-haut">
        <button className="lien" onClick={() => ref.current?.close()}>‹ Terminé</button>
        <h2 id="titre-editeur-journal">Journal</h2>
        <span />
      </div>
      {e && (
        <>
          <label className="champ">
            <span>Date</span>
            <input type="date" value={e.date} required onChange={(x) => x.target.value && changer({ date: x.target.value })} />
          </label>
          <label className="champ">
            <span>Titre</span>
            <input type="text" dir="auto" value={e.titre} placeholder="Donne un titre à cette entrée" onChange={(x) => changer({ titre: x.target.value })} />
          </label>
          <div className="champ">
            <span id="titre-lien-journal">Lien (facultatif)</span>
            <div className="lien-journal" role="group" aria-labelledby="titre-lien-journal">
              <select aria-label="Sourate" value={e.sourate ?? ''} onChange={(x) => changer({ sourate: x.target.value ? Number(x.target.value) : undefined, verset: undefined })}>
                <option value="">Aucune sourate</option>
                {SOURATES.map((x) => <option key={x.n} value={x.n}>{x.n} · {x.translit}</option>)}
              </select>
              {s && (
                <select aria-label="Verset" value={e.verset ?? ''} onChange={(x) => changer({ verset: x.target.value ? Number(x.target.value) : undefined })}>
                  <option value="">Toute la sourate</option>
                  {Array.from({ length: s.versets }, (_, i) => <option key={i + 1} value={i + 1}>Verset {i + 1}</option>)}
                </select>
              )}
            </div>
          </div>
          <ChampEtiquettes valeurs={e.etiquettes} toutes={toutes} onChanger={(etiquettes) => changer({ etiquettes })} />
          <Editeur
            initial={e.html}
            etiquette="Texte de l'entrée"
            indication="Écris ta réflexion du jour…"
            onEnregistrer={(html) => maj(id, { html })}
          />
          {confirmer ? (
            <div className="confirmation" role="alert">
              <span>Supprimer définitivement cette entrée ?</span>
              <button className="bouton-simple" onClick={() => setConfirmer(false)}>Annuler</button>
              <button className="bouton-danger" onClick={async () => { await db.journal.delete(id); ref.current?.close() }}>Supprimer</button>
            </div>
          ) : (
            <button className="bouton-danger supprimer-meditation" onClick={() => setConfirmer(true)}>Supprimer cette entrée</button>
          )}
        </>
      )}
    </dialog>
  )
}
