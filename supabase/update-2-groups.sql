-- Gotschna rush: update 2 (26 Dec 2026) – family and group leaderboards.
-- Paste this whole file into the Supabase SQL editor and run it once. It is safe to run again.
-- Scores saved with a group name also stay on the main board, as before.

-- 1. A group name on each score (empty for players not in a group) ----------
alter table public.gr_scores add column if not exists grp text;
create index if not exists gr_scores_grp on public.gr_scores (grp) where grp is not null;

-- 2. Saving a score, with an optional group name (checked like a player name) --
create or replace function public.gr_submit_score2(
  p_name text, p_who int, p_happy int, p_climb int, p_patience int, p_ski int, p_day int, p_version text, p_grp text)
returns json language plpgsql security definer set search_path = public as $$
declare prob text; h text := gr_ip_hash(); recent int; g text := null;
begin
  prob := gr_name_problem(p_name);
  if prob is not null then return json_build_object('ok', false, 'reason', prob); end if;
  if p_grp is not null and btrim(p_grp) <> '' then
    prob := gr_name_problem(p_grp);
    if prob is not null then return json_build_object('ok', false, 'reason', 'GROUP NAME: ' || prob); end if;
    g := upper(regexp_replace(btrim(p_grp), '\s+', ' ', 'g'));
  end if;
  if p_who not between 0 and 5 or p_happy not between 0 and 100 then
    return json_build_object('ok', false, 'reason', 'THAT SCORE LOOKS WRONG.');
  end if;
  select count(*) into recent from gr_scores where ip_hash = h and created_at > now() - interval '10 minutes';
  if recent >= 10 then return json_build_object('ok', false, 'reason', 'TOO MANY SCORES AT ONCE. TRY AGAIN LATER.'); end if;
  insert into gr_scores (name, who, happy, climb, patience, ski, day, version, ip_hash, grp)
  values (upper(regexp_replace(btrim(p_name), '\s+', ' ', 'g')), p_who, p_happy,
          least(greatest(coalesce(p_climb,0),0),400), least(greatest(coalesce(p_patience,0),0),100),
          least(greatest(coalesce(p_ski,0),0),100), least(greatest(coalesce(p_day,0),0),99), left(p_version, 40), h, g);
  return json_build_object('ok', true);
end $$;

-- 3. One group's board: each name's best run (any character) ------------------
create or replace function public.gr_group_board(p_grp text)
returns table(name text, who smallint, happy smallint, climb smallint)
language sql stable security definer set search_path = public as $$
  select b.name, b.who, b.happy, b.climb from (
    select distinct on (s.name) s.name, s.who, s.happy, s.climb, s.created_at
    from gr_scores s
    where s.grp = upper(regexp_replace(btrim(p_grp), '\s+', ' ', 'g'))
      and not s.hidden and gr_name_problem(s.name) is null
    order by s.name, s.happy desc, s.created_at asc) b
  order by b.happy desc, b.created_at asc
  limit 50
$$;

-- 4. What the public key may do ----------------------------------------------
revoke all on function public.gr_submit_score2(text,int,int,int,int,int,int,text,text) from public;
revoke all on function public.gr_group_board(text) from public;
grant execute on function public.gr_submit_score2(text,int,int,int,int,int,int,text,text) to anon;
grant execute on function public.gr_group_board(text) to anon;

-- Moderation, when needed:
--   update gr_scores set hidden = true where grp = 'SOME GROUP';        -- hide a whole group
--   update gr_scores set grp = null where grp = 'SOME GROUP';           -- or just remove the group name
