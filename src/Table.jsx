import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { ZONES, TYPES } from './cardSpec'
import { pad } from './images'
import { useBackLayer } from './history'

const COLS = [
  ['id', '#', 'num'], ['name', 'Nazwa', 'text'], ['subtitle', 'Tytuł', 'text'],
  ['card_type', 'Typ', 'type'], ['zone', 'Strefa', 'zone'],
  ['atk', 'Atak', 'stat'], ['hp', 'Życie', 'stat'], ['agi', 'Zwinność', 'stat'],
]
const num = v => (/^\d+$/.test(String(v ?? '')) ? Number(v) : null)

function cmp(a, b, key, kind, dir) {
  let x = a[key], y = b[key]
  if (kind === 'stat') { x = num(x); y = num(y) }
  else if (kind === 'type') { x = TYPES[x]?.label || ''; y = TYPES[y]?.label || '' }
  else if (kind === 'zone') { x = x ? ZONES[x].label : ''; y = y ? ZONES[y].label : '' }
  else if (kind === 'text') { x = (x || '').toLowerCase(); y = (y || '').toLowerCase() }
  const empty = v => v === null || v === ''
  if (empty(x) && empty(y)) return a.id - b.id
  if (empty(x)) return 1            // puste zawsze na końcu
  if (empty(y)) return -1
  const r = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'pl')
  return (dir === 'asc' ? r : -r) || a.id - b.id
}

function Cell({ card, col, kind, editable, onCommit }) {
  const raw = card[col]
  const [val, setVal] = useState(null)         // null = nie edytuje
  const shown = kind === 'type' ? TYPES[raw]?.label : kind === 'zone' ? (raw ? ZONES[raw].letter + ' ' + ZONES[raw].label : '')
    : kind === 'num' ? pad(raw) : raw == null || raw === '' ? (kind === 'stat' ? '–' : '') : String(raw)
  if (!editable) return <td className={'c-' + kind}>{shown}</td>
  const commit = async () => {
    const next = val.trim()
    setVal(null)
    if (next === (raw ?? '')) return
    if (kind === 'stat' && next.length > 12) return
    await onCommit(card.id, col, next === '' || (kind === 'stat' && (next === '-' || next === '–')) ? null : next)
  }
  return (
    <td className={'c-' + kind + ' edit'} onClick={() => val === null && setVal(raw ?? '')}>
      {val === null ? shown : (
        <input autoFocus value={val} onChange={e => setVal(e.target.value)} onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setVal(null) } }} />
      )}
    </td>
  )
}

export default function Table({ cards, readOnly = false, online, onSaved, onClose }) {
  useBackLayer(true, onClose)
  const [sort, setSort] = useState({ key: 'id', dir: 'asc', kind: 'num' })
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [zone, setZone] = useState('all')
  const [err, setErr] = useState('')

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && !e.target.matches('input')) onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return cards.filter(c =>
      (type === 'all' || c.card_type === type) && (zone === 'all' || c.zone === zone) &&
      (!t || String(c.id) === t || (c.name || '').toLowerCase().includes(t) || (c.subtitle || '').toLowerCase().includes(t)))
      .sort((a, b) => cmp(a, b, sort.key, sort.kind, sort.dir))
  }, [cards, q, type, zone, sort])

  async function commit(id, col, value) {
    if (readOnly) return
    setErr('')
    const { error } = await supabase.from('cards').update({ [col]: value }).eq('id', id)
    if (error) setErr(`#${pad(id)}: ${error.message}`)
    else onSaved(id, { [col]: value })
  }

  function exportCsv() {
    const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
    const csv = 'numer,nazwa,tytul,typ,strefa,atak,zycie,zwinnosc\n' + rows.map(c =>
      [c.id, esc(c.name), esc(c.subtitle), TYPES[c.card_type]?.label, c.zone ? ZONES[c.zone].label : '', c.atk ?? '-', c.hp ?? '-', c.agi ?? '-'].join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }))
    a.download = 'tabela-kart.csv'; a.click()
  }

  const head = ([key, label, kind]) => (
    <th key={key} className={'c-' + kind} onClick={() => setSort(s => ({ key, kind, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))}
      aria-sort={sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      {label}{sort.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
    </th>
  )

  return (
    <div className="cmp tblwrap" role="dialog" aria-modal="true" aria-label="Widok tabeli">
      <div className="cmpbar">
        <h2>Tabela kart <span className="muted small">({rows.length})</span></h2>
        <div className="inline">
          {!readOnly && <button className="ghost" onClick={exportCsv}>Pobierz CSV</button>}
          <button className="ghost" onClick={onClose}>Zamknij</button>
        </div>
      </div>
      <div className="tblfilters">
        <input type="search" placeholder="Numer, nazwa lub tytuł" value={q} onChange={e => setQ(e.target.value)} aria-label="Szukaj" />
        <select value={type} onChange={e => setType(e.target.value)} aria-label="Typ">
          <option value="all">Wszystkie typy</option>
          {Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
        </select>
        <select value={zone} onChange={e => setZone(e.target.value)} aria-label="Strefa">
          <option value="all">Wszystkie strefy</option>
          {Object.entries(ZONES).map(([k, z]) => <option key={k} value={k}>{z.letter} {z.label}</option>)}
        </select>
      </div>
      <p className="muted small tblhint">
        {readOnly ? 'Kliknij nagłówek kolumny, aby posortować.'
          : online ? 'Kliknij komórkę nazwy, tytułu lub statystyki, aby ją zmienić. Enter zapisuje, Esc anuluje. Pole „-” lub puste oznacza brak wartości.'
          : 'Brak internetu: tabela jest tylko do odczytu.'}
      </p>
      {err && <p className="error small tblhint" role="alert">{err}</p>}
      <div className="tblscroll">
        <table className="tbl">
          <thead><tr>{COLS.map(head)}</tr></thead>
          <tbody>
            {rows.map(c => (
              <tr key={c.id}>
                {COLS.map(([key, , kind]) => (
                  <Cell key={key + c.updated_at + String(c[key])} card={c} col={key} kind={kind}
                    editable={!readOnly && online && (kind === 'stat' || key === 'name' || key === 'subtitle')} onCommit={commit} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="muted">Nic nie pasuje do filtrów.</p>}
      </div>
    </div>
  )
}
