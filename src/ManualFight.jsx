import { useEffect, useMemo, useState } from 'react'
import { SKILLS } from './rules'
import { CardImg } from './PanelCards.jsx'
import { DICE, basicEffect, blocked, replay, skillEffect } from './sim/manual'

const R = n => Math.max(0, n)

function Bar({ label, value, max, cls }) {
  return (
    <div className={'mf-bar ' + cls}>
      <span>{label}</span><b>{R(value)}<small> / {max}</small></b>
      <div><i style={{ width: `${Math.min(100, (R(value) / Math.max(1, max)) * 100)}%` }} /></div>
    </div>
  )
}

function DieInput({ label, value, onChange }) {
  return (
    <div className="mf-die" role="group" aria-label={`Rzut ${label}`}>
      <span>{label}</span>
      {[1, 2, 3, 4, 5, 6].map(n => (
        <button key={n} type="button" className={value === n ? '' : 'ghost'} aria-pressed={value === n} onClick={() => onChange(n)}>{n}</button>
      ))}
    </div>
  )
}

// Walka prowadzona ręcznie: wybór akcji + wpisane rzuty z prawdziwej kostki
// onFinish: walka jest częścią partii, po rozstrzygnięciu wynik wraca na ekran postaci
export default function ManualFight({ fight, cards, thumbs, onActions, onEnd, onFinish }) {
  const S = fight.snap, actions = fight.actions
  const skills = SKILLS.find(x => x.card === S.cid).skills
  const fights = useMemo(() => replay(S, actions, skills.map(k => k.n)), [fight])
  const st = fights[fights.length - 1]
  const [pick, setPick] = useState(null)          // null | 0 (zwykły atak) | 1–5
  const [rolls, setRolls] = useState([])

  useEffect(() => { setPick(st.double ? 0 : null); setRolls([]) }, [actions.length])

  const choose = k => { setPick(k); setRolls(k ? DICE[S.cid][k - 1].map(() => null) : []) }
  const push = a => onActions([...actions, a])
  const dice = pick ? DICE[S.cid][pick - 1] : []
  const ready = pick != null && rolls.length === dice.length && rolls.every(Boolean)
  const preview = st.phase === 'player' && ready ? (pick ? skillEffect(S, st, pick, rolls) : basicEffect(S, st)) : null
  const more = st.phase === 'won' && st.idx + 1 < S.opps.length
  const over = st.phase === 'lost' || (st.phase === 'won' && !more)
  const status = [
    st.fury > 0 && `Bycza Furia: +${st.fury} zwinności`,
    st.dodge > 0 && `Unik: jeszcze ${st.dodge} ${st.dodge === 1 ? 'atak' : 'ataki'}`,
    st.reward !== 1 && `Nagroda pieniężna × ${st.reward}`,
  ].filter(Boolean)

  return (
    <section className="panel mf">
      <div className="mf-top">
        <div className="mf-side">
          <CardImg card={cards[S.cid]} id={S.cid} thumbs={thumbs} />
          <div>
            <h2>{S.name}</h2>
            <Bar label="Życie" value={st.hp} max={S.HP} cls="me" />
            <p className="small">Mana <b className="mf-mana">{st.mana}</b> · atak {S.DPS} · zwinność {S.PR + st.fury}{S.cid === 3 ? ` · C = ${S.C}` : ''}</p>
          </div>
        </div>
        <div className="mf-side">
          <CardImg card={cards[st.opp.id]} id={st.opp.id} thumbs={thumbs} />
          <div>
            <h2>{st.opp.name}</h2>
            <Bar label="Życie" value={st.mhp} max={st.opp.hp} cls="opp" />
            <p className="small">atak {st.opp.atk} · zwinność {st.opp.agi}</p>
          </div>
        </div>
      </div>
      {status.length > 0 && <p className="mf-status small">{status.join(' · ')}</p>}

      {st.phase === 'init' && <div className="mf-step">
        <h3>Remis zwinności: kto wygrał rzut kostką?</h3>
        <div className="mf-row">
          <button onClick={() => push({ t: 'init', first: true })}>Zaczyna {S.name}</button>
          <button className="ghost" onClick={() => push({ t: 'init', first: false })}>Zaczyna {st.opp.name}</button>
        </div>
      </div>}

      {st.phase === 'player' && <div className="mf-step">
        <h3>Tura {st.turn}: co robi {S.name}?</h3>
        <div className="mf-acts">
          <button className={pick === 0 ? '' : 'ghost'} aria-pressed={pick === 0} onClick={() => choose(0)}>
            <b>{st.double ? 'Podwójny zwykły atak' : 'Zwykły atak'}</b><small>mana: 0</small>
          </button>
          {skills.map((sk, i) => {
            const why = blocked(S, st, i + 1)
            return (
              <button key={i} className={pick === i + 1 ? '' : 'ghost'} aria-pressed={pick === i + 1} disabled={!!why} onClick={() => choose(i + 1)}>
                <b>{i + 1}. {sk.n}</b><small>{why || `mana: ${i + 1}`}</small>
              </button>
            )
          })}
        </div>
        {pick != null && <div className="mf-calc">
          {pick > 0 && <p className="small muted">{skills[pick - 1].f.map((f, i) => <span key={i}>{f}</span>)}</p>}
          {dice.map((l, i) => <DieInput key={l} label={l} value={rolls[i]} onChange={n => setRolls(r => r.map((x, j) => (j === i ? n : x)))} />)}
          {preview ? <p className="mf-prev" aria-live="polite"><b>{preview.dmg > 0 ? `${preview.dmg} obrażeń` : preview.hp != null ? `Życie: ${R(st.hp)} → ${preview.hp}` : 'Bez obrażeń'}</b><span>{preview.calc}</span></p>
            : <p className="small muted">Wpisz, co wypadło na kostce.</p>}
          <button disabled={!preview} onClick={() => push(pick ? { t: 'skill', k: pick, r: rolls } : { t: 'basic' })}>Zatwierdź</button>
        </div>}
      </div>}

      {st.phase === 'won' && <div className="mf-step">
        <p className="pg-verdict win">{S.name} wygrywa z: {st.opp.name}. Zostaje {st.hp} życia.{st.reward !== 1 ? ` Nagroda pieniężna × ${st.reward}.` : ''}</p>
        {more && <button onClick={() => push({ t: 'next' })}>Następny boss: {S.opps[st.idx + 1].name}</button>}
      </div>}
      {st.phase === 'lost' && <p className="pg-verdict lose">{S.name} przegrywa z: {st.opp.name} i traci żeton życia.</p>}
      {over && onFinish && <button className="mf-finish" onClick={() => onFinish(fights)}>Wróć do postaci</button>}

      <div className="mf-row mf-tools">
        <button className="ghost" disabled={!actions.length} onClick={() => onActions(actions.slice(0, -1))}>Cofnij ostatni ruch</button>
        <button className="ghost" disabled={!actions.length} onClick={() => onActions([])}>Walka od nowa</button>
        <button className="ghost" onClick={onEnd}>{onFinish ? 'Przerwij bez zapisywania' : 'Zakończ i zmień zestaw'}</button>
      </div>

      {fights.map((f, i) => f.log.length > 0 && { f, i }).filter(Boolean).reverse().map(({ f, i }) => (
        <div key={i}>
          <h3>Przebieg{S.opps.length > 1 ? `: ${f.opp.name}` : ''}</h3>
          <ol className="mf-log">
            {[...f.log].reverse().map((e, j) => (
              <li key={f.log.length - j} className={e.who === 'm' ? 'mob' : 'me'}>
                <span className="mf-lh"><b>Tura {e.turn} · {e.who === 'm' ? f.opp.name : S.name}: {e.who === 'm' ? 'atak' : e.title}</b>
                  <span>{e.dmg > 0 ? `${e.dmg} obrażeń` : ''}</span></span>
                {e.rolls?.length > 0 && <span>Rzuty: {e.rolls.join(', ')}</span>}
                {e.calc && <span>{e.calc}</span>}
                <span className="muted">Życie: {S.name} {R(e.hp)} · {f.opp.name} {R(e.mhp)}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}
