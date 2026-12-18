-- Gotschna rush: database setup for Supabase.
-- Paste this whole file into the Supabase SQL editor and run it once.
-- The public key used by the game can only call the two functions and read the leaderboard view below.

-- 1. Tables ----------------------------------------------------------------
create table if not exists public.gr_scores (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null,
  who         smallint not null check (who between 0 and 5),
  happy       smallint not null check (happy between 0 and 100),
  climb       smallint check (climb between 0 and 400),
  patience    smallint check (patience between 0 and 100),
  ski         smallint check (ski between 0 and 100),
  day         smallint check (day between 0 and 99),
  version     text,
  ip_hash     text,
  hidden      boolean not null default false     -- set to true to remove a name from the board
);
create index if not exists gr_scores_who_happy on public.gr_scores (who, happy desc);

create table if not exists public.gr_survey (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  who         smallint,
  happy       smallint,
  climb       smallint,
  arrival     smallint,      -- minute of the day the player reached the lift (e.g. 520 = 08:40)
  day         smallint,      -- which recorded NetLogo day was played (0-19)
  answers     jsonb not null,
  version     text,
  ip_hash     text
);

-- One set of answers per browser: the game sends a random id kept in that browser, and a second
-- send from the same browser replaces the earlier answers instead of adding a new set.
alter table public.gr_survey add column if not exists client_id  text;
alter table public.gr_survey add column if not exists updated_at timestamptz;
create unique index if not exists gr_survey_client_id on public.gr_survey (client_id);

-- Words kept out of leaderboard names. whole_word = true means it only blocks the word on its own
-- (so 'Hancock' or 'Marschall' are fine). Add more at any time with an insert.
create table if not exists public.gr_blocklist (
  word        text primary key,
  whole_word  boolean not null default false
);
insert into public.gr_blocklist (word, whole_word) values
  ('fuck',false),
  ('fick',false),
  ('shit',false),
  ('scheiss',false),
  ('scheis',false),
  ('cunt',false),
  ('whore',false),
  ('nutte',false),
  ('slut',false),
  ('bitch',false),
  ('bastard',false),
  ('wanker',false),
  ('wichser',false),
  ('arschloch',false),
  ('penis',false),
  ('vagina',false),
  ('fotze',false),
  ('muschi',false),
  ('pussy',false),
  ('porn',false),
  ('nazi',false),
  ('hitler',false),
  ('siegheil',false),
  ('1488',false),
  ('kkk',false),
  ('nigg',false),
  ('neger',false),
  ('negro',false),
  ('fagg',false),
  ('tunte',false),
  ('spasti',false),
  ('retard',false),
  ('behindert',false),
  ('kanake',false),
  ('zigeun',false),
  ('gypsy',false),
  ('judensau',false),
  ('chink',false),
  ('merde',false),
  ('putain',false),
  ('salope',false),
  ('connard',false),
  ('encul',false),
  ('cazzo',false),
  ('stronzo',false),
  ('puttana',false),
  ('vaffan',false),
  ('troia',false),
  ('frocio',false),
  ('minchia',false),
  ('coglion',false),
  ('vergewalt',false),
  ('suicide',false),
  ('terror',false),
  ('isis',false),
  ('jihad',false),
  ('cocaine',false),
  ('kokain',false),
  ('heroin',false),
  ('idiot',false),
  ('moron',false),
  ('dumbass',false),
  ('vollidiot',false),
  ('ass',true),
  ('arse',true),
  ('arsch',true),
  ('tit',true),
  ('tits',true),
  ('fag',true),
  ('sau',true),
  ('hoe',true),
  ('cum',true),
  ('sex',true),
  ('dick',true),
  ('cock',true),
  ('rape',true),
  ('kill',true),
  ('kys',true),
  ('heil',true),
  ('reich',true),
  ('hure',true),
  ('pute',true),
  ('paki',true),
  ('mongo',true),
  ('spast',true),
  ('loser',true),
  ('depp',true),
  ('trottel',true),
  ('nsfw',true),
  ('wtf',true),
  ('stfu',true),
  ('ficken',true),
  ('fck',true),
  ('fuk',true),
  ('sht',true),
  ('nig',true),
  ('ss',true),
  ('sa',true),
  ('admin',true),
  ('moderator',true),
  ('mod',true),
  ('official',true),
  ('staff',true),
  ('root',true),
  ('null',true),
  ('undefined',true)
on conflict (word) do nothing;

-- 2. Lock the tables: no direct access with the public key -------------------
alter table public.gr_scores    enable row level security;
alter table public.gr_survey    enable row level security;
alter table public.gr_blocklist enable row level security;
revoke all on public.gr_scores, public.gr_survey, public.gr_blocklist from anon, authenticated;

