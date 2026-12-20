// Silnik symulacji The Call of Primeval (jeden gracz, bez pojedynków).
// Ten sam plik działa w przeglądarce (Web Worker) i w Node (testy masowe).

export const ZONES = ['alpha', 'theta', 'lambda', 'sigma', 'omega']
export const ZONE_LABEL = ['Alpha', 'Theta', 'Lambda', 'Sigma', 'Omega']
const ZONE_FIELDS = [[1, 30], [31, 55], [56, 75], [76, 90], [91, 100]]
const ITEMS = { alpha: [6, 20], theta: [35, 46], lambda: [57, 65], sigma: [75, 82], omega: [89, 91] }
const MOBS = { alpha: [21, 34], theta: [47, 56], lambda: [66, 74], sigma: [83, 88], omega: [92, 95] }
const PRICE = { alpha: 2, theta: 4, lambda: 7, sigma: 11, omega: 20 }
const COIN_FIGHT = { alpha: 2, theta: 3, lambda: 5, sigma: 8, omega: 14 }
const COIN_CHEST = { alpha: 4, theta: 6, lambda: 7, sigma: 9, omega: 15 }
const MANA0 = [1, 3, 5, 7, 8]
const range = ([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const ITEM_ZONE = {}
for (const z of ZONES) for (const i of range(ITEMS[z])) ITEM_ZONE[i] = z

export const QUEST_DEFS = {
  seria:     { name: 'Seria zwycięstw',      p: { n: 3 },                 text: p => `Wygraj ${p.n} walki z rzędu.` },
  pogromca:  { name: 'Pogromca',             p: { n: 3, hp: 100 },        text: p => `Pokonaj ${p.n} moby z co najmniej ${p.hp} życia.` },
  mistrz:    { name: 'Mistrz umiejętności',  p: { n: 3 },                 text: p => `W jednej walce użyj ${p.n} różnych umiejętności.` },
  wytrwaly:  { name: 'Wytrwały',             p: { turns: 5, zone: 0 },    text: p => `Wygraj walkę trwającą co najmniej ${p.turns} tur (od strefy ${ZONE_LABEL[p.zone]}).` },
  nietkniety:{ name: 'Nietknięty',           p: { zone: 3 },              text: p => `Wejdź do strefy ${ZONE_LABEL[p.zone]} z 3 żetonami życia.` },
  bez:       { name: 'Bez potknięcia',       p: { zones: 1 },             text: p => `Przejdź ${p.zones} ${p.zones === 1 ? 'strefę' : 'strefy z rzędu'} (od Thety) bez zużycia żetonu.` },
  handlarz:  { name: 'Handlarz',             p: { n: 3, auto: 1 },        text: p => `Sprzedaj ${p.n} itemy${p.auto ? '' : ' w sklepie (automatyczna sprzedaż się nie liczy)'}.` },
  danina:    { name: 'Danina',               p: { coins: 20 },            text: p => `Oddaj GM-owi ${p.coins} monet naraz.` },
  zbieracz:  { name: 'Zbieracz',             p: { n: 6 },                 text: p => `Zdobądź łącznie ${p.n} itemów.` },
  wszech:    { name: 'Wszechstronny',        p: { zones: 3 },             text: p => `Miej naraz itemy z ${p.zones} różnych stref.` },
}

export function defaultConfig() {
  return {
    mode: 'any',          // 'any' = wszyscy mają 10 questów, wygrywa dowolne `need`; 'draw' = każdy losuje `need` i musi wykonać wszystkie
    need: 5,
    questsEndGame: true,
    events: true,         // eventy przy karcie „Przejście”
    eventChance: 0.5,     // jak często GM losuje event (reszta: nic się nie dzieje)
    players: 4,           // liczba graczy (wpływa na event 19)
    quests: Object.fromEntries(Object.entries(QUEST_DEFS).map(([k, d]) => [k, { on: true, ...d.p }])),
  }
}

// Propozycja poprawek questów (do zatwierdzenia)
export function proposalConfig() {
  const c = defaultConfig()
  c.mode = 'draw'
  Object.assign(c.quests.seria, { n: 4 })
  Object.assign(c.quests.pogromca, { n: 2 })
  Object.assign(c.quests.wytrwaly, { zone: 2 })
  Object.assign(c.quests.bez, { zones: 2 })
  Object.assign(c.quests.handlarz, { n: 4, auto: 0 })
  Object.assign(c.quests.zbieracz, { n: 10 })
  return c
}

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const num = v => (/^\d+$/.test(String(v ?? '')) ? Number(v) : 0)
const zoneOf = f => { for (let i = 0; i < 5; i++) if (f >= ZONE_FIELDS[i][0] && f <= ZONE_FIELDS[i][1]) return i; return 4 }
const itemValue = (C, i) => num(C[i].atk) * 3 + num(C[i].hp) + num(C[i].agi) * 2

// cards: { [id]: { atk, hp, agi } } (wartości jak w bazie: liczby jako tekst, '-' lub null = brak)
export function playOne(C, cid, cfg, R) {
  const d6 = () => 1 + Math.floor(R() * 6)
  const pick = arr => arr[Math.floor(R() * arr.length)]
  const Q = cfg.quests
  const active = Object.keys(Q).filter(k => Q[k].on)
  let need = null
  if (cfg.mode === 'draw') {
    const pool = [...active]; need = new Set()
    while (need.size < Math.min(cfg.need, pool.length)) need.add(pool.splice(Math.floor(R() * pool.length), 1)[0])
  }
  const p = {
    field: 1, tokens: 3, coins: cid === 3 ? 0 : 2, cap: cid === 3 ? 60 : 40, items: [],
    itemDeck: Object.fromEntries(ZONES.map(z => [z, range(ITEMS[z])])),
    mobDeck: Object.fromEntries(ZONES.map(z => [z, range(MOBS[z])])),
    done: {}, turn: 0, skip: 0, back: 0, dbl: false, extra: false, forceFight: false, nextHpMinus: 0, events: 0, streak: 0, big: 0, sold: 0, gained: 0, zoneClean: true, cleanRun: 0, deaths: 0, fights: 0,
  }
  const bAtk = num(C[cid].atk), bHp = num(C[cid].hp), bAgi = cid === 4 ? 1 : num(C[cid].agi)
  const sum = k => p.items.reduce((s, i) => s + num(C[i][k]), 0)
  const atk = () => bAtk + sum('atk'), maxhp = () => bHp + sum('hp'), agi = () => bAgi + sum('agi')
  const quest = k => { if (Q[k]?.on && !(k in p.done)) p.done[k] = p.turn }
  const finished = () => need ? [...need].every(k => k in p.done) : Object.keys(p.done).length >= cfg.need

  const addCoins = n => {
    p.coins = Math.min(p.cap, p.coins + n)
    if (Q.danina.on && !('danina' in p.done) && (!need || need.has('danina')) && p.coins >= Q.danina.coins) {
      p.coins -= Q.danina.coins; quest('danina')
    }
  }
  const sell = (i, auto) => {
    p.items.splice(p.items.indexOf(i), 1)
    const z = ITEM_ZONE[i]
    p.itemDeck[z].push(i)
    if (p.coins >= p.cap) return
    addCoins(PRICE[z])
    if (!auto || Q.handlarz.auto) { p.sold++; if (p.sold >= Q.handlarz.n) quest('handlarz') }
  }
  const gainItem = i => {
    p.items.push(i); p.gained++
    if (p.gained >= Q.zbieracz.n) quest('zbieracz')
    if (p.items.length > 5) sell(p.items.reduce((a, b) => (itemValue(C, a) <= itemValue(C, b) ? a : b)), true)
    if (new Set(p.items.map(x => ITEM_ZONE[x])).size >= Q.wszech.zones) quest('wszech')
  }
  const drawItem = zi => {
    const deck = p.itemDeck[ZONES[zi]]
    if (!deck.length) return null
    return deck.splice(Math.floor(R() * deck.length), 1)[0]
  }
  const reward = (zi, chest) => {
    if (R() < 0.5) { const i = drawItem(zi); if (i != null) return gainItem(i) }
    addCoins((chest ? COIN_CHEST : COIN_FIGHT)[ZONES[zi]])
  }
  const sample = (arr, n) => { const a = [...arr], out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(R() * a.length), 1)[0]); return out }
  const shop = zi => {
    const cur = ZONES[zi], prev = ZONES[Math.max(0, zi - 1)]
    let offer = sample(p.itemDeck[cur], 3)
    offer = offer.concat(sample(p.itemDeck[prev].filter(i => !offer.includes(i)), 2))
    offer.sort((a, b) => itemValue(C, b) - itemValue(C, a))
    for (const i of offer) {
      const price = PRICE[ITEM_ZONE[i]]
      if (p.items.length >= 5) {
        const worst = p.items.reduce((a, b) => (itemValue(C, a) <= itemValue(C, b) ? a : b))
        if (itemValue(C, i) <= itemValue(C, worst) || p.coins + PRICE[ITEM_ZONE[worst]] < price) continue
        sell(worst, false)
      }
      if (p.coins < price || itemValue(C, i) <= 0) continue
      p.coins -= price
      const d = p.itemDeck[ITEM_ZONE[i]]; d.splice(d.indexOf(i), 1)
      gainItem(i)
    }
  }
  const mobStats = m => (m === 70 ? [atk(), 2 * maxhp(), agi()] : [num(C[m].atk), num(C[m].hp), num(C[m].agi)])
  const wants = k => Q[k]?.on && !(k in p.done) && (!need || need.has(k))

  function fight(m, unlocked, hpIn, manaIn) {
    const zi = zoneOf(p.field)
    let [matk, mhp, magi] = mobStats(m)
    const DPS = atk(), HPm = maxhp(), PR = agi(), Cn = Math.min(p.coins, 30)
    let hp = hpIn ?? HPm, mana = manaIn ?? MANA0[zi]
    if (hpIn == null && p.nextHpMinus) { hp = Math.max(1, hp - p.nextHpMinus); p.nextHpMinus = 0 }
    let fury = 0, dodge = 0, half = false, armor = false, turns = 0
    const used = new Set()
    const first = cid === 4 ? true : PR !== magi ? PR > magi : d6() >= 4
    const dbl = PR >= 2 * magi
    const ev = k => {
      const PRx = PR + fury
      switch (cid) {
        case 1: return [DPS + 7, (3 * DPS + 25) / 2, 2 * (DPS + HPm + PRx) + 3.5, null, 2 * DPS][k - 1]
        case 2: return [DPS + 3.5 + PR, DPS + HPm + PR * 3.5, 2 * (DPS + HPm + PR) + 9, 3 * (DPS + HPm + PR), (DPS + HPm + PR) * 3.5][k - 1]
        case 3: return [DPS + 7 + Cn, null, null, (DPS + HPm + Cn) * 2.5, (Cn * 3.5 + HPm) * 3.5][k - 1]
        case 4: return [DPS + 3 + 1.5 * magi + 5.25, DPS + (magi + 1) * 3.5, 12.25 + magi + matk + DPS, null, (matk + magi + DPS + HPm + PR) * 3.5][k - 1]
        case 5: return [DPS * 1.5, null, HPm * 3.5, DPS * 3.5 + HPm, (DPS * 3.5 + 3.5 + HPm) * 2][k - 1]
        default: return DPS
      }
    }
    const act = k => {
      const r = d6(), PRx = PR + fury
      if (cid === 1) {
        if (k === 1) return DPS + 2 * r
        if (k === 2) return r % 2 ? DPS * 2 : DPS + 25
        if (k === 3) return 2 * (DPS + HPm + PRx) + r
        if (k === 4) { hp = Math.max(hp, Math.min(HPm, hp + (r + d6()) * d6())); return 0 }
        if (k === 5) { fury = r % 2 ? r + 5 : r * 2; hp = Math.max(hp, Math.min(hp * 2, HPm * 2)); return DPS * 2 }
      }
      if (cid === 2) return [DPS + r + PR, DPS + HPm + PR * r, 2 * (DPS + HPm + PR) + 9, 3 * (DPS + HPm + PR), (DPS + HPm + PR) * r][k - 1]
      if (cid === 3) {
        if (k === 1) return DPS + 2 * r + Cn
        if (k === 2) { hp = Math.max(hp, Math.min(HPm, hp + Cn + r)); return 0 }
        if (k === 3) return 0
        if (k === 4) return (DPS + HPm + Cn) * (r % 2 ? 3 : 2)
        if (k === 5) return ((r % 2 ? Cn * 3 : Cn * 4) + HPm) * d6()
      }
      if (cid === 4) {
        if (k === 1) return r % 2 ? DPS + 3 * r : DPS + 3 * magi
        if (k === 2) return DPS + (magi + 1) * r
        if (k === 3) return r * d6() + magi + matk + DPS
        if (k === 4) { if (r % 2 === 0) hp = 2 * HPm; else dodge = 2; return 0 }
        if (k === 5) return (matk + magi + DPS + HPm + PR) * r
      }
      if (cid === 5) {
        if (k === 1) { if (r % 2) { half = true; return DPS } return DPS * 2 }
        if (k === 2) { armor = true; return 0 }
        if (k === 3) return HPm * r
        if (k === 4) return DPS * r + HPm
        if (k === 5) return (DPS * r + d6() + HPm) * 2
      }
      return DPS
    }
    const HEAL = { 1: 4, 3: 2, 4: 4 }
    const playerTurn = () => {
      turns++
      if (turns > 1) mana++
      if (turns === 1 && dbl) { mhp -= 2 * DPS; return }
      const avail = dodge ? [] : [1, 2, 3, 4, 5].filter(k => k <= unlocked && k <= mana)
      let choice = 0
      const W = Q.wytrwaly
      if (wants('wytrwaly') && zi >= W.zone && turns < W.turns && hp > matk * (W.turns + 1 - turns) + 0.2 * HPm && mhp > DPS) choice = 0
      else if (wants('mistrz') && unlocked >= Q.mistrz.n) {
        const unused = avail.filter(k => !used.has(k))
        if (unused.length) choice = Math.min(...unused)
        else { let b = [DPS, 0]; for (const k of avail) { const e = ev(k); if (e != null && e > b[0]) b = [e, k] } choice = b[1] }
      } else if (HEAL[cid] && avail.includes(HEAL[cid]) && hp < 0.35 * HPm && mhp > DPS) choice = HEAL[cid]
      else if (mhp > DPS) { let b = [DPS, 0]; for (const k of avail) { const e = ev(k); if (e != null && e > b[0]) b = [e, k] } choice = b[1] }
      if (choice) {
        mana -= choice; used.add(choice); mhp -= act(choice)
        if (used.size >= Q.mistrz.n) quest('mistrz')
      } else mhp -= DPS
    }
    const mobTurn = () => {
      if (dodge) { dodge--; return }
      let dmg = matk
      if (armor) { armor = false; const X = matk - d6() * d6(); if (X > 0) dmg = matk - X; else if (X === 0) dmg = 0; else { mhp += X; dmg = 0 } }
      if (half) { half = false; dmg = Math.floor(dmg / 2) }
      hp -= dmg
    }
    for (;;) {
      if (first) { playerTurn(); if (mhp <= 0) return [true, hp, turns]; mobTurn(); if (hp <= 0) return [false, 0, turns] }
      else { mobTurn(); if (hp <= 0) return [false, 0, turns]; playerTurn(); if (mhp <= 0) return [true, hp, turns] }
      if (turns > 60) return [false, 0, turns]
    }
  }

  const afterFight = (won, turns, mobHp) => {
    p.fights++
    if (!won) { p.streak = 0; return }
    p.streak++
    if (p.streak >= Q.seria.n) quest('seria')
    if (turns >= Q.wytrwaly.turns && zoneOf(p.field) >= Q.wytrwaly.zone) quest('wytrwaly')
    if (mobHp >= Q.pogromca.hp && ++p.big >= Q.pogromca.n) quest('pogromca')
  }
  const die = () => {
    p.tokens--; p.deaths++; p.zoneClean = false
    if (p.tokens < 0) return false
    p.field = ZONE_FIELDS[zoneOf(p.field)][0]
    return true
  }
  const end = how => ({ how, turn: p.turn, done: p.done, deaths: p.deaths, fights: p.fights, events: p.events })

  const tryGain = (i) => { if (i == null) return; gainItem(i) }
  const randomItemAnyZone = (maxZone, notOwned) => {
    const pool = []
    for (let z = 0; z <= maxZone; z++) for (const i of p.itemDeck[ZONES[z]]) pool.push(i)
    if (!pool.length) return null
    const i = pool[Math.floor(R() * pool.length)]
    const d = p.itemDeck[ITEM_ZONE[i]]; d.splice(d.indexOf(i), 1)
    return i
  }
  const worstVal = () => (p.items.length < 5 ? -1 : Math.min(...p.items.map(i => itemValue(C, i))))

  // Eventy (karta „Przejście”). Gracz podejmuje rozsądne decyzje.
  const event = zi => {
    p.events++
    const e = 1 + Math.floor(R() * 20)
    switch (e) {
      case 1: if (R() < 0.5) addCoins(COIN_CHEST[ZONES[zi]]); break
      case 2: if (agi() <= 5 && p.items.length) { const i = p.items[Math.floor(R() * p.items.length)]; p.items.splice(p.items.indexOf(i), 1); p.itemDeck[ITEM_ZONE[i]].push(i) } break
      case 3: if (p.coins >= 1) { p.coins -= 1; p.extra = true } break
      case 4: break                                        // grzyb ±5 pól: średnio zero, gracz nie je
      case 5: if (p.items.length < 5) { p.skip++; if (R() < 0.5) tryGain(drawItem(zi)) } break
      case 6: break                                        // zaraza działa na innych graczy
      case 7: break                                        // gracz nie płaci rolnikowi
      case 8: if (maxhp() >= 25) addCoins(5); break
      case 9: if (!(agi() > 7 || atk() > 20)) p.skip++; break
      case 10: break                                       // halucynacja bez skutków
      case 11: {                                           // licytacja: gracz kupuje po cenie strefy, jeśli item jest lepszy
        const i = randomItemAnyZone(3)
        if (i != null) {
          const price = PRICE[ITEM_ZONE[i]]
          if (p.coins >= price && itemValue(C, i) > worstVal()) {
            p.coins -= price
            if (p.items.length >= 5) sell(p.items.reduce((a, b) => (itemValue(C, a) <= itemValue(C, b) ? a : b)), false)
            gainItem(i)
          } else p.itemDeck[ITEM_ZONE[i]].push(i)
        }
        break
      }
      case 12: shop(zi); break
      case 13: if (maxhp() > 40 && agi() > 5) p.dbl = true; break
      case 14: if (p.tokens < 3 && p.coins >= 10) { p.coins -= 10; p.tokens++ } break
      case 15: {                                           // zjeść (powrót na początek strefy) albo 2 ruchy do tyłu
        const start = ZONE_FIELDS[zi][0]
        if (p.field - start <= 14) p.field = start; else p.back = 2
        break
      }
      case 16: if (atk() <= 20) p.coins = Math.max(0, p.coins - 6); break
      case 17: p.forceFight = true; break
      case 18: if (p.items.includes(44)) p.skip += 3; break
      case 19: if (R() < 1 / Math.max(1, cfg.players)) addCoins(5); break
      case 20: {                                           // kradzież z posągu, jeśli item się opłaca
        {
          const i = randomItemAnyZone(3)
          if (i != null) {
            if (itemValue(C, i) > worstVal()) { gainItem(i); p.nextHpMinus = 5 }
            else p.itemDeck[ITEM_ZONE[i]].push(i)
          }
        }
        break
      }
    }
  }

  // Jeden ruch z rozpatrzeniem pola. Zwraca wynik gry albo null.
  const step = () => {
    const oldZ = zoneOf(p.field)
    let r = d6()
    if (p.dbl) { r *= 2; p.dbl = false }
    let f
    if (p.back > 0) { p.back--; f = Math.max(1, p.field - r) }
    else { f = p.field + r; if (f > 100) f = 200 - f }
    p.field = f
    const zi = zoneOf(f)
    if (zi > oldZ) {
      if (oldZ >= 1) {
        if (p.zoneClean) { if (++p.cleanRun >= Q.bez.zones) quest('bez') } else p.cleanRun = 0
      }
      p.zoneClean = true
      if (zi === Q.nietkniety.zone && p.tokens === 3) quest('nietkniety')
    }
    if (f === 1) return null                               // pole startowe: brak karty losu
    const last = f === 100
    let card = pick(last ? ['p', 's', 'c'] : ['p', 's', 'c', 'w'])
    if (p.forceFight && !last) { card = 'w'; p.forceFight = false }
    if (card === 's') shop(zi)
    else if (card === 'c') reward(zi, true)
    else if (card === 'p') { if (cfg.events && R() < cfg.eventChance) event(zi) }
    else if (card === 'w') {
      const deck = p.mobDeck[ZONES[zi]]
      if (deck.length) {
        const m = pick(deck)
        const [won, , t] = fight(m, zi + 1)
        afterFight(won, t, mobStats(m)[1])
        if (won) { deck.splice(deck.indexOf(m), 1); reward(zi, false) }
        else if (!die()) return end('odpadł')
      }
    }
    if (cfg.questsEndGame && finished()) return end('kielichy')
    if (last) {
      const [w1, hp1, t1] = fight(97, 5)
      afterFight(w1, t1, num(C[97].hp))
      if (w1) {
        const [w2, , t2] = fight(96, 5, hp1, MANA0[4])
        afterFight(w2, t2, num(C[96].hp))
        if (w2) return end('boss')
      }
      if (!die()) return end('odpadł')
    }
    if (cfg.questsEndGame && finished()) return end('kielichy')
    return null
  }

  while (p.turn < 400) {
    p.turn++
    if (p.skip > 0) { p.skip--; continue }
    let r = step()
    if (r) return r
    let guard = 0
    while (p.extra && guard++ < 5) { p.extra = false; r = step(); if (r) return r }
  }
  return end('limit')
}

