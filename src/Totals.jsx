import { useEffect } from 'react'
import { pad } from './images'
import { StatIcon, STAT_META, showStat } from './StatIcons'
import { useBackLayer } from './history'

const num = v => (/^\d+$/.test(String(v ?? '')) ? Number(v) : null)

export default function Totals({ cards, thumbs, onRemove, onClose }) {
  useBackLayer(true, onClose)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const stats = STAT_META.map(([k, l, col]) => {
    const vals = cards.map(c => num(c[k])).filter(v => v !== null)
    const sum = vals.reduce((a, b) => a + b, 0)
    return { k, l, col, sum, n: vals.length, avg: vals.length ? sum / vals.length : null, max: vals.length ? Math.max(...vals) : null }
  })
  const odd = cards.flatMap(c => STAT_META
    .filter(([k]) => c[k] != null && num(c[k]) === null)
    .map(([k, l]) => `#${pad(c.id)} ${l}: ${c[k]}`))

  return (
    <div className="cmp" role="dialog" aria-modal="true" aria-label="Suma statystyk">
      <div className="cmpbar">
        <h2>Suma statystyk · {cards.length} {cards.length === 1 ? 'karta' : 'kart'}</h2>
        <button className="ghost" onClick={onClose}>Zamknij</button>
      </div>
      <div className="cmpbody">
        <div className="totgrid">
          {stats.map(s => (
            <div key={s.k} className="totcard" style={{ '--sc': s.col }}>
              <span className="cmplabel"><StatIcon k={s.k} />{s.l}</span>
              <b>{s.sum}</b>
              <small>
                {s.n ? `średnia ${s.avg.toFixed(1).replace('.', ',')} · maks. ${s.max} · ${s.n} z ${cards.length} kart ma wartość` : 'brak wartości liczbowych'}
              </small>
            </div>
          ))}
        </div>
        {odd.length > 0 && (
          <p className="muted small">Pominięte w sumach (nie są zwykłymi liczbami): {odd.join('; ')}. Pole „–” oznacza brak wartości.</p>
        )}
        <ul className="totlist">
          {cards.map(c => (
            <li key={c.id}>
              {thumbs[c.thumb_path] ? <img src={thumbs[c.thumb_path]} alt="" /> : <span className="ph" />}
              <div className="totname"><b>#{pad(c.id)} {c.name || 'Bez nazwy'}</b>
                <span>{STAT_META.map(([k]) => showStat(c[k])).join(' · ')}</span></div>
              <button className="ghost iconbtn" onClick={() => onRemove(c.id)} aria-label={`Usuń kartę ${c.id} z liczenia`}>✕</button>
            </li>
          ))}
        </ul>
        {cards.length === 0 && <p className="muted">Nie wybrano żadnej karty.</p>}
      </div>
    </div>
  )
}
