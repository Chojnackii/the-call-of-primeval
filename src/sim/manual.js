// Walka ręczna (Panel gracza): gracz wybiera akcje i wpisuje wyniki prawdziwych rzutów,
// a ten moduł tylko liczy. Stan zawsze powstaje z listy akcji, więc cofanie = usunięcie ostatniej.

const num = v => { const n = parseInt(String(v ?? '').replace('+', ''), 10); return Number.isFinite(n) ? n : 0 }
const MANA0 = [1, 3, 5, 7, 8]

// Podpisy rzutów dla każdej umiejętności (postać → umiejętności 1–5)
export const DICE = {
  1: [['K6'], ['K6'], ['K6'], ['K6₁', 'K6₂', 'K6₃'], ['K6']],
  2: [['K6'], ['K6'], [], [], ['K6']],
  3: [['K6'], ['K6'], ['K6'], ['K6'], ['K6₁', 'K6₂']],
  4: [['K6'], ['K6'], ['K6₁', 'K6₂'], ['K6'], ['K6']],
  5: [['K6'], ['K6₁', 'K6₂'], ['K6'], ['K6'], ['K6₁', 'K6₂']],
}

export function ownStats(cards, s) {
  const mult = i => (i === s.multi && s.ult.includes(102) ? 4 : 1)
  const add = k => s.items.reduce((t, i) => t + num(cards[i]?.[k]) * mult(i), 0)
  const c = cards[s.cid]
  return { DPS: num(c.atk) + add('atk'), HP: num(c.hp) + add('hp'), PR: (s.cid === 4 ? 1 : num(c.agi)) + add('agi') }
}

// Zdjęcie ustawień na początek walki: późniejsza zmiana karty w bazie nie rusza trwającej walki
export function makeSnapshot(cards, s) {
  const own = ownStats(cards, s)
  const ids = s.opp === 'bosses' ? [97, 96] : [s.opp]
  const boss = ids[0] >= 96
  return {
    cid: s.cid, name: cards[s.cid].name, ...own, items: s.items,
    C: s.cid === 3 ? Math.min(30, Math.max(0, Math.floor(+s.coins || 0))) : 0,
    vamp: s.ult.includes(98), mirror: s.ult.includes(100),
    mana0: boss ? 8 : MANA0[s.zone], unlocked: boss ? 5 : s.zone + 1,
    second: !!s.second, halfHp: !!s.halfHp, hpMinus: !!s.hpMinus, manaPlus: !!s.manaPlus,
    extra: s.cid === 4 ? Math.max(0, Math.floor(+s.extra || 0)) : 0,
    opps: ids.map(id => id === 70
      ? { id, name: cards[id].name, atk: own.DPS, hp: 2 * own.HP, agi: own.PR }
      : { id, name: cards[id].name, atk: num(cards[id].atk), hp: num(cards[id].hp), agi: num(cards[id].agi) }),
  }
}

