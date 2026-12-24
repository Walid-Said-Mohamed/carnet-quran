// Une ancienne sauvegarde doit se relire sans perdre un seul écrit : npm test
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lire } from '../src/sauvegarde.ts'

const iso = '2026-12-12T10:00:00.000Z'
const commun = {
  app: 'carnet-quran', date: iso, modeleTaches: [{ id: 1, libelle: 'Lire', ordre: 0 }], coches: [{ sourate: 1, tache: 1, date: iso }],
  versets: [{ sourate: 2, verset: 5, memorise: true, tafsirLu: false, note: 'note du verset' }], refsTafsir: [{ sourate: 1, texte: 'Tome 1' }],
}
const notes = [{ sourate: 1, html: '<p>appris</p>', modifie: iso }, { sourate: 2, html: '', modifie: iso }]
const meditations = [
  { id: 1, sourate: 2, verset: 5, titre: 'A', html: '<p>a</p>', etiquettes: ['Patience'], cree: iso, modifie: iso },
  { id: 2, sourate: 3, titre: 'B', html: '', etiquettes: ['méditation'], cree: iso, modifie: iso },
]
const journal = [{ id: 1, date: '2026-12-01', titre: 'J', html: '<p>j</p>', etiquettes: [], cree: iso, modifie: iso }]
const relire = (d: object) => lire(JSON.stringify(d))

test('une sauvegarde V3 réunit le journal, les méditations et « Ce que j\'ai appris »', () => {
  const d = relire({ ...commun, version: 3, notes, meditations, journal })
  assert.deepEqual(d, { ...commun, version: 4, mesNotes: [
    journal[0],
    { id: 2, date: '2026-12-12', sourate: 2, verset: 5, titre: 'A', html: '<p>a</p>', etiquettes: ['Méditation', 'Patience'], cree: iso, modifie: iso },
    { id: 3, date: '2026-12-12', sourate: 3, titre: 'B', html: '', etiquettes: ['méditation'], cree: iso, modifie: iso },
    { id: 4, date: '2026-12-12', sourate: 1, titre: "Ce que j'ai appris", html: '<p>appris</p>', etiquettes: ['Appris'], cree: iso, modifie: iso },
  ] })
  assert.deepEqual(relire(d), d) // la nouvelle sauvegarde se relit à l'identique
})

test('les sauvegardes V1 et V2 se lisent encore', () => {
  const { versets: _, refsTafsir: __, ...v1 } = commun
  assert.deepEqual(relire({ ...v1, version: 1, notes }).mesNotes.map((n) => n.html), ['<p>appris</p>'])
  assert.deepEqual(relire({ ...commun, version: 2, notes, meditations }).mesNotes.map((n) => n.titre), ['A', 'B', "Ce que j'ai appris"])
})

test('un fichier abîmé est refusé', () => {
  const v3 = { ...commun, version: 3, notes, meditations, journal }
  const v4 = { ...commun, version: 4, mesNotes: journal }
  for (const mauvais of [
    { ...v3, version: 5 }, { ...v3, journal: undefined }, { ...v3, notes: undefined }, { ...v3, meditations: undefined },
    { ...v3, notes: [{ ...notes[0], modifie: 'hier' }] }, { ...v3, meditations: [{ ...meditations[0], verset: 999 }] },
    { ...v4, mesNotes: undefined }, { ...v4, versets: undefined }, { ...v4, mesNotes: [{ ...journal[0], date: '12/12/2026' }] },
    { ...v4, mesNotes: [{ ...journal[0], verset: 3 }] }, {}, null,
  ]) assert.throws(() => lire(JSON.stringify(mauvais)), /sauvegarde/, JSON.stringify(mauvais))
  assert.throws(() => lire('bonjour'), /sauvegarde/)
})
