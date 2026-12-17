import { useState } from 'react'
import { zip } from 'fflate'
import { supabase } from './supabase'
import { pad } from './images'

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

export default function Backup({ onBack }) {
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
        <h1>Kopia zapasowa</h1>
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
          <button onClick={run} disabled={busy}>{busy ? 'Pracuję…' : 'Pobierz kopię'}</button>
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
    </main>
  )
}
