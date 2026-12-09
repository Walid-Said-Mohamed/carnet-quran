import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Polices intégrées à l'appli pour qu'elle fonctionne hors ligne.
import '@fontsource/cinzel/latin-500.css'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/lora/latin-400.css'
import '@fontsource/lora/latin-400-italic.css'
import '@fontsource/lora/latin-700.css'
import '@fontsource/amiri/arabic-400.css'
import '@fontsource/amiri/latin-400.css'
import '@fontsource/amiri/arabic-700.css'
import './index.css'

// Demande au navigateur de ne pas effacer le carnet quand l'appareil manque de place.
navigator.storage?.persist?.()
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
