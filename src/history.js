import { useEffect, useRef } from 'react'

// Nakładka (podgląd karty, menu) dostaje własny wpis w historii przeglądarki,
// więc przycisk „wstecz" w telefonie zamyka nakładkę zamiast wychodzić z aplikacji.
export function useBackLayer(open, onClose) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    history.pushState({ layer: true }, '')
    let popped = false
    const onPop = () => { popped = true; closeRef.current() }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      // zamknięte przyciskiem w aplikacji: usuń własny wpis z historii
      if (!popped && history.state?.layer) history.back()
    }
  }, [open])
}