// Zbiorcze statystyki dla jednej postaci
export function runMany(C, cid, cfg, n, seed, onProgress) {
  const R = rng(seed)
  const how = {}, turnsBy = {}, qCount = {}, qTurns = {}
  let deaths = 0, fights = 0, events = 0
  for (let g = 0; g < n; g++) {
    const r = playOne(C, cid, cfg, R)
    how[r.how] = (how[r.how] || 0) + 1
    ;(turnsBy[r.how] ||= []).push(r.turn)
    deaths += r.deaths; fights += r.fights; events += r.events
    for (const [q, t] of Object.entries(r.done)) { qCount[q] = (qCount[q] || 0) + 1; (qTurns[q] ||= []).push(t) }
    if (onProgress && g % 2000 === 1999) onProgress(g + 1)
  }
  const med = a => { if (!a?.length) return null; const s = Int32Array.from(a).sort(); return s[s.length >> 1] }
  return {
    n,
    how: Object.fromEntries(Object.entries(how).map(([k, v]) => [k, v / n])),
    medTurn: Object.fromEntries(Object.entries(turnsBy).map(([k, v]) => [k, med(v)])),
    quests: Object.fromEntries(Object.keys(QUEST_DEFS).map(q => [q, { p: (qCount[q] || 0) / n, t: med(qTurns[q]) }])),
    deaths: deaths / n, fights: fights / n, events: events / n,
  }
}
