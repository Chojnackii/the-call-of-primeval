// Podpowiedź koloru postaci: dominujący, nasycony kolor z ramki karty (zewnętrzny pas obrazu)
export function dominantFrameColor(data, w, h) {
  const bx = Math.round(w * 0.09), by = Math.round(h * 0.07)
  const bins = Array.from({ length: 24 }, () => ({ w: 0, r: 0, g: 0, b: 0 }))
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x >= bx && x < w - bx && y >= by && y < h - by) continue
      const i = (y * w + x) * 4
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      const v = max / 255, s = max ? (max - min) / max : 0
      if (s < 0.3 || v < 0.25) continue
      const d = max - min
      let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
      hue = (hue * 60 + 360) % 360
      const bin = bins[Math.floor(hue / 15) % 24]
      const wt = s * v
      bin.w += wt; bin.r += r * wt; bin.g += g * wt; bin.b += b * wt
    }
  }
  const best = bins.reduce((a, c) => (c.w > a.w ? c : a), bins[0])
  if (!best.w) return null
  let [r, g, b] = [best.r / best.w, best.g / best.w, best.b / best.w]
  const f = Math.max(r, g, b) < 215 ? 215 / Math.max(r, g, b) : 1
  const hex = n => Math.min(255, Math.round(n * f)).toString(16).padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}`
}
