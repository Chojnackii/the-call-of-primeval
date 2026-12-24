import { useEffect } from 'react'
import { LOOKS, setLook, useLook } from './looks'
import { useBackLayer } from '../history'

// Miniaturowe schematy układów: [x, y, szerokość, wysokość, kolor] na polu 60 x 40
const C = '#c8b98a', D = '#3a3528', T = '#7d745f'
const row = (n, x, y, w, h, gap, col) => Array.from({ length: n }, (_, i) => [x + i * (w + gap), y, w, h, col])
const SKETCH = {
  klasyczny: ['#16140f', [10, 3, 40, 3, T], [10, 9, 40, 3, D], ...row(5, 10, 16, 7, 10, 1.2, C), ...row(5, 10, 28, 7, 10, 1.2, C)],
  biblioteka: ['#12100c', [2, 3, 11, 34, D], ...row(4, 16, 3, 6, 9, 1.2, C), ...row(4, 16, 14, 6, 9, 1.2, C), ...row(4, 16, 25, 6, 9, 1.2, C), [46, 3, 12, 19, '#e3cf94'], [46, 24, 12, 13, D]],
  mapa: ['#0e0b0a', [4, 5, 52, 15, '#7a3b1c'], [8, 8, 3, 3, '#aab'], [26, 9, 3, 3, '#D4A017'], [34, 13, 3, 3, '#8B5CF6'], [20, 15, 3, 3, '#10A37F'], [48, 8, 3, 3, '#3B82F6'], ...row(6, 4, 25, 7.5, 11, 1.4, C)],
  bohater: ['#090c12', [0, 0, 60, 26, '#4a1713'], [34, 3, 12, 20, '#d74a3c'], [4, 7, 18, 4, '#fff'], [4, 14, 14, 2, '#d74a3c'], [4, 18, 10, 2, '#d74a3c'], ...row(5, 4, 29, 9.4, 8, 1.2, '#5c6576')],
  ksiega: ['#4a2f1b', [4, 4, 25, 32, '#efe3c8'], [30, 4, 25, 32, '#efe3c8'], [10, 8, 13, 18, '#8d3b25'], ...row(3, 33, 8, 5.4, 8, 1.2, '#b08a5a'), ...row(3, 33, 19, 5.4, 8, 1.2, '#b08a5a'), [55, 8, 4, 5, '#10A37F'], [55, 15, 4, 5, '#3B82F6'], [55, 22, 4, 5, '#8B5CF6']],
  stol: ['#5b3519', [6, 4, 8, 12, C], [18, 6, 8, 12, C], [30, 3, 8, 12, C], [43, 6, 8, 12, C], [17, 25, 9, 14, '#fff3cf'], [26, 23, 9, 14, '#fff3cf'], [35, 25, 9, 14, '#fff3cf']],
  kolumny: ['#14171c', ...['#8A9099', '#10A37F', '#3B82F6', '#8B5CF6', '#D4A017'].flatMap((c, i) => [[2 + i * 11.4, 4, 10.4, 3, c], [2 + i * 11.4, 9, 10.4, 12, '#2a3039'], [2 + i * 11.4, 23, 10.4, 12, '#2a3039']])],
  kafelki: ['#101a1c', [3, 4, 26, 21, '#d9643a'], [31, 4, 26, 10, '#e9b44c'], [31, 16, 12, 9, '#4f9d94'], [45, 16, 12, 9, '#4f9d94'], ...row(3, 3, 27, 16.6, 9, 2, '#25393c')],
  galeria: ['#f4f5f6', [4, 3, 12, 2, '#14171a'], ...row(3, 4, 9, 16, 22, 2, '#c6cbd1'), ...row(3, 4, 33, 16, 7, 2, '#c6cbd1')],
  tabela: ['#0d1117', ...Array.from({ length: 8 }, (_, i) => [3, 4 + i * 4.2, 36, 2.6, i ? '#26303c' : '#4cc38a']), [42, 4, 15, 21, '#8b949e'], [42, 27, 15, 9, '#26303c']],
  telefon: ['#000', [18, 1, 24, 38, '#17171a'], [20, 6, 16, 23, '#ff7a45'], [37, 8, 4, 19, '#4a4a50'], ...row(4, 20.5, 33, 4, 4, 1.2, '#8b8b93')],
}

export default function LookPicker({ onClose }) {
  const look = useLook()
  useBackLayer(true, onClose)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className="lookpick" role="dialog" aria-modal="true" aria-label="Wygląd aplikacji">
      <div className="lookhead">
        <h2>Wygląd aplikacji</h2>
        <button className="ghost" onClick={onClose}>Gotowe</button>
      </div>
      <p className="muted">Kliknij, żeby zmienić od razu. Wybór zapisuje się tylko na tym urządzeniu.</p>
      <div className="lookgrid">
        {LOOKS.map((l, i) => {
          const [bg, ...boxes] = SKETCH[l.id]
          return (
            <button key={l.id} className={'lookcard' + (look === l.id ? ' on' : '')} aria-pressed={look === l.id} onClick={() => setLook(l.id)}>
              <svg viewBox="0 0 60 40" aria-hidden="true">
                <rect width="60" height="40" fill={bg} />
                {boxes.map(([x, y, w, h, c], k) => <rect key={k} x={x} y={y} width={w} height={h} rx=".7" fill={c} />)}
              </svg>
              <b>{i ? `${i}. ` : ''}{l.name}</b>
              <small>{l.desc}</small>
            </button>
          )
        })}
      </div>
    </div>
  )
}
