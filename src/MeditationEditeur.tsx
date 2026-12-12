import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db, type Meditation } from './db.ts'
import { Editeur } from './Notes.tsx'
import { SOURATES } from './sourates.ts'

const maj = (id: number, changement: Partial<Meditation>) =>
  db.meditations.update(id, { ...changement, modifie: new Date().toISOString() })

// Une méditation sans titre, texte ni étiquette ne sert à rien : on l'efface en fermant.
const supprimerSiVide = (id: number) =>
  db.transaction('rw', db.meditations, async () => {
    const m = await db.meditations.get(id)
    if (m && !m.titre.trim() && !m.html && m.etiquettes.length === 0) await db.meditations.delete(id)
  })

// Éditeur plein écran d'une méditation, enregistré au fil de la saisie.
export default function MeditationEditeur({ id, onFermer }: { id: number; onFermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [m, setM] = useState<Meditation | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const toutes = useLiveQuery(() => db.meditations.orderBy('etiquettes').uniqueKeys()) as string[] | undefined

  useEffect(() => {
    db.meditations.get(id).then((x) => setM(x ?? null))
    ref.current?.showModal()
  }, [id])

  const changer = (changement: Partial<Meditation>) => {
    setM((x) => (x ? { ...x, ...changement } : x))
    maj(id, changement)
  }
  const fermer = () => {
    onFermer()
    setTimeout(() => supprimerSiVide(id)) // après l'enregistrement du texte en attente
  }

  const s = m ? SOURATES[m.sourate - 1] : null

  return (
    <dialog ref={ref} className="editeur-meditation" aria-labelledby="titre-editeur-meditation" onClose={fermer}>
      <div className="editeur-meditation-haut">
        <button className="lien" onClick={() => ref.current?.close()}>‹ Terminé</button>
        <h2 id="titre-editeur-meditation">Méditation</h2>
        <span />
      </div>
      {m && s && (
        <>
          <label className="champ">
            <span>Titre</span>
            <input type="text" dir="auto" value={m.titre} placeholder="Donne un titre à ta méditation" onChange={(e) => changer({ titre: e.target.value })} />
          </label>
          <label className="champ">
            <span>Verset</span>
            <select value={m.verset ?? ''} onChange={(e) => changer({ verset: e.target.value ? Number(e.target.value) : undefined })}>
              <option value="">Toute la sourate ({s.translit})</option>
              {Array.from({ length: s.versets }, (_, i) => <option key={i + 1} value={i + 1}>Verset {i + 1}</option>)}
            </select>
          </label>
          <ChampEtiquettes valeurs={m.etiquettes} toutes={toutes} onChanger={(etiquettes) => changer({ etiquettes })} />
          <Editeur
            initial={m.html}
            etiquette="Texte de la méditation"
            indication="Écris ta méditation…"
            onEnregistrer={(html) => maj(id, { html })}
          />
          {confirmer ? (
            <div className="confirmation" role="alert">
              <span>Supprimer définitivement cette méditation ?</span>
              <button className="bouton-simple" onClick={() => setConfirmer(false)}>Annuler</button>
              <button className="bouton-danger" onClick={async () => { await db.meditations.delete(id); ref.current?.close() }}>Supprimer</button>
            </div>
          ) : (
            <button className="bouton-danger supprimer-meditation" onClick={() => setConfirmer(true)}>Supprimer cette méditation</button>
          )}
        </>
      )}
    </dialog>
  )
}

// Étiquettes d'une méditation ou d'une entrée du journal : retirer, ajouter, ou reprendre une étiquette déjà utilisée.
export function ChampEtiquettes({ valeurs, toutes, onChanger }: { valeurs: string[]; toutes?: string[]; onChanger: (e: string[]) => void }) {
  const [nouvelle, setNouvelle] = useState('')
  const ajouter = (e: string) => {
    const t = e.trim().replace(/^./, (c) => c.toUpperCase()) // « patience » et « Patience » = même étiquette
    if (t && !valeurs.some((x) => x.toLowerCase() === t.toLowerCase())) onChanger([...valeurs, t])
    setNouvelle('')
  }
  const suggestions = (toutes ?? []).filter((e) => !valeurs.some((x) => x.toLowerCase() === e.toLowerCase()))
  return (
    <div className="champ">
      <span id="titre-etiquettes">Étiquettes</span>
      {valeurs.length > 0 && (
        <ul className="etiquettes" aria-labelledby="titre-etiquettes">
          {valeurs.map((e) => (
            <li key={e}>
              <button className="etiquette active" aria-label={`Retirer l'étiquette ${e}`} onClick={() => onChanger(valeurs.filter((x) => x !== e))}>
                {e} ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="ajout-etiquette" onSubmit={(e) => { e.preventDefault(); ajouter(nouvelle) }}>
        <input type="text" aria-label="Nouvelle étiquette" placeholder="Ex. : Patience" value={nouvelle} onChange={(e) => setNouvelle(e.target.value)} />
        <button className="bouton-simple" type="submit">Ajouter</button>
      </form>
      {suggestions.length > 0 && (
        <ul className="etiquettes" aria-label="Étiquettes déjà utilisées">
          {suggestions.map((e) => (
            <li key={e}><button className="etiquette" onClick={() => ajouter(e)}>+ {e}</button></li>
          ))}
        </ul>
      )}
    </div>
  )
}
