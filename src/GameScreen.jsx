import { useEffect, useState } from 'react'
import { CardImg, CardTile, CardZoom } from './PanelCards.jsx'
import ManualFight from './ManualFight.jsx'
import { StatIcon, STAT_META, showStat } from './StatIcons'
import { ZONE_LABEL, ULT_NAMES } from './sim/engine'
import { makeSnapshot, ownStats } from './sim/manual'
import { useBackLayer } from './history'
import {
  FATES, FATE_NAMES, ITEM_RANGES, MANA0, MAX_TOKENS, MOB_RANGES, ULT_FROM,
  addFate, addItem, finishFight, isBoss, itemLimit, range, removeItem, toggleUlt, undoFate, undoFight, zoneOf,
} from './game'

const sumKey = { atk: 'DPS', hp: 'HP', agi: 'PR' }
const HEART = 'M12 20.5C5 15.4 2.5 12 2.5 8.4 2.5 5.6 4.6 3.5 7.2 3.5c1.9 0 3.7 1.1 4.8 2.9 1.1-1.8 2.9-2.9 4.8-2.9 2.6 0 4.7 2.1 4.7 4.9 0 3.6-2.5 7-9.5 12.1z'

/* Partia: ekran postaci → wybór przeciwnika → walka → nagroda → ekran postaci */
export default function GameScreen({ g, set, cards, thumbs, head, err, onFinish }) {
  const [zoom, setZoom] = useState(null)
  const [ending, setEnding] = useState(false)
  const name = id => cards[id]?.name || ULT_NAMES[id] || FATE_NAMES[id] || `#${id}`
  const up = patch => set(o => ({ ...o, ...patch }))
  const p = { g, set, up, cards, thumbs, name, onZoom: setZoom }

  if (g.stage === 'fight' && g.fight) return (
    <main className="shell sim panelg">
      {head('Walka')}
      <ManualFight fight={g.fight} cards={cards} thumbs={thumbs}
        onActions={actions => set(o => ({ ...o, fight: { ...o.fight, actions } }))}
        onEnd={() => up({ fight: null, stage: 'pick' })}
        onFinish={fights => set(o => finishFight(o, fights))} />
    </main>
  )

  return (
    <main className="shell sim panelg">
      {head('Partia', <button className="ghost" onClick={() => setEnding(true)}>Zakończ partię</button>)}
      {err && <p className="notice">{err} Pokazuję karty zapisane na tym urządzeniu.</p>}
      {g.stage === 'pick' ? <PickFoe {...p} /> : g.stage === 'loot' && g.loot ? <Loot {...p} /> : <Hub {...p} onFinish={onFinish} />}
      {zoom && <CardZoom card={zoom} thumbs={thumbs} onClose={() => setZoom(null)} />}
      {ending && <EndBox g={g} onClose={() => setEnding(false)} onFinish={onFinish} />}
    </main>
  )
}

function EndBox({ g, onClose, onFinish }) {
  useBackLayer(true, onClose)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const hint = g.bossWon ? 'won' : g.out ? 'lost' : null
  const b = (r, l) => <button className={hint === r ? '' : 'ghost'} onClick={() => onFinish(r)}>{l}</button>
  return (
    <div className="gm-end" role="dialog" aria-modal="true" aria-labelledby="gm-end-h">
      <div className="panel">
        <h2 id="gm-end-h">Jak skończyła się partia?</h2>
        <p className="muted small">Po wyborze zobaczysz podsumowanie. Do tej partii nie da się już wrócić.</p>
        {b('won', 'Wygrana')}{b('lost', 'Przegrana')}{b('stop', 'Przerwana, bez wyniku')}
        <button className="ghost" autoFocus onClick={onClose}>Gram dalej</button>
      </div>
    </div>
  )
}

