-- LightsNGo Reflex: anyone can play; only signed-in fans save times.
create table if not exists public.reflex_scores (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reaction_ms int not null check (reaction_ms between 100 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists reflex_scores_user_idx on public.reflex_scores (user_id);
create index if not exists reflex_scores_ms_idx on public.reflex_scores (reaction_ms);

alter table public.reflex_scores enable row level security;

create policy "Users can add their own reflex times"
  on public.reflex_scores for insert to authenticated
  with check (user_id = auth.uid());

create policy "Users can read their own reflex times"
  on public.reflex_scores for select to authenticated
  using (user_id = auth.uid());

-- Public top list: only usernames and best times leave the table.
create or replace function public.reflex_leaderboard(limit_n int default 10)
returns table (username text, best_ms int, attempts bigint)
language sql stable security definer set search_path = public as $$
  select p.username, min(r.reaction_ms)::int as best_ms, count(*) as attempts
  from public.reflex_scores r
  join public.profiles p on p.id = r.user_id
  group by p.id, p.username
  order by min(r.reaction_ms) asc, min(r.created_at) asc
  limit least(greatest(limit_n, 1), 50);
$$;

-- Rank for a given best time, and how many fans have a time.
create or replace function public.reflex_rank(ms int)
returns table (rank bigint, total bigint)
language sql stable security definer set search_path = public as $$
  with b as (select min(reaction_ms) as best from public.reflex_scores group by user_id)
  select (select count(*) from b where best < ms) + 1, (select count(*) from b);
$$;

revoke all on function public.reflex_leaderboard(int) from public;
revoke all on function public.reflex_rank(int) from public;
grant execute on function public.reflex_leaderboard(int) to anon, authenticated;
grant execute on function public.reflex_rank(int) to anon, authenticated;
