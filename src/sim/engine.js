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

export const TIERS = { easy: 'Łatwy', medium: 'Średni', hard: 'Trudny' }
export const QUEST_DEFS = {
  handlarz:  { tier: 'easy',   name: 'Handlarz',             p: { n: 3, auto: 0 },     text: p => `Sprzedaj ${p.n} itemy${p.auto ? '' : ' w sklepie (automatyczna sprzedaż się nie liczy)'}.` },
  zbieracz:  { tier: 'easy',   name: 'Zbieracz',             p: { n: 8 },              text: p => `Zdobądź łącznie ${p.n} itemów.` },
  wszech:    { tier: 'easy',   name: 'Wszechstronny',        p: { zones: 3 },          text: p => `Miej naraz itemy z ${p.zones} różnych stref.` },
  danina:    { tier: 'easy',   name: 'Danina',               p: { coins: 20 },         text: p => `Oddaj GM-owi ${p.coins} monet naraz.` },
  seria:     { tier: 'easy',   name: 'Seria zwycięstw',      p: { n: 4 },              text: p => `Wygraj ${p.n} walki z rzędu.` },
  kupiec:    { tier: 'easy',   name: 'Kupiec',               p: { n: 4 },              text: p => `Kup łącznie ${p.n} itemy w sklepach.` },
  poszuk:    { tier: 'easy',   name: 'Poszukiwacz skarbów',  p: { n: 3 },              text: p => `Zdobądź ze skrzyń łącznie ${p.n} itemy.` },
  proba:     { tier: 'easy',   name: 'Próba siły',           p: { n: 2, zone: 1 },     text: p => `Wygraj ${p.n} walki bez umiejętności (od strefy ${ZONE_LABEL[p.zone]}).` },
  mysliwy:   { tier: 'easy',   name: 'Myśliwy stref',        p: { zones: 3 },          text: p => `Pokonaj moba w ${p.zones} różnych strefach.` },
  skarbnik:  { tier: 'easy',   name: 'Skarbnik',             p: { coins: 30 },         text: p => `Miej naraz ${p.coins} monet.` },
  wlosek:    { tier: 'easy',   name: 'Na włosku',            p: { hp: 10 },            text: p => `Wygraj walkę, mając na koniec najwyżej ${p.hp} życia.` },
  kolekcj:   { tier: 'easy',   name: 'Kolekcjoner strefy',   p: { n: 3 },              text: p => `Miej naraz ${p.n} itemy z tej samej strefy.` },
  mistrz:    { tier: 'medium', name: 'Mistrz umiejętności',  p: { n: 3 },              text: p => `W jednej walce użyj ${p.n} różnych umiejętności.` },
  bez:       { tier: 'medium', name: 'Bez potknięcia',       p: { zones: 2 },          text: p => `Przejdź ${p.zones} ${p.zones === 1 ? 'strefę' : 'strefy z rzędu'} (od Thety) bez zużycia żetonu.` },
  pogromca:  { tier: 'medium', name: 'Pogromca',             p: { n: 3, hp: 100 },     text: p => `Pokonaj ${p.n} moby z co najmniej ${p.hp} życia.` },
  bogacz:    { tier: 'medium', name: 'Bogacz',               p: { coins: 40 },         text: p => `Miej naraz ${p.coins} monet.` },
  nietkniety:{ tier: 'hard',   name: 'Nietknięty',           p: { zone: 4 },           text: p => `Wejdź do strefy ${ZONE_LABEL[p.zone]} z 3 żetonami życia.` },
  wytrwaly:  { tier: 'hard',   name: 'Wytrwały',             p: { turns: 7, zone: 3 }, text: p => `Wygraj walkę trwającą co najmniej ${p.turns} tur (od strefy ${ZONE_LABEL[p.zone]}).` },
  inwestor:  { tier: 'hard',   name: 'Inwestor',             p: { n: 1, zone: 4 },     text: p => `Kup ${p.n === 1 ? 'item' : p.n + ' itemy'} ze strefy ${ZONE_LABEL[p.zone]}.` },
  mecenas:   { tier: 'hard',   name: 'Mecenas',              p: { coins: 60 },         text: p => `Wydaj łącznie ${p.coins} monet w sklepach i na licytacjach.` },
}

// Ustawienia po strojeniu (nadpisywane po symulacjach)
export const TUNED = {"handlarz": {"n": 5}, "zbieracz": {"n": 12}, "wszech": {"zones": 3}, "danina": {"coins": 25}, "seria": {"n": 5}, "kupiec": {"n": 7}, "poszuk": {"n": 3}, "proba": {"n": 1, "zone": 1}, "mysliwy": {"zones": 4}, "skarbnik": {"coins": 30}, "wlosek": {"hp": 10}, "kolekcj": {"n": 4}, "mistrz": {"n": 3}, "bez": {"zones": 3}, "bogacz": {"coins": 40}, "nietkniety": {"zone": 4, "tier": "medium"}, "pogromca": {"n": 5, "hp": 150, "tier": "hard"}, "wytrwaly": {"turns": 5, "zone": 4}, "inwestor": {"n": 3}, "mecenas": {"coins": 100}}

export function defaultConfig() {
  return {
    mode: 'tiers',        // 'tiers' = losowanie według poziomów; 'draw' = każdy losuje `need` z całej puli; 'any' = wszyscy mają wszystkie, wystarczy `need`
    tiers: { easy: 3, medium: 1, hard: 1 },
    need: 5,
    questsEndGame: true,
    events: true,         // eventy przy karcie „Przejście”
    duels: true,          // pojedynki na rany, gdy gracze staną na tym samym polu
    duelWounds: 3,        // ile ran trzeba zadać, żeby wygrać pojedynek
    duelCoins: 10,        // ile monet najwyżej zabiera zwycięzca
    ultimates: true,      // karty ultimate (098–102)
    eventChance: 0.5,     // jak często GM losuje event (reszta: nic się nie dzieje)
    players: 4,           // liczba graczy w grze (2–4)
    statOverrides: {},    // zmiany statystyk postaci tylko w symulacji, np. { 3: { hp: '28' } }
    quests: Object.fromEntries(Object.entries(QUEST_DEFS).map(([k, d]) => [k, { on: true, tier: d.tier, ...d.p, ...(TUNED?.[k] || {}) }])),
  }
}
// wartości wyjściowe (przed strojeniem)
export function initialConfig() {
  const c = defaultConfig()
  c.quests = Object.fromEntries(Object.entries(QUEST_DEFS).map(([k, d]) => [k, { on: true, tier: d.tier, ...d.p }]))
  return c
}

