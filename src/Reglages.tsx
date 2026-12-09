import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, type Tache } from './db.ts'
import { derniereSauvegarde, exporter, importer, lire } from './sauvegarde.ts'

export default function Reglages({ onFermer }: { onFermer: () => void }) {
  const taches = useLiveQuery(() => db.modeleTaches.orderBy('ordre').toArray())
  const [aSupprimer, setASupprimer] = useState<number | null>(null)
  const [nouvelle, setNouvelle] = useState<number | null>(null)
  const [aImporter, setAImporter] = useState<ReturnType<typeof lire> | null>(null)
  const [message, setMessage] = useState('')
  const [derniere, setDerniere] = useState(derniereSauvegarde)

  const echanger = (a: Tache, b: Tache) =>
    db.transaction('rw', db.modeleTaches, async () => {
      await db.modeleTaches.update(a.id, { ordre: b.ordre })
      await db.modeleTaches.update(b.id, { ordre: a.ordre })
    })
  const ajouter = async () => {
    const ordre = (taches?.at(-1)?.ordre ?? -1) + 1
    setNouvelle(await db.modeleTaches.add({ libelle: 'Nouvelle tâche', ordre } as Tache))
  }
  // Supprime la tâche et ses cases cochées dans toutes les sourates.
  const supprimer = (id: number) =>
    db.transaction('rw', db.modeleTaches, db.coches, async () => {
      await db.modeleTaches.delete(id)
      await db.coches.filter((c) => c.tache === id).delete()
    }).then(() => setASupprimer(null))

  return (
    <main className="page page-reglages">
      <button className="lien" onClick={onFermer}>‹ Sommaire</button>
      <header className="sommaire-entete">
        <h1>Réglages</h1>
        <div className="separateur" aria-hidden="true"><span /><i /><span /></div>
      </header>

      <section aria-labelledby="titre-modele">
        <h2 id="titre-modele" className="section-titre-seul">Liste de tâches</h2>
        <p className="aide">Cette liste est la même pour toutes les sourates.</p>
        <ol className="modele">
          {taches?.map((t, i) => (
            <li key={t.id}>
              <label className="visuellement-cache" htmlFor={`tache-${t.id}`}>Tâche {i + 1}</label>
              <input
                id={`tache-${t.id}`}
                defaultValue={t.libelle}
                autoFocus={t.id === nouvelle}
                onFocus={(e) => t.id === nouvelle && e.target.select()}
                onChange={(e) => db.modeleTaches.update(t.id, { libelle: e.target.value })}
              />
              {aSupprimer === t.id ? (
                <div className="confirmation" role="alert">
                  <span>Supprimer cette tâche ? Ses cases cochées disparaîtront dans toutes les sourates.</span>
                  <button className="bouton-danger" onClick={() => supprimer(t.id)}>Supprimer</button>
                  <button className="bouton-simple" onClick={() => setASupprimer(null)}>Annuler</button>
                </div>
              ) : (
                <div className="actions">
                  <button className="bouton-simple" disabled={i === 0} onClick={() => echanger(t, taches[i - 1])} aria-label={`Monter « ${t.libelle} »`}>↑</button>
                  <button className="bouton-simple" disabled={i === taches.length - 1} onClick={() => echanger(t, taches[i + 1])} aria-label={`Descendre « ${t.libelle} »`}>↓</button>
                  <button className="bouton-simple" onClick={() => setASupprimer(t.id)} aria-label={`Supprimer « ${t.libelle} »`}>Supprimer</button>
                </div>
              )}
            </li>
          ))}
        </ol>
        <button className="bouton-contour" onClick={ajouter}>Ajouter une tâche</button>
      </section>

      <section aria-labelledby="titre-sauvegarde" className="sauvegarde">
        <h2 id="titre-sauvegarde" className="section-titre-seul">Sauvegarde</h2>
        <p className="aide">
          Ton carnet est enregistré uniquement sur cet appareil. Exporte-le régulièrement et garde le fichier
          (par exemple dans Fichiers ou iCloud Drive).
          {' '}{derniere ? `Dernière sauvegarde : ${new Date(derniere).toLocaleDateString('fr-FR')}.` : 'Aucune sauvegarde pour le moment.'}
        </p>
        <button className="bouton-contour" onClick={() => exporter().then(() => { setDerniere(derniereSauvegarde()); setMessage('Sauvegarde téléchargée.') })}>
          Exporter
        </button>
        <label className="bouton-contour bouton-fichier">
          Importer
          <input
            type="file"
            accept=".json,application/json"
            className="visuellement-cache"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try { setAImporter(lire(await f.text())); setMessage('') } catch (err) { setMessage((err as Error).message) }
            }}
          />
        </label>
        {aImporter && (
          <div className="confirmation" role="alert">
            <span>
              Remplacer tout le carnet actuel par la sauvegarde du {new Date(aImporter.date).toLocaleDateString('fr-FR')} ?
              Ce qui n'est pas dans ce fichier sera perdu.
            </span>
            <button className="bouton-danger" onClick={() => importer(aImporter).then(() => { setAImporter(null); setMessage('Carnet restauré.') }, () => setMessage("L'import a échoué, rien n'a été modifié."))}>Remplacer</button>
            <button className="bouton-simple" onClick={() => setAImporter(null)}>Annuler</button>
          </div>
        )}
        {message && <p className="aide" role="status">{message}</p>}
      </section>
    </main>
  )
}
