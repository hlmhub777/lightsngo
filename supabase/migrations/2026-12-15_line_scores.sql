-- LightsNGo Racing Line: one lap from P5, leaderboard = fastest lap per track.
create table if not exists public.line_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  track text not null default 'monaco' check (track in ('monaco')),
  lap_ms int not null check (lap_ms between 30000 and 600000),
  position smallint not null check (position between 1 and 5),
  overtakes smallint not null default 0 check (overtakes between 0 and 50),
  hits smallint not null default 0 check (hits between 0 and 500),
  created_at timestamptz not null default now()
);
create index if not exists line_scores_user_idx on public.line_scores (user_id);
alter table public.line_scores enable row level security;
create policy "Signed-in users can read racing line laps"
  on public.line_scores for select to authenticated using (true);
create policy "Users can add their own racing line laps"
  on public.line_scores for insert to authenticated with check (user_id = auth.uid());
create or replace view public.line_leaderboard
with (security_invoker = true) as
select s.track, s.user_id, p.username, p.avatar_url, min(s.lap_ms) as best_ms, count(*) as laps
from public.line_scores s
join public.profiles p on p.id = s.user_id
group by s.track, s.user_id, p.username, p.avatar_url;
grant select on public.line_leaderboard to authenticated;
