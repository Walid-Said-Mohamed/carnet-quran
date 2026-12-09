import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

const pwa = VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
  manifest: {
    name: "Suivi de mon apprentissage du Qur'an",
    short_name: "Carnet Qur'an",
    lang: 'fr',
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0B2A1F',
    theme_color: '#0B2A1F',
    icons: [
      { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
  },
  // Tout est mis en cache, polices comprises : l'appli s'ouvre sans réseau.
  workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'] },
})

// Mode « apercu » : tout dans un seul fichier HTML, ouvrable d'un double-clic sans serveur.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'apercu' ? [react(), viteSingleFile()] : [react(), pwa],
  build: mode === 'apercu' ? { outDir: 'dist-apercu' } : {},
}))
