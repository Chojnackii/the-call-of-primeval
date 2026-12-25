import { useEffect, useMemo, useState } from 'react'
import { usePanelCards, CardTile, CardZoom } from './PanelCards.jsx'
import QuickFight, { loadFight } from './QuickFight.jsx'
import GameScreen from './GameScreen.jsx'
import GameSummary, { RESULT } from './GameSummary.jsx'
import { addHistory, isEmpty, loadGame, loadHistory, newGame, saveGame, summarize } from './game'
import './game.css'

// Panel gracza: wybór postaci → partia → podsumowanie. Obok szybka walka poza partią.
export default function PlayerPanel({ onBack }) {
  const [quick, setQuick] = useState(() => !loadGame() && !!loadFight())   // przerwana szybka walka wraca po odświeżeniu
  useEffect(() => { window.scrollTo(0, 0) }, [quick])
  return quick ? <QuickFight onBack={() => setQuick(false)} /> : <Game onBack={onBack} onQuick={() => setQuick(true)} />
}

const day = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' })

function Game({ onBack, onQuick }) {
  const { list, thumbs, err } = usePanelCards()
  const cards = useMemo(() => (list?.length ? Object.fromEntries(list.map(c => [c.id, c])) : null), [list])
  const [game, setGame] = useState(loadGame)
  const [past, setPast] = useState(loadHistory)
  const [sum, setSum] = useState(null)          // otwarte podsumowanie
  const [cid, setCid] = useState(null)
  const [zoom, setZoom] = useState(null)

  useEffect(() => { saveGame(game) }, [game])
  useEffect(() => { window.scrollTo(0, 0) }, [game?.stage, game?.id, sum])

  const finish = result => {
    if (!isEmpty(game)) { const s = summarize(game, cards, result); setPast(addHistory(s)); setSum(s) }
    setGame(null); setCid(null)
  }

  const head = (title, extra) => (
    <header className="bar"><h1>{title}</h1><div className="who">{extra}<button className="ghost" onClick={onBack}>{extra ? 'Biblioteka' : 'Wróć do biblioteki'}</button></div></header>
  )
  const zoomBox = zoom && <CardZoom card={zoom} thumbs={thumbs} onClose={() => setZoom(null)} />

  if (!cards) return <main className="shell sim">{head('Panel gracza')}<section className="panel"><p className="muted">{err || 'Wczytuję karty…'}</p></section></main>

  if (sum) return (
    <main className="shell sim panelg">
      {head('Podsumowanie partii')}
      <GameSummary sum={sum} cards={cards} thumbs={thumbs} onZoom={setZoom} onClose={() => setSum(null)} />
      {zoomBox}
    </main>
  )

  if (game) return <GameScreen g={game} set={setGame} cards={cards} thumbs={thumbs} head={head} err={err} onFinish={finish} />

  return (
    <main className="shell sim panelg">
      {head('Panel gracza')}
      {err && <p className="notice">{err} Pokazuję karty zapisane na tym urządzeniu.</p>}
      <section className="gm-intro">
        <h2>Kim grasz?</h2>
        <div className="pc-grid gm-chars">
          {[1, 2, 3, 4, 5].filter(c => cards[c]).map(c => (
            <CardTile key={c} id={c} card={cards[c]} thumbs={thumbs} selected={cid === c} onPick={() => setCid(c)} onZoom={setZoom} />
          ))}
        </div>
        <button className="gm-main" disabled={!cid} onClick={() => setGame(newGame(cid))}>
          {cid ? `Rozpocznij partię: ${cards[cid].name}` : 'Wybierz postać'}
        </button>
        <p className="small"><button className="linkbtn" onClick={onQuick}>Szybka walka bez partii</button></p>
      </section>

      {past.length > 0 && (
        <section className="panel">
          <h2>Ostatnie partie</h2>
          <ul className="gm-past">
            {past.map(p => (
              <li key={p.id}><button className="ghost" onClick={() => setSum(p)}>
                <b>{p.name}</b><span>{RESULT[p.result]}</span>
                <span className="muted">{day(p.end)}, walki: {p.fights.length}, karty losu: {p.fates.length}</span>
              </button></li>
            ))}
          </ul>
        </section>
      )}
      {zoomBox}
    </main>
  )
}
