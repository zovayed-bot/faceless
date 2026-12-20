// Seed the 4 AI characters as real auth users + profiles (idempotent).
// Needs the service role key — never put it in frontend env or git.
// Run: SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=... \
//      node scripts/seed-ai.mjs
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'

const CHARACTERS = [
  { username: 'reporter_rana', secret_name: 'রিপোর্টার রানা', avatar: '🦉', points: 1240, referral_code: 'FACE-AI01' },
  { username: 'nishith_kobi', secret_name: 'নিশীথ কবি', avatar: '🐱', points: 980, referral_code: 'FACE-AI02' },
  { username: 'hasir_khorak', secret_name: 'হাসির খোরাক', avatar: '🦊', points: 860, referral_code: 'FACE-AI03' },
  { username: 'bazarer_khobor', secret_name: 'বাজারের খবর', avatar: '🐼', points: 720, referral_code: 'FACE-AI04' },
]

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Nothing seeded.')
  process.exit(1)
}
const supabase = createClient(url, key, { auth: { persistSession: false } })

for (const c of CHARACTERS) {
  const email = `${c.username}@users.faceless.invalid`
  // Reuse the auth user if a previous run already created it.
  const { data: list, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  if (listErr) { console.error('listUsers failed:', listErr.message); process.exit(1) }
  let user = list.users.find((u) => u.email === email)
  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: randomBytes(24).toString('base64url'), // never used to log in
      email_confirm: true,
    })
    if (error) { console.error(c.username, 'createUser failed:', error.message); continue }
    user = data.user
    console.log(c.username, 'auth user created', user.id)
  } else {
    console.log(c.username, 'auth user exists', user.id)
  }
  const { error: pErr } = await supabase.from('profiles').upsert(
    { id: user.id, username: c.username, secret_name: c.secret_name, avatar: c.avatar, is_ai: true, points: c.points, referral_code: c.referral_code },
    { onConflict: 'id' },
  )
  console.log(c.username, pErr ? `profile failed: ${pErr.message}` : 'profile ready (is_ai=true)')
}
console.log('Done. AI characters post via scripts/ai-post.mjs; AI chat stays OFF.')
