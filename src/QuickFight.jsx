import { useEffect, useMemo, useState } from 'react'
import { usePanelCards, CardTile, CardImg, CardZoom } from './PanelCards.jsx'
import ManualFight from './ManualFight.jsx'
import { ZONE_LABEL, ULT_NAMES } from './sim/engine'
import { makeSnapshot, ownStats } from './sim/manual'

// Szybka walka: postać + ekwipunek + przeciwnik → jedna walka poza partią, np. do testów balansu.
const ITEM_RANGES = [[6, 20], [35, 46], [57, 65], [75, 82], [89, 91]]
const MOB_RANGES = [[21, 34], [47, 56], [66, 74], [83, 88], [92, 95]]
const MANA0 = [1, 3, 5, 7, 8]
const range = ([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const STORE = 'primeval-panel-v1'
const FIGHT = 'primeval-fight-v1'
const DEFAULT = { cid: 1, items: [], ult: [], multi: null, coins: 30, zone: 0, opp: 21, second: false, halfHp: false, hpMinus: false, manaPlus: false, extra: '' }

function loadSetup() {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(STORE) || '{}') } } catch { return DEFAULT }
}
export function loadFight() {
  try { const f = JSON.parse(localStorage.getItem(FIGHT) || 'null'); return f?.snap && Array.isArray(f.actions) ? f : null } catch { return null }
}