// Skutek umiejętności k przy rzutach r, razem z zapisem rachunku
export function skillEffect(S, st, k, r) {
  const { DPS, HP, C } = S, PR = S.PR + st.fury, o = st.opp, a = r[0], b = r[1], odd = a % 2 === 1
  const hit = (dmg, calc) => ({ dmg, calc: `${calc} = ${dmg}` })
  const heal = (to, calc) => ({ dmg: 0, hp: to, calc })
  const capped = x => Math.max(st.hp, Math.min(HP, st.hp + x))
  if (S.cid === 1) {
    if (k === 1) return hit(DPS + 2 * a, `${DPS} + 2 × ${a}`)
    if (k === 2) return odd ? hit(DPS * 2, `nieparzysty: ${DPS} × 2`) : hit(DPS + 25, `parzysty: ${DPS} + 25`)
    if (k === 3) return hit(2 * (DPS + HP + PR) + a, `2 × (${DPS} + ${HP} + ${PR}) + ${a}`)
    if (k === 4) { const x = (a + b) * r[2]; return heal(capped(x), `(${a} + ${b}) × ${r[2]} = ${x} leczenia, najwyżej do ${HP}`) }
    if (k === 5) {
      const fury = odd ? a + 5 : a * 2
      return { dmg: DPS * 2, fury, hp: Math.max(st.hp, Math.min(st.hp * 2, HP * 2)), calc: `bonus zwinności ${odd ? `${a} + 5` : `${a} × 2`} = ${fury}; obrażenia ${DPS} + zwykły atak ${DPS} = ${DPS * 2}` }
    }
  }
  if (S.cid === 2) {
    if (k === 1) return hit(DPS + a + PR, `${DPS} + ${a} + ${PR}`)
    if (k === 2) return hit(DPS + HP + PR * a, `${DPS} + ${HP} + ${PR} × ${a}`)
    if (k === 3) return hit(2 * (DPS + HP + PR) + 9, `2 × (${DPS} + ${HP} + ${PR}) + 9`)
    if (k === 4) return hit(3 * (DPS + HP + PR), `3 × (${DPS} + ${HP} + ${PR})`)
    if (k === 5) return hit((DPS + HP + PR) * a, `(${DPS} + ${HP} + ${PR}) × ${a}`)
  }
  if (S.cid === 3) {
    if (k === 1) return hit(DPS + 2 * a + C, `${DPS} + 2 × ${a} + ${C}`)
    if (k === 2) return heal(capped(C + a), `${C} + ${a} = ${C + a} leczenia, najwyżej do ${HP}`)
    if (k === 3) return { dmg: 0, reward: odd ? 0 : 2, calc: `${odd ? 'nieparzysty' : 'parzysty'}: nagroda pieniężna × ${odd ? 0 : 2}` }
    if (k === 4) { const n = odd ? 3 : 2; return hit((DPS + HP + C) * n, `${n} uderzenia: (${DPS} + ${HP} + ${C}) × ${n}`) }
    if (k === 5) { const m = odd ? 3 : 4; return hit((C * m + HP) * b, `(${C} × ${m} + ${HP}) × ${b}`) }
  }
  if (S.cid === 4) {
    if (k === 1) return odd ? hit(DPS + 3 * a, `nieparzysty: ${DPS} + 3 × ${a}`) : hit(DPS + 3 * o.agi, `parzysty: ${DPS} + 3 × ${o.agi}`)
    if (k === 2) return hit(DPS + (o.agi + 1) * a, `${DPS} + (${o.agi} + 1) × ${a}`)
    if (k === 3) return hit(a * b + o.agi + o.atk + DPS, `${a} × ${b} + ${o.agi} + ${o.atk} + ${DPS}`)
    if (k === 4) return odd ? { dmg: 0, dodge: 2, calc: 'nieparzysty: unik przed 2 kolejnymi atakami' } : heal(2 * HP, `parzysty: życie = 2 × ${HP} = ${2 * HP}`)
    if (k === 5) return hit((o.atk + o.agi + DPS + HP + PR) * a, `(${o.atk} + ${o.agi} + ${DPS} + ${HP} + ${PR}) × ${a}`)
  }
  if (S.cid === 5) {
    if (k === 1) return odd ? { ...hit(DPS, `nieparzysty: ${DPS}`), half: true, calc: `nieparzysty: ${DPS} obrażeń, następny atak przeciwnika o połowę` } : hit(DPS * 2, `parzysty: ${DPS} × 2`)
    if (k === 2) {
      const X = o.atk - a * b
      const res = X > 0 ? `Nox dostanie ${o.atk} − ${X} = ${o.atk - X}` : X === 0 ? 'nikt nie dostanie obrażeń' : `przeciwnik zada sobie ${-X}`
      return { dmg: 0, armor: X, calc: `X = ${o.atk} − ${a} × ${b} = ${X}: ${res}` }
    }
    if (k === 3) return hit(HP * a, `${HP} × ${a}`)
    if (k === 4) return hit(DPS * a + HP, `${DPS} × ${a} + ${HP}`)
    if (k === 5) return hit((DPS * a + b + HP) * 2, `(${DPS} × ${a} + ${b} + ${HP}) × 2`)
  }
}

export function basicEffect(S, st) {
  const n = (st.double ? 2 : 1), m = S.mirror ? 2 : 1, dmg = S.DPS * n * m
  const parts = [`${S.DPS}`, n > 1 && '× 2 (podwójny atak)', m > 1 && '× 2 (Odbicie z Lustra)'].filter(Boolean).join(' ')
  const h = S.vamp ? Math.floor(dmg / 2) : 0
  return { dmg, hp: st.hp + h, calc: (n * m > 1 ? `${parts} = ${dmg}` : `${dmg} obrażeń`) + (h ? `; Wampiryzm leczy ${h}` : '') }
}

