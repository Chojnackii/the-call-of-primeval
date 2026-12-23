import { useEffect, useMemo, useRef, useState } from 'react'
import { recordGame, QUEST_DEFS, ULT_NAMES, ZONE_LABEL } from './sim/engine'

// Podgląd jednej rozegranej gry: plansza, pionki, stan graczy i dziennik zdarzeń, tura po turze.
const COLORS = { 1: '#d9534f', 2: '#3fbf7f', 3: '#e0b13a', 4: '#4a9bf0', 5: '#b07ce8' }
const ZONE_COLORS = ['#8A9099', '#10A37F', '#3B82F6', '#8B5CF6', '#D4A017']
const ZONE_START = [1, 31, 56, 76, 91]
const zoneOf = f => (f >= 91 ? 4 : f >= 76 ? 3 : f >= 56 ? 2 : f >= 31 ? 1 : 0)
const HOW = { boss: 'pokonał bossów', kielichy: 'zebrał 5 kielichów' }
const KIND = { move: '🎲', zone: '🚩', card: '🂠', win: '⚔️', lose: '💀', death: '💀', duel: '🤺', item: '🎒', coin: '🪙', quest: '🏆', ult: '✨', event: '❗', boss: '👹' }
const SPEEDS = [[1600, 'Wolno'], [800, 'Normalnie'], [350, 'Szybko'], [120, 'Bardzo szybko']]

// pozycja pola na planszy 10 × 10, wężykiem od lewego dolnego rogu
const cellPos = f => {
  const i = f - 1, row = Math.floor(i / 10)
  return { gridRow: 10 - row, gridColumn: (row % 2 ? 9 - (i % 10) : i % 10) + 1 }
}

