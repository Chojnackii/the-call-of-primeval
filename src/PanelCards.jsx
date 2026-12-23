import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { getImageUrl, readCardsCache, resolveImages, useOnline, writeCardsCache } from './offline'
import { colorOf } from './cardSpec'
import { pad } from './images'
import { StatIcon, STAT_META, showStat } from './StatIcons'
import { useBackLayer } from './history'

// Karty z bazy dla Panelu gracza: dane + miniatury, z odświeżaniem na żywo i kopią na urządzeniu.
export function usePanelCards() {
  const online = useOnline()
  const [list, setList] = useState(readCardsCache)
  const [thumbs, setThumbs] = useState({})
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!online) { if (!readCardsCache()?.length) setErr('Brak internetu, a na tym urządzeniu nie ma zapisanych kart.'); return }
    let alive = true, timer
    const refresh = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const { data, error } = await supabase.from('cards').select('*')
        if (!alive) return
        if (error || !data?.length) { setErr(error ? 'Baza: ' + error.message : 'W bazie nie ma jeszcze kart.'); return }
        setErr('')
        setList(prev => {
          if (prev && JSON.stringify(prev) === JSON.stringify(data)) return prev
          writeCardsCache(data)
          return data
        })
      } catch { if (alive) setErr('Nie udało się połączyć z bazą.') }
    }
    const soon = () => { clearTimeout(timer); timer = setTimeout(refresh, 400) }
    refresh()
    const channel = supabase.channel('cards-panel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cards' }, soon)
      .subscribe()
    const poll = setInterval(refresh, 45000)
    document.addEventListener('visibilitychange', soon)
    return () => {
      alive = false; clearTimeout(timer); clearInterval(poll)
      document.removeEventListener('visibilitychange', soon)
      supabase.removeChannel(channel)
    }
  }, [online])

  useEffect(() => {
    if (!list) return
    let alive = true
    resolveImages(list.filter(c => c.thumb_path).map(c => ({ path: c.thumb_path, version: c.updated_at })),
      (path, url) => { if (alive) setThumbs(t => ({ ...t, [path]: url })) }).catch(() => {})
    return () => { alive = false }
  }, [list, online])

  return { list, thumbs, err }
}

export function CardImg({ card, id, thumbs }) {
  const src = card && thumbs[card.thumb_path]
  return (
    <span className="pc-img">
      {src ? <img src={src} alt="" loading="lazy" /> : <span className="ph">{card?.thumb_path ? '…' : `#${pad(id)}`}</span>}
    </span>
  )
}

// Kafelek z kartą: klik wybiera, lupa powiększa
export function CardTile({ id, card, name, thumbs, selected, disabled, onPick, onZoom, stats = true, children }) {
  const label = card?.name || name || `#${pad(id)}`
  return (
    <div className={'pc-tile' + (selected ? ' on' : '') + (disabled ? ' off' : '')}
      style={{ '--c': card ? colorOf(card.card_type, card.zone, card.accent) : 'var(--line)' }}>
      <button type="button" className="pc-pick" aria-pressed={!!selected} disabled={disabled} onClick={onPick}>
        <CardImg card={card} id={id} thumbs={thumbs} />
        <span className="pc-name">{label}</span>
        {stats && card && (
          <span className="pc-stats">
            {STAT_META.map(([k, l, col]) => (
              <span key={k} title={l} style={{ '--sc': col }}><StatIcon k={k} /><b>{showStat(card[k])}</b></span>
            ))}
          </span>
        )}
      </button>
      {card?.image_path && <button type="button" className="pc-zoom" onClick={() => onZoom(card)} aria-label={`Powiększ kartę ${label}`}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21M10.5 7.8v5.4M7.8 10.5h5.4" /></svg>
      </button>}
      {children}
    </div>
  )
}

export function CardZoom({ card, thumbs, onClose }) {
  const [full, setFull] = useState(null)
  useBackLayer(true, onClose)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = old }
  }, [])
  useEffect(() => {
    let alive = true
    getImageUrl(card.image_path, card.updated_at).then(u => { if (alive && u) setFull(u) })
    return () => { alive = false }
  }, [card])
  const src = full || thumbs[card.thumb_path]
  return (
    <div className="pc-box" role="dialog" aria-modal="true" aria-label={card.name || `Karta ${card.id}`} onClick={onClose}>
      <button type="button" className="ghost" autoFocus onClick={onClose}>Zamknij</button>
      {src ? <img src={src} alt={`Karta ${pad(card.id)} ${card.name || ''}`} onClick={e => e.stopPropagation()} /> : <p className="muted">Wczytuję kartę…</p>}
    </div>
  )
}
