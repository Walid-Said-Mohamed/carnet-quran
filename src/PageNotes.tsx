import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { creerNote, db, etiquettesUtilisees, parDate, type Note } from './db.ts'
import NoteEditeur from './NoteEditeur.tsx'
import { CarteNote } from './Notes.tsx'
import { SOURATES } from './sourates.ts'
import { jourLocal, texteBrut } from './texte.ts'

// Ignore majuscules et accents : « meditation » trouve « Méditation ».
const simplifier = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const nomSourate = (n: number) => SOURATES[n - 1].translit

type Props = { onSommaire: () => void; onSourate: (n: number) => void }

export default function PageNotes({ onSommaire, onSourate }: Props) {
  const [recherche, setRecherche] = useState('')
  const [choisie, setEtiquette] = useState<string | null>(null)
  const [ouverte, setOuverte] = useState<number | null>(null)
  const notes = useLiveQuery(async () => (await db.mesNotes.toArray()).sort(parDate))
  const etiquettes = useLiveQuery(etiquettesUtilisees)
  const versets = useLiveQuery(() => db.versets.filter((v) => !!v.note).toArray())

  // Une étiquette retirée de toutes les notes ne filtre plus rien.
  const etiquette = choisie && etiquettes?.includes(choisie) ? choisie : null
  const q = simplifier(recherche.trim())
  const trouve = (...textes: string[]) => !q || simplifier(textes.join(' ')).includes(q)
  const resultats = (notes ?? []).filter((n) =>
    (!etiquette || n.etiquettes.includes(etiquette)) &&
    trouve(n.titre, texteBrut(n.html), n.sourate ? nomSourate(n.sourate) : '', n.etiquettes.join(' ')))
  // Les notes de versets n'ont pas d'étiquette : on ne les montre que pour une recherche sans filtre.
  const surVersets = q && !etiquette ? (versets ?? []).filter((v) => trouve(v.note)) : []
  const nb = resultats.length + surVersets.length

  const mois: { nom: string; notes: Note[] }[] = []
  for (const n of resultats) {
    const nom = jourLocal(n.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    if (mois.at(-1)?.nom !== nom) mois.push({ nom, notes: [] })
    mois.at(-1)!.notes.push(n)
  }

  return (
    <main className="page page-notes">
      <header className="sommaire-entete">
        <div className="entete-liens"><button className="lien" onClick={onSommaire}>‹ Sommaire</button></div>
        <h1>Mes notes</h1>
        <div className="separateur" aria-hidden="true"><span /><i /><span /></div>
      </header>

      <button className="bouton-ajout" onClick={async () => setOuverte(await creerNote())}>+ Nouvelle note</button>

      <label className="recherche">
        <span className="visuellement-cache">Rechercher dans toutes mes notes</span>
        <input type="search" placeholder="Rechercher dans toutes mes notes" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
      </label>

      {etiquettes && etiquettes.length > 0 && (
        <ul className="etiquettes filtre-etiquettes" aria-label="Filtrer par étiquette">
          {[null, ...etiquettes].map((e) => (
            <li key={e ?? ''}>
              <button className={etiquette === e ? 'etiquette active' : 'etiquette'} aria-pressed={etiquette === e} onClick={() => setEtiquette(e)}>
                {e ?? 'Toutes'}
              </button>
            </li>
          ))}
        </ul>
      )}

      {notes?.length === 0 && !q && <p className="vide">Aucune note pour l'instant.</p>}
      <p className={q || etiquette ? 'compte' : 'visuellement-cache'} role="status">{nb} note{nb > 1 ? 's' : ''}</p>

      {mois.map((m) => (
        <section key={m.nom} aria-label={m.nom} className="notes-mois">
          <h2 className="section-titre-seul">{m.nom}</h2>
          <ul className="liste-notes">
            {m.notes.map((n) => <CarteNote key={n.id} n={n} onOuvrir={() => setOuverte(n.id)} />)}
          </ul>
        </section>
      ))}

      {surVersets.length > 0 && (
        <section aria-labelledby="titre-sur-versets" className="notes-mois">
          <h2 id="titre-sur-versets" className="section-titre-seul">Notes de versets</h2>
          <ul className="liste-notes">
            {surVersets.map((v) => (
              <li key={`${v.sourate}-${v.verset}`}>
                <button className="carte-note" onClick={() => onSourate(v.sourate)}>
                  <span className="carte-lien">{nomSourate(v.sourate)} · v. {v.verset}</span>
                  <span className="carte-texte">{v.note}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ouverte !== null && <NoteEditeur id={ouverte} onFermer={() => setOuverte(null)} />}
    </main>
  )
}
