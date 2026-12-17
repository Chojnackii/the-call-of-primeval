import { useEffect, useState } from 'react'
import { supabase, configMissing } from './supabase'
import Login from './Login.jsx'
import Library from './Library.jsx'
import AddCards from './AddCards.jsx'
import Backup from './Backup.jsx'

// Sesja zapisana na urządzeniu: pozwala przeglądać zapisane karty bez internetu
function storedOfflineSession() {
  try {
    const k = Object.keys(localStorage).find(x => /^sb-.*-auth-token$/.test(x))
    const s = k && JSON.parse(localStorage.getItem(k))
    return s?.user ? { user: s.user, offline: true } : null
  } catch { return null }
}

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = ładowanie
  const [view, setView] = useState('library')

  useEffect(() => {
    if (configMissing) return
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session || (!navigator.onLine ? storedOfflineSession() : null)))
      .catch(() => setSession(!navigator.onLine ? storedOfflineSession() : null))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // Po powrocie sieci odśwież sesję, którą trzymaliśmy tylko lokalnie
  useEffect(() => {
    if (!session?.offline) return
    const reload = () => window.location.reload()
    window.addEventListener('online', reload)
    return () => window.removeEventListener('online', reload)
  }, [session])

  if (configMissing) return (
    <main className="center">
      <div className="login">
        <h1>Brak konfiguracji</h1>
        <p>Aplikacja nie zna adresu bazy. W projekcie brakuje pliku <code>.env</code> ze zmiennymi
          <code> VITE_SUPABASE_URL</code> i <code>VITE_SUPABASE_KEY</code>.</p>
      </div>
    </main>
  )
  if (session === undefined) return <div className="center muted">Ładowanie…</div>
  if (!session) return <Login />
  if (view === 'add') return <AddCards session={session} onBack={() => setView('library')} />
  if (view === 'backup') return <Backup onBack={() => setView('library')} />
  return <Library session={session} onAdd={() => setView('add')} onBackup={() => setView('backup')} />
}
