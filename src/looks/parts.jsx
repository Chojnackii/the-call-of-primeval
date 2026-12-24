import { useLayoutEffect, useRef, useState } from 'react'
import { ZONES, TYPES, colorOf, textColorOf } from '../cardSpec'
import { StatIcon, STAT_META, showStat } from '../StatIcons'
import { RINGS } from './rings'
import board from './img/board.webp'
import hero1 from './img/hero1.webp'
import hero2 from './img/hero2.webp'
import hero3 from './img/hero3.webp'
import hero4 from './img/hero4.webp'
import hero5 from './img/hero5.webp'

const pad = n => String(n).padStart(3, '0')
const hasStats = c => c && [c.atk, c.hp, c.agi].some(v => v != null)
export const kindOf = s => (s.zone ? `${TYPES[s.type]?.label}, ${ZONES[s.zone].label}` : TYPES[s.type]?.label || '')
const vars = s => ({ '--c': colorOf(s.type, s.zone, s.card?.accent), '--t': textColorOf(s.type, s.zone, s.card?.accent) })

function Stats({ card }) {
  return (
    <dl className="lk-stats">
      {STAT_META.map(([k, l, col]) => (
        <div key={k} style={{ '--sc': col }}><dt><StatIcon k={k} />{l}</dt><dd>{showStat(card[k])}</dd></div>
      ))}
    </dl>
  )
}

/* Podgląd wybranej karty obok listy (Biblioteka, Księga, Tabela) */
export function Peek({ slot, thumbs, onOpen }) {
  if (!slot?.card) return <aside className="peek"><p className="muted">Kliknij kartę, żeby zobaczyć ją tutaj.</p></aside>
  const c = slot.card
  return (
    <aside className="peek" style={vars(slot)} aria-live="polite">
      <button className="peekimg" onClick={() => onOpen(slot.id)} aria-label={`Powiększ kartę ${c.name || slot.id}`}>
        {thumbs[c.thumb_path] ? <img src={thumbs[c.thumb_path]} alt="" /> : <span className="ph">…</span>}
      </button>
      <h2>{c.name || `Karta ${slot.id}`}</h2>
      {c.subtitle && <p className="peeksub">{c.subtitle}</p>}
      <p className="peekkind">#{pad(slot.id)} · {kindOf(slot)}</p>
      {hasStats(c) && <Stats card={c} />}
      <button className="peekopen" onClick={() => onOpen(slot.id)}>Otwórz kartę</button>
    </aside>
  )
}

/* Mapa: pola planszy świecą kolorem wybranej strefy */
const PINS = { alpha: [15, 47], omega: [51, 34], sigma: [63, 62], lambda: [84, 42], theta: [33, 91] }
export function MapNav({ zone, onZone, totals }) {
  return (
    <div className="mapbox">
      <nav className={'map' + (zone !== 'all' ? ' picked' : '')} aria-label="Strefy na planszy">
        <img src={board} alt="Plansza gry" />
        <svg viewBox="0 0 1500 506" aria-hidden="true">
          {Object.entries(RINGS).map(([z, pts]) => (
            <g key={z} className={'rings' + (zone === z ? ' on' : '')} style={{ '--c': ZONES[z].color }} onClick={() => onZone(zone === z ? 'all' : z)}>
              {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="20" />)}
            </g>
          ))}
        </svg>
        {Object.entries(PINS).map(([z, [x, y]]) => (
          <button key={z} className={'pin' + (zone === z ? ' on' : '')} aria-pressed={zone === z}
            style={{ left: `${x}%`, top: `${y}%`, '--c': ZONES[z].color }} onClick={() => onZone(zone === z ? 'all' : z)}>
            <b>{ZONES[z].letter} {ZONES[z].label}</b><small>{totals[z]?.have ?? 0} kart</small>
          </button>
        ))}
      </nav>
    </div>
  )
}

