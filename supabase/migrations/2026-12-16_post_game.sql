-- Posts in the Games feed can be tagged with the game they are about.
alter table public.posts
  add column if not exists game text check (game in ('reflex', 'dash', 'pitstop', 'line'));
