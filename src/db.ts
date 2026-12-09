import { Dexie, type EntityTable } from 'dexie'

export type Tache = { id: number; libelle: string; ordre: number }
// Une ligne par case cochée : on la supprime quand on décoche.
export type Coche = { sourate: number; tache: number; date: string }
// Notes « Ce que j'ai appris » : une par sourate, en HTML produit par l'éditeur.
export type Note = { sourate: number; html: string; modifie: string }

export const db = new Dexie('carnet-quran') as Dexie & {
  modeleTaches: EntityTable<Tache, 'id'>
  coches: EntityTable<Coche, 'sourate'>
  notes: EntityTable<Note, 'sourate'>
}

db.version(1).stores({
  modeleTaches: '++id, ordre',
  coches: '[sourate+tache], sourate',
})
db.version(2).stores({ notes: 'sourate' })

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

export const basculer = (sourate: number, tache: number, cochee: boolean) =>
  cochee
    ? db.coches.delete([sourate, tache] as never)
    : db.coches.put({ sourate, tache, date: new Date().toISOString() })