const shuffle = (arr, R) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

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
// Karty ultimate: numer moba, który ją daje (pierwszy gracz, który go pokona) → numer karty
export const ULT_FROM = { 24: 98, 54: 99, 70: 100, 88: 101, 94: 102 }
export const ULT_NAMES = { 98: 'Choroba Wampiryzmu', 99: 'Kompas Losu', 100: 'Odbicie z Lustra', 101: 'Przydatna Torba', 102: 'Zaklęcie Mnogości' }
export const EVENT_NAMES = ['Aż po grób', 'Okazja czyni złodzieja', 'Jak mysz kościelna', 'Lepszy rydz niż nic', 'Tonący brzytwy się chwyta', 'Wsi spokojna, wsi wesoła', 'Niebo nie jest limitem', 'Co ma wisieć', 'Na rozstaju dróg', 'Ni to muchomor, ni pieczarka', 'Kto nie ryzykuje', 'Co w rączki wpadnie', 'Otwórz oczy i patrz…', 'Kurwa kurwie łba nie urwie', 'Do trzech razy sztuka?', 'O dwóch takich…', 'Wściekłość piękności szkodzi', 'Kto szuka, ten znajdzie', 'Zawody wyciągania ekhem… z wody', 'Umarł król…']
const CARD_NAMES = { p: 'Przejście', s: 'Sklepikarz', c: 'Skrzynia', w: 'Walka' }
const backToDeck = (p, i) => { const d = p.itemDeck[ITEM_ZONE[i]]; if (!d.includes(i)) d.push(i) }   // bez podwójnych kart w talii
const itemValue = (C, i) => num(C[i].atk) * 3 + num(C[i].hp) + num(C[i].agi) * 2

