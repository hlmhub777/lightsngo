-- Real racing drivers who played Reflex themselves and agreed to be shown with a badge.
-- Only the project owner adds rows (dashboard / SQL); there is no insert/update policy for app users.
create table if not exists public.verified_drivers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  label text not null check (char_length(label) between 2 and 40),  -- e.g. "F3 driver"
  created_at timestamptz not null default now()
);
alter table public.verified_drivers enable row level security;
create policy "Anyone can see verified driver badges"
  on public.verified_drivers for select to anon, authenticated using (true);

-- Leaderboard now also returns the badge label (null for fans).
drop function if exists public.reflex_leaderboard(int);
create function public.reflex_leaderboard(limit_n int default 10)
returns table (username text, best_ms int, attempts bigint, driver_label text)
language sql stable security definer set search_path = public as $$
  select p.username, min(r.reaction_ms)::int as best_ms, count(*) as attempts, max(v.label) as driver_label
  from public.reflex_scores r
  join public.profiles p on p.id = r.user_id
  left join public.verified_drivers v on v.user_id = r.user_id
  group by p.id, p.username
  order by min(r.reaction_ms) asc, min(r.created_at) asc
  limit least(greatest(limit_n, 1), 50);
$$;
revoke all on function public.reflex_leaderboard(int) from public;
grant execute on function public.reflex_leaderboard(int) to anon, authenticated;
