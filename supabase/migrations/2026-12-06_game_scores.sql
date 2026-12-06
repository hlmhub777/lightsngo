-- LightsNGo Dash: every finished run is stored, so fans compete on one all-time leaderboard.
create table if not exists public.game_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  distance int not null check (distance between 0 and 200000),
  reaction_ms int check (reaction_ms between 0 and 5000),
  finish_position smallint check (finish_position between 1 and 20),
  created_at timestamptz not null default now()
);

create index if not exists game_scores_user_idx on public.game_scores (user_id);
create index if not exists game_scores_distance_idx on public.game_scores (distance desc);

alter table public.game_scores enable row level security;

-- Signed-in fans can see everyone's scores (that's the leaderboard).
create policy "Signed-in users can read game scores"
  on public.game_scores for select
  to authenticated
  using (true);

-- You can only add scores for yourself. No updates or deletes from the app.
create policy "Users can add their own game scores"
  on public.game_scores for insert
  to authenticated
  with check (user_id = auth.uid());

-- One row per fan: best distance, best reaction, number of runs.
create or replace view public.game_leaderboard
with (security_invoker = true) as
select
  s.user_id,
  p.username,
  p.avatar_url,
  max(s.distance) as best_distance,
  min(s.reaction_ms) filter (where s.reaction_ms > 0) as best_reaction_ms,
  count(*) as runs
from public.game_scores s
join public.profiles p on p.id = s.user_id
group by s.user_id, p.username, p.avatar_url;

grant select on public.game_leaderboard to authenticated;
