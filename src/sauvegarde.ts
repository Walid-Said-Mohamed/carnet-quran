import { db, type Coche, type Meditation, type Note, type RefTafsir, type Tache, type Verset } from './db.ts'
import { SOURATES } from './sourates.ts'

// Version 2 (V2) : ajoute versets, méditations et références du tafsir. Un fichier V1 se lit avec ces listes vides.
type Fichier = {
  app: 'carnet-quran'; version: 2; date: string; modeleTaches: Tache[]; coches: Coche[]; notes: Note[]
  versets: Verset[]; meditations: Meditation[]; refsTafsir: RefTafsir[]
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
    app: 'carnet-quran', version: 2, date,
    modeleTaches: await db.modeleTaches.toArray(),
    coches: await db.coches.toArray(),
    notes: await db.notes.toArray(),
    versets: await db.versets.toArray(),
    meditations: await db.meditations.toArray(),
    refsTafsir: await db.refsTafsir.toArray(),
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
  if (d?.app === 'carnet-quran' && (d.version as number) === 1) d = { ...d, version: 2, versets: [], meditations: [], refsTafsir: [] }
  const ok =
    d?.app === 'carnet-quran' && d.version === 2 && texte(d.date) &&
    Array.isArray(d.modeleTaches) && d.modeleTaches.every((t) => Number.isInteger(t.id) && texte(t.libelle) && typeof t.ordre === 'number') &&
    Array.isArray(d.coches) && d.coches.every((c) => sourateOk(c.sourate) && Number.isInteger(c.tache) && texte(c.date)) &&
    Array.isArray(d.notes) && d.notes.every((n) => sourateOk(n.sourate) && texte(n.html) && texte(n.modifie)) &&
    Array.isArray(d.versets) && d.versets.every((v) => sourateOk(v.sourate) && versetOk(v.sourate, v.verset) &&
      typeof v.memorise === 'boolean' && typeof v.tafsirLu === 'boolean' && texte(v.note)) &&
    Array.isArray(d.meditations) && d.meditations.every((m) => Number.isInteger(m.id) && sourateOk(m.sourate) &&
      (m.verset === undefined || versetOk(m.sourate, m.verset)) && texte(m.titre) && texte(m.html) &&
      Array.isArray(m.etiquettes) && m.etiquettes.every(texte) && texte(m.cree) && texte(m.modifie)) &&
    Array.isArray(d.refsTafsir) && d.refsTafsir.every((r) => sourateOk(r.sourate) && texte(r.texte))
  if (!ok) throw new Error("Ce fichier n'est pas une sauvegarde valide du carnet.")
  return d
}

const tables = () => [db.modeleTaches, db.coches, db.notes, db.versets, db.meditations, db.refsTafsir] as const

export const importer = (d: Fichier) =>
  db.transaction('rw', tables(), async () => {
    await Promise.all(tables().map((t) => t.clear()))
    await db.modeleTaches.bulkAdd(d.modeleTaches)
    await db.coches.bulkAdd(d.coches)
    await db.notes.bulkAdd(d.notes)
    await db.versets.bulkAdd(d.versets)
    await db.meditations.bulkAdd(d.meditations)
    await db.refsTafsir.bulkAdd(d.refsTafsir)
  })
