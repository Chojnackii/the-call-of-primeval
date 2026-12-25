// Partia w Panelu gracza: stan jednej rozgrywki, zapis na urządzeniu i podsumowanie.
// Same funkcje bez Reacta. Liczenie walki zostaje w sim/manual.js.
import { SKILLS } from './rules'
import { ownStats } from './sim/manual'

const GAME = 'primeval-game-v1'
const HISTORY = 'primeval-games-v1'
export const HISTORY_MAX = 5
export const MAX_TOKENS = 3
export const FATES = [108, 109, 110, 111]
export const FATE_NAMES = { 108: 'Przejście', 109: 'Sklepikarz', 110: 'Skrzynia', 111: 'Walka' }
export const ITEM_RANGES = [[6, 20], [35, 46], [57, 65], [75, 82], [89, 91]]
export const MOB_RANGES = [[21, 34], [47, 56], [66, 74], [83, 88], [92, 95]]
export const MANA0 = [1, 3, 5, 7, 8]
export const ULT_FROM = { 24: 98, 54: 99, 70: 100, 88: 101, 94: 102 }   // mob → karta ultimate
export const range = ([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
export const zoneOf = (ranges, id) => ranges.findIndex(([a, b]) => id >= a && id <= b)
export const isBoss = opp => opp === 'bosses' || opp === 96 || opp === 97
export const itemLimit = g => (g.ult.includes(101) ? 6 : 5)

// Jednorazowe efekty eventów: znikają po walce
const ONCE = { second: false, halfHp: false, hpMinus: false, manaPlus: false }

export function newGame(cid) {
  return {
    v: 1, id: Date.now(), cid, zone: 0, items: [], ult: [], multi: null, got: [], coins: 0, tokens: MAX_TOKENS, extra: 0,
    ...ONCE, opp: null, killed: [], fights: [], fates: [], stage: 'hub', fight: null, loot: null, msg: null, out: false, bossWon: false,
  }
}

const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') } catch { return null } }
const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* brak miejsca albo tryb prywatny: gra działa do odświeżenia */ } }

export function loadGame() {
  const g = read(GAME)
  if (!g || g.v !== 1 || !(g.cid >= 1 && g.cid <= 5) || !Array.isArray(g.items) || !Array.isArray(g.fights) || !Array.isArray(g.fates)) return null
  return { ...newGame(g.cid), ...g }
}
export const saveGame = g => write(GAME, g)
export const loadHistory = () => { const h = read(HISTORY); return Array.isArray(h) ? h.slice(0, HISTORY_MAX) : [] }
export function addHistory(sum) {
  const h = [sum, ...loadHistory().filter(x => x.id !== sum.id)].slice(0, HISTORY_MAX)
  write(HISTORY, h)
  return h
}

/* ---------- ekwipunek ---------- */
export function addItem(g, id, drop = null) {
  if (g.items.includes(id)) return g
  const items = [...g.items.filter(i => i !== drop), id]
  if (items.length > itemLimit(g)) return g
  return { ...g, items, got: g.got.includes(id) ? g.got : [...g.got, id], multi: g.multi === drop ? null : g.multi }
}
// Zaklęcie Mnogości przepada razem z zaczarowanym itemem
export const removeItem = (g, id) => ({ ...g, items: g.items.filter(i => i !== id), multi: g.multi === id ? null : g.multi })
export function toggleUlt(g, id) {
  if (!g.ult.includes(id)) return { ...g, ult: [...g.ult, id].sort() }
  const ult = g.ult.filter(x => x !== id)
  if (id === 101 && g.items.length > 5) return g          // najpierw trzeba oddać szósty item
  return { ...g, ult, multi: id === 102 ? null : g.multi }
}

/* ---------- karty losu ---------- */
export const addFate = (g, c) => ({ ...g, fates: [...g.fates, { c, zone: g.zone }] })
export const undoFate = g => ({ ...g, fates: g.fates.slice(0, -1) })

