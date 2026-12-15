-- Two moods on the feed: Paddock (race trips, style, hospitality) and Games.
alter table public.posts
  add column if not exists mood text not null default 'paddock' check (mood in ('paddock', 'games'));
create index if not exists posts_mood_created_idx on public.posts (mood, created_at desc);

-- Official LightsNGo accounts get a badge. Nobody can add themselves:
-- there is no insert/update policy, rows are added by the team in SQL.
create table if not exists public.official_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  label text not null default 'Official',
  created_at timestamptz not null default now()
);
alter table public.official_accounts enable row level security;
create policy "Everyone signed in can see official accounts"
  on public.official_accounts for select to authenticated using (true);
