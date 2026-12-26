# Gotschna rush

An 80s arcade-style browser game about the Saturday queue at the Gotschnabahn in Klosters. You pick a skier, plan the trip, queue and ride to the top, and get scored on time to the top, patience and ski time.

Every queue time in the game comes from a NetLogo agent-based model of the Gotschnabahn: 20 recorded "Extreme" days (Version 2.22). Your journey is the journey of a simulated skier who arrived when you did, with the same ticket and the same entrance. The study behind it looks at why queues form and at options for replacing the lift. It is a personal, non-commercial project.

Play: https://dbryandml.github.io/gotschna-rush/ (once GitHub Pages is switched on)

## Files

| File | What it is |
|---|---|
| `index.html` | The page: the arcade cabinet, controls and styles |
| `game.js` | The game: characters, chapters, scenes, scoring |
| `engine.js` | Plays back the recorded NetLogo days |
| `days_ext.json` | The 20 recorded days (lift timetables, crowd per minute, each skier's first run) |
| `online.js` | Survey, leaderboard with name checks, and sharing |
| `config.js` | Database address and public key, and the link people share |
| `supabase/setup.sql` | Database setup for the leaderboard and survey |
| `supabase/update-1-survey-once.sql` | Update for databases set up before 18 Dec 2026: one set of survey answers per browser |
| `supabase/update-2-groups.sql` | Update for databases set up before 26 Dec 2026: family and group boards |
| `og.jpg` | The picture shown when the link is shared (WhatsApp, LinkedIn, etc.) |

## Setting up

1. **GitHub Pages**: Settings → Pages → Build and deployment → Deploy from a branch → `main`, folder `/ (root)`.
2. **Database (Supabase, free tier)**:
   1. Create a project at supabase.com.
   2. Open the SQL editor, paste all of `supabase/setup.sql` and run it once.
   3. Under Project Settings → API, copy the Project URL and the `anon` public key into `config.js`. The public key is meant to be published: the database only lets it save scores and survey answers through checked functions and read the leaderboard.
3. Until `config.js` has a database, scores and answers stay in the player's own browser.

## Leaderboard names

Names are 3–12 characters: letters, numbers, spaces and `- . '`. The game and the database both check them: no web addresses, no long numbers, and a list of rude, hateful and illegal words in English, German, French and Italian, including disguised spellings (`f.u.c.k`, `h1tler`). Each address can save at most 10 scores in 10 minutes.

To moderate, in the Supabase SQL editor:

```sql
update gr_scores set hidden = true where name = 'SOME NAME';   -- remove a name from the board
insert into gr_blocklist values ('someword', false);           -- block a word anywhere in names
```

## Family and group boards

Anyone can make a group from the title screen or the results menu (**Family challenge**). The group name follows the same rules as player names. The link becomes `…/gotschna-rush/?g=THE+MUELLERS`; everyone who opens it plays the same recorded Saturday, and saved scores go on the group's board (best run per person, any character) as well as the main board. The group is remembered in that browser until the player leaves it.

To moderate a group, in the Supabase SQL editor:

```sql
update gr_scores set hidden = true where grp = 'SOME GROUP';   -- hide a whole group
```

## Survey

The survey is anonymous: drop-down answers only, no names or e-mails, and it is not linked to leaderboard names. Answers are only readable in the Supabase dashboard (`gr_survey` table). The questions are in `online.js` (`SURVEY`).

One set of answers per person, as far as is possible without a login: each browser keeps a random id, and answering again from the same browser replaces its earlier answers (`client_id`, `updated_at`). At most 3 new sets of answers per internet address per day, so a family on one wifi can each answer. Someone could still answer again from another device; when analysing, near-identical answers from the same `ip_hash` within minutes can be counted once.
