import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import legacy from '@vitejs/plugin-legacy'

// Starsze przeglądarki telefonów (np. Mi Browser, Samsung Internet) mają silnik starszy niż aktualny Chrome.
// legacy: tłumaczy składnię i dokłada brakujące funkcje, a dla najstarszych tworzy osobną wersję plików.
export default defineConfig({
  plugins: [react(), legacy({
    targets: ['chrome >= 61', 'safari >= 12', 'ios >= 12', 'firefox >= 68', 'edge >= 79', 'samsung >= 10'],
    modernPolyfills: true,
  })],
  build: { cssTarget: ['chrome61', 'safari12'] },
  worker: { format: 'iife' },
})
