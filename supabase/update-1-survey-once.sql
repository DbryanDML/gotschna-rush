-- Gotschna rush, update 1 (18 Dec 2026): one set of survey answers per browser,
-- at most 3 new sets per address per day. Paste into the Supabase SQL editor and run once.
-- (Only needed if setup.sql was run before this date; running it twice does no harm.)

-- One set of answers per browser: the game sends a random id kept in that browser, and a second
-- send from the same browser replaces the earlier answers instead of adding a new set.
alter table public.gr_survey add column if not exists client_id  text;
alter table public.gr_survey add column if not exists updated_at timestamptz;
create unique index if not exists gr_survey_client_id on public.gr_survey (client_id);

-- 5. Saving survey answers ---------------------------------------------------
-- New answers: at most 3 sets per address per day (a family on one wifi can each answer).
-- Changed answers from the same browser replace that browser's earlier set.
create or replace function public.gr_submit_survey(p jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare h text := gr_ip_hash(); cid text := p->>'cid'; recent int;
begin
  if p is null or jsonb_typeof(p->'answers') <> 'object' or pg_column_size(p) > 6000 then
    return json_build_object('ok', false, 'reason', 'THOSE ANSWERS LOOK WRONG.');
  end if;
  if cid is null or cid !~ '^[a-z0-9-]{16,40}$' then
    return json_build_object('ok', false, 'reason', 'PLEASE RELOAD THE GAME AND TRY AGAIN.');
  end if;
  update gr_survey set answers = p->'answers', updated_at = now(), version = left(p->>'v', 40)
   where client_id = cid;
  if found then return json_build_object('ok', true, 'updated', true); end if;
  select count(*) into recent from gr_survey where ip_hash = h and created_at > now() - interval '1 day';
  if recent >= 3 then
    return json_build_object('ok', false, 'reason', 'THANK YOU, WE ALREADY HAVE 3 SETS OF ANSWERS FROM THIS CONNECTION TODAY.');
  end if;
  insert into gr_survey (who, happy, climb, arrival, day, answers, version, ip_hash, client_id)
  values ((p->>'who')::smallint, (p->>'happy')::smallint, (p->>'climb')::smallint, (p->>'arrival')::smallint,
          (p->>'day')::smallint, p->'answers', left(p->>'v', 40), h, cid);
  return json_build_object('ok', true, 'updated', false);
end $$;

revoke all on function public.gr_submit_survey(jsonb) from public;
grant execute on function public.gr_submit_survey(jsonb) to anon;
