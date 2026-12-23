import { TOTAL_CARDS } from './cardSpec'
import { useEffect, useState } from 'react'
import { zip } from 'fflate'
import { supabase } from './supabase'
import { pad } from './images'
import { useInstall } from './install'
import { useOnline, downloadAll, cachedCount } from './offline'

const safe = s => (s || '').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim()

async function download(path) {
  const { data, error } = await supabase.storage.from('cards').createSignedUrl(path, 600)
  if (error) throw new Error(error.message)
  const res = await fetch(data.signedUrl)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return new Uint8Array(await res.arrayBuffer())
}

const zipAsync = files => new Promise((resolve, reject) =>
  zip(files, { level: 0 }, (err, out) => (err ? reject(err) : resolve(out))))

function InstallPanel() {
  const { state, ios, install } = useInstall()
  const [note, setNote] = useState('')
  if (state === 'installed') return (
    <section className="panel"><h2>Instalacja</h2><p>Aplikacja jest zainstalowana na tym urządzeniu.</p></section>
  )
  return (
    <section className="panel">
      <h2>Zainstaluj aplikację</h2>
      <p className="muted">Ikona na ekranie głównym, pełny ekran i start bez wpisywania adresu.</p>
      {state === 'prompt' ? (
        <div className="actions">
          <button onClick={async () => setNote((await install()) === 'accepted' ? 'Zainstalowano.' : 'Instalacja anulowana.')}>
            Zainstaluj aplikację
          </button>
        </div>
      ) : ios ? (
        <p>W Safari kliknij przycisk <b>Udostępnij</b> (kwadrat ze strzałką), a potem <b>Do ekranu początkowego</b>.
          Na iPhonie działa to tylko w Safari.</p>
      ) : (
        <>
          <p>Ta przeglądarka nie pozwala zainstalować aplikacji jednym kliknięciem. Spróbuj tak:</p>
          <ul className="steps">
            <li>Otwórz stronę w zwykłej karcie Chrome (nie w incognito i nie w przeglądarce z komunikatora).</li>
            <li>W menu ⋮ wybierz <b>Zainstaluj aplikację</b> lub <b>Dodaj do ekranu głównego</b>.</li>
            <li>Na telefonach Xiaomi włącz Chrome uprawnienie <b>Skróty na ekranie głównym</b>{' '}
              (Informacje o aplikacji → Uprawnienia).</li>
            <li>Jeśli opcji nadal nie ma, zamknij Chrome całkiem, otwórz stronę ponownie i poczekaj kilka sekund.</li>
          </ul>
        </>
      )}
      {note && <p role="status">{note}</p>}
    </section>
  )
}