-- 3. Name check (the same rules as the game) ---------------------------------
create or replace function public.gr_norm(t text) returns text
language sql immutable as $$
  select translate(lower(coalesce(t,'')),
    'àáâäãåçèéêëìíîïñòóôöõøùúûüýÿ0134578@$!',
    'aaaaaaceeeeiiiinoooooouuuuyyoieastbasi')
$$;

create or replace function public.gr_name_problem(raw text) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  n text := regexp_replace(btrim(coalesce(raw,'')), '\s+', ' ', 'g');
  f text; w text[]; r record;
begin
  if char_length(n) < 3  then return 'AT LEAST 3 CHARACTERS, PLEASE.'; end if;
  if char_length(n) > 12 then return '12 CHARACTERS AT MOST, PLEASE.'; end if;
  if n !~ '^[A-Za-zÀ-ÖØ-öø-ÿ0-9 .''’-]+$' then return 'LETTERS, NUMBERS, SPACES, - . ’ ONLY.'; end if;
  if n !~ '[A-Za-zÀ-ÖØ-öø-ÿ]' then return 'INCLUDE AT LEAST ONE LETTER.'; end if;
  if char_length(regexp_replace(n, '[^0-9]', '', 'g')) > 4 then return 'NOT SO MANY NUMBERS, PLEASE.'; end if;
  if n ~* '(.)\1{3,}' then return 'TRY A NAME WITH FEWER REPEATS.'; end if;
  if lower(n) ~ '(www|http|\.com|\.ch$)' then return 'NO WEB ADDRESSES, PLEASE.'; end if;
  f := regexp_replace(gr_norm(n), '[^a-z]', '', 'g');
  w := regexp_split_to_array(gr_norm(n), '[^a-z]+');
  for r in select word, whole_word from gr_blocklist loop
    if (not r.whole_word and position(r.word in f) > 0)
       or (r.whole_word and (r.word = any(w) or f = r.word)) then
      return 'PLEASE CHOOSE A FRIENDLIER NAME.';
    end if;
  end loop;
  return null;
end $$;

-- A short, salted fingerprint of the sender's address, only used for rate limits.
create or replace function public.gr_ip_hash() returns text
language sql stable as $$
  select md5(coalesce(split_part(current_setting('request.headers', true)::json->>'x-forwarded-for', ',', 1), '')
             || 'gotschna-rush-change-this-salt')
$$;

-- 4. Saving a score ----------------------------------------------------------
create or replace function public.gr_submit_score(
  p_name text, p_who int, p_happy int, p_climb int, p_patience int, p_ski int, p_day int, p_version text)
returns json language plpgsql security definer set search_path = public as $$
declare prob text; h text := gr_ip_hash(); recent int;
begin
  prob := gr_name_problem(p_name);
  if prob is not null then return json_build_object('ok', false, 'reason', prob); end if;
  if p_who not between 0 and 5 or p_happy not between 0 and 100 then
    return json_build_object('ok', false, 'reason', 'THAT SCORE LOOKS WRONG.');
  end if;
  select count(*) into recent from gr_scores where ip_hash = h and created_at > now() - interval '10 minutes';
  if recent >= 10 then return json_build_object('ok', false, 'reason', 'TOO MANY SCORES AT ONCE. TRY AGAIN LATER.'); end if;
  insert into gr_scores (name, who, happy, climb, patience, ski, day, version, ip_hash)
  values (upper(regexp_replace(btrim(p_name), '\s+', ' ', 'g')), p_who, p_happy,
          least(greatest(coalesce(p_climb,0),0),400), least(greatest(coalesce(p_patience,0),0),100),
          least(greatest(coalesce(p_ski,0),0),100), least(greatest(coalesce(p_day,0),0),99), left(p_version, 40), h);
  return json_build_object('ok', true);
end $$;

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

-- 6. The public leaderboard: each name's best run per character -------------
create or replace view public.gr_leaderboard as
  select distinct on (who, name) name, who, happy, climb, created_at
  from public.gr_scores
  where not hidden and public.gr_name_problem(name) is null
  order by who, name, happy desc, created_at asc;

-- 7. What the public key may do ----------------------------------------------
revoke all on function public.gr_submit_score(text,int,int,int,int,int,int,text) from public;
revoke all on function public.gr_submit_survey(jsonb) from public;
grant execute on function public.gr_submit_score(text,int,int,int,int,int,int,text) to anon;
grant execute on function public.gr_submit_survey(jsonb) to anon;
grant select on public.gr_leaderboard to anon;

-- Moderation, when needed:
--   update gr_scores set hidden = true where name = 'SOME NAME';      -- remove a name from the board
--   insert into gr_blocklist values ('someword', false);              -- block a word everywhere in names
--   select * from gr_survey order by created_at desc;                 -- read survey answers (dashboard only)
