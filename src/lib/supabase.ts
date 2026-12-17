import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database'

let cachedKey: string | null = null
let cachedClient: SupabaseClient<Database> | null = null
let warnedMissing = false

export function supabase() {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) {
    if (import.meta.env.DEV && import.meta.env.MODE !== 'test' && !warnedMissing) {
      warnedMissing = true
      console.warn(
        'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.',
      )
    }
    throw new Error('Missing Supabase configuration')
  }

  const nextKey = `${url}\0${key}`
  if (!cachedClient || cachedKey !== nextKey) {
    cachedKey = nextKey
    cachedClient = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  }
  return cachedClient
}
