-- Google sign-ups have no birth year yet: they are sent to /complete-profile
-- (18+, birth year, terms) before they can use the app. Email sign-ups give it on the form.
-- (Already applied to the live database on 2026-12-16.)
create or replace function public.enforce_birth_year()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  y int;
begin
  if coalesce(new.raw_app_meta_data ->> 'provider', 'email') <> 'email' then
    return new;
  end if;
  y := nullif(new.raw_user_meta_data ->> 'birth_year', '')::int;
  if y is null or y < 1900 or y > extract(year from now())::int - 18 then
    raise exception 'A valid birth year (18+) is required to join LightsNGo.';
  end if;
  return new;
end;
$function$;
