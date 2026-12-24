import { useEffect, useMemo, useRef, useState } from 'react'
import { StatIcon, STAT_META, showStat } from './StatIcons'
import { supabase } from './supabase'
import CardViewer from './CardViewer.jsx'
import Compare from './Compare.jsx'
import Totals from './Totals.jsx'
import Table from './Table.jsx'
import Show from './Show.jsx'
import { useInstall } from './install'
import { useOnline, resolveImages, readCardsCache, writeCardsCache } from './offline'
import { ZONES, TYPES, RANGES, TOTAL_CARDS, specForNumber, colorOf, textColorOf } from './cardSpec'
import { useBackLayer } from './history'
import { useLook, useWide } from './looks/looks'
import LookPicker from './looks/LookPicker.jsx'
import { Peek, MapNav, HeroStage, HomeTiles, Hand, Rows, BottomBar } from './looks/parts.jsx'

const pad = n => String(n).padStart(3, '0')
const ZONE_TYPES = ['item', 'mob']
const SECTION_LABEL = { item: 'Itemy', mob: 'Moby', boss: 'Bossy', ultimate: 'Karty ultimate', character: 'Postacie', coin: 'Monety', fate: 'Karty losu', chalice: 'Kielichy żywiołów' }
const TYPE_LETTER = { boss: 'B', ultimate: 'U', character: 'P', coin: 'M', fate: 'L', chalice: 'K' }

// Oczekiwane liczby kart z rozpiski: { 'alpha|item': 15, ..., 'boss|': 2 }
const EXPECTED = {}
for (const [from, to, type, zone] of RANGES) {
  const key = `${type}|${zone || ''}`
  EXPECTED[key] = (EXPECTED[key] || 0) + (to - from + 1)
}

function ProgressRow({ label, have, total, color }) {
  return (
    <div className="prow">
      <div className="prow-top"><span>{label}</span><span>{have} / {total}</span></div>
      <div className="pbar" aria-hidden="true">
        <div style={{ width: `${total ? (have / total) * 100 : 0}%`, background: color }} />
      </div>
    </div>
  )
}

