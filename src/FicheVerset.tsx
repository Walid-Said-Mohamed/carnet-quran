import { useEffect, useRef, useState } from 'react'
import { majVerset, type Verset } from './db.ts'
import Losange from './Losange.tsx'
import { SOURATES } from './sourates.ts'

type Props = {
  sourate: number; verset: number; total: number; ligne?: Verset
  onAller: (n: number) => void; onFermer: () => void
}

// Fenêtre du bas : <dialog> natif pour le focus, la touche Échap et le fond assombri.
export default function FicheVerset({ sourate, verset, total, ligne, onAller, onFermer }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const etats = [
    { nom: 'Mémorisé', cle: 'memorise', coche: !!ligne?.memorise },
    { nom: 'Tafsir lu', cle: 'tafsirLu', coche: !!ligne?.tafsirLu },
  ] as const

  return (
    <dialog
      ref={ref}
      className="fiche"
      aria-labelledby="titre-fiche"
      onClose={onFermer}
      onClick={(e) => { if (e.target === ref.current) ref.current.close() }}
    >
      <div className="fiche-entete">
        <button className="fiche-fleche" aria-label="Verset précédent" disabled={verset <= 1} onClick={() => onAller(verset - 1)}>‹</button>
        <div>
          <h3 id="titre-fiche">Verset {verset}</h3>
          <span>{SOURATES[sourate - 1].translit} · {sourate}:{verset}</span>
        </div>
        <button className="fiche-fleche" aria-label="Verset suivant" disabled={verset >= total} onClick={() => onAller(verset + 1)}>›</button>
      </div>
      <ul className="taches">
        {etats.map((e) => (
          <li key={e.cle}>
            <button aria-pressed={e.coche} onClick={() => majVerset(sourate, verset, { [e.cle]: !e.coche })}>
              <Losange coche={e.coche} />
              <span>{e.nom}</span>
            </button>
          </li>
        ))}
      </ul>
      <NoteVerset key={verset} sourate={sourate} verset={verset} initiale={ligne?.note ?? ''} />
      <button className="bouton-contour fiche-fermer" onClick={() => ref.current?.close()}>Fermer</button>
    </dialog>
  )
}

// La note est gardée ici pendant la saisie (pas de saut du curseur) et enregistrée à chaque frappe.
function NoteVerset({ sourate, verset, initiale }: { sourate: number; verset: number; initiale: string }) {
  const [note, setNote] = useState(initiale)
  return (
    <label className="fiche-note">
      <span>Note sur ce verset</span>
      <textarea
        rows={4}
        dir="auto"
        placeholder="Écris une note sur ce verset…"
        value={note}
        onChange={(e) => { setNote(e.target.value); majVerset(sourate, verset, { note: e.target.value }) }}
      />
    </label>
  )
}