/* ---------- ekran postaci ---------- */
function Hub(p) {
  const { g, set, up, cards, thumbs, name, onZoom, onFinish } = p
  const own = ownStats(cards, g), c = cards[g.cid]
  const wasWalka = g.fates.length > 0 && g.fates[g.fates.length - 1].c === 111 && g.askFight
  const go = () => up({ stage: 'pick', askFight: false, msg: null })
  const M = g.msg
  return (
    <>
      {M && (
        <div className={'pg-verdict gm-msg ' + (M.t === 'lost' || M.t === 'out' ? 'lose' : 'win')} role="status">
          <span>
            {M.t === 'won' && `Wygrana: ${M.name}. Życie i mana wracają do pełna.`}
            {M.t === 'lost' && `Przegrana: ${M.name}. Tracisz żeton życia i cofasz się na pierwsze pole strefy${isBoss(M.id) ? ' Omega' : ` ${ZONE_LABEL[zoneOf(MOB_RANGES, M.id)]}`}.`}
            {M.t === 'out' && `Przegrana: ${M.name}. Nie masz już żetonów życia, więc odpadasz z gry.`}
            {M.t === 'boss' && 'Bossowie pokonani. Wygrywasz grę!'}
          </span>
          {(M.t === 'out' || M.t === 'boss') && <button onClick={() => onFinish(M.t === 'boss' ? 'won' : 'lost')}>Zobacz podsumowanie</button>}
        </div>
      )}

      <section className="gm-hub" aria-label="Twoja postać">
        <div className="gm-card">
          <button className="gm-big" onClick={() => onZoom(c)} aria-label={`Powiększ kartę ${name(g.cid)}`}><CardImg card={c} id={g.cid} thumbs={thumbs} /></button>
        </div>

        <div className="gm-now">
          <h2>{name(g.cid)}</h2>
          <dl className="gm-stats">
            {STAT_META.map(([k, l, col]) => (
              <div key={k} style={{ '--sc': col }}><dt><StatIcon k={k} />{l}</dt><dd>{own[sumKey[k]]}</dd></div>
            ))}
          </dl>
          {g.cid === 4 && <p className="muted small">Azzymuth zawsze atakuje pierwszy.</p>}
          {g.extra > 0 && <p className="small">Technika Zwinności: +{g.extra} życia w następnej walce.</p>}
          <div className="gm-tokens" role="group" aria-label={`Żetony życia: ${g.tokens}`}>
            <button className="ghost" disabled={g.tokens <= 0} onClick={() => up({ tokens: g.tokens - 1 })} aria-label="Odejmij żeton życia">−</button>
            {Array.from({ length: MAX_TOKENS }, (_, i) => (
              <svg key={i} viewBox="0 0 24 24" width="30" height="30" className={i < g.tokens ? 'on' : ''} aria-hidden="true"><path d={HEART} /></svg>
            ))}
            <button className="ghost" disabled={g.tokens >= MAX_TOKENS} onClick={() => up({ tokens: g.tokens + 1, out: false })} aria-label="Dodaj żeton życia">+</button>
          </div>
          {g.cid === 3 && (
            <label className="pg-inline">Monety (w walce liczy się najwyżej 30)
              <input type="number" min="0" max="60" value={g.coins} onChange={e => up({ coins: e.target.value })} />
            </label>
          )}
          <button className="gm-main" onClick={go}>{g.fights.length ? 'Następna walka' : 'Rozpocznij walkę'}</button>
        </div>

        <div className="gm-fate">
          <h2>Karta losu</h2>
          <p className="muted small">Po ruchu zaznacz, co trafiłeś.</p>
          <div className="gm-fates">
            {FATES.map(f => {
              const n = g.fates.filter(x => x.c === f).length
              return (
                <button key={f} className="ghost" onClick={() => set(o => ({ ...addFate(o, f), askFight: f === 111, msg: null }))} aria-label={`${name(f)}, zaznaczono ${n} razy`}>
                  <CardImg card={cards[f]} id={f} thumbs={thumbs} /><span>{name(f)}</span><b>{n}</b>
                </button>
              )
            })}
          </div>
          {g.fates.length > 0 && (
            <p className="gm-last small" role="status">
              <span>Ostatnia: <b>{name(g.fates[g.fates.length - 1].c)}</b> (razem {g.fates.length})</span>
              <button className="linkbtn" onClick={() => set(o => ({ ...undoFate(o), askFight: false }))}>Cofnij</button>
            </p>
          )}
          {wasWalka && <button onClick={go}>Wybierz moba</button>}
        </div>
      </section>

      <Breakdown {...p} own={own} />
      <section className="panel"><ItemPicker {...p} /></section>
      <section className="panel"><Ultimates {...p} /></section>

      {g.fights.length > 0 && (
        <section className="panel">
          <h2>Walki w tej partii</h2>
          <FightList fights={g.fights} />
          <button className="ghost small" onClick={() => set(undoFight)}>Cofnij ostatnią walkę</button>
          <p className="muted small">Cofnięcie przywraca moba, żetony i efekty eventów. Itemy zdobyte po walce usuń osobno.</p>
        </section>
      )}
    </>
  )
}

