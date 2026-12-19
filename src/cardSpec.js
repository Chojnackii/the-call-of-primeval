// Rozpiska kart 1-116: podpowiedź dla aplikacji (nie twarda reguła w bazie).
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
  coin:      { label: 'Moneta',   color: '#B87333' },
  fate:      { label: 'Los',      color: '#8B5E34' },
  chalice:   { label: 'Kielich',  color: '#7C4276' },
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
  [103, 107, 'coin', null],
  [108, 111, 'fate', null],
  [112, 116, 'chalice', null],
]

export const TOTAL_CARDS = 116

export function specForNumber(n) {
  const r = RANGES.find(([from, to]) => n >= from && n <= to)
  return r ? { type: r[2], zone: r[3] } : null
}

const HEX = /^#[0-9a-fA-F]{6}$/

export function colorOf(type, zone, accent) {
  if (zone && ZONES[zone]) return ZONES[zone].color
  if (type === 'character' && accent && HEX.test(accent)) return accent // każda postać ma własny kolor
  if (type === 'boss') return TYPES.boss.color
  if (TYPES[type]?.color) return TYPES[type].color
  return '#9a9486'
}

const lum = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
// Rozjaśnia kolor, aż napis będzie czytelny na ciemnym tle
function readable(hex, bg = '#211e17', min = 4.5) {
  const ratio = c => { const [a, b] = [lum(c), lum(bg)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05) }
  let c = hex
  for (let t = 0; t <= 1 && ratio(c) < min; t += 0.05) {
    const mix = i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')
    c = `#${mix(1)}${mix(3)}${mix(5)}`
  }
  return c
}

// Kolor tekstu: boss, ultimate i postacie mają jaśniejszy odcień, żeby napisy były czytelne na ciemnym tle
export function textColorOf(type, zone, accent) {
  if (type === 'boss') return '#A78BFA'
  if (type === 'ultimate') return '#F0607A'
  const c = colorOf(type, zone, accent)
  return type === 'character' || type === 'coin' || type === 'fate' || type === 'chalice' ? readable(c) : c
}
