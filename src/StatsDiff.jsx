import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { readCardsCache, resolveImages } from './offline'
import { readStats, cropStrip } from './statsOcr'
import { STAT_META, StatIcon, showStat } from './StatIcons'
import { TYPES, ZONES } from './cardSpec'
import { pad } from './images'

// Porównanie statystyk z bazy z tym, co jest na grafice karty. Tylko odczyt: nic nie zapisuje.
const WITH_STATS = ['character', 'item', 'mob', 'boss']
const LABEL = { atk: 'atak', hp: 'życie', agi: 'zwinność' }

// „–”, puste i 0 znaczą to samo; „+1” na grafice czyta się jako 1
const norm = v => {
  const t = String(v ?? '').trim().replace(/^\+/, '')
  return t === '' || t === '-' || t === '–' || t === '0' ? '0' : t
}
const numeric = v => /^\d+$/.test(norm(v))

export function compareCard(card, img) {
  const read = readStats(img)
  const stats = STAT_META.map(([k], i) => {
    const same = norm(card[k]) === norm(read[i].value) && read[i].value !== ''
    const state = same ? 'ok' : !numeric(card[k]) || read[i].uncertain ? 'check' : 'diff'
    return { k, db: card[k], img: read[i].value, state }
  })
  return { card, stats, strip: cropStrip(img) }
}

const line = r => `${pad(r.card.id)} ${r.card.name || 'Bez nazwy'}: ` +
  r.stats.filter(s => s.state === 'diff').map(s => `${LABEL[s.k]} ${showStat(s.img)} → ${showStat(s.db)}`).join(', ')

function Row({ r }) {
  return (
    <li className="sd-row">
      <div className="sd-head">
        <b>{pad(r.card.id)} {r.card.name || 'Bez nazwy'}</b>
        <span className="muted small">{TYPES[r.card.card_type]?.label}{r.card.zone ? `, ${ZONES[r.card.zone].label}` : ''}</span>
      </div>
      <img src={r.strip} alt="Pasek statystyk z grafiki karty" />
      <div className="sd-stats">
        {r.stats.map((s, i) => (
          <span key={s.k} className={s.state} style={{ '--sc': STAT_META[i][2] }}>
            <StatIcon k={s.k} /> {STAT_META[i][1]}{' '}
            {s.state === 'diff' ? <><s>{showStat(s.img)}</s> → <b>{showStat(s.db)}</b></>
              : s.state === 'check' ? <>w bazie <b>{showStat(s.db)}</b></> : <>{showStat(s.db)}</>}
          </span>
        ))}
      </div>
    </li>
  )
}

export default function StatsDiff({ onBack }) {
  const [res, setRes] = useState(null)
  const [prog, setProg] = useState([0, 0])
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState('')
  const [runKey, setRunKey] = useState(0)
  const textRef = useRef()

  useEffect(() => { window.scrollTo(0, 0) }, [])
  useEffect(() => {
    let alive = true
    setRes(null); setErr(''); setCopied(''); setProg([0, 0])
    ;(async () => {
      let list = null, offline = false
      if (navigator.onLine) {
        const { data, error } = await supabase.from('cards').select('*').order('id')
        if (error) throw new Error('Baza: ' + error.message)
        list = data
      } else { list = readCardsCache(); offline = true }
      list = (list || []).filter(c => WITH_STATS.includes(c.card_type))
      if (!list.length) throw new Error('Brak kart do sprawdzenia.')
      const byPath = new Map(list.filter(c => c.image_path).map(c => [c.image_path, c]))
      const out = [], jobs = []
      let done = 0
      if (alive) setProg([0, byPath.size])
      await resolveImages([...byPath].map(([path, c]) => ({ path, version: c.updated_at })), (path, url) => {
        jobs.push((async () => {
          const img = new Image()
          img.src = url
          try { await img.decode(); out.push(compareCard(byPath.get(path), img)) } catch { /* trafi na listę niewczytanych */ }
          if (alive) setProg([++done, byPath.size])
        })())
      })
      await Promise.all(jobs)
      if (!alive) return
      out.sort((a, b) => a.card.id - b.card.id)
      const seen = new Set(out.map(r => r.card.id))
      const has = (r, st) => r.stats.some(s => s.state === st)
      setRes({
        offline, total: out.length,
        diff: out.filter(r => has(r, 'diff')),
        check: out.filter(r => !has(r, 'diff') && has(r, 'check')),
        missing: list.filter(c => !seen.has(c.id)),
      })
    })().catch(e => { if (alive) setErr(e.message || 'Nie udało się sprawdzić kart.') })
    return () => { alive = false }
  }, [runKey])

  const text = res ? res.diff.map(line).join('\n') : ''
  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied('Skopiowano.') }
    catch { textRef.current?.select(); setCopied('Zaznaczyłem listę. Skopiuj ją ręcznie.') }
  }

  return (
    <main className="shell sim">
      <header className="bar">
        <h1>Statystyki do poprawy na grafikach</h1>
        <button className="ghost" onClick={onBack}>Wróć do biblioteki</button>
      </header>
      <section className="panel">
        <p className="muted small">Porównuje statystyki wpisane w aplikacji z tymi na grafice karty. Niczego nie zmienia. Pierwsza liczba jest na grafice, druga to wartość z bazy.</p>
        {err && <p className="error">{err}</p>}
        {!res && !err && <p role="status">Odczytuję grafiki: {prog[0]} z {prog[1] || '…'}</p>}
        {res && <>
          <p role="status"><b>{res.diff.length ? `Karty do poprawy: ${res.diff.length}` : 'Wszystkie odczytane statystyki się zgadzają.'}</b> <span className="muted">(sprawdzone: {res.total})</span></p>
          {res.offline && <p className="notice">Brak internetu: porównuję dane zapisane na tym urządzeniu.</p>}
        </>}
        <div className="sd-actions">
          {res?.diff.length > 0 && <button onClick={copy}>Kopiuj listę</button>}
          <button className="ghost" disabled={!res && !err} onClick={() => setRunKey(k => k + 1)}>Sprawdź ponownie</button>
          {copied && <span role="status" className="small">{copied}</span>}
        </div>
        {res?.diff.length > 0 && <textarea ref={textRef} className="sd-text" readOnly rows={Math.min(14, res.diff.length + 1)} value={text} aria-label="Lista kart do poprawy" />}
      </section>

      {res?.diff.length > 0 && <section className="panel"><h2>Karty do poprawy</h2><ul className="sd-list">{res.diff.map(r => <Row key={r.card.id} r={r} />)}</ul></section>}
      {res?.check.length > 0 && <section className="panel">
        <h2>Sprawdź wzrokiem ({res.check.length})</h2>
        <p className="muted small">Tu odczyt nie jest pewny, np. przy znaku X. Porównaj pasek z wartością z bazy.</p>
        <ul className="sd-list">{res.check.map(r => <Row key={r.card.id} r={r} />)}</ul>
      </section>}
      {res?.missing.length > 0 && <section className="panel">
        <h2>Bez wczytanej grafiki ({res.missing.length})</h2>
        <p>{res.missing.map(c => `${pad(c.id)} ${c.name || ''}`).join(', ')}</p>
      </section>}
    </main>
  )
}
