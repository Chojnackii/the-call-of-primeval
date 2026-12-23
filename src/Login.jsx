import { useState } from 'react'
import { supabase } from './supabase'
import InstallApp from './InstallApp.jsx'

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
