import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import GameReplay from './GameReplay.jsx'
import { QUEST_DEFS, TIERS, defaultConfig, initialConfig, ZONE_LABEL, ULT_NAMES, ULT_FROM } from './sim/engine'

const CHARS = [[1, 'Legathus'], [2, 'Epitafia'], [3, 'Ulrych'], [4, 'Azzymuth'], [5, 'Nox II']]
const HOW = { kielichy: 'Kielichy', boss: 'Bossowie', przegrana: 'Wygrał ktoś inny', 'odpadł': 'Odpada', limit: 'Limit tur' }
const fmtTime = s => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : s >= 60 ? `${Math.round(s / 60)} min` : `${Math.round(s)} s`)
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
  const [eta, setEta] = useState(null)
  const started = useRef(0)
  const [res, setRes] = useState(null)
  const [err, setErr] = useState('')
  const worker = useRef()
  const [total, setTotal] = useState(null)        // licznik wspólny dla wszystkich urządzeń (tabela sim_counter w bazie)
  const [totalErr, setTotalErr] = useState(false)
  useEffect(() => {
    supabase.from('sim_counter').select('games,runs').eq('id', 1).maybeSingle()
      .then(({ data, error }) => { if (error || !data) setTotalErr(true); else setTotal(data) })
  }, [])

  useEffect(() => {
    let alive = true
    supabase.from('cards').select('id,name,atk,hp,agi').then(({ data, error }) => {
      const list = !error && data?.length ? data : loadCards()
      if (!alive) return
      if (!list?.length) return setErr('Brak danych kart. Otwórz najpierw bibliotekę z internetem.')
      setCards(Object.fromEntries(list.map(c => [c.id, { name: c.name, atk: c.atk, hp: c.hp, agi: c.agi }])))
    })
    return () => { alive = false; worker.current?.terminate() }
  }, [])

  const setQ = (k, patch) => setCfg(c => ({ ...c, quests: { ...c.quests, [k]: { ...c.quests[k], ...patch } } }))

  function run() {
    const missing = [1, 2, 3, 4, 5, 96, 97].filter(i => !cards[i])
    if (missing.length) return setErr(`Brakuje kart: ${missing.join(', ')}.`)
    setErr(''); setRes(null); setBusy(true); setProgress(0); setEta(null); started.current = Date.now()
    worker.current?.terminate()
    const w = new Worker(new URL('./sim/worker.js', import.meta.url), { type: 'module' })
    worker.current = w
    w.onmessage = e => {
      if (e.data.progress != null) { setProgress(e.data.progress); const el = (Date.now() - started.current) / 1000; if (e.data.progress > 0.01) setEta(el / e.data.progress - el) }
      if (e.data.results) {
        setRes({ r: e.data.results, multi: e.data.multi, n, cfg }); setBusy(false); w.terminate()
        supabase.rpc('add_sim_run', { g: n * (cfg.players > 1 ? 1 : 5) }).then(({ data, error }) => {
          if (error || !data?.length) { setTotalErr(true); return }
          setTotalErr(false); setTotal(data[0])
        })
      }
    }
    w.onerror = e => { setErr('Błąd symulacji: ' + e.message); setBusy(false) }
    w.postMessage({ cards, cfg, n, chars: CHARS.map(c => c[0]), seed: Date.now() % 100000 })
  }
  const stop = () => { worker.current?.terminate(); setBusy(false) }

  return (
    <section className="panel simtool">
      <h2>Symulator</h2>
      <p className="muted small">
        Rozgrywa wiele gier na 2–4 graczy z losowymi postaciami (z pojedynkami na rany i kartami ultimate) według zasad z tej strony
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
            {[1000, 10000, 50000, 100000, 1000000, 5000000].map(v => <option key={v} value={v}>{v.toLocaleString('pl-PL')}</option>)}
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
          <input type="checkbox" checked={cfg.duels} disabled={busy} onChange={e => setCfg({ ...cfg, duels: e.target.checked })} />
          Pojedynki graczy
        </label>
        <label className="check">
          <input type="checkbox" checked={cfg.duelTieAgi !== false} disabled={busy || !cfg.duels} onChange={e => setCfg({ ...cfg, duelTieAgi: e.target.checked })} />
          Remis w pojedynku wygrywa wyższa zwinność (z itemami)
        </label>
        <label className="check">
          <input type="checkbox" checked={cfg.questsEndGame} disabled={busy}
            onChange={e => setCfg({ ...cfg, questsEndGame: e.target.checked })} />
          Kielichy kończą grę
        </label>
        <label className="check">
          <input type="checkbox" checked={cfg.ultimates !== false} disabled={busy} onChange={e => setCfg({ ...cfg, ultimates: e.target.checked })} />
          Karty ultimate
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

      <p className="small simtotal">
        {total
          ? <>Łącznie przeprowadzone (wszyscy admini, wszystkie urządzenia): <b>{Number(total.runs).toLocaleString('pl-PL')}</b> symulacji, <b>{Number(total.games).toLocaleString('pl-PL')}</b> rozegranych gier</>
          : totalErr ? <span className="muted">Licznik symulacji jest niedostępny (brak tabeli w bazie albo internetu).</span>
          : <span className="muted">Wczytuję licznik…</span>}
      </p>
      <div className="inline">
        {!busy ? <button onClick={run} disabled={!cards}>Uruchom symulację</button>
          : <button className="ghost" onClick={stop}>Zatrzymaj</button>}
        {busy && <span className="muted small">{Math.round(progress * 100)}%{eta != null ? ` · zostało ok. ${fmtTime(eta)}` : ''}</span>}
      </div>
      {n >= 1000000 && !busy && <p className="muted small">1–5 mln gier liczy się długo (na komputerze kilkanaście minut do ponad godziny, na telefonie dużo dłużej). Nie zamykaj karty w trakcie; możesz zatrzymać w każdej chwili.</p>}
      {busy && <div className="pbar"><div style={{ width: `${progress * 100}%`, background: 'var(--accent)' }} /></div>}
      {err && <p className="error small">{err}</p>}

      {res && res.multi && (() => {
        const m = res.multi, P = res.cfg.players, fair = 1 / P
        const tierOrder = Object.keys(TIERS)
        const qList = Object.entries(QUEST_DEFS).filter(([k]) => res.cfg.quests[k].on && m.questStats[k]?.drawn)
          .sort((x, y) => tierOrder.indexOf(res.cfg.quests[x[0]].tier) - tierOrder.indexOf(res.cfg.quests[y[0]].tier))
        return (
          <div className="simres">
            <h3>Wynik: {res.n.toLocaleString('pl-PL')} gier, po {P} graczy</h3>

            <div className="kpis">
              <div className="kpi"><span>Wygrana bossami</span><b>{pct(m.bossWins)}</b><small>gier kończy się pokonaniem bossów</small></div>
              <div className="kpi"><span>Wygrana kielichami</span><b>{pct(m.kielWins)}</b><small>gier kończy się zebraniem 5 kielichów</small></div>
              <div className="kpi"><span>Bez zwycięzcy</span><b>{pct(m.noWinner)}</b><small>gier: wszyscy gracze odpadli</small></div>
              <div className="kpi"><span>Odpadnięcie</span><b>{pct(m.outRate)}</b><small>szansa, że dany gracz odpadnie w grze</small></div>
              <div className="kpi"><span>Długość gry</span><b>{m.medRound}</b><small>rund trwa typowa gra</small></div>
              <div className="kpi"><span>Pojedynki</span><b>{(m.duelsPerGame || 0).toFixed(1).replace('.', ',')}</b><small>pojedynków na grę (średnio)</small></div>
            </div>

            <h3>Postacie</h3>
            <p className="muted small">Przy {P} graczach uczciwa szansa na wygraną to {pct(fair)}. Zielony = powyżej, czerwony = wyraźnie poniżej.</p>
            <div className="tblscroll"><table className="tbl">
              <thead><tr><th>Postać</th><th>Szansa na wygraną</th><th>w tym bossami</th><th>w tym kielichami</th><th>Odpada</th></tr></thead>
              <tbody>{CHARS.map(([cid, name]) => {
                const r = res.r[cid]; const w = (r.how.kielichy || 0) + (r.how.boss || 0)
                const cls = w >= fair * 1.08 ? 'good' : w <= fair * 0.85 ? 'bad' : ''
                return (
                  <tr key={cid}><td>{name}</td><td className={'c-stat ' + cls}><b>{pct(w)}</b></td>
                    <td className="c-stat">{pct(r.how.boss)}</td><td className="c-stat">{pct(r.how.kielichy)}</td><td className="c-stat">{pct(r.how['odpadł'])}</td></tr>
                )
              })}</tbody>
            </table></div>
            <p className="muted small">„Szansa na wygraną” = w ilu grach z udziałem tej postaci to ona wygrała. Kolumny „w tym” rozbijają to na sposób wygranej.</p>

            <h3>Kolejność ruchu</h3>
            <p className="small">{m.seat.map((v, i) => `${i + 1}. gracz: ${pct(v)}`).join(' · ')}</p>
            <p className="muted small">Szansa na wygraną zależnie od tego, kto rusza się pierwszy. Im bliżej {pct(fair)} dla każdego, tym mniejsza przewaga pierwszego gracza.</p>

            {m.ultStats && res.cfg.ultimates !== false && <>
              <h3>Karty ultimate</h3>
              <div className="tblscroll"><table className="tbl">
                <thead><tr><th>Karta</th><th>Z moba</th><th>Zdobyta</th><th>Posiadacz wygrywa</th><th>Typowa runda</th></tr></thead>
                <tbody>{Object.entries(ULT_NAMES).map(([u, name]) => {
                  const v = m.ultStats[u]; const mob = Object.keys(ULT_FROM).find(k => ULT_FROM[k] === Number(u))
                  return (
                    <tr key={u}><td>{String(u).padStart(3, '0')} {name}</td><td className="c-stat">{String(mob).padStart(3, '0')}</td>
                      <td className="c-stat">{pct(v?.got)}</td><td className="c-stat">{v?.win == null ? '–' : pct(v.win)}</td><td className="c-stat">{v?.t ?? '–'}</td></tr>
                  )
                })}</tbody>
              </table></div>
              <p className="muted small">
                „Zdobyta” = w ilu grach ktoś zdobył tę kartę. „Posiadacz wygrywa” = jak często gracz z tą kartą wygrywa grę
                (uczciwie {pct(fair)}; część przewagi bierze się stąd, że kartę zdobywają częściej silniejsi gracze).
              </p>
            </>}

            <h3>Questy</h3>
            <div className="tblscroll"><table className="tbl">
              <thead><tr><th>Quest</th><th>Poziom</th><th>Wykonany</th><th>Typowa runda</th></tr></thead>
              <tbody>{qList.map(([k, d]) => (
                <tr key={k}><td>{d.name}</td><td><span className={'tier t-' + res.cfg.quests[k].tier}>{TIERS[res.cfg.quests[k].tier]}</span></td>
                  <td className="c-stat">{pct(m.questStats[k].p)}</td><td className="c-stat">{m.questStats[k].t ?? '–'}</td></tr>
              ))}</tbody>
            </table></div>
            <p className="muted small">
              „Wykonany” = jak często gracz, który wylosował ten quest, zdążył go wykonać, zanim gra się skończyła.
              „Typowa runda” = w której rundzie zwykle go wykonywał. Questy z jednego poziomu powinny mieć podobne wartości.
            </p>
          </div>
        )
      })()}

      <GameReplay cards={cards} cfg={cfg} />
    </section>
  )
}