// cards: { [id]: { atk, hp, agi } } (wartości jak w bazie: liczby jako tekst, '-' lub null = brak)
export function createPlayer(C, cid, cfg, R, game) {
  let rollRec = null                                       // zapis rzutów do przebiegu walki (Panel gracza)
  const d6 = () => { const r = 1 + Math.floor(R() * 6); if (rollRec) rollRec.push(r); return r }
  const pick = arr => arr[Math.floor(R() * arr.length)]
  const Q = cfg.quests
  const active = Object.keys(Q).filter(k => Q[k].on)
  let need = null
  if (cfg.mode === 'draw') {
    const pool = [...active]; need = new Set()
    while (need.size < Math.min(cfg.need, pool.length)) need.add(pool.splice(Math.floor(R() * pool.length), 1)[0])
  } else if (cfg.mode === 'tiers') {
    need = new Set()
    for (const [t, k] of Object.entries(cfg.tiers)) {
      const pool = active.filter(q => (Q[q].tier || QUEST_DEFS[q].tier) === t)
      for (let i = 0; i < k && pool.length; i++) need.add(pool.splice(Math.floor(R() * pool.length), 1)[0])
    }
  }
  const p = {
    field: 1, tokens: 3, coins: cid === 3 ? 0 : 2, cap: cid === 3 ? 60 : 40, items: [],
    itemDeck: Object.fromEntries(ZONES.map(z => [z, range(ITEMS[z])])),
    mobDeck: Object.fromEntries(ZONES.map(z => [z, range(MOBS[z])])),
    done: {}, turn: 0, goSecond: false, skip: 0, back: 0, dbl: false, extra: false, forceFight: false, nextHpMinus: 0, nextMana: 0, ward: false, duels: 0, duelWins: 0, events: 0, streak: 0, big: 0, sold: 0, gained: 0, zoneClean: true, cleanRun: 0, deaths: 0, fights: 0, bought: 0, invBought: 0, spent: 0, chestItems: 0, noSkillWins: 0, huntZones: new Set(), ult: new Set(), multi: null, ultTurn: {},
  }
  const bAtk = num(C[cid].atk), bHp = num(C[cid].hp), bAgi = cid === 4 ? 1 : num(C[cid].agi)
  const sum = k => p.items.reduce((s, i) => s + num(C[i][k]) * (i === p.multi ? 4 : 1), 0)
  const has = u => p.ult.has(u)
  const LIM = () => (has(101) ? 6 : 5)                    // Przydatna Torba: 6 miejsc na itemy
  const val = i => itemValue(C, i) * (i === p.multi ? 4 : 1)
  const worstItem = () => p.items.reduce((a, b) => (val(a) <= val(b) ? a : b))
  const ultState = game ? (game.ult ||= {}) : (p.ultLocal = {})
  const takeUlt = m => {                                  // pierwszy, kto pokona wskazanego moba, dostaje kartę ultimate
    const u = ULT_FROM[m]
    if (!cfg.ultimates || !u || ultState[u]) return
    ultState[u] = cid; p.ult.add(u); p.ultTurn[u] = p.turn
    L(`Zdobywa kartę ultimate: ${ULT_NAMES[u]}`, 'ult')
    if (u === 102) pickMulti()
  }
  const pickMulti = () => { if (!p.multiUsed && p.items.length) p.multiUsed = true, p.multi = p.items.reduce((a, b) => (itemValue(C, a) >= itemValue(C, b) ? a : b)) }
  const lose = i => { if (i === p.multi) p.multi = null }   // zaczarowany item opuszcza gracza: efekt przepada
  const atk = () => bAtk + sum('atk'), maxhp = () => bHp + sum('hp'), agi = () => bAgi + sum('agi')
  let trial = false
  const nm = i => C[i]?.name || `#${i}`
  const L = (t, k = '') => { if (game?.rec && !trial) game.cur.push({ cid, t, k }) }
  const quest = k => { if (trial) return; if (Q[k]?.on && !(k in p.done)) { p.done[k] = p.turn; if (!need || need.has(k)) L(`Quest wykonany: ${QUEST_DEFS[k].name}. Kielich ${[...(need || [])].filter(q => q in p.done).length}/${need ? need.size : cfg.need}`, 'quest') } }
  const finished = () => need ? [...need].every(k => k in p.done) : Object.keys(p.done).length >= cfg.need

  const wants = k => Q[k]?.on && !(k in p.done) && (!need || need.has(k))
  const holdCoins = () => (wants('skarbnik') ? Q.skarbnik.coins : 0) || (wants('bogacz') ? Q.bogacz.coins : 0)
  const addCoins = n => {
    p.coins = Math.min(p.cap, p.coins + n)
    if (p.coins >= Q.skarbnik.coins) quest('skarbnik')
    if (p.coins >= Q.bogacz.coins) quest('bogacz')
    if (wants('danina') && !holdCoins() && p.coins >= Q.danina.coins) { p.coins -= Q.danina.coins; L(`Oddaje GM-owi ${Q.danina.coins} monet (Danina)`); quest('danina') }
  }
  const spend = n => { p.coins -= n; p.spent += n; if (p.spent >= Q.mecenas.coins) quest('mecenas') }
  const sell = (i, auto) => {
    p.items.splice(p.items.indexOf(i), 1); lose(i)
    const z = ITEM_ZONE[i]
    backToDeck(p, i)
    if (p.coins >= p.cap) { L(`Odrzuca ${nm(i)} (pełny portfel)`); return }
    L(`Sprzedaje ${nm(i)} za ${PRICE[z]}`)
    addCoins(PRICE[z])
    if (!auto || Q.handlarz.auto) { p.sold++; if (p.sold >= Q.handlarz.n) quest('handlarz') }
  }
  const gainItem = i => {
    p.items.push(i); p.gained++
    if (p.gained >= Q.zbieracz.n) quest('zbieracz')
    if (p.items.length > LIM()) sell(worstItem(), true)
    if (has(102)) pickMulti()
    if (new Set(p.items.map(x => ITEM_ZONE[x])).size >= Q.wszech.zones) quest('wszech')
    const cnt = {}; for (const x of p.items) cnt[ITEM_ZONE[x]] = (cnt[ITEM_ZONE[x]] || 0) + 1
    if (Math.max(0, ...Object.values(cnt)) >= Q.kolekcj.n) quest('kolekcj')
  }
  const drawItem = zi => {
    const deck = p.itemDeck[ZONES[zi]]
    const free = deck.filter(i => !p.items.includes(i))      // nie można mieć dwóch takich samych itemów
    if (!free.length) return null
    const i = free[Math.floor(R() * free.length)]
    return deck.splice(deck.indexOf(i), 1)[0]
  }
  const reward = (zi, chest) => {
    if (R() < 0.5) { const i = drawItem(zi); if (i != null) { L(`Dostaje item: ${nm(i)}`, 'item'); if (chest && ++p.chestItems >= Q.poszuk.n) quest('poszuk'); return gainItem(i) } }
    L(`Dostaje ${(chest ? COIN_CHEST : COIN_FIGHT)[ZONES[zi]]} monet`, 'coin')
    addCoins((chest ? COIN_CHEST : COIN_FIGHT)[ZONES[zi]])
  }
  const sample = (arr, n) => { const a = [...arr], out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(R() * a.length), 1)[0]); return out }
  const shop = zi => {
    const cur = ZONES[zi], prev = ZONES[Math.max(0, zi - 1)]
    let offer = sample(p.itemDeck[cur].filter(i => !p.items.includes(i)), 3)
    offer = offer.concat(sample(p.itemDeck[prev].filter(i => !offer.includes(i) && !p.items.includes(i)), 2))
    offer = [...new Set(offer)].sort((a, b) => itemValue(C, b) - itemValue(C, a))
    // Inwestor: kup najtańszy dostępny item z wymaganej strefy
    if (wants('inwestor')) {
      const inv = offer.filter(i => ITEM_ZONE[i] === ZONES[Q.inwestor.zone])
      if (inv.length && p.coins >= PRICE[ZONES[Q.inwestor.zone]]) offer = [inv[0], ...offer.filter(i => i !== inv[0])]
    }
    const hold = holdCoins()
    for (const i of offer) {
      const forInv = wants('inwestor') && ITEM_ZONE[i] === ZONES[Q.inwestor.zone]
      if (hold && !forInv && p.coins < hold) continue        // gracz odkłada monety na quest
      if (forInv && p.items.length >= LIM() && p.coins >= PRICE[ITEM_ZONE[i]]) sell(worstItem(), false)
      const price = PRICE[ITEM_ZONE[i]]
      if (p.items.length >= LIM()) {
        const worst = worstItem()
        if (itemValue(C, i) <= val(worst) || p.coins + PRICE[ITEM_ZONE[worst]] < price) continue
        sell(worst, false)
      }
      if (p.coins < price || (itemValue(C, i) <= 0 && !forInv)) continue
      if (!forInv && p.items.length >= LIM()) continue
      spend(price); L(`Kupuje ${nm(i)} za ${price}`, 'item')
      const d = p.itemDeck[ITEM_ZONE[i]]; d.splice(d.indexOf(i), 1)
      if (++p.bought >= Q.kupiec.n) quest('kupiec')
      if (forInv && ++p.invBought >= Q.inwestor.n) quest('inwestor')
      gainItem(i)
    }
  }
  const mobStats = m => (m === 70 ? [atk(), 2 * maxhp(), agi()] : [num(C[m].atk), num(C[m].hp), num(C[m].agi)])

  function fight(m, unlocked, hpIn, manaIn, flog = null) {
    const zi = zoneOf(p.field)
    let [matk, mhp, magi] = mobStats(m)
    const DPS = atk(), HPm = maxhp(), PR = agi(), Cn = Math.min(p.coins, 30)
    let hp = hpIn ?? HPm, mana = manaIn ?? MANA0[zi]
    if (hpIn == null && p.nextHpMinus) { hp = Math.max(1, hp - p.nextHpMinus); p.nextHpMinus = 0 }
    if (manaIn == null && p.nextMana) { mana += p.nextMana; p.nextMana = 0 }
    let fury = 0, dodge = 0, half = false, armor = false, turns = 0
    const used = new Set()
    let first = cid === 4 ? true : PR !== magi ? PR > magi : d6() >= 4
    if (p.goSecond) { first = false; p.goSecond = false }
    const dbl = PR >= 2 * magi
    const F = o => { if (flog) flog.push({ turn: turns, hp, mhp, mana, ...o }) }
    F({ a: 'start', first, dbl, matk, magi, DPS, HPm, PR, mhp0: mhp, hp0: hp })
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
    const ECHO = has(100) ? 2 : 1                       // Odbicie z Lustra: zwykły atak uderza drugi raz
    const basic = n => {                                 // zwykły atak (n uderzeń); Wampiryzm leczy o połowę zadanych obrażeń, także ponad maksimum
      const dmg = n * DPS * ECHO
      mhp -= dmg
      if (has(98)) hp += Math.floor(dmg / 2)
    }
    const BASE = DPS * ECHO * (has(98) ? 1.4 : 1)       // ile gracz „ceni” zwykły atak przy wyborze umiejętności
    const playerTurn = () => {
      turns++
      if (turns > 1) mana++
      if (turns === 1 && dbl) { const h0 = hp, m0 = mhp; basic(2); F({ s: 'p', a: 'dbl', dmg: m0 - mhp, heal: hp - h0 }); return }
      const avail = dodge ? [] : [1, 2, 3, 4, 5].filter(k => k <= unlocked && k <= mana)
      let choice = 0
      const W = Q.wytrwaly
      const P5 = Q.proba
      if (wants('proba') && zi >= P5.zone && hp > matk * Math.ceil(mhp / Math.max(1, DPS)) + 0.2 * HPm) choice = 0
      else if (wants('wytrwaly') && zi >= W.zone && turns < W.turns && hp > matk * (W.turns + 1 - turns) + 0.2 * HPm && mhp > DPS) choice = 0
      else if (wants('mistrz') && unlocked >= Q.mistrz.n) {
        const unused = avail.filter(k => !used.has(k))
        if (unused.length) choice = Math.min(...unused)
        else { let b = [BASE, 0]; for (const k of avail) { const e = ev(k); if (e != null && e > b[0]) b = [e, k] } choice = b[1] }
      } else if (cid === 1 && !fury && avail.includes(5) && mhp > DPS * 2 && hp < matk * 3) choice = 5   // Bycza Furia: podwaja życie i zwinność do Szarży
      else if (HEAL[cid] && avail.includes(HEAL[cid]) && hp < 0.35 * HPm && mhp > DPS) choice = HEAL[cid]
      else if (mhp > DPS * ECHO) { let b = [BASE, 0]; for (const k of avail) { const e = ev(k); if (e != null && e > b[0]) b = [e, k] } choice = b[1] }
      if (choice) {
        mana -= choice; used.add(choice)
        const h0 = hp; if (flog) rollRec = []
        const d = act(choice); mhp -= d
        F({ s: 'p', a: 'skill', k: choice, rolls: rollRec || [], dmg: d, heal: hp - h0, fury, dodge, armor, half })
        rollRec = null
        if (used.size >= Q.mistrz.n) quest('mistrz')
      } else { const h0 = hp, m0 = mhp; basic(1); F({ s: 'p', a: 'basic', dmg: m0 - mhp, heal: hp - h0, dodge: dodge > 0 }) }
    }
    const mobTurn = () => {
      if (dodge) { dodge--; F({ s: 'm', a: 'dodge' }); return }
      let dmg = matk, note = null
      if (armor) {
        armor = false; if (flog) rollRec = []
        const X = matk - d6() * d6()
        if (X > 0) dmg = matk - X; else if (X === 0) dmg = 0; else { mhp += X; dmg = 0 }
        note = { armor: true, X, rolls: rollRec || [] }; rollRec = null
      }
      if (half) { half = false; dmg = Math.floor(dmg / 2); note = { ...note, half: true } }
      hp -= dmg
      F({ s: 'm', a: 'hit', dmg, ...note })
    }
    const done = (w, h) => { F({ a: 'end', won: w }); return [w, h, turns, used.size, [...used]] }
    for (;;) {
      if (first) { playerTurn(); if (mhp <= 0) return done(true, hp); mobTurn(); if (hp <= 0) return done(false, 0) }
      else { mobTurn(); if (hp <= 0) return done(false, 0); playerTurn(); if (mhp <= 0) return done(true, hp) }
      if (turns > 60) return done(false, 0)
    }
  }

  const afterFight = (won, turns, mobHp, usedN = 0, hpLeft = 99) => {
    p.fights++
    if (!won) { p.streak = 0; return }
    const zi = zoneOf(p.field)
    if (!usedN && zi >= Q.proba.zone && ++p.noSkillWins >= Q.proba.n) quest('proba')
    p.huntZones.add(zi); if (p.huntZones.size >= Q.mysliwy.zones) quest('mysliwy')
    if (hpLeft <= Q.wlosek.hp) quest('wlosek')
    p.streak++
    if (p.streak >= Q.seria.n) quest('seria')
    if (turns >= Q.wytrwaly.turns && zoneOf(p.field) >= Q.wytrwaly.zone) quest('wytrwaly')
    if (mobHp >= Q.pogromca.hp && ++p.big >= Q.pogromca.n) quest('pogromca')
  }
  const die = () => {
    p.deaths++; p.zoneClean = false
    if (p.ward) { p.ward = false; L('Ochrona z hołdu ratuje żeton', 'death') } else p.tokens--
    if (p.tokens < 0) { L('Ginie bez żetonu i odpada z gry', 'death'); return false }
    p.field = ZONE_FIELDS[zoneOf(p.field)][0]
    L(`Ginie: zostają ${p.tokens} żetony, wraca na pole ${p.field}`, 'death')
    return true
  }
  const end = how => ({ ult: [...p.ult], ultTurn: p.ultTurn, how, need: need ? [...need] : null, duels: p.duels, turn: p.turn, done: p.done, deaths: p.deaths, fights: p.fights, events: p.events })

  const tryGain = (i) => { if (i == null) return; gainItem(i) }
  const randomItemAnyZone = (maxZone, notOwned) => {
    const pool = []
    for (let z = 0; z <= maxZone; z++) for (const i of p.itemDeck[ZONES[z]]) if (!p.items.includes(i)) pool.push(i)
    if (!pool.length) return null
    const i = pool[Math.floor(R() * pool.length)]
    const d = p.itemDeck[ITEM_ZONE[i]]; d.splice(d.indexOf(i), 1)
    return i
  }
  const worstVal = () => (p.items.length < LIM() ? -1 : Math.min(...p.items.map(val)))

  // Eventy (karta „Przejście”). Gracz podejmuje rozsądne decyzje.
  const event = zi => {
    p.events++
    const e = 1 + Math.floor(R() * 20)
    L(`Event ${e}: ${EVENT_NAMES[e - 1]}`, 'event')
    switch (e) {
      case 1: if (R() < 0.5) { L(`Orzeł: ${COIN_CHEST[ZONES[zi]]} monet`); addCoins(COIN_CHEST[ZONES[zi]]) } else L('Czaszka: pusta sakiewka'); break
      case 2: if (agi() < 5) { if (p.items.length) { const i = p.items[Math.floor(R() * p.items.length)]; p.items.splice(p.items.indexOf(i), 1); lose(i); backToDeck(p, i); L(`Złodziej kradnie ${nm(i)}`, 'lose') } } else if (!p.items.length && p.itemDeck.alpha.includes(7)) { p.itemDeck.alpha.splice(p.itemDeck.alpha.indexOf(7), 1); L('Łapie złodzieja i zabiera mu Kozika', 'item'); gainItem(7) } else L('Łapie złodzieja'); break
      case 3: if (p.coins >= 1) { p.coins -= 1; p.extra = true; L('Daje żebrakowi 1 monetę: dodatkowy ruch') } break   // dodatkowy ruch bez karty losu
      case 4: break                                        // grzyb ±5 pól: średnio zero, gracz nie je
      case 5: if (p.items.length < LIM()) { p.skip++; if (R() < 0.5) { const i = drawItem(zi); if (i != null) L(`Mapa prowadzi do itemu: ${nm(i)}`, 'item'); tryGain(i) } else L('Mapa nic nie daje (traci turę)') } break
      case 6: for (const o of (game ? game.players.filter(o => o !== self && !o.out) : [])) if (Math.abs(o.p.field - p.field) <= 2) { o.p.goSecond = true; L(`Zaraża ${nm(o.cid)}`) } break
      case 7: break                                        // gracz nie płaci rolnikowi
      case 8: if (maxhp() >= 25) { L('Wisielec: +5 monet'); addCoins(5) } break
      case 9: if (!(agi() >= 7 && atk() >= 20)) { p.skip++; L('Stoi 1 kolejkę') } else L('Unika zagrożenia'); break
      case 10: L('Zjada grzyba i pokonuje halucynację'); reward(zi, false); break                      // halucynacja: wygrana, nagroda jak za moba
      case 11: {                                           // licytacja: wszyscy gracze licytują
        const i = randomItemAnyZone(3)
        if (i == null) break
        const all = [self, ...(game ? game.players.filter(o => o !== self && !o.out) : [])]
        const bids = all.map(o => [o, o.wants(i) ? Math.min(o.p.coins, PRICE[ITEM_ZONE[i]] * 2) : 0]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1])
        backToDeck(p, i)
        if (!bids.length) break
        const [win, top] = bids[0]
        const pay = bids.length > 1 ? Math.min(top, bids[1][1] + 1) : 1
        L(`Licytacja: ${nm(win.cid)} kupuje ${nm(i)} za ${pay}`, 'item')
        win.buyExternal(i, pay)
        break
      }
      case 12: shop(zi); break
      case 13: if (maxhp() > 40 && agi() > 5) { p.dbl = true; L('Następny ruch: podwójne oczka') } break
      case 14: if (p.tokens < 3 && p.coins >= 10) { p.coins -= 10; p.tokens++; L('Płaci 10 monet: +1 żeton życia') } else if (zi >= 3 && p.coins >= 5) { p.coins -= 5; p.nextMana = 1; L('Płaci 5 monet: +1 mana w następnej walce') } else L('Odmawia'); break
      case 15: {                                           // zjeść (powrót na początek strefy) albo 2 ruchy do tyłu
        const start = ZONE_FIELDS[zi][0]
        if (p.field - start <= 14) { p.field = start; L(`Zjada grzyba: wraca na pole ${start}`) } else { p.back = 2; L('Przez 2 ruchy cofa się') }
        break
      }
      case 16: if (atk() < 20) { L(`Napad: traci ${Math.min(6, p.coins)} monet`, 'lose'); p.coins = Math.max(0, p.coins - 6) } else L('Napastnicy się wycofują'); break
      case 17: L('Każdy gracz ma najbliżej walkę'); p.forceFight = true; for (const o of (game ? game.players.filter(o => o !== self && !o.out) : [])) o.p.forceFight = true; break
      case 18: if (p.items.includes(44)) { p.skip += 3; L('Karcer: stoi 3 kolejki', 'lose') } break
      case 19: {                                           // wszyscy rzucają 2 kostkami, remis = rzut ponownie
        let pool = game ? [self, ...(game ? game.players.filter(o => o !== self && !o.out) : [])] : [self]
        if (!game) { if (R() < 1 / Math.max(1, cfg.players)) addCoins(5); break }
        while (pool.length > 1) {
          const rolls = pool.map(o => [o, d6() + d6()])
          const mx = Math.max(...rolls.map(x => x[1]))
          pool = rolls.filter(x => x[1] === mx).map(x => x[0])
        }
        L(`Zawody wygrywa ${nm(pool[0].cid)}: +5 monet`)
        pool[0].addCoins(5)
        break
      }
      case 20: {                                           // hołd = ochrona żetonu; kradzież, gdy ochrona już jest, a item się opłaca
        if (!p.ward && p.coins >= 1) { p.coins -= 1; p.ward = true; L('Oddaje hołd: ochrona żetonu'); break }
        const i = randomItemAnyZone(3)
        if (i != null) {
          if (itemValue(C, i) > worstVal()) { L(`Kradnie ${nm(i)} (−5 życia w następnej walce)`, 'item'); gainItem(i); p.nextHpMinus = 5 }
          else backToDeck(p, i)
        }
        break
      }
    }
  }

  // Kompas Losu: gracz widzi karty losu i wybiera najlepszą dla siebie
  const FIGHT_Q = ['seria', 'pogromca', 'mysliwy', 'proba', 'wlosek', 'wytrwaly', 'mistrz']
  const compass = (zi, last) => {
    const deck = p.mobDeck[ZONES[zi]]
    if (!last && deck.length) {
      const ultLeft = deck.some(m => ULT_FROM[m] && cfg.ultimates && !ultState[ULT_FROM[m]])
      if (ultLeft || FIGHT_Q.some(wants)) {
        const g = p.goSecond; let ok = 0; trial = true                 // próbne walki z mobami tej strefy (bez skutków)
        for (let t = 0; t < 3; t++) { const m = deck[Math.floor(R() * deck.length)]; if (fight(m, zi + 1, maxhp(), MANA0[zi])[0]) ok++ }
        p.goSecond = g; trial = false
        if (ok === 3) return 'w'
      }
    }
    const cheap = Math.min(PRICE[ZONES[zi]], PRICE[ZONES[Math.max(0, zi - 1)]])
    if (p.coins >= cheap * 2 && p.coins > holdCoins()) return 's'
    return 'c'
  }

  // Jeden ruch z rozpatrzeniem pola. Zwraca wynik gry albo null.
  const step = (noCard = false) => {
    const oldZ = zoneOf(p.field)
    let r = d6()
    if (p.dbl) { r *= 2; p.dbl = false }
    let f
    if (p.back > 0) { p.back--; f = Math.max(1, p.field - r) }
    else { f = p.field + r; if (f > 100) f = 200 - f }
    p.field = f
    const zi = zoneOf(f)
    L(`${noCard ? 'Dodatkowy ruch' : 'Rzut'}: ${r} → pole ${f}`, 'move')
    if (zi > oldZ) {
      L(`Wchodzi do strefy ${ZONE_LABEL[zi]}`, 'zone')
      if (oldZ >= 1) {
        if (p.zoneClean) { if (++p.cleanRun >= Q.bez.zones) quest('bez') } else p.cleanRun = 0
      }
      p.zoneClean = true
      if (zi === Q.nietkniety.zone && p.tokens === 3) quest('nietkniety')
    }
    if (f === 1) return null                               // pole startowe: brak karty losu
    const last = f === 100
    // Pojedynek: gracz, który wszedł na zajęte pole, walczy z jednym z graczy na tym polu (nie na starcie i nie na polu bossa)
    if (game && cfg.duels && !last) {
      const rivals = game.players.filter(o => o !== self && !o.out && o.p.field === f)
      if (rivals.length) {                                   // dochodzący wybiera przeciwnika: tego, od którego najwięcej zyska
        const loot = o => Math.max(Math.min(10, o.p.coins), ...o.p.items.map(i => PRICE[ITEM_ZONE[i]]))
        duel(rivals.reduce((a, b) => (loot(b) > loot(a) ? b : a)))
      }
    }
    let card = noCard ? null : has(99) ? compass(zi, last) : pick(last ? ['p', 's', 'c'] : ['p', 's', 'c', 'w'])   // dodatkowy ruch: bez karty losu
    if (p.forceFight && !last && card) { card = 'w'; p.forceFight = false }
    if (card) L(`Karta losu: ${CARD_NAMES[card]}${has(99) ? ' (wybrana Kompasem)' : ''}`, 'card')
    if (card === 's') shop(zi)
    else if (card === 'c') reward(zi, true)
    else if (card === 'p') { if (cfg.events && R() < cfg.eventChance) event(zi) }
    else if (card === 'w') {
      const deck = p.mobDeck[ZONES[zi]]
      if (deck.length) {
        const m = pick(deck)
        const [won, hpL, t, u] = fight(m, zi + 1)
        const ms = mobStats(m)
        L(`Walka z ${nm(m)} (${ms[0]}/${ms[1]}/${ms[2]}): ${won ? `wygrana w ${t} tur., zostaje ${Math.max(0, Math.round(hpL))} życia` : `przegrana po ${t} tur.`}`, won ? 'win' : 'lose')
        afterFight(won, t, ms[1], u, hpL)
        if (won) { deck.splice(deck.indexOf(m), 1); takeUlt(m); reward(zi, false) }
        else if (!die()) return end('odpadł')
      }
    }
    if (cfg.questsEndGame && finished()) return end('kielichy')
    if (last) {
      L('Pole bossów!', 'boss')
      const [w1, hp1, t1, u1] = fight(97, 5)
      L(`Boss ${nm(97)}: ${w1 ? `pokonany, zostaje ${Math.round(hp1)} życia` : 'wygrywa'}`, w1 ? 'win' : 'lose')
      afterFight(w1, t1, num(C[97].hp), u1, hp1)
      if (w1) {
        const [w2, hp2, t2, u2] = fight(96, 5, hp1, MANA0[4])
        L(`Boss ${nm(96)}: ${w2 ? 'pokonany!' : 'wygrywa'}`, w2 ? 'win' : 'lose')
        afterFight(w2, t2, num(C[96].hp), u2, hp2)
        if (w2) return end('boss')
      }
      if (!die()) return end('odpadł')
    }
    if (cfg.questsEndGame && finished()) return end('kielichy')
    return null
  }

  // Pojedynek na rany: obaj rzucają k6, wyższy wynik = 1 rana, remis wygrywa wyższa zwinność (z itemami), do 3 ran
  const duel = o => {
    const mine = cid === 4 ? 99 : agi(), theirs = o.cid === 4 ? 99 : o.agiNow()   // zwinność z itemami; Azzymuth zawsze o 1 więcej
    let a = 0, b = 0
    const need = cfg.duelWounds || 3
    while (a < need && b < need) {
      const x = d6(), y = d6()
      if (x > y) a++; else if (y > x) b++
      else if (cfg.duelTieAgi !== false) { if (mine > theirs) a++; else if (theirs > mine) b++ }
    }
    p.duels++; o.p.duels++
    const [W, Lo] = a >= need ? [self, o] : [o, self]
    L(`Pojedynek z: ${nm(o.cid)} – wygrywa ${nm(W.cid)} (${Math.max(a, b)}:${Math.min(a, b)})`, 'duel')
    W.p.duelWins++
    W.plunder(Lo)
  }
  const plunder = Lo => {                                  // zwycięzca bierze 1 item albo do 10 monet
    const coins = Math.min(cfg.duelCoins ?? 10, Lo.p.coins)
    const best = Lo.p.items.length ? Lo.p.items.reduce((a, b) => (Lo.val(a) >= Lo.val(b) ? a : b)) : null
    const keep = best != null && !p.items.includes(best) && itemValue(C, best) > worstVal()
    if (best != null && (keep || PRICE[ITEM_ZONE[best]] > coins)) {
      Lo.p.items.splice(Lo.p.items.indexOf(best), 1); Lo.lose(best)
      L(`Zabiera ${nm(Lo.cid)} item ${nm(best)}${keep ? '' : ' i od razu sprzedaje'}`, 'duel')
      if (keep) { p.gained--; gainItem(best) }            // zatrzymany item (nie liczy się do Zbieracza)
      else { backToDeck(Lo.p, best); addCoins(PRICE[ITEM_ZONE[best]]) }   // sprzedany od razu
    } else if (coins > 0) { L(`Zabiera ${nm(Lo.cid)} ${coins} monet`, 'duel'); Lo.p.coins -= coins; addCoins(coins) }
  }

  const takeTurn = () => {
    p.turn++
    if (p.turn > 400) return end('limit')
    if (p.skip > 0) { p.skip--; L('Stoi (traci kolejkę)'); return null }
    let r = step()
    if (r) return r
    let guard = 0
    while (p.extra && guard++ < 5) { p.extra = false; r = step(true); if (r) return r }
    return null
  }
  const self = {
    cid, p, out: false, lose, val,
    snap: () => ({ cid, field: p.field, tokens: p.tokens, coins: p.coins, items: [...p.items], multi: p.multi, ult: [...p.ult], atk: atk(), hp: maxhp(), agi: cid === 4 ? '+1' : agi(), quests: need ? [...need].map(q => [q, q in p.done]) : [], ward: p.ward }), takeTurn, addCoins, end, plunder, baseAgi: bAgi, agiNow: () => agi(),
    _fight: (m, u, h, mn, fl) => fight(m, u, h, mn, fl),   // testy i Panel gracza
    wants: i => itemValue(C, i) > worstVal() && !p.items.includes(i),
    buyExternal: (i, pay) => {
      spend(pay)
      const d = p.itemDeck[ITEM_ZONE[i]]; if (d.includes(i)) d.splice(d.indexOf(i), 1)
      if (p.items.length >= LIM()) sell(worstItem(), false)
      gainItem(i)
    },
  }
  return self
}

