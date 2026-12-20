import { runMany, runMulti } from './engine.js'

self.onmessage = e => {
  const { cards, cfg, n, chars, seed } = e.data
  if (cfg.players > 1) {
    const r = runMulti(cards, cfg, n, seed, k => self.postMessage({ progress: k / n }), chars)
    self.postMessage({ results: r.perChar, multi: { medRound: r.medRound, noWinner: r.noWinner, seat: r.seat } })
    return
  }
  const results = {}
  let done = 0
  const total = n * chars.length
  for (const cid of chars) {
    results[cid] = runMany(cards, cid, cfg, n, seed + cid, k => self.postMessage({ progress: (done + k) / total }))
    done += n
    self.postMessage({ progress: done / total })
  }
  self.postMessage({ results })
}
