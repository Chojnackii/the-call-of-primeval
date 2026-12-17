// Odczyt statystyk (atak, życie, zwinność) z paska na dole karty.
// Bez zewnętrznych bibliotek: wycina trzy pola, znajduje cyfry i porównuje je ze wzorcami
// zebranymi z kart, które już zostały odczytane (src/statsTemplates.json).
import templates from './statsTemplates.json'

const W = 744
const REGIONS = [[160, 290], [342, 480], [528, 640]]   // atak, życie, zwinność (px przy szerokości 744)
const Y0 = 0.895, Y1 = 0.99
const FW = 14, FH = 20

function crop(img) {
  const h = Math.round(img.naturalHeight * W / img.naturalWidth)
  const c = document.createElement('canvas'); c.width = W; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, W, h)
  return { ctx, h }
}

function regionMask(ctx, h, a, b, thr) {
  const y0 = Math.floor(h * Y0), y1 = Math.floor(h * Y1)
  const w = b - a, hh = y1 - y0
  const d = ctx.getImageData(a, y0, w, hh).data
  let ring = new Uint8Array(w * hh)
  for (let i = 0; i < w * hh; i++) ring[i] = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > thr ? 1 : 0
  const dil = new Uint8Array(w * hh)                     // dylatacja 3x3
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    let v = 0
    for (let dy = -1; dy <= 1 && !v; dy++) for (let dx = -1; dx <= 1; dx++) {
      const yy = y + dy, xx = x + dx
      if (yy >= 0 && yy < hh && xx >= 0 && xx < w && ring[yy * w + xx]) { v = 1; break }
    }
    dil[y * w + x] = v
  }
  // tło = piksele wolne połączone z krawędzią; wnętrze liter = reszta wolnych
  const bg = new Uint8Array(w * hh), stack = []
  const push = (x, y) => { const i = y * w + x; if (!dil[i] && !bg[i]) { bg[i] = 1; stack.push(i) } }
  for (let x = 0; x < w; x++) { push(x, 0); push(x, hh - 1) }
  for (let y = 0; y < hh; y++) { push(0, y); push(w - 1, y) }
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i / w) | 0
    if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y)
    if (y > 0) push(x, y - 1); if (y < hh - 1) push(x, y + 1)
  }
  const fill = new Uint8Array(w * hh)
  for (let i = 0; i < w * hh; i++) fill[i] = !dil[i] && !bg[i] ? 1 : 0
  return { fill, w, h: hh }
}

function boxes({ fill, w, h }) {
  const lab = new Int32Array(w * h), out = []
  let n = 0
  for (let s = 0; s < w * h; s++) {
    if (!fill[s] || lab[s]) continue
    n++; lab[s] = n
    const st = [s]; let x0 = w, x1 = 0, y0 = h, y1 = 0, area = 0
    while (st.length) {
      const i = st.pop(), x = i % w, y = (i / w) | 0
      area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (j >= 0 && fill[j] && !lab[j]) { lab[j] = n; st.push(j) }
    }
    if (area >= 25) out.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 })
  }
  out.sort((a, b) => a.x - b.x)
  const merged = []
  for (const b of out) {                                    // oczka cyfr (0, 6, 8, 9, 4) wpadają do właściwej cyfry
    const m = merged[merged.length - 1]
    if (m && b.x >= m.x && b.x + b.w <= m.x + m.w + 1) {
      const y0 = Math.min(m.y, b.y), y1 = Math.max(m.y + m.h, b.y + b.h)
      m.y = y0; m.h = y1 - y0
    } else merged.push({ ...b })
  }
  return merged.filter(b => !(b.h < 30 && b.w <= b.h))      // drobne wnętrza liter
}

function feature(fill, rw, b) {
  const f = new Float32Array(FW * FH + 2)
  for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
    const xa = b.x + (i * b.w) / FW, xb = b.x + ((i + 1) * b.w) / FW
    const ya = b.y + (j * b.h) / FH, yb = b.y + ((j + 1) * b.h) / FH
    let s = 0, c = 0
    for (let y = Math.floor(ya); y < Math.max(Math.ceil(yb), Math.floor(ya) + 1); y++)
      for (let x = Math.floor(xa); x < Math.max(Math.ceil(xb), Math.floor(xa) + 1); x++) { s += fill[y * rw + x]; c++ }
    f[j * FW + i] = s / c
  }
  f[FW * FH] = (b.w / Math.max(b.h, 1)) * 3
  f[FW * FH + 1] = (b.h / 52) * 3
  return f
}

let TPL
function classify(f) {
  TPL ||= templates.items.map(([ch, hex, r1, r2]) => {
    const t = new Float32Array(FW * FH + 2)
    for (let i = 0; i < FW * FH; i++) t[i] = parseInt(hex[i], 16) / 15
    t[FW * FH] = r1; t[FW * FH + 1] = r2
    return { ch, f: t }
  })
  let best = null, bd = Infinity
  for (const t of TPL) {
    let d = 0
    for (let i = 0; i < f.length; i++) { const e = f[i] - t.f[i]; d += e * e }
    if (d < bd) { bd = d; best = t.ch }
  }
  return { ch: best, d: bd }
}

export function glyphsFor(img, k) {
  const { ctx, h } = crop(img)
  for (const thr of [150, 170, 130, 190]) {
    const m = regionMask(ctx, h, REGIONS[k][0], REGIONS[k][1], thr)
    const bs = boxes(m)
    if (bs.length >= 1 && bs.length <= 3) return { feats: bs.map(b => feature(m.fill, m.w, b)), thr }
  }
  return { feats: [], thr: 0 }
}

// Zwraca [{ value, uncertain, crop }, x3]; value to tekst ('12', '-', '+1') lub '' gdy nie rozpoznano.
export function readStats(img) {
  return [0, 1, 2].map(k => {
    const { feats, thr } = glyphsFor(img, k)
    if (!feats.length) return { value: '', uncertain: true }
    const cl = feats.map(classify)
    const value = cl.map(c => c.ch).join('')
    const uncertain = thr !== 150 || cl.some(c => c.d > templates.maxD)
    return { value, uncertain }
  })
}

export function cropStrip(img) {
  const { ctx, h } = crop(img)
  const y0 = Math.floor(h * Y0), y1 = Math.floor(h * Y1)
  const c = document.createElement('canvas'); c.width = 520; c.height = y1 - y0
  c.getContext('2d').drawImage(ctx.canvas, 110, y0, 520, y1 - y0, 0, 0, 520, y1 - y0)
  return c.toDataURL('image/png')
}

export function featureToTemplate(f) {
  let hex = ''
  for (let i = 0; i < FW * FH; i++) hex += Math.round(f[i] * 15).toString(16)
  return [hex, +f[FW * FH].toFixed(2), +f[FW * FH + 1].toFixed(2)]
}
export { classify as _classify }
