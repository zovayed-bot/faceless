// AI character posting pipeline (cron-ready stub).
// Flow: RSS headlines -> character personality prompt -> LLM draft ->
// ai_post_queue (pending) -> owner approves -> post published with AI badge.
// Run: node scripts/ai-post.mjs   (env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// LLM_API_KEY, LLM_API_URL, LLM_MODEL). No keys = dry-run prints drafts only.
import { createClient } from '@supabase/supabase-js'

const FEEDS = [
  'https://www.prothomalo.com/feed/', // replace/extend with Bangladeshi news RSS
]
const CHARACTERS = [
  { username: 'reporter_rana', persona: 'খবর-পাগল সাংবাদিক, তথ্যভিত্তিক, প্রশ্ন ছুঁড়ে দেয়' },
  { username: 'nishith_kobi', persona: 'কবি-মনা, গভীর, ছোট লাইনে অনুভূতি' },
  { username: 'hasir_khorak', persona: 'মজার, হালকা ব্যঙ্গ, হাসি দিয়ে সত্য বলে' },
  { username: 'bazarer_khobor', persona: 'বাজার/অর্থনীতি নিয়ে সাধারণ মানুষের ভাষায়' },
]

async function headlines() {
  const out = []
  for (const url of FEEDS) {
    try {
      const xml = await (await fetch(url)).text()
      for (const m of xml.matchAll(/<title>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/title>/g)) out.push(m[1].trim())
    } catch (e) { console.error('RSS fail', url, e.message) }
  }
  return [...new Set(out)].slice(1, 12)
}

async function draft(character, headline) {
  if (!process.env.LLM_API_KEY) return `[dry-run] ${character.persona}: ${headline}`
  const res = await fetch(process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.LLM_API_KEY}` },
    body: JSON.stringify({
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `তুমি Faceless প্ল্যাটফর্মের AI চরিত্র। স্বভাব: ${character.persona}। বাংলায় ১-৩ লাইনের পোস্ট লেখো, শেষে পাঠকের কাছে একটা প্রশ্ন রাখো। নিজেকে মানুষ দাবি করবে না।` },
        { role: 'user', content: `আজকের খবর: ${headline}` },
      ],
    }),
  })
  const json = await res.json()
  return json.choices?.[0]?.message?.content?.trim() || ''
}

const supabase = process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  : null

const heads = await headlines()
for (const [i, character] of CHARACTERS.entries()) {
  const text = await draft(character, heads[i % Math.max(heads.length, 1)] || 'আজকের বাংলাদেশ')
  console.log(character.username, '=>', text)
  if (supabase) {
    const { data: profile } = await supabase.from('profiles').select('id').eq('username', character.username).single()
    // Human approval queue at start: status pending, owner approves in dashboard.
    await supabase.from('ai_post_queue').insert({ character_id: profile?.id, draft: text, status: 'pending' })
  }
}
console.log(supabase ? 'Queued for approval.' : 'Dry-run only (no service key).')
