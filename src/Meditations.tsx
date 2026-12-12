import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, type Meditation } from './db.ts'
import MeditationEditeur from './MeditationEditeur.tsx'
import { dateCourte, texteBrut } from './texte.ts'


export function CarteMeditation({ m, entete, onOuvrir }: { m: Meditation; entete: string; onOuvrir: () => void }) {
  return (
    <li>
      <button className="carte-meditation" onClick={onOuvrir}>
        <span className="carte-entete">
          <span className="carte-lien">{entete}</span>
          <span>{dateCourte(m.cree)}</span>
        </span>
        <span className="carte-titre">{m.titre || 'Sans titre'}</span>
        {m.html && <span className="carte-texte">{texteBrut(m.html)}</span>}
        {m.etiquettes.length > 0 && (
          <span className="carte-etiquettes">
            {m.etiquettes.map((e) => <span key={e} className="etiquette">{e}</span>)}
          </span>
        )}
      </button>
    </li>
  )
}

export default function Meditations({ sourate }: { sourate: number }) {
  const liste = useLiveQuery(
    () => db.meditations.where('sourate').equals(sourate).reverse().sortBy('cree'),
    [sourate],
  )
  const [ouverte, setOuverte] = useState<number | null>(null)

  const nouvelle = async () => {
    const maintenant = new Date().toISOString()
    setOuverte(await db.meditations.add({ sourate, titre: '', html: '', etiquettes: [], cree: maintenant, modifie: maintenant }))
  }

  return (
    <section aria-labelledby="titre-meditations" className="meditations">
      <div className="section-titre">
        <h2 id="titre-meditations">Méditations</h2>
        {liste && liste.length > 0 && <span className="badge">{liste.length}</span>}
      </div>
      <button className="bouton-ajout" onClick={nouvelle}>+ Nouvelle méditation</button>
      <ul className="liste-meditations">
        {liste?.map((m) => (
          <CarteMeditation key={m.id} m={m} entete={m.verset ? `Verset ${m.verset}` : 'Toute la sourate'} onOuvrir={() => setOuverte(m.id)} />
        ))}
      </ul>
      {ouverte !== null && <MeditationEditeur id={ouverte} onFermer={() => setOuverte(null)} />}
    </section>
  )
}
