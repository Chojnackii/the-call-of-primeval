import { useState } from 'react'
import { useInstall } from './install'

// Jedno kliknięcie, gdy przeglądarka na to pozwala; w innym razie krótka instrukcja
export default function InstallApp({ main = false }) {
  const { state, ios, install, chromeLink } = useInstall()
  const [help, setHelp] = useState(main && (ios || !!chromeLink))
  const [done, setDone] = useState(false)
  if (done) return <p className="small" role="status">Zainstalowano. Aplikacja ma teraz własną ikonę na tym urządzeniu.</p>
  if (state === 'installed') return main ? <p role="status">Aplikacja jest już zainstalowana na tym urządzeniu.</p> : null
  const onClick = async () => {
    if (state === 'prompt') setDone((await install()) === 'accepted')
    else setHelp(h => !h)
  }
  return (
    <div className={main ? 'login-app main' : 'login-app'}>
      <button type="button" className={main ? '' : 'ghost'} onClick={onClick} aria-expanded={state === 'prompt' ? undefined : help}>Pobierz aplikację</button>
      {help && state !== 'prompt' && (chromeLink ? (
        <>
          <p className="small">Ta przeglądarka nie instaluje aplikacji. Otwórz stronę w Chrome i tam kliknij <b>Pobierz aplikację</b>.</p>
          <a className="btnlink" href={chromeLink}>Otwórz w Chrome</a>
        </>
      ) : ios ? (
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

// Strona pod adresem /pobierz: link do wysłania komuś, kto ma zainstalować aplikację
export function DownloadPage() {
  return (
    <main className="center">
      <div className="login dl">
        <img src="/icon-192.png" alt="" width="96" height="96" />
        <h1>The Call of Primeval</h1>
        <p className="muted">Zainstaluj aplikację na telefonie lub komputerze. Aktualizuje się sama.</p>
        <InstallApp main />
        <a href="/">Otwórz w przeglądarce bez instalacji</a>
      </div>
    </main>
  )
}
