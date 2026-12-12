import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from './db.ts'
import JournalEditeur from './JournalEditeur.tsx'
import { CarteMeditation } from './Meditations.tsx'
import MeditationEditeur from './MeditationEditeur.tsx'
import { CarteJournal } from './PageJournal.tsx'
import { SOURATES } from './sourates.ts'
import { texteBrut } from './texte.ts'

// Ignore majuscules et accents : « meditation » trouve « Méditation ».
const simplifier = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const nomSourate = (n: number) => SOURATES[n - 1].translit

type Props = { onSommaire: () => void; onSourate: (n: number) => void }

export default function PageMeditations({ onSommaire, onSourate }: Props) {
  const [recherche, setRecherche] = useState('')
  const [choisie, setEtiquette] = useState<string | null>(null)
  const [ouverte, setOuverte] = useState<number | null>(null)
  const [entreeOuverte, setEntreeOuverte] = useState<number | null>(null)
  const meditations = useLiveQuery(() => db.meditations.reverse().sortBy('cree'))
  // Les étiquettes sont communes aux méditations et au journal.
  const etiquettes = useLiveQuery(async () => {
    const [m, j] = await Promise.all([db.meditations.orderBy('etiquettes').uniqueKeys(), db.journal.orderBy('etiquettes').uniqueKeys()])
    return [...new Set([...m, ...j] as string[])].sort((a, b) => a.localeCompare(b, 'fr'))
  })
  const journal = useLiveQuery(async () =>
    (await db.journal.toArray()).sort((a, b) => b.date.localeCompare(a.date) || b.cree.localeCompare(a.cree)))
  const notes = useLiveQuery(() => db.notes.toArray())
  const versets = useLiveQuery(() => db.versets.filter((v) => !!v.note).toArray())

  // Une étiquette retirée de toutes les méditations ne filtre plus rien.
  const etiquette = choisie && etiquettes?.includes(choisie) ? choisie : null
  const q = simplifier(recherche.trim())
  const trouve = (...textes: string[]) => !q || simplifier(textes.join(' ')).includes(q)
  const resultats = (meditations ?? []).filter((m) =>
    (!etiquette || m.etiquettes.includes(etiquette)) &&
    trouve(m.titre, texteBrut(m.html), nomSourate(m.sourate), m.etiquettes.join(' ')))
  // Le journal a sa propre page : on ne montre ses entrées ici que pour une recherche ou un filtre.
  const entrees = q || etiquette ? (journal ?? []).filter((e) =>
    (!etiquette || e.etiquettes.includes(etiquette)) &&
    trouve(e.titre, texteBrut(e.html), e.sourate ? nomSourate(e.sourate) : '', e.etiquettes.join(' '))) : []
  // Les notes n'ont pas d'étiquette : on ne les montre que pour une recherche sans filtre.
  const autres = q && !etiquette ? [
    ...(notes ?? []).filter((n) => trouve(texteBrut(n.html))).map((n) => ({ cle: 'n' + n.sourate, sourate: n.sourate, quoi: "Ce que j'ai appris", texte: texteBrut(n.html) })),
    ...(versets ?? []).filter((v) => trouve(v.note)).map((v) => ({ cle: `v${v.sourate}-${v.verset}`, sourate: v.sourate, quoi: `Note du verset ${v.verset}`, texte: v.note })),
  ] : []

  return (
    <main className="page page-meditations">
      <header className="sommaire-entete">
        <div className="entete-liens"><button className="lien" onClick={onSommaire}>‹ Sommaire</button></div>
        <h1>Méditations</h1>
        <div className="separateur" aria-hidden="true"><span /><i /><span /></div>
      </header>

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

      {meditations && (
        <p className="compte" aria-live="polite">
          {resultats.length} méditation{resultats.length > 1 ? 's' : ''}{autres.length > 0 && ` · ${autres.length} note${autres.length > 1 ? 's' : ''}`}
          {entrees.length > 0 && ` · ${entrees.length} entrée${entrees.length > 1 ? 's' : ''} du journal`}
        </p>
      )}
      {meditations?.length === 0 && <p className="vide">Aucune méditation pour l'instant. Ajoute-en depuis la page d'une sourate.</p>}

      <ul className="liste-meditations">
        {resultats.map((m) => (
          <CarteMeditation key={m.id} m={m} entete={`${nomSourate(m.sourate)} · ${m.verset ? 'v. ' + m.verset : 'toute la sourate'}`} onOuvrir={() => setOuverte(m.id)} />
        ))}
      </ul>

      {autres.length > 0 && (
        <section aria-labelledby="titre-autres-notes" className="autres-notes">
          <h2 id="titre-autres-notes" className="section-titre-seul">Dans tes notes</h2>
          <ul className="liste-meditations">
            {autres.map((a) => (
              <li key={a.cle}>
                <button className="carte-meditation" onClick={() => onSourate(a.sourate)}>
                  <span className="carte-entete"><span className="carte-lien">{nomSourate(a.sourate)} · {a.quoi}</span></span>
                  <span className="carte-texte">{a.texte}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {entrees.length > 0 && (
        <section aria-labelledby="titre-dans-journal" className="autres-notes">
          <h2 id="titre-dans-journal" className="section-titre-seul">Dans ton journal</h2>
          <ul className="liste-meditations">
            {entrees.map((e) => <CarteJournal key={e.id} e={e} onOuvrir={() => setEntreeOuverte(e.id)} />)}
          </ul>
        </section>
      )}

      {ouverte !== null && <MeditationEditeur id={ouverte} onFermer={() => setOuverte(null)} />}
      {entreeOuverte !== null && <JournalEditeur id={entreeOuverte} onFermer={() => setEntreeOuverte(null)} />}
    </main>
  )
}
