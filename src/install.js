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
  const ua = navigator.userAgent
  const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)   // iPad podaje się za Maca
  // Mi Browser, Opera, przeglądarki wbudowane w Messengera itp. nie instalują aplikacji: prowadzimy do Chrome
  const foreign = /android/i.test(ua) && (/MiuiBrowser|XiaoMi|OPR\/|UCBrowser|HuaweiBrowser|VivoBrowser|HeyTapBrowser|DuckDuckGo|Firefox|FBAN|FBAV|FB_IAB|Instagram|Messenger|; wv\)/i.test(ua) || !/Chrome\//.test(ua))
  const chromeLink = foreign
    ? `intent://${location.host}/pobierz#Intent;scheme=${location.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome')};end`
    : null
  async function install() {
    if (!deferred) return 'unavailable'
    deferred.prompt()
    const { outcome } = await deferred.userChoice
    deferred = null
    notify()
    return outcome
  }
  return { state, ios, install, chromeLink }
}