function ShareLinkPanel() {
  const link = `${location.origin}/pobierz`
  const [msg, setMsg] = useState('')
  async function copy() {
    try { await navigator.clipboard.writeText(link); setMsg('Skopiowano link.') }
    catch {
      document.getElementById('dl-link')?.select()
      setMsg('Zaznaczyłem link. Skopiuj go ręcznie.')
    }
  }
  return (
    <section className="panel">
      <h2>Link do pobrania aplikacji</h2>
      <p className="muted">Wyślij go osobie, która ma zainstalować aplikację. Bez konta wejdzie jako gość i zobaczy karty.</p>
      <div className="linkrow">
        <input id="dl-link" readOnly value={link} aria-label="Link do pobrania aplikacji" onFocus={e => e.target.select()} />
        <button onClick={copy}>Kopiuj link</button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}

function StatsCsvPanel() {
  const [rows, setRows] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const val = t => { const x = (t || '').trim(); return x === '' || x === '-' ? null : x.length <= 12 ? x : undefined }

  async function exportCsv() {
    const { data, error } = await supabase.from('cards').select('id,name,atk,hp,agi').order('id')
    if (error) return setMsg(error.message)
    const csv = 'numer,nazwa,atak,zycie,zwinnosc\n' + data.map(c =>
      [c.id, '"' + (c.name || '').replace(/"/g, '""') + '"', c.atk ?? '-', c.hp ?? '-', c.agi ?? '-'].join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }))
    a.download = 'statystyki-kart.csv'; a.click()
  }
  async function pick(file) {
    setMsg(''); setRows(null)
    const lines = (await file.text()).replace(/^\ufeff/, '').split(/\r?\n/).filter(Boolean).slice(1)
    const out = lines.map(l => {
      const m = l.match(/^\s*(\d+)\s*[,;]\s*(?:"(?:[^"]|"")*"|[^,;]*)\s*[,;]\s*([^,;]*)[,;]\s*([^,;]*)[,;]\s*([^,;]*)/)
      if (!m) return { bad: l }
      const [atk, hp, agi] = [val(m[2]), val(m[3]), val(m[4])]
      return { id: Number(m[1]), atk, hp, agi, bad: [atk, hp, agi].includes(undefined) || m[1] < 1 || m[1] > TOTAL_CARDS ? l : null }
    })
    setRows(out)
  }
  async function save() {
    setBusy(true); setMsg('')
    let n = 0
    for (const r of rows.filter(r => !r.bad)) {
      const { error } = await supabase.from('cards').update({ atk: r.atk, hp: r.hp, agi: r.agi }).eq('id', r.id)
      if (error) { setMsg(`#${pad(r.id)}: ${error.message}`); break }
      n++
    }
    setBusy(false); if (n) setMsg(`Zapisano statystyki ${n} kart.`)
  }
  const bad = rows?.filter(r => r.bad) || []
  return (
    <section className="panel">
      <h2>Statystyki z pliku CSV</h2>
      <p className="muted">Kolumny: numer, nazwa, atak, życie, zwinność. Puste pole lub „-” oznacza brak wartości.</p>
      <div className="row">
        <button className="ghost" onClick={exportCsv}>Pobierz CSV</button>
        <label className="ghost filebtn">Wczytaj CSV
          <input type="file" accept=".csv,text/csv" hidden onChange={e => e.target.files[0] && pick(e.target.files[0])} />
        </label>
      </div>
      {rows && <p>Rozpoznano {rows.length - bad.length} poprawnych wierszy{bad.length ? `, ${bad.length} do poprawy` : ''}.</p>}
      {bad.length > 0 && <p className="error">Pominięte: {bad.map(b => b.bad).join(' | ')}</p>}
      {rows && rows.length - bad.length > 0 && <button disabled={busy} onClick={save}>Zapisz statystyki w bazie</button>}
      {msg && <p role="status">{msg}</p>}
    </section>
  )
}

function OfflinePanel() {
  const online = useOnline()
  const [status, setStatus] = useState(null)
  const [progress, setProgress] = useState(null)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  async function refresh() {
    const { data } = await supabase.from('cards').select('*')
    if (data) setStatus(await cachedCount(data))
  }
  useEffect(() => { if (navigator.onLine) refresh().catch(() => {}) }, [])

  async function run() {
    setError(''); setMsg(''); setProgress({ done: 0, total: 1 })
    try {
      const { data, error: e } = await supabase.from('cards').select('*')
      if (e) throw new Error('Baza: ' + e.message)
      const r = await downloadAll(data, (done, total) => setProgress({ done, total }))
      setMsg(r.failed
        ? `Zapisano część kart, ${r.failed} plików się nie pobrało. Uruchom ponownie.`
        : 'Gotowe. Wszystkie karty są na tym urządzeniu i otworzą się bez internetu.')
      setStatus(await cachedCount(data))
    } catch (err) { setError(err.message) }
    setProgress(null)
  }

  return (
    <section className="panel">
      <h2>Użycie offline na tym urządzeniu</h2>
      <p className="muted">
        Zapisuje wszystkie karty w pamięci tego telefonu lub komputera, żeby dało się je przeglądać bez internetu
        (tylko podgląd, bez edycji). Zrób to osobno na każdym urządzeniu. Po zmianie kart w bazie uruchom ponownie.
      </p>
      {status && <p>Na urządzeniu: {status.have} z {status.total} plików.</p>}
      <div className="actions">
        <button onClick={run} disabled={!online || !!progress}>
          {progress ? 'Pobieram…' : 'Pobierz wszystko na to urządzenie'}
        </button>
      </div>
      {!online && <p className="notice">Potrzebne jest połączenie z internetem.</p>}
      {progress && (
        <div role="status">
          {progress.done} z {progress.total}
          <div className="progress"><div style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
        </div>
      )}
      {msg && <p role="status">{msg}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

export default function Backup({ onBack }) {
  const online = useOnline()
  const [source, setSource] = useState('original')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function run() {
    setBusy(true); setError(''); setResult(null)
    try {
      const { data: cards, error: e } = await supabase.from('cards').select('*').order('id')
      if (e) throw new Error('Baza: ' + e.message)
      if (!cards.length) throw new Error('Baza jest pusta, nie ma czego zapisać.')

      const files = {}
      const failed = []
      let done = 0
      const queue = [...cards]
      const worker = async () => {
        while (queue.length) {
          const c = queue.shift()
          const path = source === 'original' ? (c.original_path || c.image_path) : (c.image_path || c.original_path)
          try {
            if (!path) throw new Error('brak pliku')
            const bytes = await download(path)
            const ext = path.split('.').pop()
            // Nazwa pasuje do importu: "021.Nazwa Awers.jpg" odtworzy numer i nazwę
            const label = safe(c.name) ? `${pad(c.id)}.${safe(c.name)} Awers` : `${pad(c.id)}`
            files[`karty/${label}.${ext}`] = [bytes, { level: 0 }]
          } catch (err) {
            failed.push({ id: c.id, error: err.message })
          }
          setProgress({ done: ++done, total: cards.length })
        }
      }
      await Promise.all([worker(), worker(), worker()])

      files['cards.json'] = [new TextEncoder().encode(JSON.stringify(cards, null, 2)), { level: 6 }]
      files['README.txt'] = [new TextEncoder().encode(
        'Kopia bazy kart The Call of Primeval.\n' +
        `Data: ${new Date().toISOString()}\n` +
        `Karty: ${cards.length}, obrazy: ${source === 'original' ? 'oryginały' : 'wersje pełne (WebP)'}.\n` +
        'cards.json: wszystkie dane kart (numer, nazwa, rodzaj, strefa, zasady, notatki).\n' +
        'Odtworzenie: rozpakuj folder "karty" i wgraj pliki w ekranie "Dodaj karty".\n' +
        'Nazwa pliku zawiera numer i nazwę karty, więc import odtworzy oba.\n'
      ), { level: 6 }]

      setProgress({ done: cards.length, total: cards.length, packing: true })
      const out = await zipAsync(files)
      const url = URL.createObjectURL(new Blob([out], { type: 'application/zip' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `primeval-kopia-${new Date().toISOString().slice(0, 10)}.zip`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      setResult({ saved: cards.length - failed.length, failed, mb: (out.length / 1048576).toFixed(1) })
    } catch (err) {
      setError(err.message)
    }
    setProgress(null)
    setBusy(false)
  }

  return (
    <main className="shell">
      <header className="bar">
        <h1>Kopia i offline</h1>
        <button className="ghost" onClick={onBack} disabled={busy}>Wróć do biblioteki</button>
      </header>

      <section className="panel">
        <h2>Pobierz wszystkie karty</h2>
        <p className="muted">
          Powstaje jeden plik ZIP z obrazami kart i plikiem <code>cards.json</code> ze wszystkimi danymi.
          Pobieranie dzieje się w przeglądarce, więc zostaw tę kartę otwartą do końca.
        </p>
        <label className="check" style={{ marginTop: '1rem' }}>
          <input type="radio" name="src" checked={source === 'original'} disabled={busy}
            onChange={() => setSource('original')} />
          Oryginały (pełna jakość, duży plik)
        </label>
        <label className="check">
          <input type="radio" name="src" checked={source === 'full'} disabled={busy}
            onChange={() => setSource('full')} />
          Wersje pełne WebP (do 1600 px, znacznie mniejszy plik)
        </label>
        <div className="actions" style={{ marginTop: '1rem' }}>
          <button onClick={run} disabled={busy || !online}>{busy ? 'Pracuję…' : 'Pobierz kopię'}</button>
        </div>

        {progress && (
          <div role="status">
            {progress.packing ? 'Pakuję plik ZIP…' : `Pobieram karty: ${progress.done} z ${progress.total}`}
            <div className="progress"><div style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {result && (
          <div role="status">
            <p>Gotowe: zapisano {result.saved} kart, plik ma {result.mb} MB.</p>
            {result.failed.length > 0 && (
              <p className="error">Nie udało się pobrać kart: {result.failed.map(f => `#${pad(f.id)} (${f.error})`).join(', ')}. Spróbuj ponownie.</p>
            )}
          </div>
        )}
      </section>

      <StatsCsvPanel />
      <OfflinePanel />
      <InstallPanel />
      <ShareLinkPanel />
    </main>
  )
}
