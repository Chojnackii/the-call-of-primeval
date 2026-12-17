import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY

// Bez konfiguracji aplikacja pokaże komunikat zamiast pustego ekranu
export const configMissing = !url || !key

export const supabase = createClient(
  url || 'https://brak-konfiguracji.invalid',
  key || 'brak-konfiguracji'
)
