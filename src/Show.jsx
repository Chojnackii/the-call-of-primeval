import { useCallback, useEffect, useRef, useState } from 'react'
import { getImageUrl } from './offline'
import { pad } from './images'
import { useBackLayer } from './history'

export default function Show({ cards, thumbs, onClose }) {
  useBackLayer(true, onClose)
  const [i, setI] = useState(0)
  const [urls, setUrls] = useState({})
  const [ui, setUi] = useState(true)
  const [auto, setAuto] = useState(false)
  const [secs, setSecs] = useState(4)
  const hide = useRef()
  const touch = useRef(null)
  const n = cards.length
  const card = cards[i]

  const go = useCallback(d => setI(x => (x + d + n) % n), [n])

  useEffect(() => {
    let alive = true
    for (const c of [cards[i], cards[(i + 1) % n]]) {
      if (c?.image_path && !urls[c.id]) getImageUrl(c.image_path, c.updated_at).then(u => { if (alive && u) setUrls(m => ({ ...m, [c.id]: u })) })
    }
    return () => { alive = false }
  }, [i, n])

  const poke = useCallback(() => {
    setUi(true); clearTimeout(hide.current)
    hide.current = setTimeout(() => setUi(false), 3000)
  }, [])
  useEffect(() => { poke(); return () => clearTimeout(hide.current) }, [poke])

  useEffect(() => {
    if (!auto) return
    const t = setInterval(() => go(1), secs * 1000)
    return () => clearInterval(t)
  }, [auto, go, secs])

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); poke() }
      else if (e.key === 'ArrowLeft') { go(-1); poke() }
      else if (e.key === 'f' || e.key === 'F') toggleFull()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [go, onClose, poke])

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }
  useEffect(() => () => { if (document.fullscreenElement) document.exitFullscreen?.() }, [])

  if (!card) return null
  const src = urls[card.id] || thumbs[card.thumb_path]
  return (
    <div className={'show' + (ui ? '' : ' idle')} role="dialog" aria-modal="true" aria-label="Pokaz kart"
      onPointerMove={poke}
      onPointerDown={e => { touch.current = { x: e.clientX, y: e.clientY }; poke() }}
      onPointerUp={e => {
        const t = touch.current; touch.current = null
        if (t && Math.abs(e.clientX - t.x) > 50 && Math.abs(e.clientY - t.y) < 80) go(e.clientX < t.x ? 1 : -1)
      }}>
      {src && <img key={card.id} src={src} alt={card.name || `Karta ${card.id}`} draggable="false" />}
      <div className="showtop">
        <span>{i + 1} / {n} · #{pad(card.id)} {card.name || ''}</span>
        <div className="inline">
          <label>Co
            <select value={secs} onChange={e => { setSecs(Number(e.target.value)); poke() }} aria-label="Co ile sekund zmieniać kartę">
              {[2, 3, 4, 5, 6, 8, 10, 15, 20, 30].map(v => <option key={v} value={v}>{v} s</option>)}
            </select>
          </label>
          <button className="ghost" onClick={() => setAuto(a => !a)} aria-pressed={auto}>{auto ? '❚❚ Auto' : '▶ Auto'}</button>
          {document.fullscreenEnabled && <button className="ghost" onClick={toggleFull}>Pełny ekran</button>}
          <button className="ghost" onClick={onClose} aria-label="Zamknij pokaz">✕</button>
        </div>
      </div>
      {n > 1 && <>
        <button className="shownav l" onClick={() => { go(-1); poke() }} aria-label="Poprzednia">‹</button>
        <button className="shownav r" onClick={() => { go(1); poke() }} aria-label="Następna">›</button>
      </>}
    </div>
  )
}
