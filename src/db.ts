import { Dexie, type EntityTable } from 'dexie'
import { SOURATES } from './sourates.ts'

export type Tache = { id: number; libelle: string; ordre: number }
// Une ligne par case cochée : on la supprime quand on décoche.
export type Coche = { sourate: number; tache: number; date: string }
// Notes « Ce que j'ai appris » : une par sourate, en HTML produit par l'éditeur.
export type Note = { sourate: number; html: string; modifie: string }
// V2. Une ligne par verset touché (absente = rien de coché, pas de note).
export type Verset = { sourate: number; verset: number; memorise: boolean; tafsirLu: boolean; note: string }
// verset absent = méditation sur toute la sourate. Étiquettes : simples mots, la liste se déduit des méditations.
export type Meditation = {
  id: number; sourate: number; verset?: number; titre: string; html: string
  etiquettes: string[]; cree: string; modifie: string
}
// Référence libre dans le livre de tafsir, ex. « Tome 4 · page 112 ».
export type RefTafsir = { sourate: number; texte: string }
// V3. Entrée du journal : date du jour choisie (AAAA-MM-JJ), lien facultatif vers une sourate ou un verset.
export type EntreeJournal = {
  id: number; date: string; titre: string; html: string; etiquettes: string[]
  sourate?: number; verset?: number; cree: string; modifie: string
}

export const db = new Dexie('carnet-quran') as Dexie & {
  modeleTaches: EntityTable<Tache, 'id'>
  coches: EntityTable<Coche, 'sourate'>
  notes: EntityTable<Note, 'sourate'>
  versets: EntityTable<Verset, 'sourate'>
  meditations: EntityTable<Meditation, 'id'>
  refsTafsir: EntityTable<RefTafsir, 'sourate'>
  journal: EntityTable<EntreeJournal, 'id'>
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
