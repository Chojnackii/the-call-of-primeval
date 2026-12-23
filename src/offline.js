import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const IMG_CACHE = 'primeval-images-v1'
const CARDS_KEY = 'primeval-cards-v1'
const urls = new Map() // id -> object URL (w obrębie sesji)

// Stały klucz w Cache API (nie zależy od wygasających linków). Wersja = updated_at karty,
// więc podmieniony obraz nie pokaże starej kopii.
const keyFor = (path, version) =>
  new Request(`${location.origin}/_cache/${path}?v=${encodeURIComponent(version || '')}`)
const idOf = (path, version) => `${path}|${version || ''}`

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  return online
}

export function readCardsCache() {
  try { return JSON.parse(localStorage.getItem(CARDS_KEY)) } catch { return null }
}
export function writeCardsCache(cards) {
  try { localStorage.setItem(CARDS_KEY, JSON.stringify(cards)) } catch { /* pełna pamięć */ }
}

// Pamięć obrazów bywa niedostępna (tryb prywatny, brak miejsca, stare przeglądarki): wtedy działamy bez niej
const openCache = async () => { try { return 'caches' in window ? await caches.open(IMG_CACHE) : null } catch { return null } }
const fromCache = async (cache, path, version) => { try { return cache ? await cache.match(keyFor(path, version)) : null } catch { return null } }

async function fromNetwork(cache, path, version, signedUrl, mustStore = false) {
  let url = signedUrl
  if (!url) {
    const { data, error } = await supabase.storage.from('cards').createSignedUrl(path, 600)
    if (error) throw new Error(error.message)
    url = data.signedUrl
  }
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const blob = await res.blob()
  // Przy zwykłym oglądaniu pełna pamięć nie może zablokować obrazu; „Pobierz wszystko” musi o niej wiedzieć
  if (cache) {
    try { await cache.put(keyFor(path, version), new Response(blob, { headers: { 'Content-Type': blob.type } })) }
    catch (e) { if (mustStore) throw e }
  }
  return blob
}

const remember = (path, version, blob) => {
  const u = URL.createObjectURL(blob)
  urls.set(idOf(path, version), u)
  return u
}

// Jeden obraz: z pamięci urządzenia, a jeśli jest sieć, to z Supabase (i zapis na później)
export async function getImageUrl(path, version) {
  const id = idOf(path, version)
  if (urls.has(id)) return urls.get(id)
  try {
    const cache = await openCache()
    const hit = await fromCache(cache, path, version)
    if (hit) return remember(path, version, await hit.blob())
    if (!navigator.onLine) return null
    return remember(path, version, await fromNetwork(cache, path, version))
  } catch { return null }
}

// Wiele obrazów (miniatury): najpierw to, co jest na urządzeniu, resztę dociąga równolegle
export async function resolveImages(items, onEach) {
  const cache = await openCache()
  const misses = []
  for (const it of items) {
    const id = idOf(it.path, it.version)
    if (urls.has(id)) { onEach(it.path, urls.get(id)); continue }
    const hit = await fromCache(cache, it.path, it.version)
    if (hit) onEach(it.path, remember(it.path, it.version, await hit.blob()))
    else misses.push(it)
  }
  if (!misses.length || !navigator.onLine) return
  const { data } = await supabase.storage.from('cards').createSignedUrls(misses.map(m => m.path), 3600)
  const signed = new Map((data || []).map(d => [d.path, d.signedUrl]))
  const queue = [...misses]
  const worker = async () => {
    while (queue.length) {
      const it = queue.shift()
      const s = signed.get(it.path)
      if (!s) continue
      try { onEach(it.path, remember(it.path, it.version, await fromNetwork(cache, it.path, it.version, s))) }
      catch { /* brakujący obraz zostanie pominięty */ }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}

const wantedFiles = cards => cards.flatMap(c =>
  [c.thumb_path, c.image_path].filter(Boolean).map(path => ({ path, version: c.updated_at })))

export async function cachedCount(cards) {
  const cache = await openCache()
  if (!cache) return { have: 0, total: 0 }
  const wanted = wantedFiles(cards)
  let have = 0
  for (const w of wanted) if (await cache.match(keyFor(w.path, w.version))) have++
  return { have, total: wanted.length }
}

// „Pobierz wszystko na to urządzenie"
export async function downloadAll(cards, onProgress) {
  const cache = await openCache()
  if (!cache) throw new Error('Ta przeglądarka nie obsługuje pamięci offline.')
  writeCardsCache(cards)
  navigator.storage?.persist?.()
  const wanted = wantedFiles(cards)
  const keep = new Set(wanted.map(w => keyFor(w.path, w.version).url))
  for (const req of await cache.keys()) if (!keep.has(req.url)) await cache.delete(req) // stare wersje
  let done = 0, failed = 0
  const queue = [...wanted]
  const worker = async () => {
    while (queue.length) {
      const w = queue.shift()
      try {
        if (!(await cache.match(keyFor(w.path, w.version)))) await fromNetwork(cache, w.path, w.version, null, true)
      } catch { failed++ }
      onProgress(++done, wanted.length)
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  return { failed, total: wanted.length }
}
