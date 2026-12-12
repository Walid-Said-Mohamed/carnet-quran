import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from './db.ts'
import JournalEditeur from './JournalEditeur.tsx'
import { SOURATES } from './sourates.ts'
import { texteBrut } from './texte.ts'

// « 2026-12-12 » lu en heure locale (new Date('2026-12-12') serait en UTC et pourrait tomber la veille).
const jourLocal = (date: string) => {
  const [a, m, j] = date.split('-').map(Number)
  return new Date(a, m - 1, j)
}

export default function PageJournal({ onSommaire }: { onSommaire: () => void }) {
  const [choisie, setEtiquette] = useState<string | null>(null)
  const [ouverte, setOuverte] = useState<number | null>(null)
  // Plus récente en haut ; à date égale, la dernière écrite d'abord.
  const entrees = useLiveQuery(async () =>
    (await db.journal.toArray()).sort((a, b) => b.date.localeCompare(a.date) || b.cree.localeCompare(a.cree)))
  const etiquettes = useLiveQuery(() => db.journal.orderBy('etiquettes').uniqueKeys()) as string[] | undefined

  // Une étiquette retirée de toutes les entrées ne filtre plus rien.
  const etiquette = choisie && etiquettes?.includes(choisie) ? choisie : null
  const resultats = (entrees ?? []).filter((e) => !etiquette || e.etiquettes.includes(etiquette))
  const mois: { nom: string; entrees: typeof resultats }[] = []
  for (const e of resultats) {
    const nom = jourLocal(e.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    if (mois.at(-1)?.nom !== nom) mois.push({ nom, entrees: [] })
    mois.at(-1)!.entrees.push(e)
  }

  const nouvelle = async () => {
    const maintenant = new Date()
    const date = maintenant.toLocaleDateString('sv-SE') // AAAA-MM-JJ, en heure locale
    setOuverte(await db.journal.add({ date, titre: '', html: '', etiquettes: [], cree: maintenant.toISOString(), modifie: maintenant.toISOString() }))
  }

  return (
    <main className="page page-meditations">
      <header className="sommaire-entete">
        <div className="entete-liens"><button className="lien" onClick={onSommaire}>‹ Sommaire</button></div>
        <h1>Journal</h1>
        <div className="separateur" aria-hidden="true"><span /><i /><span /></div>
      </header>

      <button className="bouton-ajout" onClick={nouvelle}>+ Nouvelle entrée</button>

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

      {entrees?.length === 0 && <p className="vide">Ton journal est vide pour l'instant.</p>}

      {mois.map((m) => (
        <section key={m.nom} aria-label={m.nom} className="journal-mois">
          <h2 className="section-titre-seul">{m.nom}</h2>
          <ul className="liste-meditations">
            {m.entrees.map((e) => {
              const jour = jourLocal(e.date)
              const s = e.sourate ? SOURATES[e.sourate - 1] : null
              return (
                <li key={e.id}>
                  <button className="carte-meditation carte-journal" onClick={() => setOuverte(e.id)}>
                    <span className="journal-date">
                      <span className="journal-jour">{jour.getDate()}</span>
                      <span>{jour.toLocaleDateString('fr-FR', { weekday: 'short' })}</span>
                    </span>
                    <span className="journal-corps">
                      <span className="carte-titre">{e.titre || 'Sans titre'}</span>
                      {e.html && <span className="carte-texte">{texteBrut(e.html)}</span>}
                      {(s || e.etiquettes.length > 0) && (
                        <span className="carte-etiquettes">
                          {s && <span className="carte-lien">{s.translit}{e.verset ? ` · v. ${e.verset}` : ''}</span>}
                          {e.etiquettes.map((x) => <span key={x} className="etiquette">{x}</span>)}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      {ouverte !== null && <JournalEditeur id={ouverte} onFermer={() => setOuverte(null)} />}
    </main>
  )
}
