import { runMany } from './engine.js'

self.onmessage = e => {
  const { cards, cfg, n, chars, seed } = e.data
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
