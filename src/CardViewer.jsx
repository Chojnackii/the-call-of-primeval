import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { ZONES, TYPES, TOTAL_CARDS, specForNumber, colorOf, textColorOf } from './cardSpec'
import { pad, storeImages } from './images'
import { getImageUrl } from './offline'
import { dominantFrameColor } from './accent'
import { readStats, cropStrip } from './statsOcr'
import { StatIcon, STAT_META, showStat } from './StatIcons'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function Stage({ src, placeholder, resetKey }) {
  const [t, setT] = useState({ s: 1, x: 0, y: 0 })
  const el = useRef()
  const ptrs = useRef(new Map())
  const lastDist = useRef(0)

  useEffect(() => setT({ s: 1, x: 0, y: 0 }), [resetKey])

  const zoomAt = (cx, cy, factor) => setT(p => {
    const s = clamp(p.s * factor, 1, 6)
    if (s === 1) return { s: 1, x: 0, y: 0 }
    const k = s / p.s
    return { s, x: cx - (cx - p.x) * k, y: cy - (cy - p.y) * k }
  })
  const rel = (cx, cy) => {
    const r = el.current.getBoundingClientRect()
    return [cx - r.left - r.width / 2, cy - r.top - r.height / 2]
  }

  useEffect(() => {
    const node = el.current
    const onWheel = e => {
      e.preventDefault()
      const [x, y] = rel(e.clientX, e.clientY)
      zoomAt(x, y, e.deltaY < 0 ? 1.15 : 1 / 1.15)
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [])

  const dist = () => { const [a, b] = [...ptrs.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }

  return (
    <div className="stage" ref={el} style={{ touchAction: t.s > 1 ? 'none' : 'pan-y' }}
      onPointerDown={e => {
        ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        e.currentTarget.setPointerCapture(e.pointerId)
        if (ptrs.current.size === 2) lastDist.current = dist()
      }}
      onPointerMove={e => {
        const prev = ptrs.current.get(e.pointerId)
        if (!prev) return
        ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (ptrs.current.size === 1) {
          const dx = e.clientX - prev.x, dy = e.clientY - prev.y
          setT(p => p.s > 1 ? { ...p, x: p.x + dx, y: p.y + dy } : p)
        } else if (ptrs.current.size === 2) {
          const d = dist()
          const [a, b] = [...ptrs.current.values()]
          const [mx, my] = rel((a.x + b.x) / 2, (a.y + b.y) / 2)
          if (lastDist.current) zoomAt(mx, my, d / lastDist.current)
          lastDist.current = d
        }
      }}
      onPointerUp={e => { ptrs.current.delete(e.pointerId); lastDist.current = 0 }}
      onPointerCancel={e => { ptrs.current.delete(e.pointerId); lastDist.current = 0 }}
      onDoubleClick={e => {
        const [x, y] = rel(e.clientX, e.clientY)
        t.s > 1 ? setT({ s: 1, x: 0, y: 0 }) : zoomAt(x, y, 2.5)
      }}>
      {(src || placeholder) && (
        <img src={src || placeholder} alt="" draggable="false" className={src ? '' : 'blur'}
          style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})` }} />
      )}
      <div className="zoomctl" onPointerDown={e => e.stopPropagation()}>
        <button onClick={() => zoomAt(0, 0, 1.5)} aria-label="Przybliż">+</button>
        <button onClick={() => zoomAt(0, 0, 1 / 1.5)} aria-label="Oddal">−</button>
      </div>
    </div>
  )
}

const STATS = STAT_META
const parseStat = t => { const x = t.trim(); return x === '' || x === '-' || x === '–' ? null : x }
const statOk = t => t.trim().length <= 12

function CardHead({ card }) {
  const t = TYPES[card.card_type]?.label
  return (
    <div className="vhead" style={{ '--c': colorOf(card.card_type, card.zone, card.accent), '--t': textColorOf(card.card_type, card.zone, card.accent) }}>
      <h2 className="vname">#{pad(card.id)}</h2>
      <div className="vtags">
        <span className="vchip">{t}{card.zone ? `, strefa ${ZONES[card.zone].label}` : ''}</span>
      </div>
      {('atk' in card) && (
        <div className="vstats" aria-label="Statystyki">
          {STATS.map(([k, l, col]) => (
            <span key={k} title={l} style={{ '--sc': col }}><StatIcon k={k} /><b>{showStat(card[k])}</b><small>{l}</small></span>
          ))}
        </div>
      )}
    </div>
  )
}

function Panel({ card, existingIds, onChanged }) {
  const [name, setName] = useState(card.name || '')
  const [ocr, setOcr] = useState(null)
  const [subtitle, setSubtitle] = useState(card.subtitle || '')
  const [accent, setAccent] = useState(card.accent || '')
  const [st, setSt] = useState(() => Object.fromEntries(STATS.map(([k]) => [k, card[k] === null || card[k] === undefined ? '' : String(card[k])])))
  const [newNum, setNewNum] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDel, setConfirmDel] = useState(false)
  const fileInput = useRef()

  const statDirty = STATS.some(([k]) => st[k] !== (card[k] === null || card[k] === undefined ? '' : String(card[k])))
  const statsOk = STATS.every(([k]) => statOk(st[k]))
  const dirty = statDirty || subtitle !== (card.subtitle || '') || accent !== (card.accent || '') || name !== (card.name || '')
  const n = Number(newNum)
  const numOk = /^\d+$/.test(newNum) && n >= 1 && n <= TOTAL_CARDS && n !== card.id && !existingIds.has(n)
  const numHint = !newNum ? '' : !/^\d+$/.test(newNum) || n < 1 || n > TOTAL_CARDS
    ? `Numer musi być z zakresu 1-${TOTAL_CARDS}.`
    : n === card.id ? 'To jest obecny numer.'
    : existingIds.has(n) ? `Karta #${pad(n)} już istnieje.` : ''

  async function run(fn) {
    setBusy(true); setError('')
    try { await fn() } catch (e) { setError(e.message) }
    setBusy(false)
  }

  const suggestAccent = () => run(async () => {
    const url = await getImageUrl(card.thumb_path, card.updated_at)
    if (!url) throw new Error('Obraz karty jest teraz niedostępny.')
    const img = new Image()
    img.src = url
    await img.decode()
    const c = document.createElement('canvas')
    c.width = 100; c.height = 140
    const ctx = c.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(img, 0, 0, 100, 140)
    const found = dominantFrameColor(ctx.getImageData(0, 0, 100, 140).data, 100, 140)
    if (!found) throw new Error('Nie udało się wybrać koloru z ramki. Wybierz go ręcznie.')
    setAccent(found)
  })

  const readFromImage = () => run(async () => {
    const url = await getImageUrl(card.image_path, card.updated_at)
    if (!url) throw new Error('Obraz karty jest teraz niedostępny.')
    const img = new Image()
    img.src = url
    await img.decode()
    const res = readStats(img)
    setSt(Object.fromEntries(STATS.map(([k], i) => [k, res[i].value])))
    setOcr({ strip: cropStrip(img), uncertain: res.map(r => r.uncertain) })
  })

  const saveText = () => run(async () => {
    const { error } = await supabase.from('cards').update({
      name: name.trim() || null,
      subtitle: subtitle.trim() || null,
      ...Object.fromEntries(STATS.map(([k]) => [k, parseStat(st[k])])),
      ...(card.card_type === 'character' ? { accent: accent || null } : {}),
    }).eq('id', card.id)
    if (error) throw new Error(error.message)
    onChanged(card.id)
  })

  const move = () => run(async () => {
    const spec = specForNumber(n)
    const paths = {}
    const done = []
    for (const k of ['original_path', 'image_path', 'thumb_path']) {
      const old = card[k]
      if (!old) continue
      const [dir, file] = old.split('/')
      const ext = file.split('.').pop()
      paths[k] = `${dir}/${pad(n)}.${ext}`
      const { error } = await supabase.storage.from('cards').move(old, paths[k])
      if (error) {
        for (const [from, to] of done) await supabase.storage.from('cards').move(to, from)
        throw new Error('Magazyn: ' + error.message)
      }
      done.push([old, paths[k]])
    }
    const { error } = await supabase.from('cards')
      .update({ id: n, card_type: spec.type, zone: spec.zone, ...paths }).eq('id', card.id)
    if (error) {
      for (const [from, to] of done) await supabase.storage.from('cards').move(to, from)
      throw new Error('Baza: ' + error.message)
    }
    onChanged(n)
  })

  const replace = file => run(async () => {
    const ext = (file.name.match(/\.([^.]+)$/)?.[1] || '').toLowerCase()
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) throw new Error('Obsługiwane formaty: JPG, PNG, WebP.')
    const { imagePath, thumbPath, origPath } = await storeImages(file, card.id, ext)
    const { error } = await supabase.from('cards')
      .update({ image_path: imagePath, thumb_path: thumbPath, original_path: origPath }).eq('id', card.id)
    if (error) throw new Error('Baza: ' + error.message)
    if (card.original_path && card.original_path !== origPath)
      await supabase.storage.from('cards').remove([card.original_path])
    onChanged(card.id)
  })

  const del = () => run(async () => {
    const { error } = await supabase.from('cards').delete().eq('id', card.id)
    if (error) throw new Error(error.message)
    const files = [card.original_path, card.image_path, card.thumb_path].filter(Boolean)
    if (files.length) await supabase.storage.from('cards').remove(files)
    onChanged('deleted')
  })

  return (
    <div className="vpanel">
      <CardHead card={card} />

      <section className="psec">
        <h3>Dane karty</h3>
        <label>Nazwa
          <input value={name} onChange={e => setName(e.target.value)} disabled={busy} />
        </label>
        <label>Tytuł karty
          <input value={subtitle} onChange={e => setSubtitle(e.target.value)} disabled={busy}
            placeholder="np. Wysłannik Piekieł" />
        </label>
        {card.card_type === 'character' && (
          <div className="colorrow">
            <label>Kolor postaci
              <input type="color" value={accent || '#9a9486'} disabled={busy}
                onChange={e => setAccent(e.target.value)} />
            </label>
            <button className="ghost" disabled={busy} onClick={suggestAccent}>Podpowiedz z obrazu</button>
            {accent && <button className="ghost" disabled={busy} onClick={() => setAccent('')}>Wyczyść</button>}
          </div>
        )}
      </section>

      <section className="psec">
        <h3>Statystyki</h3>
        <div className="statedit">
          {STATS.map(([k, l, col], i) => (
            <label key={k} className={ocr?.uncertain[i] ? 'unsure' : ''}>
              <span className="slabel" style={{ '--sc': col }}><StatIcon k={k} /> {l}</span>
              <input value={st[k]} disabled={busy} placeholder="-"
                aria-invalid={!statOk(st[k])} onChange={e => setSt({ ...st, [k]: e.target.value })} />
            </label>
          ))}
        </div>
        <p className="muted small">Liczba, +1, X, X×2 albo „-” gdy brak wartości.</p>
        <button className="ghost" disabled={busy} onClick={readFromImage}>Odczytaj statystyki z obrazu</button>
        {ocr && (
          <div className="ocrbox">
            <img src={ocr.strip} alt="Pasek statystyk z karty" />
            <p className="small">
              {ocr.uncertain.some(Boolean)
                ? 'Pola z żółtą ramką są niepewne. '
                : ''}
              Porównaj wartości z paskiem powyżej i popraw je, jeśli trzeba. Nic nie jest zapisane, dopóki nie klikniesz „Zapisz zmiany”.
            </p>
          </div>
        )}
      </section>

      <button className="save" onClick={saveText} disabled={busy || !dirty || !statsOk}>Zapisz zmiany</button>

      <details className="psec more">
        <summary>Więcej opcji</summary>
      <div className="msub">
        <h4>Numer karty</h4>
        <label>Zmień numer
          <div className="inline">
            <input value={newNum} inputMode="numeric" placeholder={`1-${TOTAL_CARDS}`} disabled={busy}
              onChange={e => setNewNum(e.target.value.replace(/\D/g, ''))} />
            <button className="ghost" onClick={move} disabled={busy || !numOk}>Przenieś</button>
          </div>
        </label>
        {numHint && <p className="error small">{numHint}</p>}
        {numOk && <p className="muted small">
          Karta stanie się: {TYPES[specForNumber(n).type].label}
          {specForNumber(n).zone ? `, strefa ${ZONES[specForNumber(n).zone].label}` : ''}.
        </p>}
      </div>

      <div className="msub">
        <h4>Obraz</h4>
        <button className="ghost" onClick={() => fileInput.current.click()} disabled={busy}>Podmień obraz</button>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden
          onChange={e => { if (e.target.files[0]) replace(e.target.files[0]); e.target.value = '' }} />
      </div>

      <div className="msub">
        <h4>Usuwanie</h4>
        {!confirmDel
          ? <button className="ghost danger" onClick={() => setConfirmDel(true)} disabled={busy}>Usuń kartę</button>
          : (
            <div className="inline">
              <span>Usunąć kartę #{pad(card.id)} razem z plikami?</span>
              <button className="danger" onClick={del} disabled={busy}>Tak, usuń</button>
              <button className="ghost" onClick={() => setConfirmDel(false)} disabled={busy}>Anuluj</button>
            </div>
          )}
      </div>

      </details>

      {busy && <p className="muted" role="status">Zapisywanie…</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}

export default function CardViewer({ readOnly = false, list, openId, thumbs, online, existingIds, onNavigate, onClose, onChanged }) {
  const idx = list.findIndex(s => s.id === openId)
  const slot = list[idx]
  const card = slot?.card
  const prev = list[idx - 1], next = list[idx + 1]
  const [full, setFull] = useState(null)
  const viewerRef = useRef()
  const sideRef = useRef()

  useEffect(() => { viewerRef.current?.scrollTo({ top: 0 }) }, [openId])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    setFull(null)
    if (!card?.image_path) return
    let cancelled = false
    getImageUrl(card.image_path, card.updated_at)
      .then(u => { if (!cancelled && u) setFull(u) })
    return () => { cancelled = true }
  }, [card?.image_path, card?.updated_at])

  useEffect(() => {
    const onKey = e => {
      if (e.target.matches('input, textarea, select')) return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && prev) onNavigate(prev.id)
      if (e.key === 'ArrowRight' && next) onNavigate(next.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, onClose, onNavigate])

  if (!card) return null

  return (
    <div className="viewer" ref={viewerRef} role="dialog" aria-modal="true" aria-label={`Karta ${card.id}`}>
      <div className="vstage">
        <Stage src={full} placeholder={thumbs[card.thumb_path]} resetKey={card.id} />
        <button className="nav left" disabled={!prev} onClick={() => onNavigate(prev.id)} aria-label="Poprzednia karta">‹</button>
        <button className="nav right" disabled={!next} onClick={() => onNavigate(next.id)} aria-label="Następna karta">›</button>
        <span className="counter-pill">{idx + 1} / {list.length}</span>
        <div className={'vtitle' + (card.subtitle ? ' has-sub' : '')} title={card.name || ''}>
          <span>{card.name || 'Karta bez nazwy'}</span>
          {card.subtitle && <small>{card.subtitle}</small>}
        </div>
        <button className="vclose" onClick={onClose} aria-label="Zamknij">✕</button>
        <button className="vmore" aria-label="Pokaż opcje karty"
          onClick={() => sideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>⌄</button>
      </div>
      <aside className="vside" ref={sideRef}>
        <button className="ghost close" onClick={onClose}>Zamknij</button>
        {readOnly ? (
          <div className="vpanel"><CardHead card={card} /></div>
        ) : !online ? (
          <div className="vpanel">
            <CardHead card={card} />
            <p className="notice">Tryb offline: edycja jest niedostępna bez internetu.</p>
          </div>
        ) : (
        <Panel key={card.id + String(card.updated_at)} card={card} existingIds={existingIds}
          onChanged={next2 => {
            if (next2 === 'deleted') onChanged((next || prev)?.id ?? null)
            else onChanged(next2)
          }} />
        )}
      </aside>
    </div>
  )
}
