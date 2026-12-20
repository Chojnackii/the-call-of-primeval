import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { QUEST_DEFS, TIERS, defaultConfig, initialConfig, ZONE_LABEL } from './sim/engine'

const CHARS = [[1, 'Legathus'], [2, 'Epitafia'], [3, 'Ulrych'], [4, 'Azzymuth'], [5, 'Nox II']]
const HOW = { kielichy: 'Kielichy', boss: 'Bossowie', przegrana: 'Wygrał ktoś inny', 'odpadł': 'Odpada', limit: 'Limit tur' }
const pct = v => `${((v || 0) * 100).toFixed(1).replace('.', ',')}%`
const FIELDS = {
  kupiec: [['n', 'kupionych']], poszuk: [['n', 'itemów ze skrzyń']], proba: [['n', 'wygranych'], ['zone', 'od strefy', 'zone']],
  mysliwy: [['zones', 'stref']], skarbnik: [['coins', 'monet']], wlosek: [['hp', 'maks. życie']], kolekcj: [['n', 'itemów z jednej strefy']],
  bogacz: [['coins', 'monet']], inwestor: [['n', 'itemów'], ['zone', 'strefa', 'zone']], mecenas: [['coins', 'monet']],
  seria: [['n', 'liczba wygranych']], pogromca: [['n', 'liczba mobów'], ['hp', 'min. życie moba']],
  mistrz: [['n', 'różnych umiejętności']], wytrwaly: [['turns', 'min. tur'], ['zone', 'od strefy', 'zone']],
  nietkniety: [['zone', 'strefa', 'zone']], bez: [['zones', 'stref z rzędu']],
  handlarz: [['n', 'sprzedanych'], ['auto', 'liczy auto-sprzedaż', 'bool']], danina: [['coins', 'monet']],
  zbieracz: [['n', 'itemów']], wszech: [['zones', 'różnych stref']],
}

function loadCards() {
  try { return JSON.parse(localStorage.getItem('primeval-cards-v1') || 'null') } catch { return null }
}