export function FightList({ fights }) {
  return (
    <ol className="gm-fights">
      {fights.flatMap((f, i) => f.opps.map((o, j) => (
        <li key={`${i}-${j}`} className={o.won ? 'won' : 'lost'}>
          <b>{o.name}</b><span>{o.won ? 'Wygrana' : 'Przegrana'}</span>
          <span className="muted">tury: {o.turns}, zadane {o.dealt}, otrzymane {o.taken}</span>
        </li>
      )))}
    </ol>
  )
}

/* Rozpiska: bazowe + itemy = razem */
function Breakdown({ g, set, up, cards, thumbs, name, onZoom, own }) {
  const has102 = g.ult.includes(102)
  return (
    <section className="panel">
      <h2>Skąd te statystyki</h2>
      <div className="gm-tablebox">
        <table className="gm-table">
          <thead><tr><th>Karta</th>{STAT_META.map(([k, l, col]) => <th key={k} style={{ '--sc': col }} title={l}><StatIcon k={k} /><span>{l}</span></th>)}<th aria-label="Usuń" /></tr></thead>
          <tbody>
            <tr>
              <th scope="row"><button className="gm-thumb" onClick={() => onZoom(cards[g.cid])} aria-label={`Powiększ kartę ${name(g.cid)}`}><CardImg card={cards[g.cid]} id={g.cid} thumbs={thumbs} /></button>
                <span>{name(g.cid)}<small>bazowe</small></span></th>
              {STAT_META.map(([k]) => <td key={k}>{showStat(cards[g.cid]?.[k])}</td>)}<td />
            </tr>
            {g.items.map(i => {
              const x4 = has102 && g.multi === i
              return (
                <tr key={i}>
                  <th scope="row"><button className="gm-thumb" onClick={() => cards[i] && onZoom(cards[i])} aria-label={`Powiększ kartę ${name(i)}`}><CardImg card={cards[i]} id={i} thumbs={thumbs} /></button>
                    <span>{name(i)}<small>item, {ZONE_LABEL[zoneOf(ITEM_RANGES, i)]}</small>
                      {has102 && <label className="check small"><input type="radio" name="gm-multi" checked={x4} onChange={() => up({ multi: i })} /> Mnogość ×4</label>}
                    </span></th>
                  {STAT_META.map(([k]) => { const n = parseInt(cards[i]?.[k], 10) || 0; return <td key={k}>{n ? `+${n * (x4 ? 4 : 1)}` : '–'}</td> })}
                  <td><button className="ghost gm-x" onClick={() => set(o => removeItem(o, i))} aria-label={`Usuń ${name(i)}`} title="Usuń (sprzedany lub stracony)">×</button></td>
                </tr>
              )
            })}
          </tbody>
          <tfoot><tr><th scope="row">Razem</th>{STAT_META.map(([k]) => <td key={k}>{own[sumKey[k]]}</td>)}<td /></tr></tfoot>
        </table>
      </div>
      {!g.items.length && <p className="muted small">Nie masz jeszcze itemów. Dodasz je niżej albo po wygranej walce.</p>}
    </section>
  )
}

function ItemPicker({ g, set, cards, thumbs, onZoom }) {
  const [open, setOpen] = useState(false)
  const [zone, setZone] = useState(g.zone)
  const full = g.items.length >= itemLimit(g)
  return (
    <>
      <div className="gm-row"><h2>Itemy ({g.items.length}/{itemLimit(g)})</h2>
        {!full && <button className="ghost" aria-expanded={open} onClick={() => { setOpen(!open); setZone(g.zone) }}>{open ? 'Zwiń' : 'Dodaj item'}</button>}</div>
      {full && <p className="muted small">Wszystkie miejsca zajęte. Usuń item w tabeli, żeby dodać inny.</p>}
      {open && !full && (
        <div className="pg-add">
          <Zones value={zone} onChange={setZone} label="Strefa itemu" />
          <div className="pc-grid">
            {range(ITEM_RANGES[zone]).filter(i => cards[i] && !g.items.includes(i)).map(i => (
              <CardTile key={i} id={i} card={cards[i]} thumbs={thumbs} onZoom={onZoom} onPick={() => set(o => addItem(o, i))} />
            ))}
          </div>
        </div>
      )}
    </>
  )
}

