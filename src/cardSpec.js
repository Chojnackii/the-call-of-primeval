// Rozpiska kart 1-102: podpowiedź dla aplikacji (nie twarda reguła w bazie).
export const ZONES = {
  alpha:  { label: 'Alpha',  letter: 'α', color: '#8A9099' },
  theta:  { label: 'Theta',  letter: 'Θ', color: '#10A37F' },
  lambda: { label: 'Lambda', letter: 'Λ', color: '#3B82F6' },
  sigma:  { label: 'Sigma',  letter: 'Σ', color: '#8B5CF6' },
  omega:  { label: 'Omega',  letter: 'Ω', color: '#D4A017' },
}

export const TYPES = {
  item:      { label: 'Item' },
  mob:       { label: 'Mob' },
  boss:      { label: 'Boss',     color: '#6D28D9' },
  ultimate:  { label: 'Ultimate', color: '#B3122E' },
  character: { label: 'Postać' },
}

// [od, do, rodzaj, strefa]
export const RANGES = [
  [1, 5, 'character', null],
  [6, 20, 'item', 'alpha'],   [21, 34, 'mob', 'alpha'],
  [35, 46, 'item', 'theta'],  [47, 56, 'mob', 'theta'],
  [57, 65, 'item', 'lambda'], [66, 74, 'mob', 'lambda'],
  [75, 82, 'item', 'sigma'],  [83, 88, 'mob', 'sigma'],
  [89, 91, 'item', 'omega'],  [92, 95, 'mob', 'omega'],
  [96, 97, 'boss', null],
  [98, 102, 'ultimate', null],
]

export const TOTAL_CARDS = 102

export function specForNumber(n) {
  const r = RANGES.find(([from, to]) => n >= from && n <= to)
  return r ? { type: r[2], zone: r[3] } : null
}

export function colorOf(type, zone) {
  if (zone && ZONES[zone]) return ZONES[zone].color
  if (type === 'boss') return TYPES.boss.color
  if (type === 'ultimate') return TYPES.ultimate.color
  return '#9a9486'
}

// Kolor tekstu: boss i ultimate mają jaśniejszy odcień, żeby napisy były czytelne na ciemnym tle
export function textColorOf(type, zone) {
  if (type === 'boss') return '#A78BFA'
  if (type === 'ultimate') return '#F0607A'
  return colorOf(type, zone)
}
