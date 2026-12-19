import { useEffect, useState } from 'react'
import { RULES, RULES_VERSION } from './rules'

const LABEL = { ok: 'Ustalone', todo: 'Do ustalenia', test: 'Do potwierdzenia' }

export default function Simulation({ onBack }) {
  const [onlyTodo, setOnlyTodo] = useState(false)
  useEffect(() => { window.scrollTo(0, 0) }, [])
  const all = RULES.flatMap(r => r.items)
  const done = all.filter(i => i.s === 'ok').length
  return (
    <main className="shell sim">
      <header className="bar">
        <h1>Symulacja rozgrywki</h1>
        <button className="ghost" onClick={onBack}>Wróć do biblioteki</button>
      </header>

      <section className="panel">
        <h2>Zasady gry</h2>
        <p className="muted small">
          Spisywane na bieżąco (wersja {RULES_VERSION}). Ustalone: {done} z {all.length}.
          Na podstawie tych zasad powstanie symulacja, a potem gra.
        </p>
        <div className="pbar" aria-hidden="true">
          <div style={{ width: `${(done / all.length) * 100}%`, background: 'var(--accent)' }} />
        </div>
        <label className="check">
          <input type="checkbox" checked={onlyTodo} onChange={e => setOnlyTodo(e.target.checked)} />
          Pokaż tylko otwarte pytania
        </label>
      </section>

      {RULES.map(sec => {
        const items = onlyTodo ? sec.items.filter(i => i.s !== 'ok') : sec.items
        if (!items.length) return null
        return (
          <section key={sec.id} className="panel">
            <h2>{sec.title}</h2>
            <ul className="rules">
              {items.map((it, i) => (
                <li key={i} className={'r-' + it.s}>
                  <span className="rtag">{LABEL[it.s]}</span>
                  <span>{it.t}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </main>
  )
}
