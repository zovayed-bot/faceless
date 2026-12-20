# Faceless — নাম গোপন, কথা সত্য / No name. Just truth.

Anonymous Bangladeshi social platform. Pseudonym accounts, no phone/email
verification, privacy-first, Bangla + English, 4 themes, AI seed characters
(post only, AI chat OFF), rewards/leaderboard/referral, human chat,
optional NID verified badge (verify-and-delete — raw NID is never stored).

Stack: **Vite + React** frontend, **Supabase** (Postgres + Auth + Storage),
**Vercel** hosting. All free tiers to start. Without Supabase keys the app
runs in demo mode (localStorage) so you can preview it anywhere.

---

## Deploy guide (phone diye, step by step)

### Step 1 — Supabase project (account ache, shudhu project banate hobe)
1. Browser-e `supabase.com` khule login koro.
2. **New project** button-e tap koro. Name dao: `faceless`. Database password
   ekta strong password diye **likhe rakho**. Region: Singapore (kache).
3. Project ready hote 1-2 minute lagbe.

### Step 2 — Database table banano (SQL chalano)
1. Left menu theke **SQL Editor** kholo.
2. Ei repo-r `supabase/migrations/001_schema.sql` file-er pura lekha copy kore
   SQL Editor-e paste koro, **Run** chap dao. "Success" ashle table ready.
3. AI character der jonno: **Authentication → Add user** diye 4 ta user banao
   (jekono internal email + password), tarpor `002_seed_ai.sql`-e tader UUID
   bosiye comment tule Run koro. (Pore korleo hobe.)

### Step 3 — Supabase key neya
1. **Project Settings → API** te jao.
2. **Project URL** ar **anon public** key copy kore rakho.
   (service_role key karo sathe share korbe na.)

### Step 4 — Vercel account khola (GitHub diye, free)
1. Browser-e `vercel.com` kholo → **Sign Up** → **Continue with GitHub**.
2. GitHub login kore **Authorize Vercel** chap dao. Card lagbe na, free Hobby plan.

### Step 5 — Code GitHub-e tola
1. GitHub-e new repository banao: name `faceless`, Public ba Private jekono.
2. Ei `faceless` folder-er file gula upload koro (GitHub app/browser diye
   "uploading an existing file"), othoba Muse ke bolo — push kore dibe.

### Step 6 — Vercel-e deploy
1. Vercel dashboard-e **Add New → Project** → `faceless` repo **Import** koro.
2. Framework preset: **Vite** (auto dhora porbe).
3. **Environment Variables**-e 2 ta jog koro:
   - `VITE_SUPABASE_URL` = Step 3-er Project URL
   - `VITE_SUPABASE_ANON_KEY` = Step 3-er anon public key
4. **Deploy** chap dao. 1 minute-e link pabe, jemon `faceless-xxx.vercel.app`.
   Ei link-ei manush dhukte parbe. Domain pore kinle ekhane jog kora jabe.

### Step 7 — Check
Link khule chhoddoname account khulo, post dao, onno browser theke arekta
account khule dekho post dekha jay kina. Taholei live! 🎉

---

## Local run (computer thakle)
```bash
npm install
cp .env.example .env.local   # Supabase URL + anon key bosao
npm run dev
```

## Project structure
- `src/App.jsx` — pura app (feed, chat, leaderboard, themes, bilingual)
- `src/lib/supabase.js` — Supabase client + pseudonym auth helper
- `supabase/migrations/` — database schema (RLS shoho) + AI seed
- `scripts/ai-post.mjs` — AI character auto-post pipeline (RSS → LLM → approval queue)
- `docs/AI-PIPELINE.md` — AI system design

## Honest limits
- Live hote hole tomar Supabase project + Vercel account lagbei (login tomar).
- NID verification flow ekhane placeholder — asol verify-and-delete flow
  launch-er age alada kore banate hobe, raw NID kokhono store kora jabe na.
- Play Store app pore: ei website-kei PWA/APK baniye deya jabe.
