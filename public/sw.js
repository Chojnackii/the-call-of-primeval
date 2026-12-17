// Service worker v3: sieć ma pierwszeństwo, pamięć służy tylko jako zapas przy braku internetu.
// Dzięki temu uszkodzony wpis w pamięci nigdy nie zastąpi działającej strony.
const CACHE = 'primeval-shell-v3'

// Poprawna odpowiedź: nie strona HTML podstawiona za plik CSS/JS/obraz
const good = (res, isPage) => res && res.ok &&
  (isPage || !(res.headers.get('content-type') || '').includes('text/html'))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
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
      await Promise.all([...urls].map(async u => {
        try { const r = await fetch(u, { cache: 'reload' }); if (good(r)) await cache.put(u, r) } catch (e) {}
      }))
    } catch (e) { /* offline przy instalacji */ }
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

async function networkFirst(req, isPage) {
  const cache = await caches.open(CACHE)
  const key = isPage ? '/' : req
  try {
    const res = await fetch(req)
    if (good(res, isPage)) { cache.put(key, res.clone()); return res }
    // Serwer oddał coś niepoprawnego: spróbuj zapasu, a jeśli go nie ma, oddaj odpowiedź serwera
    const hit = await cache.match(key)
    return hit && good(hit, isPage) ? hit : res
  } catch (e) {
    const hit = await cache.match(key)
    if (hit && good(hit, isPage)) return hit
    return isPage
      ? new Response('Brak połączenia i brak zapisanej aplikacji.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
      : new Response('', { status: 504 })
  }
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return // Supabase i reszta: bez ingerencji
  event.respondWith(networkFirst(req, req.mode === 'navigate'))
})
