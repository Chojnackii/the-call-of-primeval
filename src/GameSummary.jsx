import { CardImg, CardTile } from './PanelCards.jsx'
import { FightList } from './GameScreen.jsx'
import { STAT_META, StatIcon } from './StatIcons'
import { ULT_NAMES } from './sim/engine'
import { FATE_NAMES, totals } from './game'

export const RESULT = { won: 'Wygrana', lost: 'Przegrana', stop: 'Przerwana' }

function Bars({ rows, total }) {
  const max = Math.max(1, ...rows.map(r => r[1]))
  return (
    <ul className="gm-bars">
      {rows.map(([l, n]) => (
        <li key={l}><span>{l}</span><i aria-hidden="true"><b style={{ width: `${(n / max) * 100}%` }} /></i><strong>{n}</strong><small>{total ? Math.round((n / total) * 100) : 0}%</small></li>
      ))}
    </ul>
  )
}

export default function GameSummary({ sum, cards, thumbs, onZoom, onClose }) {
  const t = totals(sum)
  const lost = sum.got.filter(i => !sum.items.includes(i))
  const moves = t.moves.reduce((a, m) => a + m[1], 0)
  const tile = id => <CardTile key={id} id={id} card={cards[id]} name={ULT_NAMES[id]} stats={id < 98} thumbs={thumbs} onZoom={onZoom} onPick={() => cards[id] && onZoom(cards[id])} />
  return (
    <>
      <section className="gm-sum">
        <CardImg card={cards[sum.cid]} id={sum.cid} thumbs={thumbs} />
        <div>
          <p className={'pg-verdict ' + (sum.result === 'lost' ? 'lose' : 'win')}>{RESULT[sum.result]}</p>
          <h2>{sum.name}</h2>
          <p className="muted small">{new Date(sum.end).toLocaleString('pl-PL', { dateStyle: 'long', timeStyle: 'short' })}, żetony życia: {sum.tokens}</p>
          <dl className="gm-stats">
            {STAT_META.map(([k, l, col]) => <div key={k} style={{ '--sc': col }}><dt><StatIcon k={k} />{l}</dt><dd>{sum[k]}</dd></div>)}
          </dl>
          <button onClick={onClose}>Nowa partia</button>
        </div>
      </section>

      <section className="panel">
        <h2>Karty losu ({sum.fates.length})</h2>
        {sum.fates.length ? <Bars rows={t.fates.map(f => [cards[f.c]?.name || FATE_NAMES[f.c], f.n])} total={sum.fates.length} />
          : <p className="muted">W tej partii nie zaznaczono żadnej karty losu.</p>}
      </section>

      <section className="panel">
        <h2>Walki</h2>
        {sum.fights.length ? (
          <>
            <dl className="gm-nums">
              {[['Wygrane', t.won], ['Przegrane', t.lost], ['Zadane obrażenia', t.dealt], ['Otrzymane obrażenia', t.taken], ['Najmocniejszy cios', t.max], ['Tury', t.turns]].map(([l, n]) => <div key={l}><dt>{l}</dt><dd>{n}</dd></div>)}
            </dl>
            <FightList fights={sum.fights} />
          </>
        ) : <p className="muted">W tej partii nie było walk.</p>}
      </section>

      {moves > 0 && <section className="panel"><h2>Wybory w walce</h2><Bars rows={t.moves} total={moves} /></section>}

      <section className="panel">
        <h2>Itemy na koniec ({sum.items.length})</h2>
        {sum.items.length ? <div className="pc-grid">{sum.items.map(tile)}</div> : <p className="muted">Brak.</p>}
        {lost.length > 0 && <><h2>Sprzedane i stracone ({lost.length})</h2><div className="pc-grid">{lost.map(tile)}</div></>}
        {sum.ult.length > 0 && <><h2>Karty ultimate ({sum.ult.length})</h2><div className="pc-grid">{sum.ult.map(tile)}</div></>}
      </section>
    </>
  )
}
