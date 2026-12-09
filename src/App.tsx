import { useEffect, useState } from 'react'
import Couverture from './Couverture.tsx'
import Sommaire from './Sommaire.tsx'
import PageSourate from './PageSourate.tsx'
import Reglages from './Reglages.tsx'

// 'couverture', 'sommaire', 'reglages', ou le numéro de la sourate ouverte.
type Vue = 'couverture' | 'sommaire' | 'reglages' | number

export default function App() {
  const [vue, setVue] = useState<Vue>('couverture')
  useEffect(() => { window.scrollTo(0, 0) }, [vue])
  if (vue === 'couverture') return <Couverture onOuvrir={() => setVue('sommaire')} />
  if (vue === 'sommaire') return <Sommaire onChoisir={setVue} onFermer={() => setVue('couverture')} onReglages={() => setVue('reglages')} />
  if (vue === 'reglages') return <Reglages onFermer={() => setVue('sommaire')} />
  return <PageSourate n={vue} onAller={setVue} onSommaire={() => setVue('sommaire')} />
}
