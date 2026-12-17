const P = {
  atk: <path d="M20.5 3.5l-10 10M7 12.5l4.5 4.5M4.5 15.5l4 4M3 21l2.5-2.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />,
  hp: <path d="M12 20.5s-8-5-8-10.6a4.4 4.4 0 0 1 8-2.4 4.4 4.4 0 0 1 8 2.4c0 5.6-8 10.6-8 10.6z" fill="currentColor" />,
  agi: <path d="M8 3h6v7c0 .9.5 1.5 1.4 1.9l3.2 1.3c1.4.6 2.4 1.8 2.4 3.3V20H5V3z" fill="currentColor" />,
}
export const STAT_META = [
  ['atk', 'Atak', '#e8856a'],
  ['hp', 'Życie', '#e8627a'],
  ['agi', 'Zwinność', '#6fc2a8'],
]
export function StatIcon({ k }) {
  return <svg className="sicon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">{P[k]}</svg>
}
export const showStat = v => (v === null || v === undefined ? '–' : String(v))
