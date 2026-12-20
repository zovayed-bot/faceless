import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Demo mode: app runs fully on localStorage when Supabase env vars are missing,
// so the site can be previewed before accounts are connected.
export const isDemo = !url || !anonKey
export const supabase = isDemo ? null : createClient(url, anonKey)

// Pseudonym auth: no phone, no real email. Username maps to a synthetic
// internal email so Supabase Auth can hold the password securely.
export const usernameToEmail = (username) =>
  `${username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '')}@users.faceless.invalid`

export function makeRecoveryCode() {
  const part = () => Math.random().toString(36).slice(2, 6).toUpperCase()
  return `FACELESS-${part()}-${part()}`
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
