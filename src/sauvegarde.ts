import { db, reunir, type AncienneMeditation, type AncienneNote, type Coche, type Note, type RefTafsir, type Tache, type Verset } from './db.ts'
import { SOURATES } from './sourates.ts'

// Version 4 : tous les écrits sont dans mesNotes. Avant, ils étaient dans notes (V1), meditations (V2) et journal (V3).
// Un ancien fichier se lit avec les listes manquantes vides, puis ses écrits sont réunis comme dans le carnet.
type Commun = { app: 'carnet-quran'; date: string; modeleTaches: Tache[]; coches: Coche[]; versets: Verset[]; refsTafsir: RefTafsir[] }
type Fichier = Commun & { version: 4; mesNotes: Note[] }
type Ancien = Commun & { version: 3; notes: AncienneNote[]; meditations: AncienneMeditation[]; journal: Note[] }
const CLE = 'derniereSauvegarde'

export const derniereSauvegarde = () => localStorage.getItem(CLE)
export const sauvegardeAncienne = (jours = 30) => {
  const d = derniereSauvegarde()
  return !d || Date.now() - Date.parse(d) > jours * 864e5
}

export async function exporter() {
  const date = new Date().toISOString()
  const contenu: Fichier = {
    app: 'carnet-quran', version: 4, date,
    modeleTaches: await db.modeleTaches.toArray(),
    coches: await db.coches.toArray(),
    versets: await db.versets.toArray(),
    refsTafsir: await db.refsTafsir.toArray(),
    mesNotes: await db.mesNotes.toArray(),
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
const dateOk = (t: unknown) => texte(t) && !Number.isNaN(Date.parse(t as string))
const notesOk = (l: Note[]) => Array.isArray(l) && l.every((n) => Number.isInteger(n.id) && /^\d{4}-\d{2}-\d{2}$/.test(n.date) &&
  (n.sourate === undefined ? n.verset === undefined : sourateOk(n.sourate) && (n.verset === undefined || versetOk(n.sourate, n.verset))) &&
  texte(n.titre) && texte(n.html) && Array.isArray(n.etiquettes) && n.etiquettes.every(texte) && texte(n.cree) && texte(n.modifie))

// Le fichier vient de l'extérieur : on vérifie tout avant d'effacer quoi que ce soit.
export function lire(contenu: string): Fichier {
  let d: Fichier | Ancien
  try { d = JSON.parse(contenu) } catch { throw new Error("Ce fichier n'est pas une sauvegarde du carnet.") }
  if (d?.app === 'carnet-quran' && [1, 2].includes(d.version)) d = Object.assign({ versets: [], meditations: [], refsTafsir: [], journal: [] }, d as Ancien, { version: 3 as const })
  const ok =
    d?.app === 'carnet-quran' && texte(d.date) &&
    Array.isArray(d.modeleTaches) && d.modeleTaches.every((t) => Number.isInteger(t.id) && texte(t.libelle) && typeof t.ordre === 'number') &&
    Array.isArray(d.coches) && d.coches.every((c) => sourateOk(c.sourate) && Number.isInteger(c.tache) && texte(c.date)) &&
    Array.isArray(d.versets) && d.versets.every((v) => sourateOk(v.sourate) && versetOk(v.sourate, v.verset) &&
      typeof v.memorise === 'boolean' && typeof v.tafsirLu === 'boolean' && texte(v.note)) &&
    Array.isArray(d.refsTafsir) && d.refsTafsir.every((r) => sourateOk(r.sourate) && texte(r.texte)) &&
    (d.version === 4 ? notesOk(d.mesNotes) : d.version === 3 && notesOk(d.journal) &&
      Array.isArray(d.notes) && d.notes.every((n) => sourateOk(n.sourate) && texte(n.html) && dateOk(n.modifie)) &&
      Array.isArray(d.meditations) && d.meditations.every((m) => Number.isInteger(m.id) && sourateOk(m.sourate) &&
        (m.verset === undefined || versetOk(m.sourate, m.verset)) && texte(m.titre) && texte(m.html) &&
        Array.isArray(m.etiquettes) && m.etiquettes.every(texte) && dateOk(m.cree) && texte(m.modifie)))
  if (!ok) throw new Error("Ce fichier n'est pas une sauvegarde valide du carnet.")
  if (d.version === 4) return d
  const { notes, meditations, journal, ...commun } = d
  return { ...commun, version: 4, mesNotes: reunir(notes, meditations, journal) }
}

const tables = () => [db.modeleTaches, db.coches, db.versets, db.refsTafsir, db.mesNotes] as const

export const importer = (d: Fichier) =>
  db.transaction('rw', tables(), async () => {
    await Promise.all(tables().map((t) => t.clear()))
    await db.modeleTaches.bulkAdd(d.modeleTaches)
    await db.coches.bulkAdd(d.coches)
    await db.versets.bulkAdd(d.versets)
    await db.refsTafsir.bulkAdd(d.refsTafsir)
    await db.mesNotes.bulkAdd(d.mesNotes)
  })
