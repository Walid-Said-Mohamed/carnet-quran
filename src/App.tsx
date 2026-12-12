import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import Couverture from './Couverture.tsx'
import Sommaire from './Sommaire.tsx'
import PageSourate from './PageSourate.tsx'
import Reglages from './Reglages.tsx'
import PageMeditations from './PageMeditations.tsx'
import PageJournal from './PageJournal.tsx'

// 'couverture', 'sommaire', 'reglages', 'meditations', 'journal', ou le numéro de la sourate ouverte.
type Vue = 'couverture' | 'sommaire' | 'reglages' | 'meditations' | 'journal' | number

export default function App() {
  const [vue, setVue] = useState<Vue>('couverture')
  useEffect(() => { window.scrollTo(0, 0) }, [vue])

  // Sourate précédente ou suivante avec un effet de page tournée (index.css, « V3 · Page tournée »).
  // Sans View Transitions (iOS < 18) ou avec « Réduire les animations », la page change simplement.
  const tourner = (n: number) => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return setVue(n)
    const racine = document.documentElement
    racine.dataset.tourne = typeof vue === 'number' && n < vue ? 'precedente' : 'suivante'
    const t = document.startViewTransition(() => {
      flushSync(() => setVue(n))
      window.scrollTo(0, 0)
    })
    t.finished.finally(() => delete racine.dataset.tourne)
  }
  if (vue === 'couverture') return <Couverture onOuvrir={() => setVue('sommaire')} />
  if (vue === 'sommaire') return <Sommaire onChoisir={setVue} onFermer={() => setVue('couverture')} onReglages={() => setVue('reglages')} onMeditations={() => setVue('meditations')} onJournal={() => setVue('journal')} />
  if (vue === 'meditations') return <PageMeditations onSommaire={() => setVue('sommaire')} onSourate={setVue} />
  if (vue === 'journal') return <PageJournal onSommaire={() => setVue('sommaire')} />
  if (vue === 'reglages') return <Reglages onFermer={() => setVue('sommaire')} />
  return <PageSourate n={vue} onAller={tourner} onSommaire={() => setVue('sommaire')} />
}