export default function Library({ session, guest = false, onExit, onAdd, onBackup, onSim, onPanel, onDiff }) {
  const [cards, setCards] = useState(null)
  const [dbError, setDbError] = useState('')
  const [thumbs, setThumbs] = useState({})
  const [query, setQuery] = useState('')
  const [zone, setZone] = useState('all')
  const [type, setType] = useState('all')
  const [onlyMissing, setOnlyMissing] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [stale, setStale] = useState(false)
  const [progressOpen, setProgressOpen] = useState(false)
  const online = useOnline()
  const installer = useInstall()
  const [openId, setOpenId] = useState(null)
  const [sortKey, setSortKey] = useState('num')       // num | atk | hp | agi
  const [sortDir, setSortDir] = useState('desc')
  const [ranges, setRanges] = useState({ atk: ['', ''], hp: ['', ''], agi: ['', ''] })
  const [tableOpen, setTableOpen] = useState(false)
  const [showOpen, setShowOpen] = useState(false)
  const patchCard = (id, patch) => setCards(prev => {
    const next = (prev || []).map(c => (c.id === id ? { ...c, ...patch, updated_at: new Date().toISOString() } : c))
    writeCardsCache(next)
    return next
  })
  const [cmpMode, setCmpMode] = useState(null)   // null | 'compare' | 'sum'
  const [picked, setPicked] = useState([])
  const [showCmp, setShowCmp] = useState(false)
  const look = useLook()
  const wide = useWide()
  const [lookOpen, setLookOpen] = useState(false)
  const [peekId, setPeekId] = useState(null)
  const [home, setHome] = useState(true)          // Kafelki: ekran główny czy lista kart
  const withPeek = wide && ['biblioteka', 'ksiega', 'tabela'].includes(look)
  const onTable = look === 'stol' || look === 'mapa'   // karty bierze się do ręki
  const flyFrom = useRef(null)                     // skąd leci karta do ręki
  const atHome = look === 'kafelki' && home
  const stopPicking = () => { setCmpMode(null); setPicked([]); setShowCmp(false) }
  const startPicking = m => { setPicked([]); setCmpMode(c => (c === m ? null : m)) }
  useEffect(() => { stopPicking() }, [look])
  const togglePick = id => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : cmpMode === 'compare' && p.length >= 2 ? p : [...p, id])

  // Karty: z bazy, a bez sieci (lub przy błędzie sieci) z kopii zapisanej na urządzeniu
  useEffect(() => {
    let settled = false
    const fromDevice = () => {
      const c = readCardsCache()
      if (!c) return false
      setCards(c); setStale(true); setDbError('')
      return true
    }
    if (!navigator.onLine) {
      if (!fromDevice()) setDbError('Brak internetu, a na tym urządzeniu nie ma zapisanych kart. Połącz się z siecią.')
      return
    }
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      if (!fromDevice()) setDbError('Brak odpowiedzi z bazy po 10 sekundach.')
    }, 10000)
    supabase.from('cards').select('*').then(({ data, error }) => {
      clearTimeout(timer)
      if (settled) return
      settled = true
      if (error) { if (!fromDevice()) setDbError(error.message) }
      else if (guest && !data.length) setDbError('Dostęp dla gości nie jest włączony w bazie.')
      else { setDbError(''); setStale(false); setCards(data); writeCardsCache(data) }
    }).catch(() => {
      clearTimeout(timer)
      if (!settled) { settled = true; if (!fromDevice()) setDbError('Nie udało się połączyć z bazą.') }
    })
    return () => { settled = true; clearTimeout(timer) }
  }, [reloadKey])

  // Odświeżanie w tle: zmiany innych adminów pojawiają się bez przeładowania strony
  useEffect(() => {
    if (!online) return
    let timer, alive = true
    const refresh = async () => {
      if (!alive || document.visibilityState === 'hidden') return
      try {
        const { data, error } = await supabase.from('cards').select('*')
        if (!alive || error || !data || (guest && !data.length)) return
        setCards(prev => {
          if (prev && JSON.stringify(prev) === JSON.stringify(data)) return prev
          writeCardsCache(data)
          return data
        })
        setStale(false)
      } catch { /* cicho, następna próba za chwilę */ }
    }
    const soon = () => { clearTimeout(timer); timer = setTimeout(refresh, 400) }
    const channel = supabase.channel('cards-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cards' }, soon)
      .subscribe()
    const poll = setInterval(refresh, 45000)       // zapas, gdy podgląd na żywo jest niedostępny
    document.addEventListener('visibilitychange', soon)
    window.addEventListener('focus', soon)
    return () => {
      alive = false; clearTimeout(timer); clearInterval(poll)
      document.removeEventListener('visibilitychange', soon)
      window.removeEventListener('focus', soon)
      supabase.removeChannel(channel)
    }
  }, [online])

  useEffect(() => {
    if (!progressOpen) return
    const onKey = e => { if (e.key === 'Escape') setProgressOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [progressOpen])

  useBackLayer(progressOpen, () => setProgressOpen(false))
  useBackLayer(openId != null, () => setOpenId(null))

  // Po powrocie sieci pobierz aktualne dane
  useEffect(() => { if (online && stale) setReloadKey(k => k + 1) }, [online])


  // Miniatury: z pamięci urządzenia, brakujące dociągane z sieci
  useEffect(() => {
    if (!cards) return
    let cancelled = false
    const items = cards.filter(c => c.thumb_path).map(c => ({ path: c.thumb_path, version: c.updated_at }))
    resolveImages(items, (path, url) => { if (!cancelled) setThumbs(t => ({ ...t, [path]: url })) })
    return () => { cancelled = true }
  }, [cards])

  // Wszystkie miejsca: każdy numer ma rozpiskę, a karta tylko jeśli już wgrana
  const slots = useMemo(() => {
    const byId = new Map((cards || []).map(c => [c.id, c]))
    return Array.from({ length: TOTAL_CARDS }, (_, i) => {
      const id = i + 1
      const card = byId.get(id)
      const spec = specForNumber(id)
      return {
        id, card,
        type: card?.card_type || spec?.type,
        zone: card ? card.zone : spec?.zone,
      }
    })
  }, [cards])

  const counts = useMemo(() => {
    const c = {}
    for (const s of slots) if (s.card) {
      const key = `${s.type}|${s.zone || ''}`
      c[key] = (c[key] || 0) + 1
    }
    return c
  }, [slots])

  const have = slots.filter(s => s.card).length
  const zoneDisabled = type !== 'all' && !ZONE_TYPES.includes(type)

  const visible = slots.filter(s => {
    if (onlyMissing && s.card) return false
    if (type !== 'all' && s.type !== type) return false
    if (!zoneDisabled && zone !== 'all' && s.zone !== zone) return false
    for (const k of ['atk', 'hp', 'agi']) {
      const [lo, hi] = ranges[k]
      if (lo === '' && hi === '') continue
      const v = /^\d+$/.test(String(s.card?.[k] ?? '')) ? Number(s.card[k]) : null
      if (v === null || (lo !== '' && v < Number(lo)) || (hi !== '' && v > Number(hi))) return false
    }
    const q = query.trim().toLowerCase()
    if (q) {
      if (/^\d+$/.test(q)) return s.id === Number(q)
      return (s.card?.name || '').toLowerCase().includes(q)
    }
    return true
  })

  const sorting = sortKey !== 'num'
  const sortedFlat = useMemo(() => {
    if (!sorting) return []
    const val = x => (/^\d+$/.test(String(x.card?.[sortKey] ?? '')) ? Number(x.card[sortKey]) : null)
    return visible.filter(x => x.card).sort((a, b) => {
      const x = val(a), y = val(b)
      if (x === null && y === null) return a.id - b.id
      if (x === null) return 1
      if (y === null) return -1
      return (sortDir === 'asc' ? x - y : y - x) || a.id - b.id
    })
  }, [visible, sortKey, sortDir, sorting])
  const showList = (sorting ? sortedFlat : visible.filter(x => x.card)).map(x => x.card)
  const statFilterOn = sorting || Object.values(ranges).some(r => r[0] !== '' || r[1] !== '')
  const resetStats = () => { setSortKey('num'); setSortDir('desc'); setRanges({ atk: ['', ''], hp: ['', ''], agi: ['', ''] }) }

  // Sekcje w kolejności z rozpiski; puste (po filtrach) są ukryte
  const sections = RANGES.map(([from, to, t, z]) => {
    const inRange = x => x.id >= from && x.id <= to
    return { from, type: t, zone: z, items: visible.filter(inRange),
      total: to - from + 1, have: slots.filter(x => inRange(x) && x.card).length }
  }).filter(g => g.items.length)

  const zoneTotals = {}
  for (const [from, to, , z] of RANGES) if (z) {
    const t = zoneTotals[z] || (zoneTotals[z] = { have: 0, total: 0 })
    t.total += to - from + 1
    t.have += slots.filter(x => x.id >= from && x.id <= to && x.card).length
  }

  // Kliknięcie karty zależy od wyglądu: podgląd obok, do ręki albo od razu pełna karta
  const hit = (id, el) => {
    if (onTable) {
      flyFrom.current = el ? { id, rect: el.getBoundingClientRect() } : null
      setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]))
    }
    else if (cmpMode) togglePick(id)
    else if (withPeek) setPeekId(id)
    else setOpenId(id)
  }
  const peekSlot = slots[(peekId ?? 0) - 1]?.card ? slots[peekId - 1] : visible.find(x => x.card)
  const sortBy = k => {
    if (k === 'num') { setSortKey('num'); return }
    if (sortKey === k) setSortDir(d => (d === 'desc' ? 'asc' : 'desc'))
    else { setSortKey(k); setSortDir('desc') }
  }

  const renderTile = s => (
    <li key={s.id} className={'tile' + (s.card ? ' open' : ' missing') + (picked.includes(s.id) ? ' picked' : '') + (withPeek && peekSlot?.id === s.id ? ' cur' : '')}
      style={{ '--c': colorOf(s.type, s.zone, s.card?.accent), '--t': textColorOf(s.type, s.zone, s.card?.accent) }}
      {...(s.card ? { tabIndex: 0, role: 'button', 'aria-label': `${onTable ? 'Weź do ręki' : 'Otwórz'} kartę ${s.id}`,
        'aria-pressed': cmpMode || onTable ? picked.includes(s.id) : undefined,
        onClick: e => hit(s.id, e.currentTarget.querySelector('.thumb')),
        onKeyDown: e => { if (e.key === 'Enter' && e.target === e.currentTarget) hit(s.id, e.currentTarget.querySelector('.thumb')) } } : {})}>
      <div className="tname" title={[s.card?.name, s.card?.subtitle].filter(Boolean).join(', ')}>
        <span>{s.card?.name || '\u00a0'}</span>
        {s.card?.subtitle && <small>{s.card.subtitle}</small>}
      </div>
      <div className="thumb">
        {s.card && thumbs[s.card.thumb_path]
          ? <img src={thumbs[s.card.thumb_path]} alt={`Karta ${s.id}`} loading="lazy" />
          : <span className="ph">{s.card ? '…' : 'brak'}</span>}
        {look === 'mapa' && s.card && (
          <button className="tzoom" title="Otwórz kartę" aria-label={`Otwórz kartę ${s.card.name || s.id}`}
            onClick={e => { e.stopPropagation(); setOpenId(s.id) }}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6" /></svg>
          </button>
        )}
      </div>
      <div className="meta">
        <b>#{pad(s.id)}</b>
        {s.card && ('atk' in s.card) && [s.card.atk, s.card.hp, s.card.agi].some(v => v != null) && (
          <span className="tstats" aria-label="Statystyki">
            {STAT_META.map(([k, l, col]) => (
              <span key={k} className="tstat" title={l} style={{ '--sc': col }}>
                <StatIcon k={k} /><b>{showStat(s.card[k])}</b>
              </span>
            ))}
          </span>
        )}
        {s.zone && <span className="tag" title={`Strefa ${ZONES[s.zone].label}`} aria-label={`Strefa ${ZONES[s.zone].label}`}>{ZONES[s.zone].letter}</span>}
      </div>
    </li>
  )

  return (
    <main className={'shell lib' + (onTable && picked.length ? ' hashand' : '')}>
      <header className="bar">
        <h1>The Call of Primeval</h1>
        {look === 'kafelki' && !home && <button className="ghost" onClick={() => setHome(true)}>Ekran główny</button>}
        <div className="who">
          <span className="muted">{guest ? 'Gość' : session.user.email}</span>
          <button className="ghost iconbtn" onClick={() => (guest ? onExit() : supabase.auth.signOut())}
            aria-label={guest ? 'Wyjdź do logowania' : 'Wyloguj'} title={guest ? 'Wyjdź do logowania' : 'Wyloguj'}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
          {look !== 'klasyczny' && look !== 'telefon' && <button className="ghost topmenu" onClick={() => setProgressOpen(true)}
            aria-expanded={progressOpen} aria-controls="progress-drawer">Menu</button>}
        </div>
      </header>

      {(!online || stale) && cards && (
        <p className="notice" role="status">
          Tryb offline: widzisz karty zapisane na tym urządzeniu.{guest ? '' : ' Dodawanie i edycja wrócą po połączeniu z internetem.'}
        </p>
      )}
      {dbError && <p className="error">{dbError}</p>}
      {!cards && !dbError && <p className="muted">Wczytywanie kart…</p>}

      {cards && (
        <>
          {have === 0 && (
            <section className="panel empty">
              <h2>Brak kart</h2>
              <p className="muted">
                Baza jest pusta. Poniżej widać wszystkie {TOTAL_CARDS} miejsca z rozpiski;
                kolejny krok to dodawanie kart.
              </p>
            </section>
          )}


          {look === 'mapa' && <MapNav zone={zoneDisabled ? 'all' : zone} totals={zoneTotals}
            onZone={z => { if (zoneDisabled) setType('all'); setZone(z) }} />}
          {look === 'bohater' && <HeroStage slots={slots} thumbs={thumbs} onOpen={setOpenId} />}
          {atHome && <HomeTiles slots={slots} thumbs={thumbs} items={[
            { label: 'Karty', hint: `${have} z ${TOTAL_CARDS} w bazie`, size: 'big', cards: [1, 96, 92], on: () => { setType('all'); setZone('all'); setHome(false) } },
            { label: 'Panel gracza', hint: 'Zestaw, walka i ręczne rzuty', size: 'wide', cards: [5, 4], on: onPanel },
            { label: 'Porównaj', hint: 'Dwie karty obok siebie', cards: [2], on: () => { setHome(false); setPicked([]); setCmpMode('compare') } },
            { label: 'Policz statystyki', hint: 'Suma dowolnych kart', cards: [79], on: () => { setHome(false); setPicked([]); setCmpMode('sum') } },
            !guest && { label: 'Symulacja', hint: 'Rozgrywka i zasady', size: 'wide', cards: [94, 95], on: onSim },
            { label: 'Tabela', hint: 'Wszystkie statystyki', on: () => setTableOpen(true) },
            { label: 'Pokaz kart', hint: 'Na cały ekran', on: () => setShowOpen(true), disabled: !showList.length },
          ]} />}

          <div className={'body' + (atHome ? ' hidden' : '')}>
          <section className="filters">
            <input type="search" placeholder="Numer lub nazwa karty" value={query}
              onChange={e => setQuery(e.target.value)} aria-label="Szukaj karty" />
            <div className="chiprow" role="group" aria-label="Rodzaj">
              {[['all', 'Wszystkie'], ...Object.entries(TYPES).map(([k, t]) => [k, t.label])].map(([k, l]) => (
                <button key={k} className={'chip' + (type === k ? ' on' : '')}
                  onClick={() => setType(k)}>{l}</button>
              ))}
            </div>
            <div className="chiprow" role="group" aria-label="Strefa">
              {[['all', 'Wszystkie strefy'], ...Object.entries(ZONES).map(([k, z]) => [k, z.label])].map(([k, l]) => (
                <button key={k} disabled={zoneDisabled}
                  className={'chip' + (!zoneDisabled && zone === k ? ' on' : '')}
                  style={k !== 'all' ? { '--c': ZONES[k].color } : undefined}
                  onClick={() => setZone(k)}>{l}</button>
              ))}
            </div>
            <div className="filterrow">
              <label className="check">
                <input type="checkbox" checked={onlyMissing}
                  onChange={e => setOnlyMissing(e.target.checked)} />
                Tylko brakujące
              </label>
              <div className="chiprow cmpchips">
                <button className={'chip' + (cmpMode === 'compare' ? ' on' : '')}
                  onClick={() => startPicking('compare')}>Porównaj 2 karty</button>
                <button className={'chip' + (cmpMode === 'sum' ? ' on' : '')}
                  onClick={() => startPicking('sum')}>Policz statystyki</button>
              </div>
            </div>
            <details className="statfilter" open={statFilterOn}>
              <summary>Sortowanie i filtr statystyk{statFilterOn ? ' (aktywne)' : ''}</summary>
              <div className="sfgrid">
                <label>Sortuj po
                  <select value={sortKey} onChange={e => setSortKey(e.target.value)}>
                    <option value="num">Numerze (domyślnie)</option>
                    <option value="atk">Ataku</option>
                    <option value="hp">Życiu</option>
                    <option value="agi">Zwinności</option>
                  </select>
                </label>
                <label>Kolejność
                  <select value={sortDir} onChange={e => setSortDir(e.target.value)} disabled={!sorting}>
                    <option value="desc">Od największej</option>
                    <option value="asc">Od najmniejszej</option>
                  </select>
                </label>
                {[['atk', 'Atak'], ['hp', 'Życie'], ['agi', 'Zwinność']].map(([k, l]) => (
                  <div key={k} className="sfrange">
                    <span>{l}</span>
                    <input inputMode="numeric" placeholder="od" value={ranges[k][0]} aria-label={`${l} od`}
                      onChange={e => setRanges(r => ({ ...r, [k]: [e.target.value.replace(/\D/g, ''), r[k][1]] }))} />
                    <input inputMode="numeric" placeholder="do" value={ranges[k][1]} aria-label={`${l} do`}
                      onChange={e => setRanges(r => ({ ...r, [k]: [r[k][0], e.target.value.replace(/\D/g, '')] }))} />
                  </div>
                ))}
              </div>
              {statFilterOn && <button className="ghost" onClick={resetStats}>Wyczyść sortowanie i zakresy</button>}
            </details>
          </section>

          <div className="content">
          <p className="muted small">Pokazano {visible.length} z {TOTAL_CARDS}</p>

          {visible.length === 0 || (sorting && sortedFlat.length === 0)
            ? <p className="muted">Nic nie pasuje do filtrów.</p>
            : look === 'tabela'
            ? <Rows list={sorting ? sortedFlat : visible} thumbs={thumbs} current={withPeek ? peekSlot?.id : null}
                picked={picked} onPick={hit} sortKey={sortKey} sortDir={sortDir} onSort={sortBy} />
            : sorting
            ? (
              <section className="group" style={{ '--c': 'var(--accent)', '--t': 'var(--accent)' }}>
                <h2 className="zonehead">
                  Posortowane: {{ atk: 'atak', hp: 'życie', agi: 'zwinność' }[sortKey]} {sortDir === 'desc' ? '↓' : '↑'}
                  <span>{sortedFlat.length} kart</span>
                </h2>
                <ul className="grid">{sortedFlat.map(renderTile)}</ul>
              </section>
            )
            : look === 'kolumny'
            ? (
              <div className="lanes">
                {[...Object.keys(ZONES).map(z => [z, `${ZONES[z].letter} ${ZONES[z].label}`, ZONES[z].color, g => g.zone === z]),
                  ['inne', 'Postacie i reszta', 'var(--accent)', g => !g.zone]].map(([k, label, color, test]) => {
                  const gs = sections.filter(test)
                  return gs.length > 0 && (
                    <section key={k} className="lane" style={{ '--c': color }} aria-label={label}>
                      <h2>{label}<span>{gs.reduce((a, g) => a + g.items.length, 0)}</span></h2>
                      <div className="lanebody">
                        {gs.map(g => <div key={g.from}><h3>{SECTION_LABEL[g.type]}</h3><ul className="grid">{g.items.map(renderTile)}</ul></div>)}
                      </div>
                    </section>
                  )
                })}
              </div>
            )
            : sections.map((g, i) => {
                const newZone = g.zone && g.zone !== sections[i - 1]?.zone
                const c = colorOf(g.type, g.zone)
                return (
                  <section key={g.from} className="group" style={{ '--c': c, '--t': textColorOf(g.type, g.zone) }}>
                    {newZone && (
                      <h2 className="zonehead">
                        {ZONES[g.zone].letter} Strefa {ZONES[g.zone].label}
                        <span>{zoneTotals[g.zone].have} / {zoneTotals[g.zone].total}</span>
                      </h2>
                    )}
                    {g.zone
                      ? <h3 className="subhead">{SECTION_LABEL[g.type]}<span>{g.have} / {g.total}</span></h3>
                      : <h2 className="zonehead">{SECTION_LABEL[g.type]}<span>{g.have} / {g.total}</span></h2>}
                    {look === 'mapa' && g.type === 'character' && g.items.some(x => x.card)
                      ? <HeroStage slots={g.items} thumbs={thumbs} onOpen={setOpenId} onTake={hit} picked={picked} />
                      : <ul className="grid">{g.items.map(renderTile)}</ul>}
                  </section>
                )
              })}
          </div>
          {withPeek && <Peek slot={peekSlot} thumbs={thumbs} onOpen={setOpenId} />}
          </div>
          {onTable && <Hand slots={slots} picked={picked} flyFrom={flyFrom} thumbs={thumbs} onOpen={setOpenId}
            onDrop={id => setPicked(p => p.filter(x => x !== id))} onClear={() => setPicked([])}
            onCompare={() => { setCmpMode('compare'); setShowCmp(true) }} onSum={() => { setCmpMode('sum'); setShowCmp(true) }} />}
          {look === 'telefon' && <BottomBar items={[
            ['cards', 'Karty', () => { stopPicking(); window.scrollTo({ top: 0, behavior: 'smooth' }) }, !cmpMode],
            ['fight', 'Walka', onPanel],
            ['cmp', 'Porównaj', () => startPicking('compare'), cmpMode === 'compare'],
            ['look', 'Wygląd', () => setLookOpen(true)],
            ['more', 'Więcej', () => setProgressOpen(true)],
          ]} />}
        </>
      )}

          {progressOpen && <div className="scrim" onClick={() => setProgressOpen(false)} />}
          <aside id="progress-drawer" className={'drawer' + (progressOpen ? ' open' : '')}
            aria-label="Menu">
            <div className="drawer-head">
              <h2>Menu</h2>
              <button className="ghost" onClick={() => setProgressOpen(false)}>Zamknij</button>
            </div>
            <nav className="drawer-actions" aria-label="Akcje">
              {!guest && <button onClick={onAdd} disabled={!online}>Dodaj karty</button>}
              <button className="ghost" onClick={() => { setProgressOpen(false); setTimeout(() => setLookOpen(true), 200) }}>Wygląd aplikacji</button>
              <button className="ghost" disabled={!cards?.length} onClick={() => { setProgressOpen(false); setTimeout(() => setTableOpen(true), 200) }}>Widok tabeli</button>
              <button className="ghost" disabled={!showList.length} onClick={() => { setProgressOpen(false); setTimeout(() => setShowOpen(true), 200) }}>Pokaz kart{statFilterOn || query || type !== 'all' || zone !== 'all' ? ' (widoczne)' : ''}</button>
              {!guest && <button className="ghost" onClick={onSim}>Symulacja rozgrywki</button>}
              <button className="ghost" onClick={onPanel}>Panel gracza</button>
              {!guest && <button className="ghost" onClick={onDiff}>Statystyki do poprawy na grafikach</button>}
              {!guest && <button className="ghost" onClick={onBackup}>Kopia i offline</button>}
              {installer.state === 'prompt' && (
                <button className="ghost" onClick={installer.install}>Zainstaluj aplikację</button>
              )}
              {!guest && !online && <p className="notice">Dodawanie wymaga internetu.</p>}
            </nav>
            {cards && (
              <>
                <h3 className="drawer-sub">Postęp</h3>
            <div className="drawer-total">
              <strong>{have} / {TOTAL_CARDS}</strong>
              <div className="pbar big" aria-hidden="true">
                <div style={{ width: `${(have / TOTAL_CARDS) * 100}%`, background: 'var(--accent)' }} />
              </div>
            </div>
            <div className="drawer-body">
              <div className="pgroup" style={{ '--c': colorOf('character') }}>
                <ProgressRow label="Postacie" have={counts['character|'] || 0}
                  total={EXPECTED['character|']} color={colorOf('character')} />
              </div>
              {Object.entries(ZONES).map(([k, z]) => (
                <div key={k} className="pgroup" style={{ '--c': z.color }}>
                  <h3>{z.letter} Strefa {z.label}</h3>
                  <ProgressRow label="Itemy" have={counts[`item|${k}`] || 0}
                    total={EXPECTED[`item|${k}`]} color={z.color} />
                  <ProgressRow label="Moby" have={counts[`mob|${k}`] || 0}
                    total={EXPECTED[`mob|${k}`]} color={z.color} />
                </div>
              ))}
              {['boss', 'ultimate', 'coin', 'fate', 'chalice'].map(t => (
                <div key={t} className="pgroup" style={{ '--c': colorOf(t) }}>
                  <ProgressRow label={SECTION_LABEL[t]}
                    have={counts[`${t}|`] || 0} total={EXPECTED[`${t}|`]} color={colorOf(t)} />
                </div>
              ))}
            </div>
              </>
            )}
          </aside>
          <div className="lefttabs">
            <button className={'lefttab' + (cmpMode === 'compare' ? ' on' : '')} onClick={() => startPicking('compare')}>Porównaj 2 karty</button>
            <button className={'lefttab' + (cmpMode === 'sum' ? ' on' : '')} onClick={() => startPicking('sum')}>Policz statystyki</button>
          </div>
          <button className="progtab" onClick={() => setProgressOpen(true)}
            aria-expanded={progressOpen} aria-controls="progress-drawer">
            <span>Menu</span>
          </button>

        {cmpMode && !onTable && (
          <div className="cmpfloat" role="status">
            <span>
              {cmpMode === 'compare'
                ? `Wybrano ${picked.length} z 2${picked.length < 2 ? ' (wybierz 2 karty)' : ''}`
                : `Wybrano ${picked.length} ${picked.length === 1 ? 'kartę' : 'kart'}`}
            </span>
            {cmpMode === 'sum' && (
              <button className="ghost" onClick={() => setPicked(visible.filter(x => x.card).map(x => x.id))}>Zaznacz widoczne</button>
            )}
            <button disabled={cmpMode === 'compare' ? picked.length !== 2 : picked.length < 1}
              onClick={() => setShowCmp(true)}>{cmpMode === 'compare' ? 'Porównaj' : 'Policz'}</button>
            <button className="ghost" onClick={stopPicking}>Anuluj</button>
          </div>
        )}
        {showCmp && cmpMode === 'compare' && (
          <Compare cards={picked.map(id => cards.find(c => c.id === id)).filter(Boolean)}
            thumbs={thumbs} onClose={() => setShowCmp(false)} />
        )}
        {showCmp && cmpMode === 'sum' && (
          <Totals cards={picked.map(id => cards.find(c => c.id === id)).filter(Boolean)}
            thumbs={thumbs} onRemove={id => setPicked(p => p.filter(x => x !== id))}
            onClose={() => setShowCmp(false)} />
        )}
      {lookOpen && <LookPicker onClose={() => setLookOpen(false)} />}
      {tableOpen && <Table cards={cards || []} readOnly={guest} online={online && !stale} onSaved={patchCard} onClose={() => setTableOpen(false)} />}
      {showOpen && <Show cards={showList} thumbs={thumbs} onClose={() => setShowOpen(false)} />}
      {openId != null && (() => {
        const withCards = visible.filter(x => x.card)
        const list = withCards.some(x => x.id === openId)
          ? withCards : slots.filter(x => x.id === openId && x.card)
        return (
          <CardViewer readOnly={guest} list={list} openId={openId} thumbs={thumbs} online={online}
            existingIds={new Set(slots.filter(x => x.card).map(x => x.id))}
            onNavigate={setOpenId} onClose={() => setOpenId(null)}
            onChanged={next => { setReloadKey(k => k + 1); setOpenId(next) }} />
        )
      })()}
    </main>
  )
}
