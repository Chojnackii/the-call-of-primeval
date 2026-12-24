import { useEffect, useState } from 'react'

// Wyglądy aplikacji. Wybór jest zapisany na urządzeniu i nie zmienia niczego w bazie.
export const LOOKS = [
  { id: 'klasyczny', name: 'Poprzedni', desc: 'Wygląd aplikacji sprzed zmian', bar: '#16140f' },
  { id: 'biblioteka', name: 'Biblioteka', desc: 'Filtry po lewej, karty w środku, podgląd po prawej', bar: '#12100c' },
  { id: 'mapa', name: 'Mapa', desc: 'Główny wygląd: plansza, bohaterowie i karty brane do ręki', bar: '#0e0b0a' },
  { id: 'bohater', name: 'Wybór bohatera', desc: 'Duża postać na górze, jak w grze wideo', bar: '#090c12' },
  { id: 'ksiega', name: 'Księga', desc: 'Pergamin, dwie strony i zakładki stref', bar: '#4a2f1b' },
  { id: 'stol', name: 'Stół', desc: 'Karty leżą na stole, wybrane bierzesz do ręki', bar: '#2a170b' },
  { id: 'kolumny', name: 'Kolumny stref', desc: 'Każda strefa ma własną kolumnę', bar: '#14171c' },
  { id: 'kafelki', name: 'Kafelki', desc: 'Ekran główny z dużymi przyciskami', bar: '#101a1c' },
  { id: 'galeria', name: 'Galeria', desc: 'Jasno, duże karty, zero ozdobników', bar: '#f4f5f6' },
  { id: 'tabela', name: 'Tabela', desc: 'Lista ze statystykami do pracy nad balansem', bar: '#0d1117' },
  { id: 'telefon', name: 'Telefon', desc: 'Pasek na dole, karty przesuwasz palcem', bar: '#000000' },
]
const KEY = 'primeval-look'
const DEFAULT = 'mapa'   // główny wygląd, gdy nikt nic nie wybrał
const EVENT = 'primeval-look'
const valid = id => LOOKS.some(l => l.id === id)

export function getLook() {
  try { const v = localStorage.getItem(KEY); return valid(v) ? v : DEFAULT } catch { return DEFAULT }
}
function paint(id) {
  document.documentElement.setAttribute('data-look', id)
  const m = document.querySelector('meta[name="theme-color"]')
  if (m) m.setAttribute('content', LOOKS.find(l => l.id === id).bar)
}
export function setLook(id) {
  if (!valid(id)) return
  try { localStorage.setItem(KEY, id) } catch { /* bez zapisu: zadziała do odświeżenia */ }
  paint(id)
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }))
}
export function useLook() {
  const [look, set] = useState(() => document.documentElement.getAttribute('data-look') || getLook())
  useEffect(() => {
    const on = e => set(e.detail)
    window.addEventListener(EVENT, on)
    return () => window.removeEventListener(EVENT, on)
  }, [])
  return look
}
export function useWide(px = 1000) {
  const q = `(min-width: ${px}px)`
  const [wide, set] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const on = () => set(window.matchMedia(q).matches)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [q])
  return wide
}
paint(getLook())