// Które umiejętności są teraz dostępne i dlaczego nie
export function blocked(S, st, k) {
  if (st.double) return 'pierwsza tura: podwójny zwykły atak'
  if (st.dodge > 0) return 'podczas uniku tylko zwykłe ataki'
  if (k > S.unlocked) return `odblokowana od strefy ${['Alpha', 'Theta', 'Lambda', 'Sigma', 'Omega'][k - 1]}`
  if (k > st.mana) return `brakuje many: ${k - st.mana}`
  return null
}

function start(S, idx, carryHp) {
  const opp = S.opps[idx]
  let hp = carryHp ?? S.HP
  if (idx === 0) {
    if (S.extra) hp = Math.min(2 * S.HP, hp + S.extra)
    if (S.halfHp) hp = Math.ceil(hp / 2)
    if (S.hpMinus) hp = Math.max(1, hp - 5)
  }
  const st = { idx, opp, hp, mhp: opp.hp, mana: S.mana0 + (idx === 0 && S.manaPlus ? 1 : 0), turn: 1, fury: 0, dodge: 0, half: false, armor: null, reward: 1,
    double: S.PR >= 2 * opp.agi, log: [], phase: 'player' }
  const first = idx === 0 && S.second ? false : S.cid === 4 ? true : S.PR === opp.agi ? null : S.PR > opp.agi
  st.first = first
  if (first === null) st.phase = 'init'
  else if (!first) enemy(S, st)
  return st
}

function enemy(S, st) {
  const row = { who: 'm', turn: st.turn, title: 'Atak przeciwnika' }
  if (st.dodge > 0) { st.dodge--; row.calc = 'unik, atak chybia'; row.dmg = 0 }
  else {
    let dmg = st.opp.atk
    row.calc = ''
    if (st.armor !== null) {
      const X = st.armor; st.armor = null
      if (X > 0) dmg -= X
      else { dmg = 0; if (X < 0) st.mhp += X }
      row.calc = X > 0 ? `Hartowana Zbroja: ${st.opp.atk} − ${X}` : X === 0 ? 'Hartowana Zbroja: 0 obrażeń' : `Hartowana Zbroja: przeciwnik zadaje sobie ${-X}`
    }
    if (st.half) { st.half = false; row.calc = `Lwie Serce: połowa z ${dmg}`; dmg = Math.floor(dmg / 2) }
    st.hp -= dmg; row.dmg = dmg
  }
  row.hp = st.hp; row.mhp = st.mhp; st.log.push(row)
  if (st.hp <= 0) st.phase = 'lost'
  else if (st.mhp <= 0) st.phase = 'won'
}

function apply(S, st, act, skillNames) {
  if (act.t === 'init') {
    st.first = act.first; st.phase = 'player'
    if (!act.first) enemy(S, st)
    return
  }
  const skill = act.t === 'skill'
  const e = skill ? skillEffect(S, st, act.k, act.r) : basicEffect(S, st)
  if (skill) st.mana -= act.k
  st.mhp -= e.dmg
  if (e.hp != null) st.hp = e.hp
  if (e.fury != null) st.fury = e.fury
  if (e.dodge) st.dodge = e.dodge
  if (e.half) st.half = true
  if (e.armor != null) st.armor = e.armor
  if (e.reward != null) st.reward = e.reward
  st.log.push({ who: 'p', turn: st.turn, title: skill ? skillNames[act.k - 1] : st.double ? 'Podwójny zwykły atak' : 'Zwykły atak', rolls: skill ? act.r : [], dmg: e.dmg, calc: e.calc, hp: st.hp, mhp: st.mhp })
  st.double = false
  if (st.mhp <= 0) { st.phase = 'won'; return }
  // kolejność w rundzie: gdy przeciwnik zaczynał, jego atak otwiera następną turę
  if (st.first) { enemy(S, st); if (st.phase === 'player') { st.turn++; st.mana++ } }
  else { st.turn++; st.mana++; enemy(S, st) }
}

// actions: lista akcji; { t: 'next' } przechodzi do drugiego bossa. Zwraca stany kolejnych walk.
export function replay(S, actions, skillNames = []) {
  const fights = [start(S, 0)]
  for (const a of actions) {
    const cur = fights[fights.length - 1]
    if (a.t === 'next') fights.push(start(S, cur.idx + 1, cur.hp))
    else apply(S, cur, a, skillNames)
  }
  return fights
}
