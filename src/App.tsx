import { useEffect, useState } from 'react'
import Couverture from './Couverture.tsx'
import Sommaire from './Sommaire.tsx'
import PageSourate from './PageSourate.tsx'
import Reglages from './Reglages.tsx'
import PageMeditations from './PageMeditations.tsx'

// 'couverture', 'sommaire', 'reglages', 'meditations', ou le numéro de la sourate ouverte.
type Vue = 'couverture' | 'sommaire' | 'reglages' | 'meditations' | number

export default function App() {
  const [vue, setVue] = useState<Vue>('couverture')
  useEffect(() => { window.scrollTo(0, 0) }, [vue])
  if (vue === 'couverture') return <Couverture onOuvrir={() => setVue('sommaire')} />
  if (vue === 'sommaire') return <Sommaire onChoisir={setVue} onFermer={() => setVue('couverture')} onReglages={() => setVue('reglages')} onMeditations={() => setVue('meditations')} />
  if (vue === 'meditations') return <PageMeditations onSommaire={() => setVue('sommaire')} onSourate={setVue} />
  if (vue === 'reglages') return <Reglages onFermer={() => setVue('sommaire')} />
  return <PageSourate n={vue} onAller={setVue} onSommaire={() => setVue('sommaire')} />
}
