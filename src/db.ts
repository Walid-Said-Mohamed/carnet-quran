import { Dexie, type EntityTable } from 'dexie'
import { SOURATES } from './sourates.ts'

export type Tache = { id: number; libelle: string; ordre: number }
// Une ligne par case cochée : on la supprime quand on décoche.
export type Coche = { sourate: number; tache: number; date: string }
// V2. Une ligne par verset touché (absente = rien de coché, pas de note).
export type Verset = { sourate: number; verset: number; memorise: boolean; tafsirLu: boolean; note: string }
// Référence libre dans le livre de tafsir, ex. « Tome 4 · page 112 ».
export type RefTafsir = { sourate: number; texte: string }
// « Mes notes » : date choisie (AAAA-MM-JJ), HTML produit par l'éditeur, lien facultatif vers une sourate ou un verset.
// Étiquettes : simples mots, la liste se déduit des notes.
export type Note = {
  id: number; date: string; titre: string; html: string; etiquettes: string[]
  sourate?: number; verset?: number; cree: string; modifie: string
}
// Avant « Mes notes », le journal (même forme que Note) était séparé de « Ce que j'ai appris » (une par sourate) et des méditations.
// Ces types ne servent plus qu'à reprendre un ancien carnet ou une ancienne sauvegarde.
export type AncienneNote = { sourate: number; html: string; modifie: string }
export type AncienneMeditation = Omit<Note, 'date' | 'sourate'> & { sourate: number }

export const db = new Dexie('carnet-quran') as Dexie & {
  modeleTaches: EntityTable<Tache, 'id'>
  coches: EntityTable<Coche, 'sourate'>
  versets: EntityTable<Verset, 'sourate'>
  refsTafsir: EntityTable<RefTafsir, 'sourate'>
  mesNotes: EntityTable<Note, 'id'>
}

db.version(1).stores({
  modeleTaches: '++id, ordre',
  coches: '[sourate+tache], sourate',
})
db.version(2).stores({ notes: 'sourate' })
db.version(3).stores({
  versets: '[sourate+verset], sourate',
  meditations: '++id, sourate, *etiquettes',
  refsTafsir: 'sourate',
})
db.version(4).stores({ journal: '++id, date, *etiquettes' })
// shortcut: les tables notes, meditations et journal restent en place comme filet de sécurité, les supprimer (null) à la prochaine version.
db.version(5).stores({ mesNotes: '++id, date, sourate, *etiquettes' }).upgrade(async (tx) => {
  const [notes, meditations, journal] = await Promise.all(['notes', 'meditations', 'journal'].map((t) => tx.table(t).toArray()))
  await tx.table('mesNotes').bulkAdd(reunir(notes, meditations, journal))
})

// Liste de tâches par défaut (contexte.md §3.2), créée à la première ouverture.
db.on('populate', (tx) => {
  tx.table('modeleTaches').bulkAdd(
    [
      'Lire la sourate en arabe',
      'Lire la traduction du sens',
      "Lire le tafsir d'Ibn Kathir",
      'Écrire mes notes',
      'Écrire mes méditations',
      'Mémoriser la sourate',
    ].map((libelle, ordre) => ({ libelle, ordre })),
  )
})

// « Mémoriser la sourate » : 6e tâche créée ci-dessus. Son id ne change pas si on la renomme ou la déplace.
const TACHE_MEMORISER = 6

// Cocher ou décocher « Mémoriser la sourate » fait de même pour tous ses versets (notes et tafsir lu gardés).
export const basculer = (sourate: number, tache: number, cochee: boolean) =>
  db.transaction('rw', db.coches, db.versets, async () => {
    if (cochee) await db.coches.delete([sourate, tache] as never)
    else await db.coches.put({ sourate, tache, date: new Date().toISOString() })
    if (tache !== TACHE_MEMORISER) return
    for (let verset = 1; verset <= SOURATES[sourate - 1].versets; verset++) await majVerset(sourate, verset, { memorise: !cochee })
  })

// Fusionne le changement ; une ligne sans rien de coché ni de note est supprimée.
export const majVerset = (sourate: number, verset: number, changement: Partial<Verset>) =>
  db.transaction('rw', db.versets, async () => {
    const v: Verset = { sourate, verset, memorise: false, tafsirLu: false, note: '', ...(await db.versets.get([sourate, verset] as never)), ...changement }
    if (v.memorise || v.tafsirLu || v.note) await db.versets.put(v)
    else await db.versets.delete([sourate, verset] as never)
  })

// Jour local d'une date ISO, au format AAAA-MM-JJ.
const jour = (iso: string) => new Date(iso).toLocaleDateString('sv-SE')

// Réunit les anciens écrits dans « Mes notes ». Une étiquette garde leur origine ; rien ne se réfère aux anciens id.
export const reunir = (notes: AncienneNote[], meditations: AncienneMeditation[], journal: Note[]): Note[] =>
  [
    ...journal,
    ...meditations.map((m) => ({
      ...m, date: jour(m.cree),
      etiquettes: m.etiquettes.some((e) => e.toLowerCase() === 'méditation') ? m.etiquettes : ['Méditation', ...m.etiquettes],
    })),
    ...notes.filter((n) => n.html).map((n) => ({ ...n, date: jour(n.modifie), titre: "Ce que j'ai appris", etiquettes: ['Appris'], cree: n.modifie })),
  ].map((n, i) => ({ ...n, id: i + 1 }))

// Note vide datée d'aujourd'hui ; renvoie son id pour l'ouvrir dans l'éditeur.
export const creerNote = (sourate?: number) => {
  const cree = new Date().toISOString()
  return db.mesNotes.add({ date: jour(cree), titre: '', html: '', etiquettes: [], sourate, cree, modifie: cree })
}

// Plus récente en haut ; à date égale, la dernière écrite d'abord.
export const parDate = (a: Note, b: Note) => b.date.localeCompare(a.date) || b.cree.localeCompare(a.cree)

export const etiquettesUtilisees = async () =>
  ((await db.mesNotes.orderBy('etiquettes').uniqueKeys()) as string[]).sort((a, b) => a.localeCompare(b, 'fr'))