// Panel gracza: walka postaci z wybranym ekwipunkiem.
// s = { cid, items, ult, multi, coins, zone (0–4), opp: numer moba | 'bosses' | 96 | 97, second, hpMinus, manaPlus }
export function panelFight(C, s, R, withLog = false) {
  const cfg = defaultConfig(); cfg.tiers = { easy: 0, medium: 0, hard: 0 }; cfg.ultimates = true
  const pl = createPlayer(C, s.cid, cfg, R, null)
  const p = pl.p
  p.items = [...s.items]; p.ult = new Set(s.ult || []); p.multi = s.multi ?? null
  if (s.coins != null) p.coins = s.coins
  const boss = s.opp === 'bosses' || s.opp === 96 || s.opp === 97
  p.field = boss ? 100 : ZONE_FIELDS[s.zone][0]
  const zi = boss ? 4 : s.zone
  const prep = () => { p.goSecond = !!s.second; p.nextHpMinus = s.hpMinus ? 5 : 0; p.nextMana = s.manaPlus ? 1 : 0 }
  const fights = []
  prep()
  const log1 = withLog ? [] : null
  const first = s.opp === 'bosses' ? 97 : s.opp
  const r1 = pl._fight(first, boss ? 5 : zi + 1, null, null, log1)
  fights.push({ m: first, won: r1[0], hp: r1[1], turns: r1[2], used: r1[4], log: log1 })
  if (s.opp === 'bosses' && r1[0]) {
    const log2 = withLog ? [] : null
    const r2 = pl._fight(96, 5, r1[1], MANA0[4], log2)        // życie przechodzi, mana się odnawia
    fights.push({ m: 96, won: r2[0], hp: r2[1], turns: r2[2], used: r2[4], log: log2 })
  }
  return { won: fights.every(f => f.won) && (s.opp !== 'bosses' || fights.length === 2), fights }
}

