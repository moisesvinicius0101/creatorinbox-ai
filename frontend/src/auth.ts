import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

function validConfig() {
  if (!url || !key || key.startsWith('sb_secret_')) return false
  try {
    const endpoint = new URL(url)
    if (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && endpoint.hostname === 'localhost')) return false
    if (key.startsWith('sb_publishable_')) return true
    const payload = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.role === 'anon'
  } catch { return false }
}

// Recovery sessions stay in memory. Never use a Supabase secret key in the browser.
export const authClient = validConfig() ? createClient(url!, key!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: true, flowType: 'implicit' }
}) : null