/* ---------- walki ---------- */
export function fightRecord(snap, actions, fights) {
  const names = SKILLS.find(x => x.card === snap.cid).skills.map(k => k.n)
  const moves = {}
  let max = 0
  for (const a of actions) {
    if (a.t !== 'skill' && a.t !== 'basic') continue
    const n = a.t === 'skill' ? names[a.k - 1] : 'Zwykły atak'
    moves[n] = (moves[n] || 0) + 1
  }
  const opps = fights.map(f => {
    let dealt = 0, taken = 0
    for (const e of f.log) {
      const d = Math.max(0, e.dmg || 0)
      if (e.who === 'p') { dealt += d; max = Math.max(max, d) } else taken += d
    }
    return { id: f.opp.id, name: f.opp.name, won: f.phase === 'won', turns: f.log.length ? f.log[f.log.length - 1].turn : 1, dealt, taken }
  })
  const last = fights[fights.length - 1]
  return { opps, won: last.phase === 'won', moves, max, hp: Math.max(0, last.hp), HP: snap.HP, reward: last.reward }
}

export function finishFight(g, fights) {
  const { snap, actions } = g.fight
  const rec = fightRecord(snap, actions, fights)
  const last = fights[fights.length - 1], id = last.opp.id
  const prev = { tokens: g.tokens, extra: g.extra, killed: g.killed, out: g.out, bossWon: g.bossWon }
  for (const k in ONCE) prev[k] = g[k]
  const next = { ...g, ...ONCE, extra: 0, fight: null, opp: null, fights: [...g.fights, { ...rec, zone: isBoss(id) ? 5 : g.zone, prev }], stage: 'hub', loot: null }
  if (!rec.won) {
    const out = g.tokens <= 0
    return { ...next, tokens: Math.max(0, g.tokens - 1), out, msg: { t: out ? 'out' : 'lost', id, name: last.opp.name } }
  }
  // Technika Zwinności: niezbite dodatkowe życie przechodzi na jeden kolejny pojedynek
  if (g.cid === 4 && actions.some(a => a.t === 'skill' && a.k === 4 && a.r[0] % 2 === 0)) next.extra = Math.max(0, last.hp - snap.HP)
  if (isBoss(id)) return { ...next, bossWon: id === 96 || g.bossWon, msg: { t: id === 96 ? 'boss' : 'won', id, name: last.opp.name } }
  return { ...next, killed: [...new Set([...g.killed, id])], stage: 'loot', loot: { mob: id, reward: rec.reward }, msg: { t: 'won', id, name: last.opp.name } }
}

export function undoFight(g) {
  const f = g.fights[g.fights.length - 1]
  if (!f) return g
  return { ...g, ...f.prev, fights: g.fights.slice(0, -1), stage: 'hub', loot: null, msg: null }
}

/* ---------- podsumowanie ---------- */
export const isEmpty = g => !g.fights.length && !g.fates.length && !g.got.length
export function summarize(g, cards, result) {
  const o = ownStats(cards, g)
  return {
    id: g.id, end: Date.now(), result, cid: g.cid, name: cards[g.cid]?.name || `#${g.cid}`,
    atk: o.DPS, hp: o.HP, agi: o.PR, items: g.items, multi: g.multi, got: g.got, ult: g.ult, tokens: g.tokens,
    fates: g.fates, fights: g.fights.map(({ prev, ...f }) => f),
  }
}
export function totals(sum) {
  const duels = sum.fights.flatMap(f => f.opps)
  const moves = {}
  for (const f of sum.fights) for (const [n, c] of Object.entries(f.moves)) moves[n] = (moves[n] || 0) + c
  return {
    won: duels.filter(d => d.won).length, lost: duels.filter(d => !d.won).length,
    dealt: duels.reduce((a, d) => a + d.dealt, 0), taken: duels.reduce((a, d) => a + d.taken, 0),
    turns: duels.reduce((a, d) => a + d.turns, 0), max: sum.fights.reduce((a, f) => Math.max(a, f.max), 0),
    moves: Object.entries(moves).sort((a, b) => b[1] - a[1]),
    fates: FATES.map(c => ({ c, n: sum.fates.filter(f => f.c === c).length })),
  }
}
