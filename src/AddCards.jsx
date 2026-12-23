import { useMemo, useRef, useState } from 'react'
import { supabase } from './supabase'
import { ZONES, TYPES, TOTAL_CARDS, specForNumber } from './cardSpec'
import { useEffect } from 'react'
import { storeImages } from './images'

const pad = n => String(n).padStart(3, '0')
const OK_EXT = ['jpg', 'jpeg', 'png', 'webp']

function parseFile(file) {
  const ext = (file.name.match(/\.([^.]+)$/) || [])[1]?.toLowerCase() || ''
  const base = file.name.replace(/\.[^.]+$/, '')
  const m = base.match(/^\s*(\d+)\s*[.\-_)]?\s*(.*)$/)
  const rest = m ? m[2] : base
  return {
    ext,
    num: m ? String(Number(m[1])) : '',
    reverse: /\brewers\s*$/i.test(rest),
    name: rest.replace(/\s*\b(awers|rewers)\s*$/i, '').trim(),
  }
}

export default function AddCards({ onBack }) {
  const [rows, setRows] = useState([])
  const [existing, setExisting] = useState(null) // Map id -> original_path
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(null)
  const [report, setReport] = useState(null)
  const [results, setResults] = useState({}) // key -> błąd
  const [drag, setDrag] = useState(false)
  const input = useRef()

  useEffect(() => {
    supabase.from('cards').select('id, original_path').then(({ data, error }) => {
      if (error) setLoadError(error.message)
      else setExisting(new Map(data.map(c => [c.id, c.original_path])))
    })
  }, [])

  function addFiles(fileList) {
    const items = [...fileList].map(file => {
      const p = parseFile(file)
      return { key: `${file.name}-${Date.now()}-${Math.random()}`, file, ...p, action: 'skip',
        preview: URL.createObjectURL(file) }
    })
    setRows(r => [...r, ...items])
    setReport(null)
  }

  const update = (key, patch) => setRows(r => r.map(x => x.key === key ? { ...x, ...patch } : x))
  const remove = key => setRows(r => r.filter(x => x.key !== key))

  // Status każdego wiersza
  const view = useMemo(() => {
    const live = rows.filter(r => !r.reverse && OK_EXT.includes(r.ext))
    const counts = {}
    live.forEach(r => { if (/^\d+$/.test(r.num)) counts[r.num] = (counts[r.num] || 0) + 1 })
    return rows.map(r => {
      const n = Number(r.num)
      let status, tone
      if (r.reverse) [status, tone] = ['Pominięty (rewers)', 'muted']
      else if (!OK_EXT.includes(r.ext)) [status, tone] = ['Błąd: obsługiwane formaty to JPG, PNG, WebP', 'bad']
      else if (!/^\d+$/.test(r.num) || n < 1 || n > TOTAL_CARDS) [status, tone] = [`Błąd: numer musi być z zakresu 1-${TOTAL_CARDS}`, 'bad']
      else if (counts[r.num] > 1) [status, tone] = ['Błąd: ten numer występuje w paczce więcej niż raz', 'bad']
      else if (existing?.has(n)) [status, tone] = ['Już w bazie', 'warn']
      else [status, tone] = ['Nowa', 'good']
      const ready = tone === 'good' || (tone === 'warn' && r.action === 'replace')
      return { ...r, n, status, tone, ready, spec: tone === 'bad' || r.reverse ? null : specForNumber(n) }
    })
  }, [rows, existing])

  const readyRows = view.filter(r => r.ready)
  const existingRows = view.filter(r => r.tone === 'warn')

  async function save() {
    setBusy(true); setReport(null)
    const errs = {}
    let added = 0, replaced = 0
    for (let i = 0; i < readyRows.length; i++) {
      const r = readyRows[i]
      setProgress({ done: i, total: readyRows.length, current: pad(r.n) })
      try {
        const { imagePath, thumbPath, origPath } = await storeImages(r.file, r.n, r.ext)
        const payload = { id: r.n, card_type: r.spec.type, zone: r.spec.zone,
          image_path: imagePath, thumb_path: thumbPath, original_path: origPath }
        if (r.name) payload.name = r.name
        const { error } = await supabase.from('cards').upsert(payload)
        if (error) throw new Error('Baza: ' + error.message)
        const old = existing.get(r.n)
        if (old && old !== origPath) await supabase.storage.from('cards').remove([old])
        r.action === 'replace' && existing.has(r.n) ? replaced++ : added++
        setExisting(m => new Map(m).set(r.n, origPath))
        setRows(x => x.filter(y => y.key !== r.key)) // zapisane znikają z listy
      } catch (e) {
        errs[r.key] = e.message
      }
    }
    setResults(errs)
    setProgress(null)
    setReport({ added, replaced, failed: Object.keys(errs).length,
      skipped: existingRows.filter(r => r.action === 'skip').length })
    setBusy(false)
  }

  return (
    <main className="shell">
      <header className="bar">
        <h1>Dodaj karty</h1>
        <button className="ghost" onClick={onBack} disabled={busy}>Wróć do biblioteki</button>
      </header>

      {loadError && <p className="error">Błąd bazy: {loadError}</p>}

      <div className={'drop' + (drag ? ' over' : '')}
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}>
        <p><strong>Przeciągnij tu pliki kart</strong> albo wybierz je z dysku.</p>
        <p className="muted small">
          Numer czytam z początku nazwy, np. <code>21.Nazwa Awers.jpg</code>.
          Jedna karta lub setka naraz, tak samo. Pliki „Rewers" są pomijane.
        </p>
        <button onClick={() => input.current.click()} disabled={busy}>Wybierz pliki</button>
        <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp"
          hidden onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
      </div>

      {report && (
        <section className="panel" role="status">
          <h2>Gotowe</h2>
          <p>Dodano {report.added}, zastąpiono {report.replaced}, pominięto {report.skipped}, błędy {report.failed}.</p>
          {report.failed > 0 && <p className="muted">Pliki z błędem zostały na liście. Popraw i zapisz ponownie.</p>}
        </section>
      )}

      {rows.length > 0 && (
        <>
          <div className="actions">
            <button onClick={save} disabled={busy || !readyRows.length || !existing}>
              Zapisz {readyRows.length} {readyRows.length === 1 ? 'kartę' : 'kart'}
            </button>
            {existingRows.length > 0 && (
              <>
                <button className="ghost" disabled={busy}
                  onClick={() => setRows(r => r.map(x => ({ ...x, action: 'replace' })))}>Zastąp wszystkie istniejące</button>
                <button className="ghost" disabled={busy}
                  onClick={() => setRows(r => r.map(x => ({ ...x, action: 'skip' })))}>Pomiń wszystkie istniejące</button>
              </>
            )}
            <button className="ghost" disabled={busy} onClick={() => { setRows([]); setResults({}) }}>Wyczyść listę</button>
          </div>

          {progress && (
            <div className="panel" role="status">
              Zapisuję kartę #{progress.current} ({progress.done + 1} z {progress.total})
              <div className="progress"><div style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
            </div>
          )}

          <ul className="rows">
            {view.map(r => (
              <li key={r.key} className={'row ' + r.tone}>
                <img src={r.preview} alt="" />
                <div className="info">
                  <div className="file muted small">{r.file.name}</div>
                  <div className="fields">
                    <label>Numer
                      <input value={r.num} inputMode="numeric" disabled={busy || r.reverse}
                        onChange={e => update(r.key, { num: e.target.value.replace(/\D/g, '') })} />
                    </label>
                    <label>Nazwa
                      <input value={r.name} disabled={busy || r.reverse}
                        onChange={e => update(r.key, { name: e.target.value })} />
                    </label>
                  </div>
                  <div className="status">
                    <span className={'badge ' + r.tone}>{r.status}</span>
                    {r.spec && (
                      <span className="muted small">
                        {TYPES[r.spec.type].label}{r.spec.zone ? `, ${ZONES[r.spec.zone].label}` : ''}
                      </span>
                    )}
                    {r.tone === 'warn' && (
                      <select value={r.action} disabled={busy}
                        onChange={e => update(r.key, { action: e.target.value })}>
                        <option value="skip">Pomiń</option>
                        <option value="replace">Zastąp obraz</option>
                      </select>
                    )}
                  </div>
                  {results[r.key] && <div className="error small">Nie zapisano: {results[r.key]}</div>}
                </div>
                <button className="ghost" disabled={busy} onClick={() => remove(r.key)}
                  aria-label={`Usuń ${r.file.name} z listy`}>Usuń</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
