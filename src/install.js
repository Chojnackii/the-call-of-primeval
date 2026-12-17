import { useEffect, useState } from 'react'

// Zdarzenie przychodzi wcześnie, więc łapiemy je od razu po starcie aplikacji
let deferred = null
const listeners = new Set()
const notify = () => listeners.forEach(f => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; notify() })
  window.addEventListener('appinstalled', () => { deferred = null; notify() })
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

// 'installed' | 'prompt' (przycisk zadziała) | 'manual' (trzeba przez menu przeglądarki)
export function useInstall() {
  const [, tick] = useState(0)
  useEffect(() => {
    const f = () => tick(n => n + 1)
    listeners.add(f)
    return () => listeners.delete(f)
  }, [])
  const state = isStandalone() ? 'installed' : deferred ? 'prompt' : 'manual'
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  async function install() {
    if (!deferred) return 'unavailable'
    deferred.prompt()
    const { outcome } = await deferred.userChoice
    deferred = null
    notify()
    return outcome
  }
  return { state, ios, install }
}
