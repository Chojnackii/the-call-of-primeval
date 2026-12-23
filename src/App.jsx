import { useEffect, useState } from 'react'
import { supabase, configMissing } from './supabase'
import Login from './Login.jsx'
import Library from './Library.jsx'
import AddCards from './AddCards.jsx'
import Backup from './Backup.jsx'
import Simulation from './Simulation.jsx'
import PlayerPanel from './PlayerPanel.jsx'
import StatsDiff from './StatsDiff.jsx'
import { DownloadPage } from './InstallApp.jsx'

// Sesja zapisana na urządzeniu: pozwala przeglądać zapisane karty bez internetu
function storedOfflineSession() {
  try {
    const k = Object.keys(localStorage).find(x => /^sb-.*-auth-token$/.test(x))
    const s = k && JSON.parse(localStorage.getItem(k))
    return s?.user ? { user: s.user, offline: true } : null
  } catch { return null }
}

// Gość: bez konta i bez sesji. Baza daje mu wyłącznie odczyt (rola anon), a aplikacja chowa edycję.
const GUEST_KEY = 'primeval-guest'
const readGuest = () => { try { return localStorage.getItem(GUEST_KEY) === '1' } catch { return false } }

export default function App() {
  const [guest, setGuestState] = useState(readGuest)
  const setGuest = on => {
    try { on ? localStorage.setItem(GUEST_KEY, '1') : localStorage.removeItem(GUEST_KEY) } catch { /* tylko na tę wizytę */ }
    setGuestState(on)
  }
  const [session, setSession] = useState(undefined) // undefined = ładowanie
  const [view, setView] = useState(() => history.state?.view || 'library')

  // Ekrany (dodawanie, kopia) mają własny wpis w historii: „wstecz" wraca do biblioteki
  const go = v => {
    if (history.state?.layer) history.replaceState({ view: v }, '')
    else history.pushState({ view: v }, '')
    setView(v)
  }
  const back = () => (history.state?.view ? history.back() : setView('library'))
  useEffect(() => {
    const onPop = e => setView(e.state?.view || 'library')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    if (configMissing) return
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session || (!navigator.onLine ? storedOfflineSession() : null)))
      .catch(() => setSession(!navigator.onLine ? storedOfflineSession() : null))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // Wejście i wyjście gościa zawsze zaczyna się od biblioteki
  const switchGuest = on => { history.replaceState({}, ''); setView('library'); setGuest(on) }

  // Zalogowanie kończy tryb gościa
  useEffect(() => { if (session && guest) setGuest(false) }, [session])

  // Po powrocie sieci odśwież sesję, którą trzymaliśmy tylko lokalnie
  useEffect(() => {
    if (!session?.offline) return
    const reload = () => window.location.reload()
    window.addEventListener('online', reload)
    return () => window.removeEventListener('online', reload)
  }, [session])

  if (/^\/pobierz\/?$/i.test(location.pathname)) return <DownloadPage />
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
  if (!session && !guest) return <Login onGuest={() => switchGuest(true)} />
  if (!session) {
    if (view === 'panel') return <PlayerPanel onBack={back} />
    return <Library guest onExit={() => switchGuest(false)} onPanel={() => go('panel')} />
  }
  if (view === 'add') return <AddCards session={session} onBack={back} />
  if (view === 'backup') return <Backup onBack={back} />
  if (view === 'sim') return <Simulation onBack={back} />
  if (view === 'diff') return <StatsDiff onBack={back} />
  if (view === 'panel') return <PlayerPanel onBack={back} />
  return <Library session={session} onAdd={() => go('add')} onBackup={() => go('backup')} onSim={() => go('sim')} onPanel={() => go('panel')} onDiff={() => go('diff')} />
}
