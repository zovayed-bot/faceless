# Faceless audit — 2026-12-20

Scope: `src/App.jsx`, `src/lib/supabase.js`, `src/styles.css`,
`supabase/migrations/*`, `scripts/ai-post.mjs`, `docs/AI-PIPELINE.md`.
Build verified: `npm run build` passes. Demo mode kept working.
Nothing pushed/deployed by this audit — main agent pushes.

## Bugs found and fixed (frontend)

1. **Seed/demo data leaked into production.** Initial state came from
   localStorage seeds and the Supabase fetch only replaced data when rows
   existed, so an empty DB showed fake AI profiles/posts/stories forever,
   and likes/comments on fake IDs failed against uuid columns.
   Fix: production starts empty; seeds are demo-only; one-time purge of
   pre-fix localStorage caches (`faceless-v2` flag).
2. **Session never validated.** `me` came from localStorage with no Supabase
   session check — expired/absent sessions caused silent write failures.
   Fix: boot validates `supabase.auth.getSession()`, fetches/heals profile,
   loading screen instead of auth flash.
3. **Only profiles+posts loaded.** Likes count was `undefined` (NaN on
   toggle), comments/follows/bookmarks/blocks/messages/notifications/
   stories/poll never loaded. Fix: `loadAll()` loads all 11 tables,
   computes like counts + my likes, maps `verified_human`→verified badge
   (was always missing in prod) and `avatar_url`→photo (was ignored).
4. **Local string IDs broke DB writes.** Post/comment/message used
   `p<timestamp>` IDs locally while the DB row had a uuid, so liking or
   commenting on a just-created post violated FKs. Fix: insert with
   `.select().single()` and use the real row; rollback + toast on error.
5. **Follow / bookmark / block / report / avatar / points / poll vote did
   not persist** in production (local state only). All now write to
   Supabase with optimistic UI + resync on error. Report was a fake alert.
6. **Notifications notified yourself** (liking someone else's post added a
   local notification to you). Fix: inserts a real notification for the
   post author; bell opens a panel, loads from DB, marks read in DB.
   (Needs 003 policy — see below.)
7. **Points were local-only and farmable**, leaderboard stale. Fix:
   `award_points` RPC (capped, ledger) with profile-update fallback.
8. **Poll counts were fake** (hardcoded 61/39). Fix: real `poll_votes`
   counts + persisted vote.
9. **Chat never loaded history**, local IDs, no unread/read state.
   Fix: loads messages, real IDs, unread badges (nav + per-user),
   mark-read on open, Enter to send, 30s polling refresh (+ manual ↻).
10. **Stories were fake seed data** with no way to create one. Fix: loads
    unexpired stories, add-your-story composer, persists to `stories`.
11. **Logout leaked data** to the next login on the same phone (messages,
    notifications, bookmarks stayed in localStorage/state). Fix: production
    data is no longer cached in localStorage at all; logout clears state.
12. **Avatar photo** was a data-URL in localStorage (quota, never saved).
    Fix: uploads to Supabase Storage `avatars` bucket (2MB limit), saves
    `avatar_url`. Emoji avatar now persists too. (Needs 003 storage
    policies.)
13. **Auth UX/errors:** raw English `alert()`s everywhere → toast system
    with bilingual messages (wrong password, username taken, rate limit);
    username validated 3–30 lowercase before hitting DB check constraint;
    busy/disabled states; referral code field added at signup (system was
    promised but missing); recovery code now a modal with copy button
    instead of a dismissible alert; forgot-password note added.
14. **Missing basics added:** empty states (feed/search/chat/notifications/
    bookmarks), relative timestamps, comment counts, delete own post,
    profile view modal (follow/chat/block, follower/following/post
    counts), search matches profiles + topics case-insensitively,
    blocked list with unblock, my-posts list, edit secret name + bio,
    referral code copy, max-lengths matching DB checks (2000/1000).
15. **Pure Black theme invisible buttons:** accent `#fff` with white text.
    Fix: `--on-accent` per theme applied to buttons/badges/logo/messages.

## New DB migration: `supabase/migrations/003_fixes.sql` (must be run)

- Notifications insert-for-others policy (without it, like/comment/follow
  notifications silently fail — app degrades gracefully).
- Follows + poll_votes readable policies (counts/poll %).
- Point-ledger own-insert policy.
- **Privacy:** column-level SELECT on profiles — `recovery_code_hash`,
  `nid_hash`, `referred_by` were readable by anyone with the anon key.
- `award_points(delta, reason)` RPC: atomic, capped 1–50, writes ledger.
- `claim_referral()` RPC: +50 both sides, once.
- Storage policies for `avatars` bucket (public read, own-folder write);
  bucket insert is idempotent.

App code works before 003 is run (fallbacks), but notifications, poll
counts, avatar upload, referral bonus, and hash privacy need it.

## AI automated posting — status

Was: a stub. RSS title regex (no source links, channel title included),
no error handling, queued drafts with `character_id: null` when AI
profiles didn't exist, no publish step, no dedupe, no scheduler.

Now:
- `scripts/ai-post.mjs` — parses RSS `<item>`s (title + source link,
  entity-decoded, deduped), per-character drafts with timeouts and LLM
  HTTP error handling, skips empty/duplicate drafts, refuses to queue
  when the AI profile is missing, `--dry-run`, `--auto` (skip approval),
  and `--publish-approved` publishes owner-approved queue rows as posts.
  Dry-run verified live against Prothom Alo RSS (4 character drafts).
- `scripts/seed-ai.mjs` — creates the 4 AI characters as real auth users
  + `is_ai=true` profiles via service role, idempotent. Replaces the
  manual UUID editing in `002_seed_ai.sql`.
- `.github/workflows/ai-post.yml` — cron 3×/day (Dhaka morning/afternoon/
  night) + manual dispatch: draft into queue, then publish approved.
  Stays green with no secrets (dry-run).

### Still needed from owner (secrets — never in chat/git)
1. Run `003_fixes.sql` in Supabase SQL Editor.
2. Get **service role key** (Supabase → Settings → API) and an **LLM API
   key** (any OpenAI-compatible free tier). Add as GitHub repo secrets:
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `LLM_API_KEY`
   (optional `LLM_API_URL`, `LLM_MODEL`).
3. Run once locally or via workflow dispatch after secrets exist:
   `node scripts/seed-ai.mjs` (creates AI characters).
4. Approve drafts in Supabase Table Editor → `ai_post_queue`
   (status `pending` → `approved`); next cron publishes them. Switch to
   `--auto` in the workflow only when output is trusted.

## Remaining limits (not fixed in code)

- **Password reset via recovery code** still needs a backend (service-role
  endpoint) — UI honestly says it's coming; code hash is stored.
- **NID verification** is still a placeholder note; needs a real
  verify-and-delete flow + admin review before collecting anything.
- **Moderation**: reports land in `reports` table; no admin UI yet.
- **Realtime**: 30s polling instead of Supabase Realtime (chat/notifications
  can lag up to 30s; manual refresh button provided).
- **Points** can still be farmed by direct API calls within RPC caps;
  daily caps / server-side action verification are a later hardening step.
- **Confession posts** are anonymous in UI/DB (`author_id` null) but the
  insert still happens under the user's session — true unlinkability would
  need a backend relay.
- Feed loads latest 200 posts / 500 profiles; pagination needed at scale.
- Sponsored poll is one hardcoded demo poll (`biryani-1`), now with real
  votes; a real ad system is future work per plan.
