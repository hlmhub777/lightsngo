-- LightsNGo Pit Stop: one tap to brake, stop the nose on the yellow line.
-- error_mm: + = past the line (into the crew), - = short. Leaderboard ranks by the closest stop.
create table if not exists public.pitstop_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  error_mm int not null check (error_mm between -100000 and 100000),
  brake_m numeric(6,2) check (brake_m between -10 and 200),
  created_at timestamptz not null default now()
);

create index if not exists pitstop_scores_user_idx on public.pitstop_scores (user_id);

alter table public.pitstop_scores enable row level security;

create policy "Signed-in users can read pit stop scores"
  on public.pitstop_scores for select
  to authenticated
  using (true);

create policy "Users can add their own pit stop scores"
  on public.pitstop_scores for insert
  to authenticated
  with check (user_id = auth.uid());

-- One row per fan: closest stop (absolute distance to the line), number of stops.
create or replace view public.pitstop_leaderboard
with (security_invoker = true) as
select
  s.user_id,
  p.username,
  p.avatar_url,
  min(abs(s.error_mm)) as best_mm,
  count(*) as stops
from public.pitstop_scores s
join public.profiles p on p.id = s.user_id
group by s.user_id, p.username, p.avatar_url;

grant select on public.pitstop_leaderboard to authenticated;
