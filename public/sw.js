// Service worker: powłoka aplikacji offline. Obrazy kart trzyma offline.js (Cache API).
// v2: zapamiętuje tylko poprawne pliki (nigdy strony HTML w miejscu CSS/JS).
const CACHE = 'primeval-shell-v2'

// Odpowiedź nadaje się do zapisania, jeśli nie jest stroną HTML podstawioną za plik
const good = res => res && res.ok && !(res.headers.get('content-type') || '').includes('text/html')

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const put = async url => {
      try {
        const res = await fetch(url, { cache: 'reload' })
        if (good(res)) await cache.put(url, res)
      } catch (e) { /* uzupełni się przy kolejnych odwiedzinach */ }
    }
    try {
      const res = await fetch('/', { cache: 'reload' })
      const html = await res.text()
      if (res.ok) await cache.put('/', new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1])
      const urls = new Set(['/manifest.webmanifest', '/icon-192.png', ...assets])
      for (const a of assets.filter(a => a.endsWith('.css'))) {
        const r = await fetch(a)
        if (!good(r)) continue
        for (const m of (await r.text()).matchAll(/url\((\/assets\/[^)]+)\)/g))
          if (/spectral-latin(-ext)?-/.test(m[1])) urls.add(m[1])
      }
      await Promise.all([...urls].map(put))
    } catch (e) { /* offline przy instalacji */ }
    self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k.startsWith('primeval-shell-') && k !== CACHE) await caches.delete(k) // m.in. uszkodzone wpisy z v1
    await self.clients.claim()
  })())
})

async function networkFirstPage(req) {
  const cache = await caches.open(CACHE)
  try {
    const res = await fetch(req)
    if (res.ok) { cache.put('/', res.clone()); return res }
  } catch (e) { /* brak sieci */ }
  return (await cache.match('/')) || new Response('Brak połączenia i brak zapisanej aplikacji.',
    { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req)
  if (hit && good(hit)) return hit
  const res = await fetch(req)
  if (good(res)) cache.put(req, res.clone())
  return res
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req)
  const net = fetch(req).then(res => { if (good(res)) cache.put(req, res.clone()); return res }).catch(() => null)
  return (hit && good(hit) ? hit : null) || (await net) || new Response('', { status: 504 })
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return // Supabase i reszta: bez ingerencji
  if (req.mode === 'navigate') return event.respondWith(networkFirstPage(req))
  if (url.pathname.startsWith('/assets/')) return event.respondWith(cacheFirst(req))
  event.respondWith(staleWhileRevalidate(req))
})
