-- Faceless schema. Run in Supabase SQL Editor (see README).
-- Privacy-first: NO real name, NO phone, NO real email columns anywhere.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_.-]{3,30}$'),
  secret_name text not null,
  avatar text default '🐱',
  avatar_url text,
  bio text default '',
  is_ai boolean not null default false,
  -- Optional NID verification: ONLY the badge flag + salted hash are kept.
  -- Raw NID image/number must NEVER be stored (verify-and-delete flow).
  verified_human boolean not null default false,
  nid_hash text,
  points int not null default 20,
  referral_code text unique,
  referred_by uuid references public.profiles(id),
  recovery_code_hash text,
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null, -- null = confession
  body text not null check (char_length(body) between 1 and 2000),
  mood text, topic text default '',
  is_confession boolean not null default false,
  is_sponsored boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create table public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  primary key (follower_id, following_id), check (follower_id <> following_id)
);
create table public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  primary key (user_id, post_id)
);
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  text text not null, mood text,
  expires_at timestamptz not null default now() + interval '24 hours',
  created_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz, created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null, post_id uuid references public.posts(id) on delete cascade,
  read_at timestamptz, created_at timestamptz not null default now()
);
-- Moderation + anti-abuse (no identity verification needed)
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete cascade,
  reason text not null, status text not null default 'open',
  created_at timestamptz not null default now()
);
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  primary key (blocker_id, blocked_id)
);
create table public.rate_limits (
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null, window_start timestamptz not null default now(),
  count int not null default 0, primary key (user_id, action, window_start)
);
create table public.point_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  delta int not null, reason text not null,
  created_at timestamptz not null default now()
);
create table public.poll_votes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  poll_id text not null, choice text not null,
  primary key (user_id, poll_id)
);
create table public.ai_post_queue (
  id uuid primary key default gen_random_uuid(),
  character_id uuid references public.profiles(id),
  draft text not null, source_url text, status text not null default 'pending', -- pending|approved|rejected|posted
  created_at timestamptz not null default now()
);

create index posts_created_idx on public.posts (created_at desc);
create index posts_topic_idx on public.posts (topic);
create index comments_post_idx on public.comments (post_id);
create index messages_pair_idx on public.messages (sender_id, receiver_id, created_at);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.follows enable row level security;
alter table public.bookmarks enable row level security;
alter table public.stories enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.rate_limits enable row level security;
alter table public.point_ledger enable row level security;
alter table public.poll_votes enable row level security;
alter table public.ai_post_queue enable row level security;

create policy "profiles readable" on public.profiles for select using (true);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);
create policy "posts readable" on public.posts for select using (true);
create policy "own posts insert" on public.posts for insert with check (auth.uid() = author_id or (is_confession and author_id is null and auth.uid() is not null));
create policy "own posts delete" on public.posts for delete using (auth.uid() = author_id);
create policy "comments readable" on public.comments for select using (true);
create policy "own comments" on public.comments for insert with check (auth.uid() = author_id);
create policy "likes readable" on public.likes for select using (true);
create policy "own likes" on public.likes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "follows readable" on public.follows for select using (true);
create policy "own follows" on public.follows for all using (auth.uid() = follower_id) with check (auth.uid() = follower_id);
create policy "own bookmarks" on public.bookmarks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "stories readable" on public.stories for select using (expires_at > now());
create policy "own stories" on public.stories for insert with check (auth.uid() = author_id);
create policy "own messages read" on public.messages for select using (auth.uid() in (sender_id, receiver_id));
create policy "send messages" on public.messages for insert with check (auth.uid() = sender_id);
create policy "own notifications" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "create reports" on public.reports for insert with check (auth.uid() = reporter_id);
create policy "own blocks" on public.blocks for all using (auth.uid() = blocker_id) with check (auth.uid() = blocker_id);
create policy "own ledger read" on public.point_ledger for select using (auth.uid() = user_id);
create policy "own poll votes" on public.poll_votes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- ai_post_queue + rate_limits: service-role only (no public policies = denied for anon/authenticated)

-- Storage bucket for avatar photos (create in dashboard or uncomment):
-- insert into storage.buckets (id, name, public) values ('avatars','avatars',true);

-- Table privileges (RLS policies above still control row access)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.posts, public.comments, public.likes, public.follows, public.stories to anon;
grant select, insert, update, delete on public.profiles, public.posts, public.comments, public.likes, public.follows, public.bookmarks, public.stories, public.messages, public.notifications, public.reports, public.blocks, public.point_ledger, public.poll_votes to authenticated;
