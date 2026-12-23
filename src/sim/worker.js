import { runMany, runMulti } from './engine.js'

self.onmessage = e => {
  const { cfg, n, chars, seed } = e.data
  const cards = JSON.parse(JSON.stringify(e.data.cards))
  for (const [id, o] of Object.entries(cfg.statOverrides || {})) if (cards[id]) for (const [k, v] of Object.entries(o)) if (v !== '' && v != null) cards[id][k] = String(v)
  {
    const r = runMulti(cards, cfg, n, seed, k => self.postMessage({ progress: k / n }), chars)
    self.postMessage({ results: r.perChar, multi: { medRound: r.medRound, noWinner: r.noWinner, seat: r.seat, bossWins: r.bossWins, kielWins: r.kielWins, outRate: r.outRate, questStats: r.questStats, duelsPerGame: r.duelsPerGame, ultStats: r.ultStats } })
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
