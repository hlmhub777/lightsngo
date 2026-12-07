-- LightsNGo Dash: store how long each run lasted (from lights out to crash).
alter table public.game_scores
  add column if not exists duration_ms int check (duration_ms between 0 and 3600000);

-- Leaderboard also shows the time of each fan's best (longest-distance) run.
create or replace view public.game_leaderboard
with (security_invoker = true) as
select
  s.user_id,
  p.username,
  p.avatar_url,
  max(s.distance) as best_distance,
  min(s.reaction_ms) filter (where s.reaction_ms > 0) as best_reaction_ms,
  count(*) as runs,
  (array_agg(s.duration_ms order by s.distance desc, s.duration_ms asc nulls last))[1] as best_run_ms
from public.game_scores s
join public.profiles p on p.id = s.user_id
group by s.user_id, p.username, p.avatar_url;

grant select on public.game_leaderboard to authenticated;