// Jedna gra z pełnym zapisem przebiegu (podgląd rozgrywki)
export function recordGame(C, cfg, seed, chars) {
  const R = rng(seed)
  const pool = chars || shuffle([1, 2, 3, 4, 5], R).slice(0, cfg.players)
  const rec = []
  const g = playGame(C, pool, cfg, R, rec)
  const how = g.winner != null ? g.results.get(g.winner).how : null
  return { turns: rec, winner: g.winner, how, rounds: g.round, order: g.order }
}

export function playOne(C, cid, cfg, R) {
  const pl = createPlayer(C, cid, cfg, R, null)
  for (;;) { const r = pl.takeTurn(); if (r) return r }
}

// Gra wieloosobowa: gracze ruszają się po kolei, wygrywa pierwszy, kto zdobędzie kielichy albo pokona bossów.
export function playGame(C, chars, cfg, R, rec = null) {
  const game = { players: [], rec }
  const order = shuffle(chars, R)
  for (const cid of order) game.players.push(createPlayer(C, cid, cfg, R, game))
  const res = new Map()
  for (let round = 1; round <= 400; round++) {
    for (const pl of game.players) {
      if (pl.out) continue
      if (rec) game.cur = []
      const r = pl.takeTurn()
      if (rec) rec.push({ round, cid: pl.cid, ev: game.cur, st: game.players.map(o => ({ ...o.snap(), out: o.out || (o === pl && !!r && r.how !== 'kielichy' && r.how !== 'boss') })) })
      if (!r) continue
      if (r.how === 'kielichy' || r.how === 'boss') {
        res.set(pl.cid, r)
        for (const o of game.players) if (o !== pl && !res.has(o.cid)) res.set(o.cid, { ...o.end(o.out ? 'odpadł' : 'przegrana'), round })
        return { results: res, round, winner: pl.cid, order: order.map(Number) }
      }
      pl.out = true
      res.set(pl.cid, r)
      if (game.players.every(o => o.out)) return { results: res, round, winner: null, order }
    }
  }
  for (const o of game.players) if (!res.has(o.cid)) res.set(o.cid, o.end('limit'))
  return { results: res, round: 400, winner: null, order }
}

