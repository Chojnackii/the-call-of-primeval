import { useEffect, useState } from 'react'
import { getImageUrl } from './offline'
import { ZONES, TYPES, colorOf, textColorOf } from './cardSpec'
import { pad } from './images'
import { StatIcon, STAT_META, showStat } from './StatIcons'
import { useBackLayer } from './history'

const num = v => (/^\d+$/.test(String(v ?? '')) ? Number(v) : null)

export default function Compare({ cards, thumbs, onClose }) {
  useBackLayer(true, onClose)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const [full, setFull] = useState({})
  useEffect(() => {
    let alive = true
    cards.forEach(c => {
      if (!c.image_path) return
      getImageUrl(c.image_path, c.updated_at).then(u => { if (alive && u) setFull(f => ({ ...f, [c.id]: u })) })
    })
    return () => { alive = false }
  }, [cards.map(c => c.id + String(c.updated_at)).join()])

  const best = Object.fromEntries(STAT_META.map(([k]) => {
    const vals = cards.map(c => num(c[k])).filter(v => v !== null)
    return [k, vals.length >= 2 ? Math.max(...vals) : null]
  }))

  return (
    <div className="cmp" role="dialog" aria-modal="true" aria-label="Porównanie kart">
      <div className="cmpbar">
        <h2>Porównanie kart</h2>
        <button className="ghost" onClick={onClose}>Zamknij</button>
      </div>
      <div className="cmpbody fit">
        <div className="cmpgrid" style={{ '--n': cards.length }}>
          {cards.map(c => (
            <div key={c.id} className="cmpcol"
              style={{ '--c': colorOf(c.card_type, c.zone, c.accent), '--t': textColorOf(c.card_type, c.zone, c.accent) }}>
              <div className="cmpname">
                <b>{c.name || 'Bez nazwy'}</b>
                {c.subtitle && <small>{c.subtitle}</small>}
              </div>
              <div className="cmpimg">{(full[c.id] || thumbs[c.thumb_path]) && <img src={full[c.id] || thumbs[c.thumb_path]} alt={`Karta ${c.id}`} />}</div>
              <div className="cmpmeta">#{pad(c.id)} · {TYPES[c.card_type]?.label}{c.zone ? `, ${ZONES[c.zone].letter}` : ''}</div>
              {STAT_META.map(([k, l, col]) => {
                const v = num(c[k])
                const max = Math.max(1, ...cards.map(x => num(x[k]) ?? 0))
                const isBest = v !== null && best[k] === v
                return (
                  <div key={k} className={'cmpstat' + (isBest ? ' best' : '')} style={{ '--sc': col }}>
                    <span className="cmplabel"><StatIcon k={k} />{l}</span>
                    <b>{showStat(c[k])}</b>
                    <span className="cmpbar2"><i style={{ width: v === null ? 0 : `${(v / max) * 100}%` }} /></span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <p className="muted small">Podświetlona jest najwyższa wartość liczbowa w każdej statystyce. Wartości „–”, X i +1 nie są porównywane.</p>
      </div>
    </div>
  )
}
