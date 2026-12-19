import { useEffect, useState } from 'react'
import { RULES, RULES_VERSION, SKILLS, SKILL_LEGEND } from './rules'
import Simulator from './Simulator.jsx'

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

      <Simulator />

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
      {!onlyTodo && (
        <section className="panel">
          <h2>Umiejętności postaci</h2>
          <dl className="legend">
            {SKILL_LEGEND.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          {SKILLS.map(ch => (
            <details key={ch.card} className="skillchar">
              <summary>#{String(ch.card).padStart(3, '0')} {ch.name}</summary>
              {ch.intro && <ul className="skillintro">{ch.intro.map((t, i) => <li key={i}>{t}</li>)}</ul>}
              <ol className="skills">
                {ch.skills.map((sk, i) => (
                  <li key={i}>
                    <div className="skhead"><b>{i + 1}. {sk.n}</b><span className="mana" title={`${sk.mana} many`}>{'●'.repeat(sk.mana)} {sk.mana} many</span></div>
                    {sk.f.map((f, j) => <code key={j}>{f}</code>)}
                    {sk.d.length > 0 && <ul>{sk.d.map((d, j) => <li key={j}>{d}</li>)}</ul>}
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </section>
      )}
    </main>
  )
}
