import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { SKILLS } from './rules'
import { panelFight, rng, ZONE_LABEL, ULT_NAMES } from './sim/engine'

// Panel gracza: postać + ekwipunek + przeciwnik → jedna walka krok po kroku albo tysiące walk.
const ITEM_RANGES = [[6, 20], [35, 46], [57, 65], [75, 82], [89, 91]]
const MOB_RANGES = [[21, 34], [47, 56], [66, 74], [83, 88], [92, 95]]
const MANA0 = [1, 3, 5, 7, 8]
const range = ([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const num = v => { const n = parseInt(String(v ?? '').replace('+', ''), 10); return Number.isFinite(n) ? n : 0 }
const STORE = 'primeval-panel-v1'
const RUNS = [1000, 10000, 100000]
const DEFAULT = { cid: 1, items: [], ult: [], multi: null, coins: 30, zone: 0, opp: 21, second: false, hpMinus: false, manaPlus: false }

function loadSetup() {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(STORE) || '{}') } } catch { return DEFAULT }
}
function loadCards() {
  try { return JSON.parse(localStorage.getItem('primeval-cards-v1') || 'null') } catch { return null }
}

export default function PlayerPanel({ onBack }) {
  const [cards, setCards] = useState(null)
  const [err, setErr] = useState('')
  const [s, setS] = useState(loadSetup)
  const [one, setOne] = useState(null)
  const [many, setMany] = useState(null)
  const [runs, setRuns] = useState(10000)
  const [busy, setBusy] = useState(false)
  const [pickZone, setPickZone] = useState(0)

  useEffect(() => { window.scrollTo(0, 0) }, [])
  useEffect(() => {
    let alive = true
    supabase.from('cards').select('id,name,atk,hp,agi').then(({ data, error }) => {
      const list = !error && data?.length ? data : loadCards()
      if (!alive) return
      if (!list?.length) return setErr('Brak danych kart. Otwórz najpierw bibliotekę z internetem.')
      setCards(Object.fromEntries(list.map(c => [c.id, { name: c.name, atk: c.atk, hp: c.hp, agi: c.agi }])))
    })
    return () => { alive = false }
  }, [])
  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(s)) } catch {} }, [s])

  const set = patch => { setS(o => ({ ...o, ...patch })); setOne(null); setMany(null) }
  const name = id => cards?.[id]?.name || `#${id}`
  const lim = s.ult.includes(101) ? 6 : 5
  const boss = s.opp === 'bosses' || s.opp === 96 || s.opp === 97

  const stats = useMemo(() => {
    if (!cards?.[s.cid]) return null
    const f = i => (i === s.multi && s.ult.includes(102) ? 4 : 1)
    const add = k => s.items.reduce((t, i) => t + num(cards[i]?.[k]) * f(i), 0)
    const c = cards[s.cid]
    return { atk: num(c.atk) + add('atk'), hp: num(c.hp) + add('hp'), agi: s.cid === 4 ? `+1 (${1 + add('agi')} z itemami)` : num(c.agi) + add('agi') }
  }, [cards, s])

  const oppStats = id => {
    if (id === 70) return 'kopiuje gracza: atak, 2× życie, zwinność'
    const c = cards?.[id]
    return c ? `atak ${c.atk} · życie ${c.hp} · zwinność ${c.agi}` : ''
  }

  const setup = () => ({ ...s, multi: s.ult.includes(102) ? s.multi : null, coins: s.cid === 3 ? Math.min(60, Math.max(0, +s.coins || 0)) : 2 })

  function runOne() {
    try { setOne(panelFight(cards, setup(), rng(Math.floor(Math.random() * 1e9)), true)); setErr('') }
    catch (e) { setErr('Błąd walki: ' + e.message) }
  }
  function runMany() {
    setBusy(true); setMany(null)
    setTimeout(() => {
      try {
        const R = rng(Math.floor(Math.random() * 1e9)), st = setup()
        let wins = 0, first = 0, turnsW = 0, hpW = 0
        const skill = [0, 0, 0, 0, 0, 0], lens = {}
        for (let i = 0; i < runs; i++) {
          const r = panelFight(cards, st, R)
          const f0 = r.fights[0]
          if (f0.won) first++
          for (const f of r.fights) for (const k of f.used) skill[k]++
          const t = r.fights.reduce((a, f) => a + f.turns, 0)
          if (r.won) { wins++; turnsW += t; hpW += r.fights.at(-1).hp; lens[t] = (lens[t] || 0) + 1 }
        }
        setMany({ n: runs, wins, first, turnsW, hpW, skill, lens, bosses: s.opp === 'bosses' })
      } catch (e) { setErr('Błąd symulacji: ' + e.message) }
      setBusy(false)
    }, 30)
  }

  if (!cards) return (
    <main className="shell sim"><header className="bar"><h1>Panel gracza</h1><button className="ghost" onClick={onBack}>Wróć do biblioteki</button></header>
      <section className="panel"><p className="muted">{err || 'Wczytuję karty…'}</p></section></main>
  )

  const skills = SKILLS.find(x => x.card === s.cid)?.skills || []
  const unlocked = boss ? 5 : s.zone + 1
  const mana = (boss ? MANA0[4] : MANA0[s.zone]) + (s.manaPlus ? 1 : 0)

  return (
    <main className="shell sim panelg">
      <header className="bar">
        <h1>Panel gracza</h1>
        <button className="ghost" onClick={onBack}>Wróć do biblioteki</button>
      </header>

      <section className="panel">
        <h2>Postać</h2>
        <div className="pg-chars">
          {[1, 2, 3, 4, 5].map(c => (
            <button key={c} className={s.cid === c ? '' : 'ghost'} aria-pressed={s.cid === c} onClick={() => set({ cid: c })}>{name(c)}</button>
          ))}
        </div>
        {stats && <p className="pg-stats">
          <span>⚔ Atak <b>{stats.atk}</b></span><span>❤ Życie <b>{stats.hp}</b></span><span>👢 Zwinność <b>{stats.agi}</b></span>
          <span className="muted small">(z itemami; bazowo {cards[s.cid].atk} / {cards[s.cid].hp} / {cards[s.cid].agi})</span>
        </p>}
        {s.cid === 3 && (
          <label className="pg-inline">Monety Ulrycha (liczy się najwyżej 30)
            <input type="number" min="0" max="60" value={s.coins} onChange={e => set({ coins: e.target.value })} />
          </label>
        )}
      </section>

      <section className="panel">
        <h2>Itemy ({s.items.length}/{lim})</h2>
        {s.items.length > 0 && (
          <ul className="pg-items">
            {s.items.map(i => (
              <li key={i}>
                <span><b>{String(i).padStart(3, '0')} {name(i)}</b> <span className="muted small">{cards[i]?.atk} / {cards[i]?.hp} / {cards[i]?.agi}</span></span>
                {s.ult.includes(102) && (
                  <label className="check small"><input type="radio" name="multi" checked={s.multi === i} onChange={() => set({ multi: i })} /> ×4</label>
                )}
                <button className="ghost small" onClick={() => set({ items: s.items.filter(x => x !== i), multi: s.multi === i ? null : s.multi })} aria-label={`Usuń ${name(i)}`}>Usuń</button>
              </li>
            ))}
          </ul>
        )}
        {s.items.length < lim ? (
          <div className="pg-add">
            <select value={pickZone} onChange={e => setPickZone(+e.target.value)} aria-label="Strefa itemu">
              {ZONE_LABEL.map((z, i) => <option key={z} value={i}>{z}</option>)}
            </select>
            <div className="pg-grid">
              {range(ITEM_RANGES[pickZone]).filter(i => cards[i]).map(i => (
                <button key={i} className="ghost pg-item" disabled={s.items.includes(i)} onClick={() => set({ items: [...s.items, i] })}>
                  <b>{name(i)}</b><span className="muted small">⚔ {cards[i].atk} · ❤ {cards[i].hp} · 👢 {cards[i].agi}</span>
                </button>
              ))}
            </div>
          </div>
        ) : <p className="muted small">Wszystkie miejsca zajęte. Usuń item, żeby dodać inny.</p>}
        {s.items.length > 0 && <button className="ghost small" onClick={() => set({ items: [], multi: null })}>Wyczyść itemy</button>}
      </section>

      <section className="panel">
        <h2>Karty ultimate</h2>
        <div className="pg-ults">
          {Object.entries(ULT_NAMES).map(([u, n]) => {
            const id = +u, on = s.ult.includes(id)
            return (
              <label key={u} className="check">
                <input type="checkbox" checked={on} onChange={() => {
                  const ult = on ? s.ult.filter(x => x !== id) : [...s.ult, id]
                  const items = !ult.includes(101) && s.items.length > 5 ? s.items.slice(0, 5) : s.items
                  set({ ult, items, multi: id === 102 && !on ? (s.multi ?? s.items[0] ?? null) : s.multi })
                }} />
                {String(id).padStart(3, '0')} {n}
              </label>
            )
          })}
        </div>
        <p className="muted small">W walce działają: Wampiryzm, Odbicie z Lustra, Przydatna Torba (6 itemów) i Zaklęcie Mnogości (wybierz item ×4 na liście itemów). Kompas Losu działa tylko na planszy.</p>
      </section>

      <section className="panel">
        <h2>Przeciwnik</h2>
        <div className="pg-opp">
          <label>Strefa
            <select value={boss ? 'boss' : s.zone} onChange={e => {
              const v = e.target.value
              if (v === 'boss') set({ opp: 'bosses' })
              else set({ zone: +v, opp: MOB_RANGES[+v][0] })
            }}>
              {ZONE_LABEL.map((z, i) => <option key={z} value={i}>{z}</option>)}
              <option value="boss">Pole 100 – bossowie</option>
            </select>
          </label>
          <label>Przeciwnik
            <select value={String(s.opp)} onChange={e => { const v = e.target.value; set({ opp: v === 'bosses' ? v : +v }) }}>
              {boss ? <>
                <option value="bosses">097 Serce Zła, potem 096 Prymitywne Zło</option>
                <option value="97">Tylko 097 {name(97)}</option>
                <option value="96">Tylko 096 {name(96)}</option>
              </> : range(MOB_RANGES[s.zone]).filter(m => cards[m]).map(m => (
                <option key={m} value={m}>{String(m).padStart(3, '0')} {name(m)}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="small">
          {s.opp === 'bosses' ? <>{name(97)}: {oppStats(97)}<br />{name(96)}: {oppStats(96)}<br /><span className="muted">Między bossami odnawia się tylko mana, życie przechodzi.</span></> : oppStats(s.opp)}
        </p>
        <p className="muted small">Mana na start: {mana} · odblokowane umiejętności: 1–{unlocked}</p>
        <div className="pg-opts">
          <label className="check"><input type="checkbox" checked={s.second} onChange={e => set({ second: e.target.checked })} /> Zaczyna jako drugi (event 6 lub 14)</label>
          <label className="check"><input type="checkbox" checked={s.hpMinus} onChange={e => set({ hpMinus: e.target.checked })} /> −5 życia na start (event 20)</label>
          <label className="check"><input type="checkbox" checked={s.manaPlus} onChange={e => set({ manaPlus: e.target.checked })} /> +1 mana na start (event 14)</label>
        </div>
      </section>

      <section className="panel">
        <h2>Walka</h2>
        <p className="muted small">Umiejętności wybiera symulator, tak jak w pełnej symulacji gry: tę, która w tej turze daje najwięcej, albo leczenie przy niskim życiu.</p>
        <div className="pg-run">
          <button onClick={runOne}>Rozegraj jedną walkę</button>
          <span className="pg-sep" />
          <select value={runs} onChange={e => setRuns(+e.target.value)} aria-label="Liczba walk">
            {RUNS.map(n => <option key={n} value={n}>{n.toLocaleString('pl-PL')} walk</option>)}
          </select>
          <button className="ghost" onClick={runMany} disabled={busy}>{busy ? 'Liczę…' : 'Policz szansę na wygraną'}</button>
        </div>
        {err && <p className="error small">{err}</p>}

        {many && <ManyResult r={many} skills={skills} name={name} />}
        {one && one.fights.map((f, i) => <FightLog key={i} f={f} cid={s.cid} skills={skills} name={name} />)}
        {one && <p className={'pg-verdict ' + (one.won ? 'win' : 'lose')}>{one.won ? `Wygrana: ${name(s.cid)} kończy walkę z ${Math.round(one.fights.at(-1).hp)} życia.` : `Przegrana: ${name(s.cid)} traci żeton życia.`}</p>}
      </section>
    </main>
  )
}

function ManyResult({ r, skills, name }) {
  const pct = x => (x * 100).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + '%'
  const lens = Object.entries(r.lens).map(([t, c]) => [+t, c]).sort((a, b) => a[0] - b[0])
  const maxC = Math.max(1, ...lens.map(l => l[1]))
  return (
    <div className="pg-many">
      <div className="kpis">
        <div className="kpi"><b>{pct(r.wins / r.n)}</b><span>szansa na wygraną</span></div>
        {r.bosses && <div className="kpi"><b>{pct(r.first / r.n)}</b><span>pokonuje {name(97)}</span></div>}
        <div className="kpi"><b>{r.wins ? (r.turnsW / r.wins).toFixed(1) : '–'}</b><span>średnio tur do wygranej</span></div>
        <div className="kpi"><b>{r.wins ? Math.round(r.hpW / r.wins) : '–'}</b><span>średnio życia po wygranej</span></div>
      </div>
      <h3>Jak często używa umiejętności</h3>
      <ul className="pg-skillbars">
        {skills.map((k, i) => (
          <li key={i}><span>{i + 1}. {k.n}</span><span className="pg-bar"><i style={{ width: pct(Math.min(1, r.skill[i + 1] / r.n)) }} /></span><span className="small">{pct(r.skill[i + 1] / r.n)} walk</span></li>
        ))}
      </ul>
      {lens.length > 0 && <>
        <h3>Długość wygranych walk</h3>
        <div className="pg-hist" role="img" aria-label="Rozkład liczby tur w wygranych walkach">
          {lens.map(([t, c]) => (
            <div key={t} title={`${t} tur: ${c} walk`}><i style={{ height: `${(c / maxC) * 100}%` }} /><span>{t}</span></div>
          ))}
        </div>
      </>}
      <p className="muted small">{r.n.toLocaleString('pl-PL')} walk z tym samym ustawieniem.</p>
    </div>
  )
}

function FightLog({ f, cid, skills, name }) {
  const me = name(cid), opp = name(f.m)
  const st = f.log[0]
  const rows = f.log.slice(1, -1)
  const R = n => Math.max(0, Math.round(n))
  const desc = e => {
    if (e.s === 'm') {
      if (e.a === 'dodge') return ['Atak przeciwnika', 'unik – atak chybia', '']
      let note = ''
      if (e.armor) note = `Hartowana Zbroja: X = ${st.matk} − ${e.rolls.join(' × ')} = ${e.X}` + (e.X < 0 ? `, przeciwnik rani się o ${-e.X}` : '')
      if (e.half) note += (note ? '; ' : '') + 'obrażenia o połowę (Lwie Serce)'
      return ['Atak przeciwnika', note, e.dmg ? `−${e.dmg} życia gracza` : '0']
    }
    if (e.a === 'dbl') return ['Podwójny zwykły atak', 'zwinność 2× większa', `${e.dmg} obrażeń` + (e.heal ? `, +${e.heal} życia` : '')]
    if (e.a === 'basic') return ['Zwykły atak', e.dodge ? 'podczas uniku tylko zwykłe ataki' : '', `${e.dmg} obrażeń` + (e.heal ? `, +${e.heal} życia` : '')]
    const k = skills[e.k - 1]
    const notes = [e.rolls.length ? `K6: ${e.rolls.join(', ')}` : '']
    if (cid === 1 && e.k === 5) notes.push(`bonus zwinności +${e.fury}`)
    if (cid === 4 && e.k === 4) notes.push(e.dodge ? 'unik przed 2 atakami' : 'życie podwojone')
    if (cid === 5 && e.k === 2) notes.push('zbroja na następny atak')
    if (cid === 5 && e.k === 1 && e.half) notes.push('następny atak przeciwnika o połowę')
    if (cid === 3 && e.k === 3) notes.push(e.rolls[0] % 2 ? 'nagroda pieniężna ×0' : 'nagroda pieniężna ×2')
    const eff = [e.dmg ? `${e.dmg} obrażeń` : '', e.heal > 0 ? `+${e.heal} życia` : ''].filter(Boolean).join(', ') || '0'
    return [`${k?.n || 'Umiejętność ' + e.k} (${e.k} many)`, notes.filter(Boolean).join('; '), eff]
  }
  return (
    <div className="pg-fight">
      <h3>{me} kontra {opp}</h3>
      <p className="small muted">
        Na start: {me} atak {st.DPS}, życie {st.hp0}, zwinność {st.PR} · {opp} atak {st.matk}, życie {st.mhp0}, zwinność {st.magi}.{' '}
        {st.first ? `${me} atakuje pierwszy.` : `${opp} atakuje pierwszy.`}{st.dbl ? ' Podwójny atak na start.' : ''}
      </p>
      <div className="tblscroll"><table className="tbl pg-log">
        <thead><tr><th>Tura</th><th>Kto</th><th>Akcja</th><th>Szczegóły</th><th>Efekt</th><th>Życie {me}</th><th>Życie {opp}</th><th>Mana</th></tr></thead>
        <tbody>{rows.map((e, i) => {
          const [a, d, ef] = desc(e)
          return (
            <tr key={i} className={e.s === 'm' ? 'mob' : 'me'}>
              <td className="c-stat">{e.turn || 1}</td><td>{e.s === 'm' ? opp : me}</td><td>{a}</td><td className="small">{d}</td>
              <td className="small">{ef}</td><td className="c-stat">{R(e.hp)}</td><td className="c-stat">{R(e.mhp)}</td><td className="c-stat">{e.mana}</td>
            </tr>
          )
        })}</tbody>
      </table></div>
      <p className="small"><b>{f.won ? `${me} wygrywa` : `${opp} wygrywa`}</b> po {f.turns} {f.turns === 1 ? 'turze' : 'turach'} gracza{f.won ? `, zostaje ${R(f.hp)} życia.` : '.'}</p>
    </div>
  )
}