// Histogram tur (stała pamięć niezależnie od liczby gier)
const hist = () => ({ c: new Uint32Array(402), n: 0, push(t) { this.c[Math.min(401, Math.max(0, t))]++; this.n++ } })
const medH = h => { if (!h?.n) return null; let k = h.n >> 1; for (let i = 0; i < h.c.length; i++) { if (k < h.c[i]) return i; k -= h.c[i] } return null }

// Zbiorcze statystyki dla jednej postaci
export function runMany(C, cid, cfg, n, seed, onProgress) {
  const R = rng(seed)
  const how = {}, turnsBy = {}, qCount = {}, qTurns = {}
  let deaths = 0, fights = 0, events = 0
  for (let g = 0; g < n; g++) {
    const r = playOne(C, cid, cfg, R)
    how[r.how] = (how[r.how] || 0) + 1
    ;(turnsBy[r.how] ||= hist()).push(r.turn)
    deaths += r.deaths; fights += r.fights; events += r.events
    for (const [q, t] of Object.entries(r.done)) { qCount[q] = (qCount[q] || 0) + 1; (qTurns[q] ||= hist()).push(t) }
    if (onProgress && g % 2000 === 1999) onProgress(g + 1)
  }
  const med = medH
  return {
    n,
    how: Object.fromEntries(Object.entries(how).map(([k, v]) => [k, v / n])),
    medTurn: Object.fromEntries(Object.entries(turnsBy).map(([k, v]) => [k, med(v)])),
    quests: Object.fromEntries(Object.keys(QUEST_DEFS).map(q => [q, { p: (qCount[q] || 0) / n, t: med(qTurns[q]) }])),
    deaths: deaths / n, fights: fights / n, events: events / n,
  }
}