/* Wybór bohatera */
const SCENES = [hero1, hero2, hero3, hero4, hero5]
const MAX = { atk: 14, hp: 25, agi: 4 }
export function HeroStage({ slots, thumbs, onOpen, onTake, picked = [] }) {
  const imgRef = useRef(null)
  const [i, setI] = useState(0)
  const heroes = slots.filter(s => s.type === 'character' && s.card)
  const s = heroes[Math.min(i, heroes.length - 1)]
  if (!s) return null
  const c = s.card
  return (
    <section className="hero" style={vars(s)} aria-label="Postacie">
      <div className="herotext" key={s.id}>
        <h2>{c.name}</h2>
        {c.subtitle && <p>{c.subtitle}</p>}
        <dl className="herobars">
          {STAT_META.map(([k, l]) => {
            const n = parseFloat(String(c[k] ?? '').replace('+', ''))
            return (
              <div key={k}><dt>{l}</dt><dd>{showStat(c[k])}</dd>
                <i aria-hidden="true"><b style={{ width: `${Number.isFinite(n) ? Math.min(100, (n / MAX[k]) * 100) : 0}%` }} /></i></div>
            )
          })}
        </dl>
        <div className="heroacts">
          {onTake && <button aria-pressed={picked.includes(s.id)} onClick={() => onTake(s.id, imgRef.current)}>{picked.includes(s.id) ? 'Odłóż' : 'Weź do ręki'}</button>}
          <button className={onTake ? 'ghost' : ''} onClick={() => onOpen(s.id)}>Otwórz kartę</button>
        </div>
      </div>
      {/* Wszystkie sceny leżą w ramce o stałych proporcjach, więc zmiana bohatera nie rusza strony */}
      <div className="heroscene" ref={imgRef}>
        <div>
          {heroes.map(h => (
            <img key={h.id} className={h === s ? 'on' : ''} src={SCENES[h.id - 1] || thumbs[h.card.thumb_path]}
              alt={h === s ? `Figurka i karta: ${h.card.name}` : ''} aria-hidden={h !== s} />
          ))}
        </div>
      </div>
      <div className="herostrip">
        {heroes.map((h, k) => (
          <button key={h.id} className={h === s ? 'on' : ''} aria-pressed={h === s} style={vars(h)} onClick={() => setI(k)}>
            {thumbs[h.card.thumb_path] && <img src={thumbs[h.card.thumb_path]} alt="" />}
            <span>{h.card.name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

/* Kafelki: ekran główny */
export function HomeTiles({ slots, thumbs, items }) {
  const img = id => { const p = slots[id - 1]?.card?.thumb_path; return p && thumbs[p] }
  return (
    <nav className="home" aria-label="Ekran główny">
      {items.filter(x => x && x.on).map(x => (
        <button key={x.label} className={'htile ' + (x.size || '')} onClick={x.on} disabled={x.disabled}>
          <span className="htxt"><b>{x.label}</b><small>{x.hint}</small></span>
          <span className="himgs" aria-hidden="true">{(x.cards || []).map(id => img(id) && <img key={id} src={img(id)} alt="" />)}</span>
        </button>
      ))}
    </nav>
  )
}

/* Stół i Mapa: karty wzięte do ręki. Nowa karta przylatuje z miejsca, w którym leżała. */
const CARD_W = () => (window.innerWidth <= 760 ? 84 : 116)
export function Hand({ slots, picked, flyFrom, thumbs, onOpen, onDrop, onCompare, onSum, onClear }) {
  const n = picked.length
  const box = useRef(null)
  const [hint, setHint] = useState(() => { try { return localStorage.getItem('primeval-hand-hint') !== 'off' } catch { return true } })
  const [folded, setFolded] = useState(false)      // ręka z kartami zwinięta strzałką
  const open = n ? !folded : hint
  const toggle = () => {
    if (n) { setFolded(open); return }
    setHint(!open)
    try { localStorage.setItem('primeval-hand-hint', open ? 'off' : 'on') } catch { /* pamiętane do odświeżenia */ }
  }
  const cw = CARD_W()
  // im więcej kart, tym mocniej na siebie nachodzą, żeby ręka zawsze mieściła się na ekranie
  const step = n > 1 ? Math.min(cw - 28, (Math.min(window.innerWidth * .9, 900) - cw) / (n - 1)) : 0
  useLayoutEffect(() => {
    const f = flyFrom?.current
    if (flyFrom) flyFrom.current = null
    const el = f && box.current?.querySelector(`[data-card="${f.id}"] .hopen`)
    if (!el || !el.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    const dx = f.rect.left + f.rect.width / 2 - r.left - r.width / 2, dy = f.rect.top + f.rect.height / 2 - r.top - r.height / 2
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${Math.min(f.rect.width / r.width, 2)})` }, { transform: 'none' }],
      { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }, [picked])
  return (
    <div ref={box} className={'hand' + (n ? '' : ' none') + (open ? '' : ' folded')}>
      <button className="handtoggle" onClick={toggle} aria-expanded={open}
        aria-label={open ? 'Schowaj pasek' : n ? `Pokaż karty w ręce: ${n}` : 'Pokaż pasek'} title={open ? 'Schowaj' : 'Pokaż'}>
        {!open && n > 0 && <b>{n}</b>}
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={open ? 'M5 9l7 7 7-7' : 'M5 15l7-7 7 7'} /></svg>
      </button>
      {open && !n && (
        <p className="handhint">Kliknij kartę, żeby wziąć ją do ręki.</p>
      )}
      {open && n > 0 && (
        <>
          <div className="handcards">
            {picked.map((id, i) => {
              const c = slots[id - 1]?.card
              const a = (i - (n - 1) / 2) * Math.min(6, 30 / n)
              return c && (
                <div key={id} data-card={id} className="hcard" style={{ marginLeft: i ? step - cw : 0, transform: `rotate(${a}deg) translateY(${Math.abs(a) * .9}px)` }}>
                  <button className="hopen" onClick={() => onOpen(id)} aria-label={`Otwórz kartę ${c.name || id}`}>
                    {thumbs[c.thumb_path] && <img src={thumbs[c.thumb_path]} alt="" />}
                  </button>
                  <button className="hdrop" onClick={() => onDrop(id)} aria-label={`Odłóż ${c.name || id}`}>×</button>
                </div>
              )
            })}
          </div>
          <div className="handacts">
            <button disabled={n !== 2} onClick={onCompare}>Porównaj</button>
            <button className="ghost" onClick={onSum}>Policz statystyki</button>
            <button className="ghost" onClick={onClear}>Odłóż wszystkie</button>
          </div>
        </>
      )}
    </div>
  )
}

/* Tabela: wiersze zamiast kafelków */
export function Rows({ list, thumbs, current, picked, onPick, sortKey, sortDir, onSort }) {
  const H = ({ k, children }) => (
    <th aria-sort={sortKey === k ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'}>
      <button onClick={() => onSort(k)}>{children}{sortKey === k && k !== 'num' ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}</button>
    </th>
  )
  return (
    <table className="rowtable">
      <thead><tr><H k="num">Nr</H><th>Nazwa</th><th className="rt-kind">Rodzaj</th>{STAT_META.map(([k, l]) => <H key={k} k={k}>{l}</H>)}</tr></thead>
      <tbody>
        {list.map(s => (
          <tr key={s.id} style={vars(s)} className={(current === s.id ? 'cur ' : '') + (picked.includes(s.id) ? 'picked' : '')} onClick={() => s.card && onPick(s.id)}>
            <td className="rt-n">{pad(s.id)}</td>
            <td className="rt-name">
              {s.card && thumbs[s.card.thumb_path] ? <img src={thumbs[s.card.thumb_path]} alt="" loading="lazy" /> : <i />}
              {s.card ? <button onClick={e => { e.stopPropagation(); onPick(s.id) }}>{s.card.name || `Karta ${s.id}`}</button> : <span className="muted">brak karty</span>}
            </td>
            <td className="rt-kind"><span>{kindOf(s)}</span></td>
            {STAT_META.map(([k]) => <td key={k} className="rt-s">{s.card ? showStat(s.card[k]) : ''}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* Telefon: pasek na dole */
const I = {
  cards: <path d="M4 5h10v15H4zM17 6l3 1-3 12" />,
  fight: <path d="M4 4l12 12M20 4L8 16M5 15l4 4M19 15l-4 4" />,
  cmp: <path d="M3 5h7v14H3zM14 5h7v14h-7z" />,
  look: <path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3" />,
  more: <path d="M4 7h16M4 12h16M4 17h16" />,
}
export function BottomBar({ items }) {
  return (
    <nav className="botbar" aria-label="Główne menu">
      {items.map(([ic, l, on, active]) => (
        <button key={l} className={active ? 'on' : ''} onClick={on}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{I[ic]}</svg>
          <span>{l}</span>
        </button>
      ))}
    </nav>
  )
}
