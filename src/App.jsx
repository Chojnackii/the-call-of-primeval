import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Login from './Login.jsx'
import Library from './Library.jsx'
import AddCards from './AddCards.jsx'
import Backup from './Backup.jsx'

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = ładowanie
  const [view, setView] = useState('library')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="center muted">Ładowanie…</div>
  if (!session) return <Login />
  if (view === 'add') return <AddCards session={session} onBack={() => setView('library')} />
  if (view === 'backup') return <Backup onBack={() => setView('library')} />
  return <Library session={session} onAdd={() => setView('add')} onBackup={() => setView('backup')} />
}
