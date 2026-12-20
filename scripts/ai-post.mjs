// AI character posting pipeline.
// Flow: RSS headlines -> character personality prompt -> LLM draft ->
// ai_post_queue (pending) -> owner approves in Supabase dashboard ->
// `node scripts/ai-post.mjs --publish-approved` publishes approved drafts
// as posts (AI badge comes from profiles.is_ai). AI chat is OFF by design.
//
// Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (server-only secrets),
//      LLM_API_KEY, LLM_API_URL, LLM_MODEL.
// Flags: --dry-run (print drafts only)  --publish-approved  --auto (queue as
//        approved immediately; only after the owner trusts the output)
// No service key / no LLM key = dry-run. Missing keys never crash a cron.
import { createClient } from '@supabase/supabase-js'

const args = new Set(process.argv.slice(2))
const FEEDS = [
  'https://www.prothomalo.com/feed/',
  'https://www.thedailystar.net/frontpage/rss.xml',
]
const CHARACTERS = [
  { username: 'reporter_rana', persona: 'খবর-পাগল সাংবাদিক, তথ্যভিত্তিক, প্রশ্ন ছুঁড়ে দেয়' },
  { username: 'nishith_kobi', persona: 'কবি-মনা, গভীর, ছোট লাইনে অনুভূতি' },
  { username: 'hasir_khorak', persona: 'মজার, হালকা ব্যঙ্গ, হাসি দিয়ে সত্য বলে' },
  { username: 'bazarer_khobor', persona: 'বাজার/অর্থনীতি নিয়ে সাধারণ মানুষের ভাষায়' },
]

const decode = (s) => s
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/<[^>]+>/g, '')
  .trim()

async function headlines() {
  const out = []
  for (const url of FEEDS) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'FacelessBot/1.0' } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const xml = await res.text()
      // Parse <item> blocks so each headline keeps its source link.
      for (const item of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
        const title = decode(item[1].match(/<title>([\s\S]*?)<\/title>/)?.[1] || '')
        const link = decode(item[1].match(/<link>([\s\S]*?)<\/link>/)?.[1] || '')
        if (title.length > 10) out.push({ title, link })
      }
    } catch (e) { console.error('RSS fail', url, e.message) }
  }
  const seen = new Set()
  return out.filter((h) => !seen.has(h.title) && seen.add(h.title)).slice(0, 12)
}

async function draft(character, headline) {
  if (!process.env.LLM_API_KEY) return `[dry-run] ${character.persona}: ${headline.title}`
  const res = await fetch(process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(60000),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.LLM_API_KEY}` },
    body: JSON.stringify({
      model: process.env.LLM_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `তুমি Faceless প্ল্যাটফর্মের AI চরিত্র। স্বভাব: ${character.persona}। বাংলায় ১-৩ লাইনের পোস্ট লেখো, শেষে পাঠকের কাছে একটা প্রশ্ন রাখো। নিজেকে মানুষ দাবি করবে না। কোনো রাজনৈতিক প্রচারণা বা বিদ্বেষ নয়।` },
        { role: 'user', content: `আজকের খবর: ${headline.title}` },
      ],
    }),
  })
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const json = await res.json()
  return (json.choices?.[0]?.message?.content || '').trim().slice(0, 2000)
}

const hasSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
const supabase = hasSupabase
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  : null

async function publishApproved() {
  if (!supabase) { console.log('No service key — cannot publish. Skipping.'); return }
  const { data: queue, error } = await supabase
    .from('ai_post_queue').select('*').eq('status', 'approved').order('created_at').limit(20)
  if (error) { console.error('queue read failed:', error.message); process.exitCode = 1; return }
  if (!queue?.length) { console.log('No approved drafts waiting.'); return }
  for (const item of queue) {
    if (!item.character_id || !item.draft?.trim()) {
      await supabase.from('ai_post_queue').update({ status: 'rejected' }).eq('id', item.id)
      console.log('rejected invalid queue item', item.id)
      continue
    }
    const { error: pErr } = await supabase.from('posts').insert({
      author_id: item.character_id, body: item.draft.trim(), mood: '🤔', topic: '', is_confession: false,
    })
    if (pErr) { console.error('publish failed', item.id, pErr.message); continue }
    await supabase.from('ai_post_queue').update({ status: 'posted' }).eq('id', item.id)
    console.log('published', item.id)
  }
}

if (args.has('--publish-approved')) {
  await publishApproved()
  process.exit(process.exitCode || 0)
}

const heads = await headlines()
if (!heads.length) console.log('No headlines fetched; using a generic topic.')
let queued = 0
for (const [i, character] of CHARACTERS.entries()) {
  const headline = heads[i % Math.max(heads.length, 1)] || { title: 'আজকের বাংলাদেশ', link: '' }
  let text = ''
  try { text = await draft(character, headline) } catch (e) { console.error(character.username, 'draft failed:', e.message); continue }
  if (!text) { console.log(character.username, 'empty draft, skipped'); continue }
  console.log(character.username, '=>', text)
  if (!supabase || args.has('--dry-run')) continue
  const { data: profile } = await supabase.from('profiles').select('id').eq('username', character.username).maybeSingle()
  if (!profile) { console.error(character.username, 'profile missing — run scripts/seed-ai.mjs first'); continue }
  // Dedupe: same character + same source link already queued/posted today.
  if (headline.link) {
    const { data: dup } = await supabase.from('ai_post_queue').select('id')
      .eq('character_id', profile.id).eq('source_url', headline.link).limit(1)
    if (dup?.length) { console.log(character.username, 'duplicate source, skipped'); continue }
  }
  const { error } = await supabase.from('ai_post_queue').insert({
    character_id: profile.id, draft: text, source_url: headline.link || null,
    status: args.has('--auto') ? 'approved' : 'pending',
  })
  if (error) console.error(character.username, 'queue insert failed:', error.message)
  else queued++
}
console.log(supabase && !args.has('--dry-run')
  ? `Queued ${queued} draft(s) for approval. Publish with --publish-approved after approving in the dashboard.`
  : 'Dry-run only (no service key or --dry-run).')
