import { useEffect, useState } from 'react'
import { db } from './db.ts'

// Où j'en suis dans le livre de tafsir, en texte libre. Vide = ligne supprimée.
export default function RefTafsir({ sourate }: { sourate: number }) {
  const [texte, setTexte] = useState<string | null>(null)
  useEffect(() => {
    db.refsTafsir.get(sourate).then((r) => setTexte(r?.texte ?? ''))
  }, [sourate])
  if (texte === null) return null
  return (
    <label className="ref-tafsir">
      <span>Référence du tafsir</span>
      <input
        type="text"
        placeholder="Ex. : Tome 4 · page 112"
        value={texte}
        onChange={(e) => {
          const t = e.target.value
          setTexte(t)
          if (t.trim()) db.refsTafsir.put({ sourate, texte: t })
          else db.refsTafsir.delete(sourate)
        }}
      />
    </label>
  )
}