export default function GameReplay({ cards, cfg }) {
  const [game, setGame] = useState(null)
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(800)
  const [err, setErr] = useState('')
  const logRef = useRef()

  const C = useMemo(() => {
    if (!cards) return null
    const c = JSON.parse(JSON.stringify(cards))
    for (const [id, o] of Object.entries(cfg.statOverrides || {})) if (c[id]) for (const [k, v] of Object.entries(o)) if (v !== '' && v != null) c[id][k] = String(v)
    return c
  }, [cards, cfg.statOverrides])
  const name = id => C?.[id]?.name || `#${id}`

  function newGame() {
    try {
      const g = recordGame(C, cfg, Math.floor(Math.random() * 1e9))
      setGame(g); setIdx(0); setPlaying(true); setErr('')
    } catch (e) { setErr('Nie udało się rozegrać gry: ' + e.message) }
  }

  useEffect(() => {
    if (!playing || !game) return
    if (idx >= game.turns.length - 1) { setPlaying(false); return }
    const t = setTimeout(() => setIdx(i => i + 1), speed)
    return () => clearTimeout(t)
  }, [playing, idx, speed, game])

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }) }, [idx])

  if (!C) return null
  const turn = game?.turns[idx]
  const st = turn?.st || []
  const byField = {}
  for (const p of st) if (!p.out) (byField[p.field] ||= []).push(p.cid)
  const last = game && idx === game.turns.length - 1

  return (
    <div className="replay">
      <h3>Podgląd rozgrywki</h3>
      <p className="muted small">
        Symulator rozgrywa jedną grę ({cfg.players} graczy, losowe postacie, obecne ustawienia) i pokazuje ją tura po turze.
        Plansza jest schematyczna: 100 pól wężykiem, w kolorach stref.
      </p>
      <div className="rp-controls">
        <button onClick={newGame}>{game ? 'Nowa gra' : 'Rozegraj grę'}</button>
        {game && <>
          <button className="ghost" onClick={() => { setPlaying(false); setIdx(0) }} aria-label="Na początek">⏮</button>
          <button className="ghost" onClick={() => { setPlaying(false); setIdx(i => Math.max(0, i - 1)) }} aria-label="Tura wstecz">◀</button>
          <button className="ghost" onClick={() => { if (last) setIdx(0); setPlaying(p => !p) }} aria-label={playing ? 'Pauza' : 'Odtwarzaj'}>{playing ? '⏸' : '▶'}</button>
          <button className="ghost" onClick={() => { setPlaying(false); setIdx(i => Math.min(game.turns.length - 1, i + 1)) }} aria-label="Tura dalej">▶|</button>
          <button className="ghost" onClick={() => { setPlaying(false); setIdx(game.turns.length - 1) }} aria-label="Na koniec">⏭</button>
          <select value={speed} onChange={e => setSpeed(+e.target.value)} aria-label="Tempo">
            {SPEEDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </>}
      </div>
      {err && <p className="error small">{err}</p>}

      {game && <>
        <input className="rp-slider" type="range" min="0" max={game.turns.length - 1} value={idx}
          onChange={e => { setPlaying(false); setIdx(+e.target.value) }} aria-label="Tura" />
        <p className="small rp-status">
          Runda <b>{turn.round}</b> z {game.rounds} · ruch: <b style={{ color: COLORS[turn.cid] }}>{name(turn.cid)}</b>
          {last && (game.winner != null
            ? <> · <b className="rp-win">Wygrywa {name(game.winner)}: {HOW[game.how] || game.how}</b></>
            : <> · <b>Wszyscy gracze odpadli</b></>)}
        </p>

        <div className="rp-main">
          <div className="rp-board" role="img" aria-label="Plansza">
            {Array.from({ length: 100 }, (_, i) => i + 1).map(f => {
              const z = zoneOf(f)
              return (
                <div key={f} className={'rp-cell' + (f === 100 ? ' boss' : '') + (ZONE_START.includes(f) ? ' zstart' : '')}
                  style={{ ...cellPos(f), '--z': ZONE_COLORS[z] }} title={`Pole ${f} · ${ZONE_LABEL[z]}`}>
                  <span className="rp-num">{f === 100 ? '☠' : f}</span>
                  {byField[f] && <div className="rp-pawns">
                    {byField[f].map(cid => (
                      <span key={cid} className={'rp-pawn' + (cid === turn.cid ? ' active' : '')} style={{ background: COLORS[cid] }}>{name(cid)[0]}</span>
                    ))}
                  </div>}
                </div>
              )
            })}
          </div>

          <div className="rp-log" ref={logRef}>
            {game.turns.slice(Math.max(0, idx - 30), idx + 1).map((t, k, arr) => {
              const cur = k === arr.length - 1
              return (
                <div key={idx - arr.length + 1 + k} className={'rp-turn' + (cur ? ' cur' : '')} style={{ '--c': COLORS[t.cid] }}>
                  <b>R{t.round} · {name(t.cid)}</b>
                  {t.ev.map((e, j) => <div key={j} className={'rp-ev k-' + e.k}><span aria-hidden="true">{KIND[e.k] || '·'}</span> {e.cid !== t.cid ? `${name(e.cid)}: ` : ''}{e.t}</div>)}
                </div>
              )
            })}
          </div>
        </div>

        <div className="rp-players">
          {game.order.map(cid => {
            const p = st.find(x => x.cid === cid)
            if (!p) return null
            const done = p.quests.filter(q => q[1]).length
            return (
              <div key={cid} className={'rp-player' + (cid === turn.cid ? ' active' : '') + (p.out ? ' out' : '')} style={{ '--c': COLORS[cid] }}>
                <div className="rp-ph">
                  <b>{name(cid)}</b>
                  <span>{p.out ? 'odpadł' : `pole ${p.field} · ${ZONE_LABEL[zoneOf(p.field)]}`}</span>
                </div>
                <div className="rp-stats small">
                  <span title="Żetony życia">{'♥'.repeat(Math.max(0, p.tokens))}{'♡'.repeat(Math.max(0, 3 - Math.max(0, p.tokens)))}{p.ward ? ' 🛡' : ''}</span>
                  <span title="Monety">🪙 {p.coins}</span>
                  <span title="Atak / życie / zwinność z itemami">⚔ {p.atk} · ❤ {p.hp} · 👢 {p.agi}</span>
                  <span title="Kielichy">🏆 {done}/{p.quests.length || 5}</span>
                </div>
                <div className="small"><span className="muted">Itemy ({p.items.length}): </span>
                  {p.items.length ? p.items.map(i => name(i) + (i === p.multi ? ' ×4' : '')).join(', ') : '–'}</div>
                {p.ult.length > 0 && <div className="small"><span className="muted">Ultimate: </span>{p.ult.map(u => ULT_NAMES[u]).join(', ')}</div>}
                <div className="rp-quests small">
                  {p.quests.map(([q, ok]) => <span key={q} className={ok ? 'ok' : ''}>{ok ? '✓' : '○'} {QUEST_DEFS[q].name}</span>)}
                </div>
              </div>
            )
          })}
        </div>
      </>}
    </div>
  )
}
