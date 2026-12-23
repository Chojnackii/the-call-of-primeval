import { Component } from 'react'

// Błąd na jednym ekranie nie zostawia pustej strony: pokazuje powód i drogę powrotu
export default class CrashGuard extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  restart = clear => {
    if (clear) try { localStorage.removeItem('primeval-fight-v1'); localStorage.removeItem('primeval-panel-v1') } catch { /* brak pamięci */ }
    history.replaceState({}, '')
    location.reload()
  }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <main className="panel crash" role="alert">
        <h2>Coś poszło nie tak</h2>
        <p>Wróć do biblioteki. Jeśli błąd się powtórzy, wyślij zrzut tego ekranu.</p>
        <button onClick={() => this.restart(false)}>Wróć do biblioteki</button>
        <button className="ghost" onClick={() => this.restart(true)}>Wróć i wyczyść Panel gracza</button>
        <pre>{String(error?.message || error)}{'\n\n'}{navigator.userAgent}</pre>
      </main>
    )
  }
}
