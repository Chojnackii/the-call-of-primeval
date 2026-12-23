import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/spectral/500.css'
import '@fontsource/spectral/700.css'
import './styles.css'
import './install'
import App from './App.jsx'
import CrashGuard from './CrashGuard.jsx'

createRoot(document.getElementById('root')).render(<CrashGuard><App /></CrashGuard>)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

// Samonaprawa: jeśli arkusz stylów nie zadziałał (strona bez wyglądu), wyczyść zapisane pliki aplikacji
// i przeładuj raz. Zapisane karty offline (obrazy i dane) zostają nietknięte.
window.addEventListener('load', () => {
  setTimeout(async () => {
    if (getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)') return
    try {
      if (sessionStorage.getItem('primeval-heal')) return
      sessionStorage.setItem('primeval-heal', '1')
      const regs = (await navigator.serviceWorker?.getRegistrations()) || []
      await Promise.all(regs.map(r => r.unregister()))
      for (const k of await caches.keys()) if (k.startsWith('primeval-shell-')) await caches.delete(k)
    } catch { /* ignoruj */ }
    location.reload()
  }, 1500)
})