function Ultimates({ g, set, cards, thumbs, name, onZoom }) {
  const [open, setOpen] = useState(false)
  const ids = Object.keys(ULT_NAMES).map(Number)
  const stuck = g.ult.includes(101) && g.items.length > 5
  return (
    <>
      <div className="gm-row"><h2>Karty ultimate ({g.ult.length})</h2>
        <button className="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Zwiń' : 'Zmień'}</button></div>
      {(open || g.ult.length > 0) && (
        <div className="pc-grid">
          {(open ? ids : g.ult).map(id => (
            <CardTile key={id} id={id} card={cards[id]} name={name(id)} stats={false} thumbs={thumbs} onZoom={onZoom}
              selected={open && g.ult.includes(id)} onPick={() => (open ? set(o => toggleUlt(o, id)) : cards[id] && onZoom(cards[id]))} />
          ))}
        </div>
      )}
      {open && stuck && <p className="muted small">Żeby oddać Przydatną Torbę, najpierw usuń szósty item.</p>}
      {g.ult.includes(102) && !g.multi && <p className="small">Zaklęcie Mnogości: wybierz w tabeli item, który ma działać ×4.</p>}
    </>
  )
}

function Zones({ value, onChange, label, boss }) {
  return (
    <div className="chiprow gm-zones" role="group" aria-label={label}>
      {ZONE_LABEL.map((z, i) => <button key={z} className={'chip' + (value === i ? ' on' : '')} aria-pressed={value === i} onClick={() => onChange(i)}>{z}</button>)}
      {boss && <button className={'chip' + (value === 'boss' ? ' on' : '')} aria-pressed={value === 'boss'} onClick={() => onChange('boss')}>Pole 100, bossowie</button>}
    </div>
  )
}

/* ---------- wybór przeciwnika ---------- */
function PickFoe(p) {
  const { g, up, cards, thumbs, name, onZoom } = p
  const [err, setErr] = useState('')
  const boss = isBoss(g.opp)
  const own = ownStats(cards, g)
  const mobs = range(MOB_RANGES[g.zone]).filter(m => cards[m] && !g.killed.includes(m))
  const gone = range(MOB_RANGES[g.zone]).filter(m => g.killed.includes(m)).length
  const effects = [g.second, g.halfHp, g.hpMinus, g.manaPlus].filter(Boolean).length
  const start = () => {
    const need = [g.cid, ...(g.opp === 'bosses' ? [97, 96] : [g.opp])].filter(i => !cards[i])
    if (need.length) return setErr(`W bazie brakuje kart: ${need.join(', ')}.`)
    up({ fight: { snap: makeSnapshot(cards, g), actions: [] }, stage: 'fight' })
  }
  const label = g.opp === 'bosses' ? 'Walcz z oboma bossami' : g.opp ? `Walcz: ${name(g.opp)}` : 'Wybierz przeciwnika'
  return (
    <>
      <button className="ghost gm-back" onClick={() => up({ stage: 'hub', opp: null })}>Wróć do postaci</button>
      <section className="panel">
        <h2>Z kim walczysz?</h2>
        <Zones value={boss ? 'boss' : g.zone} label="Strefa" boss onChange={z => up(z === 'boss' ? { opp: 'bosses' } : { zone: z, opp: null })} />
        {boss && <p className="small muted">Najpierw {name(97)}, potem {name(96)}. Między nimi odnawia się tylko mana. Kliknij jednego, żeby walczyć tylko z nim.</p>}
        <div className="pc-grid">
          {(boss ? [97, 96].filter(m => cards[m]) : mobs).map(m => (
            <CardTile key={m} id={m} card={cards[m]} thumbs={thumbs} onZoom={onZoom} selected={g.opp === m || g.opp === 'bosses'}
              onPick={() => up({ opp: g.opp === m && boss ? 'bosses' : m })} />
          ))}
        </div>
        {!boss && gone > 0 && <p className="muted small">Pokonane w tej strefie: {gone}. Nie wracają do talii.</p>}
        {!boss && !mobs.length && <p>Wszystkie moby z tej strefy są pokonane.</p>}
        {g.opp === 70 && <p className="small">Odbicie z Lustra kopiuje Twoje statystyki: atak {own.DPS}, życie {2 * own.HP}, zwinność {own.PR}.</p>}
      </section>

      <section className="panel">
        <div className="gm-eq">
          <CardImg card={cards[g.cid]} id={g.cid} thumbs={thumbs} />
          {g.items.map(i => <CardImg key={i} card={cards[i]} id={i} thumbs={thumbs} />)}
          <p><b>{name(g.cid)}</b>: atak {own.DPS}, życie {own.HP}, zwinność {own.PR}<br />
            <span className="muted small">Mana na start: {(boss ? 8 : MANA0[g.zone]) + (g.manaPlus ? 1 : 0)}, odblokowane umiejętności: {boss ? '1–5' : g.zone ? `1–${g.zone + 1}` : '1'}</span></p>
        </div>
        <ItemPicker {...p} />
        <details className="gm-events">
          <summary>Efekty eventów{effects ? ` (${effects})` : ''}</summary>
          <div className="pg-opts">
            {[['second', 'Zaczynasz jako drugi (event 6 lub 14)'], ['halfHp', 'Połowa życia na start (event 14)'], ['hpMinus', '−5 życia na start (event 20)'], ['manaPlus', '+1 mana na start (event 14)']].map(([k, l]) => (
              <label key={k} className="check"><input type="checkbox" checked={!!g[k]} onChange={e => up({ [k]: e.target.checked })} /> {l}</label>
            ))}
          </div>
        </details>
      </section>

      <div className="gm-go">
        <button className="gm-main" disabled={!g.opp} onClick={start}>{label}</button>
        {err && <p className="error small">{err}</p>}
      </div>
    </>
  )
}

