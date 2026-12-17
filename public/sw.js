// Service worker: powłoka aplikacji offline. Obrazy kart trzyma offline.js (Cache API).
const CACHE = 'primeval-shell-v1'

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    try {
      const html = await (await fetch('/', { cache: 'reload' })).text()
      const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1])
      const urls = new Set(['/', '/manifest.webmanifest', '/icon-192.png', ...assets])
      for (const a of assets.filter(a => a.endsWith('.css'))) {
        const css = await (await fetch(a)).text()
        for (const m of css.matchAll(/url\((\/assets\/[^)]+)\)/g))
          if (/spectral-latin(-ext)?-/.test(m[1])) urls.add(m[1])
      }
      await cache.addAll([...urls])
    } catch (e) { /* offline przy instalacji: uzupełni się przy kolejnych odwiedzinach */ }
    self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys())
      if (k.startsWith('primeval-shell-') && k !== CACHE) await caches.delete(k)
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
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok) cache.put(req, res.clone())
  return res
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req)
  const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res }).catch(() => null)
  return hit || (await net) || new Response('', { status: 504 })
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
