import { db, type Coche, type Note, type Tache } from './db.ts'

type Fichier = { app: 'carnet-quran'; version: 1; date: string; modeleTaches: Tache[]; coches: Coche[]; notes: Note[] }
const CLE = 'derniereSauvegarde'

export const derniereSauvegarde = () => localStorage.getItem(CLE)
export const sauvegardeAncienne = (jours = 30) => {
  const d = derniereSauvegarde()
  return !d || Date.now() - Date.parse(d) > jours * 864e5
}

export async function exporter() {
  const date = new Date().toISOString()
  const contenu: Fichier = {
    app: 'carnet-quran', version: 1, date,
    modeleTaches: await db.modeleTaches.toArray(),
    coches: await db.coches.toArray(),
    notes: await db.notes.toArray(),
  }
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(new Blob([JSON.stringify(contenu, null, 1)], { type: 'application/json' }))
  lien.download = `carnet-quran-${date.slice(0, 10)}.json`
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 10_000)
  localStorage.setItem(CLE, date)
}

// Le fichier vient de l'extérieur : on vérifie tout avant d'effacer quoi que ce soit.
export function lire(texte: string): Fichier {
  let d: Fichier
  try { d = JSON.parse(texte) } catch { throw new Error("Ce fichier n'est pas une sauvegarde du carnet.") }
  const ok =
    d?.app === 'carnet-quran' && d.version === 1 &&
    Array.isArray(d.modeleTaches) && d.modeleTaches.every((t) => Number.isInteger(t.id) && typeof t.libelle === 'string' && typeof t.ordre === 'number') &&
    Array.isArray(d.coches) && d.coches.every((c) => Number.isInteger(c.sourate) && c.sourate >= 1 && c.sourate <= 114 && Number.isInteger(c.tache) && typeof c.date === 'string') &&
    Array.isArray(d.notes) && d.notes.every((n) => Number.isInteger(n.sourate) && n.sourate >= 1 && n.sourate <= 114 && typeof n.html === 'string' && typeof n.modifie === 'string')
  if (!ok) throw new Error("Ce fichier n'est pas une sauvegarde valide du carnet.")
  return d
}

export const importer = (d: Fichier) =>
  db.transaction('rw', db.modeleTaches, db.coches, db.notes, async () => {
    await Promise.all([db.modeleTaches.clear(), db.coches.clear(), db.notes.clear()])
    await db.modeleTaches.bulkAdd(d.modeleTaches)
    await db.coches.bulkAdd(d.coches)
    await db.notes.bulkAdd(d.notes)
  })