/* ---------- nagroda po wygranej ---------- */
function Loot({ g, set, up, cards, thumbs, name, onZoom }) {
  const { mob, reward } = g.loot
  const zone = Math.max(0, zoneOf(MOB_RANGES, mob))
  const [pick, setPick] = useState(null)      // item czekający na zwolnienie miejsca
  const ult = ULT_FROM[mob]
  const done = () => up({ stage: 'hub', loot: null })
  const take = (id, drop = null) => set(o => ({ ...addItem(o, id, drop), stage: 'hub', loot: null }))
  const full = g.items.length >= itemLimit(g)
  return (
    <>
      <p className="pg-verdict win" role="status">Wygrana: {name(mob)}.</p>
      {ult && !g.ult.includes(ult) && (
        <section className="panel gm-ult">
          <CardImg card={cards[ult]} id={ult} thumbs={thumbs} />
          <div>
            <h2>{name(ult)}</h2>
            <p className="small">Tę kartę ultimate dostaje ten, kto pierwszy pokona tego moba. Jeśli to Ty, dodaj ją do postaci.</p>
            <button onClick={() => set(o => toggleUlt(o, ult))}>Dodaj kartę ultimate</button>
          </div>
        </section>
      )}
      {ult && g.ult.includes(ult) && <p className="small">Masz kartę ultimate: <b>{name(ult)}</b>.</p>}
      <section className="panel">
        {pick ? (
          <>
            <h2>Masz komplet itemów. Który oddajesz?</h2>
            <div className="pc-grid">
              {[...g.items, pick].map(i => (
                <CardTile key={i} id={i} card={cards[i]} thumbs={thumbs} onZoom={onZoom} onPick={() => (i === pick ? done() : take(pick, i))}>
                  {i === pick && <span className="pc-hint">Nowy item</span>}
                </CardTile>
              ))}
            </div>
            <button className="ghost" onClick={() => setPick(null)}>Wybierz inną nagrodę</button>
          </>
        ) : (
          <>
            <div className="gm-row"><h2>Co dostajesz?</h2><button className="ghost" onClick={done}>Moneta albo nic</button></div>
            {reward !== 1 && <p className="small">Umiejętność Ulrycha: nagroda pieniężna × {reward}.</p>}
            <p className="muted small">Jeśli wylosowałeś item, wskaż go.</p>
            <div className="pc-grid">
              {range(ITEM_RANGES[zone]).filter(i => cards[i] && !g.items.includes(i)).map(i => (
                <CardTile key={i} id={i} card={cards[i]} thumbs={thumbs} onZoom={onZoom} onPick={() => (full ? setPick(i) : take(i))} />
              ))}
            </div>
          </>
        )}
      </section>
    </>
  )
}
