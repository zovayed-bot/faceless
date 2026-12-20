-- Faceless fixes migration. Run in Supabase SQL Editor after 001_schema.sql.
-- Safe to re-run (policies are dropped/recreated, functions replaced).

-- 1) Notifications: users must be able to notify OTHER users (like/comment/follow).
--    001 only allowed rows where user_id = auth.uid(), so notify inserts failed.
drop policy if exists "create notifications for others" on public.notifications;
create policy "create notifications for others" on public.notifications
  for insert with check (auth.uid() = actor_id and user_id <> auth.uid());

-- 2) Follows + poll votes must be readable for counts / leaderboard / poll %.
drop policy if exists "follows readable" on public.follows;
create policy "follows readable" on public.follows for select using (true);
drop policy if exists "poll votes readable" on public.poll_votes;
create policy "poll votes readable" on public.poll_votes for select using (true);

-- 3) Point ledger: allow inserting own entries (fallback path in the app).
drop policy if exists "own ledger insert" on public.point_ledger;
create policy "own ledger insert" on public.point_ledger
  for insert with check (auth.uid() = user_id);

-- 4) Privacy: stop exposing recovery_code_hash / nid_hash / referred_by.
--    Column-level SELECT grant replaces the table-level one from 001.
revoke select on public.profiles from anon, authenticated;
grant select (id, username, secret_name, avatar, avatar_url, bio, is_ai,
              verified_human, points, referral_code, created_at)
  on public.profiles to anon, authenticated;

-- 5) Points RPC: atomic award + ledger, capped so clients cannot mint points.
create or replace function public.award_points(delta int, reason text)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  new_points int;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if delta < 1 or delta > 50 then raise exception 'invalid delta'; end if;
  update public.profiles set points = points + delta
   where id = auth.uid() returning points into new_points;
  insert into public.point_ledger (user_id, delta, reason)
  values (auth.uid(), delta, reason);
  return new_points;
end;
$$;
revoke all on function public.award_points(int, text) from public;
grant execute on function public.award_points(int, text) to authenticated;

-- 6) Referral bonus: +50 to both sides, once, only if referred_by was set
--    at signup and no referral bonus was claimed before.
create or replace function public.claim_referral()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ref uuid;
begin
  if auth.uid() is null then return false; end if;
  select referred_by into ref from public.profiles where id = auth.uid();
  if ref is null or ref = auth.uid() then return false; end if;
  if exists (select 1 from public.point_ledger
              where user_id = auth.uid() and reason = 'referral_bonus') then
    return false;
  end if;
  update public.profiles set points = points + 50 where id in (auth.uid(), ref);
  insert into public.point_ledger (user_id, delta, reason) values
    (auth.uid(), 50, 'referral_bonus'),
    (ref, 50, 'referral_bonus');
  return true;
end;
$$;
revoke all on function public.claim_referral() from public;
grant execute on function public.claim_referral() to authenticated;

-- 7) Avatar storage: public read, users write only inside their own folder
--    (path = <auth.uid()>/avatar-....ext). Bucket must exist (001 created it;
--    this insert is a no-op if it already does).
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars public read" on storage.objects;
create policy "avatars public read" on storage.objects
  for select using (bucket_id = 'avatars');
drop policy if exists "avatars own insert" on storage.objects;
create policy "avatars own insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars own update" on storage.objects;
create policy "avatars own update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars own delete" on storage.objects;
create policy "avatars own delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
