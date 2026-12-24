import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { creerNote, db, parDate, type Note } from './db.ts'
import NoteEditeur from './NoteEditeur.tsx'
import { SOURATES } from './sourates.ts'
import { jourLocal, moisCourt, texteBrut } from './texte.ts'

// Sur la page d'une sourate, la carte montre le mois (la liste n'y est pas classée par mois) et ne répète pas le nom de la sourate.
export function CarteNote({ n, dansSourate, onOuvrir }: { n: Note; dansSourate?: boolean; onOuvrir: () => void }) {
  const jour = jourLocal(n.date)
  const lien = dansSourate
    ? n.verset ? `Verset ${n.verset}` : 'Toute la sourate'
    : n.sourate && SOURATES[n.sourate - 1].translit + (n.verset ? ` · v. ${n.verset}` : '')
  return (
    <li>
      <button className="carte-note carte-datee" onClick={onOuvrir}>
        <span className="carte-date">
          <span className="carte-jour">{jour.getDate()}</span>
          <span>{dansSourate ? moisCourt(jour) : jour.toLocaleDateString('fr-FR', { weekday: 'short' })}</span>
        </span>
        <span className="carte-corps">
          <span className="carte-titre">{n.titre || 'Sans titre'}</span>
          {n.html && <span className="carte-texte">{texteBrut(n.html)}</span>}
          {(lien || n.etiquettes.length > 0) && (
            <span className="carte-etiquettes">
              {lien && <span className="carte-lien">{lien}</span>}
              {n.etiquettes.map((e) => <span key={e} className="etiquette">{e}</span>)}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}

export default function Notes({ sourate }: { sourate: number }) {
  const liste = useLiveQuery(async () => (await db.mesNotes.where('sourate').equals(sourate).toArray()).sort(parDate), [sourate])
  const [ouverte, setOuverte] = useState<number | null>(null)

  return (
    <section aria-labelledby="titre-notes" className="notes">
      <div className="section-titre">
        <h2 id="titre-notes">Mes notes</h2>
        {liste && liste.length > 0 && <span className="badge">{liste.length}</span>}
      </div>
      <button className="bouton-ajout" onClick={async () => setOuverte(await creerNote(sourate))}>+ Nouvelle note</button>
      <ul className="liste-notes">
        {liste?.map((n) => <CarteNote key={n.id} n={n} dansSourate onOuvrir={() => setOuverte(n.id)} />)}
      </ul>
      {ouverte !== null && <NoteEditeur id={ouverte} onFermer={() => setOuverte(null)} />}
    </section>
  )
}