export default function Simulator() {
  const [cfg, setCfg] = useState(defaultConfig)
  const [n, setN] = useState(10000)
  const [cards, setCards] = useState(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [res, setRes] = useState(null)
  const [err, setErr] = useState('')
  const worker = useRef()

  useEffect(() => {
    let alive = true
    supabase.from('cards').select('id,name,atk,hp,agi').then(({ data, error }) => {
      const list = !error && data?.length ? data : loadCards()
      if (!alive) return
      if (!list?.length) return setErr('Brak danych kart. Otwórz najpierw bibliotekę z internetem.')
      setCards(Object.fromEntries(list.map(c => [c.id, { atk: c.atk, hp: c.hp, agi: c.agi }])))
    })
    return () => { alive = false; worker.current?.terminate() }
  }, [])

  const setQ = (k, patch) => setCfg(c => ({ ...c, quests: { ...c.quests, [k]: { ...c.quests[k], ...patch } } }))

  function run() {
    const missing = [1, 2, 3, 4, 5, 96, 97].filter(i => !cards[i])
    if (missing.length) return setErr(`Brakuje kart: ${missing.join(', ')}.`)
    setErr(''); setRes(null); setBusy(true); setProgress(0)
    worker.current?.terminate()
    const w = new Worker(new URL('./sim/worker.js', import.meta.url), { type: 'module' })
    worker.current = w
    w.onmessage = e => {
      if (e.data.progress != null) setProgress(e.data.progress)
      if (e.data.results) { setRes({ r: e.data.results, multi: e.data.multi, n, cfg }); setBusy(false); w.terminate() }
    }
    w.onerror = e => { setErr('Błąd symulacji: ' + e.message); setBusy(false) }
    w.postMessage({ cards, cfg, n, chars: CHARS.map(c => c[0]), seed: Date.now() % 100000 })
  }
  const stop = () => { worker.current?.terminate(); setBusy(false) }

  return (
    <section className="panel simtool">
      <h2>Symulator</h2>
      <p className="muted small">
        Rozgrywa wiele gier na 2–4 graczy z losowymi postaciami (bez pojedynków, bo ich mechanika nie jest gotowa) według zasad z tej strony
        i aktualnych statystyk kart. Gracz gra prosto: wybiera najsilniejszą umiejętność, leczy się przy niskim życiu,
        kupuje najlepsze itemy i celowo dąży do swoich questów.
      </p>

      <div className="simgrid">
        <label>Gotowe ustawienia
          <select defaultValue="" disabled={busy} onChange={e => { if (e.target.value) setCfg(e.target.value === 'p' ? initialConfig() : defaultConfig()); e.target.value = '' }}>
            <option value="">Wybierz…</option>
            <option value="d">Po strojeniu (cel 65 / 30 / 5)</option>
            <option value="p">Wartości wyjściowe (przed strojeniem)</option>
          </select>
        </label>
        <label>Liczba graczy w grze
          <select value={cfg.players} disabled={busy} onChange={e => setCfg({ ...cfg, players: +e.target.value })}>
            {[2, 3, 4].map(v => <option key={v} value={v}>{v} (losowe postacie, wyścig)</option>)}
          </select>
        </label>
        <label>{cfg.players > 1 ? 'Liczba gier' : 'Liczba gier na postać'}
          <select value={n} onChange={e => setN(+e.target.value)} disabled={busy}>
            {[1000, 10000, 50000, 100000].map(v => <option key={v} value={v}>{v.toLocaleString('pl-PL')}</option>)}
          </select>
        </label>
        <label>Questy
          <select value={cfg.mode} onChange={e => setCfg({ ...cfg, mode: e.target.value })} disabled={busy}>
            <option value="tiers">Poziomy: 3 łatwe, 1 średni, 1 trudny (wszystkie wymagane)</option>
            <option value="draw">Każdy losuje N z całej puli i musi wykonać wszystkie</option>
            <option value="any">Każdy ma wszystkie, wystarczy dowolne N</option>
          </select>
        </label>
        <label>N (dla trybów bez poziomów)
          <input type="number" min="1" max="10" value={cfg.need} disabled={busy || cfg.mode === 'tiers'}
            onChange={e => setCfg({ ...cfg, need: Math.max(1, Math.min(10, +e.target.value || 1)) })} />
        </label>
        <label>Szansa eventu przy „Przejściu”
          <select value={cfg.events ? cfg.eventChance : 0} disabled={busy}
            onChange={e => { const v = +e.target.value; setCfg({ ...cfg, events: v > 0, eventChance: v || cfg.eventChance }) }}>
            <option value={0}>Eventy wyłączone</option>
            {[0.25, 0.5, 0.75, 1].map(v => <option key={v} value={v}>{v * 100}%</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={cfg.questsEndGame} disabled={busy}
            onChange={e => setCfg({ ...cfg, questsEndGame: e.target.checked })} />
          Kielichy kończą grę
        </label>
      </div>

      <details className="qedit">
        <summary>Ustawienia questów</summary>
        {Object.entries(QUEST_DEFS).sort((a, b) => Object.keys(TIERS).indexOf(cfg.quests[a[0]].tier) - Object.keys(TIERS).indexOf(cfg.quests[b[0]].tier)).map(([k, d]) => (
          <div key={k} className="qrow">
            <div className="qtop">
              <label className="check">
                <input type="checkbox" checked={cfg.quests[k].on} disabled={busy} onChange={e => setQ(k, { on: e.target.checked })} />
                <b>{d.name}</b>
              </label>
              <select className={'tier t-' + cfg.quests[k].tier} value={cfg.quests[k].tier} disabled={busy} onChange={e => setQ(k, { tier: e.target.value })} aria-label="Poziom">
                {Object.entries(TIERS).map(([t, l]) => <option key={t} value={t}>{l}</option>)}
              </select>
            </div>
            <span className="muted small">{d.text(cfg.quests[k])}</span>
            <div className="qparams">
              {FIELDS[k].map(([f, label, kind]) => (
                <label key={f}>{label}
                  {kind === 'zone' ? (
                    <select value={cfg.quests[k][f]} disabled={busy} onChange={e => setQ(k, { [f]: +e.target.value })}>
                      {ZONE_LABEL.map((z, i) => <option key={i} value={i}>{z}</option>)}
                    </select>
                  ) : kind === 'bool' ? (
                    <input type="checkbox" checked={!!cfg.quests[k][f]} disabled={busy} onChange={e => setQ(k, { [f]: e.target.checked ? 1 : 0 })} />
                  ) : (
                    <input type="number" min="0" value={cfg.quests[k][f]} disabled={busy} onChange={e => setQ(k, { [f]: +e.target.value || 0 })} />
                  )}
                </label>
              ))}
            </div>
          </div>
        ))}
        <button className="ghost" disabled={busy} onClick={() => setCfg(defaultConfig())}>Przywróć domyślne</button>
      </details>

      <details className="qedit">
        <summary>Statystyki postaci (zmiana tylko w symulacji){Object.keys(cfg.statOverrides || {}).length ? ' – zmienione' : ''}</summary>
        {CHARS.map(([cid, name]) => (
          <div key={cid} className="qrow">
            <b>{name}</b>
            <div className="qparams">
              {[['atk', 'Atak'], ['hp', 'Życie'], ['agi', 'Zwinność']].map(([k, l]) => (
                <label key={k}>{l}
                  <input type="number" min="0" disabled={busy || cid === 4 && k === 'agi'}
                    placeholder={cards?.[cid]?.[k] ?? ''} value={cfg.statOverrides?.[cid]?.[k] ?? ''}
                    onChange={e => setCfg(c => {
                      const o = { ...(c.statOverrides || {}) }
                      o[cid] = { ...(o[cid] || {}), [k]: e.target.value }
                      if (e.target.value === '') delete o[cid][k]
                      if (!Object.keys(o[cid]).length) delete o[cid]
                      return { ...c, statOverrides: o }
                    })} />
                </label>
              ))}
            </div>
          </div>
        ))}
        <p className="muted small">Puste pole = wartość z bazy (szara podpowiedź). Zmiany nie zapisują się w bazie.</p>
      </details>

      <div className="inline">
        {!busy ? <button onClick={run} disabled={!cards}>Uruchom symulację</button>
          : <button className="ghost" onClick={stop}>Zatrzymaj</button>}
        {busy && <span className="muted small">{Math.round(progress * 100)}%</span>}
      </div>
      {busy && <div className="pbar"><div style={{ width: `${progress * 100}%`, background: 'var(--accent)' }} /></div>}
      {err && <p className="error small">{err}</p>}

      {res && (
        <div className="simres">
          <h3>Wynik ({res.n.toLocaleString('pl-PL')} {res.multi ? `gier po ${res.cfg.players} graczy` : 'gier na postać'})</h3>
          {res.multi && (
            <p className="small">
              Typowo gra kończy się w <b>{res.multi.medRound}. rundzie</b>.
              Szansa wygranej według kolejności ruchu: {res.multi.seat.map((v, i) => `${i + 1}. gracz ${pct(v)}`).join(', ')}.
              {res.multi.noWinner > 0 && ` Gry bez zwycięzcy: ${pct(res.multi.noWinner)}.`}
            </p>
          )}
          <div className="tblscroll"><table className="tbl">
            <thead><tr><th>Postać</th>{res.multi && <th>Gier</th>}{res.multi && <th>Wygrane</th>}{Object.keys(HOW).filter(h => res.multi || h !== 'przegrana').map(h => <th key={h}>{HOW[h]}</th>)}<th>{res.multi ? 'Runda wygranej' : 'Tura wygranej'} (kielichy / bossowie)</th><th>Zgony</th><th>Eventy</th></tr></thead>
            <tbody>{CHARS.map(([cid, name]) => { const r = res.r[cid]; return (
              <tr key={cid}><td>{name}</td>{res.multi && <td className="c-stat">{r.n.toLocaleString('pl-PL')}</td>}{res.multi && <td className="c-stat"><b>{pct((r.how.kielichy || 0) + (r.how.boss || 0))}</b></td>}{Object.keys(HOW).filter(h => res.multi || h !== 'przegrana').map(h => <td key={h} className="c-stat">{pct(r.how[h])}</td>)}
                <td className="c-stat">{r.medTurn.kielichy ?? '–'} / {r.medTurn.boss ?? '–'}</td><td className="c-stat">{r.deaths.toFixed(2).replace('.', ',')}</td><td className="c-stat">{(r.events || 0).toFixed(1).replace('.', ',')}</td></tr>
            ) })}</tbody>
          </table></div>
          <h3>Questy: ile gier zaliczyło quest (typowa tura)</h3>
          <div className="tblscroll"><table className="tbl">
            <thead><tr><th>Quest</th>{CHARS.map(([c, nm]) => <th key={c}>{nm}</th>)}</tr></thead>
            <tbody>{Object.entries(QUEST_DEFS).filter(([k]) => res.cfg.quests[k].on).map(([k, d]) => (
              <tr key={k}><td>{d.name}</td>{CHARS.map(([c]) => <td key={c} className="c-stat">{pct(res.r[c].quests[k].p)} <span className="muted">t{res.r[c].quests[k].t ?? '–'}</span></td>)}</tr>
            ))}</tbody>
          </table></div>
          <p className="muted small">W trybie „Każdy losuje N” procent questa dotyczy wszystkich gier, także tych, w których quest nie był wylosowany. W grze wieloosobowej gra kończy się, gdy ktoś wygra, więc questy innych graczy zostają niedokończone.</p>
        </div>
      )}
    </section>
  )
}