// Wiele gier wieloosobowych; postacie losowane bez powtórzeń z `pool`
export function runMulti(C, cfg, n, seed, onProgress, pool = [1, 2, 3, 4, 5]) {
  const R = rng(seed)
  const k = Math.min(cfg.players, pool.length)
  const agg = Object.fromEntries(pool.map(c => [c, { games: 0, how: {}, turnsBy: {}, qCount: {}, qTurns: {}, deaths: 0, fights: 0, events: 0, seatWins: Array(k).fill(0), seatGames: Array(k).fill(0) }]))
  const rounds = hist(); let noWinner = 0
  const qs = Object.fromEntries(Object.keys(QUEST_DEFS).map(q => [q, { drawn: 0, done: 0, turns: hist() }]))
  let bossWins = 0, kielWins = 0, outCount = 0, playerCount = 0, duelCount = 0
  const ult = Object.fromEntries(Object.keys(ULT_NAMES).map(u => [u, { got: 0, win: 0, turns: hist() }]))
  for (let g = 0; g < n; g++) {
    const chars = shuffle(pool, R).slice(0, k)
    const { results, round, winner, order } = playGame(C, chars, cfg, R)
    rounds.push(round); if (winner == null) noWinner++
    order.forEach((cid, seat) => { agg[cid].seatGames[seat]++; if (winner === cid) agg[cid].seatWins[seat]++ })
    for (const [cid, r] of results) {
      playerCount++; duelCount += r.duels || 0
      for (const u of r.ult || []) { ult[u].got++; if (winner === cid) ult[u].win++; ult[u].turns.push(r.ultTurn[u]) }
      if (r.how === 'boss') bossWins++
      if (r.how === 'kielichy') kielWins++
      if (r.how === 'odpadł') outCount++
      for (const q of r.need || []) { qs[q].drawn++; if (q in r.done) { qs[q].done++; qs[q].turns.push(r.done[q]) } }
      const a = agg[cid]; a.games++
      a.how[r.how] = (a.how[r.how] || 0) + 1
      ;(a.turnsBy[r.how] ||= hist()).push(r.turn)
      a.deaths += r.deaths; a.fights += r.fights; a.events += r.events || 0
      for (const [q, t] of Object.entries(r.done)) { a.qCount[q] = (a.qCount[q] || 0) + 1; (a.qTurns[q] ||= hist()).push(t) }
    }
    if (onProgress && g % 1000 === 999) onProgress(g + 1)
  }
  const med = medH
  const out = {}
  for (const [cid, a] of Object.entries(agg)) {
    const m = a.games || 1
    out[cid] = {
      n: a.games,
      how: Object.fromEntries(Object.entries(a.how).map(([h, v]) => [h, v / m])),
      medTurn: Object.fromEntries(Object.entries(a.turnsBy).map(([h, v]) => [h, med(v)])),
      quests: Object.fromEntries(Object.keys(QUEST_DEFS).map(q => [q, { p: (a.qCount[q] || 0) / m, t: med(a.qTurns[q]) }])),
      deaths: a.deaths / m, fights: a.fights / m, events: a.events / m,
    }
  }
  const seat = Array(k).fill(0).map((_, i) => {
    let w = 0, g = 0
    for (const a of Object.values(agg)) { w += a.seatWins[i]; g += a.seatGames[i] }
    return g ? w / g : 0
  })
  const questStats = Object.fromEntries(Object.entries(qs).map(([q, v]) => [q, { drawn: v.drawn, p: v.drawn ? v.done / v.drawn : null, t: med(v.turns) }]))
  return { perChar: out, medRound: med(rounds), noWinner: noWinner / n, seat, bossWins: bossWins / n, kielWins: kielWins / n, outRate: outCount / playerCount, questStats, duelsPerGame: duelCount / 2 / n, ultStats: Object.fromEntries(Object.entries(ult).map(([u, v]) => [u, { got: v.got / n, win: v.got ? v.win / v.got : null, t: med(v.turns) }])) }
}
