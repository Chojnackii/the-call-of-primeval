import { useState } from 'react'
import { supabase } from './supabase'
import { useInstall } from './install'

// Jedno kliknięcie, gdy przeglądarka na to pozwala; w innym razie krótka instrukcja
function InstallApp() {
  const { state, ios, install } = useInstall()
  const [help, setHelp] = useState(false)
  const [done, setDone] = useState(false)
  if (done) return <p className="small" role="status">Zainstalowano. Aplikacja ma teraz własną ikonę na tym urządzeniu.</p>
  if (state === 'installed') return null
  const onClick = async () => {
    if (state === 'prompt') setDone((await install()) === 'accepted')
    else setHelp(h => !h)
  }
  return (
    <div className="login-app">
      <button type="button" className="ghost" onClick={onClick} aria-expanded={state === 'prompt' ? undefined : help}>Pobierz aplikację</button>
      {help && state !== 'prompt' && (ios ? (
        <p className="small">Otwórz tę stronę w Safari, kliknij <b>Udostępnij</b> (kwadrat ze strzałką), a potem <b>Do ekranu początkowego</b>.</p>
      ) : (
        <ul className="steps small">
          <li><b>Telefon:</b> w Chrome otwórz menu ⋮ i wybierz <b>Zainstaluj aplikację</b> lub <b>Dodaj do ekranu głównego</b>.</li>
          <li><b>Komputer:</b> w Chrome lub Edge kliknij ikonę instalacji na końcu paska adresu.</li>
          <li>Nie ma takiej opcji? Aplikacja może być już zainstalowana albo strona jest otwarta w oknie incognito.</li>
        </ul>
      ))}
    </div>
  )
}

export default function Login({ onGuest }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('Nieprawidłowy e-mail lub hasło.')
    setBusy(false)
  }

  return (
    <main className="center">
      <form className="login" onSubmit={onSubmit}>
        <h1>The Call of Primeval</h1>
        <p className="muted">Baza kart dla zespołu projektowego</p>
        <label>
          E-mail
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            autoComplete="username" required />
        </label>
        <label>
          Hasło
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
            autoComplete="current-password" required />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Logowanie…' : 'Zaloguj się'}</button>
        <button type="button" className="ghost" onClick={onGuest}>Wejdź jako gość</button>
        <p className="muted small">Gość ogląda karty i korzysta z Panelu gracza, ale niczego nie zmienia.</p>
        <InstallApp />
      </form>
    </main>
  )
}
