import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { db, etiquettesUtilisees, type Note } from './db.ts'
import Editeur from './Editeur.tsx'
import { SOURATES } from './sourates.ts'

const maj = (id: number, changement: Partial<Note>) =>
  db.mesNotes.update(id, { ...changement, modifie: new Date().toISOString() })

// Une note sans titre, texte ni étiquette ne sert à rien : on l'efface en fermant.
const supprimerSiVide = (id: number) =>
  db.transaction('rw', db.mesNotes, async () => {
    const e = await db.mesNotes.get(id)
    if (e && !e.titre.trim() && !e.html && e.etiquettes.length === 0) await db.mesNotes.delete(id)
  })

// Éditeur plein écran d'une note, enregistré au fil de la saisie.
export default function NoteEditeur({ id, onFermer }: { id: number; onFermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [e, setE] = useState<Note | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const toutes = useLiveQuery(etiquettesUtilisees)

  useEffect(() => {
    db.mesNotes.get(id).then((x) => setE(x ?? null))
    ref.current?.showModal()
  }, [id])

  const changer = (changement: Partial<Note>) => {
    setE((x) => (x ? { ...x, ...changement } : x))
    maj(id, changement)
  }
  const fermer = () => {
    onFermer()
    setTimeout(() => supprimerSiVide(id)) // après l'enregistrement du texte en attente
  }

  const s = e?.sourate ? SOURATES[e.sourate - 1] : null

  return (
    <dialog ref={ref} className="editeur-note" aria-labelledby="titre-editeur-note" onClose={fermer}>
      <div className="editeur-note-haut">
        <button className="lien" onClick={() => ref.current?.close()}>‹ Terminé</button>
        <h2 id="titre-editeur-note">Note</h2>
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
            <input type="text" dir="auto" value={e.titre} placeholder="Donne un titre à cette note" onChange={(x) => changer({ titre: x.target.value })} />
          </label>
          <div className="champ">
            <span id="titre-lien-note">Lien (facultatif)</span>
            <div className="lien-sourate" role="group" aria-labelledby="titre-lien-note">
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
            etiquette="Texte de la note"
            indication="Écris ta note…"
            onEnregistrer={(html) => maj(id, { html })}
          />
          {confirmer ? (
            <div className="confirmation" role="alert">
              <span>Supprimer définitivement cette note ?</span>
              <button className="bouton-simple" onClick={() => setConfirmer(false)}>Annuler</button>
              <button className="bouton-danger" onClick={async () => { await db.mesNotes.delete(id); ref.current?.close() }}>Supprimer</button>
            </div>
          ) : (
            <button className="bouton-danger supprimer-note" onClick={() => setConfirmer(true)}>Supprimer cette note</button>
          )}
        </>
      )}
    </dialog>
  )
}

// Étiquettes d'une note : retirer, ajouter, ou reprendre une étiquette déjà utilisée.
function ChampEtiquettes({ valeurs, toutes, onChanger }: { valeurs: string[]; toutes?: string[]; onChanger: (e: string[]) => void }) {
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
