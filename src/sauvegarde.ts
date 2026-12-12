import { db, type Coche, type EntreeJournal, type Meditation, type Note, type RefTafsir, type Tache, type Verset } from './db.ts'
import { SOURATES } from './sourates.ts'

// Version 3 (V3) : ajoute le journal. V2 a ajouté versets, méditations et références du tafsir.
// Un fichier plus ancien se lit avec les listes manquantes vides.
type Fichier = {
  app: 'carnet-quran'; version: 3; date: string; modeleTaches: Tache[]; coches: Coche[]; notes: Note[]
  versets: Verset[]; meditations: Meditation[]; refsTafsir: RefTafsir[]; journal: EntreeJournal[]
}
const CLE = 'derniereSauvegarde'

export const derniereSauvegarde = () => localStorage.getItem(CLE)
export const sauvegardeAncienne = (jours = 30) => {
  const d = derniereSauvegarde()
  return !d || Date.now() - Date.parse(d) > jours * 864e5
}

export async function exporter() {
  const date = new Date().toISOString()
  const contenu: Fichier = {
    app: 'carnet-quran', version: 3, date,
    modeleTaches: await db.modeleTaches.toArray(),
    coches: await db.coches.toArray(),
    notes: await db.notes.toArray(),
    versets: await db.versets.toArray(),
    meditations: await db.meditations.toArray(),
    refsTafsir: await db.refsTafsir.toArray(),
    journal: await db.journal.toArray(),
  }
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(new Blob([JSON.stringify(contenu, null, 1)], { type: 'application/json' }))
  lien.download = `carnet-quran-${date.slice(0, 10)}.json`
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 10_000)
  localStorage.setItem(CLE, date)
}

const sourateOk = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 114
const versetOk = (s: number, v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= SOURATES[s - 1].versets
const texte = (t: unknown) => typeof t === 'string'

// Le fichier vient de l'extérieur : on vérifie tout avant d'effacer quoi que ce soit.
export function lire(contenu: string): Fichier {
  let d: Fichier
  try { d = JSON.parse(contenu) } catch { throw new Error("Ce fichier n'est pas une sauvegarde du carnet.") }
  if (d?.app === 'carnet-quran' && [1, 2].includes(d.version)) d = Object.assign({ versets: [], meditations: [], refsTafsir: [], journal: [] }, d, { version: 3 as const })
  const ok =
    d?.app === 'carnet-quran' && d.version === 3 && texte(d.date) &&
    Array.isArray(d.modeleTaches) && d.modeleTaches.every((t) => Number.isInteger(t.id) && texte(t.libelle) && typeof t.ordre === 'number') &&
    Array.isArray(d.coches) && d.coches.every((c) => sourateOk(c.sourate) && Number.isInteger(c.tache) && texte(c.date)) &&
    Array.isArray(d.notes) && d.notes.every((n) => sourateOk(n.sourate) && texte(n.html) && texte(n.modifie)) &&
    Array.isArray(d.versets) && d.versets.every((v) => sourateOk(v.sourate) && versetOk(v.sourate, v.verset) &&
      typeof v.memorise === 'boolean' && typeof v.tafsirLu === 'boolean' && texte(v.note)) &&
    Array.isArray(d.meditations) && d.meditations.every((m) => Number.isInteger(m.id) && sourateOk(m.sourate) &&
      (m.verset === undefined || versetOk(m.sourate, m.verset)) && texte(m.titre) && texte(m.html) &&
      Array.isArray(m.etiquettes) && m.etiquettes.every(texte) && texte(m.cree) && texte(m.modifie)) &&
    Array.isArray(d.refsTafsir) && d.refsTafsir.every((r) => sourateOk(r.sourate) && texte(r.texte)) &&
    Array.isArray(d.journal) && d.journal.every((j) => Number.isInteger(j.id) && /^\d{4}-\d{2}-\d{2}$/.test(j.date) &&
      (j.sourate === undefined ? j.verset === undefined : sourateOk(j.sourate) && (j.verset === undefined || versetOk(j.sourate, j.verset))) &&
      texte(j.titre) && texte(j.html) && Array.isArray(j.etiquettes) && j.etiquettes.every(texte) && texte(j.cree) && texte(j.modifie))
  if (!ok) throw new Error("Ce fichier n'est pas une sauvegarde valide du carnet.")
  return d
}

const tables = () => [db.modeleTaches, db.coches, db.notes, db.versets, db.meditations, db.refsTafsir, db.journal] as const

export const importer = (d: Fichier) =>
  db.transaction('rw', tables(), async () => {
    await Promise.all(tables().map((t) => t.clear()))
    await db.modeleTaches.bulkAdd(d.modeleTaches)
    await db.coches.bulkAdd(d.coches)
    await db.notes.bulkAdd(d.notes)
    await db.versets.bulkAdd(d.versets)
    await db.meditations.bulkAdd(d.meditations)
    await db.refsTafsir.bulkAdd(d.refsTafsir)
    await db.journal.bulkAdd(d.journal)
  })