export default function QuickFight({ onBack }) {
  const { list, thumbs, err: dbErr } = usePanelCards()
  const cards = useMemo(() => (list?.length ? Object.fromEntries(list.map(c => [c.id, c])) : null), [list])
  const [zoom, setZoom] = useState(null)
  const [err, setErr] = useState('')
  const [s, setS] = useState(loadSetup)
  const [fight, setFight] = useState(loadFight)   // trwająca walka przeżywa odświeżenie strony
  const [pickZone, setPickZone] = useState(0)

  useEffect(() => { window.scrollTo(0, 0) }, [])
  useEffect(() => { try { fight ? localStorage.setItem(FIGHT, JSON.stringify(fight)) : localStorage.removeItem(FIGHT) } catch {} }, [fight])
  // Karty usunięte z bazy wypadają z zestawu
  useEffect(() => {
    if (!cards) return
    setS(o => {
      const items = o.items.filter(i => cards[i])
      return items.length === o.items.length ? o : { ...o, items, multi: items.includes(o.multi) ? o.multi : null }
    })
  }, [cards])
  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(s)) } catch {} }, [s])

  const set = patch => { setS(o => ({ ...o, ...patch })) }
  const name = id => cards?.[id]?.name || `#${id}`
  const lim = s.ult.includes(101) ? 6 : 5
  const boss = s.opp === 'bosses' || s.opp === 96 || s.opp === 97

  const stats = useMemo(() => {
    if (!cards?.[s.cid]) return null
    const o = ownStats(cards, s)
    return { atk: o.DPS, hp: o.HP, agi: s.cid === 4 ? `+1 (${o.PR} z itemami)` : o.PR }
  }, [cards, s])

  const oppStats = id => {
    if (id === 70) return 'kopiuje gracza: atak, 2× życie, zwinność'
    const c = cards?.[id]
    return c ? `atak ${c.atk} · życie ${c.hp} · zwinność ${c.agi}` : ''
  }

  function startFight() {
    const need = [s.cid, ...(s.opp === 'bosses' ? [97, 96] : [s.opp])].filter(i => !cards[i])
    if (need.length) return setErr(`W bazie brakuje kart: ${need.join(', ')}.`)
    setErr(''); setFight({ snap: makeSnapshot(cards, s), actions: [] }); window.scrollTo(0, 0)
  }

  if (!cards) return (
    <main className="shell sim"><header className="bar"><h1>Szybka walka</h1><button className="ghost" onClick={onBack}>Wróć do panelu</button></header>
      <section className="panel"><p className="muted">{dbErr || 'Wczytuję karty…'}</p></section></main>
  )

  const unlocked = boss ? 5 : s.zone + 1
  const mana = (boss ? MANA0[4] : MANA0[s.zone]) + (s.manaPlus ? 1 : 0)

  const tile = (id, props) => <CardTile key={id} id={id} card={cards[id]} thumbs={thumbs} onZoom={setZoom} {...props} />
  if (fight) return (
    <main className="shell sim panelg">
      <header className="bar"><h1>Szybka walka</h1><button className="ghost" onClick={onBack}>Wróć do panelu</button></header>
      <ManualFight fight={fight} cards={cards} thumbs={thumbs}
        onActions={actions => setFight(f => ({ ...f, actions }))} onEnd={() => { setFight(null); window.scrollTo(0, 0) }} />
    </main>
  )
  const oppIds = s.opp === 'bosses' ? [97, 96] : [s.opp]

  return (
    <main className="shell sim panelg">
      <header className="bar">
        <h1>Szybka walka</h1>
        <button className="ghost" onClick={onBack}>Wróć do panelu</button>
      </header>

      {dbErr && <p className="notice">{dbErr} Pokazuję karty zapisane na tym urządzeniu.</p>}

      <section className="panel">
        <h2>Postać</h2>
        <div className="pc-grid chars">
          {[1, 2, 3, 4, 5].map(c => tile(c, { selected: s.cid === c, onPick: () => set({ cid: c }) }))}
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
          <div className="pc-grid mine">
            {s.items.map(i => tile(i, {
              selected: true,
              onPick: () => set({ items: s.items.filter(x => x !== i), multi: s.multi === i ? null : s.multi }),
              children: <>
                <span className="pc-hint">Kliknij, aby usunąć</span>
                {s.ult.includes(102) && (
                  <label className="check small"><input type="radio" name="multi" checked={s.multi === i} onChange={() => set({ multi: i })} /> ×4</label>
                )}
              </>,
            }))}
          </div>
        )}
        {s.items.length < lim ? (
          <div className="pg-add">
            <select value={pickZone} onChange={e => setPickZone(+e.target.value)} aria-label="Strefa itemu">
              {ZONE_LABEL.map((z, i) => <option key={z} value={i}>{z}</option>)}
            </select>
            <div className="pc-grid">
              {range(ITEM_RANGES[pickZone]).filter(i => cards[i] && !s.items.includes(i)).map(i =>
                tile(i, { onPick: () => set({ items: [...s.items, i] }) }))}
            </div>
          </div>
        ) : <p className="muted small">Wszystkie miejsca zajęte. Usuń item, żeby dodać inny.</p>}
        {s.items.length > 0 && <button className="ghost small" onClick={() => set({ items: [], multi: null })}>Wyczyść itemy</button>}
      </section>

      <section className="panel">
        <h2>Karty ultimate</h2>
        <div className="pc-grid">
          {Object.entries(ULT_NAMES).map(([u, n]) => {
            const id = +u, on = s.ult.includes(id)
            return tile(id, {
              name: n, stats: false, selected: on,
              onPick: () => {
                const ult = on ? s.ult.filter(x => x !== id) : [...s.ult, id]
                const items = !ult.includes(101) && s.items.length > 5 ? s.items.slice(0, 5) : s.items
                const multi = id === 102 && !on ? (s.multi ?? items[0] ?? null) : s.multi
                set({ ult, items, multi: items.includes(multi) ? multi : null })
              },
            })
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
        </div>
        {boss && (
          <button className={s.opp === 'bosses' ? '' : 'ghost'} aria-pressed={s.opp === 'bosses'} onClick={() => set({ opp: 'bosses' })}>Obaj bossowie po kolei</button>
        )}
        <div className="pc-grid">
          {(boss ? [97, 96] : range(MOB_RANGES[s.zone]).filter(m => cards[m])).map(m =>
            tile(m, { selected: s.opp === m || s.opp === 'bosses', onPick: () => set({ opp: m }) }))}
        </div>
        <p className="small">
          {s.opp === 'bosses' ? <>{name(97)}: {oppStats(97)}<br />{name(96)}: {oppStats(96)}<br /><span className="muted">Między bossami odnawia się tylko mana, życie przechodzi.</span></> : oppStats(s.opp)}
        </p>
        <p className="muted small">Mana na start: {mana} · odblokowane umiejętności: 1–{unlocked}</p>
        <div className="pg-opts">
          <label className="check"><input type="checkbox" checked={s.second} onChange={e => set({ second: e.target.checked })} /> Zaczyna jako drugi (event 6 lub 14)</label>
          <label className="check"><input type="checkbox" checked={!!s.halfHp} onChange={e => set({ halfHp: e.target.checked })} /> Połowa życia na start (event 14)</label>
          <label className="check"><input type="checkbox" checked={s.hpMinus} onChange={e => set({ hpMinus: e.target.checked })} /> −5 życia na start (event 20)</label>
          <label className="check"><input type="checkbox" checked={s.manaPlus} onChange={e => set({ manaPlus: e.target.checked })} /> +1 mana na start (event 14)</label>
        </div>
        {s.cid === 4 && <label className="pg-inline">Dodatkowe życie z poprzedniej walki (Technika Zwinności)
          <input type="number" min="0" value={s.extra ?? ''} placeholder="0" onChange={e => set({ extra: e.target.value })} />
        </label>}
      </section>

      <section className="panel">
        <h2>Walka</h2>
        <div className="pc-versus">
          <figure><CardImg card={cards[s.cid]} id={s.cid} thumbs={thumbs} /><figcaption>{name(s.cid)}</figcaption></figure>
          {s.items.length > 0 && <div className="pc-mini" aria-label="Itemy">{s.items.map(i => <span key={i} title={name(i)}><CardImg card={cards[i]} id={i} thumbs={thumbs} /></span>)}</div>}
          <b>kontra</b>
          {oppIds.map(m => <figure key={m}><CardImg card={cards[m]} id={m} thumbs={thumbs} /><figcaption>{name(m)}</figcaption></figure>)}
        </div>
        <p className="muted small">Rzucasz prawdziwą kostką. W każdej turze wybierasz atak albo umiejętność i wpisujesz, co wypadło. Panel liczy obrażenia, życie i manę.</p>
        <button onClick={startFight}>Rozpocznij walkę</button>
        {err && <p className="error small">{err}</p>}
      </section>
      {zoom && <CardZoom card={zoom} thumbs={thumbs} onClose={() => setZoom(null)} />}
    </main>
  )
}
