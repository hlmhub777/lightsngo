-- LightsNGo Gear Shift: seven shifts (1st to 8th), tap when all 15 shift lights are lit.
-- total_ms: sum of how many milliseconds each shift was off (early or late). Lower is better.
create table if not exists public.gearshift_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  total_ms int not null check (total_ms between 0 and 100000),
  perfect smallint not null default 0 check (perfect between 0 and 7),
  created_at timestamptz not null default now()
);

create index if not exists gearshift_scores_user_idx on public.gearshift_scores (user_id);

alter table public.gearshift_scores enable row level security;

create policy "Signed-in users can read gear shift scores"
  on public.gearshift_scores for select
  to authenticated
  using (true);

create policy "Users can add their own gear shift scores"
  on public.gearshift_scores for insert
  to authenticated
  with check (user_id = auth.uid());

-- One row per fan: best run (fewest total milliseconds off), number of runs.
create or replace view public.gearshift_leaderboard
with (security_invoker = true) as
select
  s.user_id,
  p.username,
  p.avatar_url,
  min(s.total_ms) as best_ms,
  count(*) as runs
from public.gearshift_scores s
join public.profiles p on p.id = s.user_id
group by s.user_id, p.username, p.avatar_url;

grant select on public.gearshift_leaderboard to authenticated;

-- Games feed posts can now be tagged with Gear Shift too.
alter table public.posts drop constraint if exists posts_game_check;
alter table public.posts
  add constraint posts_game_check check (game in ('reflex', 'dash', 'pitstop', 'line', 'gearshift'));
