# Morning check of the MACD e-mails (1-hour; v7 the 15-minute chart; v8 the 1-hour chart again; v9 the MACD ride, two e-mails a trade; v11 the MACD fade on the 1-hour chart; v12 the MACD fade on each pair's own chart, USD/JPY and AUD/USD on 15-minute bars, the other three pairs and gold on v11's 1-hour form; v13 the MACD fade on the 5-minute chart of the five pairs, gold on v11's 1-hour form, Shin-Etsu Chemical's and Nintendo's shares on 1-hour bars, Honda's and Mitsubishi Corporation's on 5-minute bars; v14 EUR/JPY on its 15-minute chart, the other four pairs on the 5-minute chart): the SQL toolkit (tasks #352, #357, #362, #384, #386 and #397), versions v3, v4, v6, v7, v8, v9, v11, v12, v13 and v14

Ten versions live here, one per mail rule. **v14** (written 2026-11-30 with signal-alerts v46; section v14 just below) checks EUR/JPY on its **15-minute** chart (`eurjpy15-v12.min.sql`, v12's id) and the other four pairs on the 5-minute chart (`pairs4-v13.min.sql`, v13's id) from GMO day key 20261201; the switch day, key 20261130, is read with `pairs-v13` and `eurjpy15-v12`. **v13** (written 2026-11-29, after signal-alerts v43 first answered and before the first bar it can judge; section v13 just below: **not in use yet**, the go-live constant to be confirmed) checks signal-alerts v43: `pairs-v13.min.sql` the **MACD fade on the 5-minute chart of the five pairs** (rule id `macdx_12_26_9_w600_5min_fade96of120_in_v13`) for the GMO days from key 20261130; `gold-v11.min.sql` gold, unchanged; `stocks-v13.min.sql` the shares each on its own chart as signal-alerts v44 judges them (4063.T and 7974.T on 1-hour bars, `stockmacd_12_26_9_w600_1h_fade96of120_in_v6`; 7267.T and 8058.T on 5-minute bars, `stockmacd_12_26_9_w600_5min_fade96of120_in_v7`; the others on 15-minute bars, `..._15min_..._in_v5`; v13.8); the GMO days up to key 20261127 keep v12's set. **v12** (written 2026-11-19 before the release, and rewritten per pair the same day) checks signal-alerts v41, which judges each pair on its own chart (research/macdfade15min-prod-spec.md 7.3): `pairs-v12.min.sql` the **MACD fade on the 15-minute chart of USD/JPY and AUD/USD** (rule id `macdx_12_26_9_w600_15min_fade96of120_in_v12`); `pairs1h-v11.min.sql` (new) **EUR/JPY, AUD/JPY and EUR/USD**, which stay on v40's 1-hour form (v11's statement on those three pairs, rule id `macdx_12_26_9_w600_1h_fade96of120_in_v11`); `gold-v11.min.sql` gold, which stays as v40 (unchanged); `stocks-v12.min.sql` the shares on 15-minute bars (`stockmacd_12_26_9_w600_15min_fade96of120_in_v5`); `gold-v12.min.sql` (gold on 15-minute bars, from the first build) is never sent (section v12 just below: in use since the release, from its switch day, the GMO day 20261120, to key 20261127; `pairs-v12`'s go-live constants, 2026-11-20 08:00 UTC, were set at the release in 5c1dd89, v12.1; a report of a day of that span on which `pairs-v12` was not sent says 「USD/JPY と AUD/USD の新しい形（15分足・確定96%・逆張り）の判定は数え直していません」). **v11** (`pairs-v11.min.sql`, `gold-v11.min.sql`, `stocks-v11.min.sql`, written 2026-11-17 before the release, in use from the GMO day 20261118) checks the **MACD fade on the 1-hour chart** of signal-alerts v40 (research/macdfade1h-prod-spec.md 7.3), the rule ids `macdx_12_26_9_w600_1h_fade96of120_in_v11` and the shares' `stockmacd_12_26_9_w600_1h_fade96of120_in_v4` (section v11 below; its go-live constant was set at the release, v11.1). **v9** (`pairs-v9.min.sql`, `gold-v9.min.sql`, and the same statements as the functions `mc.pairs_v9` / `mc.gold_v9`, 2026-11-12, task #397) checks the **MACD ride** of signal-alerts v39, the rule ids `macdx_12_26_9_w600_1h_ride90to96of120_in_v9`, `_at_v9` and `_out_v9` (section v9 just below; read it first for any GMO day from key 20261112: v39 went live in the middle of that day, v9.1; its answer has new words, v9.3). **v8** (`pairs-v8.min.sql`, `gold-v8.min.sql`, 2026-10-30, task #386) checks rule `macdx_12_26_9_w600_1h_z95of120_v8`: the v6 rule on the **1-hour** chart again (section v8 just below; read it first for any GMO day from key 20261030: v33 went live in the middle of that day, v8.1). **v7** (`pairs-v7.min.sql`, `gold-v7.min.sql`, 2026-10-26, task #384) checks rule `macdx_12_26_9_w600_15min_z95of120_v7`: the v6 rule on the **15-minute** chart (section v7 just below; read it first for any GMO day from key 20261026: v31 went live in the middle of that day, v7.1). **v3** (`pairs.min.sql`, `gold.min.sql`, frozen since 2026-10-13) checks rule `macdx_12_26_9_w600_1h_k0.8mv_v3`; **v4** (`pairs-v4.min.sql`, `gold-v4.min.sql`, 2026-10-14) checks rule `macdx_12_26_9_w600_1h_z90of120_v4`; **v6** (`pairs-v6.min.sql`, `gold-v6.min.sql`, 2026-10-19) checks rule `macdx_12_26_9_w600_1h_z95of120_v6` (v4 with the band from 95%). Which one to send for which GMO day is the first table of the v6 section. Sections 0a to 9 below describe v3 (the output words, the verdicts and the limits that v4 keeps are the same; what v4 changes is listed in the v4 section); section 10 (constants) and section 12 (rebuild) cover v3, v4, v6 and v7 (v6 only changes the constants listed in the v6 section; v7 changes the constants listed in v7.2 and the `history_files_missing` count of v7.6).

Built on 2026-10-13: first version about 06:50 to 08:50 UTC, fix round (v3; the `sql` field of the `RUN` row says `pairs.sql v3` / `gold.sql v3`) about 09:50 to 11:00 UTC (DB clock); v4 on 2026-10-14. English, like the inventory documents; the only Japanese is the suggested report wording in section 4 and in the v4 section.

Everything here is **read-only**. Each statement is ONE `WITH ... SELECT` for `mcp__Supabase__execute_sql` (project `endcqzewujdvimdlazhj`). It writes nothing, reads no `user_id`, `event_id` or e-mail address, never touches `cron.job` or the vault, and makes no network call.

**What it checks:** that the e-mails of the rule went out exactly where the rule says they must: v3 = rule `macdx_12_26_9_w600_1h_k0.8mv_v3` (signal-alerts v26 for the five pairs, v27 for gold); v4 = rule `macdx_12_26_9_w600_1h_z90of120_v4` (signal-alerts v28, all six); v6 = rule `macdx_12_26_9_w600_1h_z95of120_v6` (signal-alerts v30, all six). **What it does NOT measure:** win rate, profit or loss per trade, or whether anybody read a mail. `sent_at` is the moment the mail service accepted the message, not the arrival in an inbox.

## v23. The same statements as read-only functions, called with one line (written and put into production 2026-12-24)

**Why.** Every call of the Supabase connector's `execute_sql` waits for the owner's approval. A morning took four (pairs1h-v21, gold1h-v21, stocks-v22 and the query of
the other mails), each sent after the answer of the one before: the checks fired at 9:16 JST were told at about 18:35 on 2026-12-23 and at about 16:20 on 2026-12-24. And
the statements, 87,000 characters, were typed into the calls every morning. The owner agreed on 2026-12-24 (「よいです」) to keep them in the database as a read-only
function: one short call, one approval a day. (v9 had this form too: v9.7.)

**The call**: the GMO day keys, Tuesday's two together.

```sql
select * from mc.morning('20261224');
select * from mc.morning('20261228', '20261225');
```

**The functions** (schema `mc`, which the API does not serve; `language sql` or `plpgsql`, `stable`, the caller's rights, `search_path` empty; nobody but the owner,
`postgres`, may use them): `mc.pairs1h_v21(START_MS, END_MS)`, `mc.gold1h_v21(START_MS, END_MS)`, `mc.stocks_v22(START_MS, END_MS)` are the `.min.sql` statements with two
replacements (`src/mk23.py`, each there exactly once): the two markers are the parameters, and RUN's `sql_md5` / `sql_chars` are read from the function's own source as
the database holds it (`pg_proc.prosrc`), with `via`. `mc.morning(variadic keys)` calls the three for each key and adds the day's MACD mails by pair, chart and rule id.
What is judged, and how the answers are read, is v21's and v22's.

**The answer**: key, part, n, row_type, instrument, bar_open_utc, side, verdict, data.
- first a row `MORNING` (version, the keys, the database's clock, md5 and length of `mc.morning`), last a row `END` (`complete` or `errors`; `rows_before`, the number of
  rows before it; a cut answer has no END or a wrong count);
- per key the parts `pairs1h-v21`, `gold1h-v21` and `stocks-v22`: the statements' own rows in their order (n counts them); a part that fails gives one row `ERROR`
  (sqlstate, message) and the others are answered all the same (but not when the whole statement is cancelled, for instance by a time limit: that fails the call without
  a row; the calls of 2026-12-23 and 2026-12-24 took 1.12 + 0.83 + 0.03 s and 1.14 + 0.82 + 0.12 s);
- per key the part `mails`: one row `MAILS` per pair, chart and rule id with a MACD mail that day (`in_check`: one the three parts read; `outside`: any other), which is
  prompt-v22's query (d);
- a key that is not a day from 20261222 on: one row `REFUSED` (the days before are read with `routine/prompt-v22.txt`, by the statements).

**Check every answer**: the four md5 and lengths must be the `.fn.sql` files' (they are in the prompt). If one differs, the function in the database is not the
repository's, and that part is not read.

**Files.** `pairs1h-v21.fn.sql`, `gold1h-v21.fn.sql`, `stocks-v22.fn.sql`, `morning-v23.fn.sql` (the functions' sources, byte for byte what `prosrc` must be); built by
`bash src/build23.sh` (`src/mk23.py`, `src/morning-v23.part`), which also writes the three migrations `supabase/migrations/20261224120{0,1,2}00_morning_check_v23_*.sql`:
each creates its function(s), takes the rights away and compares md5 and length with the files'; a difference raises an exception and undoes the file. The Routine's
prompt: `routine/prompt-v23.txt`, made by `src/mkprompt23.py` from `src/prompt-v23.part`; it reads keys from 20261222 on and has only what they need (24,556 characters, md5 5990510f463a5dae8b3f44f8276e7a7a;
prompt-v22, with every older day's reading, 94,427). The `.min.sql` files stay, for any database without the functions and as what the bench compares with.

**A new version of a statement** needs a new function (its name has the version), a new `mc.morning` and a new prompt, put in by a migration like these. To take v23's
functions away: `drop function mc.morning(text[]), mc.pairs1h_v21(bigint, bigint), mc.gold1h_v21(bigint, bigint), mc.stocks_v22(bigint, bigint);`.

**Tests** (2026-12-24, 10:03 to 10:06 UTC, `bash bench/run23.sh 7 5`, a scratch PostgreSQL 16.15, made-up prices and rows): all passed.
- the committed `.fn.sql` files and migrations are what `src/build23.sh` makes, byte for byte.
- `bench/fn23.py cmp`: `mc.morning(KEY)` against the three statements and prompt-v22's query (d), on every key from 20261222 to 20270227 but Sundays (59 keys, two seeds:
  118 days, 3,230 rows, 1,037 LINEs, 201 mails of other rule ids): no difference, but for the RUN rows' `sql_md5`, `sql_chars`, `via`, `elapsed_s` and `db_now_utc`.
- `bench/fn23.py scen` (34 checks): two keys in one call; nine keys that are no day of v23's refused (before 20261222, a month or a day 00, letters, ...), the others of the
  call answered; a part that fails gives its ERROR row, the others answer, END says `errors`; it runs in a read-only transaction; `anon`, `authenticated` and `service_role`
  may not use it; a migration with one character changed stops and leaves nothing behind; a changed function is seen by `cmp`.
- `bench/prompt23.py` (11 checks): step 1 of the prompt gives prompt-v22's days on 102 dates, the md5 and lengths in it are the files', step 5's queries are prompt-v22's (one of
  them with the 1-hour chart written in).
- a review (workflow: three lenses, a skeptic each): no fault in the functions or the migrations, also run on a private PostgreSQL 17.6 (production's version) as a user
  that is not a superuser; the faults they found in the prompt's words are corrected in it.
- a rehearsal (workflow, 2026-12-24, after the install): two readers who knew nothing but the prompt wrote the report, one from production's answer of key 20261222 (the
  shares' prices made up), one from a made-up Tuesday (keys 20261228 and 20261225, 67 rows, many odd on purpose). Both reports were right (every mail, bar and count told as
  the answer has them). The sentences they stumbled on were made clearer (nine places: where a bar mailed twice is written, what a share's OK and CHECK mean, winter time,
  the number of lines, minutes after the close, Friday's gold and shares on a Tuesday, ...); the prompt was built and checked again (`bench/prompt23.py`, all passed).

**Install** (the main session, 2026-12-24, by the connector's `apply_migration`, a call each, the owner's approval each): `morning_check_v23_morning` 10:29:08 UTC,
`morning_check_v23_pairs` 11:29:37, `morning_check_v23_gold` 12:25:53 (its first call was lost, "Bad Gateway": no such migration in the list, no error in the database's
log, so it was sent again). The order does not matter: `mc.morning` looks the others up when it runs. Read back at 12:26:05 UTC with
`select * from mc.morning('20261223', '20261222')`: 33 rows, END `complete`, `rows_before` 32, 3.01 s, the four md5 and lengths as above, and the two days' answers those
the statements had given on 2026-12-23 and 2026-12-24 (by the counts and verdicts noted then: the five pairs and gold OK, 24 bars each, no signal and no mail; key 20261222
6758.T 3 mails, 7203.T 7, 7267.T 1, AMZN 1, five LINEs with the two known bars `check`; key 20261223 no share's row). Supabase's security advisor has nothing on `mc`.
The Routine's short prompt has read `routine/prompt-v23.txt` with its md5 since 13:15:37 UTC (after PR #337, main b34cd96; the stored text is the text sent, compared by
program): the first run with it is 2026-12-25 00:16 UTC, key 20261224.

## v22. The shares' rows taken bar by bar: two mails for one bar told (written 2026-12-22, with signal-alerts v56)

**Why.** The morning check of key 20261221 (read on 2026-12-22) had two LINEs of AMZN at 14:30 UTC, both `ok`: the bar of 2026-12-21 14:30 UTC had been mailed twice,
at 14:30:06 and 14:31:02 UTC, its two rows of `signal_alerts` under bar_time 14:30:00 and 14:30:41. signal-alerts v55 judges a share's bar while it forms, and in a
bar's first minutes Yahoo's answer can hold no row of the bar but its point at the last price, stamped with that trade's time; v55 took that point for a bar of its own
(inferred from the two rows and the code: Yahoo's answers of those reads were not kept; docs §8.168). stocks-v21 groups the rows by bar_time, so each was the only row
of "its" bar. The owner agreed on 2026-12-22 (「よいです」) to the fix (signal-alerts v56: a share's newest bar is written with its bar's own open) and to a check here that
finds this. (Tokyo had it worse, as production's rows read later that day say: on 2026-12-22, still under v55, 7203.T's 9:00 JST bar was mailed seven times, once a read
from 00:15 to 00:21 UTC, under seven bar_times, and 6758.T's 10:00 bar twice; docs §8.168. stocks-v22 gives such a bar one LINE, `mail_rows` 7.) The pairs and gold are
not concerned: the open of a bar that forms is worked out from the run's clock, by the hour (gold's by Twelve Data's own phase; read
from index.ts `fadeTouchRead`, not counted here).

**What changed.** `stocks-v22` replaces `stocks-v21` on every key that stocks-v21 was sent for (from 20261221); pairs1h-v21 and gold1h-v21, every earlier key and the
rule (its id, the switch, the 45 minutes) are as they were. The rows are taken **by the bar their bar_time falls in** on the share's 1-hour chart (`ot`), not by
bar_time itself (`bt`): Tokyo's bars open on the hour, New York's at half past it, and so in UTC (both markets are a whole number of hours from UTC, in daylight
saving time too): `ot = bt - bt mod 1 h` for a symbol that ends with `.T`, `ot = bt - (bt - 30 min) mod 1 h` for the others (stocks.ts `stockBarOpenOf`). The bar's
length, the window (`closed_at_outside_window`), `dup`, `other_side`, `entries_differ` and `before_touch_rule` go by that bar.

**The answer** (stocks-v21's, and): RUN `sql` 'stocks.sql v22', `bar_opens_utc` 'Tokyo HH:00, New York HH:30'. SUMMARY `bar_times_differ` (bars whose rows have more than
one bar_time) and `bar_time_not_its_open` (rows whose bar_time is not their bar's open), both in `attention` when not 0. LINE: one line a bar, `bar_open_utc` its open;
`why` gains `bar_times_differ` and `bar_time_not_its_open`; `bar_time_not_its_open_rows` and `bar_times_utc` (the rows' bar_times to the second) only on a bar that has
such a row. AMZN's two rows read `check`, why `bar_times_differ;bar_time_not_its_open;dup`, bar_times_utc `14:30:00,14:30:41`. Two follows of one share seen under two
bar_times, one row each, are `bar_times_differ` and `bar_time_not_its_open` without `dup` (user_id is not read, so whose row is whose is not told; `dup` is more rows of
a bar than follows).

**How to read it** (the prompt says so): a bar judged by v56 (New York's from the bar opened 2026-12-22 14:30 UTC, Tokyo's from 2026-12-23) with `bar_times_differ` or
`bar_time_not_its_open` may be the fix not working, `dup` alone a bar mailed twice in another way (or a follower who stopped following after the mail: the follows are
counted when the check runs): both written first in the report, by the values of the bar's own LINE. Tokyo's bars of 2026-12-22 (key 20261222) were still v55's (its last
answer 13:11 UTC, v56's first 13:12 UTC on 2026-12-22, read from the function's own log): such a bar there is v55's same fault, as it seems from the rows, and is written
in the shares' line. Key 20261221 read again has AMZN's bar, known. The run records of a v56 bar are read by a query of their own (step 5: the bar's first 20 minutes, its
hour when a row was seen later): the wrong open shows while Yahoo's answer has no row of the bar yet, as a rule its first minutes (inferred from AMZN's two rows and the
code), and v21's query, for `closed_at_outside_window`, gives the share's newest 20 reads. At 00:16 UTC only the records of New York's bars from 18:30 UTC are left, and an
answer that begins two minutes or more after the bar's open lacks the reads that would show it.

**Files** (built by `src/build22.sh` from `src/header-stocks-v22.part` and `src/stocks-v22.part`, checked by `src/mk22.py`; the prompt by `src/mkprompt22.py` from
prompt-v21): `stocks-v22.min.sql` 10,264 characters, md5 9fb696026d3b79929d136f0f91f08cf0; `stocks-v22.sql` 15,607, 523709ab6a60c15d4877273e2996a4d4;
`routine/prompt-v22.txt` 94,427 characters (172,418 bytes), md5 db6152d77cbfd4c43e82eab796663c91. The md5 of stocks-v22 as the Routine sends it (the two
numbers in, 10,268 characters): key 20261221 598ef9c7e22bea592e35a5c990e6a665, key 20261222 25c77bc89a7e7823c27f4bd9a7c7ba2e.

**The prompt** (prompt-v21 but for: the name stocks-v22 for stocks-v21 at its 27 places and 'stocks.sql v22' at 4; docs §8.168 and README v22 in the list of rules; a v22
rule below v21's; the shares' reading; the shares' seconds from seen to sent, read on key 20261221; step 5's query of a bar mailed twice; the report's shares' line, with
the words for a day without a share's row (prompt-v21 had them up to key 20261220 only); 25 lines for every Tuesday, which writes two days (prompt-v21 gave them to a
Tuesday of two versions only); one line more on key 20261222, v56's first New York day, with the US bars it is said of, and what to write when every US bar was seen late,
no US share was mailed or stocks-v22 gave no answer).
`src/mkprompt22.py` finds each replacement exactly the counted number of times or writes nothing.

**Tests** (2026-12-22, 14:23 UTC, `bash bench/run22.sh 7 5 3 1`, a scratch PostgreSQL 16.15; no production read; made-up prices): all passed.
- the committed files are what `src/build22.sh` makes, byte for byte; the prompt is what `src/mkprompt22.py` makes.
- `bench/prompt22.py`: step 1 is prompt-v21's byte for byte, step 2 (1) prompt-v21's with the name written anew; run for all 23 names on 20 keys (the first and the last of
  each set, and four more: what run22.sh runs): every other name as prompt-v21 (sent with the same md5, or refused alike), stocks-v22 sent on the 6 of them from 20261221,
  stocks-v21 refused; on every key from 20261121 to 20270131 (`--all`, 72 keys, run apart at 14:23 UTC on this prompt) the same, stocks-v22 sent on the 42 from 20261221.
  Five lines added, new words on six (one phrase taken out of one of them, the Tuesday's), the other 268 lines prompt-v21's with the name written anew; the eleven sentences
  the shares' report rests on are there, once each.
- `bench/records22.py`: step 5's two queries, taken out of the prompt, on made-up run records (190 minutes, v55's fault in them or not): v21's shows none of the three
  wrong opens in the table, the new one the bar's wrong open, its one price and both mails' minutes; none on records as v56 makes them; a bar whose first records are gone,
  and one first traded 35 minutes after its open (read with the 60 minutes), as the prompt says; no price in the answers.
- `bench/scen22stocks.py` (57 checks a seed): stocks-v21's scenarios with every row at its bar's open give stocks-v21's answer value for value (t00 to t09), mails that
  did not go out and rows without an entry or a closed_at or with a stop or a target too (t17); AMZN's rows as they were (stocks-v21 on them: two LINEs, both ok), one odd
  row alone, two follows, Tokyo's afternoon bar (12:30:15 JST is the bar stamped 12:00), both sides under two bar_times, the half-hour bars' windows, an early close day
  and daylight saving time (t10 to t16); and rows made at random (60 days a seed: in all 2,215 bars, 2,273 rows not at their bar's open, 1,296 bars with two or more
  bar_times): stocks-v22 on them gives what stocks-v21 gives on the same rows moved to their bar's open, its own fields (and the `check` they make) aside, on every day.
  Eleven changed copies (the markets' opens swapped, half-hour bars, New York on the hour, the exact bar_time, an unsent row left out and others) fail as they must.
- two reviews (workflows): three lenses and a skeptic, then the final prompt and the records by two fresh readers. No fault in the statement; the prompt's faults they
  found (docs §8.168) are corrected in it.

**Install** (the main session): once this folder and docs §8.168 are on main, the Routine's short prompt reads `routine/prompt-v22.txt` with its md5 above. Best before the
run of Wednesday 2026-12-23 00:16 UTC (key 20261222). prompt-v21 still works on every key until then (stocks-v21 stays in the folder): it only calls such rows ok.

**Not tested, limits**: neither the statement nor the prompt had been run against the project's database or through the Routine when this was written (docs §8.168 is
to say when they are). As v21: whether a share's touch happened, and whether one that touched got no mail, cannot be told here (no share's bars are stored); nothing
of the touch rule has been measured. A mail under another rule's id, or a row whose bar_time is exactly another bar's own open, is not told as a second mail of a bar.

## v21. The MACD fade judged while the bar forms: the touch rule (written 2026-12-17, with signal-alerts v55; the switch moved to 2026-12-20 21:00 UTC on 2026-12-18)

One release (PR #326), implemented without measuring first, as CLAUDE.md says for a change of the timeframe of the mails (its record is to be docs §8.167, which
was not on main when this was written). It was to switch at 2026-12-17 21:00 UTC; the release missed that time, and the owner chose the start of the week instead
(2026-12-18: 「いいですよ、月曜からで進めて」): the switch is **2026-12-20 21:00 UTC** (Sunday; 2026-12-21 6:00 JST), the start of GMO day key **20261221**, and v55
is to be released over the weekend while the markets are shut (Saturday 2026-12-19 from 01:30 UTC, or Sunday before 21:00 UTC), so that it is already running
before the switch and judges nothing that opened before it (commit 871feb7; v21.9 says what the move changed here). **It was released late, after the switch:
v54 last answered 2026-12-21 12:08 UTC and v55 first answered 12:09 UTC (read from production by the main session), so key 20261221 is a SWITCH DAY read by
prompt-v20's set and v21's, six statements (v21.11; its reading corrected in v21.12).**
- **signal-alerts v55** (the owner: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」 and
  「金は1時間足で判断して」, 2026-12-17; `FUNCTION_VERSION` "signal-alerts-v55-2026-12-17", unchanged by the move): from the bars that OPEN at or after
  `FADE_TOUCH_FROM_MS` = 1797800400000 (2026-12-20 21:00 UTC; `_shared/macd-fade-touch.ts`) the MACD fade of the five pairs, gold and every share
  is judged WHILE the bar forms. With C = the 599 closed closes before bar n and H (L) = bar n's high (low) so far, rounded as the chart rounds them: a SELL when the
  line computed on [...C, H] is at the pane's top (100%) and the bar before, at its own close (Zp), was not; a BUY the same with L at the bottom; both sides at once:
  no entry (`both`). With H = L = the close it is the close rule bit for bit (`touchEntryAt`, `touchEntryFromState` = `rideLineAt` on the state of the 599 closes).
  The rows: kind `'signal'`; the pairs and gold interval `'1h'` under `macdx_12_26_9_w600_1h_fade100of120_in_v16` (told by their pair), the shares `'1h'` under
  `stockmacd_12_26_9_w600_1h_fade100of120_in_v10` (the follows stay the `'15min'` stockmacd rows); `bar_time` = the bar's open, `closed_at` = the moment the
  touch was SEEN (the run's clock; `fadeSignal` `closeMs: nowMs`), no longer the bar's end, `entry` = the price then. The paths (index.ts `fadeTouchRead`,
  `fadeAtClose`, `fadeStateMade`; stocks.ts `stockTouchOf`): the pairs every minute on GMO's newest 1-hour file (mid high / low, priced at the BID close for a SELL
  and the ASK close for a BUY) and the catch-up 0, 3 and 5 minutes after the close (the final high / low, the closed bar's BID / ASK close); gold every minute on the
  recorded minutes of `public.gold_tick_bars` (Swissquote's mids, priced at r2 of the newest minute's close) from the minute its state is made by the Twelve Data
  loop (minute 1 of the bar), and the catch-up 1 to 30 minutes after the close on Twelve Data's stored bar (`live_chart_fallback` (XAU/USD, `'1h'`), its close);
  the shares every session minute and 30 minutes after each segment, the catch-up while the bar ended at most 45 minutes ago. One side a bar (`mailRide`). Gold's
  `'30min'` fade stopped (v54 judges gold's 30-minute bars to Friday 2026-12-18, key 20261218; the sweep stops at Friday 21:00 UTC); gold's `'1h'` follow row
  was added (the twin of the `'30min'` row, which stays). Nothing of the touch rule has been measured.
- **The week's first bars** (read from the code, index.ts and market-hours.ts; not seen on production): the indicators sweep does nothing while
  `isPossiblyClosed` (Friday from 21:00 UTC, Saturday, Sunday before 22:00 UTC). The pairs' first bar after the switch is the week's first, opened Sunday 22:00
  UTC, its bar before on Friday (its state made at minute 0 from that run's read, `fadeStateMade`; else at the retry minutes 6, 16, ..., 56), caught up at 23:00
  to 23:05. Gold's Twelve Data series has a bar for every hour from Sunday 17:00 UTC (market-hours.ts `SUNDAY_PREOPEN_UTC_HOUR`; the hours before gold's open and
  its daily hour off included); gold trades from Sunday 23:00 UTC (US winter time) and no gold minute is recorded while it is shut (`isPossiblyClosedFor`: the
  weekend window and gold's daily hour off, 17:00 to 18:00 New York, 22:00 UTC in winter). So gold's Sunday 17:00 to 20:00 UTC bars open before the switch and are
  never judged (their catch-up falls in the weekend window); its Sunday 21:00 and 22:00 UTC bars open at and after the switch while gold is shut and are judged only
  by the catch-up after their close (22:01 to 22:30, 23:01 to 23:30), no minute check seeing them; every weekday's 22:00 UTC bar (gold's daily hour off) likewise;
  its first bar of trading, Sunday 23:00 UTC, is the first judged while it forms (its state at 23:01). Tokyo's shares open Monday 00:00 UTC (9:00 JST), New York's
  Monday 14:30 UTC (9:30 ET): the bars of the 2026-12-21 sessions are the shares' first (the code's rule is the bar's open, `stockTouchOf`).

Three statements, used from key 20261221 on (keys up to 20261220 keep prompt-v20's sets byte for byte):
- **`pairs1h-v21.min.sql`** (RUN `sql` `pairs1h.sql v21`): the five pairs recounted by the touch rule on GMO's 1-hour files, every row checked on its own.
- **`gold1h-v21.min.sql`** (RUN `gold1h.sql v21`): gold recounted from the two sources production reads, Twelve Data's stored bar (the catch-up) and the recorded
  minutes (in-bar), every row checked on its own; a phantom bar when the stored row lacks the bar after its newest (every Saturday: the Friday 20:00 bar).
- **`stocks-v21.min.sql`** (RUN `stocks.sql v21`): the shares' rows checked against each other and their window (no recount: no share's bars are stored).
pairs1h-v21 and gold1h-v21 are assembled from parts (`src/assemble.py`): the FRONT, ENGINE and GUARD parts reused (front-pairs-v9, engine-*, guard-pairs,
guard-gold, dayend-*), with counted line edits by `src/mk21.py` (P1-P5 on front-pairs-v9: the merged bar's BID and ASK highs and lows carried to `us` and `paid`,
`hsrc`'s minute `k`; G1-G5 on guard-gold: the stored closed bars are `us0`, `us` holds the phantom too, the minutes in the guard, its note), and new parts:
`syms-pairs1h-v21`, `syms-gold1h-v21`, `front-gold-v21`, `touch-v21` (shared), `ex-pairs-v21`, `ex-gold-v21`, `mails-pairs-v21`, `mails-gold1h-v21`, `back1b-v21`
(shared), `back2-v21` (shared), the headers, `stocks-v21`. The engine needs nothing new: the touch is the recursion's last step evaluated again from the row at
t = 598 (the state e12_p, e26_p, sg_p, ta_p, tb_p; Zp = tp, bp, mp), the arithmetic back1-v9's `tq` and back1-v11's `near_edge` already do, in the same double
operations as `rideLineAt`. `src/build21.sh` builds all six files (it reads parts only, not build.sh's outputs). Every other file of this folder stays byte for
byte but this README (v21.4).

### v21.1 Which statements for which GMO day, the constants, how key 20261221 reads

| GMO day key | pairs | gold | shares |
|---|---|---|---|
| up to 20261220 | as prompt-v20 (20261212 to 20261220: `pairs1h-v18`) | as prompt-v20 (20261212 to 20261220: `gold30-v20`) | as prompt-v20 (`stocks-v20`) |
| **20261221** (the switch day, v21.11: v54 to 12:08 UTC, v55 from 12:09) | `pairs1h-v18` and **`pairs1h-v21`** | `gold30-v20` and **`gold1h-v21`** | `stocks-v20` and **`stocks-v21`** |
| **20261222 and later** (v55) | **`pairs1h-v21`** | **`gold1h-v21`** | **`stocks-v21`** |

Keys 20261218 (Friday, v54's last trading day), 20261219 and 20261220 (the weekend: nothing is judged, the Routine never reads them) keep prompt-v20's sets: the
Routine reads key 20261218 on Saturday 2026-12-19 with prompt-v20 (v21 is installed after the release, before Tuesday 2026-12-22 00:16 UTC) and again on Tuesday
2026-12-22 as 先週金曜 with prompt-v21, whose step 2 sends prompt-v20's set for it (`pairs1h-v18`, `gold30-v20`, `stocks-v20`) beside the v21 set for 前日, key
20261221. v55 never writes a v16 / v10 row for a bar opened before the switch (`fadeAtClose` and `fadeTouchRead` skip such a bar, `before_touch_rule`;
`stockTouchOf` does not judge it, no tag). v54 judges Friday 2026-12-18's bars until the sweep stops at Friday 21:00 UTC (all of key 20261218). A v15 row in key
20261221 can only come from v54 still running after the switch (a release that slipped past it): v21's other rows tell it. No v20 statement is sent from key
20261221.

**The constants** (each written in ONE place, `src/build21.sh`, and in the full `.sql`'s header). **v21.11: V55_FIRST and GOLD_STATE_FIRST are READ now, both
1797854940000 (2026-12-21 12:09 UTC), GOLD_STATE_READ=1; mkprompt21.py's V54_LAST_UTC 2026-12-21 12:08:00, V55_FIRST_UTC 12:09:00, V55_READ True and the
pairs' PAIRS_STATE_FIRST 12-21 12:16 each. The bullets below are as written before the release (the planned values).**
- TOUCH_FROM_MS = `live_ms` of pairs1h-v21 and gold1h-v21 (RUN `go_live_utc`) = `from_ms` of stocks-v21 (RUN `touch_from_utc`) = **1797800400000 (2026-12-20 21:00
  UTC)**, `FADE_TOUCH_FROM_MS` in `_shared/macd-fade-touch.ts`. `src/mk21.py` refuses any other value. stocks-v21 reads the shares' rows by the code's rule: a row
  of a bar opened before it is `before_touch_rule` (scen21stocks t09: Friday's New York 20:30 UTC bar and a bar opened Sunday 20:00 UTC are, a bar opened at 21:00
  is not).
- V55_FIRST_MS = `v55_ms` of pairs1h-v21 and gold1h-v21 (RUN `v55_first_utc`) = **1797643800000 (2026-12-19 01:30 UTC, Saturday): PLANNED, NOT READ from
  production.** It is v55's first answer, a whole minute (the run's clock of v55's first mode "indicators" record in `net._http_response`, version
  `signal-alerts-v55-2026-12-17`; on a weekend that record says `skipped: market_closed`). The main session reads it after the deploy and sets it in
  `src/build21.sh` (`V55_FIRST`) and in `src/mkprompt21.py` (`V55_FIRST_UTC`, with `V54_LAST_UTC` and `V55_READ = True`), then rebuilds (v21.5, install).
  `mk21.py` refuses a value that is not a whole minute from 2026-12-18 21:00 UTC (1797627600000: the markets shut after v54's last trading day; a release before
  it would leave Friday's last bars of key 20261218 judged by neither version) to the end of key 20261221 (1797886799999: a release that slipped past the first v21
  day is not to be installed as it is); `mkprompt21.py` refuses a `V55_FIRST_UTC` that is not build21.sh's `V55_FIRST`. **What it changes:** nothing for a release
  before the switch, as planned: every value up to 2026-12-20 22:00 UTC gives the same lines (bench E1: 12/18 21:00, 12/19 01:30, 12/20 21:00 and 22:00), since no
  bar v55 judges opens or is caught up before 22:00 (the pairs reopen then; gold's first catch-up is at 22:01). The statements' rules are relative to each bar, so
  a release that slipped past the switch is read as it happened (bench E2): a pair's bar is counted when v55 was live before its end (in-bar) or before its
  minute-5 read after the close (the catch-up), else `not_mailable` `before_v55` (the week's first bar, opened 22:00: counted with v55 from 23:05, not from 23:06;
  every value up to 23:05 gives the pairs the same verdicts); gold's Twelve Data bar is caught up when v55 was live before its close + 30 minutes (the Sunday 21:00
  bar: 22:29 counted, 22:30 not); the bar running at v55's first answer is marked `v55_began_in_bar`.
- GOLD_STATE_FIRST_MS = `gst_ms` of gold1h-v21 (RUN `gold_state_first_utc`) = **1797807660000 (2026-12-20 23:01 UTC): PLANNED, NOT READ from production**
  (`GOLD_STATE_READ=0` in `src/build21.sh`). It is the minute gold's minute check first judged a bar (state hit or miss): the run's clock of the first mode
  "indicators" record whose `reads` hold `{ pair XAU/USD, interval 1h, touch true, state hit or miss }`, normally of the bar opened 2026-12-20 23:00 UTC (gold's
  first bar of trading after the switch). gold1h-v21 counts that bar's minutes from it (`s0` of the need rule, v21.2) and every later bar's from minute 1; a bar
  that ended before it is not counted in-bar (`before_v55`). Until it is read it is the plan's minute worked out from V55_FIRST (`gold_state_planned` in `mk21.py`:
  from t = the later of v55's first minute and 2026-12-20 23:00 UTC (`GOLD_OPEN_MS`; no gold minute is recorded while gold is shut), the Twelve Data loop makes the
  state at t when that is minute 1 to 29 of the hour, at minute 1 when it is minute 0, at minute 1 of the next hour when it is minute 52 to 59: 23:01 for a
  release before the switch; mk21.py refuses any other value while `GOLD_STATE_READ` is 0, and the same rule is in `mkprompt21.py`). **For t at minute 30 to 51
  there is no plan** (v21.10): `fadeStateMade` (index.ts), past the Twelve Data loop's window, reads the stored `live_chart_fallback` XAU/USD `'1h'` row at minutes
  31, 41 and 51 and makes the state from it whenever the row was fetched at or after the bar's open (its newest closed bar the one right before). Two other readers
  keep that row fresh: the app's live chart (at most every 30 minutes, `FALLBACK_TTL_MS`, while someone views gold's 1-hour chart) and v54 at minutes 1 to 29 when
  another rule follows that chart. So the state can come EARLIER than minute 1 of the next hour, at the next of minutes 31, 41, 51, or at minute 1 of the next
  hour, and nothing in the code tells which: `gold_state_planned` gives none, and mk21.py and mkprompt21.py refuse `GOLD_STATE_READ` 0 there (it must be read).
  `sim21.ts` and `check21.py` take the plan's minute by default and, where mk21.py has none, minute 1 of the next hour, standing for a read value (the row not
  refreshed after the hour opened). The real minute can be later than the plan's: a failed Twelve Data read (the next instance tries a minute later, a warm one
  waits `TWELVE_RETRY_MS`, 3 minutes), or the state made by the fallback at minutes 31, 41, 51. Once read, any whole minute from the later of V55_FIRST and
  2026-12-20 23:00 UTC to the end of key 20261222 is taken. Bench E5: the planted bar opened 23:00, its minutes at the top in minute 3 and at the bottom in minute
  10, is a SELL `ok` with a state from 23:01, `both` with a state from 23:11 or 23:41, `not_mailable` `before_v55` with one from 12/21 00:00, and reads `missing`
  when the statement takes 23:01 for a state that came at 23:11.

**How key 20261221 reads (the first v21 day).** For a release before the switch nothing of it depends on the release's minute: the pairs' first bars are the
week's first (Sunday 22:00 UTC, the bar before on Friday: the recount's 599 closes run across the weekend, as the chart's do), judged in-bar from their state's
first read and caught up at 23:00 to 23:05; gold's Sunday 21:00 and 22:00 UTC bars are caught up only (LINE `src` `twelve`, `seen` `after_close`; no minute is asked
for them: `hj2` and `inbar_hours_without_minutes` leave gold's shut hours out, and they are never `weekend_window`), its 23:00 bar is the first judged in-bar (from
GOLD_STATE_FIRST); the shares' first bars are Tokyo's 00:00 UTC and New York's 14:30 UTC bars of Monday 2026-12-21. These minutes are worked out from the code;
none was read from production (the prompt says so, v21.5). On a release that slipped past the switch the prompt's first-day sentences say, per instrument, which
bars v55 did not judge (`before_v55`) and from when it judged (`mkprompt21.py`, made from V55_FIRST and GOLD_STATE_FIRST).

### v21.2 The answer

**RUN** (pairs1h-v21, gold1h-v21): `sql`, `rule` (the v16 id), `rule_kind` `touch`, `keys`, `range_utc`, `range_is_one_gmo_day`, `db_now_utc`, `go_live_utc`
(2026-12-20 21:00), `v55_first_utc`, `catch_up_window_s` (pairs 359.999: `closed_at - end` of a catch-up row; gold 1800), `inbar_source` and `catch_up_source`,
`gold_state_first_utc` (gold1h-v21 only: GOLD_STATE_FIRST, v21.1), `lines`, `elapsed_s`, `sql_md5`, `sql_chars`.

**SUMMARY** (pairs1h-v21: five rows; gold1h-v21: one): v18's / v17's fields with these changed or added: `band_bars` = the bars whose line reached an edge
during the bar (the high at the top or the low at the bottom, Zp left apart; gold: by a counted source); `expected_fires` = the bars with an expectation, counted
or not (a bar reaching both sides counts once); **`both_bars`**; `not_mailable_why` (`before_go_live`, `before_v55`, `last_minute`, `no_state`, `no_subscription`,
`twelve_daily_cap`, `weekend_no_catch_up`, `weekend_window`, with their counts, the non-zero ones in alphabetical order); **`both_unmailed`**; `unchecked_why`
(`weekend_last_bar`, `no_window`, `no_minutes`); `entry_differs` = after-close ROWS whose entry is not the close's price; **`entry_outside_bar`** (in-bar rows
priced outside the bar's range); **`entry_unchecked`** (rows with no range to check); **`closed_at_outside_window`**; **`rows_in_bar`**, **`rows_after_close`**;
**`seen_min_s`**, **`seen_max_s`** (`closed_at - bar_time`); `lag_min_s`, `lag_max_s` = `sent_at - closed_at`, now "seen to sent"; gold's
**`rows_not_by_their_source`**. `attention` (-> CHECK): missing, extra, unchecked, not_sent_rows, dup, entry_differs, entry_outside_bar, closed_at_outside_window,
other_side, stop_or_target, rows_not_by_their_source, bad_mantissas (closes, and highs / lows), bars_without_600_window, last_day_bar_not_at_day_end,
day_hours_missing, bars_off_the_hour (a stored bar not on the UTC hour, which the minutes' grid assumes) and the guard's warnings (other_macdx_1h_rule_rows,
no_subscription_row, history_files_missing, judgeable_hours_without_a_bar, ...). Not attention: both_bars, both_unmailed, rows_after_close, entry_unchecked.
Gold's `guard` adds `minutes_in_day`, `hours_with_minutes`, `inbar_hours_without_minutes` (judgeable in-bar hours with no recorded minute: `hj2`, the hours whose open is outside the weekend window and outside gold's daily hour off, 17:00 New York, Sunday's 22:00 UTC bar included: no minute is recorded while gold is shut) and `phantom_bar_utc`;
its note says how v55 read the bars. `other_macdx_1h_rule_rows` (name kept): the instrument's macdx rows of any interval but `'1h'` under the v16 id (a v15
row of v54's close rule, gold's `'30min'` or `'15min'` rows, a 96% id's): a finding on every key from 20261221.

**LINE** (one per expectation and per side mailed; `json_strip_nulls`): mail_rows, mail_status, lag_min_s, lag_max_s, entry, entry_max, `paid` (the price an
after-close row must carry: a pair's BID close for a SELL, ASK close for a BUY; gold's stored close; none on a BOTH line), close, entry_diff_ticks (the after-close
row farthest from paid), **seen** (`in_bar`, `after_close`, `in_bar,after_close`), **seen_min_s**, **seen_max_s**, **high** / **low** (pairs: the rounded mid
high / low), **high_twelve** / **low_twelve** / **high_ticks** / **low_ticks** (gold: the stored bar's and the minutes' at the bar's last recorded minute),
macd, top (SELL), bottom (BUY; both on a BOTH line), mark (= the edge, 100%), mark_dist_ticks, band_before (Zp at that edge), near_edge (two ticks either way of
the high / low change the touch; gold: either source's), **both**, **src** (`gmo`; gold `twelve`, `ticks` or `twelve,ticks`: which sources reach that side),
**k_first** / **k_other** (gold: the first recorded minute whose running high / low reaches that side / the other side), **phantom**, **v55_began_in_bar**,
other_side, stop_or_target_rows, entry_outside_bar_rows, closed_at_outside_window_rows, entry_unchecked_rows, rows_not_by_their_source, why.

**The verdicts.** The lines are of three kinds (a FULL JOIN cannot take "the side or BOTH"): (1) the rows of a side the recount accepts, one line a side
mailed; (2) a bar with an expectation and no row of a side it accepts, one line with the expectation's side (SELL, BUY or BOTH); (3) the rows of a side it does
not accept. Per bar the recount works out A = the sides production could mail (the touch, with Zp; counted when v55 could still see the bar) and A_all = the sides
any source reaches, counted or not:
- **the pairs** (one source, GMO's mid high and low, read by both paths): counted when the bar opens outside the weekend window and v55 was live before its end
  (in-bar), or closes outside it and v55 was live before the minute-5 read after the close (the catch-up). A single-side touch the catch-up reads must have a row
  (`missing` otherwise); both sides: `both` when no row (either side or no row is right); the bar opened Friday 20:00 UTC (in-bar only, no catch-up after 21:00):
  a single-side touch without a row is `unchecked` `weekend_last_bar` (whether the high / low got there before the bar's last read cannot be told from 1-hour
  files); not counted: `not_mailable` `weekend_window` / `before_v55`.
- **gold** (two sources): St = the stored bar's sides when its catch-up ran (the close outside the weekend window, the bar in the stored row, v55 live before
  the end + 30 minutes); Sk = the minutes' sides when the in-bar path ran (the open outside the weekend window, recorded minutes, the bar before in the stored row,
  gold's minute check judging before the bar's end: GOLD_STATE_FIRST before it); A = St ∪ Sk (a bar with no recorded minute, gold's Sunday 21:00 and 22:00 UTC
  bars and every weekday's 22:00 UTC bar, gold's daily hour off, has no Sk: its catch-up alone counts, and it is never `weekend_window`). A row must be there
  when St holds exactly one side, or when the
  minutes reach side S at minute k_S early enough that no read could see the other side with it: vS = max(k_S + 1, s) <= 59 and (k_S' none or vS < max(k_S',
  s)), s = the first minute with the state (1, or GOLD_STATE_FIRST's minute in the bar it falls in, v21.1): the read at minute vS sees minutes 0..k_S whole, and
  S' can be seen from the read at its own minute at the earliest. Otherwise one read may have seen both (no mail)
  or S' first. `both` when A holds both sides and no row; `not_mailable` `last_minute` for a side only the minutes reach, first in
  minute 59; A empty: `not_mailable` with the uncounted sources' reasons (twelve: `weekend_window`, `weekend_no_catch_up`, `before_v55`; ticks: `weekend_window`,
  `no_state`, `before_v55` = the bar ended before GOLD_STATE_FIRST). A row on a side of A_all but not of A is `ok` with "mailed although <reasons>". Two
  assumptions, neither measured: (1) the state from minute 1 (from GOLD_STATE_FIRST in its bar): a state made later within an hour (a failed Twelve Data read,
  the fallback at minutes 31, 41, 51) can turn "S, then S' some minutes later" into "both at once"; (2) S' is seen no earlier than the read whose clock is in
  its minute, while the row checks below allow a read of the minutes in the minute after the clock's (index.ts reads the minutes after the Twelve Data and GMO
  loops, within the run's budget): such a late read can see both at a gap of 2 (k_S' = k_S + 2). In both cases the line reads `missing` though production
  followed its rule. The LINE gives k_first and k_other; the prompt adds to every gold `missing` line with k_other that possibility, worded as not checked, and
  its step 5 reads it as 「決まりどおりの可能性」 when the bar's minute records show both seen at once or no state. `need` itself is kept (moving S' to the minute
  before would turn real misses at a gap of 2 into `both`). Not measured how often.
- `extra`: rows of a side outside A_all, the why from the numbers (the OPPOSITE entry; the bar before closed at that edge; no top / bottom band; the high / low
  does not put the line at the edge); `unchecked` `no_window` (no window: not in the data or fewer than 600 bars before it) and, gold, `no_minutes` (in-bar rows on
  a bar with no recorded minute, on a side the stored bar does not reach); `not_sent`, `dup` as before.

**Every row checked on its own** (one bar's rows may be written at different moments: a follower left by a failed lookup is mailed by a later read):
`in_bar` = seen_s < 3600; closed_at outside the window = before the bar's open, after the catch-up's window (pairs: the close + 359.999 s, the minute-5 run's clock
being before minute 6; gold: the close + 1800 s, freshFor inclusive), gold's within the first minute after the close (the loop judges from 60 s after it,
`twelveCloseDue`), or in the weekend window (no sweep runs then). The price: a pair's in-bar row inside the stored bar's BID (SELL) or ASK (BUY) low..high as
given; a pair's after-close row the BID / ASK close in ticks (0); gold's in-bar row inside the minutes' rounded running low..high at the newest recorded minute
at or before the row's minute + 1 (the run reads the minutes after its clock, within its 90-second budget; a read in the minute after the clock's is allowed,
a later one is not covered); gold's after-close row the stored close in cents (0). Gold's source: an in-bar row whose side the minutes had not reached by the row's
minute + 1, or an after-close row whose side the stored bar does not reach, is `rows_not_by_their_source` (not told where it cannot be: no window, no recorded
minute, the phantom). An in-bar gold entry is not held against Twelve Data's bar (another feed whose difference from Swissquote's has not been measured). Each of
these is a finding to be read as "原因不明（保存された値と、本番が読んだ時の値の違いの可能性）", never guessed further.

**stocks-v21**: written from stocks-v20's text without the chart map, the switch and `created_at` (every row of a v21 key is v55's). Rows of the v10 id (any
interval: a row not on `'1h'` is `interval_not_its_chart`), bar in the range; per row `seen_s` and the bar's end on '1h' (`stockBarEnd`: Tokyo's 11:00 and
15:00 bars 30 minutes, New York's 15:30 bar 30 minutes, every other 60; and the 12:30 bar on the four `US_EARLY_CLOSES` dates 30 minutes: production takes
Yahoo's session end in `stockBarEnd`, the list is `stockTouchDue`'s, used here as its stand-in); `closed_at_outside_window` = not 0 <= seen_s <= end + 2700
(`STOCK_FRESH_MS`). The 45 minutes bound the catch-up only (`stockBarFresh`): `stockTouchOf` keeps a bar forming while Yahoo's last price stays inside it, so a
share with no trade since before the bar's end (a halt; a limit lock into Tokyo's lunch break) can be judged in-bar, or a follower left by a failed lookup be
mailed, later than the end + 45 minutes (up to 6 hours, `noSession`); such a row is told as `closed_at_outside_window` all the same, and the prompt says to read
that share's `market_time` and `forming` in the run records (mode "stocks", a step 5 query) before calling it production's fault; `entries_differ` = rows of one bar at the SAME moment with different prices, or a null entry (a follower mailed at a
later read has another price: right); `before_touch_rule` = a row of a bar opened before the switch, 2026-12-20 21:00 UTC (impossible in a v21 key); other stockmacd ids = other rows.
SUMMARY: chart `1h`, bars, buy_bars, sell_bars, mail_rows, not_sent_rows, duplicates, other_side, entries_differ, stop_or_target, interval_not_its_chart,
closed_at_outside_window, before_touch_rule, rows_in_bar, rows_after_end (Tokyo's in-bar touches can be seen after the bar's end, Yahoo being about 15 minutes
late: not a finding), seen_min_s, seen_max_s, lag_min_s, lag_max_s, subscriptions, other_stockmacd_rows, attention. LINE per bar ok / check with seen and
moments. RUN: `sql` `stocks.sql v21`, `rule` (v10), `rule_kind` touch, `touch_from_utc` 2026-12-20 21:00, `window_after_end_s` 2700, `us_early_closes`, keys,
range, `recounted` false, the follows' counts, lines, elapsed_s, sql_md5, sql_chars. Not checkable here: whether a share's touch happened, whether it was seen
at the first read after it, whether a share that touched got no mail.

### v21.3 How v21 was tested (2026-12-18, the local bench: PostgreSQL 16.15, Deno 2.9.6; production's own code as it is on the branch, signal-alerts v55 with the moved switch, 871feb7)

(**v21.11: run again on 2026-12-21 with the values read from production, 12:09 UTC, and the switch day: its numbers, in v21.11, replace the ones below where they differ.**) `bench/run21.sh` (`MC_PSQL` as the other benches; it drops and creates the databases mc21p, mc21g, mc21s and mc21v, and since v21.11 mc21x), run with seeds 7, 5, 3 and 1 on a scratch
cluster: exit 0, "all passed" (2026-12-18 15:04:26 to 15:24:43 UTC, after v21.10's fixes, on the files as they are now; every number below is that run's. The
run before v21.10, 13:31:01 to 13:49:13 UTC, gave the same numbers for everything both runs had; the run before that, 13:04 to 13:29 UTC, failed only s16, whose
expected count did not include a second bar of the capped day, and the Tuesday check covered key 20261218 alone; both were corrected and the whole bench run
again). The bench files (v21.9 says what the move changed in them): `gen21.py` (the five pairs' GMO 1-hour files made of
minutes: each hour 60 minutes of BID prices, ASK = BID + 2 to 5 ticks field by field; the data run to Friday 2027-02-26), `gen_gold21.py` (gen_gold.py's walk
unchanged: the same random numbers, so the same Twelve Data bars up to its end, continued to 2027-02-26; plus Twelve Data's flat Sunday 17:00 to 21:00 UTC bars;
no minute recorded in gold's daily hour off, Sunday's 22:00 UTC bar included), both with `--plant` (made-up planted bars, applied after the walk: a minute's high
pushed up or its low down, or Twelve Data's bar's, 8% or 25%, so that the line reaches an edge at a known minute or in one feed only: the pairs' week-open bar,
gold's Sunday bars of the switch, both sides in one bar or a minute apart, the last minute, minute 58, Friday's last bar, a Twelve-Data-only touch); `sim21.ts`
(production's own `touchEntryAt`, `touchEntryFromState`, `fadeStateOf`, `FADE_TOUCH_FROM_MS`, `rideLineAt`, `atShare`, `FADE_SHARE`, `ridePaidAt`,
`isPossiblyClosed`, played minute by minute: the pairs' state from minute 0 (now and then 3, 5, 6 or never, a failed hour), on a release after the switch from
the reads at 0, 3, 5 or the retry minutes 6, 16, ... 56; each read sees minutes 0..k-1 whole and minute k's first price, or one read in five all of minute k (a run
late in its minute); the catch-up at minute 0, 3 or 5 after the close; gold's state at minute 1 (from GOLD_STATE_FIRST, its third argument, by default the plan's
minute from V55_FIRST), its catch-up at minute 1 on Twelve Data's bar; one side a bar; it works out the LINEs README v21.2's rules give, on its own, and stops with
MODEL VIOLATION if a row production wrote is on a side the rules do not accept or a touch the rules say must be mailed has no row: none on any seed or V55_FIRST),
`check21.py`, `scen21.py`, `teeth21.py`, `scen21stocks.py`, `structure21.py`, `prompt21.py`; and, for the Tuesday 先週金曜, v20's bench files `sim11.ts` and
`check11.py`, unchanged. The timing of the simulation (reads at second 1.5 or 50, a minute's first price as its open) is a model, not measured on production.
- `structure21.py`: problems 0 (ASCII, the .min.sql = the .sql stripped, the markers, no `;`, the Routine's own check of step 2 (1) with the regular expression
  taken from prompt-v21 itself, the ids and the constants counted, fx2's weekend window and hj2's hour off counted, each mk21 edit present, nothing of v54 or older
  and not the first switch's constant on a code line); mk21.py's refusals of GOLD_STATE_FIRST 13 of 13 as expected (v21.10). Characters (.min.sql / .sql):
  pairs1h-v21 36,810 / 62,091; gold1h-v21 39,864 / 70,761; stocks-v21 9,223 / 14,313.
- **The prompt** (`prompt21.py`): `src/mkprompt21.py routine/prompt-v20.txt` makes `routine/prompt-v21.txt` byte for byte; mkprompt21.py on copies with other
  values: 8 of 8 as expected (v21.5); then v21.5 (600 of 600 outcomes as prompt-v20 up to key 20261220, the new names refused 90 times there and sent 33 times
  from key 20261221; Tuesday 2026-12-22: key 20261221 the v21 set, key 20261218 the v20 set; DIFFS 0).
- **Every key, DIFFS 0 on each seed** (seeds 7 / 5 / 3 / 1), 59 keys each (20261221 to 20270226, the Saturday keys too; the Sunday keys are not run, the Routine
  never reads them):
  pairs1h-v21 204 / 195 / 188 / 190 lines (ok 202 / 188 / 185 / 187, both 1 / 1 / 1 / 1, not_mailable 0 / 5 / 1 / 1 (weekend_window: Friday 21:00 bars),
  unchecked 1 / 1 / 1 / 1 (weekend_last_bar: the planted Friday 2026-12-25 20:00 touch in its last minute, EUR/JPY); ok lines seen in-bar 180 / 171 / 180 / 174 and
  after the close 22 / 17 / 5 / 13; near_edge true 9 / 2 / 1 / 6); SUMMARY 249 OK, 1 CHECK `unchecked=1` and 45 CHECK `last_day_bar_not_at_day_end` (the Saturday
  keys: the bench's files hold the Friday 21:00 bar; the Routine reads no Saturday key) on each seed.
  gold1h-v21 58 / 36 / 35 / 50 lines (ok 55 / 33 / 33 / 48, both 2 / 1 / 1 / 1, not_mailable 1 / 2 / 1 / 1 (last_minute, weekend_no_catch_up); ok lines seen
  in-bar 45 / 30 / 28 / 41 and after the close 10 / 3 / 5 / 7); SUMMARY 50 OK and 9 NO_DATA (the Saturday keys: no bar) on each seed.
- **Key 20261221** (the first v21 day; V55_FIRST the planned 12/19 01:30, GOLD_STATE_FIRST 12/20 23:01): the pairs 7 / 5 / 7 / 8 lines, all ok, SUMMARY 5 OK (the
  week-open bar opened Sunday 22:00 UTC after Friday's bars among them: seed 7 USD/JPY SELL and EUR/JPY SELL after the close, AUD/USD BUY in-bar); gold 3 lines on
  each seed: the Sunday 21:00 bar SELL ok after the close on Twelve Data's bar (`src` twelve), the Sunday 22:00 bar `both` (Twelve Data's bar on both sides, no
  mail), the 23:00 bar SELL ok in-bar on the minutes (k_first 3, k_other 10); SUMMARY OK.
- **E1, E2: the release's first minute** (seeds 7 and 5; the simulation and the statement both with V55_FIRST at 12/18 21:00, 12/19 01:30, 12/20 21:00, 22:00,
  22:24, 22:29, 22:30, 23:05, 23:06, 23:24, 23:30 and 12/21 01:24 UTC, and gold with 23:35 and a read GOLD_STATE_FIRST 23:41; key 20261221; 56 runs with E5,
  DIFFS 0 each; RUN's v55_first_utc and gold_state_first_utc checked as run): the pairs' lines the same for every value up
  to 23:05 (7 and 5 lines); with 23:06 and later the week-open bar's lines are `not_mailable` `before_v55` (seed 7: three, seed 5: two). Gold's lines the same for
  every value up to 22:00; its Sunday 21:00 bar SELL ok with 22:29, `not_mailable` with 22:30; its Sunday 22:00 bar `both` up to 23:24, `not_mailable` with 23:30;
  its 23:00 bar SELL ok up to 23:05 (the plan's GOLD_STATE_FIRST the same minute: s = 5, the top in minute 3 seen alone at minute 5), `both` with 23:24 (s = 24: one
  read sees both), `not_mailable` with 23:30 and 12/21 01:24 (GOLD_STATE_FIRST 00:01 and 01:24: the bar ended before it; for 23:30 mk21.py has no plan, v21.1,
  and 00:01 stands for a read value, the stored row not refreshed after 23:00). V55_FIRST 23:35 with a read GOLD_STATE_FIRST 23:41 (the fallback at minute 41 from
  a row refreshed after 23:00, earlier than the next hour): the 23:00 bar `both` (the first read sees both sides), the Sunday 21:00 and 22:00 bars `not_mailable`
  (their catch-up over before 23:35).
- **E5: gold's first in-bar minute apart from V55_FIRST** (seeds 7 and 5, V55_FIRST the planned 12/19 01:30): GOLD_STATE_FIRST 23:11 (a state made 10 minutes
  late) and 23:41 (the fallback at minute 41): the 23:00 bar `both`; 12/21 00:00: `not_mailable` `before_v55`; DIFFS 0 each.
- **The bounds' teeth** (each must give a difference; seeds 7 / 5): each '<' made '<=': the pairs' catch-up at 23:06 DIFFS 6 / 4; gold's in-bar bound
  (`y.gst_ms < x.ot + 3600000`) with GOLD_STATE_FIRST 12/21 00:00 DIFFS 2 / 2; gold's catch-up at 22:30 DIFFS 2 / 2; the first build's 30-minute bound on the
  state minute (`y.gst_ms < x.ot + 1800000`) with 23:41 DIFFS 2 / 2; the statement run with the plan's 23:01 on the rows of a state from 23:11 (`missing` where the
  right answer is `both`) DIFFS 2 / 2.
- **Rows changed on purpose** (`scen21.py`, seed 7, keys 20261221 to 20270103; each in a transaction rolled back): **47 of 47 passed**: s1 a row deleted ->
  missing (EUR/JPY's week-open bar); s2 a pair's catch-up row at the close + 330 s and + 359.999 s ok, + 360 s closed_at_outside_window (teeth: catch_s 300 tells
  the 330 s row); s4 a Friday 20:00 row moved to Friday 21:00:30 -> closed_at_outside_window; s5 an in-bar SELL entry a tick above the BID high -> entry_outside_bar,
  at the BID high -> none; s6 a catch-up entry a tick off the close -> entry_diff_ticks 1, entry_differs 1; s7 a row of the other side on a mailed bar -> the mailed
  side ok, the other side extra ("recount has the OPPOSITE entry"), other_side on both; s8 a row on a bar with no touch -> extra (why from the numbers); s9 a v15
  '1h' row (USD/JPY) and a gold '30min' v15 row on key 20261221 -> other_macdx_1h_rows 1 each; s11 a both bar mailed on both sides -> two ok lines, both,
  other_side; s13 a stop -> stop_or_target_rows; s14 status failed -> not_sent; s15 a third follower's row two minutes later (and its follow) -> ok, seen in_bar,
  seen_min_s and seen_max_s 120 s apart, no why; s3 gold's catch-up row (the Sunday 21:00 bar) at the close + 1800 s ok, + 1801 s and + 59 s
  closed_at_outside_window, + 60 s ok (teeth: '>=' tells the + 1800 s row); s10 a gold in-bar row two minutes before the minutes reach the edge ->
  rows_not_by_their_source; s12 an hour's minutes deleted -> unchecked no_minutes, inbar_hours_without_minutes 1; s16 a day at Twelve Data's cap: the mail ok
  "mailed although twelve_daily_cap", with its rows deleted not_mailable twelve_daily_cap (2: the day's Sunday 22:00 both bar reads it too); E4 (the planted bars of
  2026-12-22): a touch in minute 59 only -> not_mailable last_minute (teeth: `<= 60` makes it missing); first in minute 58, its rows deleted -> missing (teeth: `<=
  58` makes it last_minute); both sides a minute apart (minutes 20 and 21), the rows deleted -> both (teeth: the other side's minute + 1 in place of + 2 makes it
  missing); E3 the stored row cut at Friday 20:01:05 UTC (2026-12-25 and 2027-01-08, as Saturday finds it): SUMMARY not STALE_ROW, phantom_bar_utc set, every other
  line the same as with the whole row, and the Friday 20:00 bar's line recounted on the minutes with phantom true (teeth: without the phantom that line is
  unchecked); **s17** gold's Sunday bars of the switch: the 21:00 bar ok on Twelve Data's bar (`src` twelve, after the close, not weekend_window), the 22:00 bar
  `both`, no minute asked for them (inbar_hours_without_minutes 0; teeth: with gold's hour off in hj2 it is 1), the 21:00 bar's row at the close + 30 s, + 1801 s and
  at 21:30 (in the bar, the weekend window) closed_at_outside_window, at + 60 s and + 1800 s not, its rows deleted -> missing; **s18** the pairs' week-open bar
  (USD/JPY, Sunday 22:00 after Friday) ok, its rows deleted -> missing.
- **The teeth** (seed 7, keys 20261221 to 20270101): changed copies of the statements must give differences: the pairs with the close in place of the high and low
  DIFFS 85; Zp ignored, pairs 34 and gold 6; both read as missing, pairs 2 and gold 4; gold without the minutes 55; gold without Twelve Data's bar 28; syms'
  V55_FIRST a minute later than build21.sh's (12/19 01:31), pairs and gold, DIFFS 10 each, and GOLD_STATE_FIRST a minute later (23:02) DIFFS 10, one RUN
  difference a key (v21.10: `RUN v55_first_utc` / `RUN gold_state_first_utc`, the lines unchanged). The
  statements sent before, on v55's rows (keys 20261221 to 20270103, weekdays): pairs1h-v18 counts every v16 row as other_macdx_1h_rule_rows (54 of 54) and shows
  28 close-rule entries missing; gold1h-v17 13 of 13 and 3 missing; gold30-v20 13 of 13 (NO_DATA: no '30min' stored row); stocks-v20 on the shares' v10 rows
  (scen21stocks t00): every row another id's, no LINE. These are the findings v21 removes.
- **Tuesday 2026-12-22's 先週金曜** (seed 7): v54's close rule played by `sim11.ts` (`MC_RULE` the 1-hour v15 id) on the same pairs data, database mc21v:
  pairs1h-v18, the statement step 2 sends for key 20261218, DIFFS 0 on v54's last week, keys 20261214 to 20261218 (7 lines: 6 ok, 1 not_mailable; key 20261218
  alone: 1 line, DIFFS 0); pairs1h-v21 on the same keys (step 2 does not send it there): 11 lines, every one `not_mailable` `before_go_live`, and
  other_macdx_1h_rule_rows 7 of the 7 v15 rows.
- **The shares** (`scen21stocks.py`, database mc21s): **21 of 21 passed**: t00 rows in the bar and after its end (Tokyo's first bar after the switch, 12/21 00:00
  UTC, and 10:00 JST; New York's first, 14:30 UTC, and its 12:30 and 15:30 bars; two follows) all ok, RUN `stocks.sql v21`, touch_from_utc 2026-12-20 21:00,
  window_after_end_s 2700; t01 Tokyo's 10:00 bar at its end + 2700 s ok, + 2701 s closed_at_outside_window (teeth: 1800 in place of 2700 tells the 2700 s row); t02
  Tokyo's 11:00 bar (30 minutes) 12:15:00 JST ok, 12:15:01 told; t03 New York's 15:30 bar (30 minutes) 16:45:00 ET ok, 16:45:01 told; t04 the 12:30 bar of
  2026-12-24 (an early close) 13:45:00 ET ok, 13:45:01 told, and of 2026-12-21 13:45:01 ok; t05 two follows at two moments with two prices ok (moments 2), one moment
  with two prices entries_differ; t06 a v9 row on key 20261221 other_stockmacd_rule_rows=1; t07 a '15min' v10 row interval_not_its_chart; t08 closed_at before the
  bar's open closed_at_outside_window; **t09** the switch is the bar's open: a v10 row of Friday 2026-12-18's New York 20:30 UTC bar (key 20261218) and of a bar
  opened 2026-12-20 20:00 UTC before_touch_rule, of a bar opened 21:00 UTC not (teeth: '<=' for '<' tells it).
- Not run: the statements on the production database, v55's real rows, the real V55_FIRST, other seeds, the Routine's whole prompt end to end (v21.7).

### v21.4 Files and md5

**Files** (characters as Python counts them, the same as `wc -m` with `LC_ALL=C.UTF-8`; md5 of the bytes), **as built on 2026-12-21 with the READ V55_FIRST and
GOLD_STATE_FIRST, both 2026-12-21 12:09 UTC (`GOLD_STATE_READ=1`; v21.11)**, for the switch 2026-12-20 21:00 UTC: `pairs1h-v21.min.sql` 36,810,
2c1c67f4323b1d1316ebe0d370847fe2; `pairs1h-v21.sql` 62,091, 26178407075878f8cbb04d47b5328800; `gold1h-v21.min.sql` 39,864, 7ac0b4c7722fcc9a72475f5dcc573aaa;
`gold1h-v21.sql` 70,761, 6a58ff25b134e79d81bba15e63765ca4; `stocks-v21.min.sql` 9,223, 3808f31f31e0a11a1e1f4c4a732ffeeb; `stocks-v21.sql` 14,313,
e171ac4bc16e48fb83df1642ba555603; `routine/prompt-v21.txt` 90,537 characters (164,719 bytes), d76b0e5c3a74ae85f278debe19996071 (with v21.11's switch day as
corrected in v21.12; v21.11's own build, 89,248 characters, 162,024 bytes, 694423b1660839e20683ec8975798d64, is replaced and not used; the statements did not change
in v21.12).
Filled by step 2 (1) (the file with its last newline, as the Routine sends it): for key 20261221, the switch day, the six statements: pairs1h-v21 36,814
characters, 2810235401ef3a9597287af3ee6eb51b; gold1h-v21 39,868, 1b69b948e302530ff6bd5c17e601050a; stocks-v21 9,227, 8b263cb31a823ed4d77ff2b4aed9f72f;
pairs1h-v18 26,717, 6cbc852148357449d09ebeba0b086928; gold30-v20 24,787, a512b2094b81295148ad05a569fe9a21; stocks-v20 9,842, 17052c6ce16e14f36379e9697e26263a (the v20
files byte for byte prompt-v20's: `pairs1h-v18.min.sql` 26,713, cfa6fcd4bf4f14d5ebfb8c8b17ac00e9; `gold30-v20.min.sql` 24,783, 6e1acbaae791b9e7bc6e2f4de54ea711;
`stocks-v20.min.sql` 9,838, 337a48b624665081193cffdcda3623d5, as v20.4); for key 20261222: pairs1h-v21 2f0545ead540628206b8581cbe7d3309, gold1h-v21
469efbffd0be4ae3b5ccfc5c3a2d916d, stocks-v21 10d9e90014b6780439f80251a61724f8 (36,814, 39,868 and 9,227 characters). Only the constants changed in the statements
(the same lengths: a 13-digit number for a 13-digit number); stocks-v21 holds neither and is byte for byte as before. Two builds in a row give the same bytes.
The builds before the values were read (PLANNED V55_FIRST 2026-12-19 01:30 UTC and GOLD_STATE_FIRST 2026-12-20 23:01 UTC, `GOLD_STATE_READ=0`), replaced and not
used: `pairs1h-v21.min.sql` 6e3c969c06ab735f091e5dbf57f96edc; `pairs1h-v21.sql` 8afb5ee4db59e403de17912c79c99d98; `gold1h-v21.min.sql`
526fb48f958b2b044877bde6b07c07f6; `gold1h-v21.sql` 72c846c565f6526fc20922cb36dc69e7; `routine/prompt-v21.txt` 80,913 characters, 0c0f475c36b8e3e966728fb3cf51348d.
(The builds for the first switch, 2026-12-17: v21.8's and the first, are replaced too.)
New: `src/build21.sh`, `src/mk21.py`, `src/mkprompt21.py`, the parts `src/syms-pairs1h-v21.part`, `src/syms-gold1h-v21.part`, `src/front-gold-v21.part`,
`src/touch-v21.part`, `src/ex-pairs-v21.part`, `src/ex-gold-v21.part`, `src/mails-pairs-v21.part`, `src/mails-gold1h-v21.part`, `src/back1b-v21.part`,
`src/back2-v21.part`, `src/header-pairs1h-v21.part`, `src/header-gold1h-v21.part`, `src/header-stocks-v21.part`, `src/stocks-v21.part`; `bench/gen21.py`,
`bench/gen_gold21.py`, `bench/sim21.ts`, `bench/check21.py`, `bench/scen21.py`, `bench/teeth21.py`, `bench/scen21stocks.py`, `bench/structure21.py`,
`bench/prompt21.py`, `bench/run21.sh`, `bench/switch21.py` (v21.11); `routine/prompt-v21.txt`. Every other file of this folder but this README: byte for byte as before (the md5 of the folder's
files taken before the move's work, 2026-12-18, and after it: all equal but the v21 files above and this README; `git status` lists the new files and this
README, `git diff --stat` this README only).

### v21.5 How the Routine sends it, and the install

`routine/prompt-v21.txt` is prompt-v20 made v21's by `src/mkprompt21.py` (`python3 -I src/mkprompt21.py routine/prompt-v20.txt routine/prompt-v21.txt` in this
folder; each replacement found exactly as often as expected, else nothing is written; not part of build21.sh). Its constants (at the top of mkprompt21.py):
`V54_LAST_UTC` and `V55_FIRST_UTC` (PLANNED 2026-12-19 01:29:00 and 01:30:00 UTC, `V55_READ = False`: the prompt then says 「どちらも予定の時刻で、本番からはまだ
読んでいない」; the main session sets the read values and `V55_READ = True`), `PAIRS_STATE_FIRST` (None until read; then each pair's first in-bar judgment after
the switch, normally of the week's first bar opened 2026-12-20 22:00 UTC, "MM-DD HH:MM" or None: words only), `DOCS` = `§8.167`; it also reads `GOLD_STATE_FIRST`
and `GOLD_STATE_READ` from `src/build21.sh` (and, while GOLD_STATE_READ is 0, refuses a GOLD_STATE_FIRST that is not the plan's minute, and any at all where there
is no plan: gold's first minute at minute 30 to 51 of an hour, v21.1). The changes:
- the opening sentence (v21: the touch rule from 2026-12-20 21:00 UTC, 12/21 6:00 JST, the start of the week; the ids; gold on 1 hour only; key 20261221 the first
  day) and a v21 rule first in the list of rules (the owner's two sentences, not measured; why the switch is the week's start, the owner's 2026-12-18 answer; v54's
  last and v55's first answer; the rule in plain words; the follows: the pairs' `'1h'` macdx rows as before, gold's `'1h'` macdx row added for v55 (the twin of its
  `'30min'` row), the shares' `'15min'` stockmacd rows as before; the rows' bar_time / closed_at / entry; the paths; the weekend; gold's hours with no minute, caught up only;
  the first day, its sentences made from the values (v21.1, v21.9); gold's 30-minute chart stopped, v54 judging to Friday 2026-12-18; the statements;
  「足の途中で届いた時点で送る形は、何も測っていない」), docs §8.167 and README v21 in the list;
- the v20 sends and readings bounded at key 20261220 (「日の鍵 20261212〜20261220 は pairs1h-v18・gold30-v20・stocks-v20」, the readings' headers 「…から 20261220
  まで」, step 3, step 6's examples, gold line, other-rows lines, shares line and fixed sentences), and one sentence at the head of the readings: from key 20261221
  the v21 reading comes first (the older readings' 「から」「以後」 mean up to key 20261220);
- a new reading 「足の途中の判定（日の鍵 20261221 から。v21）の読み方」: the answer's new fields, `both`, `unchecked` `weekend_last_bar`, the not_mailable reasons
  (`before_v55` only in the first bars of key 20261221: a release that slipped past the switch, or gold's first in-bar judgment, RUN `gold_state_first_utc`, at
  or after 12/21 00:00 UTC; the keys it names are made from GOLD_STATE_FIRST, key 20261222 too only when a read one leaves a bar of it before it), the row checks
  (each a finding, cause not guessed), missing / extra, gold's two sources, the
  phantom bar and the hours with no minute (`inbar_hours_without_minutes` leaves gold's shut hours out), the first day (gold's Sunday 21:00 and 22:00 UTC bars:
  `src` twelve, `seen` after_close, never weekend_window), other rows, subscriptions and lag, STALE_ROW, and the shares (stocks-v21);
- step 2 (1): `pairs1h-v21`, `gold1h-v21` and `stocks-v21` first in NAMES; `V23_FROM = 1797800400000`; from it the send set is the three v21 names; keys before it
  send what prompt-v20 sends; step 2 (3): the RUN values (`pairs1h.sql v21`, `gold1h.sql v21`, `stocks.sql v21`; go_live_utc 2026-12-20 21:00; v55_first_utc;
  gold1h-v21's gold_state_first_utc; rule_kind touch; the shares' rule, touch_from_utc 2026-12-20 21:00 and window_after_end_s 2700);
- step 3: the order from key 20261221 ((a) pairs1h-v21 -> (b) gold1h-v21 -> (s) stocks-v21); Tuesday 2026-12-22: 前日 key 20261221 (v21's first day, the v21 set)
  and 先週金曜 key 20261218 (v54's last trading day, the v20 set: pairs1h-v18, gold30-v20, stocks-v20); (d)'s watched groups from key 20261221 (the five pairs and
  XAU/USD '1h' under the v16 id, every share '1h' under the v10 id; a row elsewhere 「照合の外のメール」, written once);
- step 4: the bar lengths, the SUMMARY rows (pairs1h-v21 5, gold1h-v21 1), lag "seen to sent", the shares' pointer;
- step 5: the close-path query of `net._http_response` leaves out the minute records (`e->>'touch' is null`: a minute record has no `newest` and would fall into
  one null group), and a new minute-path query (one line a bar, no price: reads, first and last read, first judged, first hit, miss reads, entry sides,
  state_from, both and done reads, last skip, why with the fallback's reason; the bar's first minutes' `no_state` by design), gold's `missing` read against it,
  and a query of the shares' records (mode "stocks": market_time, forming) for `closed_at_outside_window`; mails are counted from signal_alerts rows, never from
  the records' `macdx:` tags (a done touch repeats its tag every minute); gold's bullet of 「金は最新の保存足で数え直した」 bounded at key 20261220, with its v21
  sentence;
- the Saturday reading (the Friday 20:00 bar in-bar only; gold recounted on the minutes through the phantom; the pairs on Tuesday's 先週金曜);
- step 6: from key 20261221 a form of its own (the statements used, from the RUN rows, those not sent left out; a line a pair 「（1時間足・足の途中で判定）」 with
  both-bars, the row checks and per signal whether it was seen in-bar or after the close, gold's source, the other-rows lines, the shares' line, the first day's
  line, the fixed sentences when a v21 statement was not sent: 「5ペアの新しい形（1時間足・足の途中で100%に届いた時点・逆張り）の判定は数え直していません」,
  「金の新しい形（1時間足・足の途中で100%に届いた時点・逆張り）の判定は数え直していません」, 「株の行どうしの確かめ（足の途中で100%に届いた時点で送る形）はして
  いません」); 25 lines on Tuesday 2026-12-22 (前日 key 20261221 in the v21 form, 先週金曜 key 20261218 in the form up to key 20261220; a 先週金曜 is written in
  its own key's form); what is not measured gains the touch rule, the moment seen vs the moment reached (gold's check said only for days gold1h-v21 answered), the
  two gold feeds' difference, the Friday 20:00 bar and gold's hours with no minute, and prompt-v20's weekend sentence (「週末（金曜 21:00 UTC〜日曜 22:00 UTC）に
  確定する足は、仕組み上、判定されない」) is bounded 「日の鍵 20261220 までは」 before the v21 sentences.
- `bench/prompt21.py` first makes the prompt again (`src/mkprompt21.py routine/prompt-v20.txt` into a temporary folder, with the constants as they are) and stops
  with a difference unless it is `routine/prompt-v21.txt` byte for byte; then it runs mkprompt21.py on copies of it and of build21.sh with other values: a
  planned GOLD_STATE_FIRST where there is no plan (V55_FIRST 12/20 23:30 and 23:51) refused, read ones (00:01 and 23:41 with V55_FIRST 23:30 and 23:35; 00:01,
  12/21 21:59 and 22:00 with V55_FIRST on time) and the plan of 23:52 (00:01) written, the before_v55 keys 「日の鍵 20261221」 but with a read 12/21 22:00
  「日の鍵 20261221 と 20261222」.
- Step 1's and step 2 (1)'s scripts were taken out of prompt-v21 and run (`bench/prompt21.py`; step 2 reading this folder's files instead of `git show
  origin/main`, the only change): X = 2026-12-18 gives key 20261217 and X = 2026-12-19 (Saturday) key 20261218, each with prompt-v20's set (`gold30-v20`,
  `stocks-v20`, `pairs1h-v18`); X = 2026-12-22 (Tuesday) gives keys 20261221 and 20261218 (先週金曜): key 20261221 the three v21 statements (v21.4's filled md5),
  key 20261218 prompt-v20's three (checked: the run stops with a DIFF otherwise); X = 2026-12-23 key 20261222 with the three v21 statements; X = 2026-12-15 keys
  20261214 and 20261211, key 20261211 with v20.4's md5 for its four v20 statements. For every key from 20261121 to 20261220 and every one of the 20 names prompt-v20 knows, prompt-v21's step 2
  gives what prompt-v20's gives (600 of 600 outcomes the same, 114 of them sends); the three new names are refused there (90 of 90); from key 20261221 to 20261231
  only the three new names are sent (33 sends); DIFFS 0.
- prompt-v21: 90,537 characters (`LC_ALL=C.UTF-8 wc -m`; 164,719 bytes), md5 d76b0e5c3a74ae85f278debe19996071, built on 2026-12-21 with the READ V54_LAST
  (12:08), V55_FIRST (12:09), GOLD_STATE_FIRST (12:09) and the pairs' first in-bar minutes (12:16), with v21.11's switch day as corrected in v21.12. (v21.11's
  build, 89,248 characters, 694423b1660839e20683ec8975798d64, replaced and not used. Before the values were read:
  80,913 characters, 0c0f475c36b8e3e966728fb3cf51348d, the PLANNED values; not used.)

**Install (by the main session, not done here; before the first 00:16 UTC run that reads key 20261221, Tuesday 2026-12-22 00:16 UTC):** (v21.11, 2026-12-21: steps 1 and 2 are done, the values read by the main session and built in, the release having slipped past the switch; step 3 was run here, its md5 in v21.4; steps 4 and 5 remain, with prompt-v21's md5 d76b0e5c3a74ae85f278debe19996071 (v21.12).) the Routine's run on
Saturday 2026-12-19 reads key 20261218 with prompt-v20 (its set is the right one for that key, and prompt-v21 would send the same), so v21 can be installed any time
after the release and before Tuesday 00:16 UTC.
1. After the deploy (planned Saturday 2026-12-19 from 01:30 UTC), while the records still hold them (`net._http_response` keeps about 6 hours), read from
   production's run records (mode "indicators": version strings and times only, no price), as whole minutes of the run's clock: v54's last answer and v55's
   first answer (on a weekend both say `skipped: market_closed`; they are answers all the same). Set `V55_FIRST` in `src/build21.sh` and `V55_FIRST_UTC`,
   `V54_LAST_UTC`, `V55_READ = True` in `src/mkprompt21.py`. mk21.py takes a whole minute from 2026-12-18 21:00 UTC to the end of key 20261221; for a release before
   the switch the statements' verdicts do not depend on it (v21.1).
2. When the main session can, after the switch and while the records still hold them (from 2026-12-20 23:01 UTC to about 05:00 UTC on 12/21), read gold's first
   element `{ pair XAU/USD, interval 1h, touch true, state hit or miss }` (normally open 2026-12-20T23:00:00.000Z, at 23:01) and each pair's first such element
   with an open at or after 2026-12-20T22:00:00.000Z (None when a pair has none in key 20261221); set `GOLD_STATE_FIRST` and `GOLD_STATE_READ=1` in
   `src/build21.sh` and `PAIRS_STATE_FIRST` in `src/mkprompt21.py`. If they cannot be read (an install made on Saturday, or the records gone), leave them as planned
   (GOLD_STATE_FIRST stays the plan's minute of V55_FIRST, which mk21.py requires while `GOLD_STATE_READ` is 0): the prompt then says the minutes were worked out
   and not checked. A read GOLD_STATE_FIRST later than 23:01 changes the verdicts of the bar it falls in only (bench E5). Where there is no plan (a V55_FIRST
   after 2026-12-20 23:00 UTC at minute 30 to 51 of an hour, v21.1) GOLD_STATE_FIRST MUST be read: mk21.py and mkprompt21.py refuse `GOLD_STATE_READ` 0 there,
   so v21 cannot be built until it is (read it right after the deploy, while the records hold it).
3. Run `bash src/build21.sh` and `python3 -I src/mkprompt21.py routine/prompt-v20.txt routine/prompt-v21.txt`; rerun `bash bench/run21.sh 7 5` (it reads
   V55_FIRST and GOLD_STATE_FIRST from build21.sh) or at least `python3 -I bench/structure21.py` and `python3 -I bench/prompt21.py`; put the new md5 and characters
   into v21.4 and here (pairs1h-v21, gold1h-v21 and the prompt change; stocks-v21 holds neither).
4. PR and merge (CLAUDE.md: merge without asking once the tests pass), after docs §8.167 reaches main: prompt-v21's list of rules names it, so first check that
   `git show origin/main:docs/OPERATIONS.md | grep -E '^### 8\.167'` finds the heading.
5. Point the Routine's short prompt at `routine/prompt-v21.txt` with its md5, the same way as v16, v18, v19 and v20 (v20.5); the rules the short prompt keeps
   stay as they are. Values read after an install (step 2) mean a rebuild and a new md5 for the short prompt.
Were prompt-v20 still installed on Tuesday 2026-12-22, it would read key 20261221 with the v20 set: every v16 row an "other row" of pairs1h-v18 and gold30-v20
(and its close-rule entries `missing` in pairs1h-v18), gold30-v20 STALE_ROW or NO_DATA (v55 no longer refreshes the `'30min'` row), the shares' v10 rows other
rows of stocks-v20 (the findings v21.3's teeth show). If the release slipped past the end of key 20261221, V55_FIRST cannot be set (mk21.py refuses it) and v21
is not to be installed as it is.

### v21.6 Where this build differs from the design written before it (not in the repository), and why

- The gold row checks allow a read in the minute after `closed_at`'s: the price against the minutes' range at the newest recorded minute at or before the row's
  minute + 1, and the source check against minute + 1 (the design had the row's minute). The run reads the minutes after its clock, within its 90-second budget
  (index.ts `FETCH_BUDGET_MS`; the minute check comes after the close's reads), so the design's bound would tell a normal late read as entry_outside_bar or
  rows_not_by_their_source. s10 places its row two minutes early.
- A row on a side only an uncounted source reaches (A_all, not A) satisfies the bar: one line per side mailed, ok with "mailed although <reasons>"; a bar's
  expectation with no row of any side of A_all is one line with the expectation's side (the design matched rows to the expectation's own side first).
- The pairs' `ph` (gold's phantom bar, none for the pairs) is in syms-pairs1h-v21.part (no edit P6 of front-pairs-v9); `RUN_EXTRA` holds `catch_up_source` too;
  `not_mailable_why` and `unchecked_why` list their reasons in alphabetical order; an unchecked why starts with its word (`weekend_last_bar: ...`); a BOTH line has
  no `mark` and no `paid` (top and bottom both shown).
- Gold's line values (macd, top / bottom) of a side the stored bar does not reach are the minutes' at the bar's last recorded minute (they still touch there: the
  running high and low only grow), not at the first touching minute, to keep gold1h-v21.min.sql near 40,000 characters. It is 39,864 since the move of the
  switch (v21.9: fx2's weekend window as the week's offset; 40,318 before, 40,111 before the fix round, v21.8); mk21.py's ceiling is 42,000.
- Column names `tw_hi`, `tw_lo`, `tk_hi`, `tk_lo`: the Routine's step 2 (1) refuses a word starting with `lo_`.
- stocks-v21 also tells `before_touch_rule` (a v10 row of a bar opened before the switch; none can be in a v21 key).
- The bench: the data run to 2027-02-26 (ten weeks of the touch rule) with planted bars (`--plant`; the design's E4 data); seeds 7, 5, 3, 1, the first seed 7 (its
  planted bars give every case: the pairs' week-open bar, both bars, the last minute, minute 58, a Twelve-only catch-up, gold's Sunday bars of the switch, a
  Friday 20:00 gold bar for E3); E1 / E2 on the first two seeds (v21.9: a release before the switch and slipped past it); not built: the optional state
  cross-check on `public.macd_fade_state` (and its schema-v21.sql and the design's s16), v54's rows in sim21.ts (the Tuesday 先週金曜 check plays v54's close
  rule with sim11.ts instead, v21.3); s16 here is Twelve Data's daily cap.

### v21.7 Not measured, not tested, limits

- Nothing of the touch rule is measured: win rate, profit or loss per trade, how often a bar reaches both sides, how late a touch is seen.
- Not run: the v21 statements on the production database (this worker has no database tool; the first real run is the Routine's), v55's real rows, the
  Routine's whole prompt end to end, the real V55_FIRST, GOLD_STATE_FIRST and the pairs' first in-bar minutes (planned values only), the step 5 queries on
  production's records (run on made-up records in a scratch database only, v21.8), the optional state cross-check on `public.macd_fade_state` (not built: the
  verdicts never needed it), gold30-v20 and stocks-v20 on a v54 day of the bench (key 20261218 is read with prompt-v20's set, byte for byte the one benched in
  v20; only pairs1h-v18 was run on it here, v21.3).
- The switch's week (read from the code, not seen on production): that the stored Twelve Data row holds gold's Sunday 21:00 and 22:00 UTC bars in US winter time
  (the v55 work saw Twelve Data's Sunday bars from 17:00 UTC on summer's stored bars only; if winter's row lacks them, gold1h-v21 tells
  `judgeable_hours_without_a_bar` on the Monday key and the 23:00 bar has no state: `no_state`), what Twelve Data's bars of gold's shut hours hold (the bench
  makes them flat on Sunday before 22:00 and walks them in the daily hour off), that the pairs' week-open state is made at minute 0 (the bench's state model draws
  0, 3, 5, 6 or none, as for every bar), and how a release that slipped past the switch would really go (the bench plays the code's minutes only).
- The pairs: the recount cannot tell when in the bar a touch happened (1-hour files only): the Friday 20:00 bar's unmailed single-side touch is `unchecked`; a
  revised GMO bar, or a catch-up read at minute 0 whose file lacked the bar's last seconds, is not modelled (near_edge helps to read such a line).
- Gold: the `need` rule assumes the state from minute 1 (from GOLD_STATE_FIRST in its bar) and S' seen no earlier than the read whose clock is in its minute: a
  state made later within an hour (a failed Twelve Data read, the fallback at minutes 31, 41, 51), or a read of the minutes in the minute after its clock's at a
  gap of 2, can make a real "both at once" read `missing` (the prompt adds the possibility to every such line and checks it in step 5 when records are left; how
  often: not measured, and the bench never plays such a late read); feed revisions (Twelve Data's bar
  after its catch-up, a recorded minute replaced) are not seen; the hour grid (Twelve Data's phase 0) is assumed and a stored bar off the hour is only counted
  (`bars_off_the_hour`); an in-bar row read more than a minute after its clock's minute is not covered by the row checks.
- The shares: nothing recounted; Tokyo's in-bar touches can be seen after the bar's end (Yahoo's delay), so `rows_after_end` is not "caught up"; the 45
  minutes after the end bound the catch-up only: a bar with no trade since before its end stays forming (Yahoo's last price inside it), and its in-bar row can be
  later and read `closed_at_outside_window` though production followed its code (the prompt says to read the share's market_time and forming first).
- The bench's timing (reads at second 1.5 or 50, a minute's first price as its open), its data (made-up walks, planted bars) and Twelve Data's Sunday bars are
  models, not production's; the Saturday keys of the pairs read CHECK `last_day_bar_not_at_day_end` on the bench (the files hold the Friday 21:00 bar; the
  Routine never reads a Saturday key).

### v21.8 Fix round (2026-12-17): the review's findings and what changed

(Written for the first switch, 2026-12-17 21:00 UTC: the first night's minutes it names, of the bar opened 21:00 on 2026-12-17, are replaced by the week's
first bars of the moved switch and by rules relative to each bar, v21.9; the rest stands.)

Other agents reviewed the first build; each finding below was confirmed by a second agent (some narrower than first written), and each is fixed (three of
them by writing down what the code does, as the confirmations proposed):
- **Gold's first-night state minute was v55's first answer.** The first build took V55_FIRST as the minute from which gold's bar opened 21:00 UTC was judged
  in-bar (`s0`) and counted that bar's minutes only when v55 began before minute 30. Production makes gold's state when the Twelve Data loop's read of that
  minute works and gold's `'1h'` follow row is there, so it can come later (a failed read: a minute or `TWELVE_RETRY_MS` later; the row added after the
  deploy: only the fallback at minutes 31, 41, 51), and a bar whose other side came between the two minutes would read `missing` though production was right
  (one bar, one night, gold only). Now a constant of its own, GOLD_STATE_FIRST (v21.1; `src/build21.sh` with GOLD_STATE_READ, `gst_ms` in
  `syms-gold1h-v21.part`, RUN `gold_state_first_utc`, the gold header): `ex-gold-v21.part` takes `s0` and `tk_c` from it (the bar it falls in from its minute,
  later bars from minute 1, earlier bars not in-bar; no 30-minute bound, since a read minute is a fact); `mk21.py` refuses it unless it is a whole minute from
  V55_FIRST to the end of key 20261219 and, while GOLD_STATE_READ is 0, the plan's minute worked out from V55_FIRST (`gold_state_planned`: for 21:24 the same
  minute, so the planned build counts exactly as the first build did), and counts the constants in syms by their place (V55_FIRST and GOLD_STATE_FIRST are
  equal by the plan). V55_FIRST's text names mode "indicators" (v21.1, build21.sh); install step 1 reads, while the records last, gold's first in-bar element
  and each pair's too (v21.5). The bench: `sim21.ts` takes GOLD_STATE_FIRST (a third argument, by default the plan's minute), `check21.py` `--gst`,
  `structure21.py` the new counts, `run21.sh` E5 (V55_FIRST 21:02 with a state from 21:11; 21:24 with the fallback's 21:41; 21:30 with 22:00) and the teeth
  `v55_gold_state_le` (in place of the first build's `v55_gold_ticks_le`), `v55_gold_state_30` (the first build's 30-minute bound) and `gold_state_is_v55` (the
  statement run with v55's first minute as the state's, on the rows of a state from 21:11: `missing` where the right answer is `both`). pairs1h-v21 and
  stocks-v21.min.sql are byte for byte the first build's.
- **The first night's sentences stated worked-out minutes as fact, and a late V55_FIRST made them contradict themselves.** `mkprompt21.py` now makes whole
  sentences per case (the pairs' bar opened 21:00: in-bar from the first state read when v55 began by 21:56, the catch-up only up to 22:05, else not judged,
  `before_v55`; gold's: in-bar from GOLD_STATE_FIRST when it falls in that bar, the catch-up only when v55 began before 22:30, else not judged), says of every
  minute that was not read 「（予定の）v55 の最初の答えから仕組みで出した時刻で、本番の記録では確かめていない」, uses the read minutes when there are some
  (`PAIRS_STATE_FIRST`, GOLD_STATE_READ), and the report's line always carries v55's own note (read, or planned and not read). The same sentences go into the v21
  rule, the reading's first day and the report's line; `before_v55` is reworded for gold's minute path; a first minute not on 12/17 is written with its date.
  Tried with V55_FIRST 21:00, 21:24, 21:26, 21:35, 21:58, 22:10, 22:30 and 12/18 20:59, and with read values (gold 21:41 and 22:06; the pairs all 21:26, mixed,
  none): no contradiction; a pair's read minute before v55's first answer, or a GOLD_STATE_FIRST that is not the plan's while not read, is refused.
- **Gold's `need` and the read time.** `need` assumes the state from `s0` and that the other side S' is seen no earlier than the read whose clock is in its
  minute, while the row checks allow a read of the minutes in the minute after the clock's: a later state, or such a read at a gap of 2, can make "both at once"
  read `missing`. `need` is kept; both assumptions are written (ex-gold-v21.part, v21.2, v21.7); the prompt's caveat, which covered gaps of 2 minutes or less,
  is now added to every gold `missing` line with k_other, worded as a possibility not checked (「足の状態が遅れて作られた〈Twelve Data の読み込みの失敗など〉か、
  読み込みが次の分にずれた場合、両方同時に見えて送られないことがある。確かめていない」), and step 5 reads it as 「決まりどおりの可能性」 when the bar's minute records
  show both_reads with no first hit before k_other, or no_state.
- **Step 5's gold bullet held for every day.** 「本番は確定の約1分後の読みで判断」 is now bounded at key 20261217; from key 20261218 the line says that gold was
  recounted on Swissquote's minutes in-bar and Twelve Data's stored bar after the close (production: every minute's minutes, and Twelve Data's read 1 to 30
  minutes after the close).
- **Step 5's minute-path query.** New columns `last_read_utc`, `first_judged_utc`, `miss_reads`, `last_skip_utc`; `entries` renamed `entry_sides` (sides, not
  prices); `why` is the skip or error with the fallback's reason after "/" (`no_state/close_due`); the reading says that `no_state` in the bar's first minutes is
  by design, how to read "the last minute was a miss", and that a gold after-close row reached by Twelve Data's bar only was not reached on the minutes. A query
  of the shares' records (mode "stocks": market_time, forming) was added for `closed_at_outside_window`. All three step 5 queries were run on made-up records in
  a scratch database (they run, and the columns came out as written); not on production's records.
- **The report's header named the v21 statements as a fixed text** (and would contradict 「…数え直していません」 on a day one was not sent): now 「使った文: （RUN の
  sql の値を並べる。送れなかった文は書かない）」. **「見ていないこと」 said gold's minute check was done every day:** now only 「gold1h-v21 の答えがあった日だけ」.
- **The shares' 45 minutes bound the catch-up only.** A bar stays forming while Yahoo's last price stays inside it, so an in-bar row can be seen later than the
  end + 45 minutes by production's own code. Written in stocks-v21's header and comment (and stockBarEnd's attribution: Yahoo's session end in production, the
  `US_EARLY_CLOSES` list as its stand-in here), v21.2, v21.7 and the prompt's stocks reading, which now says to read that share's market_time and forming before
  calling such a row production's fault. stocks-v21.min.sql is unchanged (comments only); stocks-v21.sql changed.
- **README:** the folder had 251 files before the work, not 252 (v21.4: 251 files and the migration, 252 md5s); v21.1's attribution of `before_touch_rule`
  (`fadeAtClose` and `fadeTouchRead`; `stockTouchOf` does not judge such a bar and gives no tag).
Rebuilt (`bash src/build21.sh`; `python3 -I src/mkprompt21.py routine/prompt-v20.txt routine/prompt-v21.txt`) and rerun (`bench/run21.sh 7 5 3 1`, the prompt's
step 1 and step 2 (1) by `bench/prompt21.py`): the numbers in v21.3 to v21.5.

### v21.9 The switch moved to 2026-12-20 21:00 UTC (2026-12-18): what changed here

The release missed 2026-12-17 21:00 UTC; the owner chose the start of the week (2026-12-18, 「いいですよ、月曜からで進めて」), and v55 moved its switch
(`FADE_TOUCH_FROM_MS` = `Date.UTC(2026, 11, 20, 21, 0, 0)`, commit 871feb7, signal-alerts v55 not yet released when this was written). Everything v21 had for the
first switch was reworked for it; what stays: the touch rule's recount, the verdicts and their rules (they were relative to each bar already), the row checks,
stocks-v21's checks. The places that depended on the first switch (`git grep -nE "1797541200000|20261218|V55_FIRST|2026-12-1[78]|12/18|12/19"` over the new files:
src/build21.sh, src/mk21.py, src/mkprompt21.py, the parts' comments, the headers, routine/prompt-v21.txt and the bench) were changed as follows.
- **Constants** (v21.1): TOUCH_FROM_MS and step 2's V23_FROM = 1797800400000 (key 20261221); V55_FIRST planned 2026-12-19 01:30 UTC (before the switch; mk21.py
  takes a whole minute from 2026-12-18 21:00 UTC to the end of key 20261221, was key 20261218 only); GOLD_STATE_FIRST planned 2026-12-20 23:01 UTC
  (`gold_state_planned` now starts from the later of v55's first minute and gold's first bar of trading after the switch, `GOLD_OPEN_MS` 2026-12-20 23:00 UTC;
  taken from that minute to the end of key 20261222 once read).
- **The "first night" rules re-expressed.** The first build named absolute minutes of the bar opened 2026-12-17 21:00 UTC (the pairs not counted if v55 began at
  or after 22:06; gold's minutes counted if it began before 21:30; its catch-up if before 22:30). The statements never used those minutes: they count a pair's bar
  when v55 was live before its end or before its close + 6 minutes, gold's Twelve Data bar when v55 was live before its close + 30 minutes, gold's minutes from
  GOLD_STATE_FIRST; those rules stand and now read the week's first bars. With the release before the switch (the plan) nothing depends on v55's first minute:
  every value up to 2026-12-20 22:00 UTC gives the same lines (bench E1). On a release that slipped past the switch the same rules give, per bar, `before_v55`
  and `v55_began_in_bar` (bench E2: the pairs' week-open bar counted with v55 from 23:05, not 23:06; gold's Sunday 21:00 bar caught up with 22:29, not 22:30;
  gold's 23:00 bar `both` with 23:24, `not_mailable` with 23:30, GOLD_STATE_FIRST then 12/21 00:01). The prompt's first-night sentences became first-day
  sentences made from the values (`mkprompt21.py`: the week's first bars for a release before the switch; per instrument which bars v55 did not judge and from when
  it judged, for a slipped one; tried with V55_FIRST 12/20 21:30, 22:24, 23:06, 23:30, 12/21 01:24 and 20:59).
- **Gold's bars of its shut hours** (Sunday 21:00 and 22:00 UTC; every weekday's 22:00 UTC bar, gold's daily hour off): no logic change was needed (the bar's
  open in the weekend window or no recorded minute already left the minutes uncounted, and the catch-up counted when the close is outside the weekend window); `hj2`
  (gold's in-bar hours: the phantom bar and `inbar_hours_without_minutes`) now also leaves out gold's daily hour off (17:00 New York), so the guard no longer counts
  that hour every day; fx2's weekend window is written as the week's offset of the bar's open (`ot % 604800000`, the same test on the hour grid), which brought
  gold1h-v21.min.sql under 40,000 characters (39,864; pairs1h-v21 36,810).
- **The prompt**: the first v21 day is key 20261221 everywhere; the v20 sends and readings run to key 20261220; Tuesday 2026-12-22 reads key 20261221 with the v21
  set and its 先週金曜, key 20261218 (v54's last trading day), with the v20 set, 25 lines, the 先週金曜 part in the v20 form; v54's last judgments are Friday
  2026-12-18's (the sweep stops at 21:00 UTC); gold's shut hours and their catch-up-only bars are in the v21 rule, the reading and what is not measured.
- **The bench**: the planted bars moved to the switch's week (the pairs' week-open bar, Sunday 22:00 UTC; gold's Sunday 21:00 bar caught up, 22:00 on both sides,
  23:00 the first in-bar bar reaching both sides at minutes 3 and 10, 25% pushes since after a weekend's flat bars an 8% push up did not put the line at the top on
  every seed; the next Sunday's 22:00 bar; Friday's last bars on 2026-12-25); gen_gold21.py writes no minute in gold's daily hour off (the walk unchanged, the
  same random numbers drawn); sim21.ts and check21.py take a V55_FIRST before the switch; scen21.py's keys 20261221 to 20270103, with s17 (gold's Sunday bars of
  the switch: the catch-up's window, `both`, no minute asked, never `weekend_window`, the hour-off tooth) and s18 (the pairs' week-open bar); scen21stocks.py's
  first bars of Tokyo (12/21 00:00 UTC) and New York (14:30 UTC) and t09 (the switch is the bar's open, with its tooth); the old statements' teeth now with
  gold30-v20 too; the Tuesday 先週金曜 check (v54's close rule played by sim11.ts on the same data, pairs1h-v18 on keys 20261214 to 20261218); E1, E2 and E5 on the
  new minutes.

### v21.10 Second fix round (2026-12-18): the review of the move, five findings and what changed

Other agents reviewed the rework for the moved switch (v21.9); each finding below was confirmed, and each is fixed:
- **Gold's planned first in-bar minute could come after production's.** `gold_state_planned` (mk21.py) gave minute 1 of the next hour for a v55 first minute at
  minute 30 or later of an hour from 2026-12-20 23:00 UTC, and the comments (build21.sh, mk21.py, the gold header) said only that the real minute could be later.
  But `fadeStateMade` (index.ts), past the Twelve Data loop's window, tries again at minutes 31, 41 and 51 on the stored `live_chart_fallback` XAU/USD `'1h'` row
  and makes the state whenever that row was fetched at or after the bar's open, the newest closed bar the one right before; the app's live chart (at most every 30
  minutes, `FALLBACK_TTL_MS`, while someone views gold's 1-hour chart) and v54 (minutes 1 to 29, when another rule follows that chart) keep that row fresh. So the
  bar v55 began in can be judged in-bar from the next of minutes 31, 41, 51, earlier than the plan, and gold1h-v21's `tk_c` (`y.gst_ms < x.ot + 3600000`) would
  then have read that bar as never judged in-bar. Now there is no plan for a first minute at minute 30 to 51 (`gold_state_planned` returns none; at 52 to 59 it
  stays minute 1 of the next hour, no read making a state after minute 51), and mk21.py and mkprompt21.py refuse `GOLD_STATE_READ` 0 there: the minute must be
  read from production (v21.1, install step 2 in v21.5). The comments say both directions (build21.sh, mk21.py, `header-gold1h-v21.part`,
  `syms-gold1h-v21.part`; sim21.ts and check21.py keep minute 1 of the next hour as their default there, standing for a read value: the row not refreshed). The
  planned build (a release before the switch: 23:01) is unchanged: `gold1h-v21.min.sql` byte for byte as before. The bench: `structure21.py` runs mk21.py on 13
  sets of constants (the plan taken; not the plan, before gold's open, and 23:30, 23:51, 12/21 00:35 unread refused; 23:29 and 23:52 planned and read values
  taken), `prompt21.py` runs mkprompt21.py on copies with such values, and E2 has V55_FIRST 23:35 with a read GOLD_STATE_FIRST 23:41 (the fallback at minute 41).
- **「見ていないこと」 still said, for every key, that the bars closing in the weekend are never judged** (prompt-v20's 「週末（金曜 21:00 UTC〜日曜 22:00 UTC）に確定する
  足は、仕組み上、判定されない」), right before the v21 sentences that say otherwise. mkprompt21.py's last replacement now bounds it: 「日の鍵 20261220 までは、週末（…）
  に確定する足は、仕組み上、判定されない。」.
- **The v21 rule said the follows were 「今までどおり」 for gold too.** Under v54 gold had only its `'30min'` macdx row (the `'15min'` and `'1h'` rows were deleted on
  2026-12-15); its `'1h'` row is the twin added for v55. Now 「（購読は、5ペアは今までどおり '1h' の macdx の行、金は v55 のために足した '1h' の macdx の行〈'30min' の行の
  双子〉、株は今までどおり '15min' の stockmacd の行）」.
- **`before_v55` was said to come only from a release that slipped past the switch.** Gold's minute path also gives it for every bar that ended before
  GOLD_STATE_FIRST, and a read GOLD_STATE_FIRST can be 12/21 00:01 or later with the release on time (Twelve Data's reads failing through the 23:00 bar), as the
  first day's own sentence already said (「それより前に終わった足は、足の途中では判定していない」). Now: 「before_v55（v55 がまだその足を判定していなかった足。日の鍵
  20261221 の初めの足だけ: v55 の始まりが切り替えの後にずれた時、または金の足の途中の最初の判定〈RUN の gold_state_first_utc〉が 12/21 00:00 UTC 以後〈12/20 23:00 UTC
  に始まる足より後〉だった時。…金は、分足では gold_state_first_utc より前に終わった足、…）」; the keys are made from GOLD_STATE_FIRST (「日の鍵 20261221 と 20261222」 when a
  read one leaves a bar of key 20261222 before it, since mk21.py takes one to the end of that key).
- **Nothing in the bench tied the prompt and RUN's constants to the build.** run21.sh never made the prompt again, prompt21.py ran only step 1 and step 2 (1),
  and check21.py's RUN check covered rule, rule_kind and go_live_utc only. Now `prompt21.py` makes prompt-v21 again from prompt-v20 with `src/mkprompt21.py` and
  stops unless it is byte for byte `routine/prompt-v21.txt`; `check21.py` also compares RUN's `v55_first_utc` and (gold) `gold_state_first_utc` with
  build21.sh's V55_FIRST and GOLD_STATE_FIRST (or with `--v55` / `--gst` when given); `teeth21.py` adds `run_v55_not_as_built` (pairs and gold: syms' V55_FIRST a
  minute later than build21.sh's) and `run_gst_not_as_built` (gold: GOLD_STATE_FIRST a minute later), and run21.sh fails them unless check21.py names a RUN
  difference.
Rebuilt (`bash src/build21.sh`; `python3 -I src/mkprompt21.py routine/prompt-v20.txt routine/prompt-v21.txt`) and rerun (`bench/run21.sh 7 5 3 1`): the numbers
in v21.3 to v21.5.

### v21.11 The release slipped past the switch: key 20261221 is a switch day (written 2026-12-21)

**The facts** (read from production by the main session on 2026-12-21; this worker did not read production): signal-alerts v55 (`FUNCTION_VERSION`
"signal-alerts-v55-2026-12-17") was not out before the switch. The deploy CI (run 50797147247, from main 689b4e1) deployed signal-alerts at 2026-12-21 12:08:41
UTC; in `net._http_response` v54's last answer is 12:08:00 UTC and v55's first 12:09:00 UTC (1797854940000). `FADE_TOUCH_FROM_MS` is unchanged (1797800400000,
2026-12-20 21:00 UTC, the start of key 20261221). v55's records from 12:09 to about 12:53 UTC (99 answers, all HTTP 200, no error): gold's first in-bar state at
12:09 on the bar opened 12:00 (state_from read); each pair skipped `no_state` at 12:09 to 12:15 (v54 had made the reads at minutes 0, 3 and 5 after the 12:00
close) and was first judged in-bar at the retry minute 12:16 on the bar opened 12:00; no touch and no v55 mail by about 12:53. Gold's `'1h'` macdx follow row was
added 2026-12-19 02:32 UTC (the twin of its `'30min'` row, which stays; v54 did not read it). The Routine still runs prompt-v20 (a3abaeba2d5389b16e49da6b4a0b864c);
the first run that must use v21 is Tuesday 2026-12-22 00:16 UTC (前日 key 20261221, 先週金曜 key 20261218).

**So key 20261221 is a switch day** (v54, the close rule, until 12:08; v55, the touch rule, from 12:09):
- the pairs: v54 judged the bars opened from Sunday 2026-12-20 22:00 UTC (the week's first) to Monday 11:00 UTC on GMO's 1-hour bars at their close (the 11:00
  bar closed 12:00 and was read at 12:00, 12:03 and 12:05; id `macdx_12_26_9_w600_1h_fade100of120_in_v15`); v55 the bars from 12:00 (in-bar from 12:16, caught up
  after each close; id `..._v16`). By v21's own rule the 11:00 bar is `before_v55` (its minute-5 read, 12:05, before v55's first answer). No overlap, no gap.
- gold: v54 judged Twelve Data's 30-minute bars 1 to 20 minutes after each close (`macdx_12_26_9_w600_30min_fade100of120_in_v15`): every bar closed by 11:30
  whole; the bar opened 11:30 (closed 12:00) only from 12:01 to 12:08, its window cut short by the release (whether v54 judged it then is not known here); none
  after. v55 could catch up the 1-hour bar opened 11:00 from 12:09 to 12:30 (its close + 30 minutes, Twelve Data's stored bar; a window worked out from the code,
  not checked on production's records, v21.12) and judges the 12:00 bar in-bar from 12:09;
  every 1-hour bar opened up to 10:00 is `before_v55` (its catch-up over before 12:09; gold's minutes before GOLD_STATE_FIRST). Gold's 11:00 to 12:00 UTC hour is
  judgeable on both charts (v54's 30-minute bars 11:00 and 11:30, v55's 1-hour bar 11:00): two charts and two rules, both legitimate, not a duplicate. **Corrected
  in v21.12:** not "no gap": the 30-minute bar opened Sunday 21:00 UTC closes inside the weekend window (21:30), so v54 never judged it, and the 1-hour bar opened
  21:00 is `before_v55`: gold's Sunday 21:00 to 21:30 UTC (gold shut) was judged by no version.
- the shares: v54's rows are the 1-hour v9 id (`stockmacd_12_26_9_w600_1h_fade100of120_in_v9`), v55's the v10 id. Monday's Tokyo session (00:00 to 06:30 UTC) is all
  v54's: v55 reads a share only in its session and 30 minutes after each part (stocks.ts `stockTouchDue`, `STOCK_TOUCH_TAIL_MS`; Tokyo to 16:00 JST, 07:00 UTC),
  so it never read Tokyo that day. New York's bars from 14:30 UTC are all v55's.
Read with v21's set alone (as prompt-v21 was before this section), v54's v15 / v9 rows of key 20261221 would be counted by pairs1h-v21, gold1h-v21 and stocks-v21 as
other ids' rows and reported as findings, and v54's mails before 12:09 would not be recounted at all.

**What changed** (by the scripts only: `bash src/build21.sh`, `python3 -I src/mkprompt21.py routine/prompt-v20.txt routine/prompt-v21.txt`):
1. The constants: `src/build21.sh` V55_FIRST = 1797854940000 (2026-12-21 12:09 UTC), GOLD_STATE_FIRST = 1797854940000, GOLD_STATE_READ = 1 (the comments say
   read); `src/mkprompt21.py` V54_LAST_UTC "2026-12-21 12:08:00", V55_FIRST_UTC "2026-12-21 12:09:00", V55_READ True, PAIRS_STATE_FIRST "12-21 12:16" for each pair;
   DOCS stays §8.167. `src/mk21.py` and `src/mkprompt21.py` take them without a change of their bounds (V55_FIRST is inside 2026-12-18 21:00 UTC to the end of key
   20261221; a read GOLD_STATE_FIRST at or after the later of V55_FIRST and 2026-12-20 23:00 UTC, to the end of key 20261222; the pairs' minutes at or after
   V55_FIRST inside key 20261221). pairs1h-v21 and gold1h-v21 changed in those constants only (the same lengths); stocks-v21 is byte for byte as before.
2. The switch day in prompt-v21 (`mkprompt21.py`: `SWITCH`, a V55_FIRST after 2026-12-20 23:00 UTC, when v54 had read the pairs' week-open bar; the texts are made
   from V54_LAST, V55_FIRST, GOLD_STATE_FIRST and the pairs' minutes, and mkprompt21.py refuses a slipped release it has no reading for: v55's first minute at
   minute 0 to 5 of an hour, where the pairs' bar before is read by both versions, or a gap on gold). Step 2 (1) sends, for START_MS 1797800400000 only
   (`V24_FROM` = 1797886800000), pairs1h-v18, pairs1h-v21, gold30-v20, gold1h-v21, stocks-v20 and stocks-v21: the v20 files byte for byte, with the same md5 and
   characters as prompt-v20 sends for that key (v21.4); from key 20261222 the v21 set; up to key 20261220 what prompt-v20 sends. Step 3's order for that day: (a)
   pairs1h-v18 -> (a2) pairs1h-v21 -> (b) gold30-v20 -> (b2) gold1h-v21 -> (s) stocks-v20 -> (s2) stocks-v21; Tuesday 2026-12-22 reads it as 前日 (six statements)
   and key 20261218 as 先週金曜 (the v20 set, unchanged). (d)'s watched groups add v54's groups for that day (the pairs' `'1h'` v15 to the bar opened 11:00, gold's
   `'30min'` v15 to the 12:00 close, the shares' `'1h'` v9 on Tokyo's bars).
3. A reading 「v21 の切り替えの日（日の鍵 20261221）の読み方」 after the v21 reading, modelled on prompt-v20's readings of keys 20261208 and 20261211:
   (1) pairs1h-v18: the lines of bars opened 12:00 and later are v54 having stopped: `missing` by design, written as 「切り替えの後の5ペアの1時間足〈確定〉の合図:
   ◯件（決まりどおり）」 and subtracted from expected_fires and missing; any other verdict there (ok, extra) a finding; the bars up to 11:00 read as usual.
   (2) gold30-v20: the bars up to 11:00 had v54's whole window; the 11:30 bar (closed 12:00) was judgeable by v54 only at 12:01 to 12:08: `ok` there means v54
   judged it then, `missing` is written under 「確認できていないもの」 as v54's window cut short by the release, not checked whether v54 judged it, and not counted as
   足りない; bars opened 12:00 and later are `missing` by design (「切り替えの後の金の30分足の合図」). The stored `'30min'` row: v55 does not read it, so it may stop at
   v54's last read (12:01 to 12:08); gold30-v20 has no chart end and decides STALE_ROW by the stored row's newest closed bar against the key's last judgeable
   30-minute bar (opened 20:30), so a stopped row gives STALE_ROW by design (row_read_utc 12:01 to 12:08, newest_closed_open_utc 11:30, judgeable_hours_without_a_bar
   18, last_day_bar_not_at_day_end): written 「金の30分足（切り替えの前）は数え直した。切り替えの後は保存足が無く数え直せない」 and the after-switch line 「数えられない」
   (never 0); the lines up to the newest closed bar are recounted all the same (LINEs come whatever the SUMMARY's verdict); a newest closed bar before 11:30 means
   the 11:30 bar was not recounted; a row read after 12:08 was refreshed by something else (not checked what), its bars after 12:00 recounted. (The same as
   prompt-v20's readings of keys 20261207 and 20261211 for a stopped chart.)
   (3) the shares: stocks-v20's lines on Tokyo's bars only, stocks-v21's on New York's only; a line on the other market is a finding.
   (4) the cross counts, not findings when equal (and the CHECK they cause not a finding either), else both numbers written as a finding: pairs1h-v18's
   other_macdx_1h_rule_rows per pair = pairs1h-v21's mail_rows of that pair; pairs1h-v21's other_macdx_1h_rule_rows per pair = pairs1h-v18's mail_rows; gold30-v20's
   other_macdx_1h_rule_rows and macdx_1h_rows_after_end_1h = gold1h-v21's mail_rows (each); gold1h-v21's other_macdx_1h_rule_rows = gold30-v20's mail_rows (all of
   the day's rows even under STALE_ROW); stocks-v20's other_stockmacd_rows per share = stocks-v21's mail_rows; stocks-v21's other_stockmacd_rows per share =
   stocks-v20's mail_rows; with step 3 (d)'s mail_rows when a statement gave no answer.
   (5) v21's `before_v55` on that day (the pairs' bars up to 11:00, gold's 1-hour bars up to 10:00) are bars v54 judged, written under 仕組み上出せない, never as
   v55's misses; gold's 11:00 bar caught up by v55 at 12:09 to 12:30 (its minutes `before_v55`); the 12:00 bars' `v55_began_in_bar` true.
   (6) gold's 11:00 to 12:00 hour judged on two charts is not a duplicate; the pairs have neither overlap nor gap.
   (v21.12 corrected (2), (5) and (6): "could judge" for v55's catch-up window and v54's cut-short bar, which nobody read from production, and gold's Sunday
   21:00 to 21:30 UTC, which no version judged.)
   (7) the report: within the 25 lines of Tuesday 2026-12-22 (先週金曜 read too), the pairs one line each with the close part (v54) and the in-bar part (v55)
   side by side (pairs with nothing grouped), the after-switch line, gold's two lines (30-minute v54, 1-hour v55) and its after-switch line, the cross counts in
   one line, the shares' one or two lines, the first day's line; 先週金曜 in the form up to key 20261220, shortened; the fixed sentences when a v20 statement could
   not be sent that day.
   Also changed to match: the opening sentence, the v21 rule (v55 released at 12:09, v54 to 12:08, gold's 30-minute chart judged to the 12:00 close; the six
   statements of that day), the first day's sentences (the bars v55 did not judge were judged by v54), the v21 reading's other-rows and `before_v55` sentences
   and the shares' point, the v20 readings' headers (key 20261221's v54 part read with the switch-day reading), step 6's v21 form and its example.
4. The bench (`bench/run21.sh`, `bench/switch21.py` new, `bench/prompt21.py`, `bench/scen21.py`, `bench/gen21.py`, `bench/gen_gold21.py` changed): see below.

**How it was tested** (the local bench, PostgreSQL 16.15 and Deno 2.9.6 on a scratch cluster under /var/tmp; `bash bench/run21.sh 7 5 3 1`, 2026-12-21 13:43:39 to 14:00:36 UTC: exit 0, "all passed"; every number below is that run's. The prompt's last two wording changes came after that run's prompt check: `bench/structure21.py` and `bench/prompt21.py` were run again on the files as they are now, 13:52:54 to 13:53:50 UTC, problems 0 and DIFFS 0. A first run (it ended at 13:41:54 UTC), with only the 11:30 plant of the 30-minute data, also passed):
- **The planted bars** added for the switch day (applied after the walk, every other price as before): the pairs' EUR/USD 2026-12-21 13:00 (a minute's high, top)
  and AUD/JPY 16:00 (low, bottom), v55's touches after 12:09; gold's Twelve Data bar of 2026-12-21 11:00 (top: the bar v55 caught up from 12:09) and the minutes of
  the 12:00 bar (top at minute 20: judged in-bar from 12:09); gold's 30-minute row (switch21.py `plant30`, on the switch-day data only) the 11:30 close +8% (the
  bar v54 could judge only at 12:01 to 12:08) and the 15:00 close +16% (after v54 stopped). Since V55_FIRST is now 12:09, every number of key 20261221 differs
  from v21.3's.
- **Every key, DIFFS 0 on each seed** (seeds 7 / 5 / 3 / 1, 59 keys each, V55_FIRST and GOLD_STATE_FIRST as built, 12:09): pairs1h-v21 205 / 197 / 189 / 191 lines
  (ok 199 / 185 / 181 / 182, both 1 each, not_mailable 4 / 10 / 6 / 7, unchecked 1 each; ok seen in-bar 179 / 168 / 176 / 169 and after the close 20 / 17 / 5 /
  13; near_edge true 9 / 2 / 1 / 6), SUMMARY 249 OK, 45 CHECK `last_day_bar_not_at_day_end` (the Saturday keys) and 1 CHECK `unchecked=1` on each seed;
  gold1h-v21 60 / 36 / 36 / 52 lines (ok 55 / 31 / 32 / 48, both 1 / 0 / 0 / 0, not_mailable 4 / 5 / 4 / 4; in-bar 45 / 29 / 28 / 41, after the close 10 / 2 / 4
  / 7), SUMMARY 50 OK and 9 NO_DATA (the Saturday keys). Key 20261221 alone: the pairs 8 / 7 / 8 / 9 lines (not_mailable `before_v55` 4 / 5 / 5 / 6: the bars v54
  judged, the planted week-open bars among them; ok 4 / 2 / 3 / 3 from 12:00), SUMMARY 5 OK; gold 5 / 3 / 4 / 5 lines (not_mailable `before_v55` 3 each: the Sunday
  21:00, 22:00 and 23:00 bars; ok 2 / 0 / 1 / 2: the 11:00 bar after the close on Twelve Data's bar, seeds 7 and 1; the 12:00 bar in-bar, seeds 7, 3 and 1).
- **The switch day** (`bench/switch21.py`, database mc21x, each seed; v54's rows written before 12:09 kept, v55's from sim21.ts as built, the shares made up):
  rows of key 20261221 loaded: the pairs' `'1h'` v15 2 / 6 / 4 / 3 and v16 6 / 2 / 5 / 5, gold's `'30min'` v15 1 / 3 / 4 / 1, the shares' v9 2 and v10 2.
  Every check passed on every seed: P1 pairs1h-v18's lines (4 / 3 / 4 / 4) as sim11.ts says, P2 those of bars opened from 12:00 all `missing` (3 / 0 / 1 / 1) and
  each pair's SUMMARY missing equal to them; P3 pairs1h-v21 = sim21.ts on that database (check21.py DIFFS 0), its lines of bars opened before 12:00 all
  not_mailable `before_v55` (4 / 5 / 5 / 6), the 12:00 bar's `v55_began_in_bar` (seed 3's USD/JPY); P4 pairs1h-v18's other_macdx_1h_rule_rows = pairs1h-v21's
  mail_rows and the other way round, per pair; G1 gold30-v20 with the whole stored row (2 / 4 / 5 / 2 lines) as sim12.ts says, the bars from 12:00 `missing` (1 on
  each seed, the 15:00 plant), the 11:30 bar ok (seeds 7, 5, 1; no entry on seed 3); G2 the stored row as v54's read of 12:01:05 left it: STALE_ROW,
  newest_closed_open_utc 11:30, last_judgeable_open_utc 20:30, judgeable_hours_without_a_bar 18, last_day_bar_not_at_day_end, its lines up to 11:30 as G1, none
  from 12:00 (each seed); G3 gold1h-v21 = sim21.ts (DIFFS 0), its lines before 11:00 all not_mailable `before_v55` (3 each), the 11:00 bar ok after the close on
  Twelve Data's bar (seeds 7, 1), the 12:00 bar `v55_began_in_bar`; G4 gold30-v20's other_macdx_1h_rule_rows and macdx_1h_rows_after_end_1h = gold1h-v21's
  mail_rows, gold1h-v21's other_macdx_1h_rule_rows = gold30-v20's mail_rows, with the whole row and with the stopped row; G5 the 11:00 to 12:00 hour on both
  charts (seeds 7 and 1: gold30-v20's 11:30 SELL ok and gold1h-v21's 11:00 SELL ok, neither dup nor extra); S1 stocks-v20's lines on Tokyo's bars only and
  stocks-v21's on New York's only, all ok; S2 the shares' cross counts per share. **The teeth** (seed 7; each made its check fail): T1 a v15 row on EUR/USD's bar
  opened 13:00 (P1, P2: that line `extra`); T2 a 96% v11 `'1h'` row on USD/JPY (P4); T3 pairs1h-v18 with its other rows leaving out the v16 id (P4); T4 a gold v16
  row moved to `'30min'` (G4); T5 v54's row of the 11:30 30-minute bar deleted (G1: that line `missing`, the cut-short bar the reading names); T6 a v9 row on META's
  bar opened 15:30 UTC (S1); T7 a v10 row on 4063.T's bar opened 02:00 UTC (S1).
- **Rows changed on purpose** (`scen21.py`, seed 7): 36 of 36 on the rows as built (keys 20261221 to 20270103; E3, E4 and the rest as in v21.3, s17 and s18
  skipped there); s17 and s18 (gold's Sunday bars of the switch, the pairs' week-open bar) need v55 running before the switch and ran on the planned release's rows
  (sim21.ts with V55_FIRST 2026-12-19 01:30 UTC and GOLD_STATE_FIRST 23:01, the statements' constants replaced by `--v55` / `--gst`): 11 of 11.
- **The teeth** (seed 7, keys 20261221 to 20270101): the pairs with the close for the high and low DIFFS 79; Zp ignored, pairs 34 and gold 6; both read as missing,
  pairs 2 and gold 2; gold without the minutes 55, without Twelve Data's bar 28; syms' V55_FIRST a minute later than build21.sh's (12:10), pairs and gold, DIFFS
  10 each, and GOLD_STATE_FIRST a minute later DIFFS 10 (`RUN v55_first_utc` / `RUN gold_state_first_utc`). The statements sent before, on v55's rows (keys
  20261221 to 20270103, weekdays): pairs1h-v18 other_macdx_1h_rule_rows 49 of 49 v16 rows and 28 close-rule entries missing; gold1h-v17 13 of 13 and 3 missing;
  gold30-v20 13 of 13.
- **E1, E2, E5** (seeds 7 and 5, every V55_FIRST of v21.3): DIFFS 0 each; the pairs' lines the same for every value up to 23:05 (8 / 7 lines), the week-open bar
  not_mailable with 23:06; gold's the same up to 22:00 (5 / 3 lines); the bounds' teeth DIFFS 6 / 4, 2 / 2, 2 / 2, 2 / 2, and gold_state_is_planned DIFFS 2 on
  seeds 7 and 5.
- **Tuesday 2026-12-22's 先週金曜** (seed 7, v54's close rule by sim11.ts): pairs1h-v18 on keys 20261214 to 20261218 DIFFS 0 (7 lines: 6 ok, 1 not_mailable), key
  20261218 alone DIFFS 0; pairs1h-v21 there (not sent): 11 lines all `before_go_live`, other_macdx_1h_rule_rows 7 of the 7 v15 rows.
- **The shares** (`scen21stocks.py`): 21 of 21. **The structure** (`structure21.py`): problems 0; mk21.py's refusals of GOLD_STATE_FIRST 13 of 13 as expected;
  characters 36,810 / 62,091, 39,864 / 70,761, 9,223 / 14,313.
- **The prompt** (`prompt21.py`): `src/mkprompt21.py routine/prompt-v20.txt` makes `routine/prompt-v21.txt` byte for byte; mkprompt21.py on copies with other
  values 10 of 10 as expected (a release at 23:30, 23:35 and 23:52 written with the switch-day reading; 12/21 12:03 refused, the pairs' 11:00 bar read by both
  versions; 12/21 12:09 written with it; a release on time written without it; the plan's refusals as before); prompt-v21 holds the switch-day reading. Step 1 and
  step 2 (1) taken out of prompt-v21 and run: up to key 20261221 every outcome of prompt-v20's 20 names the same as prompt-v20's (620 of 620, 117 of them sends:
  on key 20261221 pairs1h-v18, gold30-v20 and stocks-v20 with prompt-v20's md5); the three new names refused 90 times up to key 20261220 and sent 33 times from
  key 20261221; Tuesday 2026-12-22 gives key 20261221 with the six statements and key 20261218 (先週金曜) with pairs1h-v18, gold30-v20 and stocks-v20; X =
  2026-12-23 gives key 20261222 with the v21 set alone; DIFFS 0.

**Not run / not checked:** the six statements on production's database (this worker has no database tool; the first real run is the Routine's on Tuesday
2026-12-22); production's real rows of key 20261221 (v54's and v55's); whether the stored `'30min'` row stopped at 12:01 to 12:08 or was refreshed later (both are
read; only the stopped row at 12:01:05 and the whole row are benched); whether v54 judged gold's 11:30 30-minute bar between 12:01 and 12:08; the step 5 queries on
production's records (by Tuesday 00:16 UTC the records of 12:08 to 12:09 are gone, about 6 hours kept); the Routine's whole prompt end to end; the shares' rows of
the switch day by their created_at (the statements do not read it; the bench's shares are made-up rows, one market per version). Nothing of the touch rule or of
the close rule is measured (win rate, profit or loss per trade): this checks only that the mails went out as each rule says.

### v21.12 Third fix round (2026-12-21): the review of the switch day, four findings and what changed

A review of v21.11 confirmed four findings (all minor). The statements did not change (byte for byte, the md5 in v21.4). prompt-v21 and the bench did. The
prompt was changed by the scripts only (`python3 -I src/mkprompt21.py routine/prompt-v20.txt routine/prompt-v21.txt`, after `bash src/build21.sh`).
1. **Gold's Sunday 21:00 to 21:30 UTC was judged by no version.** The first day's sentences and the switch-day reading's (5) said that v54 judged on its
   30-minute chart gold's 1-hour bars that are `before_v55` (12/20 21:00 to 12/21 10:00). (6) said 「金の抜けは無い」. That was wrong for the first half hour.
   gold30-v20 marks the 30-minute bar opened Sunday 21:00 `weekend_window`: it closes at 21:30, Sunday before 22:00. v54's sweep does nothing while
   `isPossiblyClosed` (Sunday before 22:00 UTC, `_shared/market-hours.ts`; v54's index.ts at 6feece4, line 1035, read here with `git show`), so v54 never judged
   it. gold1h-v21 marks the 1-hour bar opened 21:00 `before_v55`: its catch-up window, 22:01 to 22:30, was over before 12:09. A release before the switch would
   have caught it up. Now:
   - The first day's gold sentence adds that this 30-minute bar closed inside the weekend window, that v54 did not judge it, and that no version judged Sunday
     21:00 to 21:30 UTC, while gold is shut. That sentence is in the v21 rule, the v21 reading's first-day point and step 6's first-day line.
   - (5) says that for the 1-hour bar opened 12/20 21:00, v54 could judge only its second half: the 30-minute bar opened 21:30, judged 22:01 to 22:20. (5) gives
     the report its own wording for that bar: 「仕組み上出せない〈before_v55。切り替えの日で、v54 が判定できたのは後半の30分だけ。前半の日曜 21:00〜21:30 UTC は金の閉まっている
     時間で、どの版も判定していない〉」. It is not 足りない.
   - (6) says that the only stretch of gold no version judges is Sunday 21:00 to 21:30 UTC.
2. **The prompt stated as fact what nobody read from production.** (6) said that gold's 11:00 to 12:00 UTC was judged on both charts. (5) said that v55
   judged the 11:00 1-hour bar at 12:09 to 12:30, and (2) said that the hour was also judged on v55's 1-hour chart. Now these say 「判定できた」 (could judge).
   v55's window carries the same note as the other derived times (「仕組みで出した時刻で、本番の記録では確かめていない」). (6) is made per 30-minute bar: the 11:00
   bar had v54's whole window. For the 11:30 bar the window was 12:01 to 12:08 only, and whether v54 judged it is not checked ((2)). (6) is headed 「仕組みの上で」.
   (6) is now made from the values. When v55's first caught-up 1-hour bar opens at the last 30-minute close v54 could judge, (6) says there is no overlap.
   mkprompt21.py now also refuses a slipped release where the 30-minute bar cut short by the release is not covered by v55's first caught-up 1-hour bar. That is
   a gap the reading does not describe; for example, v55 at 12:30 with v54 to 12:10 is refused. None of prompt21.py's cases changes outcome. The same overclaims
   in this README's v21.11 are corrected there.
3. **A first-day sentence was written for a release before the switch.** The sentence is 「金の日曜 21:00 と 22:00 UTC の足は、LINE の src が twelve だけで、確定の
   後の見直しの行…だけが決まりどおり」. It was emitted whatever the release time.
   - For a release before the switch (fg = the switch), it is now made as before, byte for byte.
   - For a release after the switch, the Sunday bars of key 20261221 whose catch-up was over before v55 are `before_v55`, and having no v55 row is by design. As
     read, those are both Sunday bars, 21:00 and 22:00.
   - The old rule now holds from the next Sunday (key 20261228) and for the weekday 22:00 bars.
4. **The bench had no data and no tooth at the pairs' v54/v55 boundary.** Now:
   - **gen21.py** has two new plants, `chi` and `clo`: the last minute's high (low) and its close moved 8%. The walk goes on from the unplanted close, so the
     result is a one-bar spike. Checked on seeds 7 and 3 against a copy without them: only the two bars and their minutes differ.
     - EUR/USD's 2026-12-21 11:00 bar closes at the top. That is v54's close-rule SELL, written 12:00 to 12:05 and kept; for v55 the bar is `before_v55`.
     - EUR/JPY's 12:00 bar closes at the bottom. v54's BUY would come at 13:00, after v54 stopped: `missing` by design in pairs1h-v18. v55's BUY is ok, with
       `v55_began_in_bar`.
     - AUD/JPY was tried first for the 11:00 plant. On seed 1 its 10:00 bar closed at the top, which blocks the 11:00 SELL (P5 failed there), so the plant
       moved to EUR/USD.
   - **switch21.py** has new and changed checks:
     - P2 now checks only that the lines from 12:00 are all `missing`, as many as sim11's.
     - P2r is new: the reading's arithmetic per pair, SUMMARY missing minus the `missing` lines from 12:00, must equal the real 足りない (0, or what a tooth
       expects).
     - P5 is new: the two planted boundary bars in both statements.
     - G6 is new: gold30-v20's line on the Sunday 21:00 30-minute bar must be `not_mailable weekend_window`, and gold1h-v21's on the 21:00 1-hour bar
       `not_mailable before_v55`.
     - plant30 also moves the close of a flat 30-minute bar opened Sunday 21:00 8% down. run21.sh adds that bar with `mkend20.py addbar`.
   - **New teeth:**
     - T8 deletes v54's row of EUR/USD's 11:00 bar. P1 must fail, and P2 and P2r must hold with EUR/USD's real 足りない 1: a genuine v54 miss on the last bar it
       read is reported, not subtracted.
     - T9 reads the boundary an hour later, at 13:00. P2r fails: EUR/JPY's by-design `missing` at 12:00 would be counted as 足りない.
     - T10 reads the boundary an hour earlier, at 11:00. P2 fails: EUR/USD's 11:00 ok would be read as after v54 stopped.
     - T9 and T10 are the review's mutations (A) and (B).
   - **prompt21.py** works out the reading's boundary sentences on its own from build21.sh's V55_FIRST and mkprompt21.py's V54_LAST_UTC, with switch21.py's
     formulas, not mkprompt21.py's code. There are 13 hour-dependent sentences and 3 fixed ones (the Sunday half hour). Each must be in the built prompt and in
     each switch-day case's prompt, with that case's values. None of the sentences worked out for a release an hour later may be in the built prompt.

**How it was tested.** The run was `bash bench/run21.sh 7 5 3 1`, on a scratch PostgreSQL 16.15 cluster under /var/tmp with Deno 2.9.6, from 2026-12-21
15:01:28 to 15:17:15 UTC. It ended with exit 0 and "all passed". A first run (14:42:36 to 14:58:22 UTC, exit 1) failed only switch21's P5 on seed 1, with the 11:00 plant on
AUD/JPY (see 4). The data changed: the two pairs plants and gold's Sunday 30-minute bar. So the numbers below replace v21.11's where they differ, and gold's
1-hour data is as before.
- **Every key**, seeds 7 / 5 / 3 / 1, 59 keys each, DIFFS 0 on each seed:
  - pairs1h-v21: 203 / 198 / 189 / 191 lines (ok 196 / 185 / 181 / 181, both 1 each, not_mailable 5 / 11 / 6 / 8, unchecked 1 each). ok lines were seen
    in-bar 177 / 168 / 175 / 168 and after the close 19 / 17 / 6 / 13; near_edge true 8 / 2 / 2 / 6. SUMMARY on each seed: 249 OK, 45 CHECK
    `last_day_bar_not_at_day_end` and 1 CHECK `unchecked=1`.
  - gold1h-v21: 60 / 36 / 36 / 52 lines, as in v21.11.
  - Key 20261221 alone: the pairs have 8 / 9 / 9 / 11 lines (not_mailable `before_v55` 5 / 6 / 6 / 7, ok 3 / 3 / 3 / 4); gold has 5 / 3 / 4 / 5 (not_mailable
    `before_v55` 3 each).
- **The switch day** (database mc21x). Rows of key 20261221 loaded: the pairs' `'1h'` v15 3 / 7 / 5 / 4 and v16 5 / 3 / 5 / 6, gold's `'30min'` v15
  1 / 2 / 1 / 1, the shares' v9 2 and v10 2. Every check passed on every seed:
  - The pairs:
    - P1: pairs1h-v18 had 4 / 5 / 5 / 6 lines, as sim11.ts says.
    - P2: 2 / 1 / 1 / 2 lines from 12:00, all `missing`.
    - P2r: every pair's real 足りない was 0.
    - P3: pairs1h-v21 = sim21.ts, DIFFS 0. Its lines of bars opened before 12:00 were all not_mailable `before_v55` (5 / 6 / 6 / 7); the 12:00 bar had
      1 / 1 / 2 / 1 lines, all with `v55_began_in_bar`.
    - P4: the cross counts were equal per pair.
    - P5: EUR/USD 11:00 SELL was ok in pairs1h-v18 and not_mailable `before_v55` in pairs1h-v21. EUR/JPY 12:00 BUY was `missing` in pairs1h-v18 and, in
      pairs1h-v21, ok after the close with `v55_began_in_bar`. Both held on all four seeds.
  - Gold:
    - G1: gold30-v20 had 3 / 4 / 3 / 3 lines, as sim12.ts says, with the 11:30 bar ok.
    - G2: the stopped row gave STALE_ROW with 18.
    - G3: the lines before 11:00 were all `before_v55` (3 each).
    - G4 and G4s: the cross counts were equal.
    - G5: no duplicate.
    - G6: on every seed, gold30-v20's Sunday 21:00 30-minute line was `not_mailable weekend_window` and gold1h-v21's 21:00 1-hour line was
      `not_mailable before_v55`.
  - The shares: S1 and S2 passed.
  - **The teeth** (seed 7): T1 to T7 passed as in v21.11. T8 passed: P1 failed, that line was `missing`, and P2 and P2r held with EUR/USD's real 足りない 1. T9
    passed by failing P2r (EUR/JPY 1). T10 passed by failing P2 (3 lines from 11:00, not all missing).
- **Rows changed on purpose** (`scen21.py`, seed 7): 36 of 36 on the rows as built, and s17 and s18 on the planned release's rows, 11 of 11.
- **The teeth** (seed 7, keys 20261221 to 20270101):
  - Changed copies of the statements gave DIFFS 68 (the pairs with the close for the high and low), 31 / 6 (Zp ignored, pairs / gold), 2 / 2 (both read as
    missing), 55 (gold without the minutes) and 28 (gold without Twelve Data's bar).
  - `run_*` gave DIFFS 10 each, with the RUN difference.
  - The statements sent before, on v55's rows: pairs1h-v18 counted 46 of 46 v16 rows as other rows, with 28 close-rule entries missing; gold1h-v17 13 of 13,
    with 3 missing; gold30-v20 13 of 13.
- **E1, E2 and E5** (seeds 7 and 5):
  - DIFFS 0 each.
  - The pairs' lines were the same for every V55_FIRST up to 23:05 (8 / 9 lines); the week-open bar was not_mailable from 23:06.
  - Gold's lines were the same up to 22:00 (5 / 3 lines).
  - The bounds' teeth gave DIFFS 6 / 4, 2 / 2, 2 / 2 and 2 / 2. `gold_state_is_planned` gave DIFFS 2 on seeds 7 and 5.
- **Tuesday 2026-12-22's 先週金曜** (seed 7):
  - pairs1h-v18 on keys 20261214 to 20261218 gave DIFFS 0, with 7 lines (6 ok, 1 not_mailable).
  - pairs1h-v21 there, which is not sent: all 11 lines `before_go_live`, and 7 of the 7 v15 rows counted as other rows.
- **The shares** (`scen21stocks.py`): 21 of 21. **The structure** (`structure21.py`): 0 problems, and mk21.py's refusals 13 of 13.
- **The prompt** (`prompt21.py`):
  - `mkprompt21.py` makes `routine/prompt-v21.txt` byte for byte.
  - mkprompt21.py on copies with other values gave the expected outcome 10 of 10. The switch-day cases (23:30, 23:35, 23:52 and 12/21 12:09) each hold their
    own boundary sentences.
  - The built prompt holds 16 of its 16 boundary sentences and 0 of the 13 worked out for 13:09.
  - Steps 1 and 2 (1) gave 620 of 620 outcomes the same as prompt-v20 up to key 20261221 (117 sends; on key 20261221, pairs1h-v18, gold30-v20 and stocks-v20
    with prompt-v20's md5). The new names were refused 90 times up to key 20261220 and sent 33 times from key 20261221. DIFFS 0.
  - Tuesday 2026-12-22 gives key 20261221 with the six statements and key 20261218 with the v20 three. 2026-12-23 gives key 20261222 with the v21 set alone.

**Not run / not checked:**
- Everything v21.11 lists.
- Whether production's stored `'30min'` row held a bar opened Sunday 2026-12-20 21:00, and whether either version mailed anything for gold that half hour. The
  reading rests on the code: gold30-v20's weekend window and v54's sweep.
- The bench's other seeds. Only 7, 5, 3 and 1 ran. Whether the boundary plants fire depends on the bars before them, as seed 1's AUD/JPY showed.

## v20. Gold's 15-minute chart stopped, every share on its 1-hour chart, then gold on its 30-minute chart only (written 2026-12-11, with signal-alerts v53 and v54)

Two releases on 2026-12-11, both implemented without measuring first, as CLAUDE.md says for a change of the timeframe of the mails (their records are to be docs
§8.164 and §8.165, which were not in the repository when this was written):
- **signal-alerts v53** (the owner: 「金の15分足取り消して、あとすべての判断1時間足にして。」): v52 last answered at 03:41:00 UTC, v53 first at 03:42:00. Gold's
  15-minute MACD fade stopped (rule `macdx_12_26_9_w600_15min_fade100of120_in_v15` on gold; the last 15-minute bar v52 judged opened 03:15 UTC and closed 03:30), and
  **every share** is judged on its 1-hour chart under `stockmacd_12_26_9_w600_1h_fade100of120_in_v9` (the follows stay the `'15min'` stockmacd rows). Before it each
  share was on its v45 chart (stocks-v16's map: 4063.T, 6861.T, 7974.T, 8035.T, META and TSLA on 1h; 7203.T, 8306.T and MSFT on 30min; 7267.T, 8058.T and 9983.T on
  5min; the rest on 15min). v52's last share judgments were due 03:35 and 03:40 UTC (5-minute shares); v53's first was due 04:00 UTC (Tokyo's 1-hour bar opened
  03:00 UTC). Gold's 1-hour chart and the five pairs' (v18) were as before.
- **signal-alerts v54** (the owner: 「やっぱり金は30分足で判断して」): v53 last answered at 13:21:00 UTC, v54 first at 13:22:00. Gold is judged on Twelve Data's
  30-minute bars only (the stored row (XAU/USD, `'30min'`) or Twelve Data, a minute to 20 minutes after the close), under
  `macdx_12_26_9_w600_30min_fade100of120_in_v15` (v48 and v49's id); gold's 1-hour fade stopped (the last 1-hour bar v53 judged opened 12:00 UTC and closed 13:00).
  The first 30-minute bar v54 judged opened 13:00 UTC (judged 13:31 to 13:48); the bar opened 12:30 was not judged by v54 (it closed 22 minutes before v54's first
  run) and lies inside v53's 1-hour bar opened 12:00: no gap, no overlap. The five pairs stay on `'1h'` (pairs1h-v18) all day, unchanged.

So key 20261211 (2026-12-10 21:00 to 2026-12-11 21:00 UTC) holds four changes; from key 20261212 gold is on 30 minutes and every share on 1 hour. Four statements,
each made from the one sent before it by `src/mk20.py` (`src/build20.sh`, run after `src/build.sh`), each change counted on the code lines (comment lines left
as they are; a count that does not match stops the build; afterwards no marker but `{{START_MS}}` and `{{END_MS}}`, once each; the full `.sql` gets a header of
its own, which says what changed and why, above the one it was made from):
- **`gold1h-v20.min.sql`** (key 20261211 only) is gold1h-v17 with: `chart_end_ms` = END_1H (the close of the last 1-hour bar v53 judged) in `syms`; the bars
  production could judge (`hj`) ending at it, so the STALE_ROW guard, `judgeable_hours_without_a_bar` and `last_day_bar_not_at_day_end` are measured against the last
  bar the statement is responsible for, not the range's end (gold30-v15 answered STALE_ROW on key 20261207 for the part after its switch, v17.1); the reason
  `after_end` for a bar that closes after `chart_end_ms` (an entry there is `not_mailable` `after_end`, never `missing`; a mail row there is `extra`, or `ok` with
  "mailed although after_end"), counted in the SUMMARY's `not_mailable_why` (`after_end:N`); gold's `'30min'` rows under the `'30min'` v15 id left out of its other
  rows (v54's; gold30-v20 recounts them; `'15min'` rows were never counted by it); the RUN's `sql` `gold1h.sql v20` and `chart_end_utc`. 9 lines differ from
  gold1h-v17.min.sql.
- **`gold15-v20.min.sql`** (key 20261211 only) is gold15-v19 with the same end (`chart_end_ms` = END_15, the close of the last 15-minute bar v52 judged), the same
  judgeable bars, `after_end`, its count, the RUN's `gold15.sql v20` and `chart_end_utc`. `live_ms` and `end_1h_ms` stay G15_LIVE; its other rows and 1-hour rows after
  the end leave out gold's `'1h'` v15 rows as gold15-v19 did; `'30min'` rows were never counted by it. 8 lines differ from gold15-v19.min.sql. The stored row
  (XAU/USD, `'15min'`) is no longer refreshed by signal-alerts after 03:41 UTC; whether live-chart's chart reads refresh it was not checked: the statement reads either
  (a stopped row gives no STALE_ROW and no LINE after the end; a refreshed row gives the bars after the end recounted, their entries `after_end`).
- **`gold30-v20.min.sql`** (from key 20261211) is gold30-v15 (gold's 30-minute statement of v48 and v49, at 100%) with `live_ms` = G30_LIVE and `end_1h_ms` = END_1H
  (both 13:00 UTC: `switch_gap_bars` and `switch_overlap_bars` are 0 on key 20261211 and every day), gold's `'1h'` rows under the `'1h'` v15 id left out of its other rows
  (v50 to v53's; those whose bar closed after END_1H are still told by `macdx_1h_rows_after_end_1h`, which counts gold's `'1h'` macdx rows of any id), and the RUN's
  `gold30.sql v20`. `'15min'` rows are not counted by it (as gold30-v15). 3 lines differ from gold30-v15.min.sql. Bars opened before 13:00 UTC are `not_mailable`
  `before_go_live`.
- **`stocks-v20.min.sql`** (from key 20261211) is stocks-v16 with each row's expected chart, id and longest bar chosen by **the time the row was written**,
  `created_at`, against STOCK_SW: a row written before it is v52's (the map `ch`, as stocks-v16); a row written at or after it is v53's (`'1h'`, the 1-hour v9 id,
  3600 s). Why `created_at`: production writes a share's row in the run that judged the bar (index.ts `stockFade` -> `mailRide` -> `mailerFor` -> `claimRow`, a POST
  that sends no `created_at`, so the column's default `now()` of `public.signal_alerts` (supabase/migrations/20260925120000_signal_alerts.sql; bench/schema-v11.sql)
  is the moment of that run; the same code in v52, v53 and v54); `closed_at` is the bar's end and says nothing of which version judged it (a Tokyo bar is judged about
  15 minutes after its end, Yahoo's delay); `sent_at` is written after the send and is empty on a row that was not sent. Also: a one-row CTE `sw` (the ONE place
  STOCK_SW is written in the statement); the SUMMARY's `chart` is the charts the share's rows of the day were judged on (`15min,1h`, `1h,5min`, ... on key 20261211;
  `1h` from key 20261212; a share with other-id rows only: the chart in force at the day's end); the RUN's `stocks.sql v20`, `switch_utc` and `chart_after_switch`
  (`charts` stays the map before the switch). 5 lines differ from stocks-v16.min.sql and one is added (`sw`).
- Every other file of this folder stays byte for byte but this README (`bash src/build.sh && bash src/build20.sh` on 2026-12-11, three times: the md5 of every
  file of this folder and of `supabase/migrations/20261113140000_morning_check_v9_fix.sql` compared before and after; the v3.md5 check; the three builds gave the
  same bytes; every file git tracks in this folder but this README equal to HEAD, and `git diff --stat` lists this README only). `src/build.sh` is not changed:
  the v20 block is its own script, `src/build20.sh`, which reads only the four statements build.sh writes (gold1h-v17, gold15-v19, gold30-v15, stocks-v16).

### v20.1 Which statements for which GMO day, the constants

| GMO day key | pairs | gold | shares |
|---|---|---|---|
| 20261210 (v52) | `pairs1h-v18` | `gold1h-v17` and `gold15-v19` | `stocks-v16` |
| **20261211** (the switch day: v52, v53 from 03:42, v54 from 13:22) | `pairs1h-v18` | **`gold1h-v20`** (1-hour bars up to END_1H), **`gold15-v20`** (15-minute bars up to END_15) and **`gold30-v20`** (30-minute bars from G30_LIVE) | **`stocks-v20`** |
| **20261212 and later** (v54) | `pairs1h-v18` | **`gold30-v20`** | **`stocks-v20`** |

**The constants** (each written in ONE place, `src/build20.sh`, and in the header of its full `.sql`; read by the main session on 2026-12-11 from production's run
records, the version strings and per chart the bars judged, no price; this worker did not read production):
- END_15 = `chart_end_ms` of gold15-v20 = **1796959800000 (2026-12-11 03:30 UTC)**: the close of the last 15-minute bar v52 judged for gold (opened 03:15;
  v52 last answered 03:41:00, v53 first 03:42:00, and no gold 15-minute read after 03:41).
- END_1H = `chart_end_ms` of gold1h-v20 = `end_1h_ms` of gold30-v20 = **1796994000000 (2026-12-11 13:00 UTC)**: the close of the last 1-hour bar v53 judged for gold
  (opened 12:00; v53 last answered 13:21:00).
- G30_LIVE = `live_ms` of gold30-v20 = **1796994000000 (2026-12-11 13:00 UTC)**: the open of the first 30-minute bar v54 judged for gold (v54 first answered
  13:22:00; that bar judged 13:31 to 13:48).
- STOCK_SW = `sw_ms` of stocks-v20 = **1796961000000 (2026-12-11 03:50:00 UTC)**: after the last row v52 could write and before the first share row v53 could
  write. v52 last answered at 03:41:00 (the answer times are given to the minute). Each minute's stocks run is its own call (index.ts, `body.mode === "stocks"`); it
  keeps starting Yahoo reads until 29 s after its start (`STOCK_RUN_BUDGET_MS` 30 s, less 1 s), each with a timeout of up to 5 s, and claims a row right after a
  read (`stockFade` -> `mailRide` -> `mailerFor` -> `claimRow`, no `created_at` sent, so `now()`), so a row of v52's 03:41 run may be created until about 03:41:35
  to 03:41:40 (an estimate, not measured: no read goes on past 30 s after the run's start, since each read's timeout is the smaller of 5 s and the budget
  left; later if the run itself started late). At 03:41 the 5-minute shares (7267.T, 8058.T, 9983.T) were still due on the 03:40 close (Tokyo's 12:40 JST,
  `CLOSES_5M`), so such a row is possible (unlikely: a fresh bar, a 100% fade and slow reads). v53 first answered 03:42:00, and no v53 share row can exist before
  04:00: on the 1-hour chart Tokyo's closes run 11:30 JST then 13:00 JST (04:00 UTC; written about 04:15, Yahoo's delay), and New York was closed. The first build
  had 1796960490000 (03:41:30), 30 s after v52's last answer: a v52 row claimed late in its 03:41 run would have been read as v53's (`interval_not_its_chart` and
  `rule_not_its_chart` on a row on its right chart: a false finding; the bench's t12, v20.3). 03:50:00 lies about 8 minutes after the latest a v52 row could be
  written and 10 minutes before the earliest a v53 share row could.
- Unchanged: gold1h-v20's `live_ms` (G1H_LIVE, 2026-12-07 14:00 UTC), gold15-v20's `live_ms` and `end_1h_ms` (G15_LIVE, 2026-12-10 09:30 UTC).

**How key 20261211 reads.** gold15-v20: entries on 15-minute bars that close after 03:30 UTC are `not_mailable` `after_end` (v53 no longer judged them: no mail is
right); if the stored `'15min'` row stopped at 03:41, those bars are not there and their count cannot be told (not 0); STALE_ROW is decided up to the bar opened 03:15.
gold1h-v20: the same with 13:00 UTC and the bar opened 12:00. gold30-v20: entries on 30-minute bars opened before 13:00 UTC are `not_mailable` `before_go_live`.
stocks-v20: rows written before 03:50:00 UTC on the map's chart and rows written after it on `'1h'` are both right; a row of an old chart written after it, or a
`'1h'` row of a share not on 1h in the map written before it, is told (`interval_not_its_chart`, `rule_not_its_chart`). The three gold statements leave each other's
v15 rows out of their other rows (gold15-v20: `'1h'` v15 and `'30min'`; gold1h-v20: `'30min'` v15 and `'15min'`; gold30-v20: `'1h'` v15 and `'15min'`); a row of
another id is still a finding, and one row lands in the counts of two or three statements (the prompt's switch-day reading (5) lists them all and writes the row
once, with every count it is in). A gold `'1h'` row of another id: the `other_macdx_1h_rule_rows` of gold1h-v20, gold15-v20 and gold30-v20, and gold15-v20's
`macdx_1h_rows_after_end_1h` (its `end_1h_ms` is G15_LIVE, so every `'1h'` bar of that key); if its bar closed after 13:00 UTC, gold30-v20's
`macdx_1h_rows_after_end_1h` as well (4 or 5 counts). A `'30min'` row of another id: gold1h-v20's and gold30-v20's other rows. A `'15min'` row of another id:
gold15-v20's other rows only. A `'1h'` v15 row whose bar closed after 13:00 UTC: gold30-v20's `macdx_1h_rows_after_end_1h` and a gold1h-v20 LINE (`extra`, or
`ok` with "mailed although after_end"), the same row (bench c5 and c2, v20.3). From key 20261212 only gold30-v20 and stocks-v20 are
sent for gold and the shares; a gold `'1h'` row is told by gold30-v20's `macdx_1h_rows_after_end_1h`, a gold `'15min'` row by step 3 (d) (outside the check).

### v20.2 The answer

gold1h-v20: as gold1h-v17's (v17.2), RUN `sql` `gold1h.sql v20` with `chart_end_utc` 2026-12-11 13:00 beside `go_live_utc` 2026-12-07 14:00. gold15-v20: as
gold15-v19's (v19.2), RUN `gold15.sql v20` with `chart_end_utc` 2026-12-11 03:30 (`go_live_utc` and `end_1h_utc` 2026-12-10 09:30). Both: a LINE's reasons may hold
`after_end`; the SUMMARY's `not_mailable_why` may hold `after_end:N`. On a key after 20261211 they answer NO_DATA (no judgeable bar; the words "a Saturday key" of
`no_data_why` are not meant for it): they are not sent then. gold30-v20: as gold30-v15's (v16.2, v15.2), RUN `gold30.sql v20`, `go_live_utc` and `end_1h_utc` both
2026-12-11 13:00. stocks-v20: as stocks-v16's (v16.2, v13.3), RUN `stocks.sql v20` with `switch_utc` 2026-12-11 03:50:00 and `chart_after_switch` 1h; the SUMMARY's and
the LINE's `chart` as above.

### v20.3 How v20 was tested (2026-12-11, the local bench: PostgreSQL 16.15, Deno 2.9.6; production's own code as it is on main, signal-alerts v54)

`bench/run20.sh` (new; `MC_PSQL` as the other benches; it drops and creates the databases mc20g, mc20e and mc20s), run with seeds 5, 3, 1 and 7: exit 0 (about 3 minutes). The
simulations and checkers are the v11 / v12 benches' (`sim11.ts`, `sim12.ts`, `check11.py`, `check12.py`), unchanged; new: `bench/structure20.py`, `bench/mkend20.py`,
`bench/scen20gold.py`, `bench/scen20stocks.py`. Per seed ONE database holds gold's three stored rows (`'1h'` from `gen_gold.py`, `'15min'` from `gen_gold19.py`,
`'30min'` from `gen_gold12.py ... 30`) and the rows the three simulations wrote (sim11.ts under the `'1h'` v15 id; sim12.ts with G15_LIVE; sim12.ts `MC_TF=30min`
with G30_LIVE), each chart as production left it (`mkend20.py end`: no mail row on a bar that closed after its chart's end; every entry there expected `not_mailable`
with `after_end` added). The 30-minute data get one flat bar opened Sunday 2026-12-13 21:30 UTC (`mkend20.py addbar`; its price the next bar's open) so that the
Monday key 20261214 can read as production's would; without it every Monday key reads CHECK `judgeable_hours_without_a_bar=1` on the bench (v15.3, v19.3).
- `structure20.py`: problems 0 (ASCII, strip, markers, no `;`, no DDL word, the Routine's own check of step 2 (1); the lines that differ from each source: 9, 8, 3
  and 5 + 1 added; every text mk20.py writes, counted).
- **Every key, DIFFS 0 on each seed** (seeds 5 / 3 / 1 / 7): gold1h-v20, 59 keys (20261102 to 20270108, Saturday keys too), 27 / 21 / 30 / 27 lines; SUMMARY 24 OK,
  6 CHECK `judgeable_hours_without_a_bar=1` (the Monday keys), 9 NO_DATA (the Saturday keys) and 20 NO_DATA "no hour of the range can be judged" (the weekday keys
  after 20261211: by design, not sent). gold15-v20, 59 keys (20261024 to 20261231), 100 / 91 / 96 / 91 lines; SUMMARY 27 OK, 2 CHECK `history_shorter_than_600_before_day`
  (the first keys), 6 CHECK `judgeable_hours_without_a_bar=1`, 10 NO_DATA (Saturday keys), 14 NO_DATA (weekday keys after 20261211). gold30-v20, 51 keys (20261103 to
  20261231), 45 / 29 / 29 / 32 lines; SUMMARY 26 OK, 12 CHECK `history_shorter_than_600_before_day` (the bench's 30-minute bars start 2026-11-01), 5 CHECK
  `judgeable_hours_without_a_bar=1` (the Monday keys but 20261214), 8 NO_DATA (Saturday keys); no SUMMARY with a switch gap or overlap.
- **Key 20261211** (the entries the simulations found that day differ by seed): seed 5: gold15-v20 OK, 2 entries after 03:30 `not_mailable` `after_end`; seed 3:
  gold15-v20 OK, 1 entry before 03:30 `ok`, 1 after `after_end`; gold30-v20 OK, 2 entries before 13:00 `before_go_live`; seed 1: gold1h-v20, gold15-v20 OK, one entry
  each before the end `ok`; gold30-v20 OK, 1 `before_go_live`; seed 7: gold1h-v20 OK, 1 `ok`; gold15-v20 OK, 5 `after_end`; gold30-v20 OK, 1 `ok` from 13:00. Every
  other SUMMARY of that key OK. No seed has a 1-hour entry after 12:00 on that key; `after_end` on the 1-hour chart is tried on the later keys (DIFFS 0) and by the edge
  step. **Key 20261214, gold30-v20: SUMMARY OK on each seed** (3 / 0 / 2 / 1 entries, all `ok`).
- **The stored `'1h'` and `'15min'` rows stopped** at the read before the end (as v53's read of 13:01:05 and v52's of 03:31:05 UTC left them, the forming bar in):
  gold1h-v20 every key up to 20261211, DIFFS 0 (21 / 15 / 16 / 14 lines); gold15-v20 every key up to 20261211, DIFFS 0 (65 / 63 / 63 / 67 lines); key 20261211
  SUMMARY **OK** on each seed (newest closed bar 12:00 and 03:15, the last judgeable bar the same).
- **The teeth** (seed 5): gold1h-v17 on the same rows, keys from 20261211: DIFFS 12 (the 6 entries after END_1H `missing`), SUMMARY CHECK `missing` and
  `other_macdx_1h_rule_rows` (the `'30min'` v15 rows); gold15-v19, keys from 20261211: DIFFS 70 (35 entries after END_15 `missing`); on the stopped rows, key
  20261211: gold1h-v17 **STALE_ROW** (`last_day_bar_not_at_day_end; judgeable_hours_without_a_bar=7`), gold15-v19 **STALE_ROW**
  (`last_day_bar_not_at_day_end; judgeable_hours_without_a_bar=69`).
- **Rows changed on purpose** (`scen20gold.py`, seed 5, keys 20261207 to 20261218; each in a transaction rolled back): **19 of 19 passed**. a1 to a3: gold `'15min'`
  v15 and `'30min'` v15 rows added (gold1h-v20), `'1h'` v15 and `'30min'` v15 rows (gold15-v20), `'1h'` v15 and `'15min'` v15 rows (gold30-v20): every answer of the
  11 keys equal to the answer with those intervals' rows deleted. b1, b2: gold1h-v20 and gold30-v20 less mk20.py's change of their other rows: key 20261211
  `other_macdx_1h_rule_rows` 2; b3, b4: gold1h-v17 and gold30-v15 on the same rows: 2 (the findings v20 avoids). c1: a `'30min'` row of v14's id still an other row
  of gold1h-v20 and gold30-v20; c2: a `'1h'` v15 row on the bar opened 13:00 (and one on key 20261214): gold30-v20 `macdx_1h_rows_after_end_1h=1`, gold1h-v20's LINE
  `extra` or "mailed although after_end", never `missing`; c3: a `'15min'` row of v12's id an other row of gold15-v20; c4: a `'15min'` v15 row after END_15: its LINE
  `extra` or "mailed although after_end". c5 (every count one stray row lands in on key 20261211, as (other rows, 1-hour rows after the end) per statement, gold1h-v20
  having no 1-hour rows after the end): a `'1h'` row of v11's id on the bar opened 10:00: gold1h-v20 (1, -), gold15-v20 (1, 1), gold30-v20 (1, 0); the same on the
  bar opened 14:00: (1, -), (1, 1), (1, 1); a `'30min'` row of v14's id: (1, -), (0, 0), (1, 0); a `'15min'` row of v12's id: (0, -), (1, 0), (0, 0); a `'1h'` v15
  row on the bar opened 14:00: (0, -), (0, 0), (0, 1) (and gold1h-v20's LINE, c2). These are the lists in v20.1 and in the prompt's switch-day reading (5).
- **The end's edge** (seed 5): `chart_end_ms` moved onto the close of an entry production mailed and onto its open, in the expectation and in the statement.
  15 minutes (the entry on the bar opened 2026-12-11 05:45 UTC): at its close DIFFS 0 (the entry `ok`), and `>=` in place of `>` DIFFS 1; at its open DIFFS 0 (the
  entry `not_mailable` `after_end`), and the open `j2.ot >` in place of the close `j2.ot + 900000 >` DIFFS 2. 1 hour (the bar opened 2026-11-18 18:00 UTC): the same,
  DIFFS 0, 1, 0 and 2.
- **The shares** (`scen20stocks.py`, database mc20s, rows with `created_at` as production's run writes them; made-up prices): **13 of 13 passed**: t00 key 20261210, one
  row on each chart of the map, all `ok`; t01 key 20261211, rows of the old charts written before STOCK_SW and `'1h'` rows written after it (Tokyo and New York), all
  `ok`, SUMMARY chart `1h,5min`, `15min,1h`, `1h,30min`, `1h`, RUN `switch_utc` 2026-12-11 03:50:00 and `chart_after_switch` 1h; t02 to t05: a `'15min'`, `'5min'`
  and `'30min'` row written after STOCK_SW and a `'1h'` row of a 15-minute share written before it: `interval_not_its_chart` and `rule_not_its_chart`; t06, t07:
  `closed_at_not_within_its_bar` by the chart in force (61 minutes on `'1h'` after; 11 minutes on `'5min'` before); t08 the instant: written 1 ms before STOCK_SW
  and at it, both ways; t09 key 20261214: `'1h'` rows of shares of every old chart, all `ok`, SUMMARY OK, chart `1h`; t10, t11: a share with another id's row only:
  chart `1h` on key 20261214, `15min` on key 20261210; t12 key 20261211: a `'5min'` row of 7267.T (the bar due 03:40) claimed at 03:41:38, as v52's 03:41 stocks run
  could write it: `ok`, chart `5min`. Teeth: stocks-v16 on t01's rows tells 7267.T, 8306.T, 9984.T, AAPL and MSFT (the `'1h'` rows after the switch of shares not on
  1h), on t09's rows six shares, on t02's none (3 of 3 as expected); stocks-v20 with the switch read from `closed_at`, and from `sent_at`, instead of `created_at`: t08
  fails (each); stocks-v20 with the first build's STOCK_SW, 03:41:30 (1796960490000): t12 fails (`interval_not_its_chart`, `rule_not_its_chart`; with t00, t01 and
  t08, which name 03:50:00).
- Not run: the v20 statements on the production database (this worker has no database tool; the first real run is the Routine's); the Routine's whole prompt end to
  end; real rows of v53 or v54; a 1-hour entry after 12:00 UTC on key 20261211 (none in the four seeds); whether the stored `'15min'` and `'1h'` rows are still
  refreshed after their stop (both cases benched); other seeds; whether a v52 share row was in fact written after 03:41:30 (not read: STOCK_SW was moved instead,
  v20.1). Reviewed by other agents on 2026-12-11; their findings and the changes are v20.6.

### v20.4 Files and md5

**Files** (characters as Python counts them, the same as `wc -m` with `LC_ALL=C.UTF-8`; md5 of the bytes): `gold1h-v20.min.sql` 23,905,
ebcbfa90a247cf4af77807f3d825078b; `gold1h-v20.sql` 44,528, 1d70c19f93e0e4735e014dde05310646; `gold15-v20.min.sql` 25,288, 396fc11935fc256fa6ad3d498d3496fc;
`gold15-v20.sql` 49,783, 7b2b3aa1d1b67dbad0362ffb24e184f5; `gold30-v20.min.sql` 24,783, 6e1acbaae791b9e7bc6e2f4de54ea711; `gold30-v20.sql` 48,553,
adfdf820aa296552d8bb9670ddb51860; `stocks-v20.min.sql` 9,838, 337a48b624665081193cffdcda3623d5; `stocks-v20.sql` 21,282, f661555184f5e9e99dfd8b6f98b04b87;
`routine/prompt-v20.txt` 62,732 characters (110,737 bytes), a3abaeba2d5389b16e49da6b4a0b864c. Filled for key 20261211 by step 2 (1) (the file with its last
newline, as the Routine sends it): gold1h-v20 23,909 characters, 550f7c8b570f0c08dda3226a0f914c1e; gold15-v20 25,292, fc36a9f89b0c9013f03cfd7426d2f6d7; gold30-v20
24,787, c5203ffd28674cf04ee4b1a00684a9e6; stocks-v20 9,842, a3841fa311dfc2ec5821431fda1c0810. New: `src/build20.sh`, `src/mk20.py`, `src/mkprompt20.py`,
`bench/structure20.py`, `bench/mkend20.py`, `bench/scen20gold.py`, `bench/scen20stocks.py`, `bench/run20.sh`. Every other file of this folder but this README: byte
for byte as before (`src/build.sh` too).

### v20.5 How the Routine sends it

`routine/prompt-v20.txt` is prompt-v19 made v20's by `src/mkprompt20.py` (`python3 -I src/mkprompt20.py routine/prompt-v19.txt routine/prompt-v20.txt` in this folder;
each replacement found exactly as often as expected, a count that does not match stops it and writes nothing; it is not part of `src/build.sh` or `src/build20.sh`):
- the opening sentence and a v20 rule at the top of the rules (the owner's words 「金の15分足取り消して、あとすべての判断1時間足にして。」 (v53) and
  「やっぱり金は30分足で判断して」 (v54), 2026-12-11, not measured; v52 / v53 / v54's first and last answers, the stops, STOCK_SW and why it lies there, the sends, what gold1h-v20, gold15-v20, gold30-v20 and
  stocks-v20 change), docs §8.164 / §8.165 and
  README v20 in the list of rules; the shares' map bounded at STOCK_SW (the opening sentence, the v13 to v15 bullet 「・株（日の鍵 20261130 から、2026-12-11 03:50:00
  UTC より前に書かれた行まで。signal-alerts v45〜v52）」, step 4's shares paragraph, which points at the stocks-v20 reading); the v17 and v19 rules' sentences on
  gold's sends now end at key 20261210; step 2's list (`gold30-v20`, `stocks-v20`,
  `gold1h-v20`, `gold15-v20` added to NAMES); the day's set chosen by START_MS: `V21_FROM` = 1796936400000 (key 20261211: `pairs1h-v18`, `gold1h-v20`, `gold15-v20`,
  `gold30-v20`, `stocks-v20`), `V22_FROM` = 1797022800000 (key 20261212 and later: `pairs1h-v18`, `gold30-v20`, `stocks-v20`); the keys before 20261211 send what
  prompt-v19 sends; the RUN `sql` values (`gold1h.sql v20`, `gold15.sql v20`, `gold30.sql v20`, `stocks.sql v20`), go-live, `end_1h_utc`, `chart_end_utc` and the
  shares' `switch_utc` / `chart_after_switch`; step 3's order (key 20261211: (a) pairs1h-v18 -> (b) gold1h-v20 -> (b3) gold15-v20 -> (b4) gold30-v20 -> (s)
  stocks-v20; from key 20261212: (a) -> (b) gold30-v20 -> (s) stocks-v20) and Tuesday 2026-12-15's 「先週金曜」, key 20261211, the switch day; (d)'s watched groups
  (gold 15 minutes up to the 03:30 close, gold 1 hour up to the 13:00 close, gold 30 minutes from 13:00, the shares' groups of the map before 03:50:00 and `'1h'` for
  every share after it; (d) reads no time, so the split is stocks-v20's); new readings: 「v20 の切り替えの日〈日の鍵 20261211〉の読み方」 (after_end, the stopped or
  refreshed stored rows, before_go_live, the shares' switch, the three gold statements' other rows, and every count one stray row lands in, in two or three statements), 「金の30分足〈gold30-v20〉の
  読み方」 and 「株〈stocks-v20〉の読み方」; step 4's bar lengths, SUMMARY rows, fields, lag and the reason `after_end`; step 5's interval of `net._http_response` (on
  2026-12-11, v53's `'1h'` up to the 13:00 close, v54's `'30min'` from the bar opened 13:00); the Saturday reading (the last judgeable 30-minute bar, Friday 20:00 UTC;
  key 20261211's ends); the report: the statements used, three gold lines on key 20261211 (「金（1時間足。2026-12-11 13:00 UTC までに確定した足）」,
  「金（15分足。2026-12-11 03:30 UTC までに確定した足）」, 「金（30分足。2026-12-11 13:00 UTC に始まる足から）」, after_end in 「仕組み上出せない」, not missing) and
  「金（30分足）」 from key 20261212, the other-rows lines, the shares' line, 25 lines on key 20261211 and on Tuesday 2026-12-15 (which reads it as 先週金曜; the
  Friday part may use the switch day's lines), the fixed sentences when gold30-v20, gold1h-v20, gold15-v20 or
  stocks-v20 is not sent, and in what is not measured 「金の15分足をやめて株をすべて1時間足にした後も、金を30分足だけにした後も」.
- Step 1's and step 2 (1)'s scripts were taken out of prompt-v20 and run (step 2 reading this folder's files instead of `git show origin/main`, the only change): X =
  2026-12-12 gives key 20261211, X = 2026-12-15 keys 20261214 and 20261211 (先週金曜), X = 2026-12-11 key 20261210. Key 20261211 prepared the five statements above and
  refused the other 15 names (stocks-v20 filled 9,842 characters, a3841fa311dfc2ec5821431fda1c0810; the gold ones as v20.4); key 20261214 prepared `pairs1h-v18`,
`gold30-v20` and `stocks-v20` and refused the others; key 20261210 prepared `pairs1h-v18`,
  `gold1h-v17`, `gold15-v19` and `stocks-v16` with the same md5 and characters as prompt-v19's step 2 gives. For every key from 20261121 to 20261210 and every one of
  the 16 names prompt-v19 knows, prompt-v20's step 2 gives what prompt-v19's gives (sent with the same md5 and characters, or refused); the four new names are
  refused there (320 of 320 outcomes the same, 82 of them sends; the new names refused 80 of 80).

**Installed** on 2026-12-11 17:48:58 UTC (the trigger updated by the main session after PR #321 was squash-merged at 17:48:12 UTC, main 74365a2, and
`git show origin/main:docs/OPERATIONS.md | grep -E '^### 8\.16[45]'` found both headings), the same way as v16, v18 and v19 (v16.5, v18.5, v19.5): the trigger's
short prompt (renamed 「毎朝の照合（MACD の逆張り・確定100%・5ペアと株は1時間足、金は30分足・火〜土）」) points at `routine/prompt-v20.txt` with its md5
a3abaeba2d5389b16e49da6b4a0b864c. The readback of the installed short prompt matched what was sent (compared by eye, not by a program), and its step 1 run in
the main session gave that md5 (`wc -m` 110,737 in the session's shell, which sets no locale and then counts bytes; 62,732 with `LC_ALL=C.UTF-8`). The first run
that reads key 20261211 is Saturday 2026-12-12 00:16 UTC. The text below is how it was planned before it was installed.

Before it was installed: to install (after this folder and docs §8.164 and §8.165 reach main: prompt-v20's list of rules names them, so first check that
`git show origin/main:docs/OPERATIONS.md | grep -E '^### 8\.16[45]'` finds both headings; before the first 00:16 UTC run that reads key 20261211, Saturday 2026-12-12
00:16 UTC): update the Routine's short prompt the same way as v16, v18 and v19 (v16.5, v18.5, v19.5) so that it points at `routine/prompt-v20.txt` with its md5
**a3abaeba2d5389b16e49da6b4a0b864c** (62,732 characters): the run writes `git show origin/main:scripts/morning-check/routine/prompt-v20.txt` to a temporary file,
checks its md5, reads it whole and follows it, and when the md5 differs or the file cannot be read, reports that and checks nothing; the rules the short prompt keeps
(read-only, no user_id / e-mail / event_id, no cron.job command or vault, no docs, git fetch / show only, the Routine unchanged, no workflows, say what was not
measured) stay as they are. Until it is installed, the Routine reads key 20261211 with prompt-v19 (gold1h-v17, gold15-v19, stocks-v16): gold's 15-minute entries after
03:30 and 1-hour entries after 13:00 then show as `missing`, a stopped stored row as STALE_ROW, the `'30min'` v15 rows as gold1h-v17's other rows, and the shares'
`'1h'` rows of shares not on 1h in the map as `interval_not_its_chart` / `rule_not_its_chart` (the findings v20.3's teeth show); gold's 30-minute mails of that day
are not recounted.

### v20.6 Fix round (2026-12-11): the review's findings and what changed

Other agents reviewed the first build; each finding below was confirmed by a second agent, and each is fixed:
- **STOCK_SW too close to v52's last answer.** The first build had 1796960490000 (03:41:30), 30 s after v52's last answer, inside the time v52's 03:41 stocks
  run could still claim a row (v20.1). It is now 1796961000000 (03:50:00), in `src/build20.sh`, `src/mk20.py` (the header's time and reason), `bench/structure20.py`,
  `bench/scen20stocks.py` (SW, `switch_utc`; new t12, a v52 row claimed at 03:41:38), `bench/run20.sh` (new teeth: the old constant fails t12) and
  `src/mkprompt20.py` (every place that named 03:41:30). stocks-v20.min.sql differs from the first build's in that constant only; the three gold statements are
  byte for byte the first build's.
- **`src/build.sh` was changed**, against the rule that among the existing files only this README changes. It is back to HEAD byte for byte; the v20 block is
  the new `src/build20.sh` (the same constants, STOCK_SW as above), run after it.
- **One stray row in several counts, not all listed.** v20.1 and the prompt's switch-day reading (5) now list every count a row of another id (or a `'1h'` v15
  row after 13:00 UTC) lands in; bench c5 checks the lists. The prompt's v20 rule now says that gold1h-v20 also leaves the `'30min'` v15 rows out of its other
  rows.
- **The shares' map without an end.** The prompt's opening sentence, its v13 to v15 bullet on the shares and step 4's shares paragraph now bound the map at
  STOCK_SW and point at the stocks-v20 reading.
- **25 lines on Tuesday 2026-12-15.** Step 6 now gives 25 lines also to the Tuesday that reads key 20261211 as 先週金曜, its Friday part on separate lines.
Rebuilt (`bash src/build.sh && bash src/build20.sh`, three times) and rerun (`bench/run20.sh`, the prompt's step 1 and step 2 (1)): the numbers in v20.3 to v20.5.
- **The reason for 03:50:00, worded again** (a check of docs §8.165 by other agents, 2026-12-11). v52's stocks run starts Yahoo reads until **29 s** after its
  start, and no read goes on past 30 s (each read's timeout is the smaller of 5 s and the budget left); the first fix round's texts said reads start for up
  to 30 s. A v52 row can still be written after 03:41:30, because the row is written after the read and the run itself may start late; about 03:41:35 to
  03:41:40 is an estimate, not measured. Reworded in the prompt's v20 rule (by `src/mkprompt20.py`; also: v52's last share **reads** were due on the 03:35
  and 03:40 closes, not 'judgments'), the header of `stocks-v20.sql` (by `src/mk20.py`), the comment in `src/build20.sh`, `bench/scen20stocks.py`'s t12 note
  and v20.1. Nothing that is sent or run changed but the prompt: `stocks-v20.min.sql` and the three gold files are byte for byte as before; prompt-v20 is
  now a3abaeba2d5389b16e49da6b4a0b864c (62,732 characters), and it differs from the fix round's a6de39225c5cc7c8cf56377b5673146e only in those words of
  its v20 rule (line 4).

## v19. Gold on its 15-minute chart as well as its 1-hour chart (written 2026-12-10, with signal-alerts v52)

signal-alerts v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」; implemented without measuring first, as CLAUDE.md says for a change of the
timeframe of the mails; docs §8.163) judges and mails gold's MACD fade on its **15-minute** chart **beside** its 1-hour chart: the 1-hour chart stays exactly as
v50 made it (v17, `gold1h-v17`), and the 15-minute chart is judged on its own and mailed on its own. The 15-minute bars are Twelve Data's 15-minute series kept in
`public.live_chart_fallback` under (XAU/USD, `'15min'`) (the run reads the stored row first and, when the bar is not there, Twelve Data, and stores the answer
back), judged from a minute after the close until the next close (`twelveCloseDue` looks at the newest close only: minutes 1 to 14; `freshFor("15min")`, 20
minutes, never binds). The rule is v49's 100%; the id is the `'15min'` v15 one, `macdx_12_26_9_w600_15min_fade100of120_in_v15`, which EUR/JPY's 15-minute rows
held under v49 and v50 (a row's pair tells them apart). The follows are gold's `'15min'` macdx rows; gold's `'1h'` macdx rows stay and v52 reads both. The five pairs
(v18, `pairs1h-v18`) and the shares (v16, `stocks-v16`) are as before.

- **`gold15-v19.min.sql`: gold on the 15-minute chart at 100%.** gold-v12's statement (gold on the 15-minute chart with v12's switch from v40's 1-hour form; never
  sent, a record, README v12), built from gold-v12's parts as gold30-v14 is (`src/build.sh` v19: the same part list `G30_PARTS`, its own header
  `src/header-gold15-v19.part`, `SQLNAME` gold15.sql, `RUN_OTHER_PAIRS` empty) and made v52's by `src/mkgold15.py`, each change counted on the code lines (comment
  lines are left as they are; a count that does not match stops the build): `live_ms` the marker GO_LIVE_MS_GOLD -> `G15_LIVE` (1) and `end_1h_ms` the marker
  END_1H_MS_GOLD -> `G15_LIVE` as well (1: gold's 1-hour chart is not switched off, so end_1h_ms = live_ms only makes the switch's fields 0 on every day, as
  eurjpy15-v12's end_1h_ms = live_ms, v14.1); the share 0.96 -> 1 (8); the id v12 -> the `'15min'` v15 (3); the RUN row's `sql` `gold15.sql v19` (1); the other macdx
  rows (`othr`, `other_macdx_1h_rule_rows`) leave out gold's `'1h'` rows under the `'1h'` v15 id (1: `and not (a.interval = '1h' and a.rule =
  'macdx_12_26_9_w600_1h_fade100of120_in_v15')`); and the 1-hour rows after the end (`late1h`, `macdx_1h_rows_after_end_1h`) leave them out too (1: `and a.rule <>
  'macdx_12_26_9_w600_1h_fade100of120_in_v15'`). Without the last two, every `'1h'` row gold1h-v17 recounts would show in gold15-v19 as an other row on every day,
  and as a 1-hour row after the end from 2026-12-10 09:30 UTC (v19.3, s2). Afterwards no code line holds 0.96, fade96, the v12 id or `gold15.sql v12`, and the whole
  text holds no marker but `{{START_MS}}` and `{{END_MS}}` (once each); `mkgold15.py` also counts what it keeps: the stored row (XAU/USD, `'15min'`) once, `'15min'`
  five times, the 15-minute step 900000 fourteen times, the guard's note "1 to 15 minutes after the close" once. gold's `'30min'` rows are not counted by gold15-v19
  (its other rows are `'1h'` and `'15min'` only, as gold-v12's); gold1h-v17 counts them. **The comments of the .sql below its header are gold-v12's** (they speak of
  96%, v41, the v12 id, placeholders to be set and v40's 1-hour form; the header says how to read them). `diff gold-v12.min.sql gold15-v19.min.sql`: the syms line,
  the 5 share lines, the mails' id line, the `othr` line, the `late1h` line and the RUN line only.
- `gold-v12`, `gold30-v14`, `gold30-v15`, `gold1h-v17` and every other file of this folder stay byte for byte (`bash src/build.sh` on 2026-12-10: the md5 of every
  file of this folder and of `supabase/migrations/20261113140000_morning_check_v9_fix.sql`, which build.sh also writes, compared before and after; the v3.md5 check; a
  second build gave the same bytes).

### v19.1 Which statements for which GMO day, the go-live (no switch)

| GMO day key | pairs | gold | shares |
|---|---|---|---|
| 20261209 (v51) | `pairs1h-v18` | `gold1h-v17` | `stocks-v16` |
| **20261210 and later** (v52; key 20261210 holds v52's start) | `pairs1h-v18` | `gold1h-v17` and **`gold15-v19`** | `stocks-v16` |

**The go-live** (v19.4 says where it comes from): `G15_LIVE` = `live_ms` = `end_1h_ms` = the open of the first 15-minute bar v52 judged for gold, **2026-12-10
09:30 UTC (1796895000000)**. It is written in ONE place, `src/build.sh` (v19) (and in the header's comment; `mkgold15.py` stops when the two differ). The GMO day key
20261210 (START_MS 1796850000000, 2026-12-09 21:00 UTC) is the first sent with gold15-v19.

**How key 20261210 reads.** It is not a switch day: nothing stops. gold15-v19's lines of 15-minute bars opened before 09:30 UTC are `not_mailable`
`before_go_live` (v51 did not judge gold's 15-minute chart). gold1h-v17 and pairs1h-v18 read that day as any other: gold's `'15min'` rows are not counted by
gold1h-v17 (its other rows are `'1h'` and `'30min'`) nor by pairs1h-v18 (the five pairs only), and gold's `'1h'` v15 rows are not counted by gold15-v19 (above).
`switch_gap_bars` and `switch_overlap_bars` of gold15-v19 are 0 on that day and every day; `other_macdx_1h_rule_rows` and `macdx_1h_rows_after_end_1h` above 0 are
findings on that day and every day (a gold `'1h'` row of another id, a gold `'15min'` row of another id).

### v19.2 The answer

As gold30-v14's and gold-v12's (v15.2, v12.3): the same columns, rows and fields; SUMMARY 1 row (XAU/USD); RUN `sql` `gold15.sql v19`, `rule`
`macdx_12_26_9_w600_15min_fade100of120_in_v15`, `go_live_utc` and `end_1h_utc` both 2026-12-10 09:30; no `macdx_15min_rows_other_pairs`; bars close at open + 15
minutes. `band_bars` counts the bars where the line was the edge itself; `mark` is the edge itself (v16).

### v19.3 How v19 was tested (2026-12-10, the local bench: PostgreSQL 16.15, Deno 2.9.6; production's own code as it is on main, signal-alerts v52)

`bench/run19.sh` (new; `MC_PSQL` as the other benches): `bench/structure19.py` (new: ASCII, strip, markers, no `;`, no DDL word, the Routine's own word check of step
2 (1), mkgold15.py's changes and kept constants in place, syms holding live_ms = end_1h_ms = G15_LIVE: problems 0), then per seed `bench/gen_gold19.py SEED OUT`
(new: gen_gold12.py's walk on 15-minute bars from 2026-10-18 22:00 UTC instead of 2026-11-01, so that 59 GMO day keys, 20261024 to 20261231 with the Saturday keys,
hold the go-live; gen_gold12.py is unchanged), `deno run -A sim12.ts OUT 1796895000000 1796895000000` (unchanged: the id from `macdhRuleId("15min")`, which is
the v15 one since v49; the entry from `fadeCloseEntryAt` at FADE_SHARE 1; the reads where `twelveCloseDue("15min")` gives the close, 14 a close; the bars opened
before gold's go-live `before_go_live`), and `check12.py OUT --kind gold --load --saturdays --from 20261024 --sql ../gold15-v19.min.sql --live-gold 1796895000000
--end-gold 1796895000000` (unchanged: it also checks on every SUMMARY `go_live_utc`, `end_1h_utc`, `switch_gap_bars` 0, `switch_overlap_bars` 0 and
`macdx_1h_rows_after_end_1h` 0).
- gold15-v19 as built, seeds 5, 3, 1 and 7: 59 GMO days a seed, **DIFFS 0** (100, 91, 96 and 91 lines; 35, 28, 37 and 26 of them `ok`; the others
  `not_mailable`: every entry on a bar opened before G15_LIVE is `not_mailable` `before_go_live` (65, 61, 59 and 65); seed 3's two entries on bars opened Friday
  20:45 UTC after G15_LIVE are `weekend_window`, and seed 7's one on such a bar before it has both reasons). SUMMARY rows with a switch gap or overlap: 0. Key 20261210 on seed 7: three entries before 09:30 UTC `not_mailable` `before_go_live`, two after it `ok`.
  SUMMARY on each seed: 38 OK; 9 CHECK `judgeable_hours_without_a_bar=1` alone (the Monday keys: the bench's bars start at 22:00 UTC on Sundays, so the bar opened
  21:45, which the statement counts as judgeable, is not there; v15.3 saw the same with gold-v12 and gold30-v14); 2 CHECK with `bars_without_600_window` /
  `history_shorter_than_600_before_day` (keys 20261026 and 20261027: fewer than 600 bars behind them); 10 NO_DATA (the Saturday keys: no bar opens from Friday
  21:00 UTC).
- The teeth, on seed 5's 100% rows: gold-v12 (96%, v12's id; check12.py gives its two markers G15_LIVE): **DIFFS 98**; gold15-v19 with only the share put back to
  0.96 (8 places): **DIFFS 106**.
- Rows changed on purpose (`bench/scen19.py`, new; seed 5, the 59 keys; the rows it adds are deleted again at the end):
  - s1: gold `'1h'` rows under the `'1h'` v15 id (51: one a weekday key at 10:00 UTC, and on key 20261210 two more, at 08:00 and 09:00 UTC) and gold `'30min'` rows
    under the `'30min'` v15 id (49) added: **59 of 59 days answer exactly as without them** (every RUN, SUMMARY and LINE row, but the clock fields): every SUMMARY
    as before (OK where it was OK), no `other_macdx_1h_rule_rows`, `macdx_1h_rows_after_end_1h` 0.
  - s2: the same rows with gold15-v19 less mkgold15.py's two changes of the other rows (as gold-v12 has them): `other_macdx_1h_rule_rows` on 49 of the 49 weekday
    keys, `macdx_1h_rows_after_end_1h` above 0 on the 16 keys whose `'1h'` row closed after G15_LIVE. So the two changes are what keep s1 quiet.
  - s3: a gold `'1h'` row under v11's id (96%) on key 20261215: CHECK `macdx_1h_rows_after_end_1h=1; other_macdx_1h_rule_rows=1`. s4: a gold `'15min'` row under
    v12's id (96%) on key 20261216: CHECK `other_macdx_1h_rule_rows=1`, `macdx_1h_rows_after_end_1h` 0.
- The go-live edge (run19.sh's last step and one more structure19.py check, added after the review on 2026-12-10, rerun the same day with the whole run19.sh: exit
  0). No seed has an entry on the bar opened at G15_LIVE (09:30 UTC) or on the one before it (09:15), so the comparison `ot < live_ms` at the go-live was not tried
  by the steps above. The edge step takes seed 7 (its entry on the bar opened 2026-12-10 10:45 UTC) and moves the go-live onto that bar and onto the next one: sim12.ts
  with LIVE, and gold15-v19 with its two G15_LIVE constants (live_ms, end_1h_ms) set to LIVE, keys 20261207 to 20261212. LIVE 10:45 (1796899500000): the entry
  `ok` in sim12.ts, **DIFFS 0** (6 days, 13 lines); LIVE 11:00 (1796900400000): the entry `not_mailable` `before_go_live`, **DIFFS 0**. Its teeth: `ot <= live_ms`
  at 10:45 gives **DIFFS 1**, and the close time `ot + 900000 < live_ms` at 11:00 gives **DIFFS 2**. structure19.py also counts `case when j2.ot < j2.live_ms then
  'before_go_live' end` once (with `<=` in its place it reports a problem).
- On the production database, once (2026-12-10 12:25 UTC, key 20261209, the day before gold's 15-minute go-live, to see the statement work on the real row;
  docs §8.163): RUN `sql_md5` 97178ccf6797357509d3ab05078fb295 and `sql_chars` 24,830, the filled file less its last newline (the file with it: 24,831; the
  Routine sends the newline too, as cat shows it), `range_is_one_gmo_day` true, go-live and end 2026-12-10 09:30. SUMMARY OK: the stored row 1,056 bars (899
  before the day), 96 bars in the day, 96 windows, 7 band bars, 5 expected entries, all 5 `not_mailable` `before_go_live`, mail rows 0, subscriptions 1, other
  macdx rows 0, switch gap and overlap 0. No row of `signal_alerts` was there to match (gold 15-minute mails start with key 20261210).
- Not run: gold15-v19 on production on a day on which v52 judged gold's 15-minute chart (the first is key 20261210; at 15:25 UTC that day no gold 15-minute
  row of `signal_alerts` was there yet, so whether that day has a gold 15-minute mail is not known; the Routine reads that key on 2026-12-11 00:16 UTC with
  gold15-v19 only if prompt-v19 is installed by then, v19.5); other seeds; the Routine's whole prompt end to end.

### v19.4 The go-live constant, files and md5

**The deploy and the go-live** (docs §8.163). PR #316 merged on main as 067c982 (2026-12-10 09:52:36 UTC). Read by the main session from production on 2026-12-10:
v51 (`signal-alerts-v51-2026-12-08`) last answered at 09:53:00 UTC and v52 (`signal-alerts-v52-2026-12-10`) first at 09:54:00 UTC; at 09:54 v52 judged gold's
15-minute bar opened 09:30 UTC (fresh, no entry): **`G15_LIVE` = `live_ms` = `end_1h_ms` = 1796895000000 (2026-12-10 09:30 UTC)**. (The deploy run itself is not
written here.)

**Files** (characters as Python counts them; md5 of the bytes): `gold15-v19.sql` 46,832, e1533aa44706d62d54b268a5ce03c0eb; `gold15-v19.min.sql` 24,827,
77a14f78b1fa9e3d9c8972f4b98e5056; `routine/prompt-v19.txt` 51,325 characters, d7c924b0db7b0653fcf01f3b996f4847. New: `src/mkgold15.py`,
`src/header-gold15-v19.part`, `src/mkprompt19.py`, `bench/structure19.py`, `bench/gen_gold19.py`, `bench/scen19.py`, `bench/run19.sh`; changed: `src/build.sh` (the
v19 block only). Every other file of this folder: byte for byte as before.

### v19.5 How the Routine sends it

`routine/prompt-v19.txt` is prompt-v18 made v19's by `src/mkprompt19.py` (`python3 -I src/mkprompt19.py routine/prompt-v18.txt routine/prompt-v19.txt` in this
folder; each replacement found exactly as often as expected, a count that does not match stops it and writes nothing; it is not part of `src/build.sh`):
- the opening sentence and a v19 rule (the owner's words 「金の命令の判断15分足も追加して」, 2026-12-10, signal-alerts v52, not measured); `gold15-v19` in step 2's
  list; the day's set chosen by START_MS (`V20_FROM` = 1796850000000, key 20261210: `pairs1h-v18`, `gold1h-v17`, `gold15-v19`, `stocks-v16`; key 20261209:
  `pairs1h-v18`, `gold1h-v17`, `stocks-v16`); the RUN `sql` value `gold15.sql v19` and its go-live and end (2026-12-10 09:30); step 3's order from key 20261210:
  (a) `pairs1h-v18` -> (b) `gold1h-v17` -> (b3) `gold15-v19` -> (s) `stocks-v16`; (d)'s watched groups with XAU/USD `'15min'`
  `macdx_12_26_9_w600_15min_fade100of120_in_v15` from 2026-12-10 09:30 UTC; gold15-v19's reading (v19.1, v19.2: the switch fields 0, the other rows and the 1-hour
  rows after the end without gold's `'1h'` v15 rows, the lag about 1 to 14 minutes, not seen on production yet) and key 20261210's reading (bars before 09:30
  `not_mailable` `before_go_live`; gold1h-v17 and pairs1h-v18 unaffected); step 4's bar length (15 minutes), step 5's interval (`'15min'`) and stored row; the
  report's 「金（15分足）」 line from key 20261210 and its 「なし」 line, the fixed sentence 「金の新しい形（15分足・確定100%・逆張り）の判定は数え直していません」 when
  gold15-v19 is not sent, the line limit of an ordinary day from key 20261210 (18, for the two gold 15-minute lines), and 「金の15分足を足した後も」 in what is not
  measured. Also: the Saturday reading's last judgeable Friday bar for 15 minutes (20:30 UTC, as the bench shows: the bar opened 20:45 closes in the weekend window);
  Tuesday 2026-12-15's 「先週金曜」, key 20261211, is a v19 day (prompt-v18 said v18).
- After the review (2026-12-10), two more: (1) gold15-v19's reading says that one gold `'1h'` macdx row not under the `'1h'` v15 id is counted by two or three
  counts (gold15-v19's `other_macdx_1h_rule_rows` and gold1h-v17's `other_macdx_1h_rule_rows`; and, when its bar closed after 2026-12-10 09:30 UTC, which is every
  such row from key 20261211, gold15-v19's `macdx_1h_rows_after_end_1h` too: `late1h` is a part of `othr` there, since end_1h_ms = live_ms; v19.3 s3 shows it), so
  the report does not add them up and writes such a row once, with the names and values of the counts it is in; (2) the v17 rule's sentence on gold's sends,
  「日の鍵 20261208 からは gold1h-v17 だけを送る」, became 「日の鍵 20261208・20261209 は gold1h-v17 だけを送る（日の鍵 20261210 からは gold15-v19.min.sql も送る。v19）」
  (only the text: step 2 (1) chooses the files by START_MS). The SQL did not change.
- Step 1's and step 2's scripts were run for X = 2026-12-10, 12-11, 12-12 and 12-15 (step 1) and for keys 20261209, 20261210 and 20261211 with the names of each set
  and others (step 2, reading this folder's files instead of `origin/main`, the only change): key 20261209 gave pairs1h-v18, gold1h-v17 and stocks-v16 and refused
  gold15-v19; keys 20261210 and 20261211 gave the four and refused gold30-v15 and pairs4-v15; gold15-v19 filled is 24,831 characters.

**To install** (after this folder and docs §8.163 reach main: prompt-v19's list of rules names §8.163, which was not on main when this was written, so first check
that `git show origin/main:docs/OPERATIONS.md | grep '^### 8.163'` finds the heading; before the first 00:16 UTC run that reads key 20261210, Friday 2026-12-11 00:16
UTC): update the Routine's short prompt the same way as v16 and v18 (v16.5, v18.5) so that it points at `routine/prompt-v19.txt` with its md5 **d7c924b0db7b0653fcf01f3b996f4847** (51,325 characters): the
run writes `git show origin/main:scripts/morning-check/routine/prompt-v19.txt` to a temporary file, checks its md5, reads it whole and follows it, and when the md5
differs or the file cannot be read, reports that and checks nothing; the rules the short prompt keeps (read-only, no user_id / e-mail / event_id, no cron.job
command or vault, no docs, git fetch / show only, the Routine unchanged, no workflows, say what was not measured) stay as they are. Until it is installed, the
Routine reads key 20261210 with prompt-v18: gold's 15-minute mails of that day are then not recounted (prompt-v18 lists them under (d) as mails outside the check).
**Installed** on 2026-12-10 15:54:10 UTC (the trigger updated by the main session after PR #317 was squash-merged at 15:53:49 UTC, main c1b1c9d, and
`git show origin/main:docs/OPERATIONS.md | grep '^### 8.163'` found the heading), the same way as v16 and v18 (v16.5, v18.5): the trigger's short prompt (renamed
「毎朝の照合（MACD の逆張り・確定100%・5ペアは1時間足、金は1時間足と15分足、株は銘柄ごとの時間足・火〜土）」) points at `routine/prompt-v19.txt` with its md5
d7c924b0db7b0653fcf01f3b996f4847; the run writes `git show origin/main:scripts/morning-check/routine/prompt-v19.txt` to a temporary file, checks its md5, reads it
whole and follows it. The readback of the installed short prompt matched what was sent (compared by eye, not by a program), and its step 1 run in the main session
gave that md5; `wc -m` printed 90,154 in the session's shell, which sets no locale (it then counts bytes), and 51,325 with `LC_ALL=C.UTF-8` (v18.5's 46,646 was
counted the second way). The first run that reads key 20261210 is Friday 2026-12-11 00:16 UTC.

## v18. The five pairs on their 1-hour chart (written 2026-12-08, with signal-alerts v51)

signal-alerts v51 (the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」; implemented without measuring first, as CLAUDE.md says for a change of the
timeframe of the mails; docs §8.161) judges the MACD fade of all five pairs (USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD) on their **1-hour** chart, read as v40
to v42 read EUR/JPY's, AUD/JPY's and EUR/USD's: GMO's 1-hour day files (BID and ASK), read right after each hourly close and 3 and 5 minutes after
(`gmoIntervalsDue`), judged while fresh (`freshFor("1h")`, 30 minutes), the ended day files kept in `public.gmo_kline_files` under `'1hour'`; a file that is not kept
and that GMO does not give leaves that chart unjudged for the run (v51's `files.hole`). The rule is v49's 100%; the id is the `'1h'` v15 one,
`macdx_12_26_9_w600_1h_fade100of120_in_v15`, gold's since v50 (a row's pair tells them apart); no pair row held it before v51 (read 2026-12-08 about 12:00 UTC: 0
rows of a pair with a bar before 10:00 UTC). The subscriptions are the pairs' `'1h'` macdx rows: EUR/JPY's, AUD/JPY's and EUR/USD's left from v40 to v42 (created
2026-10-12), USD/JPY's and AUD/USD's added at v51's release (2026-12-08 10:23 UTC); the `'5min'` and `'15min'` rows stay and v51 reads none. Gold (v17) and the
shares (v16) are as before.

- **`pairs1h-v18.min.sql`: the five pairs on the 1-hour chart at 100%.** pairs1h-v11's statement (v41 and v42's EUR/JPY, AUD/JPY and EUR/USD on v40's 1-hour form)
  made v51's by `src/mkpairs1h.py` (`src/build.sh` v18), each change counted on the code lines (comment lines are left as they are; a count that does not match stops
  the build): `syms` the five pairs (USD/JPY and AUD/USD added with v41's order and digits), each `live_ms` v51's go-live (`P1H_LIVE`); the other macdx rows counted
  on every interval (`not (a.interval = '1h' and a.rule = <the '1h' v15 id>)`, 1: a pair's `'5min'` or `'15min'` row shows in `other_macdx_1h_rule_rows`); the share
  0.96 -> 1 (8); the id v11 -> the `'1h'` v15 (2); the RUN row's `sql` `pairs1h.sql v18` (1). Afterwards no code line holds 0.96, fade96, `pairs1h.sql v11` or v40's
  go-live. The full `.sql` gets an eight-line header above pairs1h-v11's; **every other comment in it is pairs1h-v11's**: where it gives the share 96%, fade96of120,
  the v11 id, the three pairs or v40's go-live, read 100%, fade100of120, the `'1h'` v15 id, the five pairs and v51's go-live; file, part and README section names and
  the RUN name `pairs1h.sql v11` in those comments are pairs1h-v11's own (the header says so; narrowed 2026-12-08 after the review, the first header said to read
  every "v11" as v15).
- The 1-hour engine, guards, files and day's end are v11's (v40's), which ran for three pairs up to key 20261127. `pairs1h-v11`, `pairs4-v15`, `eurjpy15-v15` and
  every other file stay byte for byte.

### v18.1 Which statements for which GMO day, the switch

| GMO day key | pairs | gold | shares |
|---|---|---|---|
| 20261208 (the pairs' switch day: v50 up to the switch, v51 after it) | `pairs4-v15` (the four pairs' 5-minute bars up to END_5), `eurjpy15-v15` (EUR/JPY's 15-minute bars up to END_15) and **`pairs1h-v18`** (the five pairs' 1-hour bars from LIVE) | `gold1h-v17` | `stocks-v16` |
| **20261209 and later** (v51) | **`pairs1h-v18`** | `gold1h-v17` | `stocks-v16` |

**The switch** (v18.4 says where the values come from): `P1H_LIVE` = `live_ms` = the open of the first 1-hour bar v51 judged for the five pairs, **2026-12-08
10:00 UTC** (1796724000000); END_5 = the end (open + 5 minutes) of the last 5-minute bar v50 judged for the four pairs, **2026-12-08 10:30 UTC** (1796725800000);
END_15 = the end (open + 15 minutes) of the last 15-minute bar v50 judged for EUR/JPY, also **10:30 UTC**. P1H_LIVE is written in ONE place, `src/build.sh` (v18);
END_5 and END_15 are in no statement: the Routine reads them from the prompt. The half hour 10:00 to 10:30 lies in both forms (the 1-hour bar opened 10:00; the
5-minute bars opened 10:00 to 10:25; the 15-minute bars opened 10:00 and 10:15).

**How the switch day reads.** `pairs4-v15`'s lines of 5-minute bars opened at or after END_5 and `eurjpy15-v15`'s lines of 15-minute bars opened at or after END_15
are not v50's (v51 does not judge those charts): an entry there shows as `missing`; the Routine counts them in one line, not as missing. `pairs1h-v18`'s lines of
1-hour bars opened before LIVE are `not_mailable` `before_go_live`. The cross-counts of that day: `pairs1h-v18`'s `other_macdx_1h_rule_rows` of a pair counts its v50
rows (`'5min'`, EUR/JPY's `'15min'`) and should equal `pairs4-v15`'s (EUR/JPY: `eurjpy15-v15`'s) `mail_rows` of that pair; `pairs4-v15`'s `other_macdx_1h_rule_rows`
of a pair counts its v51 `'1h'` rows and should equal `pairs1h-v18`'s `mail_rows` of that pair, and its RUN `macdx_rows_not_5min` their sum over the four pairs;
`eurjpy15-v15`'s `other_macdx_1h_rule_rows` and `macdx_1h_rows_after_end_1h` count EUR/JPY's v51 `'1h'` rows and should both equal `pairs1h-v18`'s EUR/JPY
`mail_rows`. From key 20261209 any `other_macdx_1h_rule_rows` of `pairs1h-v18` above 0 is a finding.

**The 5-minute and 15-minute day files of key 20261208 may not be kept.** v51 reads the pairs' 1-hour chart only (the pairs' subscriptions, read 2026-12-08 about
12:50 UTC, rule and interval only: macdx `'5min'`, `'15min'` and `'1h'`, and spike `'1h'`; v51 reads macdx on `'1h'` only, and spike on `'1h'`), and a day file is
kept when something reads it after the day's end (the app's chart may read one when someone opens it; not checked) (key 20261207's 5-minute files of the four pairs were kept at 2026-12-08 00:00 UTC, while v50 was running; read 2026-12-08 about 11:55 UTC, `fetched_at`
only). If nothing reads key 20261208's 5-minute or 15-minute files after 21:00 UTC, `pairs4-v15` and `eurjpy15-v15` answer NO_DATA for that day (`no BID/ASK 5min
file ...`, `... 15min file ...`), the part of that day before the switch is not recounted, and no later day can do it; the Routine then writes so (not as an
unexpected miss) and writes the count of the signals after the switch as 「数えられない」, not 0. Not checked: whether they are kept (seen at the first Routine run).

### v18.2 The answer

As pairs1h-v11's (v12.1, v11): the same columns, rows and fields; SUMMARY 5 rows (USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD in that order); RUN `sql`
`pairs1h.sql v18`, `rule` `macdx_12_26_9_w600_1h_fade100of120_in_v15`, `go_live_utc` 2026-12-08 10:00; bars close at open + 1 hour; no RUN count of other rows (the
SUMMARY's `other_macdx_1h_rule_rows` per pair is the one count of rows under another id or chart). `band_bars` counts the bars where the line was the edge itself;
`mark` is the edge itself (v16).

### v18.3 How v18 was tested (2026-12-08, the local bench: PostgreSQL 16.15, Deno; production's own code as it is on main, signal-alerts v51)

The v11 bench (`run11.sh`'s pairs half) with v17's two options (`sim11.ts`'s `MC_RULE`, `check11.py`'s `--prod-live`) and one fix in `check11.py`: the statement's
go-live constant is replaced by the bench's pairs go-live or gold's by `--kind`, no longer by the RUN name (the old test `'pairs.sql v11' in t` gave a statement
named `pairs1h.sql v18` gold's go-live; the statements benched before, `pairs-v11`, `gold-v11` and `gold1h-v17`, get the same constant as before). The entries come
from `fadeCloseEntryAt` as it is (FADE_SHARE 1).
- pairs1h-v18 as built (P1H_LIVE 1796724000000; the bench puts its own go-live, 2026-11-18 10:00 UTC, in its place), seeds 3, 1, 5 and 7 (`gen.py SEED OUT`,
  `MC_RULE=macdx_12_26_9_w600_1h_fade100of120_in_v15 deno run -A sim11.ts OUT`, `check11.py OUT --kind pairs --load --saturdays --sql ../pairs1h-v18.min.sql
  --prod-live 1796724000000`): 59 GMO days a seed, the five pairs, **DIFFS 0** (118, 123, 107 and 114 lines; 86, 89, 79 and 85 of them `ok`, the others
  `not_mailable`). SUMMARY on each seed: 250 OK, 45 CHECK `last_day_bar_not_at_day_end` (the Saturday keys).
- The teeth: pairs1h-v11 (96%, v11's id, three pairs) on seed 3's 100% rows: DIFFS 138.
- A USD/JPY `'5min'` v15 row and an AUD/USD `'15min'` v15 row added to seed 3's database (key 20261125): pairs1h-v18's SUMMARY of those two pairs CHECK
  `other_macdx_1h_rule_rows=1`, the other three OK (the two rows deleted again after).
- Not run: the switch day's three pair statements together on the bench; other rows or statements changed on purpose.

### v18.4 The deploy, the switch, the constants, files and md5

**The deploy** (docs §8.161). PR #312 squash-merged 2026-12-08 10:33:28 UTC (main b879852); `deploy-functions.yml` dispatched by hand on main: run 48040964604,
10:33:42 to 10:34:11 UTC, signal-alerts version 59 (10:34:00), live-chart 53, econ-calendar 22.

**The switch** was read from v51's own answers this time (unlike v17.4): `net._http_response`, read by the main session on 2026-12-08 at about 11:06 UTC (the version
string, and per pair the interval, newest, fade.fresh, fade.error and whether an entry; no price):
- v50 (`signal-alerts-v50-2026-12-07`) answered up to 10:34:00 UTC, v51 (`signal-alerts-v51-2026-12-08`) from 10:35:00 UTC.
- v50's last judged 5-minute bar of the four pairs opened 10:25 (closed 10:30): **END_5 = 1796725800000 (2026-12-08 10:30 UTC)**; v50's last judged 15-minute bar of
  EUR/JPY opened 10:15 (closed 10:30): **END_15 = 1796725800000**. (v50's answers had an entry at EUR/JPY's 15-minute bar opened 10:00; `signal_alerts` holds one
  BUY row of that bar, sent 10:15:10 UTC.)
- v51's reads from 10:35 to 10:59 judged no 1-hour bar (none due; not looked into further). v51's first judged 1-hour bar of each of the five pairs opened 10:00
  (judged 11:00 to 11:05, fresh, no error, no entry): **`P1H_LIVE` = `live_ms` = 1796724000000 (2026-12-08 10:00 UTC)**.
- `signal_alerts` with a bar from 2026-12-08 09:00 UTC (pair, interval, rule, side, status and the bar and send times only), read at about 11:08 UTC: the one EUR/JPY
  `'15min'` row above; no pair row on `'5min'` or `'15min'` after the switch, and no `'1h'` row yet (no entry).

**Run once on the production database** (2026-12-08 11:49 UTC, key 20261207: a whole day before the switch, to see the statement run on the real files):
`pairs1h-v18.min.sql` with START_MS 1796590800000 and END_MS 1796677200000: RUN `pairs1h.sql v18`, `sql_md5` 71743001568fa416e02c2f478a3014d9 and 26,717
characters, equal to the filled file's; `go_live_utc` 2026-12-08 10:00; elapsed 0.96 s. The five SUMMARY rows CHECK, each for `other_macdx_1h_rule_rows` only
(USD/JPY 12, EUR/JPY 2, AUD/JPY 6, EUR/USD 5, AUD/USD 8: the pairs' v15 rows of that day, `'5min'` and EUR/JPY's `'15min'`, v49's up to its last answer at 15:23
UTC and v50's from 15:24 UTC, not split by writer; the same numbers as a separate count of `signal_alerts` by pair, interval and rule); for each pair files 70 of 70 (keys 20261028 to 20261207, BID and ASK), `history_ok`, 23 day bars (22:00 to 20:00 UTC),
one subscription. Two LINEs, both `not_mailable` `before_go_live` (EUR/USD SELL at the bar opened 10:00, USD/JPY BUY at the bar opened 14:00), as on any day before
LIVE. Key 20261208 itself is first read by the Routine (its 1-hour files are kept after the day's end).

**Files** (characters as Python counts them; md5 of the bytes): `pairs1h-v18.sql` 47,743, 70a08960fcd0c8e52b59716b56e9ce3d; `pairs1h-v18.min.sql` 26,713,
cfa6fcd4bf4f14d5ebfb8c8b17ac00e9; `routine/prompt-v18.txt` 46,646 characters, 6523c819b105a69db3ddc073bf9bbf8e. Every other `.sql` of this folder: byte for byte as
before but `gold1h-v17.sql`, whose header comment was narrowed (v17.4; its `.min.sql` is unchanged) (`bash src/build.sh` on 2026-12-08: the md5 of every `.sql`
before and after compared, and the v3.md5 check). The review of 2026-12-08 (a workflow: four reviewers, each finding checked by two others) changed only comments of
the full `.sql` files and the prompt; the `.min.sql` files the Routine sends are as benched and run above.

### v18.5 How the Routine sends it

`routine/prompt-v18.txt` is prompt-v17 (v17, never installed: v17.5) made v18's by `src/mkprompt18.py` (`python3 -I src/mkprompt18.py routine/prompt-v17.txt
routine/prompt-v18.txt` in this folder; each replacement found exactly as often as expected, a count that does not match stops it and writes nothing; it is not
part of `src/build.sh`):
- v18: `pairs1h-v18` in step 2's list; the day's set chosen by START_MS (key 20261208, 1796677200000: `pairs4-v15`, `eurjpy15-v15`, `pairs1h-v18`, `gold1h-v17`,
  `stocks-v16`; from key 20261209, 1796763600000: `pairs1h-v18`, `gold1h-v17`, `stocks-v16`); the RUN `sql` value `pairs1h.sql v18` and its go-live; the switch day's
  reading (v18.1, with LIVE, END_5 and END_15 written in, and the NO_DATA of the 5-minute and 15-minute files); the report's pair lines (each pair 「（1時間足）」; on
  key 20261208 the 5-minute and 15-minute lines, the 1-hour lines and the count of the signals after the switch); the lag of the pairs' 1-hour mails (a few seconds
  to about 5 minutes, not seen on production yet); step 3 (d)'s list; Saturday mornings; and 「5ペアを1時間足にした後も」 in what is not measured.
- The v17 review's fixes: key 20261207's gold30-v15 reading (v17.1, corrected) and the report's line for it (「数えられない」); step 5's interval for
  `net._http_response`, chosen by the chart of the bar looked at, not by its open time (the 30-minute bars opened 14:00 and 14:30 on 2026-12-07 are v49's `'30min'`).
- The v18 review's fix: on key 20261208 the report's 5-minute and 15-minute lines take the signal count (`expected_fires`) and the missing count from the SUMMARY
  less the pair's `missing` LINEs opened at or after 10:30 UTC (the SUMMARY counts the whole day); a LINE after 10:30 that is not `missing` is a finding.
- Step 2's script was run for keys 20261207, 20261208 and 20261209 with the names of each set and others (reading this folder's files instead of `origin/main`, the
  only change): it gave each set's files and refused the others.

**Installed** on 2026-12-08 13:31:32 UTC (the trigger updated by the main session after PR #313 was squash-merged at 12:49:03 UTC, main 4d3f8d3), the same way as
v16 (v16.5): the trigger's short prompt (renamed 「毎朝の照合（MACD の逆張り・確定100%・5ペアは1時間足、金は1時間足、株は銘柄ごとの時間足・火〜土）」) points at
`routine/prompt-v18.txt` with its md5 6523c819b105a69db3ddc073bf9bbf8e; the run writes `git show origin/main:scripts/morning-check/routine/prompt-v18.txt` to a
temporary file, checks its md5, reads it whole and follows it. The readback of the installed short prompt matched what was sent (compared by eye, not by a program),
and its step 1 run in the main session gave that md5 and 46,646 characters. The first run that reads key 20261208 is Wednesday 2026-12-09 00:16 UTC.

## v17. Gold on its 1-hour chart again (written 2026-12-07 and 2026-12-08, with signal-alerts v50)

signal-alerts v50 (the owner, 2026-12-07: 「金の判断して1時間足にして」; implemented without measuring first, as CLAUDE.md says for a change of the timeframe of the
mails; docs §8.160) judges gold's MACD fade on its **1-hour** chart again, read as v40 to v47 read it: Twelve Data's 1-hour bars kept in
`public.live_chart_fallback` under `'1h'`, judged from a minute after the close to 30 minutes after it (`freshFor("1h")`). The rule is v49's 100%; the id is
v49's `'1h'` one, `macdx_12_26_9_w600_1h_fade100of120_in_v15`, which no row held before v50. Gold's follows are its `'1h'` macdx rows, which v48 left in place (one,
read on 2026-12-07 beside its `'30min'` twin); the `'30min'` rows stay and v50 reads none. The four pairs, EUR/JPY and the shares are as v16 reads them.

- **`gold1h-v17.min.sql`: gold on the 1-hour chart at 100%.** gold-v11's statement (v40 to v47's gold, sent up to key 20261202) made v50's by `src/mkgold1h.py`
  (`src/build.sh` v17), each change counted on the code lines (comment lines are left as they are; a count that does not match stops the build): the share 0.96 -> 1
  (8 times), the id v11 -> the '1h' v15 (3), the RUN row's `sql` `gold1h.sql v17` (1), `live_ms` v40's go-live -> v50's (`G1H_LIVE`, 1), and the other macdx rows
  read on `'30min'` too (1: `a.interval in ('1h', '30min')`, so a 30-minute row of v48 or v49 shows in `other_macdx_1h_rows` / `other_macdx_1h_rule_rows`).
  Afterwards no code line holds 0.96, fade96, `gold.sql v11` or v40's go-live. The full `.sql` gets an eight-line header above gold-v11's; **every other comment in
  it is gold-v11's**: where it gives the share 96%, fade96of120, the v11 id or v40's go-live, read 100%, fade100of120, the `'1h'` v15 id and v50's go-live; file,
  part and README section names are gold-v11's own; gold-v11's line "THE GO-LIVE CONSTANT IS NOT SET YET" is no longer true (the header says so; narrowed
  2026-12-08 after the v18 review, the first header was five lines and said to read every "v11" as v15).
- `gold-v11`, `gold30-v15` and every other file stay byte for byte.

### v17.1 Which statements for which GMO day, the switch

| GMO day key | four pairs | EUR/JPY | gold | shares |
|---|---|---|---|---|
| 20261207 (gold's switch day: v49 up to the switch, v50 after it) | `pairs4-v15` | `eurjpy15-v15` | `gold30-v15` (its 30-minute bars up to END_30) and **`gold1h-v17`** (its 1-hour bars from LIVE) | `stocks-v16` |
| **20261208 and later** (v50) | `pairs4-v15` | `eurjpy15-v15` | **`gold1h-v17`** | `stocks-v16` |

**The switch** (v17.4 says where the values come from): `G1H_LIVE` = `live_ms` = the open of the first 1-hour bar v50 judged for gold, **2026-12-07 14:00 UTC**;
END_30 = the end (open + 30 minutes) of the last 30-minute bar v49 judged for gold, **2026-12-07 15:00 UTC**. G1H_LIVE is written in ONE place, `src/build.sh` (v17);
END_30 is in no statement (gold30-v15 has no end constant of its own chart): the Routine reads it from the prompt. The hour 14:00 to 15:00 lies in both forms (the
1-hour bar opened 14:00 and the 30-minute bars opened 14:00 and 14:30).

**How the switch day reads.** `gold30-v15` checks gold's 30-minute chart for the whole day: its lines of 30-minute bars opened at or after END_30 (15:00) are
not v49's (v50 does not judge gold's 30-minute chart): an entry there shows as `missing`. v50 writes no `'30min'` stored row (the row was last read at 15:01:01 UTC on
2026-12-07, its newest bar opened 14:30, v17.4), so gold30-v15's SUMMARY answers STALE_ROW for that day (by the statement's code: attention
`judgeable_hours_without_a_bar` and `last_day_bar_not_at_day_end`). **Its LINE rows do not depend on the SUMMARY's status** (corrected 2026-12-08 after the v17 review;
the first text said the 30-minute part was not recounted): every 30-minute bar up to the one opened 14:30 is recounted and read as on any other day; after the switch
there is no stored bar and so no LINE, and the number of 30-minute signals after the switch cannot be counted (the Routine writes 「数えられない」, not 0). Its `other_macdx_1h_rule_rows` and
`macdx_1h_rows_after_end_1h` count gold's 1-hour v50 rows of that day (expected on the switch day only: the Routine compares them with `gold1h-v17`'s `mail_rows`).
`gold1h-v17`'s lines of 1-hour bars opened before LIVE are `not_mailable` `before_go_live`; its `other_macdx_1h_rule_rows` counts gold's 30-minute v49 rows of
that day (expected on the switch day only). From key 20261208 any of them above 0 is a finding.

### v17.2 The answer

As gold-v11's (v11): the same columns, rows and fields; SUMMARY 1 row (XAU/USD); RUN `sql` `gold1h.sql v17`, `rule` `macdx_12_26_9_w600_1h_fade100of120_in_v15`,
`go_live_utc` 2026-12-07 14:00; bars close at open + 1 hour. `band_bars` counts the bars where the line was the edge itself; `mark` is the edge itself (v16).

### v17.3 How v17 was tested (2026-12-07 and 2026-12-08, the local bench: PostgreSQL 16.15, Deno; production's own code as it is on main, signal-alerts v50)

The v11 bench (`run11.sh`'s gold half) with two small options: `sim11.ts` takes the id the rows are written under from `MC_RULE` (default v11's), and `check11.py`
takes `--prod-live MS`, the go-live constant of the statement under test (default v40's). The entries come from `fadeCloseEntryAt` as it is (FADE_SHARE 1).
- gold1h-v17 as built (G1H_LIVE 1796652000000; the bench puts its own go-live, 2026-11-18 09:00 UTC, in its place), seeds 5, 3, 1 and 7 (`gen_gold.py SEED OUT`,
  `MC_RULE=macdx_12_26_9_w600_1h_fade100of120_in_v15 deno run -A sim11.ts OUT`, `check11.py OUT --kind gold --load --saturdays --sql ../gold1h-v17.sql
  --prod-live 1796652000000`): 59 GMO days a seed, **DIFFS 0** (27, 21, 30 and 27 lines). SUMMARY on each seed: 40 OK, 10 CHECK `judgeable_hours_without_a_bar=1`,
  9 NO_DATA.
- The teeth: gold-v11 (96%, v11's id) on seed 5's 100% rows: DIFFS 40.
- A gold `'30min'` macdx row added to seed 5's database: gold1h-v17's SUMMARY of that day CHECK `other_macdx_1h_rule_rows=1` (the row deleted again after). This was
  run on 2026-12-07 with a trial go-live in the statement (the build differs from the one above only in `live_ms`); not run again with the final constant.
- Not run: the switch day's two statements together on the bench; rows or statements changed on purpose beyond the above.

### v17.4 The constants, files and md5

**The deploy** (docs §8.160). PR #310 squash-merged 2026-12-07 15:23:15 UTC (main 28ecc0f); `deploy-functions.yml` dispatched by hand on main: run 47853465118,
15:23:28 to 15:24:07 UTC, signal-alerts version 58 (15:23:55), live-chart 52, econ-calendar 21.

**The switch.** v50's first answers had already left `net._http_response` when the constants were set (read 2026-12-08 00:05 UTC: the records keep about 6 hours;
the oldest kept was 18:06 UTC). So, unlike v15, **the constants were not read from v50's first answers**; they come from these (the main session, 2026-12-08 00:05 to
01:01 UTC):
- the function's logs (`function_edge_logs`: version, count, first and last time only): version 57 (v49) last answered at 15:23:13 UTC, version 58 (v50) first at
  15:24:02 UTC;
- gold's stored rows in `live_chart_fallback` (read time, bar count and newest bar time only; no price): `'30min'` last read 2026-12-07 15:01:01 UTC, newest bar
  opened 14:30 (read on 2026-12-08 00:26 UTC: never read again after the switch); `'1h'` read each hour;
- the code (`twelveCloseDue`, `freshFor`): v49 judged a 30-minute bar from a minute to 20 minutes after its close, so the bar opened 14:30 (closed 15:00) was its to
  judge from 15:01 to 15:20, and the bar opened 15:00 closed at 15:30, after v49's last answer: **END_30 = 1796655600000 (2026-12-07 15:00 UTC)**. v50's first run,
  15:24:02, was 24 minutes after the close of the 1-hour bar opened 14:00, inside `freshFor("1h")` (30 minutes): by the code it judged that bar first, and every hour's
  bar after it: **`G1H_LIVE` = `live_ms` = 1796652000000 (2026-12-07 14:00 UTC)**. Whether v49 judged the 30-minute bar 14:30 and v50 the 1-hour bar 14:00 was not
  read (their answers had gone); no gold macdx row was written on key 20261207 (below), so neither shows in a mail.
- v50's answers still kept, read twice (corrected 2026-12-08 after the v17 review; the first text merged the two reads): at 00:05 UTC the version string only, 744
  answers from 18:06 to 00:05 UTC, all `signal-alerts-v50-2026-12-07`; at 00:26 UTC, for gold only the fields interval, newest, fade.fresh, fade.error and whether an
  entry (no price), the answers from 18:27 to 00:26 UTC: gold read on `'1h'` only (no `'30min'` read), the 1-hour bars opened 18:00 to 22:00 each judged from :01 to
  :28 or :29 (of the bar opened 17:00 only its reads from 18:27 were in the answers read, of the bar opened 23:00 only those from 00:01 to 00:26), fade fresh, no
  error, no entry (444 other reads of those minutes skipped as `judged`).
- `signal_alerts` of key 20261207 (rule, side, status, bar time only): no gold macdx row.

**Run once on the production database** (2026-12-08 01:01 UTC, key 20261207 over): `gold1h-v17.min.sql` with START_MS 1796590800000 and END_MS 1796677200000: RUN
`gold1h.sql v17`, `sql_md5` daf4a8c42bf2818240a15da60ae9332a and 23,355 characters, equal to the filled file's; `go_live_utc` 2026-12-07 14:00; SUMMARY **OK**: 24
day bars (21:00 to 20:00), 1,004 bars before the day, `band_bars` 0, `expected_fires` 0, `mail_rows` 0, one subscription, `other_macdx_1h_rows` 0; no LINE. So no line
of that day tested the go-live constant (no entry on either side of it).

**Files** (characters as Python counts them; md5 of the bytes): `gold1h-v17.sql` 41,721, 321328909e9f6de9cc5dd9c2c7e258dd (the header narrowed on 2026-12-08 after
the v18 review; first built as 41,287 characters, 0f9bb8481a56d838836228724866d894; the `.min.sql` is unchanged); `gold1h-v17.min.sql` 23,351,
7f9be837550513d1ec7ebdf287b2aeba; `routine/prompt-v17.txt` 39,899 characters, 9bffbc51ad9ad5f24c31404aad2f6f02. Every other `.sql` of this folder: byte for byte as
before (`bash src/build.sh` on 2026-12-08: the md5 of every `.sql` before and after compared, and the v3.md5 check), and a second build gave the same bytes.

### v17.5 How the Routine sends it

`routine/prompt-v17.txt`: the v16 prompt with v17: `gold1h-v17` in step 2's list, the day's set chosen by START_MS (key 20261207, 1796590800000: `pairs4-v15`,
`eurjpy15-v15`, `gold30-v15`, `gold1h-v17`, `stocks-v16`; from key 20261208, 1796677200000: `pairs4-v15`, `eurjpy15-v15`, `gold1h-v17`, `stocks-v16`), the RUN
`sql` value `gold1h.sql v17`, the switch day's reading (v17.1, with LIVE and END_30 written in), and the report's gold lines (金（1時間足）; on key 20261207 two gold
lines and the count of the 30-minute entries after the switch).

**The run of 2026-12-08 00:16 UTC** was fired before v17 reached main (the trigger's short prompt still pointed at prompt-v16): read with prompt-v16, key
20261207's gold part is `gold30-v15` only. By the statement's code (v17.1, corrected), that run's gold30-v15 recounted gold's 30-minute bars up to the one opened 14:30
(its LINE rows); its STALE_ROW is for the bars after the switch, which have no stored bar. Gold's 1-hour bars after the switch are not recounted by it. The production
run of v17.4 is the 1-hour part of that day.

**Not installed as v17** (corrected 2026-12-08; the first text said it was installed): before v17 reached main, signal-alerts v51 put the five pairs on their 1-hour
chart (v18), so v17 and v18 go to main together and the Routine goes straight from prompt-v16 to `routine/prompt-v18.txt`, which holds v17 as it is written here
with the review's fixes (v18.5). `routine/prompt-v17.txt` is kept as a record and is not sent.

## v16. Every MACD fade at 100% of the pane's edge (written 2026-12-06, with signal-alerts v49)

signal-alerts v49 (the owner, 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに変更して」; implemented without measuring first, as CLAUDE.md says for a
change of how the mails judge; docs §8.159) judges every MACD fade e-mail at **100%** of the pane's edge instead of 96% (`_shared/macd-fade.ts` FADE_PCT 100,
FADE_SHARE 1): at a closed bar, the MACD line is itself the top (the highest of the line, the signal line, the histogram and 0 over the newest 120 bars; a SELL) or
the bottom (a BUY), and at the close of the bar before it was not. The charts, the reads, the subscriptions and the price in are v48's. The ids are new on every chart:
`macdx_12_26_9_w600_{5min|15min|30min}_fade100of120_in_v15` and `stockmacd_12_26_9_w600_{5min|15min|30min|1h}_fade100of120_in_v9`.

- **The four v16 statements** are the v15 statements of the same charts with the share 0.96 made 1 and the ids and the RUN name made v49's, nothing else, by
  `src/mk100.py` (`src/build.sh` v16; each change counted on the code lines, a count that does not match stops the build; afterwards no code line holds 0.96,
  fade96 or the old RUN name): `pairs4-v15` from `pairs4-v13` (the share 8 times, the id 4, the RUN name 1), `eurjpy15-v15` from `eurjpy15-v12` (8, 3, 1),
  `gold30-v15` from `gold30-v14` (8, 3, 1), `stocks-v16` from `stocks-v13` (no share: the shares are not recounted; the four ids 4, 9, 6 and 6 times, the RUN
  name 1). The full `.sql` files get a four-line header above the one they were made from; **every other comment in them is the v15 statement's** (where it says
  96%, fade96of120 or the old version numbers, read 100%, fade100of120 and v49's ids). `diff pairs4-v13.min.sql pairs4-v15.min.sql`: the 8 share lines, the 4 id
  lines and the RUN line only (the same for the others).
- At 1 the comparisons read `m >= 1 * tn` (tn > 0) and `m <= 1 * bn` (bn < 0): the double 1 times a double is that double, and the top and the bottom are the
  highest and the lowest of a set that holds m, so the line is at the share exactly when it is the edge itself, as the function's `closeEntryAt` at FADE_SHARE 1.
  `band_bars` now counts the bars where the line was the edge itself; `mark` is the edge itself.
- Every older file stays byte for byte (`bash src/build.sh`: the md5 of every `.sql` before and after compared; the v3.md5 check).

### v16.1 Which statements for which GMO day

| GMO day key | four pairs | EUR/JPY | gold | shares |
|---|---|---|---|---|
| 20261203 to 20261206 (v48, 96%) | `pairs4-v13` | `eurjpy15-v12` | `gold30-v14` | `stocks-v13` |
| **20261207 and later** (v49, 100%) | **`pairs4-v15`** | **`eurjpy15-v15`** | **`gold30-v15`** | **`stocks-v16`** |

No switch day and no constant of v16's own: v49 was deployed before the GMO day key 20261207 began (2026-12-06 21:00 UTC; the market opens at about 22:00 UTC), so
no GMO day holds both forms (the deploy, v16.4). The go-live and end constants in `eurjpy15-v15` (2026-11-30 14:45 UTC) and `gold30-v15` (2026-12-02 09:30 and 10:00
UTC) are the timeframe switches of v46 and v48, carried over unchanged; on key 20261207 and later the switch fields are 0. From key 20261207, a row under a 96% id
(`macdx` v13, v12, v14; `stockmacd` v5 to v8) is counted by the other-id fields (`other_macdx_5min_rule_rows`, `other_macdx_1h_rule_rows`, the shares'
`rule_not_its_chart` and `other_stockmacd_rows`): a finding above 0 (v49 writes no 96% id).

### v16.2 The answer

The same as the v15 statement's of each chart (v14.2, v15.2, v13.3): the same columns, rows and fields. RUN `sql` `pairs4.sql v15`, `eurjpy15.sql v15`,
`gold30.sql v15`, `stocks.sql v16`; `rule` (and the shares' `rule_1h`, `rule_5min`, `rule_30min`) v49's ids.

### v16.3 How v16 was tested (2026-12-06, the local bench: PostgreSQL 16.15, Deno; production's own code as it is on the branch, signal-alerts v49)

The benches of v14 and v15, unchanged but for two small changes: `bench/check13.py --rule` (the id of the statement under test; default v13's) and `bench/sim12.ts`
accepting v49's id on '15min' (its guard named v12's only). The simulations take the id from `macdhRuleId` and the entry from `fadeCloseEntryAt` (FADE_SHARE 1),
so the rows they write are v49's.
- `pairs4-v15`, seed 3 (`gen13.py`, `sim13.ts` with live 1795986000000, `check13.py ... --sql ../pairs4-v15.min.sql --insts USD/JPY,AUD/JPY,EUR/USD,AUD/USD --sqlname
  "pairs4.sql v15" --rule macdx_12_26_9_w600_5min_fade100of120_in_v15`): 27 days, 476 lines (329 `ok`, 147 `not_mailable`), the MACD, the edge and the mark compared
  1,428 times, bit for bit 1,428; **DIFFS 0**. SUMMARY 88 OK, 20 CHECK `last_day_bar_not_at_day_end`.
- `eurjpy15-v15`, seed 3 (`gen12.py`, `MC_PAIRS15=EUR/JPY sim12.ts` with 1796049900000, `check12.py --kind pairs ... --insts EUR/JPY --live-pairs 1796049900000
  --end-pairs 1796049900000`): 43 days, 76 lines (51 `ok`, 25 `not_mailable`); **DIFFS 0**. SUMMARY 36 OK, 7 CHECK `last_day_bar_not_at_day_end`.
- `gold30-v15`, seed 5 (`gen_gold12.py 5 OUT 30`, `MC_TF=30min sim12.ts` with 1796203800000, `check12.py --kind gold --tf 30min ... --live-gold 1796203800000
  --end-gold 1796205600000`): 43 days, 45 lines (34 `ok`, 11 `not_mailable`); **DIFFS 0**. SUMMARY 25 OK, 11 CHECK and 7 NO_DATA of the kinds v15.3 lists.
- `stocks-v16`: no bench (the shares are not recounted); the ids and the RUN name checked by `mk100.py`'s counts only.
- Not run: rows or statements changed on purpose (`scen*`, `teeth*`) on the v16 statements; other seeds.
- Not run on the production database before key 20261207 is over (the statements differ from the v15 ones that run there every day only in the share and the ids):
  the Routine's run of Tuesday 2026-12-08 00:16 UTC is the first.

### v16.4 The deploy, files and md5

**The deploy** (docs §8.159). PR #306 squash-merged 2026-12-06 15:37:21 UTC (main 81a413f); the push started no deploy run (as with v48; the reason not known), so
`deploy-functions.yml` was dispatched by hand: run 47668107211, 15:37:58 to 15:38:29 UTC, signal-alerts version 57 (15:38:20), live-chart 51, econ-calendar 20. The
market was closed (Sunday; it opens at about 22:00 UTC) and key 20261207 began at 21:00 UTC: no GMO day holds both forms. Read on 2026-12-07 03:31 UTC (the main
session; `net._http_response`: the version string, and per pair the interval, newest, fade.fresh, fade.error and whether an entry; no price): the 744 answers kept
(21:17 to 03:16 UTC) are all `signal-alerts-v49-2026-12-06`; the records keep about 6 hours, so v49's first answer and v48's last could not be read. `signal_alerts`
of key 20261207 at the same time (pair, interval, rule, status only): every row under a v49 id, none under a 96% id.

**Files** (characters as Python counts them; md5 of the bytes): `pairs4-v15.sql` 56,107, 926bc6aa2f38c1d6531e458d7c15e862; `pairs4-v15.min.sql` 29,082,
acb1c483ab21e91e1c0563f7906c1cb1; `eurjpy15-v15.sql` 53,569, c17eb66e2ad05c4c440e957fd69f2e32; `eurjpy15-v15.min.sql` 28,363, 9d2daf31b718f3c23775981579cc1cfd;
`gold30-v15.sql` 46,642, b1a086b3f5202e394490daf2eeb22c42; `gold30-v15.min.sql` 24,698, 57f4ec5fb948860a520cd379d15850d5; `stocks-v16.sql` 17,872,
f13e7fb223656d45e8486bbc563f1b8a; `stocks-v16.min.sql` 9,202, 25e5ce16e7cbaeb264ed4ed66722ce1b; `routine/prompt-v16.txt` 36,031 characters,
0520fa1789e7e79f2e854e34d9e7f6bc. Every other `.sql` of this folder: byte for byte as before (a rebuild on 2026-12-07 gave the same bytes for every `.sql`).

### v16.5 How the Routine sends it

`routine/prompt-v16.txt`: the v15 prompt with v16: the four statements in step 2's list, the day's set chosen by START_MS (from key 20261207, 1796590800000: `pairs4-v15`,
`eurjpy15-v15`, `gold30-v15`, `stocks-v16`), the RUN `sql` values and the shares' RUN ids, v16's reading (100%, the other-id fields counting the 96% ids, the old
switch constants), and the report's 「確定100%」.

**Installed** on 2026-12-07 06:07 UTC (trigger updated by the main session, after this README reached main; the first run that reads key 20261207 is Tuesday
2026-12-08 00:16 UTC). Not the whole text this time: the Routine holds a short prompt (the rules it keeps, written out) that has the run write
`git show origin/main:scripts/morning-check/routine/prompt-v16.txt` to a temporary file, check its md5 (0520fa1789e7e79f2e854e34d9e7f6bc), read it whole and follow it,
and, when the md5 differs or the file cannot be read, report that and check nothing. This keeps a 36,031-character text from being copied by hand into the trigger.
The readback of the installed short prompt matched what was sent, and its step 1 run in the main session gave that md5.

## v15. Gold on its 30-minute chart (written 2026-12-02, with signal-alerts v48)

signal-alerts v48 (the owner, 2026-12-02, asked that gold be judged on 30-minute bars; implemented without measuring first, as CLAUDE.md says for a change of the
timeframe of the mails; docs §8.158) judges gold's MACD fade on its **30-minute** chart: Twelve Data's own 30-minute series (`interval=30min`), kept by the run in
`public.live_chart_fallback` under `'30min'` (the app's chart makes its 30-minute gold of 15-minute bars and neither reads nor writes that row), judged from a minute after
the close to 20 minutes after it (`freshFor("30min")`), rule id `macdx_12_26_9_w600_30min_fade96of120_in_v14`, followed by gold's `'30min'` macdx rows (a twin of the one
`'1h'` row was added on 2026-12-02 before the merge; the `'1h'` row stays and v48 does not read it). The five pairs and the shares are as v14 reads them.

- **`gold30-v14.min.sql`: gold on the 30-minute chart.** gold-v12's statement (gold on the 15-minute chart with v12's switch from v40's 1-hour form; never sent, a
  record, README v12) made for the 30-minute chart by `src/mkgold30.py`, from the same parts (`src/build.sh` v15) with its own header (`src/header-gold30-v14.part`).
  Its changes, each counted on the code lines (comment lines are left as they are; a count that does not match stops the build): the bar's length 900000 -> 1800000
  (14 times: the closure test, the switch's slots, the weekend window's close time, `day_hours_missing`, the forming bar, the usage day), `'15min'` -> `'30min'`
  (5: the stored row, the mail rows, the subscriptions, the other macdx rows), the id v12 -> v14 (3), the RUN row's `sql` `gold30.sql v14` (1), and the guard's words
  (the row's name; the window production judges a bar in, 1 to 20 minutes after the close). Afterwards no code line holds 900000, `15min` or v12. `diff gold-v12.min.sql
  gold30-v14.min.sql`: those lines only. **The comments of the .sql below its header are gold-v12's** (they speak of 15-minute bars, v41 and v12; the header says so).
- gold-v12's files, and every other file of this folder, stay byte for byte (`bash src/build.sh`; the md5 of every `.sql` before and after compared, and the v3.md5 check).
- `gold-v11.min.sql`: unchanged; sent up to the switch day (key 20261202), v15.1.

### v15.1 Which statements for which GMO day, the switch

| GMO day key | FX pairs | EUR/JPY | gold | shares |
|---|---|---|---|---|
| 20261201 | `pairs4-v13` | `eurjpy15-v12` | `gold-v11` | `stocks-v13` |
| 20261202 (gold's switch day: v47 up to the switch, v48 after it) | `pairs4-v13` | `eurjpy15-v12` | `gold-v11` (its 1-hour bars up to END_1H) and **`gold30-v14`** (its 30-minute bars from LIVE) | `stocks-v13` |
| **20261203 and later** (v48) | `pairs4-v13` | `eurjpy15-v12` | **`gold30-v14`** | `stocks-v13` |

**The switch constants** (`G30_LIVE` = `live_ms`, the open of the first 30-minute bar v48 judged for gold; `G30_END` = `end_1h_ms`, the end, open + 1 h, of the last
1-hour bar v47 judged for gold) are written in ONE place, `src/build.sh` (v15), and come from v48's first answers in `net._http_response` (the version string, and for
gold only the fields interval, newest, fade.fresh, fade.error, skipped / error; no price). See v15.4 for the values.

**How the switch day reads.** `gold-v11` checks gold's 1-hour chart for the whole day (it has no end constant): its lines of 1-hour bars opened at or after END_1H are not
v11's (v48 does not judge gold's 1-hour chart): an entry there shows as `missing`, and gold's SUMMARY as CHECK with it. They are the switch's, not a finding; the Routine
counts them apart (`routine/prompt-v15.txt`). If nothing reads gold's 1-hour bars after the switch (a `'spike'` follow of gold's 1-hour chart existed on 2026-12-02, and the
`'1h'` row was then still updated; whether it keeps being updated was not checked when this was written), `gold-v11` may answer STALE_ROW that day: the Routine then says
the 1-hour part was not recounted. `gold30-v14`'s lines of 30-minute bars opened before LIVE are `not_mailable` `before_go_live`; its `other_macdx_1h_rule_rows` counts
gold's 1-hour v11 rows of that day (expected on the switch day only: the Routine compares it with `gold-v11`'s `mail_rows`); `switch_gap_bars` / `switch_overlap_bars` are
told. From key 20261203 they are findings above 0, and so is `macdx_1h_rows_after_end_1h` on any day.

### v15.2 The answer

As gold-v12's (v12.3): the same columns, rows and fields; SUMMARY 1 row (XAU/USD); RUN `sql` `gold30.sql v14`, `rule` `macdx_12_26_9_w600_30min_fade96of120_in_v14`;
bars close at open + 30 minutes.

### v15.3 How v15 was tested (2026-12-02, the local bench: PostgreSQL 16, Deno)

The v12 bench, made to take the 30-minute chart (the defaults unchanged): `bench/gen_gold12.py SEED OUTDIR 30` (gold's stored `'30min'` row, 30 one-minute steps a bar;
the default output with no third argument was compared with the old script's, md5 equal), `MC_TF=30min deno run -A bench/sim12.ts` (production's own code: the id from
`macdhRuleId("30min")`, the reads where `twelveCloseDue("30min")` gives the close within `freshFor("30min")`: 19 a close), `bench/check12.py --kind gold --tf 30min
--sql ../gold30-v14.min.sql` (the switch's slots in 30-minute steps). `bench/structure15.py`: the structure checks of gold30-v14 (ASCII, strip, markers, no `;`, no DDL
word, the 30-minute constants in place).
- gold-v12 (15 minutes) on the changed bench, seed 5: as before, DIFFS 0 (65 lines, 48 `ok`, 17 `not_mailable`).
- **gold30-v14, seeds 5, 3 and 1 and 7 (43 GMO days a seed, Saturday keys included), the switch at 2026-11-25 10:00 UTC (`live_ms` = `end_1h_ms`): 110 lines, DIFFS
  0** (seed 5: 30 lines, 24 `ok`, 6 `not_mailable` `before_go_live`; seed 3: 23; seed 1: 30; seed 7: 27). SUMMARY per seed (the same on the four): 25 `OK`; 6 `CHECK` with
  `judgeable_hours_without_a_bar=1` alone; 5 `CHECK` with `bars_without_600_window` / `history_shorter_than_600_before_day` (one of them with
  `judgeable_hours_without_a_bar=1` too; the bench's bars start on 2026-11-01, so the first days have fewer than 600 30-minute bars behind them); 7 `NO_DATA` ("the stored
  row holds no closed bar in the range"). gold-v12 on the same bench gives 7 `CHECK` `judgeable_hours_without_a_bar=1` and 7 `NO_DATA` too; which days those are was not
  looked into here.
- The switch shifted, seed 5, keys 20261120 to 20261130: `live_ms` 09:30 with `end_1h_ms` 10:00 (one 30-minute bar judged by both) and `live_ms` 10:30 with `end_1h_ms`
  10:00 (one by neither): DIFFS 0, the switch's fields as worked out by `check12.py`.
- Not run: rows changed on purpose (`scen12.py`) and statements changed on purpose (`teeth12.py`) on the 30-minute statement (they were run on gold-v12, v12.4; their
  times are 15-minute ones). Not run on the production database before the release.

### v15.4 The constants, files and md5

**The switch** (the main session's read of the run's records in `net._http_response` on 2026-12-02: the version string, and for gold only the fields interval,
newest, fade.fresh, fade.error, skipped / error, twelve and bars; no price). signal-alerts v47 last answered at 10:18:00 UTC and v48 first at 10:19:00 UTC (the deploy
run 46859820480, a manual dispatch of `deploy-functions.yml` on main 762d88e, 10:18:41 to 10:19:07 UTC: the push after the merge at 10:12:36 started no run, the reason not
known). v47's reads of gold's 1-hour chart at 10:01 to 10:18 judged the bar opened 09:00 (fade fresh); from 10:19 the 1-hour chart is read with no fade (for a `'spike'`
follow), the bar opened 10:00 never judged by the fade: **`G30_END` = `end_1h_ms` = 1796205600000 (2026-12-02 10:00 UTC)**. v48's first read of gold's 30-minute chart,
at 10:19:00 (19 minutes after the 10:00 close, inside `freshFor("30min")`), judged the bar opened 09:30 (newest 09:30, fresh, no error, Twelve Data's 30-minute series,
1,055 bars), then each half hour's bar from 10:00 on (by 12:31: the bars opened 10:00, 10:30, 11:00, 11:30 and 12:00, each from a minute after its close, fresh, no
error, 1,056 bars): **`G30_LIVE` = `live_ms` = 1796203800000 (2026-12-02 09:30 UTC)**. The 30-minute bar 09:30 to 10:00 was judged by both forms (switch_overlap_bars 1,
switch_gap_bars 0 on key 20261202). Both are written in ONE place, `src/build.sh` (v15), and in the header's comment.

**Run once on the production database** (2026-12-02 12:55 UTC, the main session, key 20261202 not over yet): RUN `gold30.sql v14`, md5 and characters equal to the filled
file's (b630f31935494fae871febd5a57e614c, 24,723), `go_live_utc` 2026-12-02 09:30, `end_1h_utc` 2026-12-02 10:00; SUMMARY STALE_ROW (the day not over: the row's newest
closed bar opened 12:00), `switch_overlap_bars` 1, `switch_gap_bars` 0, `macdx_1h_rows_after_end_1h` 0, `other_macdx_1h_rows` 0, 1,056 bars of history (1,025 before
the day), one subscription; one LINE, a BUY at the bar opened 02:00, `not_mailable` `before_go_live` (before the switch; v47 judged gold on 1 hour then).

**The bench with these constants** (gen_gold12.py ... 30, `MC_TF=30min` sim12.ts with `LIVE_GOLD` 1796203800000, check12.py with `--live-gold 1796203800000 --end-gold
1796205600000` on the built file; the bench's bars run to 2026-12-31, so key 20261202 is inside them): seeds 5, 3, 1 and 7: **DIFFS 0** (30, 23, 30 and 27 lines), one
SUMMARY row with a switch overlap a seed. `bench/structure15.py --released`: problems 0.

**Files** (characters as Python counts them; md5 of the bytes): `gold30-v14.sql` 46,074, eb1cc893129c8d7bcadca4165002814d; `gold30-v14.min.sql` 24,719,
caf314d91f927467a3e22f35c3f0bfc6; `routine/prompt-v15.txt` 31,422 characters, 9ef3d4afea769efda2f09bed637b4ed1. Every other `.sql` of this folder: byte for byte as
before (md5 of each compared before and after the build).

### v15.5 How the Routine sends it

`routine/prompt-v15.txt`: the v14 prompt with gold's switch: `gold30-v14` in step 2's list, the day's set chosen by START_MS (key 20261202: `gold-v11` and `gold30-v14`;
from key 20261203: `gold30-v14`), the RUN `sql` value, the switch day's reading of gold, gold's lines in the report. Installed in the Routine after this README reached
main (the readback of the installed prompt checked by md5).

## v14. EUR/JPY on its 15-minute chart, the other four pairs on the 5-minute chart (written 2026-11-30, with signal-alerts v46)

signal-alerts v46 (`signal-alerts-v46-2026-11-30`, main commit 58dd840) judges EUR/JPY's MACD fade on its **15-minute** chart under v12's id `macdx_12_26_9_w600_15min_fade96of120_in_v12` (the id v41 and v42 used for USD/JPY's and AUD/USD's 15-minute chart); USD/JPY, AUD/JPY, EUR/USD and AUD/USD stay on the 5-minute chart under v13's id, gold on its 1-hour chart under v11's: the owner, 「5ドル円は5分足で判断して。」「ユーロ円は15分足」 (2026-11-30; USD/JPY was on 5-minute bars already). The owner's rule since 2026-11-29: a change of a mail's timeframe is made at once, without measuring first (CLAUDE.md); nothing of the rule was measured for this change.

The statements, both made of parts already here (`src/build.sh`, v14), each with its own `syms` and header only:
- **`pairs4-v13.min.sql`: the four pairs on the 5-minute chart.** `pairs-v13` with EUR/JPY taken out of `syms`. `diff pairs-v13.min.sql pairs4-v13.min.sql`: the `syms` row of EUR/JPY, and the RUN row's `sql` (`pairs4.sql v13`). Nothing else.
- **`eurjpy15-v12.min.sql`: EUR/JPY on the 15-minute chart.** `pairs-v12` with EUR/JPY alone in `syms`, its go-live constant `live_ms` 1796049900000 (2026-11-30 14:45 UTC) and `end_1h_ms` = `live_ms`. `diff pairs-v12.min.sql eurjpy15-v12.min.sql`: the `syms` row, and the RUN row's `sql` (`eurjpy15.sql v12`). Nothing else.
- `gold-v11.min.sql` and `stocks-v13.min.sql`: unchanged, every day.
- `pairs-v13.min.sql`: unchanged; sent on the switch day only (key 20261130), v14.1.

### v14.1 Which statements for which GMO day, the switch, a rollback

| GMO day K | USD/JPY, AUD/JPY, EUR/USD, AUD/USD | EUR/JPY | gold | shares |
|---|---|---|---|---|
| 20261130 (the switch day: v43 / v45 up to the switch, v46 after it) | `pairs-v13` | `pairs-v13` (its 5-minute bars opened before 15:00 UTC, the last v45 judged opened 14:55) and **`eurjpy15-v12`** (its 15-minute bars from 14:45 UTC, `live_ms` 1796049900000) | `gold-v11` | `stocks-v13` |
| **20261201 and later** (v46) | **`pairs4-v13`** | **`eurjpy15-v12`** | `gold-v11` | `stocks-v13` |

**The switch.** v46 first answered at 2026-11-30 15:03:00 UTC and v45 last at 15:02:00 UTC (the main session's read of the run's records in net._http_response: the version string, and for EUR/JPY only the fields interval, newest, fade.fresh, fade.error, skipped / error; no price). v45's last reads of EUR/JPY's 5-minute chart, at 15:00:00 and 15:01:00, judged the bar opened 14:55 (newest 14:55, fresh): EUR/JPY's 5-minute bars from 15:00 on are judged by no one. v46's first read of EUR/JPY's 15-minute chart, at 15:03:00 (3 minutes after the 15:00 close; the reads at 15:00 and 15:01 were v45's), judged the bar opened 14:45 (newest 14:45, fresh, no error): **`live_ms` = 1796049900000 (2026-11-30 14:45 UTC)**, in `src/syms-eurjpy15-v12.part` (the ONE place it is written). The 15-minute bar 14:45 to 15:00 and the 5-minute bars inside it were both judged, each on its own chart (two charts, two ids; neither statement reads the other's). The other four pairs' 5-minute reads at 15:03:00 were v46's, fresh, newest 14:55, as v45's (nothing of theirs changed), and gold's 1-hour read too.

**How the switch day reads.** `pairs-v13` checks EUR/JPY's 5-minute chart for the whole day (it has no end constant): its EUR/JPY lines of 5-minute bars opened at or after 15:00 UTC are not v13's (v46 does not judge EUR/JPY's 5-minute chart): an entry there shows as `missing`, and the SUMMARY of EUR/JPY as CHECK with it. They are the switch's, not a finding; the Routine counts them apart (`routine/prompt-v14.txt`). Every other EUR/JPY line of `pairs-v13` that day (bars opened before 15:00 UTC) is read as on any v13 day. `pairs-v13`'s RUN `macdx_rows_not_5min` and EUR/JPY's SUMMARY `other_macdx_1h_rule_rows` count EUR/JPY's 15-minute rows of that day (v46's, `eurjpy15-v12` checks them): expected on the switch day only. `eurjpy15-v12`'s lines of 15-minute bars opened before 1796049900000 (2026-11-30 14:45 UTC) are `not_mailable` `before_go_live` (v46 had not started). From key 20261201, `pairs4-v13` does not read EUR/JPY at all: a 5-minute macdx row of EUR/JPY is counted in its RUN `macdx_5min_rows_other_pairs` (a finding above 0), and EUR/JPY's 15-minute rows are not counted in it (`macdx_rows_not_5min` counts the four pairs only).

**`end_1h_ms` = `live_ms` in `eurjpy15-v12`.** A v12 field: the end of v40's 1-hour form for the chart. EUR/JPY's 1-hour form ended with v42 (Friday 2026-11-27 21:00 UTC), and v46 follows on from the 5-minute form, not from the 1-hour one. With the two equal, v12's switch fields read 0 on every day (`switch_gap_bars`, `switch_overlap_bars`: no 15-minute slot lies between them), and a 1-hour macdx row of EUR/JPY whose bar closed after `live_ms` is a finding (`macdx_1h_rows_after_end_1h`). The 5-minute rows are not counted by `eurjpy15-v12` (v12 counts `'1h'` and `'15min'` rows only).

**The subscriptions.** v46 reads EUR/JPY's `'15min'` macdx rows. One was added on 2026-11-30 before the release (before the merge at 15:01 UTC; the exact minute was not noted), a copy of the `'5min'` row (the main session; `insert ... select` from that row, `on conflict do nothing`; only pair, interval, rule and lang printed). The `'5min'` row stays (v46 does not read it; deleting it is the owner's call). `eurjpy15-v12` counts the `'15min'` rows (`back1-v12.part` `subs`), `pairs4-v13` the four pairs' `'5min'` rows.

**A rollback** (v46 back to v45: EUR/JPY on `'5min'` again): on the GMO days the v46 window touches, `pairs-v13` (the five) and `eurjpy15-v12`; `eurjpy15-v12`'s lines after v46's last judged bar are not v12's, `pairs-v13`'s EUR/JPY lines inside the window are not v13's. After the window, `pairs-v13` alone (as before v14). Not written as a prompt (none needed so far).

### v14.2 The answer

As v13's (`pairs4-v13`) and v12's (`eurjpy15-v12`): the same columns, rows and fields (v13.3, v12.3). `pairs4-v13`'s SUMMARY has 4 rows (USD/JPY, AUD/JPY, EUR/USD, AUD/USD), `eurjpy15-v12`'s 1 row (EUR/JPY). The RUN rows' `sql`: `pairs4.sql v13`, `eurjpy15.sql v12`. `eurjpy15-v12`'s bars close at open + 15 minutes; its RUN has `go_live_utc` and `end_1h_utc` (both 2026-11-30 14:45) and `macdx_15min_rows_other_pairs` (0 on a clean day).

### v14.3 How v14 was tested (2026-11-30, the local bench: PostgreSQL 16, Deno; `bench/run14.sh`)

With the function's code of v46 (main 58dd840): `sim13.ts` takes the pairs on `'5min'` from `MACDH_INTERVAL_OF` (since v46 the four), and `sim12.ts` takes its 15-minute pairs from `MC_PAIRS15` (EUR/JPY here; its default stays v41's two). `check13.py` and `check12.py` take the statement (`--sql`), its pairs (`--insts`) and, for v13, the RUN's `sql` (`--sqlname`); their defaults are as before. `check12.py` knows EUR/JPY's two followers (`sim12.ts`). `run14.sh` plays EUR/JPY with the go-live instant of the statement, `MC_LIVE_EURJPY` = 1796049900000 (2026-11-30 14:45 UTC; the bench's bars run from 2026-11-12, so the switch day is inside them), and gives the same instant to `check12.py` as `--live-pairs` and `--end-pairs` (`end_1h_ms` = `live_ms`, v14.1).
- **`pairs4-v13`**, seeds 3, 1 and 7 (27 GMO days a seed, keys 20261119 to 20261219): 445, 445 and 444 lines, **days that differ 0** (seed 3: 297 `ok`, 148 `not_mailable`); `macd`, the edge and `mark` bit for bit on every one compared (1,335, 1,335 and 1,332); SUMMARY 88 `OK` and 20 `CHECK` a seed, all `last_day_bar_not_at_day_end` on the Saturday keys (as v13's, v13.4).
- **`eurjpy15-v12`**, seeds 3, 1 and 7 (43 GMO days a seed), with the constant as it is: 60, 53 and 67 lines, **days that differ 0** (seed 3: 42 `ok`, 18 `not_mailable`: `before_go_live` and one `weekend_window`); SUMMARY 36 `OK` and 7 `CHECK` (`last_day_bar_not_at_day_end`, the Saturday keys) a seed; no SUMMARY row with a switch gap or overlap.
- Before the constant was set (the marker in), the same comparison with the bench's own instant (2026-11-25 10:00 UTC), seeds 5, 1 and 7: 61, 53 and 67 lines, days that differ 0.
- Since v46, `run13.sh`'s default (`pairs-v13`, five pairs) shows EUR/JPY's 5-minute entries as differences: `sim13.ts` no longer plays EUR/JPY on `'5min'` (production does not).
- Not run on the production database before the release of v14 (v14.6).

### v14.4 Files and md5

- `pairs4-v13.sql`: md5 `65ebd2bf6a36a322d3013e9ff8af6199`, 55,538 characters
- `pairs4-v13.min.sql`: md5 `32280f7064f9c73b93cf9d5044046476`, 29,102 characters
- `eurjpy15-v12.sql`: md5 `ae560795ced36b1f3bf9140b516dedc2`, 52,995 characters
- `eurjpy15-v12.min.sql`: md5 `8a567a1309e0475ed721d6daef8a880a`, 28,384 characters
- Every other file came out of `bash src/build.sh` byte for byte as before (`git status`: only the new files, `src/build.sh` and this README changed; the v3.md5 check passed).

### v14.5 How the Routine sends it

`routine/prompt-v14.txt` (the v13 prompt with: the two new names in step 2's list and the day's set chosen by START_MS, key 20261130 `pairs-v13` + `eurjpy15-v12`, from key 20261201 `pairs4-v13` + `eurjpy15-v12`; the RUN `sql` values; the switch day's reading of EUR/JPY; EUR/JPY's line in the report). Installed in the Routine after this README reached main (v14.5; the readback of the installed prompt checked by md5).

### v14.6 Not tested / limits

- Not run against the production database before the first Routine run (the switch day's files are kept only once the day has ended; the first run is Tuesday 2026-12-01 00:16 UTC).
- No rows-changed-on-purpose scenarios (`scen*.py`) and no statements-changed-on-purpose runs (`teeth*.py`) were made for v14: the two statements are v13's and v12's statements with another `syms`, and those were run there (v13.4, v12.4). The bench compares the lines only.
- The switch day's split of EUR/JPY's lines is the Routine's reading, not the statement's: `pairs-v13` has no end constant.
- Nothing of the rule was measured on EUR/JPY's 15-minute chart for v46. The 15-minute run of record (2024-01-01 to 2026-11-10, docs §8.156) is the old measurement, not a new one.

## v13. The MACD fade on the 5-minute chart of the five pairs (written 2026-11-29, after signal-alerts v43 first answered and before the first bar it can judge)

**Not in use yet.** signal-alerts v43 (`signal-alerts-v43-2026-11-27`, main commit 059d77e) judges the MACD fade of the five pairs on their **5-minute** chart: the owner, 「fxと金は全て5分足に切り替えて」 (2026-11-26), then 「いや、もう本番変えて。 5分足に」, then 「金は1時間足で判断して」 (2026-11-27: gold stays on its 1-hour chart), and for the shares 「信越化学工業 のメールは1時間足で判断して」 (2026-11-27), then, for signal-alerts v44 (`signal-alerts-v44-2026-11-29`), 「ホンダは5分足で判断してメール。」 and 「レーザーテックは15分足で判断して。三菱商事は5分足で判断して。」「日立製作所 は15分足で判断して 任天堂は一時間足で判断して」 (2026-11-29) (the owner's words as `signal-alerts/indicators.ts`, `stocks.ts` and `index.ts` quote them). The rule is v12's on another chart (`_shared/macd-fade.ts` `fadeCloseEntryAt`, unchanged): at a closed bar, on the 600 closed bars ending there, the MACD(12, 26, 9) line at **96%** of the top or bottom edge of the pane of the newest 120 bars (on 5-minute bars, 10 hours) and not one bar earlier; the side is the **fade** (top SELL, bottom BUY); one e-mail; the price in is the pair's **ask close on a BUY and bid close on a SELL** of the 5-minute bar (`fadeQuotes`, `ridePaidAt`); no stop and no target. Rule id **`macdx_12_26_9_w600_5min_fade96of120_in_v13`** (`macdhRuleId("5min")` = `fadeRuleId("macdx", "5min", MACDH_FADE_VERSION_OF["5min"] = 13)`), `signal_alerts` rows on **`'5min'`**. Gold: v40's 1-hour form, unchanged (`gold-v11` every day). The shares (signal-alerts v44, v13.8): **4063.T and 7974.T on their 1-hour chart** under **`stockmacd_12_26_9_w600_1h_fade96of120_in_v6`** (rows on `'1h'`), **7267.T and 8058.T on their 5-minute chart** under **`stockmacd_12_26_9_w600_5min_fade96of120_in_v7`** (rows on `'5min'`), every other share on its 15-minute chart under v42's `stockmacd_12_26_9_w600_15min_fade96of120_in_v5` (`'15min'`); the four stay followed by their `'15min'` subscription rows (`index.ts` maps each to its share's chart, `stockmacdChartOf`). Nothing of the fade has been measured on 5-minute bars (v43's mail says so); these statements check that the mails went out as the rule says, nothing else.

The statements:
- **`pairs-v13.min.sql`: the five pairs on the 5-minute chart.** v12's statement (`pairs-v12`) on 5-minute bars: its own copies of every part that holds an interval-dependent constant or a v13-only field (v13.2), the five pairs in `syms`, no switch fields (no end constant, v13.1), and three new counts in the RUN row (v13.3). The engine parts (`engine-head-v4`, `engine-closes`, `engine-rec-v4`) are shared as they are.
- **`gold-v11.min.sql`**: unchanged, every day (v43 judges gold as v40 to v42 did).
- **`stocks-v13.min.sql`**: `stocks-v12` with each share on its own chart (v13.3). The shares' bars are not stored, so nothing is recounted: every report says 「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」.

With comments: `pairs-v13.sql`, `stocks-v13.sql`. Built by `bash src/build.sh` like the others; every v3 to v12 file, `pairs1h-v11.*`, the v9 function sources, `src/install-v9*.sql` and the two v9 migrations came out byte for byte as before (v13.4). The Routine's prompt for it is `routine/prompt-v13.txt` (v13.6); it goes in only after the go-live constant is confirmed (v13.1).

**What it checks, and what it does not.** That every fade e-mail of the five pairs on the 5-minute chart went out where the rule says (the bar, the side), at the price production must have put in (the ask / bid close of the stored 5-minute file), one side a bar, with no stop and no target, with `closed_at` the bar's open + 5 minutes and `sent_at` within the 10 minutes after the close (v13.3); that no macdx row of the five is on another chart or under another id, and that no other pair (nor gold) has a 5-minute macdx row (the RUN row's counts); for the shares, the rows among themselves and each on its own chart. It does **not** measure win rate, profit or loss, and it says nothing of where a price goes after the mail.

### v13.1 Which statements for which GMO day, the go-live constant, no switch day, a rollback

| GMO day K | USD/JPY, AUD/USD | EUR/JPY, AUD/JPY, EUR/USD | gold | shares |
|---|---|---|---|---|
| 20261121 to 20261127 (v41 / v42, after v12's switch day) | `pairs-v12` | `pairs1h-v11` | `gold-v11` | `stocks-v12` |
| **20261130 and later** (v43) | **`pairs-v13`** | **`pairs-v13`** | `gold-v11` | **`stocks-v13`** |

(No `pairs-v12`, `pairs1h-v11`, `pairs-v11` or `stocks-v12` from key 20261130 on.) **There is no switch day.** v43 first answered at 2026-11-29 08:04:00 UTC and v42 last at 08:03:00 UTC (the main session's read of the run's records, not read here); the FX market was shut from Friday 2026-11-27 21:00 UTC to Sunday 2026-11-29 about 22:00 UTC, and the run judges nothing while `isPossiblyClosed` (market-hours.ts:35-43; index.ts:924). So GMO day 20261127 is wholly v42's, key 20261128 (the Saturday key: at most the Friday 21:00 to 21:55 bars, all in the weekend window; v7 saw production's Saturday keys stored with 0 bars, 2026-10-26) was judged by neither, key 20261129 (a JST Sunday) is never stored, and GMO day 20261130 (2026-11-29 21:00 to 2026-11-30 21:00 UTC) is wholly v43's. Hence **no end constant** (v12's `end_1h_ms`), and none of v12's switch fields (`end_1h_utc`, `switch_gap_bars`, `switch_overlap_bars`, `macdx_1h_rows_after_end_1h`, the CTEs `late1h` and `swb`) is in `pairs-v13`.

**The go-live constant** `live_ms` = **1795986000000** (2026-11-29 21:00 UTC, the start of GMO day 20261130), the same for the five pairs, written in ONE place: the five rows of `src/syms-pairs-v13.part`. Chosen from the brief's facts above: v43 answered from 08:04 UTC that day, before any bar of GMO day 20261130, and v42 judged nothing after Friday 21:00 UTC, so the first 5-minute bar v43 could judge is in GMO day 20261130; its start is taken (the market opens about 22:00 UTC; a Sunday bar opened 21:00 to 21:50 would close inside the weekend window, `weekend_window`, whatever the constant; one opened 21:55 closes at 22:00 and is judged: with `live_ms` at 21:00 it is due, so the constant must not be later than the first bar v43 judged). It is **to be confirmed** by the main session against v43's first judged 5-minute bars after the open (2026-11-29 about 22:20 UTC; not done here: no production read). If it must change: write the number in the five rows of `src/syms-pairs-v13.part` (and its time in the comments of `src/syms-pairs-v13.part` and `src/header-pairs-v13.part`), run `bash src/build.sh`, check that nothing else changed (`git status`, the `v3.md5` check), run `MC_LIVE_MS=<the number> python3 -I bench/structure13.py` and the bench with `MC_LIVE_MS` set (`bench/run13.sh` reads it); change the Routine's prompts, which state the time as the expected value: `routine/prompt-v13.txt` (the v13 line and the LIVE line of 「見る決まり」, step 2 ③'s `go_live_utc` of pairs-v13, and step 4's `before_go_live` of pairs-v13) and `routine/prompt-v13-rollback.txt` (its LIVE line); `V13_FROM` in both preparation scripts is the start of key 20261130 and selects the day, not the bar, so it stays; then fill in v13.5's md5 and characters (the statements' and the prompts').

**Which files hold a GMO day and its history (from the code).** The 5-minute day files are `public.gmo_kline_files` rows with `interval` **`'5min'`** (`GMO_INTERVALS['5min'].name`, track-outcomes/quotes.ts:75), BID and ASK. File K holds the bars opened K-1 21:00 .. K 20:55 UTC (the 21:00 UTC roll of every version's head; the code does not assert where GMO's day rolls, indicators.ts:1160: "GMO's trading day rolls at 06:00 or 07:00 JST"; the brief gives GMO day 20261127 as 2026-11-26 21:00 to 2026-11-27 21:00 UTC): 288 bars on a whole day, a Monday key from Sunday 22:00 UTC in the bench's winter hours (276), a Saturday key the Friday 21:00 to 21:55 bars (12) in the bench's model of winter hours (`gen13.py`; not read from production: v7 saw production's Saturday keys stored with 0 bars, 2026-10-26, and with a 0-bar Saturday file a Monday key's first bar still needs K-5, 1 + 0 + 288 + 288 = 577 < 601; a 0-bar file is a stored row, so `history_files_missing` does not count it). The history is what production's walk reads (`fetchRecentQuotes`, analyze/price-source.ts:181-229, asked for `HISTORY_BARS + 1` = 601 bars, index.ts:1452, live-chart/logic.ts:268): 288 bars a day (price-source.ts:197, the bar 300000 ms, :251) -> 3 open days (:198) -> `ceil(3 * 7 / 5) + 2` = 7 days (:199), and `dateKeys` pads the old end by a day (track-outcomes/quotes.ts:146): the JST day keys from the read's JST day minus 8 to today, newest first, the JST Sundays skipped (price-source.ts:213-215), stopping as soon as it holds 601 usable bars (:225). So `head-v13` loads the keys from K-8 (`from_key`). Measured with the function's own walk on the bench's whole week (sim13.ts records the oldest key it asked for at each GMO day's first bar): back to K-5 on a Monday, Tuesday or Wednesday key (the Saturday key's 12 bars and the skipped Sunday key make the difference), K-3 on a Thursday or Friday key (v13.4). `history_files_missing` counts, as v7.6 did, only the missing files that walk would read for the range's first bar (`newer_bars < 601`). (`klinePreloadDays("5min", 601)` = 6, indicators.ts:1359-1366, is what a run preloads from the table, not how far the walk reaches; a key the walk needs beyond it is read from GMO and kept, index.ts:996-1022.)

**The 5-minute chart's reads (from the code).** `gmoIntervalsDue` has `'5min'` at the minutes with minute % 5 in {0, 1, 3} (indicators.ts:1164-1172), `latestCloseMs("5min", now)` = now floored to 5 minutes (:1180-1184; `LIVE_STEP_MS['5min']` = 300000, live-chart/logic.ts:85), and the run expects as the newest closed bar the one that opened 5 minutes before that close (index.ts:1424): so each 5-minute close is read a second into the minutes +0, +1 and +3 after it (`startWaitMs`), all three within `freshFor("5min")` = 10 minutes (indicators.ts:459-460; index.ts:1224-1229). The sweep does nothing while `isPossiblyClosed` (Friday from 21:00, Saturday, Sunday before 22:00 UTC; market-hours.ts:35-43, index.ts:924), so the bars never judged are those whose **close** (open + 5 min) lies in [Friday 21:00, Sunday 22:00) UTC: the Friday bars opened 20:55 to 21:55 (`weekend_window`); a Friday bar opened 20:45 or 20:50 closes before 21:00 and is judged (bench scenario p37). The closure test of `usableBars` is `barInsideClosure(open, 300000)` (track-outcomes/quotes.ts:228-234, market-hours.ts:148-153).

**A rollback** (v43 / v44 back to v42's charts: `MACDH_INTERVAL_OF` and `STOCKMACD_CHART_OF` as in v42, every share on `'15min'`) is read with `routine/prompt-v13-rollback.txt` (v13.6): on the GMO days the v43 window touches (from v43's first answer to v42's first answer again, from key 20261130 on), both sets (`pairs-v13`, `gold-v11`, `stocks-v13` and `pairs-v12`, `pairs1h-v11`, `stocks-v12`); after the window, the v12 set only. `pairs-v13`'s lines of 5-minute bars opened after v43's last judged bar are not v13's (its statements have a start and no end); `pairs-v12`'s and `pairs1h-v11`'s lines of bars opened from `live_ms` to v42's first judged bar again are not theirs; v42's rows after the window count in `pairs-v13`'s `macdx_rows_not_5min` (expected then). The window's values are written at the rollback (〔…〕).

### v13.2 What differs from v12 (`diff pairs-v12.min.sql pairs-v13.min.sql`), and why

| what | v12 (`pairs-v12`) | v13 (`pairs-v13`) | production code it mirrors (HEAD 503e8e8 = main 059d77e) |
|---|---|---|---|
| the pairs (`syms`) | USD/JPY, AUD/USD (`live_ms`, `end_1h_ms`) | the five: USD/JPY 1, EUR/JPY 2, AUD/JPY 3, EUR/USD 4, AUD/USD 5 (ord), decimals 3, 3, 3, 5, 5; `live_ms` 1795986000000 each; no `end_1h_ms` | `MACDH_INTERVAL_OF` (indicators.ts:364-371: the five on `"5min"`, gold `"1h"`) |
| history reach (`from_key`) | `- 13` days (`head-v7.part`) | `- 8` days (`head-v13.part`) | `fetchRecentQuotes` for 601 5-minute bars, v13.1 |
| the files (`f.interval`) | `'15min'` | `'5min'` (`front-pairs-v13.part`) | `GMO_INTERVALS['5min'].name` (track-outcomes/quotes.ts:75) |
| closure test (`usableBars`) | `ot + 899999` | `ot + 299999` | `barInsideClosure(open, 5 min)`; `DAY_KEYED_MS['5min']` (analyze/price-source.ts:251) |
| the day's end (`last_day_bar_not_at_day_end`) | `END_MS - 900000` (`dayend-pairs-v7.part`) | `END_MS - 300000` (`dayend-pairs-v13.part`) | the last 5-minute bar of a GMO day opens 20:55 UTC |
| weekend window, close time | `ot + 900000` | `ot + 300000` (`back2-v13.part`) | v13.1 (the reads) |
| `day_hours_missing` step | `/ 900000` | `/ 300000` (the name kept: it counts 5-minute slots) | - |
| the mails read | `'15min'`, `..._15min_fade96of120_in_v12` | `'5min'`, `macdx_12_26_9_w600_5min_fade96of120_in_v13` (`back1-v13.part`) | `macdhRuleId("5min")` (indicators.ts:223, :399-404; _shared/macd-fade.ts:56-57) |
| the mails' close and send times | read only into `lag_min_s` / `lag_max_s` (`sent_at - closed_at`) | also held against the code: `closed_at_not_bar_close` (`closed_at` not the open + 5 min) and `sent_outside_window` (`sent_at` before the close or more than 10 minutes after it, from the open + 5 min), `back1-v13.part` (`mails`: `n_cl`, `n_win`) and `back2-v13.part` (v13.3) | `fadeAtClose` / `fadeSignal` / `signalRow` (`closeMs` = newest + step), index.ts:1424 and :1487 (a bar judged only in the 5 minutes after its close), `freshFor("5min")` = 10 minutes (indicators.ts:459-460), `deliver` (index.ts:751: `sent_at` at the send) |
| subscriptions counted | `'15min'` `macdx` | `'5min'` `macdx` (the pairs' old `'15min'` / `'1h'` rows are not counted: v43 reads none, `isMacdhChart`) | indicators.ts:389-390 |
| other macdx rows of a pair (`other_macdx_1h_rows`, attention `other_macdx_1h_rule_rows=N`; names kept) | `'1h'` and `'15min'` rows not (`'15min'`, v12 id) | every macdx row of the pair in the day not (`'5min'`, v13 id), on ANY chart | v43 writes the five's rows on `'5min'` under v13 only |
| the switch (`end_1h_ms`, `late1h`, `swb`; SUMMARY `macdx_1h_rows_after_end_1h`, `end_1h_utc`, `switch_gap_bars`, `switch_overlap_bars`; RUN `end_1h_utc`) | in | **gone** (no switch day, v13.1) | - |
| RUN | `pairs.sql v12`, the v12 id, `macdx_15min_rows_other_pairs` | `pairs.sql v13`, the v13 id, `macdx_rows_not_5min`, `macdx_5min_rows_other_pairs`, `other_macdx_5min_rule_rows` (v13.3) | - |
| texts | `no BID/ASK 15min file` | `no BID/ASK 5min file` (`guard-pairs-v13.part`) | - |
| the guards' counts `gkb` and `gmerge` | v7's text | **the same counts, written to be planned in linear time** (`guard-pairs-v13.part`; `us` also carries `date_key`, `front-pairs-v13.part`) | - (see below) |

**Why the guards were rewritten.** On 5-minute bars (five pairs, 9 days of files: some 10,000 bars a statement) v7's guard text took most of the time: PostgreSQL planned `gkb`'s join of `mg` and `us` on (symbol, seq) as a nested loop over every pair of bars (some 18.5 s of a 38 s bench day, `explain analyze`), and `gmerge`'s per-pair `not exists` of an ASK bar's BID bar likewise (some 13 s). v13 counts the same things in a form planned in linear time: `gkb` from `us` alone (which carries the `date_key` of the BID row it came from, mg's: one `us` row for each `mg` row, so the same rows), `gmerge` from per-symbol counts (`gm_bid`, `gm_n`, `gm_ask`, `gm_dup`) joined by symbol. A bench day then took about 5 s (v13.4). The counts are pinned by the days' comparison (every guard field of a whole day: `history_files_missing` absent, `files_expected`) and by scenarios p24 to p29 (`history_files_missing=2`, a key the walk never reads not counted, `day_hours_missing=3`, `closure_dropped=2`, `merge_dropped=2`, `duplicate_bars=1`). v7's and v12's files keep v7's text (byte for byte).

Unchanged (shared): the engine (`engine-head-v4`, `engine-closes`, `engine-rec-v4`: 600-entry windows, the Pine recursion, the 120-position pane), BACK 1's decision and `near_edge` (`back1-v13.part` is `back1-v12.part` with the rows read, the comments, the new `n_cl` / `n_win` counts in `mails` (v13.3), and without the CTEs `late1h` and `swb` (v13.1); the decision and `near_edge` themselves are unchanged), BACK 2's verdicts and words, the GMO day roll at 21:00 UTC, the 601 bars of the walk, the `not_mailable` reasons. New parts: `header-pairs-v13`, `head-v13`, `syms-pairs-v13`, `front-pairs-v13`, `back1-v13`, `guard-pairs-v13`, `dayend-pairs-v13`, `back2-v13`; the shares: `header-stocks-v13`, `stocks-v13`. `back2-v13` is used by `pairs-v13` alone, so its RUN counts are written in the part (no `{{RUN_OTHER_PAIRS}}` slot) and the file has no marker but `{{START_MS}}` / `{{END_MS}}`.

### v13.3 The answer

**`pairs-v13`**: v12's columns, words and fields (v12.3, v11.3) on 5-minute bars, with:
- RUN: `sql` `pairs.sql v13`, `rule` `macdx_12_26_9_w600_5min_fade96of120_in_v13`, `go_live_utc` (`2026-11-29 21:00`), and three counts of the day's `signal_alerts` rows (`kind = 'signal'`, `rule like 'macdx%'`, the bar's open in the range; no `user_id` / `event_id` is read), **each a finding above 0 on every day** (v43 writes none of them): **`macdx_rows_not_5min`** (rows of the five pairs on a chart that is not `'5min'`, any id: v42's 15-minute and 1-hour fade rows, the v13 id on another chart), **`macdx_5min_rows_other_pairs`** (rows on `'5min'` of a pair not among the five: gold or any other, any id; gold-v11 reads gold's `'1h'` rows only), **`other_macdx_5min_rule_rows`** (rows of the five on `'5min'` under another id). No `end_1h_utc`. The RUN row stays `info`: the counts are read from it.
- SUMMARY (five rows): v12's fields without the switch's (`macdx_1h_rows_after_end_1h`, `end_1h_utc`, `switch_gap_bars`, `switch_overlap_bars`); `go_live_utc` kept; `other_macdx_1h_rows` / `other_macdx_1h_rule_rows` (names kept) count the pair's macdx rows of the day that are not the v13 id on `'5min'`, on any chart (so a row counted in `macdx_rows_not_5min` or `other_macdx_5min_rule_rows` also makes its pair's SUMMARY `CHECK`). `day_hours_missing` counts 5-minute slots; `guard.files_expected` is 2 a key from K-8 to K, Sundays left out. New (the fix round after the review, its R1): **`closed_at_not_bar_close`** (the day's rows of this rule whose `closed_at` is not the bar's open + 5 minutes: `fadeAtClose` makes the signal with `closeMs` = newest + step and `signalRow` writes `closed_at` from it) and **`sent_outside_window`** (the rows whose `sent_at` is before the bar's close or more than 10 minutes after it, measured from the open + 5 min, not from the row's own `closed_at`, which a wrong row would move), each `=N` in `attention` above 0 (`CHECK`). Why 10 minutes: a 5-minute bar is judged only by a run whose clock is in the 5 minutes after its close (the newest closed bar the run expects, index.ts:1424, :1487) and fresh (`freshFor("5min")` = 10 minutes, indicators.ts:459-460), and its mail is sent inside that run (`deliver` stamps `sent_at` at the send, index.ts:751), which the platform stops at 150 s (docs/OPERATIONS.md): so at most 7.5 minutes after the close as built; the freshness window is the bound, with room. A row with no `sent_at` (not sent) is not counted here (`not_sent_rows` tells it). `lag_min_s` / `lag_max_s` stay `sent_at - closed_at`, as v12's.
- LINE: as v12's; `paid` is the ask / bid close of the bar in the stored **5-minute** file; `bar_open_utc` on the 5-minute grid; `closed_at_not_bar_close_rows` / `sent_outside_window_rows` and a `why` when above 0 (the verdict stays as it is: an `ok` line can carry them, as it can `stop_or_target_rows`).

**`stocks-v13`** (nothing recounted): `stocks-v12`'s answer with each share on its own chart (`ch` = `stocks.ts` `STOCKMACD_CHART_OF` = {"4063.T": "1h", "7267.T": "5min", "7974.T": "1h", "8058.T": "5min"} as signal-alerts v44 has it, v13.8; every other share on `'15min'`, `stockmacdChartOf`): the rows read are those of any of the three ids (v5, v6, v7); RUN `sql` `stocks.sql v13`, `rule` (v5), `rule_1h` (v6), `rule_5min` (v7), `charts` (`4063.T:1h,7267.T:5min,7974.T:1h,8058.T:5min`), `shares_followed_15min` / `subscriptions_15min` (every share's follow is its `'15min'` row, the four's included: expected, not a finding; index.ts stockSweep, `stockmacdChartOf`), `stockmacd_subscriptions_not_15min` (rows on another interval: read by no run of v43 or v44; told); SUMMARY and LINE `chart` (the share's own), and in place of v12's `_15min` labels: **`interval_not_its_chart`** (a row not on its share's chart: a 4063.T or 7974.T row not on `'1h'`, a 7267.T or 8058.T row not on `'5min'`, another share's not on `'15min'`), **`rule_not_its_chart`** (a row under another chart's id than its share's), **`closed_at_not_within_its_bar`** (`closed_at` not within (0, the share's longest bar] after the open: 1 hour for 4063.T and 7974.T, `stockBarEnd` on `'1h'`, an hour or half an hour; 10 minutes for 7267.T and 8058.T, `stockBarEnd` on `'5min'`, 5 minutes or 10 for Tokyo's 15:20 bar; 15 minutes for the others), with their `..._rows` on the LINE and `=N` in `attention` (`CHECK`). A row of one of the four on `'15min'` or under v5 from key 20261130 on is a finding; another share's `'1h'` or `'5min'` row is a finding. The length is checked against the longest bar of the chart only (a 5-minute share's row closed 10 minutes after the open of a bar other than 15:20 is not told). `other_stockmacd_rule_rows` counts the rows of any other stockmacd id (v40's v4, a renamed rule).

Suggested Japanese for the report (this writer's wording; the owner reads Japanese; `routine/prompt-v13.txt` words them): 「5分足でない行（macdx_rows_not_5min）・ほかの銘柄の5分足の行（macdx_5min_rows_other_pairs）・ほかの ID の行（other_macdx_5min_rule_rows）は、どの日でも 0 でなければ見つけたこととして報告する」; `entry_differs` (pairs) = 「メールの入る値段が、保存された5分足の終値（買いは ask、売りは bid）と違う」; `closed_at_not_bar_close` = 「確定の時刻（closed_at）が、足の始まりの5分後でない」; `sent_outside_window` = 「足の確定より前か、確定から10分より後に送られた」; the shares: `interval_not_its_chart` = 「その株の足と違う間隔の行がある（4063.T・7974.T は1時間足、7267.T・8058.T は5分足、ほかの株は15分足のはず）」, `rule_not_its_chart` = 「その株の足の ID でない行がある」, `closed_at_not_within_its_bar` = 「確定の時刻が、その株のいちばん長い足（4063.T・7974.T は1時間、7267.T・8058.T は10分、ほかは15分）の中にない」; for the shares every day: 「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」; on a v13 day `pairs-v13` was not sent: 「5ペアの新しい形（5分足・確定96%・逆張り）の判定は数え直していません」. No win rate is written from these statements, and no report text says where a price goes after the mail.

### v13.4 How v13 was tested (2026-11-29, a local bench: PostgreSQL 16.15, Deno 2.9.6; `bench/`, in the repository)

No production row was read here (by rule): no v43 mail, no real 5-minute file. The statements were tested on a local database (a scratch PostgreSQL 16.15 cluster, TCP on 127.0.0.1 only) against **the function's own code** as it is on HEAD 503e8e8 (= main 059d77e, v43; the working tree's `supabase/functions`, unchanged). Made-up prices only.
- **The data** (`bench/gen13.py`): GMO 5-minute day files, BID and ASK, `interval '5min'`, the five pairs, 2026-11-15 22:00 to 2026-12-18 22:00 UTC (two weeks before `live_ms` and three after), gen12.py's walk on 5-minute bars (trending spells; the ask the bid plus 2 to 5 ticks; winter hours Sunday 22:00 to Friday 22:00 UTC; day keys on the 21:00 UTC roll).
- **The simulation** (`bench/sim13.ts`) reads each bar's close the way the run reads it, with the function's own code: the chart's read through `live-chart/logic.ts` `fetchLiveQuotes` (the day-file walk of `analyze/price-source.ts` `fetchRecentQuotes`, for `HISTORY_BARS + 1` bars, with a fetcher that serves the files by the URL production builds, parsed back with `klineFileOf` / `klineFileKey`) and `historyRead`; the newest closed bar as the run expects it, a read short of 600 not judged; `fadeCloseEntryAt` (and `closeZonesAt` for `band_bars`); `ridePaidAt` on the read's own quote; the reads where `gmoIntervalsDue` has `'5min'` and `latestCloseMs` is the bar's close, within `freshFor("5min")` (the sim stops if a close gets other than 3 reads); mailed when one read is outside `isPossiblyClosed`; the id from `macdhRuleId("5min")`, the pairs from `MACDH_INTERVAL_OF`. Two followers on USD/JPY, one on each other pair, on `'5min'`; the pairs' old `'15min'` / `'1h'` rows and gold's `'1h'` row are written too (v43 reads none of them; the statement must not count them). It also records the oldest day key the walk asked for at each GMO day's first bar: on every seed and pair, **K-5 on the Monday, Tuesday and Wednesday keys and K-3 on the Thursday, Friday and Saturday keys** (v13.1), inside the statement's K-8.
- **The comparison** (`bench/check13.py`): `pairs-v13` as it is in the file (only `{{START_MS}}` / `{{END_MS}}` replaced) for every GMO day, keys 20261119 to 20261219, Monday to Saturday (27 days a seed): the LINE set (instrument, bar, side, verdict) against the simulation's; per line `paid`, `close`, `near_edge`, `macd`, the pane's edge and `mark` (bit for bit on every line compared), the reasons of a not_mailable line, and on an ok line `entry_diff_ticks` 0, the rows a follower, `mail_status`, no `why`; per pair and day `expected_fires`, `windows`, `band_bars` and `day_bars` against the simulation's and the files', `go_live_utc`, no switch field, the guard's `files_bid` / `files_ask` 1, `files_expected` (2 a key from K-8 to K, Sundays left out), `subscriptions` (the `'5min'` followers only), `other_macdx_1h_rows` 0, `history_ok`, `closed_at_not_bar_close` and `sent_outside_window` 0 (the fix round), and the verdict (OK with no attention on a Monday to Friday key, CHECK with exactly `last_day_bar_not_at_day_end` on a Saturday key); per day the RUN row (`sql`, `rule`, `keys`, `range_is_one_gmo_day`, `go_live_utc`, the three counts 0, `lines`, no `end_1h_utc`) and the SUMMARY rows of exactly the five pairs.
- **The structure** (`bench/structure13.py`, no database): v13.5's checks, the Routine's own word check, no `select *` on `signal_alerts` and no `error` column, the five rows' `live_ms`, nothing of another chart left in `pairs-v13` (no 15-minute or 1-hour step, no `'15min'` / `'1hour'` / `'1h'`, no v12 id, no switch field), the chart map and both ids in `stocks-v13`; since the fix round also `closed_at_not_bar_close`, `sent_outside_window` and their two bounds (`a.bar_time + interval '5 minutes'`, `+ interval '15 minutes'`) present in `pairs-v13`. `run13.sh` runs it first.
- **Results** (the fix round's runs, on the statement as it is now: `bash bench/run13.sh`, seed 3 alone, 2026-11-29 11:33 to 11:45 UTC, and `MC_TEETH=1 bash bench/run13.sh 3 1 2 7`, 11:45 to 13:12 UTC; the first build's runs gave the same days and lines): the structure `problems 0`; **the five pairs, seeds 3, 1, 2 and 7 (108 GMO days): 2,201 lines, days that differ 0**: 1,441 `ok` (714 BUY, 727 SELL), 760 `not_mailable` (740 `before_go_live`, 8 `weekend_window`, 12 both); every `paid` the simulation's price in, every `close`, `near_edge` (186 lines true), `expected_fires`, `windows`, `band_bars`, `day_bars` and guard field above equal; `macd`, the edge and `mark` bit for bit on all 6,603 compared; the RUN counts 0 on every day. SUMMARY: 440 `OK`; 100 `CHECK`, all `last_day_bar_not_at_day_end` on the Saturday keys (the bench's Saturday key holds only the Friday 21:00 to 21:55 bars; the Routine does not run Saturday keys). Per seed: 542, 562, 543 and 554 lines. Scenarios (seed 3): **71 of 71 passed** (in both runs; the first build's 63 of 63).
- **Rows changed on purpose** (`bench/scen13.py`, each in a transaction that is rolled back; 71 scenarios at this round, 86 since v13.8's 15 of the four shares). The pairs (48): v12's (a fade entry the mail matches; the row deleted; the wrong side; a BUY and a SELL at the mid close; **the bid and the ask swapped**, a BUY at the bid close and a SELL at the ask close of the 5-minute file; both sides in one bar; a stop; a target; a bar before `live_ms` with and without a mail; go-live one bar after the entry with and without the mail and at the entry's bar; not sent; dup; a row at a bar with no entry; one of USD/JPY's two followers' rows gone, and both); **the first v13 day, key 20261130, with the constant as it is** (every entry `ok`, none `before_go_live`, the five SUMMARY `OK`, `go_live_utc` 2026-11-29 21:00) and the day before, key 20261127 (every entry `before_go_live`); **the RUN counts**: a `'15min'` row of a pair under v12's id (`macdx_rows_not_5min` 1, its SUMMARY `other_macdx_1h_rule_rows=1`), a `'1h'` row of EUR/USD under v11's id (1), the mail moved to `'15min'` (missing, 1), the mail under v12's id on `'5min'` (missing, `other_macdx_5min_rule_rows` 1), a `'5min'` row of gold under v11's id and one of GBP/JPY under the v13 id (`macdx_5min_rows_other_pairs` 2, the five unaffected); **the files**: the key before P's missing (`history_files_missing=2`), a key the walk never reaches missing (not counted, `OK`), three 5-minute bars cut out of the day (`day_hours_missing=3`), Sunday 20:50 and 20:55 bars put into a Monday key's files (`closure_dropped=2`, `rows_outside_key_day(day roll moved?)=4`), an ASK row and a BID row cut (`merge_dropped=2`), a BID row twice (`duplicate_bars=1`); **the subscriptions**: no `'5min'` row with and without the mail, only the old `'15min'` / `'1h'` rows (`no_subscription_row`); **the weekend window**: a bar closing Friday 21:00 to 21:55 mailed anyway (`ok`, "mailed although weekend_window") and not mailed (`not_mailable` `weekend_window`), **a Friday bar opened 20:45 or 20:50 UTC** (closing before 21:00) without its mail (`missing`: judged by production); **the Sunday side of the weekend window** (the fix round; the data's winter hours have no Sunday bar before 22:00): twelve made-up bars opened Sunday 21:00 to 21:55 UTC put at the start of a Monday key's BID and ASK files of one pair, a drop and then a rise of a fifth of the price making entries there, on bars opened 21:00 to 21:50 `not_mailable` `weekend_window` (p38) and on the bar opened 21:55, closing at 22:00, `missing` (judged by production, p39); **the mails' close and send times** (the fix round, v13.3): sent 30 minutes after the close (`ok`, `sent_outside_window=1`, lag 1800 s; p40), sent before the close (open + 1 min, lag -240 s; p41), `closed_at` the open + 15 minutes and sent 2 s after it (both counts, while the lag from the row's own `closed_at` says 2 s; p42), `closed_at` the open + 10 minutes and sent 302 s after the close (`closed_at_not_bar_close` only; p43), sent exactly 10 minutes after the close (`OK`: the window's end is in; p44) and 10 minutes 1 second after (`sent_outside_window=1`; p45). On the statement as it was before the fix round (md5 29ad06b482b143acce84fd4945388554) p40 to p43 and p45 fail; p38 and p39 pass on it (it was right on the Sunday side), and p38 fails with the Sunday hour of `isMarketClosed` (21) written in place of 22. The shares (`stocks-v13`, 23): v12's on the 15-minute chart (control: `chart` 15min, RUN `charts` `4063.T:1h`; both sides; two entries; a target; a stop; not sent; dup; v40's v4 row counted; nobody follows; only `'1h'` follows; a row of the day before; New York's last bar; a Tokyo bar 16 minutes late) with v13's labels (another share's row on `'1h'` under v5: `interval_not_its_chart`; on `'1h'` under v6 closed an hour after: all three; on `'15min'` under v6: `rule_not_its_chart`; `closed_at` 16 minutes after: `closed_at_not_within_its_bar`), and **4063.T**: two followers by their `'15min'` rows and a `'1h'` row each under v6 closed an hour after (`ok`, `chart` 1h, no `no_subscription_row`), its 11:00 JST half bar closed at 11:30 (`ok`), a row on `'15min'` under v5 (v42's form: both labels), on `'1h'` under v5 (`rule_not_its_chart`), on `'15min'` under v6 (`interval_not_its_chart`), `closed_at` 61 minutes after (`closed_at_not_within_its_bar`), and beside AAPL in one day (each on its own chart, both `ok`).
- **The first seed.** p35, p36 need an entry on a bar that closes Friday 21:00 to 21:55 UTC, p37 an entry on a Friday bar opened 20:45 or 20:50 UTC, p17 and p18 entries on the GMO days 20261130 and 20261127; they fail, not skip, without them. With the real `sim13.ts`, of seeds 1 to 7, seeds 1, 2, 3 and 7 have all of them and seeds 4, 5 and 6 have no entry on a Friday bar opened 20:45 or 20:50. p38 to p45 need no case from the data (they make their own bars, or change the rows of an ok entry). `run13.sh`'s default first seed is **3** (its cases: p35 / p36 the USD/JPY entry of the bar opened Friday 2026-12-04 21:15 UTC, p37 the USD/JPY entry of the bar opened Friday 2026-12-04 20:45 UTC; 24 entries on key 20261130, 23 on 20261127).
- **The statements changed on purpose** (`bench/teeth13.py`, seed 3, keys 20261126 to 20261205: one change at a time, then the days compared again and, when they do not catch it, the scenarios of its statement; exit 1 on a change not caught or not made): 55 plausible wrong statements, 45 of `pairs-v13` and 10 of `stocks-v13` (47 from the first build, 8 added in the fix round; v13.8 added 11 of the four shares and rewrote 2, run there: 66 in all). The pairs: the share 0.96 -> 0.95 and -> 0.97, Zp at 0.95, near_edge's decision at 0.95, the flow's side, Zp = Z, **the bid and the ask swapped**, the price in the mid close, `entry_diff_ticks` against the close, `other_side` never told, a target / a stop not counted, the mails read under v12's id on `'15min'`, on `'15min'` under the v13 id, **on `'5min'` under v12's id (the wrong id)**, the subscriptions on `'15min'`, the other macdx rows as v12 read them and without the 5-minute rows of another id, the files on `'15min'`, the history reach 13 days (v12's) and 6 days (the preload's), **a 15-minute step left in** the closure test, the weekend close time (and the 1-hour step), the day's end and `day_hours_missing`, the weekend window an hour later, go-live never applied and read one bar late, **`live_ms` a day later and a day earlier**, AUD/USD's decimals 3, v12's two pairs in `syms`, `macdx_rows_not_5min` counting `'15min'` only and never counting (**a missed 'not 5min' finding**), `macdx_5min_rows_other_pairs` on `'15min'`, `other_macdx_5min_rule_rows` on `'15min'`; and, in the fix round, **the weekend window ending Sunday 21:00** (`isMarketClosed`'s hour, not `isPossiblyClosed`'s 22:00) and ending Sunday 23:00, **`closed_at` never checked** and held against the open + 15 minutes, **the send time never checked**, the send window measured from the row's own `closed_at`, a 20-minute send window (`freshFor` of the 15-minute chart left in) and the send window's start not checked. The shares: **4063.T on `'15min'` under v5 in the chart map** (v42's chart), no share in the map, 4063.T's bars 15 minutes long, the 1-hour id not read, the 1-hour id counted as another id, every row's interval held against `'15min'` (v12's), the id never held against the chart's, the other shares on `'1h'` by default, the 15-minute shares' bars an hour long, the subscriptions read on `'1h'`. **55 changes, 55 caught, 0 not caught, 0 setup errors** (the fix round's run, within 11:45 to 13:12 UTC): 26 of the pairs' by the days' comparison (the 25 below and `closed_at` held against the open + 15 minutes), 19 of the pairs' by the scenarios only (the 12 below; the weekend window ending Sunday 21:00: p38, ending 23:00: p39; `closed_at` never checked: p42, p43; the send time never checked: p40, p41, p42, p45; the window from the row's own `closed_at`: p42; a 20-minute window: p42, p45; its start not checked: p41), the shares' 10 by their scenarios. (Each change was also run on its own before that: caught.) The history reach 13 days and 6 days are caught only through `guard.files_expected`, which `check13.py` pins at 2 a key from K-8 to K: with either change the recount, every LINE verdict and every SUMMARY tag on the bench are the same as the statement's (macd / edge / mark 495 of 495 bit for bit; only the 45 SUMMARY rows' `files_expected` differ; checked again in the fix round with a reach of 6 and of 5 days), so these two teeth show the count, not that the reach is right; that it is K-8 rests on the code (v13.1). No scenario empties K-1 to K-4 so that a window really needs K-5 to K-8 (not added). The first build's run: **47 changes, 47 caught, 0 not caught, 0 setup errors** (2026-11-29 09:44 to 10:20 UTC): 25 of the pairs' by the days' comparison, 12 of the pairs' by the scenarios only (`other_side` never told: p06; a target / a stop not counted: p08 / p07; the other macdx rows as v12 read them: p19, p22, and without the 5-minute rows of another id: p22; the closure test on open + 15 min: p27; go-live one bar late: p13; `day_hours_missing` in 15-minute steps: p26, p28; the three RUN counts: p19, p20, p22, p23), the shares' 10 by their scenarios (s00 to s23). (A first run of the same bench, started 09:18 UTC, was stopped by the tool's 30-minute limit for a background command during the teeth, 17 changes caught by then and none missed; it was run again whole. Before it, the same 47 changes on the same seed, run on their own: 47 caught.)
- **The guards' rewrite against v7's text** (v13.2; a scratch script, not in the repository): `pairs-v13.min.sql` with v7's `gkb` and `gmerge` put back, and as it is, on the same rows of seed 3 in 12 cases (a clean Tuesday to Friday day, a clean Monday, a Saturday key, the first data day with keys before the data, the key before missing, two keys missing, a key the walk never reaches missing, a hole of three bars, the Sunday bars, a BID and an ASK row cut, a BID row twice, an ask below its bid): every SUMMARY's verdict, attention and `guard` object the same in both (12 of 12). v7's text took some 38 s a bench day, v13's some 5 s.
- **Time**: about 4.1 to 4.5 s a day for `pairs-v13` on the bench (`elapsed_s`, one day run alone, keys 20261202, 20261207, 20261209 and 20261216 of seed 3: 4.41, 4.11, 4.26 and 4.45 s; after the fix round, on another scratch server, 5.25, 4.72, 5.02 and 4.94 s; v7's guards made it some 38 s, v13.2), `stocks-v13` 0.01 s with no share row. `run13.sh` alone (seed 3) took some 5 minutes (09:13 to 09:18 UTC), `MC_TEETH=1 run13.sh 3 1 2 7` some 36 minutes (09:44 to 10:20 UTC), of which `sim13.ts` some 2 to 3 minutes a seed (the function's own walk at every bar). In the fix round: `run13.sh` alone some 11.5 minutes (a vitest run shared the machine for 3 of them), `MC_TEETH=1 run13.sh 3 1 2 7` some 87 minutes, most of it the teeth (a change the days do not catch runs the 48 pairs' scenarios, some 2 minutes); that scratch server had autovacuum off and its tables no statistics until an `ANALYZE` at 12:38 UTC (a statement was then seen running past 15 s): a fault of the bench server, not a measure of the statement.
- **The build**: `bash src/build.sh` in place: exit 0, the `v3.md5` check 8 x OK; `git status`: `README.md` and `src/build.sh` changed, the v13 files new, nothing else (every v3 to v12 file, `pairs1h-v11.*`, the v9 function sources, `src/install-v9*.sql` and both v9 migrations byte for byte as in HEAD; the build writes the v9 migration and `src/install-v9*.sql` again with the same bytes).
- **v12's bench** (`bench/run12.sh 5`): run as it is in the tree it stops at its first step, `structure12.py` (`problems 2`: it wants `pairs-v12`'s go-live markers, which the v12 release set in 5c1dd89; so since then it has not passed as it is, nothing of v13's doing). Run on a copy of the working tree with the two numbers put back as markers (`pairs-v12.min.sql` then byte for byte v12.5's 89db607a2266358e28cfc351882d5dae, as v12.5 says): exit 0 (the structure `problems 0`; USD/JPY and AUD/USD 43 days, 113 lines, DIFFS 0; gold-v12 43 days, 65 lines, DIFFS 0; `pairs1h-v11` against `pairs-v11` 59 days, DIFFS 0; scenarios 69 of 69). Both again after the fix round (on a scratch copy of HEAD with the markers put back, the same md5): as it is, `problems 2`; with the markers, exit 0 and the same numbers.
- `deno check bench/sim13.ts`: no error; `npx vitest run src/test/macd-fade-alerts.test.ts`: 65 of 65 passed (it pins no file this build changed). Both again after the fix round: no error, 65 of 65 (no new `.ts` file in the fix round).
- **The Routine's preparation scripts** (`routine/prompt-v13.txt` steps 1 and 2 ①, `routine/prompt-v13-rollback.txt` step 2) were run here with `cat` of the working tree's file in place of `git show origin/main:...` (origin/main does not hold the v13 files yet): step 1 gives the keys and ranges of its examples; for a v13 day `pairs-v13`, `gold-v11` and `stocks-v13` were prepared (`pairs-v13` 28,195 characters, md5 41195e600a1bf9eee224ba86f976e45b for key 20261130) and `pairs-v12` refused; for key 20261127 the v12 set prepared and `pairs-v13` refused; key 20261120 refused. The rollback script refused to run with its window unfilled, and with a window written by hand (20261130, 20261201) prepared both sets on those days and the v12 set after. Run again after the fix round (the scripts unchanged, the statement new; the scripts taken out of the prompts by a scratch script that reads the working tree's file in place of `git show`): for key 20261130 `pairs-v13` 29,158 characters, md5 a93dbc185b912c54df681abeb0f42126 (it passes the word check), `gold-v11` and `stocks-v13` prepared, `pairs-v12`, `pairs1h-v11` and `stocks-v12` refused; for key 20261127 the v12 set prepared, `pairs-v13` and `stocks-v13` refused; key 20261129 (a Monday test run's) the v12 set, key 20261120 refused; the rollback script as before (unfilled refused; with 20261130, 20261201 both sets on those days, the v12 set on 20261202).

### v13.5 Files and md5 (2026-11-29, after the fix round, v13.8's four shares and v13.9's twelve, with the go-live constant 1795986000000 in; to be confirmed, v13.1)

| file | chars | md5 |
|---|---|---|
| `pairs-v13.min.sql` | 29,154 (29,158 with `{{START_MS}}` and `{{END_MS}}` filled) | d3595b39f90b3fc9bf83b667bc45097a |
| `pairs-v13.sql` | 56,229 | a29d1cf0077138fb9e8c8564df28a872 |
| `stocks-v13.min.sql` | 9,177 (9,181 filled) | 60783b58fb2548cd766915d3dc535d07 |
| `stocks-v13.sql` | 17,255 | 49bd1ce05173bc4fbffcb5adcb6da370 |
| `routine/prompt-v13.txt` | 22,546 | 01ceb02e81eac0924a49a4836289e264 |
| `routine/prompt-v13-rollback.txt` | 8,863 | 564f3c3038f443384fe9b73062849e58 |

(Characters as Python counts them, the prompts in Unicode characters; md5 of the bytes.) Both statements are ASCII only; `strip(X.sql) == X.min.sql`; `{{START_MS}}` and `{{END_MS}}` once each and no other marker; outside quoted strings no `;`, none of the words insert / update / delete / drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge, and nothing the Routine's own word check stops at (`bench/structure13.py`, v13.4). The constant 1795986000000 stands five times in `pairs-v13.min.sql` (the five rows of `syms`) and eight times in `pairs-v13.sql` (those five and three in the comments of `header-pairs-v13.part` and `syms-pairs-v13.part`). With the range of the day 20261130 filled in, `pairs-v13.min.sql` is md5 a93dbc185b912c54df681abeb0f42126 (what the Routine's preparation script printed for that day, v13.6). Before the fix round (v13.3's two new fields) the files were: `pairs-v13.min.sql` 28,191 characters, md5 29ad06b482b143acce84fd4945388554 (41195e600a1bf9eee224ba86f976e45b filled for key 20261130); `pairs-v13.sql` 53,525, 73d7f2dd86114759b69ea2f68c82a6cd; the prompts 19,687 / 8dd079fff2a39206dc1985ffee0bef98 and 7,907 / 0d7ce3c43d91ab88afb48b6b5d3ca621; `stocks-v13` was then 8,051 characters, md5 0c35a522547c4e7f681e466aa6ffeb44 (8,055 filled), `stocks-v13.sql` 14,306, 0cc26b959907a77d3bc3dbf959c74b81, and the prompts 21,365 / 18545d38dac36d235e4c9bf164d2d12a and 8,470 / b1c87ce4cfa84820f7b95c406fff7a77, until v13.8 (the four shares; `pairs-v13.sql` 56,173, 0d615efbaeb1393215e6e18e45792b9d, until v13.8's comment fixes, its `.min.sql` unchanged). Every other file of this folder is as before (`git status`: only `README.md` and `src/build.sh` changed among the tracked files).

### v13.6 How the Routine sends it, the prompt and the rollback prompt

- **Size: no DDL.** `pairs-v13.min.sql` is 29,158 characters with the numbers in place (29,154 as in the file), `stocks-v13.min.sql` 9,181 (9,177; v13.9), `gold-v11.min.sql` 23,335 (v11.6): sent as statements, one `execute_sql` call each, as v12's are (`pairs-v12` is 28,461). Whether the Routine's own tool calls take them was not tried here; nor how long `pairs-v13` takes on the project's database (about 5 s a day on the bench, v13.4; the bench is not the project's database, and v7.5 saw the project's run v7 some 3 times slower than the first measure). If one does not fit one call or runs too long, the function form of v9.7, with the owner's confirmation of the DDL.
- **Each morning**: as v12.6 (the Routine's run at 00:16 UTC, Tuesday to Saturday, for yesterday's GMO day: `START_MS` = (X-2d) 21:00 UTC, `END_MS` = `START_MS` + 86400000, K = the UTC date of `START_MS` + 3 h; replace only `{{START_MS}}` and `{{END_MS}}`; one `execute_sql` call each; the RUN row's `sql_md5` and `sql_chars` compared with the text meant to be sent).
- **The prompt** `routine/prompt-v13.txt` (Japanese, as the owner reads the Routine's settings; md5 01ceb02e81eac0924a49a4836289e264 since v13.9) replaces the installed switch-day prompt (`routine/prompt-v12-switch.txt`, whose installed copy's md5 is c0dc8c9d25d1b5d07a84e252bc8579b0, the same file): it keeps what that prompt does beyond the day selection (read-only, report only; the git fetch and `git show origin/main`; the preparation script's checks of the markers and of the words; the md5 / characters check; the order; the query of the mails outside the check; Saturday mornings; the readings of section 4; the notes of section 5; the report's form; the clean-up), and chooses the statements by `START_MS`: from 1795986000000 (key 20261130) `pairs-v13`, `gold-v11`, `stocks-v13`; from 1795208400000 (key 20261121) to before it the v12 set (`pairs-v12`, `pairs1h-v11`, `gold-v11`, `stocks-v12`), read as on the days after v12's switch day; earlier days are not run by it (the switch-day prompt's readings of keys 20261118 to 20261120 and of v9 are left out: the Routine never asks for them any more). The findings of v13.3 are worded for the owner; a v13 day's ok signals are told as counts (sells, buys, the shortest and longest lag), not one by one (5-minute bars give many), every other LINE one by one as before. Its preparation script was run here on the working tree's files in place of `origin/main` (each of the six statements for a v13 day and a v12 day: the right ones prepared, the others refused, a key before 20261121 refused; `pairs-v13` passed the script's word check; v13.4). The fix round (after the review) added to it: the readings of `closed_at_not_bar_close` and `sent_outside_window` (v13.3) and of `gold-v11`'s `other_macdx_1h_rule_rows` as findings on a v13 day, the exception for a `history_files_missing` that comes with NO_DATA (a Saturday morning's), the case of key 20261127's 15-minute and 1-hour files (v13.7), LIVE worded as the start of key 20261130 (not a bar v43 judged), and the keys 20261121 to 20261129 of the v12 set. It was not put into the Routine, nor run by it.
- **The rollback prompt** `routine/prompt-v13-rollback.txt` (Japanese; md5 564f3c3038f443384fe9b73062849e58 since v13.9): for a rollback of v43 to v42's charts. Its values (〔…〕) are written at the rollback from the run's records: v43's last judged 5-minute bar of each pair, v42's first judged 15-minute bar of USD/JPY and AUD/USD and 1-hour bar of EUR/JPY, AUD/JPY and EUR/USD again, each of the four shares' last bar on its own chart (1-hour for 4063.T and 7974.T, 5-minute for 7267.T and 8058.T) and first 15-minute bar again (v13.8), and the window's GMO day keys (its preparation script stops until they are written). On the window's days both sets, after them the v12 set (v13.1). Its script was run here with a window filled in by hand (20261130, 20261201): both sets on those days, the v12 set after, and the unfilled window refused. The fix round added: the normal prompt read with `git show origin/main:` (not the working tree), the days after the window read by the v12 set's readings, combinations and labels (the normal prompt's keys 20261121 to 20261127), and LIVE worded as in the normal prompt.

### v13.7 Not tested / limits

- **Not run against the project's database at all** (by rule): no production row, no real v43 mail, no real 5-minute file was read here. The go-live constant is the brief's reading of the run's records, not confirmed against v43's first judged bars (v13.1). The Routine's prompts were not put into the Routine.
- **Reviewed once** (2026-11-29: two reviewers, each finding put to another agent to refute; the findings that stood were fixed in one round: v13.3's `closed_at_not_bar_close` / `sent_outside_window`, scenarios p38 to p45, eight teeth, the prompts' wording). The fix round's changes were not reviewed again.
- **v12's and v7's limits hold as they are, on 5-minute bars** (v12.7, v7.5): production's reach is 7 or 8 days by the JST day of the judging moment and the statement always loads 8 (a window that needs the 8th day could be counted although production, judging the day's last bar on JST day K+1, could not read it: not seen in a normal week, which needs K-5 at most); a window across a missing day file bridges it (`history_files_missing` tells); the GMO day roll at 21:00 UTC (the bench's data keep it; a 22:00 roll in winter would show as `rows_outside_key_day` every day, v7.5); one row is enough for `ok`.
- **The price in is the stored file's.** Production prices from the 5-minute read it judged on; since v43 the ended files of the five pairs' 5-minute chart come from GMO and are used only when they equal the kept copy bar for bar (kline-direct.ts; the bars judged are the kept copies'), and the live day's file from GMO's live answer, a minute or three after the close; that the stored file gives the same bid and ask close is assumed, as v9, v11 and v12 assumed it; not checked on real rows.
- **The guards' rewrite** (v13.2) is checked by the bench's days and scenarios and against v7's text on the same rows in 12 cases (v13.4; that comparison's script is a scratch file, not in the repository). The parts of the guards it did not touch (`gfile`, `grow`, `gneed`, `gmiss`, `gd`: `early_key_files`, a file answered before its day ended, is not exercised by the bench) are v7's text.
- **The RUN counts are counts, not lists**: they tell that a stray row is there, not which; no statement recounts such a row.
- **Re-offers and later judgings** (a follower mailed at the run 1 or 3 minutes after the close) are not in the bench: its mails are made at the first read.
- **Weekend window**: the bench's generated data have no Sunday bar before 22:00 UTC (winter hours, `gen13.py`), so the days' comparison has no Sunday bar opened 21:00 to 21:55; the Sunday side is exercised only by made-up bars put into a Monday key's files (p38: entries on bars opened 21:00 to 21:50, `weekend_window`; p39: the bar opened 21:55, closing at 22:00, judged), and the Friday side by the data (p35 to p37). No summer-hours week was simulated.
- **The mails' send window** (`sent_outside_window`, v13.3) is the close to the close + 10 minutes (`freshFor("5min")`). From the code a mail is sent at most some 7.5 minutes after its close; that rests on the platform's 150-second worker limit (docs/OPERATIONS.md), which is the platform's, not the code's. A mail sent late but inside the 10 minutes is not told. The bound was not checked against real rows (no production read).
- **Key 20261127's 15-minute and 1-hour files** (v42's last day): no v42 run stored them (a day file is stored only once its day has ended, from Saturday 00:00 UTC, and the run is skipped over the weekend), and v43 no longer reads the pairs' 15-minute and 1-hour charts under `macdx` (`isIndicatorChartFor` / `isMacdhChart`, index.ts:937-938). They are stored only when another rule's subscription follows the chart or somebody opens the live chart (live-chart stores ended files too). docs/OPERATIONS.md §8.140 records `spike` follows on the 1-hour charts of the five pairs and gold: if they are still there, v43's reads store the 1-hour files; nothing found here follows USD/JPY's or AUD/USD's 15-minute chart under v43. So on Tuesday 12/1 the 先週金曜 check (key 20261127) may get NO_DATA from `pairs-v12` (and perhaps `pairs1h-v11`); `routine/prompt-v13.txt` (after step 3's NO_DATA paragraph) has the Routine write it as 確認できず with that cause, not as unexpected, and say that no later day recounts it. The main session can see beforehand, read only (a count by symbol and interval), whether `public.gmo_kline_files` holds `date_key` 20261127 on `'15min'` (USD_JPY, AUD_USD) and `'1hour'` (EUR_JPY, AUD_JPY, EUR_USD) after Monday's open. Not checked here (no production read).
- **The shares**: no recount. `closed_at` is only asked to lie within (0, the bar's length], not to be the `stockBarEnd` of the bar.
- **Holidays and the new year**: the walk then reaches further back (more empty days); not in the bench.
- **Sizes and time**: `pairs-v13.min.sql` is about as long as `pairs-v12` (v13.6); its run time on the project's database is not known.

### v13.8 The four shares of signal-alerts v44 (added 2026-11-29, before v44's release)

**What changed in production.** signal-alerts v44 (`signal-alerts-v44-2026-11-29`, PR #296) gives three more shares a chart of their own, from the owner's words of 2026-11-29: 「ホンダは5分足で判断してメール。」, 「レーザーテックは15分足で判断して。三菱商事は5分足で判断して。」, 「日立製作所 は15分足で判断して 任天堂は一時間足で判断して」. `stocks.ts` `STOCKMACD_CHART_OF` = {"4063.T": "1h", "7267.T": "5min", "7974.T": "1h", "8058.T": "5min"}, `STOCKMACD_FADE_VERSION_OF` = {"5min": 7, "15min": 5, "1h": 6}: **7267.T (Honda) and 8058.T (Mitsubishi Corporation) on their 5-minute chart** under **`stockmacd_12_26_9_w600_5min_fade96of120_in_v7`** (rows on `'5min'`), **7974.T (Nintendo) on its 1-hour chart** under v6 (as 4063.T), every other share (Lasertec and Hitachi among them) on its 15-minute chart under v5. `stockBarEnd` on `'5min'`: 5 minutes after the open, 10 minutes for Tokyo's 15:20 bar (it ends at the closing auction, 15:30). The four stay followed by their `'15min'` subscription rows (`stockmacdChartOf`). The rule itself is unchanged (the fade, one mail, no stop, no target).

**Why one map for every day.** `stocks-v13` is sent for the GMO days from key 20261130 on (v13.1). v43 first answered on Sunday 2026-11-29 08:04 UTC; Tokyo has no session between then and Monday 2026-11-30 00:00 UTC (9:00 JST), and v44 is released on that Sunday. So, **if v44 answers before Monday 00:00 UTC**, no Tokyo bar of any GMO day this statement is sent for was judged by v43 under 4063.T alone: one chart map (v44's) holds for every such day, and the statement has no switch. New York's shares are on `'15min'` under both. **Confirmed**: v44 (`signal-alerts-v44-2026-11-29`) first answered at 2026-11-29 14:41:00 UTC and v43 last at 14:40:00 UTC, every answer status 200 (the main session's read of `net._http_response`, the version string only; PR #296 merged 14:36:26 UTC, deployed by hand at 14:40 UTC because the squash commit's message carried `[skip ci]` from the branch's old commits, so the push run did not start). So no Tokyo bar of key 20261130 or later is judged by v43. Had v44 answered later, the rows of 7267.T, 8058.T and 7974.T on `'15min'` under v5 of Monday's Tokyo bars before v44's first answer would have shown as `interval_not_its_chart` and `rule_not_its_chart` on key 20261130, and those of 7267.T and 8058.T as `closed_at_not_within_its_bar` too (a 15-minute row's 900 s is past the 5-minute shares' 600 s; bench scenario s36); `routine/prompt-v13.txt` has no reading for that case (not needed, v44 having answered in time), so they would have been reported as findings.

**What changed in `stocks-v13`.** `ch` holds the four rows (`('4063.T', '1h', v6, 3600)`, `('7267.T', '5min', v7, 600)`, `('7974.T', '1h', v6, 3600)`, `('8058.T', '5min', v7, 600)`); the rows read are those of v5, v6 and v7, and `other_stockmacd_rule_rows` counts every other stockmacd id; the RUN row has `rule_5min` (v7) and `charts` `4063.T:1h,7267.T:5min,7974.T:1h,8058.T:5min`; the comments and `header-stocks-v13.part`. The length check is against the chart's longest bar only: a 5-minute share's row closed 10 minutes after the open of a bar other than Tokyo's 15:20 is not told (as a 1-hour share's half bar is not asked to be half). Nothing is recounted, as before. `routine/prompt-v13.txt` and `routine/prompt-v13-rollback.txt` name the four (the rollback's values: each share's last bar on its own chart and its first 15-minute bar again).

**How it was tested** (2026-11-29, 14:28 to 14:34 UTC, and again after the review's fixes 14:47 to 14:52 UTC, the verifier's scratch PostgreSQL 16.15 on 127.0.0.1:54361, started again with o+x kept on its folder's parent and stopped after; no production read; the numbers below are the second run's):
- `bench/structure13.py`: `problems 0` (it now asks for v44's four `ch` rows, exactly four rows in `ch` (a fifth row of any length is told), the three ids read and every other id counted, and `rule_5min`).
- `bash bench/run13.sh` (seed 3): exit 0; the five pairs 27 days, 542 lines, DIFFS 0, macd / edge / mark 1,626 of 1,626 bit for bit (the same as before: `pairs-v13.min.sql` is unchanged, md5 d3595b39f90b3fc9bf83b667bc45097a); **scenarios 86 of 86 passed**: the 71 before (s00's and s17's `charts` now the four) and **15 new of the shares** (s24 to s38: 7267.T two followers by their `'15min'` rows, a `'5min'` row each under v7 closed 5 minutes after, `ok`, `chart` 5min; its 15:20 JST bar closed at 15:30, `ok`; `closed_at` 11 minutes after, `closed_at_not_within_its_bar`; a row on `'15min'` under v5, both labels; on `'5min'` under v5, `rule_not_its_chart`; 8058.T a row on `'5min'` under v6, `rule_not_its_chart`; on `'1h'` under v6 closed an hour after, all three; 7974.T two followers, a `'1h'` row each under v6, `ok`, `chart` 1h; a row on `'15min'` under v5, both labels; on `'5min'` under v7, both labels; AAPL a row on `'5min'` under v7, both labels; the four and AAPL in one day, each on its own chart, all `ok`, RUN `shares_followed_15min` 5, `lines` 5; after the review: 7267.T a row in v42's and v43's form, on `'15min'` under v5 closed 15 minutes after, all three labels (s36); 8058.T `closed_at` 11 minutes after, `closed_at_not_within_its_bar` (s37); 7974.T `closed_at` 61 minutes after, the same (s38); s27 renamed to what it makes, a `'15min'` v5 row closed 5 minutes after). Made-up entries only.
- `bench/teeth13.py`, **the shares' changes one at a time** (`--only` each name): **21 changes, 21 caught, 0 not caught, 0 setup errors**: the 10 before (two of them, the 1-hour id not read and the 1-hour id counted as another id, rewritten for the three-id lists; one renamed after the review to what it makes, 4063.T not in the map) and 11 new (the chart map empty, every share on `'15min'`: 19 scenarios fail; 8058.T's bars 15 minutes long: s37; 7974.T's bars 2 hours long: s38; and the first round's 8:7267.T on `'15min'` under v5 in the map, v43's; 7974.T not in the map; 8058.T on `'1h'` under v6 in the map; the 5-minute bars 5 minutes long, Tokyo's 15:20 bar forgotten: s25; 15 minutes long: s26; the 5-minute id not read; the 5-minute id counted as another id; the 5-minute shares under the 1-hour id in the map). The pairs' 45 changes were not run again: `pairs-v13.min.sql`, the pairs' scenarios and `check13.py` are unchanged (scen13.py changed only in the shares' part, the shares' `srow` and the constant `SRULE_5MIN` at its top). So the bench's teeth are now 66: 45 of the pairs (v13.4's run) and 21 of the shares (this run).
- `bash src/build.sh` twice: exit 0, the `v3.md5` check, the second build byte for byte the first; `git status` as in v13.4 (only `README.md` and `src/build.sh` changed among the tracked files).
- `routine/prompt-v13.txt` step 2 ① (its script taken out of the prompt, the working tree's file in place of `git show origin/main`, as in v13.4): for key 20261130 `stocks-v13` prepared, 8,434 characters, md5 be06149b4906f4284c095d686408d3d5 (it passes the word check), `pairs-v13` a93dbc185b912c54df681abeb0f42126 as before, `gold-v11`; `stocks-v12` refused; for key 20261127 `stocks-v12` prepared and `stocks-v13` refused.
- **Reviewed once** by another agent (2026-11-29, 14:35 to 14:45 UTC, read only, given the code and the questions, not this section's conclusions): no bug that would mislead a verdict; its minor and nit findings, all true, were fixed: the rollback prompt's list of rows outside v42's set (now the four shares too) and its line 1, the normal prompt's lag note (7974.T's 1-hour bars not measured: a wrong fix, corrected in v13.9), `src/build.sh`'s two comments, s27's name and the missing v42-form row (s36), the 5-minute and 1-hour lengths of 8058.T and 7974.T pinned (s37, s38, two teeth), the tooth that only removed 4063.T renamed and an empty map added, `structure13.py`'s four-row check made exact, a duplicate constant in scen13.py, the comment in `stocks-v13.part` that stated v44's go-live before it was read (now with the time read), and this section's wording. Those fixes were not reviewed again.
- **Not tested**: any real row of v44 (none exists before Monday); `stocks-v13` was not run on the project's database.

### v13.9 The twelve shares of signal-alerts v45 (added 2026-11-29, before v45's release; its first answer added after)

**What changed in production.** signal-alerts v45 (`signal-alerts-v45-2026-11-29`) gives twelve shares a chart of their own, from the owner's words of 2026-11-29: 「東京エレクトロンは1時間足で判断して」「ファーストリテイク君は5分足」「キーエンスは1時間足。」「三菱 UFJ フィナンシャルグループは30分足で」「ソフトバンクグループは15分足で」「ソニーグループは15分足で」「トヨタ自動車は30分足で」「テスラは1時間足で。」「量らなくていい、すぐ実装して これからも」, and 「マイクロソフトは30分足。」 with Amazon, Google, Apple and Intel on 15-minute bars, then 「メタは1時間足で」. `stocks.ts` `STOCKMACD_CHART_OF`: **4063.T, 6861.T, 7974.T, 8035.T, META and TSLA on `'1h'`** (v6), **7203.T, 8306.T and MSFT on `'30min'`**, a new chart for the shares, under **`stockmacd_12_26_9_w600_30min_fade96of120_in_v8`** (Yahoo's `30m` over `60d`, sixty trading days: 721 rows with a close for 8306.T and 7203.T and 775 for MSFT, counted on 2026-11-29), **7267.T, 8058.T and 9983.T on `'5min'`** (v7); every other share (9984.T, 6758.T, AMZN, GOOGL, AAPL, INTC among them) on `'15min'` (v5). `stockBarEnd` on `'30min'`: 30 minutes after the open (Tokyo's 11:30 auction bar to 12:00, its 15:00 bar to the closing auction, New York's 15:30 bar to its close), or the session's end. Nothing is measured on any of these charts (the owner: no measuring). Meta was first kept on `'15min'` (the owner's 「メタも一時監視」 not yet understood), then put on `'1h'` at the owner's answer, before the release.

**One map for every day.** As v13.8: if v45 answers before Monday 2026-11-30 00:00 UTC (Tokyo's first session of GMO day 20261130; New York's opens at 14:30 UTC), no bar of any share of a GMO day this statement is sent for is judged by v43 or v44 under another map. **Confirmed**: v45 (`signal-alerts-v45-2026-11-29`) first answered at 2026-11-29 16:34:00 UTC and v44 last at 16:33:00 UTC, every v45 answer to 16:39 UTC (12) status 200 (the main session's read of `net._http_response`, the version string only; PR #298 squash-merged as 67dff9a, deployed by its push run of deploy-functions, 16:33:15 to 16:34:03 UTC). So no bar of key 20261130 or later is judged under v44's map. Had v45 answered later, Monday's rows of the eight shares v45 adds on their own charts (6861.T, 7203.T, 8035.T, 8306.T, 9983.T, META, MSFT, TSLA) would show as `interval_not_its_chart` / `rule_not_its_chart` on key 20261130.

**What changed in `stocks-v13`.** `ch` holds the twelve rows (`max_len` 3600 on `'1h'`, 1800 on `'30min'`, 600 on `'5min'`); the rows read are those of v5, v6, v7 and v8, and `other_stockmacd_rule_rows` counts every other stockmacd id; the RUN row has `rule_30min` (v8) and `charts` `4063.T:1h,6861.T:1h,7203.T:30min,7267.T:5min,7974.T:1h,8035.T:1h,8058.T:5min,8306.T:30min,9983.T:5min,META:1h,MSFT:30min,TSLA:1h`; the comments and `header-stocks-v13.part`. `routine/prompt-v13.txt` and `routine/prompt-v13-rollback.txt` name the twelve by chart.

**A correction of v13.8.** v13.8's review fix wrote into `routine/prompt-v13.txt` that Yahoo's Tokyo delay was measured on 4063.T and not on 7974.T's 1-hour bars. That was not true: docs §8.141 records it on the 1-hour reads of 14 Tokyo shares on 2026-11-06 (891 to 933 s, the middle 900 s). The prompt now says so.

**How it was tested** (2026-11-29, 15:49 to 15:55 UTC, and again with Meta's row 16:11 to 16:17 UTC, the same numbers; the verifier's scratch PostgreSQL 16.15 on 127.0.0.1:54361, as in v13.8; no production read):
- `bench/structure13.py`: `problems 0` (the twelve `ch` rows and no other, the four ids read and every other id counted, `rule_5min` and `rule_30min`).
- `bash bench/run13.sh` (seed 3): exit 0; the five pairs 27 days, 542 lines, DIFFS 0, macd / edge / mark 1,626 of 1,626 bit for bit (`pairs-v13.min.sql` unchanged, md5 d3595b39f90b3fc9bf83b667bc45097a); **scenarios 93 of 93 passed**: the 86 of v13.8 (the RUN `charts` now the twelve; s10's Tokyo 15-minute share NTT, 9432.T, in place of Toyota Motor, now on `'30min'`, with a made-up entry) and **7 new** (s39 to s45: 8306.T two followers, a `'30min'` row each under v8 closed 30 minutes after, `ok`, `chart` 30min, RUN `rule_30min`; its 11:30 JST auction bar closed at 12:00, `ok`; `closed_at` 31 minutes after, `closed_at_not_within_its_bar`; a row in v44's form, `'15min'` under v5, both labels; 7203.T a `'30min'` row under v6, `rule_not_its_chart`; MSFT two followers on New York's 9:30 bar closed at 10:00, `ok`; AAPL a `'30min'` row under v8, both labels).
- `bench/teeth13.py`, the shares' changes one at a time: **28 changes, 28 caught, 0 not caught, 0 setup errors**: v13.8's 21 (the id lists rewritten for four ids; the 5-minute ones for three 5-minute shares) and 7 new (8306.T on `'15min'` under v5 in the map; the 30-minute bars 15 minutes long; an hour long; the 30-minute id not read; counted as another id; the 30-minute shares under the 15-minute id in the map; MSFT not in the map). The pairs' 45 were not run again (`pairs-v13.min.sql` and the pairs' scenarios unchanged). The bench's teeth are now 73: 45 of the pairs and 28 of the shares.
- `bash src/build.sh`: exit 0, the `v3.md5` check; `git status`: only this folder's v13 files, `README.md` and `src/build.sh` (from v13.8) changed.
- `routine/prompt-v13.txt` step 2 ① (its script, the working tree's files): for key 20261130 `stocks-v13` prepared, 9,181 characters, md5 c76156e5aec79370461538a48515d6cb (it passes the word check); for key 20261127 refused.
- **Not tested**: any real row of v45; `stocks-v13` on the project's database. Not reviewed by another agent.

## v12. The MACD fade on each pair's own chart (written 2026-11-19 before the release of signal-alerts v41, and rewritten per pair the same day)

**In use since the release** (written before it as "not in use yet"; the switch day is the GMO day 20261120, the go-live constants were set at the release in 5c1dd89, v12.1; from key 20261130 on, v13 is used, v13.1). The owner, 2026-11-19, first: 「メールの判断15分に変更して」 (the five pairs, gold and the shares); v12 was first built for that (c9259c6: the five pairs and gold on 15-minute bars). Then, the same day, the owner decided per pair (research/macdfade15min-prod-spec.md section 1, where the owner's words are): each pair's e-mail on the chart of its higher measured win rate, 15-minute or 1-hour bars; gold 「別の方法で測ってから決める」 (gold stays on 1-hour bars until a gold study); the shares 「15分足のまま（おすすめ）」. So signal-alerts v41 (research/macdfade15min-prod-spec.md, the production spec; research/macdfade1h-prod-spec.md is the record of v40 it refers to; the study it equals is research/macdfade15-spec.md with `TF=15min` and `TF=1h`) judges v40's **MACD fade** on each pair's own chart: **USD/JPY and AUD/USD on the 15-minute chart**; **EUR/JPY, AUD/JPY, EUR/USD and gold on the 1-hour chart, as v40** (the same id, the same `'1h'` rows); the shares on the 15-minute chart. The rule is the same on both charts: at the close of a bar, on the 600 closed bars ending there, the MACD line is at **96%** of the top or bottom edge of the pane of the newest 120 bars and was not one bar earlier in the same window (spec 2.1-2.2; `fadeCloseEntryAt`, `supabase/functions/_shared/macd-fade.ts`, unchanged). The side is the **fade** (the top a SELL, the bottom a BUY). One e-mail; the price in is a pair's **ask close on a BUY and bid close on a SELL** of the bar of its own chart (GMO's read, as given: `fadeQuotes`, spec 2.3), gold's and a share's close; **no stop and no target**. Rule ids (spec 3.7): USD/JPY and AUD/USD **`macdx_12_26_9_w600_15min_fade96of120_in_v12`** on **`'15min'`**; EUR/JPY, AUD/JPY, EUR/USD and gold v40's `macdx_12_26_9_w600_1h_fade96of120_in_v11` on `'1h'` (unchanged); the shares **`stockmacd_12_26_9_w600_15min_fade96of120_in_v5`** on `'15min'`. The `macdx` subscriptions of USD/JPY and AUD/USD and the `stockmacd` ones get `'15min'` twins before the release (spec 3.6) and their `'1h'` rows are deleted later (spec 6.3 step 9); the four 1-hour charts' `macdx` rows are not touched. `pairs-v12` reads the `'15min'` rows only.

The statements (spec 7.3):
- **`pairs-v12.min.sql`: USD/JPY and AUD/USD only.** v11's statement on v7's 15-minute parts (v7's head, the 15-minute FRONT with v9's bid and ask closes and `paid`, v7's guards and day's end, v7's 15-minute constants in BACK 1 and BACK 2) with the new id and the switch's fields (v12.2), as first built; per pair its `syms` (`src/syms-pairs-v12.part`) keeps the two rows of USD/JPY and AUD/USD as they were and drops the other three, and its RUN row gains `macdx_15min_rows_other_pairs` (v12.3). Every CTE of it is scoped by `syms`, so for the two pairs everything it counts stays right, and the three 1-hour pairs are not in it (each 15-minute entry of theirs would be `missing`, and v41's own `'1h'` rows of theirs would count in `other_macdx_1h_rule_rows` and in `late1h` every day).
- **`pairs1h-v11.min.sql` (new): EUR/JPY, AUD/JPY and EUR/USD on v11's form.** `pairs-v11`'s parts with a three-row `syms` (`src/syms-pairs1h-v11.part`: those three rows of `src/syms-pairs-v11.part` as they are, `live_ms` 1795003200000, decimals 3, 3, 5) and its own header (`src/header-pairs1h-v11.part`); its RUN row says `pairs1h.sql v11`. No markers. It is sent from the GMO day after the switch day: `pairs-v11` holds all five pairs, and run after the switch day its USD/JPY and AUD/USD rows would be `missing` at every 1-hour entry (its statements have a start and no end) and, after spec 6.3 step 9, `no_subscription` (back2-v11.part:37). `pairs-v11.*` stay byte for byte (the switch day, a rollback).
- **`gold-v11.min.sql`** unchanged, every day: v41 judges gold as v40 (the same id and chart), so gold has no switch day.
- **`stocks-v12.min.sql`**: `stocks-v11` on `'15min'`, as first built (the shares move as the first version said; their bars are not stored, so nothing is recounted).
- **`gold-v12.min.sql`** (gold on the 15-minute chart, from the first build) is **never sent**. It stays in the repository unchanged (byte for byte, v12.5), with its markers (`src/syms-gold-v12.part`), which keep it from running if sent by mistake, and its bench scenarios, as a record; it is not a release check.

With comments: `pairs-v12.sql`, `pairs1h-v11.sql`, `gold-v12.sql`, `stocks-v12.sql`. Built by `bash src/build.sh` like the others; every v3 to v11 file, `src/install-v9*.sql`, the two v9 migrations and `gold-v12.*` / `stocks-v12.*` came out of the per-pair build byte for byte as before (v12.4).

**`pairs-v12`'s go-live constants are markers until the release** (as v11's were before v40's): `{{GO_LIVE_MS_PAIRS}}` / `{{END_1H_MS_PAIRS}}` in `src/syms-pairs-v12.part` (the rows of USD/JPY and AUD/USD); they stay in `pairs-v12.min.sql`, and while one is there the statement does not run (PostgreSQL stops at the `{`: bench scenarios p35, p36). (`{{GO_LIVE_MS_GOLD}}` / `{{END_1H_MS_GOLD}}` in `src/syms-gold-v12.part` stay for good: `gold-v12` is never sent; g12, g13.) Until v12 is in (the constants set and built, merged, the Routine's prompt replaced and read back), every morning report says, word for word: 「USD/JPY と AUD/USD の新しい形（15分足・確定96%・逆張り）の判定は数え直していません」, and for the shares 「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」 (spec 7.3; the switch-day prompt's step 5, v12.6).

**What it checks, and what it does not.** That every fade e-mail of USD/JPY and AUD/USD on the 15-minute chart (`pairs-v12`) and of EUR/JPY, AUD/JPY, EUR/USD and gold on the 1-hour chart (`pairs1h-v11`, `gold-v11`; v11.3) went out where the rule says (the bar, the side), at the price production must have put in (the ask / bid close of the stored file of the pair's own chart; gold's close), one side a bar, with no stop and no target; that no other pair (nor gold) has a 15-minute `macdx` row (`pairs-v12`'s RUN `macdx_15min_rows_other_pairs`); for the shares only the last three, from their rows. It does **not** measure win rate, profit or loss, and it says nothing of where a price goes after the mail.

### v12.1 Which statements for which GMO day, the go-live constants, the switch day and a rollback

| GMO day K | USD/JPY, AUD/USD | EUR/JPY, AUD/JPY, EUR/USD | gold | shares |
|---|---|---|---|---|
| before the switch day | `pairs-v11` (five pairs, as now) | the same `pairs-v11` | `gold-v11` | `stocks-v11` |
| **the switch day** (the GMO day in which v41 first answers) | `pairs-v11` (these two read from END_1H on as not v11's) and `pairs-v12` (these two) | `pairs-v11`, read as any v11 day | `gold-v11`, read as any day | `stocks-v11` and `stocks-v12` |
| after it | `pairs-v12` | **`pairs1h-v11`** | `gold-v11` | `stocks-v12` |

`gold-v12` is never sent. In a rollback (spec 6.4), on the GMO days the v41 window touches: `pairs-v11`, `gold-v11`, `stocks-v11`, `pairs-v12` and `stocks-v12`; after the window, v11's three only (the five-pair `pairs-v11`; `pairs1h-v11` is not sent then): the rollback prompt, v12.6.

**The go-live constants of `pairs-v12`, per pair (only in the rows of USD/JPY and AUD/USD; spec 6.2, 6.3 steps 5 and 8), read from the run's records (`net._http_response`, kept about 6 hours, docs §8.141):**
- `live_ms`: the open (epoch ms) of the first 15-minute bar v41 judged for the pair, in the first answer of `signal-alerts-v41-...` whose judged chart carries the `fade` field (in the run's record `newest` is the bar's open, spec 6.3 step 5). With v41's first answer from H:06 to H:18 UTC (spec 6.2's aim) it is H:00 for both (spec 7.3).
- `end_1h_ms`: the end (open + 1 h) of the last 1-hour bar v40 judged for the pair, from v40's last answers (`newest` + 1 h of the last record of that chart). With a first answer of v41 from H:06 to H:18 it is H:00 for both (spec 7.3), when one of v40's reads of the H:00 close judged the hour; when none did, v40's last judged bar ends at H-1:00 (spec 6.2: the four-bar gap below).

Write the numbers in place of the markers in `src/syms-pairs-v12.part` (if the two pairs differ, each pair's own numbers in its row), run `bash src/build.sh` (in a copy of the tree, v12.4), check that every v3 to v11 file, `pairs1h-v11.*`, `gold-v12.*`, `stocks-v12.*`, `src/install-v9*.sql` and the v9 migrations did not change (`git status`; the build's `v3.md5` check), run `python3 -I bench/structure12.py --released`, fill in v12.5's md5 and only then put the switch-day prompt into the Routine (spec 6.3 step 8). EUR/JPY, AUD/JPY, EUR/USD and gold have no switch: `pairs1h-v11` and `gold-v11` keep v40's `live_ms` 1795003200000. The shares' statement has no go-live constant (as `stocks-v11`): it reads rows, and before v41 there are none under its id.

**What `end_1h_ms` does in `pairs-v12`** (it is not a limit of the recount; the recount starts at `live_ms`, as every version's did):
- `macdx_1h_rows_after_end_1h` (SUMMARY, and attention `macdx_1h_rows_after_end_1h=N`, so `CHECK`): the 1-hour `macdx` rows of the day of USD/JPY or AUD/USD, of any id, whose bar ended after `end_1h_ms`. v40 judged no 1-hour bar of theirs after it, so such a row is a finding on every day, the switch day included (in a rollback, v40's rows after the v41 window come here: expected then, below).
- `switch_gap_bars` / `switch_overlap_bars` (SUMMARY, told, never `CHECK`): the 15-minute slots of the day judged by neither form (open in [`end_1h_ms`, `live_ms`): v40 had stopped and v41 had not started; an entry there is `not_mailable` `before_go_live`) and by both (open at or after `live_ms` and ending at or before `end_1h_ms`: a 15-minute bar inside v40's last judged hour). Spec 6.2: a gap from a first answer of v41 at H:00 (three bars), at H:01 to H:03 when v40's H:00 read did not judge the hour, at any minute from H:04 on when none of v40's reads of the H:00 close judged the hour (four bars), or after H:18; an overlap only from a first answer at H:01 to H:03 (no longer from gold: gold does not move). Both are 0 on every day but the switch day. Either is written down (docs §8.156) and told to the owner; nothing else is done.
- `go_live_utc` and `end_1h_utc` in each SUMMARY (per chart), and `end_1h_utc` (the latest of the two) beside `go_live_utc` (the earliest) in the RUN row.

**The switch day, read by the Routine** (spec 7.3; the prompt is v12.6):
- **`pairs-v11`** (the five pairs) runs for the switch day. Its statements have a start (`live_ms` = 1795003200000) and no end (v11.1), so they expect fade entries at every 1-hour bar of the day: **every LINE of USD/JPY or AUD/USD of a 1-hour bar opened at or after `end_1h_ms` is not v11's** (a `missing` there, and a SUMMARY `CHECK` with `missing=N` from those lines only, is not an error); their lines before it, and **every line of EUR/JPY, AUD/JPY and EUR/USD**, are read as on any v11 day (v41 judges those three as v40: the same id, the same `'1h'` rows; they have no switch). v11's `other_macdx_1h_rule_rows` should stay 0 (v41 writes the three pairs' rows under v11's own id, and USD/JPY's and AUD/USD's on `'15min'`, which v11 does not read). `stocks-v11` counts v41's 15-minute share rows in `other_stockmacd_rule_rows`, and its RUN `stockmacd_subscriptions_not_1h` the `'15min'` share twins put in before the switch (`src/stocks-v11.part`:113): both expected on the switch day.
- **When USD/JPY's or AUD/USD's 1-hour day file of the switch day is not stored** (review finding (3) of spec 7.3; only something that still reads that 1-hour chart after the day ends stores it: the sharp-rise e-mail's followers or the live chart; who does is not known here): `pairs-v11` answers `NO_DATA` for that pair and day (`src/guard-pairs.part`:51-52, :55, counting only the files of the day's key, `src/head.part`:8-9). Then **none of the day's v40 bars of that pair is recounted**: the whole GMO day from 21:00 UTC of the day before to `end_1h_ms`, not only the last bars; its mails of the day are `unchecked` (`src/back2-v11.part`:48) and the SUMMARY's verdict is `NO_DATA` (:76). (The first version of this section said "v40's last bars are not checked": too narrow; corrected.) EUR/JPY's, AUD/JPY's and EUR/USD's 1-hour files keep being stored (v41 reads those charts, and the sweep keeps an ended file when it reads one), so this does not reach them.
- **`gold-v11`** has no switch reading: it is read as on any day. (Review finding (3), gold's half: the first version of the prompt told the reader to write, when `gold-v11` answers `STALE_ROW`, that v40's last bars could not be checked. That is wrong: `STALE_ROW` (`src/guard-gold.part`:29) still recounts every bar the stored row holds, and only bars after the row's newest closed bar cannot be told "no fire" from "not read yet" (:35-37). `STALE_ROW` keeps its everyday meaning.)
- **`pairs-v12`** (USD/JPY and AUD/USD): every bar opened before `live_ms` is `before_go_live` (an entry there `not_mailable`); `other_macdx_1h_rule_rows=N` (v40's 1-hour fade rows of the day of the two pairs, `_1h_fade96of120_in_v11`) is expected while `macdx_1h_rows_after_end_1h` is absent; `switch_gap_bars` and `switch_overlap_bars` are told (above: the overlap only from a first answer at H:01 to H:03); `history_files_missing` is expected on the switch day (spec 7.3: since v33 only other rules' 15-minute followers and the live chart stored 15-minute day files, so days may be missing before v41's first read; a window across a missing file bridges it, so that pair's numbers of the day are not to be trusted, v7.5).
- **`stocks-v12`** counts v40's 1-hour share rows (`stockmacd_12_26_9_w600_1h_fade96of120_in_v4`) in `other_stockmacd_rule_rows`: expected on the switch day. Until spec 6.3 step 9, its RUN `stockmacd_subscriptions_not_15min` counts the `'1h'` share rows: expected, read so (after step 9 it should be 0, unless a rollback has rebuilt the `'1h'` share rows: then expected until 6.4's `'15min'` delete).
- On the days after it, `pairs1h-v11` is sent in place of `pairs-v11` and read as any v11 day; any `other_macdx_1h_rule_rows`, `macdx_1h_rows_after_end_1h`, `other_stockmacd_rule_rows`, `switch_gap_bars` or `switch_overlap_bars` above zero is a finding. `macdx_15min_rows_other_pairs` (`pairs-v12`'s RUN) above zero is a finding on every day, the switch day included.

**A rollback** (spec 6.4), as the rollback prompt (v12.6) reads it. **The v41 window** runs from v41's first answer to v40's first answer again (both from the run's records) and is written down at the rollback. On the GMO days it touches, `pairs-v11`'s USD/JPY and AUD/USD lines of 1-hour bars opened at or after END_1H and before v40's first judged 1-hour bar again are not v11's (a `missing` there, and a SUMMARY `CHECK` from those lines only, is not an error; read from END_1H, not from v41's first judged 15-minute bar: in spec 6.2's four-bar gap the 1-hour bar before LIVE was judged by neither version); the other three pairs' lines and gold's are read as on any v11 day. `pairs-v12`'s lines of 15-minute bars opened after v41's last judged 15-minute bar are not v12's (`missing` there is expected: its statements have a start and no end); `macdx_1h_rows_after_end_1h` and `other_macdx_1h_rule_rows` from v40's 1-hour rows after the window are expected, and on a day that holds both kinds, v40's 1-hour rows before END_1H in `other_macdx_1h_rule_rows` too. `stocks-v11`'s `other_stockmacd_rule_rows` (v41's 15-minute share rows) and `stocks-v12`'s (v40's 1-hour share rows) on the window's days are expected, and so are both RUN subscription counts, `stocks-v11`'s `stockmacd_subscriptions_not_1h` (the `'15min'` share rows, `src/stocks-v11.part`:113) and `stocks-v12`'s `stockmacd_subscriptions_not_15min` (the `'1h'` share rows 6.4 rebuilt, `src/stocks-v12.part`:114), on every day the prompt runs: both sets exist from the rebuild to 6.4's `'15min'` delete, which waits for the run of the window's last GMO day. If the window holds K_SWITCH and the switch-day prompt has not read it (a revert before the first 00:16 UTC run after the switch), K_SWITCH is also read with the switch day's readings above. From the day after the window, the v11 prompt again (the five-pair `pairs-v11`).

### v12.2 What differs from v11 and from v7 (`diff pairs-v11.min.sql pairs-v12.min.sql`, `diff pairs-v7.min.sql pairs-v12.min.sql`, the same for gold), and per pair

**Per pair** (the rewrite of 2026-11-19, spec 7.3; checked with `diff` after the build):
- `pairs-v12.min.sql` against the first build's (c9259c6): the `syms` rows of EUR/JPY, AUD/JPY and EUR/USD gone (USD/JPY's and AUD/USD's as they were), and the RUN row's `macdx_15min_rows_other_pairs` (v12.3); nothing else. `pairs-v12.sql` also has the new comments of its two pairs-only parts (`header-pairs-v12`, `syms-pairs-v12`; `src/build.sh` uses them for `pairs-v12` alone, and `src/assemble.py --strip` drops comment lines, so `pairs-v12.min.sql` does not carry them).
- The RUN count goes through a slot, `{{RUN_OTHER_PAIRS}}`, at the end of the RUN row's `end_1h_utc` line in `back2-v12.part` (the same text in `pairs-v12` and `gold-v12`, so a count written into the part itself would change `gold-v12` too, and there count every USD/JPY and AUD/USD row): `src/build.sh` fills it per file with `--sub`, the count's field for `pairs-v12` and an empty string for `gold-v12`, whose `.sql` and `.min.sql` stayed byte for byte (md5, v12.5).
- `diff pairs-v11.min.sql pairs1h-v11.min.sql`: the `syms` rows of USD/JPY and AUD/USD gone (the other three as they are) and the RUN row's `sql` (`pairs1h.sql v11`); nothing else. `pairs1h-v11.sql` has its own header part.

The rest of this section is the first build's (the five pairs and gold on 15-minute bars); it holds for `pairs-v12` as it is, and for `gold-v12` as the record it is.

From v11 (the fade, unchanged) to the 15-minute chart: the same constants v7 changed from v6 (v7.2), and nothing else of the recount:

| what | v11 | v12 | production code it mirrors (line numbers of HEAD 3e65a88, v40's code: the function's build moves them) |
|---|---|---|---|
| head: history reach (`from_key`) | `- 40` days (`head.part`) | `- 13` days (`head-v7.part`) | `fetchRecentQuotes` for 601 bars (analyze/price-source.ts:181-226), `klinePreloadDays("15min", 601)` = 13 (indicators.ts:1205-1211) |
| the pairs' files (`f.interval`) | `'1hour'` | `'15min'` | `fetchLiveQuotes(pair, "15min", ...)` (index.ts:1143), the files it stores (index.ts:814-821, :844-850) |
| closure test (`usableBars`) | `ot + 3599999` | `ot + 899999` | `barInsideClosure(open, 15 min)` (v7.2) |
| gold's row / "closed" | `interval = '1h'`, `ot + 3600000` | `'15min'`, `ot + 900000` | `live_chart_fallback` of the chart's own interval (index.ts:1035), `historyOfBars` (index.ts:1051) |
| the pairs' FRONT | `front-pairs-v9.part` (1-hour, with the highs and lows the ride read) | `front-pairs-v12.part`: v7's 15-minute FRONT with the bid / ask closes (`bc`, `ac`) and `paid` only (no highs and lows: nothing reads them) | `ridePaidAt(side, quote)` (indicators.ts:648) on the 15-minute read's own quote (`fadeQuotes`, spec 2.3, 3.2 item 3) |
| gold's FRONT | `front-gold-v11.part` | `front-gold-v12.part`: v7's gold FRONT and the same empty `paid` | gold's price = the last closed bar's close |
| guards and day's end | `guard-pairs`, `guard-gold`, `dayend-pairs-v4`, `dayend-gold-v4` | v7's: `guard-pairs-v7` (`history_files_missing` only for the files production's walk reads, v7.6), `guard-gold-v7` (15-minute judgeable slots, the cap's day on `ot + 900000`), `dayend-pairs-v7` (`END_MS - 900000`), `dayend-gold-v4` (as v7) | v7.2, v7.6 |
| weekend window, close time | `ot + 3600000` | `ot + 900000` | the pairs read at minutes 0, 1 and 3 after a quarter-hour close (`gmoIntervalsDue`, indicators.ts:1024), gold from a minute after it until the next close (`twelveCloseDue`, :1106), all inside the close's own quarter hour; skipped while `isPossiblyClosed` (market-hours.ts:35; index.ts:763): the never-judged bars are those whose close is in [Friday 21:00, Sunday 22:00) UTC, as v7 |
| `day_hours_missing` step | `/ 3600000` | `/ 900000` | (v7's name kept: it counts 15-minute slots) |
| the mails read | `interval = '1h'`, `..._1h_fade96of120_in_v11` | `interval = '15min'`, `macdx_12_26_9_w600_15min_fade96of120_in_v12` | `fadeRuleId("macdx", MACDH_INTERVALS[0], 12)` (spec 3.7) |
| subscriptions counted | `'1h'` `macdx` | `'15min'` `macdx` | the twins (spec 3.6) |
| other macdx rows (`other_macdx_1h_rows`, attention `other_macdx_1h_rule_rows=N`) | `'1h'` and not the v11 id | v7's reading: `interval in ('1h', '15min')` and not (`'15min'` with the v12 id): every 1-hour macdx row (v40's fade rows on the switch day and in a rollback, this rule's id on `'1h'`, any older id) and every 15-minute macdx row of another id (v7's). **The field names are kept** (the Routine reads them) | - |
| go-live | 1795003200000 (all six) | the markers `{{GO_LIVE_MS_PAIRS}}`, `{{GO_LIVE_MS_GOLD}}` (v12.1) | spec 6.2 |
| new: `end_1h_ms` | - | the markers `{{END_1H_MS_PAIRS}}`, `{{END_1H_MS_GOLD}}` (`syms`, a sixth column); the CTEs `late1h` and `swb`; SUMMARY `macdx_1h_rows_after_end_1h`, `go_live_utc`, `end_1h_utc`, `switch_gap_bars`, `switch_overlap_bars`, attention `macdx_1h_rows_after_end_1h=N`; RUN `end_1h_utc` (v12.1) | spec 6.1, 6.2, 7.3 |
| RUN | `pairs.sql v11` / `gold.sql v11`, the v11 id | `pairs.sql v12` / `gold.sql v12`, the v12 id | - |
| texts | `no BID/ASK 1hour file`, `no XAU/USD 1h row`, gold's note "about 1 minute after the close" | v7's: `15min`, "1 to 15 minutes after the close" | - |

Seen from v7 (the 15-minute zone rule at 95%), v12 is v7's text with exactly v11's changes to v8 (v11.2: 0.96 eight times, the fade's side, the price in `paid` and `entry_diff_ticks` against it, `n_st` / `stop_or_target`, `msides` / `other_side`, the new id) plus the new rows of the last table row above; `diff pairs-v7.min.sql pairs-v12.min.sql` holds those and nothing else (checked after the first build, 2026-11-19; the same for gold). Since the per-pair rewrite `pairs-v12` also differs from v7 by its two-row `syms` and the RUN count (above).

Unchanged (the same part files as v7 and v11): the engine (`engine-head-v4`, `engine-closes`, `engine-rec-v4`: 600-bar windows, the Pine recursion, the 120-position pane), `near_edge` (2 ticks), the verdict logic and words, the GMO day roll at 21:00 UTC, the Twelve Data cap of 780, the `not_mailable` reasons. New parts: `header-pairs-v12`, `header-gold-v12`, `syms-pairs-v12`, `syms-gold-v12`, `front-pairs-v12`, `front-gold-v12`, `back1-v12`, `back2-v12`; the shares: `header-stocks-v12`, `stocks-v12`; per pair: `header-pairs1h-v11`, `syms-pairs1h-v11` (`pairs1h-v11`). `src/assemble.py` now also names a marker with a digit in it (`{{END_1H_MS_...}}`) among the unreplaced ones; the text it writes is as before (the v3 to v11 files came out byte for byte the same).

**The shares** (`stocks-v12` = `stocks-v11` with, spec 7.3): the new id `stockmacd_12_26_9_w600_15min_fade96of120_in_v5` (the rows read, the other ids, the RUN row); the subscriptions on `'15min'`; `n_iv` counts rows not on `'15min'`; `closed_at` within (0, 900] seconds after the open (`stockBarEnd` on 15-minute bars: the open + 15 minutes, or the session's end when earlier, spec 3.3 item 4); the RUN row's `shares_followed_15min`, `subscriptions_15min` (from the `'15min'` rows) and `stockmacd_subscriptions_not_15min` (rows not on `'15min'`: until spec 6.3 step 9 the `'1h'` rows, expected); the labels `interval_not_15min`, `closed_at_not_within_15min` (and `..._rows` on the LINE); the comments.

### v12.3 The answer

**Pairs and gold**: v11's columns, words and fields (v11.3: RUN / SUMMARY / LINE, `paid`, `entry_diff_ticks`, `other_side`, `stop_or_target`, the verdicts and `not_mailable` reasons), on 15-minute bars, with:
- RUN: `sql` `pairs.sql v12` / `gold.sql v12`, `rule` `macdx_12_26_9_w600_15min_fade96of120_in_v12`, `go_live_utc` (the earliest `live_ms`), `end_1h_utc` (the latest `end_1h_ms`), `sql_md5` / `sql_chars` as before; and in `pairs-v12` only (per pair, spec 7.3 "A blind spot closed") **`macdx_15min_rows_other_pairs`**: the day's `signal_alerts` rows with `kind = 'signal'`, `interval = '15min'`, `rule like 'macdx%'` (any id) and a pair not in its `syms` (EUR/JPY, AUD/JPY, EUR/USD, gold, or any other), counted by the bar's open in the range as the other counts are. No statement reads such a row otherwise (`pairs-v12`'s CTEs are scoped by its two pairs; v11's other rows read `'1h'` only, back1-v11.part:88; v11.7), so **above 0 it is a finding** on every day (v41 judging a chart that is not the pair's). The RUN row stays `info`: the count is read from the RUN row, not from a SUMMARY. `gold-v12`'s RUN row has no such field.
- SUMMARY: `macdx_1h_rows_after_end_1h` (and its attention, a finding), `go_live_utc`, `end_1h_utc`, `switch_gap_bars`, `switch_overlap_bars` (told, not a finding; v12.1). The names `band_bars`, `expected_fires`, `day_hours_missing` (15-minute slots), `judgeable_hours_without_a_bar` / `last_judgeable_open_utc` (gold: 15-minute slots), `other_macdx_1h_rows` / `other_macdx_1h_rule_rows` (both charts' other macdx rows, v12.2) are kept.
- LINE: `paid` is the ask / bid close of the bar in the stored **15-minute** file (gold: the rounded close); a line's bar is a 15-minute bar (`bar_open_utc` on the quarter hours).

**`pairs1h-v11`** (EUR/JPY, AUD/JPY, EUR/USD on v11's form): v11.3's answer for those three pairs; its RUN row says `sql` `pairs1h.sql v11`. Every SUMMARY and LINE row of the three is `pairs-v11`'s of the same day (the CTEs are per symbol; bench, v12.4).

**Shares** (`stocks-v12`, nothing recounted): v11's (v11.3) with the `_15min` names of v12.2: RUN `shares_followed_15min`, `subscriptions_15min`, `stockmacd_subscriptions_not_15min`; SUMMARY `interval_not_15min`, `closed_at_not_within_15min`; LINE `interval_not_15min_rows`, `closed_at_not_within_15min_rows`, `why` parts `interval_not_15min`, `closed_at_not_within_15min` (closed_at not within (0, 15 min] after the open). A Tokyo share's `lag_*` is about 16 minutes or more (Yahoo's Tokyo delay, spec 2.4; counted from the code, not measured on 15-minute reads): told, not judged.

Suggested Japanese for the report (this writer's wording, as v11.3's; the owner reads Japanese): v11.3's sentences with 「1時間足」 read as 「15分足」 (`entry_differs`, pairs: 「メールの入る値段が、保存された15分足の終値（買いは ask、売りは bid）と違う」; gold: 「メールの入る値段が、保存された金の15分足の終値と違う」); `macdx_1h_rows_after_end_1h` = 「1時間足の判定（v40）が終わった後の足に、1時間足の MACD の行がある（v40 は、その足を判定していないはず）」; `switch_gap_bars` and `switch_overlap_bars` as the switch-day prompt words them (spec 7.3, v12.6): 「switch_gap_bars（どちらの形でも判定されなかった15分足の本数。v41 が最初に答えたのが毎時0分の時〈3本〉、毎時1〜3分で v40 の0分の読み込みが判定しなかった時、毎時4分以後で、毎時0分に確定した1時間足を v40 がどの読み込みでも判定しなかった時〈4本〉、毎時18分より後の時に、USD/JPY と AUD/USD で起こりうる）」 and 「switch_overlap_bars（両方で判定された15分足の本数。v41 が最初に答えたのが毎時1〜3分の時に、USD/JPY と AUD/USD で起こりうる）」 (this README's first wording said the overlap could come from gold: gold no longer moves); `macdx_15min_rows_other_pairs` as the prompt words it: 「macdx_15min_rows_other_pairs は、どの日でも 0 でなければ見つけたこととして報告する（ほかのペアの15分足の行）。」; for the shares every day: 「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」. No win rate is written from these statements, and no report text says where a price goes after the mail.

### v12.4 How v12 was tested (2026-11-19, a local bench: PostgreSQL 16.15, Deno 2.9.6; `bench/`, in the repository)

There were no v41 rows and no v41 mails anywhere when v12 was built (v41 was being built beside this one; nothing of production was read). So the statements were tested on a local database against **the function's own code**. The first build (five pairs) was tested on the working tree as it was then; the per-pair build was tested on **HEAD 0b5c825's `supabase/functions`** (a `git archive` copy, with this folder as written beside it): the function's per-pair build was being edited in the working tree at the same time, and its `deno check` failed there at that moment in `signal-alerts/indicators.ts` (a call of `fadeMeasuredLine` with two arguments against a three-argument signature in the edited `_shared/macd-fade-measured.ts`), not in the bench. At that moment the text of each export the bench imports (below), each from its `export` to the next, was the same in HEAD and in the edited tree (compared by a script), and the edit of `_shared/macd-fade.ts` changed comments only; the bench was not run on the edited tree.
- **The data**: `bench/gen12.py` (GMO 15-minute day files, BID and ASK, `interval '15min'`, the five pairs, 2026-11-01 22:00 to 2026-12-31 22:00 UTC, winter hours, trending spells; the ask is the bid plus 2 to 5 ticks; per pair it keeps the five: the other three are loaded and neither followed nor mailed) and `bench/gen_gold12.py` (gold's stored 15-minute row, Sunday 22:00 to Friday 21:00 UTC). `pairs1h-v11` is tested on v11's bench data (`bench/gen.py`, `bench/sim11.ts`, unchanged).
- **The simulation** (`bench/sim12.ts`) imports `fadeCloseEntryAt` (`_shared/macd-fade.ts`), `ridePaidAt`, `gmoIntervalsDue`, `twelveCloseDue`, `latestCloseMs`, `freshFor` (`signal-alerts/indicators.ts`) and `isPossiblyClosed` (`_shared/market-hours.ts`) and plays production over every bar with 600 bars before it: the entry on the 600 closes as the chart draws them, the price in (`ridePaidAt` on the bar's own quote; gold's close), the reads taken from production's own schedule (a pair's where `gmoIntervalsDue` has `15min` and `latestCloseMs` is the bar's close: minutes 0, 1 and 3; gold's where `twelveCloseDue("15min")` gives the bar's close: minutes 1 to 14; a second into the minute; within `freshFor("15min")`; the sim stops if a close gets other than 3 or 14 reads), mailed when one read is outside the weekend gate; the bench's go-live (the pairs 2026-11-25 10:00 UTC; gold, for `gold-v12`'s record, one bar earlier, 09:45) and `end_1h_ms` 10:00 (so the pairs switch cleanly and gold has one bar judged by both forms); `stop` and `target` null; and, worked out on its own, `near_edge`. **Per pair, in the pairs' run the followers and the rows it writes narrow to USD/JPY and AUD/USD** (`PAIRS_15MIN`; spec 7.3: narrowing only the comparison would not do, since every `'15min'` row of another pair would be counted in `macdx_15min_rows_other_pairs` on every clean day): two followers on USD/JPY, one on AUD/USD, `'15min'` `macdx`; no subscription, no row and no line for EUR/JPY, AUD/JPY and EUR/USD. The gold run is as it was (one follower).
- **The comparison** (`bench/check12.py`): the statement for every GMO day, keys 20261112 to 20261231, Monday to Saturday (43 days a seed), the LINE set (instrument, bar, side, verdict) against the simulation's, and per line `paid`, `close`, `near_edge`, `entry_diff_ticks` 0, the rows a follower and `mail_status` (ok lines), the reasons (not_mailable lines), no `other_side` / `stop_or_target_rows`; per instrument and day `expected_fires`, `macdx_1h_rows_after_end_1h` 0, and `go_live_utc`, `end_1h_utc`, `switch_gap_bars`, `switch_overlap_bars` against the same worked out from the constants; per day, new with the per-pair build: the SUMMARY rows of exactly USD/JPY and AUD/USD (gold: XAU/USD), and `pairs-v12`'s RUN `macdx_15min_rows_other_pairs` 0 (`gold-v12`'s RUN without that field).
- **`pairs1h-v11` against `pairs-v11`** (`bench/check1h.py`, new): on v11's bench data of each seed (`gen.py`, then `sim11.ts`: the five pairs' 1-hour files and v40's `'1h'` rows), both statements for every GMO day, keys 20261102 to 20270108, Monday to Saturday (59 days a seed), with v11's bench go-live (2026-11-18 10:00 UTC) in place of 1795003200000 in both, as `check11.py` does: every SUMMARY and LINE row of EUR/JPY, AUD/JPY and EUR/USD the same in both answers and in the same order (the data as the statement wrote it), no row of another instrument in `pairs1h-v11`'s, its RUN `sql` `pairs1h.sql v11`, and the two RUN rows different only in `sql`, `lines`, `elapsed_s`, `db_now_utc`, `sql_md5` and `sql_chars`.
- **The structure** (`bench/structure12.py`, new; no database): for `pairs-v12`, `gold-v12`, `stocks-v12`, `pairs1h-v11` and v11's three: both files ASCII only; `strip(X.sql) == X.min.sql`; `{{START_MS}}` and `{{END_MS}}` once each in every file; the markers as expected (`GO_LIVE_MS_PAIRS` and `END_1H_MS_PAIRS` twice each in `pairs-v12`'s files, the two pairs' rows; `GO_LIVE_MS_GOLD` and `END_1H_MS_GOLD` once each in `gold-v12`'s; none in the others; no `{{RUN_OTHER_PAIRS}}` left; with `--released`, none in `pairs-v12` and 13-digit numbers in both its rows); outside quoted strings the `.min.sql` files hold no `;` and none of the words insert / update / delete / drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge. `run12.sh` runs it first.

**The first seed** (spec 7.3: the weekend scenarios must still run). `bench/run12.sh` hands its first seed to the scenarios and the teeth. With the simulation cut to USD/JPY and AUD/USD, p33 and p34 need an AUD/USD entry in the weekend window and p37 an entry on a Friday bar opened 20:00 to 20:30 UTC; `scen12.py` now **fails, not skips,** without them (p33, p34, p37 told as FAIL) and `teeth12.py` **exits 1** when a change is not caught (or cannot be made). Found with the real `sim12.ts` (`gen12.py` and `sim12.ts` on seeds 1 to 10, on HEAD's function code, 2026-11-19): seeds 3, 5 and 7 have both kinds; 1, 2, 4, 6, 8, 9 and 10 do not (seed 1 has neither; so the review's port was right on seeds 1, 3, 5 and 7). p21 (the switch day's lines) also needs, on the switch day (key 20261125), an entry before `live_ms` and one from it: seeds 5 and 7 have both, seed 3 has no entry from `live_ms` that day (a run with seed 3 first: 68 of 69 passed, p21 failed for that reason). So **`run12.sh`'s default first seed is 5** (seed 5's cases: p33 / p34 the AUD/USD SELL entry of the bar opened Friday 2026-12-18 20:45 UTC, p37 the USD/JPY BUY entry of the bar opened Friday 2026-12-11 20:30 UTC).

**The per-pair bench** (`MC_TEETH=1 bash bench/run12.sh 5 1 2 3 4 6 7`: one run, 2026-11-19 from 21:29:04 to 21:43:54 UTC, PostgreSQL 16.15 in a scratch cluster, TCP only; 14 minutes 50 seconds; exit 0):
- **The structure**: all seven statements' checks passed (`problems 0`).
- **USD/JPY and AUD/USD** (`pairs-v12`), seeds 1 to 7 (301 GMO days): **854 lines, days that differ 0**: 628 `ok` (298 BUY, 330 SELL), 226 `not_mailable` (215 `before_go_live`, 9 `weekend_window`, 2 both); every `paid` the simulation's price in, every `close`, every `near_edge` (53 lines true), every `expected_fires` and every switch field equal; `macdx_15min_rows_other_pairs` 0 on every day; the SUMMARY rows of USD/JPY and AUD/USD only. SUMMARY: 504 `OK`; 98 `CHECK`, all `last_day_bar_not_at_day_end` on the Saturday keys (the bench's Saturday key holds only the Friday 21:00 to 21:45 bars; the Routine does not run Saturday keys).
- **Gold** (`gold-v12`, a record; its text is unchanged), the same seeds (301 days): **447 lines, days that differ 0**: 323 `ok` (163 BUY, 160 SELL), 124 `not_mailable` (123 `before_go_live`, 1 `weekend_window`); `near_edge` true on 3. SUMMARY: 203 `OK`; 49 `CHECK` with `judgeable_hours_without_a_bar=1` on the Monday keys; 49 `NO_DATA` on the Saturday keys: every number the same as the first build's record below (gold's text and data did not change).
- **`pairs1h-v11` against `pairs-v11`**, seeds 1 to 7 (413 GMO days): **every SUMMARY and LINE row of EUR/JPY, AUD/JPY and EUR/USD equal, in the same order, days that differ 0**: 1,239 SUMMARY rows and 403 LINE rows of the three (303 `ok`, 100 `not_mailable`) compared, the 1,111 rows of USD/JPY and AUD/USD in `pairs-v11`'s answers left aside; `pairs1h-v11`'s answers held no row of another instrument, its RUN `sql` was `pairs1h.sql v11`, and the two RUN rows were the same in every field but `sql`, `lines`, `elapsed_s`, `db_now_utc`, `sql_md5` and `sql_chars`.
- **Rows changed on purpose** (`bench/scen12.py`, seed 5): **69 scenarios, 69 passed, 0 failed**. The pairs (39, p00 to p38): the first build's scenarios (listed in the record below) on USD/JPY and AUD/USD; the switch day's (p17 to p24) on AUD/USD in place of EUR/JPY (`SP`), the picks of a pair with one follower (`P`, `PB`, `PS`, `PL`, `PW`) on AUD/USD; p00 also asks `macdx_15min_rows_other_pairs` 0 and the SUMMARY rows of the two pairs only; **p38 (new)**: in the day of an AUD/USD entry, a stray `'15min'` row of EUR/JPY under the v12 id and one of gold under v7's 15-minute id (counted: `macdx_15min_rows_other_pairs` 2), beside a `'1h'` row of EUR/USD (not counted) and an AUD/USD `'15min'` row of v7's id (a pair in `syms`: counted in its SUMMARY's `other_macdx_1h_rule_rows=1`, not in the RUN count). Gold (14) and the shares (16) as in the record below.
- **The statements changed on purpose** (`bench/teeth12.py`, seed 5, keys 20261123 to 20261128): **27 changes, 27 caught, 0 not caught, 0 setup errors** (14 by the days' comparison of the pairs, 1 by gold's days: the overlap counted in whole hours, gold-v12's record catching it first, and `pairs-v12` alone catches it too: p23 failed with that change, run on its own after the bench; 12 by the scenarios only: `other_side` never told; a target not counted; a stop not counted; the other macdx rows read as v11 did; the weekend window an hour later (p33, p34); the close time an hour after the open in the weekend window (p37); go-live read one bar late; the three changes of `late1h`; the switch's gap from the bar after `end_1h_ms`; the day's end an hour before the range's end). The 27 changes are the first build's, unchanged; none of them touches the RUN count (p00, p38 and the days' comparison pin it).
- About 1.2 s a day for `pairs-v12` on the bench (`elapsed_s`, one day run alone, keys 20261202, 20261209 and 20261216 of seed 5: 1.20, 1.15 and 1.17 s).
- **The build**: `bash src/build.sh` was run in a copy of the tree (`scripts/morning-check` and the two v9 migrations), not in place; there the md5 of every file of `scripts/morning-check` and of both v9 migrations was compared before and after: only `pairs-v12.sql` and `pairs-v12.min.sql` changed among the deliverables (with the four edited sources: `src/back2-v12.part`, `src/build.sh`, `src/header-pairs-v12.part`, `src/syms-pairs-v12.part`), and `pairs1h-v11.sql` / `.min.sql` were new; every v3 to v11 file, `gold-v12.*`, `stocks-v12.*`, `src/install-v9*.sql` and both v9 migrations came out byte for byte; the `v3.md5` check passed (8 x OK); the four files were copied from it.
- `deno check` of `bench/sim.ts`, `bench/sim11.ts` and `bench/sim12.ts`: no error on HEAD 0b5c825's function code (2026-11-19); `sim12.ts` against the working tree of that moment: the function build's error above, outside the bench.

**The record of the first build's bench** (the five pairs and gold on 15-minute bars, c9259c6, 2026-11-19; corrected at the per-pair rewrite by review finding (4) of spec 7.3: it said "The five pairs (37)" and "The shares (`stocks-v12`, 17": `scen12.py` held 68 `scen("` calls, the pairs 38 (p00 to p37), gold 14 (g00 to g13), the shares 16 (s00 to s15); the total 68 and gold's 14 were right). As it was written, with those two numbers corrected:

> Results: `bash bench/run12.sh 1 2 3 4 5 6 7` with `MC_TEETH=1` (one run, 2026-11-19 from 14:04 UTC, PostgreSQL 16.15 in a scratch cluster, TCP only; exit 0):
> - **The five pairs**, seeds 1 to 7 (301 GMO days): **2,194 lines, days that differ 0**: 1,618 `ok` (806 BUY, 812 SELL), 576 `not_mailable` (556 `before_go_live`, 14 `weekend_window`, 6 both); every `paid` the simulation's price in, every `close`, every `near_edge` (109 lines true), every `expected_fires` and every switch field equal. SUMMARY: 1,260 `OK`; 245 `CHECK`, all `last_day_bar_not_at_day_end` on the Saturday keys (the bench's Saturday key holds only the Friday 21:00 to 21:45 bars; the Routine does not run Saturday keys).
> - **Gold**, the same seeds (301 days): **447 lines, days that differ 0**: 323 `ok` (163 BUY, 160 SELL), 124 `not_mailable` (123 `before_go_live`, 1 `weekend_window`); `near_edge` true on 3. SUMMARY: 203 `OK`; 49 `CHECK` with `judgeable_hours_without_a_bar=1` on the Monday keys (the bench's gold has no bar opened Sunday 21:45 UTC: v7's guard, unchanged; v12.7); 49 `NO_DATA` on the Saturday keys. The switch day (key 20261125) shows `switch_overlap_bars` 1 for gold in each seed (7 SUMMARY rows) and nothing for the pairs, as the bench's constants make it.
> - About 5 to 7 s a day for the pairs and about 0.4 s for gold on the bench, one statement at a time (`elapsed_s`; check12.py runs three days at once).
> - **Rows changed on purpose** (`bench/scen12.py`, each inside a transaction that is rolled back, four at a time; seed 1): **68 scenarios, 68 passed, 0 failed**. The five pairs (38): a fade entry the mail matches (`ok`, `paid` the ask / bid close, `entry_diff_ticks` 0, SUMMARY `OK`, the switch fields 0); the row deleted (`missing`); the wrong side (`missing` and `extra`, "recount has the OPPOSITE entry"); the wrong price: a BUY at the mid close (-2 ticks), a SELL at the mid close (+1), a BUY at the 15-minute file's bid close (-5); both sides in one bar (`other_side`); a stop, a target (`stop_or_target`); a bar before `live_ms` without and with a mail; go-live one bar after the entry with and without the mail, and at the entry's bar (`missing`); not sent; dup; a row at a bar with no entry (`extra`); **the switch day** (key 20261125): v40's 1-hour fade row of the bar that ended at `end_1h_ms` (counted in `other_macdx_1h_rule_rows`, not late), a 1-hour row of the bar after it (counted and `macdx_1h_rows_after_end_1h=1`), three rows of which one after (3 counted, 1 late), the entries before `live_ms` `before_go_live` and those from it `ok` with no gap and no overlap, a gap (go-live 10:30: `switch_gap_bars` 2, still `OK`), an overlap (go-live 09:45: `switch_overlap_bars` 1, still `OK`), the 15-minute day files of the two keys before it missing for one pair (`history_files_missing=4`); a 1-hour row on the day after the switch (late); the mail under v40's id on `'1h'` (`missing`, counted, late), under the new id on `'1h'` (`missing`, counted), under v7's 15-minute id (`missing`, counted, not late); no subscription with and without the mail; only the follower's `'1h'` row (its `'15min'` twin missing: `no_subscription_row`); USD/JPY with one of its two followers' rows gone (`ok`, `mail_rows` 1: a limit) and with both; a bar closing in the weekend window (Friday 21:15) mailed anyway (`ok`, "mailed although weekend_window") and not mailed (`not_mailable` `weekend_window`); a Friday bar closing at 20:30 (judged: `missing` without its mail, not `weekend_window`); each of the two markers left in (the statement stops: `syntax error at or near "{"`). Gold (14): the control (`paid` = `close`), missing, the wrong side, a cent off (`entry_diff_ticks` 1) and 0.4 cent off (0: a limit), both sides, a stop, the Twelve Data cap with and without the mail, go-live one bar after the entry, the switch day's overlap (go-live 09:45, `end_1h_ms` 10:00: `switch_overlap_bars` 1, `OK`), v40's gold rows before and after `end_1h_ms` (3 counted, 1 late), each marker left in. The shares (`stocks-v12`, 16; AAPL's bar opened 2026-12-02 14:30 UTC unless said): two followers, one side, one entry (`ok`, RUN `shares_followed_15min` 1, `subscriptions_15min` 2, `stockmacd_subscriptions_not_15min` 0); both sides; two entries; a target; a stop; a row on `'1h'` under the new id (`interval_not_15min`); `closed_at` 16 minutes and an hour after the open (`closed_at_not_within_15min`); New York's last bar (15:45, closed 16:00: `ok`); a Tokyo share's 11:15 JST bar mailed 16 minutes after its close (`ok`, `lag_min_s` 960); not sent; dup; v40's 1-hour share row in the day (`other_stockmacd_rule_rows=1`); nobody follows; only `'1h'` rows (`no_subscription_row`, RUN `stockmacd_subscriptions_not_15min` 2); a row of the day before (not in the day).
> - **The statements changed on purpose** (`bench/teeth12.py`, seed 1, keys 20261123 to 20261128: one change at a time in both statements, then the days compared again and, when they do not catch it, the scenarios): **27 changes, 27 caught, 0 not caught** (15 by the days' comparison: 14 of the pairs, 1 of gold, the overlap counted in whole hours; 12 by the scenarios only: `other_side` never told; a target not counted; a stop not counted; the other macdx rows read as v11 did; the weekend window an hour later; the close time an hour after the open in the weekend window (caught by p37 only, the Friday 20:15 bar); go-live read one bar late; the three changes of `late1h` (on the bar's open, from the bar that ends at `end_1h_ms`, never told); the switch's gap from the bar after `end_1h_ms`; the day's end an hour before the range's end). The changes: the share 0.96 -> 0.95 everywhere (v7's), -> 0.97 everywhere, Zp at 0.95 with Z at 0.96, near_edge's decision at 0.95, the flow's side instead of the fade's, Zp = Z, the price in from the other side of the book, the price in the mid close, `entry_diff_ticks` against the close, `other_side` never told, a target not counted, a stop not counted, the mails read under v11's id on `'1h'`, the mails read on `'1h'` under the new id, the subscriptions read on `'1h'`, the other macdx rows read as v11 did, the files read on `'1hour'`, the weekend window an hour later, the close time an hour after the open (v11's) in the weekend window, go-live never applied, go-live read one bar late, the three `late1h` changes, the gap from the bar after `end_1h_ms`, the overlap in whole hours, the day's end an hour before the range's end (v11's). (A change to a part both statements share was counted caught at the first statement that caught it; gold's statement was then not run separately with that change.) The whole run took 33 minutes 31 seconds; it ended 14:37:51 UTC.
>
> - **The build**: `bash src/build.sh` was run in a copy of the tree (`scripts/morning-check` and the two v9 migrations), not in place, so that the repository's `supabase/migrations` was not written to; there every v3 to v11 file, `src/install-v9*.sql` and both v9 migrations came out byte for byte as they are in the repository (md5 of the 40 files before and after), the `v3.md5` check passed (8 x OK), and the six v12 files were copied from it. Run in place it rewrites the v9 migration with the same bytes.
> - **Structure** (a script, 2026-11-19): all six files ASCII only; `strip(X.sql) == X.min.sql` for all three; `{{START_MS}}` and `{{END_MS}}` once each in every file; the markers `GO_LIVE_MS_PAIRS` and `END_1H_MS_PAIRS` five times each in the pairs' files (two times each in the per-pair build, above), `GO_LIVE_MS_GOLD` and `END_1H_MS_GOLD` once each in gold's, none in the shares'; outside quoted strings the `.min.sql` files hold no `;` and none of the words insert / update / delete / drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge.
> - `deno check` of `bench/sim.ts`, `bench/sim11.ts` and `bench/sim12.ts`: no error (2026-11-19, on the working tree of that moment).
> - The scenarios' rows as the statements answered them were printed (`scen12.py --show`) and read one by one for this section.

### v12.5 Files and md5 (2026-11-19, the per-pair build, with `pairs-v12`'s go-live markers in: the release changes them, v12.1)

| file | chars | md5 |
|---|---|---|
| `pairs-v12.min.sql` | 28,483 | 89db607a2266358e28cfc351882d5dae |
| `pairs-v12.sql` | 53,226 | 6ed5d3216b7cff84defd5348e9d4246d |
| `pairs1h-v11.min.sql` | 26,623 | 6df4a1d90929a1c9bd8c5df824c4fc0a |
| `pairs1h-v11.sql` | 46,497 | 1645777333805d724fb662fabb9e6f51 |
| `gold-v12.min.sql` | 24,714 | d8500f84d01d599acd99e0b22edea3f2 (unchanged by the per-pair build: checked) |
| `gold-v12.sql` | 45,549 | 81897855c26feffe3ccc93f7c1de6dd7 (unchanged: checked) |
| `stocks-v12.min.sql` | 7,008 | 929e0c3f0436efcee3e6599186182951 (unchanged: checked) |
| `stocks-v12.sql` | 11,621 | a68435ac845292416b56d08df714f594 (unchanged: checked) |

With 13-digit numbers in place of every marker, as the `RUN` row's `sql_chars` will say: `pairs-v12.min.sql` 28,461 chars, `pairs1h-v11.min.sql` 26,627, `gold-v12.min.sql` 24,707, `stocks-v12.min.sql` 7,012 (worked out from the files). `pairs1h-v11` and `stocks-v12` have no go-live marker, so their md5 do not change at the release. The first build's `pairs-v12` (five pairs), for the record: `pairs-v12.min.sql` 28,452 chars, cd03aacb839cd7a5c33a6328000340ae; `pairs-v12.sql` 51,897, ee0828bd910180e345b51dd40dbf3342. `pairs-v11.*`, `gold-v11.*` and `stocks-v11.*` as in v11.5.

**At the release (2026-11-20, v12.1; docs/OPERATIONS.md §8.156).** v41 (`signal-alerts-v41-2026-11-20`) first answered at 08:05:00 UTC, so the switch day is the GMO day of key **20261120** (2026-11-19 21:00 to 2026-11-20 21:00 UTC). The markers of `src/syms-pairs-v12.part` were set to, for both pairs: `live_ms` = **1795161600000** (2026-11-20 08:00 UTC, the first 15-minute bar v41 judged for USD/JPY and AUD/USD, read from the run's records) and `end_1h_ms` = **1795161600000** (08:00 UTC). `end_1h_ms` is **not confirmed from the records**: v40's reads of the 08:00 close were at 08:00 and 08:03 (v41's first answer was 08:05), and their records had expired (about 6 hours) before they were read for this; the function's log of 07:59-08:06 UTC has no `macdx failed` line. 08:00 is spec 7.3's value for a judged hour; had neither read judged it, v40's last judged bar would end at 07:00 (the four-bar gap of spec 6.2), and an entry on the 07:00 bar would then show as `missing` in `pairs-v11` on the switch day rather than be hidden. With these numbers `switch_gap_bars` and `switch_overlap_bars` are 0. `bash src/build.sh` was run in place (`git status` after it: only `src/syms-pairs-v12.part`, `pairs-v12.sql` and `pairs-v12.min.sql` changed; the `v3.md5` check 8 x OK) and `python3 -I bench/structure12.py --released` reported `problems 0`. `pairs-v12.min.sql` with the two numbers put back as markers is byte for byte the file above (89db607a...): the bench's runs (v12.4) hold for it as they are; the bench was not run again.

| file | chars | md5 |
|---|---|---|
| `pairs-v12.min.sql` | 28,457 (28,461 with `{{START_MS}}` and `{{END_MS}}` filled) | 33078ee06961a51b13e6e483b6179f3c |
| `pairs-v12.sql` | 53,768 | a1ed83b6c245a49e8ad23e0c335bb92c |

The others (`pairs1h-v11.*`, `gold-v12.*`, `stocks-v12.*`, and every v3 to v11 file) are as in the table above.

### v12.6 How the Routine sends it, the switch-day prompt and the rollback prompt

- **Size: no DDL.** With the numbers in place, `pairs-v12.min.sql` is 28,461 characters (28,483 with the markers), `pairs1h-v11.min.sql` 26,627 (no marker; 26,623 as in the file), `gold-v11.min.sql` 23,335 (v11.6), `stocks-v12.min.sql` 7,012; so, as spec 7.3 says, they are sent as statements, one call each, as v11's are; no function form and no migration. v11's 26,731 / 23,335 (v11.6) were sent the same way. Whether the Routine's own tool calls take the larger `pairs-v12` text was not tried (spec 7.3: their sizes are not measured); if one does not fit one call, the function form of v9.7, with the owner's confirmation of the DDL.
- **Each morning**: as v11.6 (the Routine's run at 00:16 UTC, Tuesday to Saturday, for yesterday's GMO day: `START_MS` = (X-2d) 21:00 UTC, `END_MS` = `START_MS` + 86400000; replace only `{{START_MS}}` and `{{END_MS}}`; one `execute_sql` call each; the RUN row's `sql_md5` and `sql_chars` compared with the text meant to be sent).
- **The prompts** (spec 6.1, 6.3 step 8, 6.4): the v11 prompt is replaced by the switch-day prompt below, and read back, before the first 00:16 UTC run after the switch; a copy of the v11 prompt is kept, and the rollback prompt below is kept ready beside it. Both are written now (spec 6.1). At a rollback the Routine's prompt is replaced by the rollback prompt for the GMO days the v41 window touches, and by the v11 prompt from the day after the window (spec 6.4). **They were written without reading the v11 prompt** (the Routine's prompts are not in the repository): whoever puts one in compares it with the v11 prompt first and carries over what that prompt does beyond this (the form of the report, any other check it makes), keeping the steps below. Their values are filled at the release or at the rollback (〔…〕); if `pairs-v12`'s constants are not in by the switch, the switch-day prompt goes in all the same (it then runs v11 for the switch day, reads USD/JPY's and AUD/USD's 1-hour bars from END_1H on as not v11's, and says step 5's sentence).

The switch-day prompt (Japanese, as the owner reads the Routine's settings; the values in 〔…〕 are written at the release. Spec 7.3's, word for word: the title; the values' 「USD/JPY と AUD/USD で違えば銘柄ごと」; step 2's lists, 「gold-v12.min.sql は、どの日も送らない。」 and the marker rule for `pairs-v12` only; step 4's v11 bullet; the two parentheses of `switch_gap_bars` / `switch_overlap_bars` and the last sentence of step 4's v12 bullet; step 5's condition and its first quoted sentence. The rest is the first version's text, unchanged):

```text
毎朝の照合（MACD の逆張り・USD/JPY と AUD/USD を1時間足から15分足へ切り替える前後の版・EUR/JPY・AUD/JPY・EUR/USD と金は1時間足のまま・株は15分足へ・火〜土）

この指示は読み取りだけです。データベースには何も書きません。結果は、オーナーへの日本語の報告だけにします。
勝率・損益・メールの後の値動きは、この照合では測っていないので書きません。

切り替えの値（出した時に入れる。research/macdfade15min-prod-spec.md 6.3 の手順 8）:
- K_SWITCH = 〔v41 が最初に答えた GMO の日の鍵 YYYYMMDD〕
- END_1H = 〔v40 が最後に判定した1時間足の終わり。UTC の時刻とエポックミリ秒。USD/JPY と AUD/USD で違えば銘柄ごと〕
- LIVE = 〔v41 が最初に判定した15分足の始まり。UTC の時刻とエポックミリ秒。USD/JPY と AUD/USD で違えば銘柄ごと〕

1. 範囲: 今日を X（UTC の日付）として、START_MS = (X−2日) 21:00 UTC のエポックミリ秒、END_MS = START_MS + 86400000。日の鍵 K = START_MS + 3時間 の UTC の日付（YYYYMMDD）。
2. 送る文（リポジトリの main の最新の scripts/morning-check/）を K で選ぶ:
   - K が K_SWITCH より前: pairs-v11.min.sql、gold-v11.min.sql、stocks-v11.min.sql。
   - K = K_SWITCH（切り替えの日）: その3つと、pairs-v12.min.sql、stocks-v12.min.sql。
   - K が K_SWITCH より後: pairs1h-v11.min.sql、gold-v11.min.sql、pairs-v12.min.sql、stocks-v12.min.sql。
   - gold-v12.min.sql は、どの日も送らない。
   - pairs-v12.min.sql は、ファイルに「{{GO_LIVE_MS_」か「{{END_1H_MS_」が残っている間は送らない（値がまだ入っていない）。その日は手順 5 の文を書く。stocks-v12.min.sql には、その印はない。
3. 送り方: 各ファイルの {{START_MS}} と {{END_MS}} だけを数字に替え、ほかは何も変えずに、1つの文を execute_sql の1回で送る。答えの RUN 行の sql_md5 と sql_chars が、送るつもりの文の md5 と字数と同じかを確かめる。違えば、ファイルから送り直す（違ったままの答えは使わない）。1回で送れなかった文は、送れなかったと書き、その答えは無いものとして報告する。
4. 読み方（切り替えの日だけのもの。ほかは scripts/morning-check/README.md の v11.3・v12.3 のとおり）:
   - v11 の答え: USD/JPY と AUD/USD の行で、bar_open_utc が END_1H 以後の1時間足の行は、v11 のものではない（v40 はもう判定していない）。そこの missing と、それだけから来る SUMMARY の CHECK（missing=N）は、誤りとして扱わない。END_1H より前の足の行と、EUR/JPY・AUD/JPY・EUR/USD の行は、いつもの v11 の日と同じに読む（この3ペアは v41 も同じ ID・1時間足で判定するので、切り替えはない）。gold-v11 も、いつもの日と同じに読む。stocks-v11 の other_stockmacd_rule_rows（v41 の15分足の株の行）は、切り替えの日は予定どおり。stocks-v11 の RUN の stockmacd_subscriptions_not_1h（切り替えの前に入れた '15min' の購読）も、切り替えの日は予定どおり。USD/JPY か AUD/USD の切り替えの日の1時間足のファイルが保存されておらず、pairs-v11 がその銘柄で NO_DATA になった時は、そう書き、その銘柄のその日の v40 の足は、END_1H より前の足も含めて1本も数え直していない（その日のメールの行は unchecked になる）と書く。
   - v12 の答え: LIVE より前に始まった足の行は before_go_live（not_mailable）で、予定どおり。other_macdx_1h_rule_rows（v40 の1時間足の行）は、macdx_1h_rows_after_end_1h が無い間は予定どおり。history_files_missing は、切り替えの日は予定どおり（その銘柄のその日の数え直しは確かめにならない、と書く）。switch_gap_bars（どちらの形でも判定されなかった15分足の本数。v41 が最初に答えたのが毎時0分の時〈3本〉、毎時1〜3分で v40 の0分の読み込みが判定しなかった時、毎時4分以後で、毎時0分に確定した1時間足を v40 がどの読み込みでも判定しなかった時〈4本〉、毎時18分より後の時に、USD/JPY と AUD/USD で起こりうる）と switch_overlap_bars（両方で判定された15分足の本数。v41 が最初に答えたのが毎時1〜3分の時に、USD/JPY と AUD/USD で起こりうる）は、0 でなければ、その本数をそのまま報告する（誤りではない）。stocks-v12 の other_stockmacd_rule_rows（v40 の1時間足の株の行）と、RUN の stockmacd_subscriptions_not_15min（まだ消していない '1h' の購読）は、予定どおり。macdx_15min_rows_other_pairs は、どの日でも 0 でなければ見つけたこととして報告する（ほかのペアの15分足の行）。
   - macdx_1h_rows_after_end_1h は、どの日でも見つけたこと（v40 が判定していないはずの足の1時間足の行）として報告する。
   - K_SWITCH より後の日は、other_macdx_1h_rule_rows・macdx_1h_rows_after_end_1h・other_stockmacd_rule_rows・switch_gap_bars・switch_overlap_bars のどれかが 0 でなければ、見つけたこととして報告する。
5. まだ数え直していないもの: pairs-v12 を送らなかった日（手順 2 の印が残っている、または 1回で送れなかった）の報告には、次の文をそのまま書く。「USD/JPY と AUD/USD の新しい形（15分足・確定96%・逆張り）の判定は数え直していません」。株については、毎日、次の文をそのまま書く。「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」。
6. 報告: 文ごとに、md5 と字数が合ったか、銘柄ごとの SUMMARY の verdict と attention、ok 以外の LINE（足・向き・verdict・why）を書く。切り替えの日に予定どおりのもの（手順 4）は、予定どおりとして分けて書く。
```

The rollback prompt (new, spec 6.4 and 7.3 "The Routine's rollback prompt"; Japanese; written now and kept ready, its values in 〔…〕 written at a rollback, from the run's records, for each of USD/JPY and AUD/USD). Spec 7.3 lists what it holds and gives no text of its own: the wording below is this writer's, built from that list, with the switch-day prompt's sentences where the spec refers to them (step 4's K_SWITCH bullet, step 5) and its steps 1, 3 and 6 as they are:

```text
毎朝の照合（MACD の逆張り・USD/JPY と AUD/USD を15分足から1時間足へ戻した時の版・v41 の窓の日・火〜土）

この指示は読み取りだけです。データベースには何も書きません。結果は、オーナーへの日本語の報告だけにします。
勝率・損益・メールの後の値動きは、この照合では測っていないので書きません。

戻した時の値（戻した時に、run の記録から入れる。research/macdfade15min-prod-spec.md 6.4。USD/JPY と AUD/USD のそれぞれについて。2つで違えば銘柄ごと）:
- END_1H = 〔切り替えの前に v40 が最後に判定した1時間足の終わり。UTC の時刻とエポックミリ秒。切り替えの日の指示と同じ値〕
- LIVE = 〔v41 が最初に判定した15分足の始まり。UTC の時刻とエポックミリ秒。切り替えの日の指示と同じ値〕
- LAST_15 = 〔v41 が最後に判定した15分足の始まり。UTC の時刻とエポックミリ秒〕
- BACK_1H = 〔戻した後に v40 が最初に判定した1時間足の始まり。UTC の時刻とエポックミリ秒〕
- K_SWITCH = 〔v41 が最初に答えた GMO の日の鍵 YYYYMMDD〕
- 窓の日 = 〔v41 の窓（v41 が最初に答えた時から、v40 がもう一度最初に答えた時まで）が触れる GMO の日の鍵 YYYYMMDD。すべて〕

1. 範囲: 今日を X（UTC の日付）として、START_MS = (X−2日) 21:00 UTC のエポックミリ秒、END_MS = START_MS + 86400000。日の鍵 K = START_MS + 3時間 の UTC の日付（YYYYMMDD）。
2. 送る文（リポジトリの main の最新の scripts/morning-check/）を K で選ぶ:
   - K が窓の日のどれか: pairs-v11.min.sql、gold-v11.min.sql、stocks-v11.min.sql、pairs-v12.min.sql、stocks-v12.min.sql。
   - K が窓の日より後: pairs-v11.min.sql、gold-v11.min.sql、stocks-v11.min.sql だけ（pairs-v11 は5ペアのもの。pairs1h-v11 と v12 は送らない）。
   - gold-v12.min.sql は、どの日も送らない。
   - pairs-v12.min.sql は、ファイルに「{{GO_LIVE_MS_」か「{{END_1H_MS_」が残っている間は送らない（値がまだ入っていない）。その日は手順 5 の文を書く。
3. 送り方: 各ファイルの {{START_MS}} と {{END_MS}} だけを数字に替え、ほかは何も変えずに、1つの文を execute_sql の1回で送る。答えの RUN 行の sql_md5 と sql_chars が、送るつもりの文の md5 と字数と同じかを確かめる。違えば、ファイルから送り直す（違ったままの答えは使わない）。1回で送れなかった文は、送れなかったと書き、その答えは無いものとして報告する。
4. 読み方（窓の日だけのもの。ほかは scripts/morning-check/README.md の v11.3・v12.3 のとおり）:
   - v11 の答え: USD/JPY と AUD/USD の行で、bar_open_utc が END_1H 以後で BACK_1H より前の1時間足の行は、v11 のものではない（v40 は判定していない。LIVE からではなく END_1H から読む）。そこの missing と、それだけから来る SUMMARY の CHECK（missing=N）は、誤りとして扱わない。EUR/JPY・AUD/JPY・EUR/USD の行と gold-v11 は、窓の日も、いつもの v11 の日と同じに読む。
   - v12 の答え: bar_open_utc が LAST_15 より後の15分足の行は、v12 のものではない（v41 はもう判定していない。そこの missing は予定どおり）。macdx_1h_rows_after_end_1h と other_macdx_1h_rule_rows のうち、窓の後の v40 の1時間足の行から来るものは、予定どおり。窓の前と後の両方の v40 の1時間足の行がある日は、END_1H より前の v40 の行も other_macdx_1h_rule_rows で予定どおり。macdx_15min_rows_other_pairs は、どの日でも 0 でなければ見つけたこととして報告する（ほかのペアの15分足の行）。
   - 株: stocks-v11 の other_stockmacd_rule_rows（v41 の15分足の株の行）と、stocks-v12 の other_stockmacd_rule_rows（v40 の1時間足の株の行）は、窓の日は予定どおり。stocks-v11 の RUN の stockmacd_subscriptions_not_1h（'15min' の株の購読）と、stocks-v12 の RUN の stockmacd_subscriptions_not_15min（戻す時に作り直した '1h' の株の購読）は、この指示で照合する日は毎日、予定どおり（'15min' の購読は、窓の最後の日の照合の後に消す）。
   - K_SWITCH が窓の日に入っていて、切り替えの日の指示で K_SWITCH をまだ照合していない時は、K_SWITCH の日を、切り替えの日の指示の手順 4 のとおりにも読む: LIVE より前に始まった足の行は before_go_live（not_mailable）で、予定どおり。other_macdx_1h_rule_rows（v40 の1時間足の行）は、macdx_1h_rows_after_end_1h が無い間は予定どおり（ある時は、上の v12 の答えのとおりに読む）。switch_gap_bars と switch_overlap_bars は、0 でなければ、その本数をそのまま報告する（誤りではない）。history_files_missing は、予定どおり（その銘柄のその日の数え直しは確かめにならない、と書く）。USD/JPY か AUD/USD の切り替えの日の1時間足のファイルが保存されておらず、pairs-v11 がその銘柄で NO_DATA になった時は、そう書き、その銘柄のその日の v40 の足は、END_1H より前の足も含めて1本も数え直していない（その日のメールの行は unchecked になる）と書く。stocks-v11 の RUN の stockmacd_subscriptions_not_1h も、予定どおり。
5. まだ数え直していないもの: pairs-v12 を送らなかった日（手順 2 の印が残っている、または 1回で送れなかった）の報告には、次の文をそのまま書く。「USD/JPY と AUD/USD の新しい形（15分足・確定96%・逆張り）の判定は数え直していません」。株については、毎日、次の文をそのまま書く。「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」。
6. 報告: 文ごとに、md5 と字数が合ったか、銘柄ごとの SUMMARY の verdict と attention、ok 以外の LINE（足・向き・verdict・why）を書く。窓の日に予定どおりのもの（手順 4）は、予定どおりとして分けて書く。窓の最後の日を照合した日は、そう書く（'15min' の購読を消すのは、その後。消すのはこの照合ではない）。
```

The `'15min'` delete of spec 6.4 waits for the run of the window's last GMO day; from the day after the window, the v11 prompt again.

### v12.7 Not tested / limits

- **Not run against the project's database at all** (by rule): no production row, no real v41 mail, no real 15-minute file of the release's days was read (none exists yet). Everything in v12.4 is the local bench. `pairs-v12`'s go-live constants are not set. The Routine's prompts were not written into the Routine or changed here; both prompts of v12.6 were written without reading the v11 prompt, and the rollback prompt's wording is this writer's (spec 7.3 lists its contents, not its text).
- **Not reviewed by anybody else yet** (the per-pair rewrite included).
- **v7's and v11's limits hold as they are** (v7.5, v11.7): the 13-day reach (production's is 12 or 13 days by the judging moment's JST day); a window across a missing day file bridges it (`history_files_missing` tells); winter time and the GMO day roll (the bench's data keep the 21:00 UTC roll, as v11's bench did; v7.5's note on a 22:00 roll applies); one row is enough for `ok` (bench p31). `gold-v12`'s limits (its row is the latest read and holds a limited number of bars; an entry within half a cent shows `entry_diff_ticks` 0, g04) stay with the record; gold is checked by `gold-v11` (v11.7).
- **The price in is the stored file's.** Production prices a pair's entry from the 15-minute read it judged on (minute 0, 1 or 3 after the close; `fadeQuotes`), the statement from the day file stored after the GMO day ended. That the two give the same bid and ask close is assumed, as v9 and v11 assumed it; not checked on real rows.
- **`end_1h_ms` is what the release writes in.** `macdx_1h_rows_after_end_1h`, `switch_gap_bars` and `switch_overlap_bars` are only as right as the numbers read from the run's records; a wrong `end_1h_ms` shows as late rows (too early) or hides them (too late). Slots of the weekend window are counted in the gap / overlap too (none at a switch made as spec 6.2 says: Monday to Thursday, first answer from H:06 to H:18 UTC, H from 08 to 14).
- **`macdx_15min_rows_other_pairs` is a count, not a list**: it tells that a stray 15-minute `macdx` row of another pair (or of gold) is there, not which; the rows themselves are not recounted by any statement. It is pinned by p00 (0), p38 (2) and the days' comparison (0 on every clean day); no change of the statement in `teeth12.py` touches it (its 27 changes are the first build's; spec 7.3 names 27). Its `--sub` slot was tried by the build (v12.2) and by the bench, not in production.
- **`pairs1h-v11`** was compared with `pairs-v11` on v11's bench data only (v12.4); its own rows were not changed on purpose and its text was not changed on purpose (it is v11's text with three rows: v11.4's scenarios and teeth ran on `pairs-v11`, not again here).
- **Re-offers and later judgings** (a follower whose address lookup failed, mailed at a later judging: a pair at minute 1 or 3; spec 2.5) are not in the bench: its mails are made at the first read. Their `lag_*` would be larger; nothing else changes in the check.
- **The bench's gold** has no bar opened Sunday 21:45 UTC (it opens 22:00), so the Monday keys answer `judgeable_hours_without_a_bar=1` (`CHECK`): the bench's data, as in v11.4 and v9.4. It concerns `gold-v12`, a record.
- **The shares**: no recount (v12.3). `closed_at` is only asked to lie within (0, 15 min] after the open, not to be the `stockBarEnd` of the bar; whether Yahoo's 15-minute bars give exactly that (Tokyo's afternoon stamps, the closing points, spec 3.3 item 6) was not checked on real rows here.
- **The switch day's and a rollback's reading** (v12.1) is written from the statements and the spec. The v12 side of the switch day is on the bench (scenarios p17 to p24 on AUD/USD, s12, s14; g10, g11 for `gold-v12`'s record); the v11 side (`pairs-v11`'s `missing` lines of USD/JPY and AUD/USD from `end_1h_ms` on, `NO_DATA` when a pair's 1-hour file of the switch day is not stored) and every reading of the rollback prompt were not run here.
- **The bench ran on HEAD 0b5c825's function code** (v12.4), not on the function's per-pair build, which was being edited at the same time; the per-pair build's `deno check` of `sim12.ts` failed then in the function's files. Once the function's build is done, the bench should be run again on it (`bash bench/run12.sh`, seed 5 first).
- **The first seed**: the scenarios need seed 5 or 7 first (v12.4); with another first seed some scenarios fail by design (no case in the data), which says nothing about the statements.
- **Sizes**: `pairs-v12.min.sql` is longer than v11's (v12.6); whether one `execute_sql` call of the Routine takes it was not tried.

## v11. The MACD fade on the 1-hour chart (written 2026-11-17, before the release of signal-alerts v40)

**In use from the GMO day 20261118** (2026-11-18: signal-alerts v40 last answered as v39 at 12:39:00 UTC and first as v40 at 12:40:00 UTC; `live_ms` = 1795003200000, the 1-hour bar opened 2026-11-18 12:00 UTC, for all six; v11.1). signal-alerts v40 (research/macdfade1h-prod-spec.md, the production spec; the study it equals is research/macdfade15-spec.md, "On 1-hour bars (TF=1h)", research/macdfade15.ts with `TF=1h`) replaces v39's ride with the **MACD fade** on the same 1-hour charts: at the close of a 1-hour bar, on the 600 closed bars ending there, the MACD line is at **96%** of the top or bottom edge of the pane of the newest 120 bars and was not one bar earlier in the same window (spec 2.1-2.2; `fadeCloseEntryAt`, `supabase/functions/_shared/macd-fade.ts`). The side is the **fade**: the top a **SELL**, the bottom a **BUY**. One e-mail; the price in is a pair's **ask close on a BUY and bid close on a SELL** of the bar (GMO's 1-hour read, as given), gold's and a share's close; **no stop and no target** (`stop` and `target` null in the row). Rule ids: pairs and gold `macdx_12_26_9_w600_1h_fade96of120_in_v11`, shares `stockmacd_12_26_9_w600_1h_fade96of120_in_v4`; interval `'1h'`. No subscription moves (spec 3.6): v40 reads the `'1h'` `macdx` / `stockmacd` rows v39 reads.

The statements (spec 7.3): `pairs-v11.min.sql` and `gold-v11.min.sql` are v8's statements (v33's 1-hour zone rule at 95%, section v8; its side was already the fade's) with the changes of v11.2 and nothing else; the pairs' FRONT is v9's (`front-pairs-v9.part`, unchanged), which carries each bar's bid and ask close. `stocks-v11.min.sql` checks the shares' rows among themselves (their bars are not stored, so nothing is recounted). With comments: `pairs-v11.sql`, `gold-v11.sql`, `stocks-v11.sql`. Built by `bash src/build.sh` like the others; the v3 to v9 files and the v9 migration came out of the build byte for byte as before (v11.4).

**What it checks, and what it does not.** That every fade e-mail of the five pairs and gold went out where the rule says (the bar, the side), at the price production must have put in (the ask / bid close of the stored 1-hour file; gold's close), one side a bar, with no stop and no target; for the shares only the last three, from their rows. It does **not** measure win rate, profit or loss, and it says nothing of where a price goes after the mail.

### v11.1 Which statements for which GMO day, the go-live constant, the switch day and a rollback

| GMO day K | what judged its bars | what to run |
|---|---|---|
| before the switch day | v39 (the ride) | `mc.pairs_v9` / `mc.gold_v9` (v9.1) |
| **the switch day** (the GMO day in which v40 first answers) | v39 for the bars opened before `live_ms`; v40 from `live_ms` | both: `mc.pairs_v9` / `mc.gold_v9`, and `pairs-v11` / `gold-v11` / `stocks-v11` |
| after the switch day | v40 | `pairs-v11` / `gold-v11` / `stocks-v11` |

**Go-live constant `live_ms`: set at the release (2026-11-18) to 1795003200000** (2026-11-18 12:00 UTC) for all five pairs and gold, in `src/syms-pairs-v11.part` (each of the five rows) and `src/syms-gold-v11.part`, then `bash src/build.sh` (the v3 to v9 files and the v9 migrations came out unchanged; v3.md5 OK). Read from the run's record (`net._http_response`): v39 last answered at 12:39:00 UTC, v40 first at 12:40:00 UTC (in minutes 31-59, so no close was judged by both); v40's first judgments were the bar opened at 12:00 UTC, at 13:00, 13:03 and 13:05 UTC for the five pairs and 13:01 to 13:28 UTC for gold (fresh, no entry). The marker form this replaced, as it was written before the release: It is a placeholder: `{{GO_LIVE_MS_PAIRS}}` in `src/syms-pairs-v11.part` (all five pairs' rows) and `{{GO_LIVE_MS_GOLD}}` in `src/syms-gold-v11.part`, and they stay in `pairs-v11.min.sql` / `gold-v11.min.sql` as markers. While a marker is there the statement does not run (PostgreSQL stops at the `{`: tested, v11.4, scenarios p23 and g10), so it cannot be sent by mistake before the release. **At the release** (spec 6.2): per chart, the open (epoch ms) of the first 1-hour bar v40 judged, read from the run's record (`net._http_response`: the first answer of `signal-alerts-v40-...` whose judged chart carries the `fade` field), as v9's was defined (v9.1). The release is merged in minutes 31-50 of an hour, so normally v40 first judges the bar that closes at the next :00 (the bar opened at the hour of the merge) for all six. If v40 first answered between minute 5 and minute 29 of an hour, gold's first judged bar is one bar earlier than the pairs' (gold's close is looked at to minute 29, the pairs' only at minutes 0, 3 and 5). Write the numbers in place of the markers in the two parts (if the pairs differ, each pair's own number in its row), run `bash src/build.sh`, check that the v3 to v9 files and the v9 migration did not change (`git status`; the build's `v3.md5` check), fill in v11.5's md5 and only then put v11 into the Routine. The shares' statement has no go-live constant: it reads rows, and before v40 there are none under its id.

**The switch day, read by the Routine** (spec 7.3). The subscriptions stay on `'1h'`, so v9's functions, run for the switch day, still expect v9's entries at every bar of the day, also at the bars opened at or after `live_ms`, and find none there (v40 writes no v9 row and no `public.macd_ride_state` row). So in the v9 answer **every line of a bar opened at or after `live_ms` is read as not v9's**: an `in` / `at` line `missing` there (and the SUMMARY's `CHECK` with `missing=N` that comes from those lines) and a `skip` / `quiet` line there are not errors; the state rows simply end before `live_ms` (v9 counts the rows it finds, `state_rows`, and does not ask for the missing ones). v9's `other_macdx_1h_rule_rows` counts v40's fade rows of the day: expected. The lines of bars opened before `live_ms` are read as on any v9 day. In the v11 answer of the same day, an entry before `live_ms` is `not_mailable` `before_go_live`, and v39's rows of the day (`_in_v9`, `_at_v9`, `_out_v9`) are counted in `other_macdx_1h_rule_rows` (SUMMARY `CHECK`): expected on the switch day; in `stocks-v11` the shares' v9 rows (`stockmacd_..._ride90to96of120_{in,at,out}_v2`) are counted in `other_stockmacd_rule_rows` likewise. On the days after it, either count above zero is a finding. Two things are findings on the switch day too: a v9 `out` line or ride after `live_ms` (no ride may be open at the release, spec 6.1; the second `macd_rides` read of spec 6.3 step 4 decides what is done), and a bar that both versions mailed: when v40 first answered at or after the next :00 or in a share's 45 minutes (spec 6.2), the bar opened at `live_ms` may have v39's email 1 or notice beside v40's fade; that bar shows `ok` in both answers, and the count of spec 6.2 (rows of that hour's bars under v9's ids and the new id) is what the owner is told.

**A rollback** (spec 6.4). **The v40 window** runs from v40's first answer to v39's first answer again (both read from the run's record) and is written down at the rollback. The restored Routine's prompt (v9's) reads every bar opened in the window as not v9's, as on the switch day; for the GMO days that hold the window, `pairs-v11` / `gold-v11` / `stocks-v11` are run too, and their lines of bars opened **after** the window are read as not v11's (the statements have a start, `live_ms`, and no end: they expect fade entries there and find none, `missing`). Once the window's last day is checked, v11 is no longer run.

### v11.2 What differs from v8, and nothing else (`diff pairs-v8.min.sql pairs-v11.min.sql`, the same for gold)

| what | v8 | v11 | production code it mirrors |
|---|---|---|---|
| the share at the bar (Z) and one bar earlier (Zp), the 96% mark, near_edge's decision | `0.95::float8` (8 times) | `0.96::float8` (8 times) | `FADE_SHARE` = `FADE_PCT / 100` = 96 / 100 (`_shared/macd-fade.ts`); Z = `zoneAt(r, 599)`, Zp = `zoneAt(r, 598)` of the bar's own 600-bar window, equality in (spec 2.1) |
| the side | top SELL, bottom BUY | the same (v8's zone rule was already the fade's side, spec 2.2) | `fadeSideOf` |
| the rule id read | `macdx_12_26_9_w600_1h_z95of120_v8` (the mails, and the other rows) | `macdx_12_26_9_w600_1h_fade96of120_in_v11` | `fadeRuleId("macdx", "1h", 11)` (spec 3.7) |
| the go-live constant | 1793325600000 (all six) | the markers `{{GO_LIVE_MS_PAIRS}}`, `{{GO_LIVE_MS_GOLD}}` (v11.1) | spec 6.2 |
| the pairs' FRONT | `front-pairs.part`: the mid close only | `front-pairs-v9.part`, unchanged: also each bar's BID and ASK closes as given (`bc`, `ac`) and the CTE `paid` (`paid_buy` = the ASK close, `paid_sell` = the BID close, per bar of the range); its highs and lows (`h8`, `l8`, the CTE `hsrc`, v9's touch) come along unread (PostgreSQL does not run a WITH query nobody reads: checked with `explain`, no `hsrc` in the plan); the engine still reads `symbol, ot, seq, m8, d` only | `ridePaidAt(side, quote)` on the bar's own quote from `hourQuotes` (`fadeAtClose`, spec 2.3) |
| gold's FRONT | `front-gold.part` | `front-gold-v11.part`: the same and an empty `paid` (gold has one price) | `fadeAtClose`: gold's price = the last closed bar's close |
| the mail's `entry` compared with | `clo`, the bar's rounded mid close | `x_paid`: a pair's ASK close (BUY) / BID close (SELL); gold's `clo` (`entry_diff_ticks`, `entry_differs`) | `signalRow`: `entry` = `s.fade.price` |
| the mails read | per (pair, side, bar) | also `n_st`, the rows with a `stop` or a `target` | `signalRow`: `stop` null, `target` null |
| one side a bar | - | a new CTE `msides`: the bars with rows of this rule of both sides | `mailRide` reads the bar's rows under the id whatever their side; a row of the other side: nothing mailed, `other_side` (spec 2.5) |
| new parts of the answer | - | SUMMARY `other_side` (bars), `stop_or_target` (rows), attention `other_side=N`, `stop_or_target=N` (so `CHECK`); LINE `paid`, `other_side: true`, `stop_or_target_rows`, and both appended to `why` | - |
| RUN | `sql` `pairs.sql v8` / `gold.sql v8`, `rule` the v8 id | `pairs.sql v11` / `gold.sql v11`, the v11 id | - |

Unchanged (the same part files as v8): `head` (the range, the 40-day reach), the engine (`engine-head-v4`, `engine-closes`, `engine-rec-v4`), the guards (`guard-pairs`, `guard-gold`: missing files, cut copies, the Twelve Data cap of 780), the day's end (`dayend-pairs-v4`, `dayend-gold-v4`), the weekend window on the close time (Friday from 21:00, Saturday, Sunday before 22:00 UTC: the pairs are read at minutes 0, 3 and 5 after a close, gold from minute 1 to 29, all in the close's own hour, spec 2.4), the subscriptions read (`'1h'` `macdx`), the `not_mailable` reasons, the verdict words and every field v8 had. New parts: `header-pairs-v11`, `header-gold-v11`, `syms-pairs-v11`, `syms-gold-v11`, `front-gold-v11`, `back1-v11`, `back2-v11`; the shares: `header-stocks-v11`, `stocks-v11`. Checked after the build: the diff of `pairs-v8.min.sql` and `pairs-v11.min.sql` (and of gold's) holds the rows of this table and nothing else.

### v11.3 The answer

**Pairs and gold**: v8's columns and words (`row_type, instrument, bar_open_utc, side, verdict, data`; RUN / SUMMARY / LINE; verdicts `ok`, `not_sent`, `dup`, `missing`, `not_mailable` with `weekend_window` / `before_go_live` / `no_subscription` / gold `twelve_daily_cap`, `extra`, `unchecked`; section v8 and sections 3 to 5), with:
- RUN: `sql` `pairs.sql v11` / `gold.sql v11`, `rule` `macdx_12_26_9_w600_1h_fade96of120_in_v11`, `go_live_utc` (the constant once set), `sql_md5` / `sql_chars` as before.
- SUMMARY: `other_side` (bars of the day with rows of this rule of both sides), `stop_or_target` (rows with a stop or a target); attention `other_side=N`, `stop_or_target=N`. `entry_differs` now counts lines whose mail's entry is not the recount's price in. The names `band_bars`, `expected_fires`, `other_macdx_1h_rows` / `other_macdx_1h_rule_rows` are kept (the Routine reads them): `band_bars` counts the bars at 96%; `other_macdx_1h_rule_rows` counts every 1-hour `macdx` row of the day under another id (v9's three on the switch day and in a rollback; v8's or earlier; a renamed rule).
- LINE: `paid` (the recount's price in: a pair's ASK close on a BUY, BID close on a SELL, of the bar as the stored file gives it; gold's rounded close, the same as `close`), `close` (the bar's rounded mid / close, as before), `entry_diff_ticks` (the mail's entry less `paid`, in ticks; 0 = the same price), `other_side: true`, `stop_or_target_rows`; `why` gets `other_side: ...` / `stop_or_target: ...` appended. `mark` / `mark_dist_ticks` are the 96% mark. A mail of the wrong side shows as two lines: the entry's (`missing`) and the mail's (`extra`, "recount has the OPPOSITE entry"). A row of the other side in an entry's bar shows as two lines: the entry's (`ok` with `other_side`) and the other side's (`extra`, "recount has the OPPOSITE entry", with `other_side`). The `extra` line of the other side compares the mail's entry with that side's price, so `entry_differs` usually comes with it.

**Shares** (`stocks-v11`, rule `stockmacd_12_26_9_w600_1h_fade96of120_in_v4`, nothing recounted):
- RUN: `sql` `stocks.sql v11`, `rule`, `keys`, `range_utc`, `range_is_one_gmo_day`, `recounted` false, `shares_followed_1h`, `subscriptions_1h`, `stockmacd_subscriptions_not_1h` (rows on another interval; under v40 none of them is mailed, but from the `'15min'` share twins put in before v41's switch, research/macdfade15min-prod-spec.md 3.6, they are the shares' `'15min'` rows, which v41 mails: expected on v41's switch day and in a rollback's window, v12.1; this line first said "mailed by neither version"), `lines`, `elapsed_s`, `sql_md5`, `sql_chars`.
- SUMMARY, one per share with rows of this rule or of another `stockmacd` id in the day (a share with neither is not listed): `OK`, `CHECK` or `BAD_RANGE`; `bars`, `buy_bars`, `sell_bars`, `mail_rows`, `not_sent_rows`, `duplicates`, `other_side`, `entries_differ`, `stop_or_target`, `interval_not_1h`, `closed_at_not_within_1h`, `lag_min_s` / `lag_max_s`, `subscriptions`, `other_stockmacd_rows`, `attention` (the same parts with `=N`, `no_subscription_row` when a share has rows and nobody follows it, `other_stockmacd_rule_rows=N`).
- LINE, one per bar with rows: `side` = the sides of its rows (`BUY,SELL` when both), verdict `ok` or `check`, `why` = the parts that failed (`other_side`, `entries_differ`: the rows of the bar do not all hold one entry, `stop_or_target`, `interval_not_1h`, `closed_at_not_within_1h`: `closed_at` is not within (0, 1 h] after the open (`stockBarEnd`: an hour, or 30 minutes for Tokyo's 11:00 and 15:00 bars and New York's 15:30 bar, or the session's end), `not_sent`, `dup`: more rows than followers), `mail_rows`, `mail_status`, `subscriptions`, `entry` (and `entry_max` when they differ), `entries`, the counts of the failed rows, `lag_*`.
- **Not seen for the shares:** an entry production missed, a mail at a bar with no entry, a wrong side, a wrong price (their bars are not stored). Only the rows themselves are checked (spec 7.3: rows against mails only).

Suggested Japanese for the report (this writer's wording, not the spec's; the owner reads Japanese): `other_side` = 「同じ足に、買いと売りの両方の行がある（1本の足には1つの向きだけのはず）」; `stop_or_target` = 「行の stop か target の欄に値が入っている（逆張りの行では、どちらも空のはず）」; `entry_differs` (pairs) = 「メールの入る値段が、保存された1時間足の終値（買いは ask、売りは bid）と違う」, (gold) 「メールの入る値段が、保存された金の1時間足の終値と違う」; `entries_differ` (shares) = 「同じ足の行で、入る値段がそろっていない」; for the shares every day: 「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」. No win rate is written from these statements, and no report text says where a price goes after the mail.

### v11.4 How v11 was tested (2026-11-17, a local bench: PostgreSQL 16.15, Deno 2.9.6; `bench/`, in the repository)

There were no v40 rows and no v40 mails anywhere when v11 was built (v40 was not built yet in production; nothing of production was read). So the statements were tested on a local database against **the function's own fade code** (the working tree's `supabase/functions/_shared/macd-fade.ts` as it was on 2026-11-17, written by the build of v40 beside this one):
- **The data**: the v9 bench's generators, unchanged: `bench/gen.py` (GMO 1-hour day files, BID and ASK, the five pairs, 2026-09-20 to 2027-01-08, trending spells; the ask is the bid plus 2 to 5 ticks, so the mids carry half ticks) and `bench/gen_gold.py` (gold's stored 1-hour row; its recorded minutes are loaded but not read by v11).
- **The simulation** (`bench/sim11.ts`) imports `fadeCloseEntryAt` (`_shared/macd-fade.ts`), `ridePaidAt` (`signal-alerts/indicators.ts`) and `isPossiblyClosed` (`_shared/market-hours.ts`) and plays production over every bar with 600 bars before it: the entry on the 600 closes as the chart draws them (a pair's mid rounded, gold's close rounded), the price in (a pair's ask close on a BUY and bid close on a SELL of the bar's own quote, through `ridePaidAt`; gold's close), the reads (pairs at minutes 0, 3 and 5 after the close, gold at minutes 1 to 29, a second into the minute; mailed when one of them is outside the weekend gate), the go-live instants of the bench (the pairs 2026-11-18 10:00 UTC, gold one bar earlier, 09:00 UTC, as when v40 first answers between minute 5 and 29), one row per follower (two on USD/JPY, one on each other chart, `'1h'` `macdx`), `stop` and `target` null; and, worked out on its own, `near_edge` (the decision again with the bar's own close two ticks lower and higher).
- **The comparison** (`bench/check11.py`): the statement for every GMO day, keys 20261102 to 20270108, Monday to Saturday (59 days a seed), the LINE set (instrument, bar, side, verdict) against the simulation's, and per line `paid`, `close`, `near_edge`, `entry_diff_ticks` 0, the rows a follower and `mail_status` (ok lines), the reasons (not_mailable lines), no `other_side` / `stop_or_target_rows`; per instrument and day `expected_fires`.

Results (`bash bench/run11.sh 1 2 3 4 5 6 7` with `MC_TEETH=1`; one run, 2026-11-17, PostgreSQL 16.15 in a scratch cluster, exit 0):
- **The five pairs**, seeds 1 to 7 (413 GMO days): **688 lines, days that differ 0**: 505 `ok` (242 BUY, 263 SELL), 183 `not_mailable` (171 `before_go_live`, 9 `weekend_window`, 3 both); every `paid` the simulation's price in, every `close`, every `near_edge` (16 lines true) and every `expected_fires` equal. SUMMARY: 1,750 `OK`; 315 `CHECK`, all `last_day_bar_not_at_day_end` on the Saturday keys (the bench's Saturday key holds only the Friday 21:00 bar; the Routine does not run Saturday keys).
- **Gold**, the same seeds (413 days): **150 lines, days that differ 0**: 114 `ok` (59 BUY, 55 SELL), 36 `not_mailable` (35 `before_go_live`, 1 `weekend_window`); `near_edge` true on none. SUMMARY: 280 `OK`; 70 `CHECK` with `judgeable_hours_without_a_bar=1` on the Monday keys (the bench's gold has no bar opened Sunday 21:00 UTC: v8's guard, unchanged; the same as in v9.4); 63 `NO_DATA` on the Saturday keys.
- About 1.6 s a day for the pairs and 0.2 s for gold on the bench.
- **Rows changed on purpose** (`bench/scen11.py`, inside a transaction that is rolled back; seed 1): **48 scenarios, 48 passed**. The five pairs: a fade entry the mail matches (`ok`, `paid` the ask / bid close, `entry_diff_ticks` 0, SUMMARY `OK`); the row deleted (`missing`); the wrong side (the entry's line `missing` and the mail's `extra`, "recount has the OPPOSITE entry"); the wrong price: a BUY at the mid close (`entry_diff_ticks` -1, `entry_differs=1`), a SELL at the mid close (+2), a BUY at the bid close (-3); both sides in one bar (`ok` and `extra`, both with `other_side`, attention `other_side=1`); a row with a stop, a row with a target (`stop_or_target_rows` 1, attention `stop_or_target=1`); a bar before `live_ms` without a mail (`not_mailable` `before_go_live`) and with one (`ok`, "mailed although before_go_live"); go-live one bar after the entry with and without the mail, and at the entry's bar (`missing`: due); not sent (`not_sent`), twice (`dup`), a row at a bar with no entry (`extra`); a v9 ride row in the day (`other_macdx_1h_rule_rows=1`, the switch day's reading); the mail under v8's id (`missing`, and counted); no subscription with and without the mail; USD/JPY with one of its two followers' rows gone (`ok`, `mail_rows` 1: a limit, v11.7) and with both; the go-live marker left in (the statement stops: `syntax error at or near "{"`). Gold: the control (`paid` = `close`), missing, the wrong side, the entry a cent off (`entry_diff_ticks` 1) and 0.4 cent off (0: a limit, v11.7), both sides in one bar, a stop, the Twelve Data cap with and without the mail, go-live one bar after the entry, the marker left in. The shares (`stocks-v11`, AAPL, the bar opened 2026-12-02 14:30 UTC): two followers, one side, one entry (`ok`); both sides (`check`, `other_side`); two entries (`entries_differ`); a target, a stop (`stop_or_target`); interval `15min` (`interval_not_1h`); `closed_at` two hours after the open (`closed_at_not_within_1h`); New York's 15:30 bar closed 30 minutes after its open (`ok`); not sent; dup; a v9 ride row of the share (`other_stockmacd_rule_rows=1`); nobody follows (`no_subscription_row`); a row of the day before (not in the day).
- **The statements changed on purpose** (`bench/teeth11.py`, seed 1, keys 20261116 to 20261205: one change at a time in both statements, then the days compared again and, when they do not catch it, the scenarios): **16 changes, 16 caught** (12 by the days' comparison of the pairs, 4 by the scenarios only: `other_side` never told; a target not counted; a stop not counted; go-live read one bar late). The changes: the share 0.96 -> 0.95 everywhere (v8's), -> 0.97 everywhere, Zp at 0.95 with Z at 0.96, near_edge's decision at 0.95, the flow's side instead of the fade's, the price in from the other side of the book, the price in the mid close (v8's), `entry_diff_ticks` against the close, `other_side` never told, a target not counted, a stop not counted, the mails read under v8's id, the weekend window an hour later, go-live never applied, go-live read one bar late, the bar before read from the bar itself. (A change to a part both statements share was counted caught at the first statement that caught it; gold's statement was then not run separately with that change.)
- **The build**: `bash src/build.sh` was run in a copy of the tree (`scripts/morning-check` and the two v9 migrations), not in place, so that the repository's `supabase/migrations` was not written to; there every v3 to v9 file, `src/install-v9*.sql` and both v9 migrations came out byte for byte as they are in the repository (`cmp`), the `v3.md5` check passed, and the six v11 files were copied from it. Run in place it rewrites the v9 migration with the same bytes.
- The scenarios' rows as the statements answered them were printed (`scen11.py --show`) and read one by one for this section.

### v11.5 Files and md5 (2026-11-18, with the go-live constants set; the shares' files are as on 2026-11-17)

| file | chars | md5 |
|---|---|---|
| `pairs-v11.min.sql` | 26,727 | 45900fa67ec17eb91cda9b0c1708f856 |
| `pairs-v11.sql` | 46,019 | 09c83c07c08aaf0e474d2ef5bb6701de |
| `gold-v11.min.sql` | 23,331 | dce1e693061563ce93ba2f3ce930a17c |
| `gold-v11.sql` | 40,638 | 6b6d4d8a6b9c46e91c802c8b00a7e5dd |
| `stocks-v11.min.sql` | 6,946 | b7a17dcf9f00c9354af853d60b0abf00 |
| `stocks-v11.sql` | 11,246 | 53218f64a6aad7ead3dc12c1996ce981 |

(With 13-digit numbers in place of every marker, as the `RUN` row's `sql_chars` will say: `pairs-v11.min.sql` 26,731 chars, `gold-v11.min.sql` 23,335, `stocks-v11.min.sql` 6,950; measured. With the go-live markers in (2026-11-17), before the constants were set: `pairs-v11.min.sql` 26,762 chars md5 faf80eb442f29d82771a44b6fd7cc330, `pairs-v11.sql` 46,097 f784c5eae0db624f870ff428f6383e86, `gold-v11.min.sql` 23,337 038f2aa0ba7e1c7ce39740214c9ee6d8, `gold-v11.sql` 40,696 a60c2ff674e111caa625f6e18bf5b3ff.) All six are ASCII only; outside quoted strings the `.min.sql` files hold no `;` and none of the words insert / update / delete / drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge; `strip(X.sql) == X.min.sql` for all three (checked by a script, 2026-11-17). `{{START_MS}}` and `{{END_MS}}` occur once each in every file; the go-live markers no longer occur (the constant 1795003200000 stands five times in the pairs' files and once in gold's; checked 2026-11-18).

### v11.6 How the Routine sends it, and the sentence until it is in

- **Size: no DDL.** `pairs-v11.min.sql` is 26,731 characters and `gold-v11.min.sql` 23,335 with the numbers in place (26,762 / 23,337 with the markers), against v8's 25,052 / 22,058 (v8.3), which the Routine typed into one `execute_sql` call each every morning; `stocks-v11.min.sql` is 6,950. So, as spec 7.3 says, they are sent as statements, one call each, as v8's were; no function form and no migration. Whether the Routine's own tool calls take them as they took v8's was not tried (it can only be seen at the release). If one does not fit one call, the function form of v9.7, with the owner's confirmation of the DDL.
- **Each morning** (the Routine's run at 00:16 UTC, for yesterday's GMO day: `START_MS` = (X-2d) 21:00 UTC, `END_MS` = `START_MS` + 86400000): replace the two markers `{{START_MS}}` and `{{END_MS}}` in each of the three `.min.sql` texts (nothing else: the go-live constants are in the files once set), send each in one `execute_sql` call, and compare the `RUN` row's `sql_md5` and `sql_chars` with the md5 and the length of the text it meant to send (a mismatch: send again from the file; the answer is not to be trusted). On the switch day, add the v9 functions and read both as v11.1 says.
- **The prompt** is replaced and read back before the first 00:16 UTC run after the release (spec 6.3 step 7), once the go-live constants are set, built (v11.1) and merged; a copy of the v9 prompt is kept for a rollback (spec 6.4).
- **Until v11 is in** (the constants set and built, merged, the Routine's prompt replaced and read back), every morning report says, word for word: 「新しい形（1時間足・確定96%・逆張り）の判定は数え直していません」.

### v11.7 Not tested / limits

- **Not run against the project's database at all** (by rule): no production row, no real v40 mail, no real 1-hour file of the release's days was read (none exists yet). Everything in v11.4 is the local bench. The go-live constants are not set. The Routine's prompt was not written or changed here.
- **Not reviewed by anybody else yet.**
- **v8's limits hold as they are** (v8, v6 and section 8): the 40-day reach; a window across a missing day file (counted in `history_files_missing`); winter time and the GMO day roll; gold's row is the latest read (production judged each bar on the row as it was 1 to 29 minutes after the close; a bar revised after that can differ); gold's row holds about 1,000 bars (1,017 when read on 2026-10-26, v8.2), so a gold day run again much later has no windows.
- **The price in is the stored file's.** Production prices a pair's entry from the 1-hour read it judged on (minute 0, 3 or 5 after the close; `hourQuotes`), the statement from the day file stored after the GMO day ended, merged as `mergeSides` does (the first BID row, the last ASK row of the bar). That the two give the same bid and ask close is assumed, as v9 assumed it; it was not checked on real rows (a revised bar shows as `entry_differs`).
- **A mail priced at the mid** (v8's price) is told by `entry_differs` when the rounded mid differs from the side's close, which it does when the bar's spread is two ticks or more (the bench's spreads are 2 to 5 ticks: bench scenarios p03 / p04, 1 and 2 ticks). With a spread under two ticks the rounded mid can equal the side's close and the mail is not told apart. GMO's real spreads were not read here.
- **One row is enough for `ok`**: a follower who got no mail while another did is not seen (bench scenario p21; as in v8 and v9). `mail_rows` against `guard.subscriptions` tells.
- **A gold entry that differs from the rounded close by less than half a cent** shows `entry_diff_ticks` 0 (bench scenario g04).
- **A row of the new id on another interval** than `'1h'` is not read by the pairs' and gold's statements (their mails are `'1h'` rows, as v8's): the entry it belongs to shows as `missing`. Production writes the fade's rows on `'1h'` only (`MACDH_INTERVALS`).
- **`other_side` is only what the rows show**: production refuses the other side's mail when a row of one side is there; a feed that revised the closed bars between two judgings (the only way to get it) is not modeled by the bench beyond rows put in by hand.
- **Re-offers and later judgings** (a follower whose address lookup failed, mailed at a later judging: a pair at minute 3 or 5, gold up to minute 29; spec 2.5) are not in the bench: its mails are made at the first read. Their `lag_*` would be larger; nothing else changes in the check.
- **The switch day's and a rollback's reading** (v11.1) is written from the statements and the spec. The v11 side of it is on the bench (scenarios p09 to p13, p17, g09, s10); the v9 side (v9's `missing` lines after `live_ms`) was not run here.
- **The shares**: no recount (v11.3). `closed_at` is only asked to lie within (0, 1 h] after the open, not to be the `stockBarEnd` of the bar; whether Yahoo's 1-hour bars give exactly that was not checked on real rows.

## v9. The MACD ride: two e-mails a trade (2026-11-12, task #397)

The owner, 2026-11-12: 「MACD 90%→96%: 足の確定で入ると 96% まで行く メールをこれに変更、なので、一つのペアで2回メールを送る」. signal-alerts v39 stopped the v8 e-mail and mails the **MACD ride** on the same six instruments (docs/OPERATIONS.md 8.150; the rule: `supabase/functions/_shared/macd-ride.ts`, `research/macdride-spec.md`):

- **email 1 (`in`)**, rule id `macdx_12_26_9_w600_1h_ride90to96of120_in_v9`: at a 1-hour bar's close the MACD line came into the top / bottom **90%** band of the MACD pane of the newest 120 bars and was not in it one bar earlier. WITH the flow: the top side is a **BUY**, the bottom side a **SELL** (the opposite of v8). A ride (a row of `public.macd_rides`) is opened.
- **the notice (`at`)**, `..._at_v9`: the same entry, but the line is already at **96%** at that close. No ride.
- **email 2 (`out`)**, `..._out_v9`: the ride's line touched 96% of the same edge (looked at every minute on the forming bar's high / low; found by the next close's catch-up when the minutes did not see it). Its row in `public.signal_alerts` carries the ride's **entry** bar as `bar_time`, the moment the reach was seen as `closed_at` and the price paid as `entry`.
- No stop and no target: a ride is held until it is reached; while it is held, another entry of the same chart and side mails nothing (**skip**). A notice is not sent when a ride of the side was reached in that very bar (**quiet**: its email 2 says the same).

The statements are `pairs-v9.min.sql` and `gold-v9.min.sql` (with comments: `pairs-v9.sql`, `gold-v9.sql`), and the same statements as functions, `pairs-v9.fn.sql` and `gold-v9.fn.sql` (v9.7: **use the functions**; the statements are 42,651 and 39,953 characters, too long to type into a tool call every morning). The head, the engine, the guards and the day's end are the parts v8 uses, unchanged; new are the header, `syms-*-v9` (the go-live constant), `front-*-v9` (the bars' highs and lows, the pairs' two closes), `back1-v9`, `back2-v9` and `run-v9` / `run-v9-fn` (the `RUN` row). The v3 to v8 files were not touched (`git status`, and the build's `v3.md5` check).

**What it checks, and what it does not.** That every e-mail of the ride went out where the rule says, that every ride's row is where an email 1 is due, that each ride was reached in the bar whose high / low first touches 96%, and that the state production kept for each bar (`public.macd_ride_state`) is the recount's, number for number. It does **not** measure win rate or profit: a reached ride's `pl_ticks` is printed (the price when seen less the price paid, in ticks, with its sign; the measured record of the five pairs has more losses than profits at the reach, docs 8.150). The shares (rule `stockmacd_..._v2`) are not covered: their bars are not stored.

### v9.1 Which files for which GMO day, and the go-live constant

| GMO day K | rule that judged its bars | what to run |
|---|---|---|
| up to 20261111 (START_MS < 1794430800000) | v8 and before | section v8.1 |
| **20261112** (START_MS = 1794430800000 = 2026-11-11 21:00 UTC): the switch day | v8 for the bars opened before 07:00 UTC, v9 from the bar opened 07:00 UTC | both: `pairs-v8.min.sql` / `gold-v8.min.sql` (their entries from 07:00 UTC on are not v8's any more: an expected v8 entry there is not a missing mail) and v9 (entries before 07:00 UTC are `not_mailable` `before_go_live`; state rows exist from the bar opened 08:00 UTC) |
| 20261113 and later (START_MS >= 1794517200000) | v9 | v9 |

**Go-live constant `live_ms`: 1794466800000 = 2026-11-12 07:00:00 UTC, all six** (the open of the first 1-hour bar v39 judged). The record (docs 8.150):
- the migration of the two tables was applied at 05:53 UTC; pull request #269 merged at about 07:33:05 UTC (main e810d8c); the deploy job (run 43176087208) deployed from 07:33:15 to 07:33:36 UTC;
- the sweep's answers (`net._http_response`): `signal-alerts-v38-...` up to the call of 07:33:00 UTC, `signal-alerts-v39-2026-11-12T12:00:00Z` from the call of 07:34:00 UTC;
- the 1-hour bar opened 06:00 closed at 07:00 and was fresh until 07:30, before v39 was out (v38 judged it by the v8 rule); the first bar v39 judged is the one opened 07:00 (closed 08:00; the pairs read at 08:00, 08:03 and 08:05, gold from 08:01); it wrote the first state rows, those of the bar opened 08:00.
- the subscriptions were not touched (the ride is followed under `macdx`, interval `1h`, as v8 was).

### v9.2 What is recounted, and from what

**The closes** (`rideEntryAt`, `rideCloseStep`). The engine is v4's, text for text: per judged bar the MACD of the 600 rounded closes ending at it, the pane's edges `tn` / `bn` over the newest 120 positions, and the same one bar earlier (`tp`, `bp`, `mp`). BACK 1 (`back1-v9.part`):
- `in_top` = `tn > 0 and m >= 0.9 * tn`, `in_bot` = `bn < 0 and m <= 0.9 * bn` (the doubles 0.9 and 0.96, as `RIDE_IN_SHARE` = 90 / 100 and `RIDE_OUT_SHARE` = 96 / 100), `p_top` / `p_bot` the same one bar earlier, `at_top` / `at_bot` with 0.96;
- the entry `sd`: `BUY` = `in_top and not p_top`, else `SELL` = `in_bot and not p_bot` (the top side first, as the code); `already` = at 0.96 on that side;
- the step (`ev`), from the rides **as the table holds them**: an `already` entry is `quiet` when a ride of the side has `reached_bar` = this bar, else `at`; another entry is `skip` when a ride of the side entered before this bar is open or has `reached_bar` after this bar, else `in`. (The table is the only memory there is of what was held; reading it instead of replaying the day means one slip is told once and does not shift every bar after it. A ride reached in this very bar does not skip, as in the code.)

**The touch** (`rideStateOf`, `rideLineAt`, `rideTouch`). The state of a bar is `e12_p`, `e26_p`, `sg_p`, `ta_p`, `tb_p` of its own window: EMA 12, EMA 26 and the signal line one bar earlier and the pane's edges over the 119 bars before it (and 0). The line with a price `x` as the bar's close is the recursion's last step again (`tq`): `f = A12 x + (1 - A12) e12`, `s = A26 x + (1 - A26) e26`, `m = f - s`, `g = A9 m + (1 - A9) sig`, `h = m - g`, `top = max(top119, m, g, h)`, `bottom = min(bottom119, m, g, h)`; a BUY ride touches when `top > 0 and m >= 0.96 * top` with `x` = the bar's high, a SELL ride when `bottom < 0 and m <= 0.96 * bottom` with `x` = the bar's low. The highs and lows are rounded as the chart draws them (`Number(v.toFixed(d))`, the engine's own exact rounding done again in `hv` .. `hl`):
- the pairs: the mid of the BID row's and the ASK row's high (low) of the bar's day file (`midCandle`); the minute's check reads the forming bar's high and low so far from the same feed and the catch-up the closed bar's, so the final bar tells whether either could see a touch;
- gold: two sources, either of which reaches the ride: `twelve` = the stored bar's own high / low (what a close's catch-up reads), `ticks` = the highest high / lowest low of the hour's recorded minutes in `public.gold_tick_bars` (what the minute's check reads; kept two days). **Since the fix of 2026-11-13** (v9.4) `ticks` count only in a bar that has a state row: production's minute's check runs only in an hour it kept a state row for, and the catch-up reads the stored bars alone, so a touch only the minutes show in an hour without one can never reach a ride. Such a touch is not used; the `out` line shows it as `ticks_touch_unwatched_bar_utc`.
A ride is expected to be reached in the first bar of the range after its entry bar that touches on its side (`rx.xot`), and that is compared with its `reached_bar`.

**The state rows** (`st`, `stc`): each `public.macd_ride_state` row of the range (written at the close before the bar it is for, kept eight days) is compared with the recount's state of the same bar, the five numbers with `=`.

**The rows read**: `public.macd_rides` (entered before the range's end, and open, or entered / reached / seen reached from its start on), `public.macd_ride_state`, `public.signal_alerts` (the three rule ids on `1h`: email 1 and the notice by `bar_time` in the range; email 2 by the ride it belongs to, or by `closed_at` in the range), the count of `macdx` `1h` subscriptions, and the mails of any other `macdx` rule id in the range (`other_macdx_1h_rule_rows`, v8's too).

### v9.3 The answer (the columns are v8's: `row_type, instrument, bar_open_utc, side, verdict, data`)

**`RUN`**: `sql` (`pairs.sql v9` / `gold.sql v9`), `rule` (`macdx_12_26_9_w600_1h_ride90to96of120_{in,at,out}_v9`), `keys`, `range_utc`, `range_is_one_gmo_day`, `db_now_utc`, `go_live_utc`, `lines`, `elapsed_s`, `sql_md5`, `sql_chars` (the statement as received; in the function form the function's source in the database, and `via`).

**`SUMMARY`** (one per instrument; verdict `OK`, `CHECK`, `NO_DATA`, `STALE_ROW` (gold), `BAD_RANGE` as in v8). New or changed keys:
- `band_bars` (bars with the line in a 90% band), `entries` (bars with an entry), `expected_in`, `expected_at`, `skips`, `quiets` (the recount's steps; `expected_in` + `expected_at` include those production could not mail);
- `rides_entered` (rows whose entry bar is in the range), `rides_reached` (reached in a bar of the range), `rides_seen_late` (reached in an earlier bar, seen in the range), `rides_held_at_end` (open now or reached in a later bar), `rides_open_now`;
- `state_rows`, `state_checked` (rows with a recount of their bar), `state_equal`, `state_max_diff_ticks`;
- `mail_rows`, `mail_signals`, `mails_in`, `mails_at`, `mails_out`, `matched`, `missing`, `extra`, `unchecked`, `not_mailable` (+ `not_mailable_why`), `not_sent_rows`, `duplicates`, `entry_differs`, `reach_differs`, `lag_min_s`, `lag_max_s` (email 2's lag is from the moment the reach was seen);
- `attention` adds to v8's list: `reach_differs=N`, `mail_without_ride_row=N`, `ride_price_differs=N`, `state_differs=N`.

**`LINE`**, `data.kind` says which:
- `in` / `at`: one per (bar, side) at which the recount has that step, a mail group of that kind, or (in) a ride row. Verdicts: `ok`, `not_sent`, `dup`, `missing`, `not_mailable` (`why`: `weekend_window`, `before_go_live`, `no_subscription`, gold `twelve_daily_cap`), `extra`, `unchecked` as in v8, and two that expect nothing and found nothing: **`skip`** (on a kind `in` line) and **`quiet`** (on a kind `at` line). Keys: `recount` (the step), `mail_rows`, `mail_status`, `lag_*`, `entry` (the mail's), `paid` (in: the recount's price paid, the ASK close on a BUY and the BID close on a SELL as given, gold's close), `close`, `entry_diff_ticks`, `ride_row` (`open` / `reached` / `none`), `ride_reached_bar_utc`, `ride_entry_price`, `ride_diff_ticks`, `ride_opened_after_close_s`, `held_ride_entry_bar_utc` (skip / quiet: the ride that made it so), `macd`, `signal`, `top` (BUY) / `bottom` (SELL), `mark` (0.9 x edge), `mark96`, `mark_dist_ticks`, `mark96_dist_ticks`, `band_before`, `near_edge` (two ticks on the bar's own close change the decision: none / BUY / BUY@ / SELL / SELL@), `why`.
- `out`: one per ride that ended in the range (or was found late in it), per ride the recount has a touch for that the table does not hold reached, and per email 2 group without such a ride; shown at the bar the ride was reached in (else the recount's touch bar; else the hour the mail's reach was seen in). Verdicts: `ok`, `not_sent`, `dup`, `missing` (a reached ride without an email 2 row; or a touch in the range while the ride is open or was reached later), `extra` (an email 2 row without a ride reached in the range), `not_mailable` (`no_subscription`), **`reach_differs`** (the mail is there, but the recount has the first touch in an earlier bar of the range, or no touch in the bar the ride was reached in), and (since the fix of 2026-11-13) `unchecked` (the mail is there, but the bar the ride was reached in has no data in the range: `reach_check` `not_recounted`; a Saturday morning's five pairs, gold `STALE_ROW`, a missing bar). Keys: `entry_bar_utc`, `ride_row`, `reached_bar_utc`, `recount_touch_bar_utc`, `reach_check` (`same`, `recount_earlier`, `recount_no_touch_at_reached_bar`, `not_recounted`, `reached_bar_before_range` = found late, the touch is not recounted here, `not_reached_in_table`), `ticks_touch_unwatched_bar_utc` (gold: an earlier bar where only the recorded minutes touched, in an hour without a state row: not counted, shown), `seen_utc`, `late`, `mail_rows`, `mail_status`, `lag_*`, `entry_price`, `seen_price`, `pl_ticks` (BUY: seen - paid, SELL: paid - seen, in ticks; a pair's pips = ticks / 10, gold's dollars = ticks / 100), `entry` and `entry_diff_ticks` (the mail's entry against the ride's price), `touch_price` (the high / low that touched), `touch_from` (`gmo`; gold `twelve`, `ticks`), `macd_at_touch`, `edge_at_touch`, `mark96`, `mark96_dist_ticks`, `near_edge` (two ticks on the high / low change the touch), `share1`, `why`.

Suggested Japanese for the report: skip = 「同じ向きの取引を持っていたので見送り」, quiet = 「同じ足で前の取引が96%に届いたので、知らせは送らない」, reach_differs = 「届いた足が数え直しと違う」, `rides_held_at_end` = 「まだ96%に届いていない（持ったまま）」. No win rate is to be written; a reached ride's profit or loss may be written one by one with its sign.

### v9.4 How v9 was tested (2026-11-12, a local bench: PostgreSQL 16.15, Deno 2.9.6; `bench/`, in the repository)

There were no rides and no v9 mails in production when v9 was built (the first bar closed at 08:00 UTC with no entry), and the day files of the current GMO day are stored only after it ends. So the statements were tested on a local database against **the function's own shared code**:
- `bench/gen.py` writes synthetic GMO day files (BID and ASK, 1-hour, five pairs, 2026-09-20 to 2027-01-08, trending spells so that the line goes to the pane's edges often; the mids carry half ticks) and `bench/gen_gold.py` gold's stored row and its recorded minutes (two feeds that differ by a few cents, and now and then by a spike only one of them has, so that a touch is sometimes seen by one source alone);
- `bench/sim.ts` imports `supabase/functions/_shared/macd-ride.ts` and plays production over the bars from the go-live instant: the minute's check (`rideTouch` on the kept state), the close (`rideStateOf`, `rideCatchUp`, `rideEntryAt`, `rideCloseStep`), the weekend window; it writes the rows production would have left (rides, state rows, mails) and, worked out separately with `rideCloseStep` from the final rows, the lines the morning check should answer, with `near_edge` computed on its own (`rideLineAt` at the close / high / low two ticks away);
- `bench/check.py` loads the rows, runs the statement for every GMO day (Monday to Friday keys 20261112 to 20270108, 42 days) and compares the `LINE` rows (instrument, bar, side, kind, verdict), the `reach_check`, `near_edge` and the state counts.

Results (`bash bench/run.sh SEED...`; the first version, 2026-11-12. The last bullet: the same bench again after the review's fixes, 2026-11-13):
- **The five pairs**, seeds 1 to 7 (7 walks, 294 GMO days in all, 327 rides, 2 of them found late): the statement's `LINE` rows equal the simulation's on every day (895 lines: at/not_mailable 4, at/ok 187, at/quiet 13, in/not_mailable 7, in/ok 327, in/skip 32, out/ok 325; days that differ: 0); every `SUMMARY` is `OK` (0 are not); **34,335 of 34,335 state rows equal** number for number; every reached ride's `reach_check` is `same` (or `reached_bar_before_range` for one seen late on a later day); `near_edge` equals the simulation's own on all 894 lines checked (19 of the closes true).
- **Gold**, the same seeds (294 days, 70 rides, 0 found late): the lines equal on every day (188 lines: at/not_mailable 1, at/ok 39, at/quiet 4, in/not_mailable 1, in/ok 70, in/skip 5, out/ok 68; days that differ: 0); 6,867 of 6,867 state rows equal; `near_edge` equal on all 188 lines. 56 `SUMMARY` rows are `CHECK` with `judgeable_hours_without_a_bar=1`: the Monday keys, where the bench's gold has no bar opened Sunday 21:00 UTC (the guard is v8's part, unchanged).
- **The function form** answers what the statement form answers (all rows; but `sql_md5`, `sql_chars`, `via`, `elapsed_s` and the clock of the `RUN` row): the five pairs on 84 of 84 days compared (keys 20261112 to 20261127 of each seed), gold on 294 of 294; `md5(prosrc)` of both functions equals the md5 of the `.fn.sql` files. The time is the same (the pairs about 1.8 s a day on the bench, gold 0.2 s).
- **Rows changed on purpose** (`bench/scen.py`, inside a transaction that is rolled back; the five pairs, seed 1: 32 scenarios, 32 passed; gold, seed 1: 31, 31 passed (its walk has no quiet entry and no SELL ride entered and reached in one day, so those are not played there); gold, walk 22, which has rides of both sides: 33, 33 passed): an email 1 deleted (`missing`), not sent (`not_sent`), twice (`dup`); an email 2 deleted (`missing`); the ride row deleted (`mail_without_ride_row`, its email 2 `extra`); the ride still open with and without its email 2 (`extra` / `missing`, `not_reached_in_table`); the reached bar one later and one earlier (`reach_differs`: `recount_earlier`, `recount_no_touch_at_reached_bar`); an email 1 at a bar with no entry, of the opposite side, a notice where email 1 is due, an email 1 at a skip, a notice at a quiet (`extra`, each with its `why`); the held ride gone (the skip becomes a `missing` email 1); a notice deleted; a ride row at a notice's bar; no subscription (`no_subscription_row`, `mailed although no_subscription`); a state row changed (`state_differs`); the ride's and the mail's price changed (`ride_price_differs`, `entry_differs`); a v8 mail in the range (`other_macdx_1h_rule_rows`); a ride seen a day late (shown on both days); an email 2 with no ride at all; the go-live instant at, and one bar after, the entry bar (`before_go_live`), and its value; and, per source of the highs and lows, the ride said to be reached one bar earlier with a spike put into that bar alone (the day file's BID and ASK high / low: `touch_from` `gmo`; gold's stored bar: `twelve`; gold's recorded minutes: `ticks`), which the recount must find in that very bar.
- **The statement changed on purpose** (`bench/teeth.py`, the five pairs, seed 1: one place at a time, then the comparison again): 25 changes, **25 caught** (22 by the days' comparison, 3 by the scenarios only: go-live one hour earlier; dup never told; rides read without those seen late). The changes: each band and mark (0.9 / 0.96 moved by 0.01 or 0.02), BUY and SELL swapped, the skip and quiet conditions widened and narrowed, the touch read from the wrong end, counted in the entry bar, with another EMA constant, without the pane's 119 bars, a state number compared with another, the high / low floored instead of rounded, the high taken from the BID alone, ask and bid swapped in the price paid, the ride's side mapped to the other pane side, the mail kinds swapped, email 2 joined on the reached bar, the weekend window an hour later, go-live an hour earlier, `dup` never told, rides seen late not read.
- **Gold's own part changed on purpose** (`MC_GOLD=1 bench/teeth.py`: the two sources of gold's highs and lows; walks 22, 25, 27, 32, chosen because they hold a ride found late by the stored bar and / or one reached by the minutes alone; the scenarios pass with the statement as it is on 4 of the 4): the recorded minutes not read caught on 4 of 4; the stored bar's high and low not read caught on 4 of 4; the minutes counted in the hour after caught on 4 of 4; the minutes' high from their lows caught on 4 of 4; the stored bar's high from its close caught on 4 of 4; touch 0.96 -> 0.97 caught on 3 of 4; BUY and SELL swapped caught on 4 of 4. Every change is caught on at least one walk (6 of the 7 on every walk). A walk has some ten rides only, so the days' comparison alone misses some of these on a given walk; the spike scenarios find those.
- **Again after the review's fixes** (2026-11-13: seeds 1 to 7 with the pairs' teeth, then gold's teeth on walks 22, 25, 27, 32; one run, `FULL_DONE`). **Every count above is the same**: the five pairs 895 lines, kind by kind and verdict by verdict as above, 327 rides (2 found late), days that differ 0, 34,335 of 34,335 state rows, the function form on 84 of 84 days; gold 188 lines as above, 70 rides, days that differ 0, 6,867 of 6,867, 294 of 294 (the 56 Monday `CHECK`s as before). The walks have a state row in every hour whose minutes could touch and no reached bar without data, so the fixes change none of their lines. The scenarios: the five pairs, seed 1, **33 of 33** (new: 32, the reached bar taken out of the day files: `unchecked`, `reach_check` `not_recounted`, no `touch_price`, `unchecked=1` in the attention); gold, seed 1, **34 of 34** (new: 32, the reached bar taken out of the stored row and its minutes; 33, a touch that only the minutes show, in an hour with no state row: `ok` / `same`, with `ticks_touch_unwatched_bar_utc`; 33b, the same touch in an hour with its state row: `reach_differs` / `recount_earlier`, the control). The first version's statement fails 32 (both) and 33 and passes 33b. The statement changed on purpose: the five pairs **26 changes, 26 caught** (22 by the days' comparison, 4 by the scenarios only: the three above and the new "a reached bar with no data told as reach_differs"); gold's 8 changes on the four walks: the new "the minutes counted in an hour with no state row" caught on 4 of 4 (by the scenarios), the other seven as before (touch 0.96 -> 0.97 again 3 of 4: not caught on walk 25). The refuter's case (the bench's gold, seed 1, key 20261207: a spike in the minute 2026-12-06 22:03 UTC, an hour with no state row) is now `ok` / `same` with `ticks_touch_unwatched_bar_utc` 2026-12-06 22:00 (was `reach_differs`); its second case (key 20270104) no longer shows a false `missing`. `bench/install.sh`: 16 checks, all as expected. The replacing path, on a database that has the first version's functions (the first migration, then the ten new pieces, then the new `install-v9.sql`): the new md5s, executable by `postgres` alone, `mc._src` dropped.

Not covered by the bench: the guards (`NO_DATA`, missing files, cut copies: v8's parts, unchanged), a holiday, summer / winter time (the bench has winter hours: the pairs from Sunday 22:00 to Friday 22:00 UTC), production's own way of reading (retries, runs that overlap, a follower added later), and real rows.

**Production** (2026-11-13). The block that creates the functions (v9.7) was sent four times through the Supabase connector; each time the connector asked the owner to confirm and no answer came within its 60 seconds, and nothing was applied (read back after each). At about 12:53 UTC **the owner ran `src/install-v9.sql` in the Supabase SQL Editor** ("Success. No rows returned"; so the migration ledger has no row for it). Read back after: two functions, `md5(prosrc)` and length as the `.fn.sql` files (v9.5), `stable`, `language sql`, `search_path` empty, executable by `postgres` only, `mc._src` dropped. Run at 12:54 UTC: key 20261111 (before go-live): RUN md5 equal; USD/JPY and EUR/USD one `at` entry each, `not_mailable` `before_go_live`, CHECK only for `other_macdx_1h_rule_rows=1` (that day's v8 mails); the others OK. Key 20261112 (the switch day; the first comparison with real state rows and a real ride): all six OK; **78 of 78 state rows equal** (6 × 13 bars, 08:00 to 20:00 UTC, max difference 0 ticks); five pairs no entry, no mail, no ride; gold one SELL entry at the bar opened 08:00 UTC (email 1, ride row and price equal), reached in the bar opened 09:00 UTC by the recount too (`reach_check` `same`, touched in both sources), email 2 there.

**Production, the review's fixes** (2026-11-15). The ten new pieces went in through the connector (each answer's md5 and length the list's; the whole texts put together in the database had the new md5s). The block (`src/install-v9.sql`) was sent three times through the connector; each time the connector asked the owner to confirm and answered "timed out" after 60 seconds, and after the first nothing had changed. When the owner then ran the same block in the SQL Editor, it stopped at `mc._src is missing` (it changes nothing): the second or the third sending had gone through after its timeout (which one, and when, is not known). **A timeout of the connector is not a proof that nothing ran: read back after each.** Read back: both functions have the new md5 and length (v9.5), `stable`, `language sql`, `search_path` empty, executable by `postgres` only, no table left in `mc`, no row in the migration ledger. Run at about 11:28 UTC on keys 20261111, 20261112 and 20261113: the same answers as the first version's (20261111: the two `at` entries `before_go_live`, CHECK only for `other_macdx_1h_rule_rows=1`; 20261112: all six OK, 78 of 78 state rows equal, gold's SELL ride `ok` / `ok` with `reach_check` `same`, `pl_ticks` 396; 20261113: gold OK, 24 of 24 state rows equal, no entry, no mail). Merged to main with #275 (the `.fn.sql` files' md5 = production's). The Routine's prompt was replaced at 11:33 UTC (the reading of `unchecked` / `not_recounted`, `ticks_touch_unwatched_bar_utc` and the end-of-hour limit added; the stored text equals the prepared one, 29,071 characters).

### v9.5 Files and md5 (2026-11-13, after the review's fixes; the first version's numbers are in the git history of this file)

| file | chars | md5 |
|---|---|---|
| `pairs-v9.min.sql` | 43,602 | ee7b270e4ac15a5d73a229ade2791970 |
| `pairs-v9.sql` | 66,032 | a89715d62ae6e8f0f5a7bc2791f6dd49 |
| `pairs-v9.fn.sql` | 43,705 | 72a3e67a2ff93fd4b77c1588141feb17 |
| `gold-v9.min.sql` | 40,904 | 54ac181808fe21eb1b2aae1628875ddb |
| `gold-v9.sql` | 62,369 | 7e8e088bf38d580bd6a544a0438f5a8a |
| `gold-v9.fn.sql` | 41,004 | a6c423b0a3a1906f1ddb01d7eda8de99 |

(The `.fn.sql` files are what `md5(prosrc)` of `mc.pairs_v9` / `mc.gold_v9` must say. The migrations: `supabase/migrations/20261112130000_morning_check_v9.sql` (the first version: its `.fn.sql` md5 `2341115ffd83c86d0f8d566deea0c34d` / `d687c0396bfaeff902465babc1d2404a`; 85,150 bytes, sha256 `59135a955926dfbe4bf058c8a4241fd091d0af60736c5801dd63eb86e6a9b5a7`; kept as it was) and `20261113140000_morning_check_v9_fix.sql` (this version, 87,651 bytes, sha256 `03789cf065ddc09b5265a505c9ec2deb2aa0d35c2b58191906040dc707012ed8`; `create or replace`, so it replaces the first's functions). `src/install-v9.sql` (3,815 chars, md5 `bbb561659398fb4a77a090815a64ac7a`) is written by `src/mkinstall.py` from the `.fn.sql` files.)

### v9.6 Not tested / limits

- **Reviewed once by others** (2026-11-13, docs/OPERATIONS.md 8.151): two reviewers with different lenses read the statement against production's code, and one refuter each tried to refute every finding on the bench. One finding (the same from both: gold's minutes counted where production never reads them) stood and is fixed; nothing else was found. That is one review, not a proof: the limits below still hold.
- **No real ride, no real mail** of v9 existed when this was written. Since then: two real days (keys 20261111 and 20261112, "Production" in v9.4), one real ride (gold). A skip, a quiet notice, a ride found late and a ride held at the day's end have not been seen on real rows yet.
- **Fixed on 2026-11-13** (`20261113140000_morning_check_v9_fix.sql`; v9.4; in production since 2026-11-15): a ride reached in a bar with no data was told as `reach_differs` (now `unchecked`, `not_recounted`); gold's recorded minutes were counted in hours without a state row (now not).
- **The end of each hour, gold** (from reading the code; not tested): the minute's check reads the hour's recorded minutes when it runs, last at about minute 59; minutes recorded after that run (the rest of the hour's last minute) are counted here, though production cannot have read them in that hour. A touch only they show would be told as `reach_differs` or `missing` with `touch_from` `ticks`. How often: not measured.
- **The step is read from the table's rides.** A ride row that is wrong (missing, or held too long) changes what the recount expects of later entries of that side; the wrong row itself is told where it is checked (the email 1 line's `ride_row`, the `out` line's `reach_check`).
- **The touch is the final bar's.** The minute's check saw the forming bar's high / low so far; a GMO bar revised after the fact, or (gold) a stored row read again later, can differ. `near_edge` on the `out` line says when two ticks decide.
- **The catch-up's own limits** (docs 8.150): it looks at the newest 100 closed bars; a touch in hours not watched (the weekend window, the week's first hour, a chart nobody follows) is found at a later close, in the bar it happened in (`late`), **when the closed bar shows it** (gold: the stored Twelve Data bar; the recorded minutes are read by the minute's check only, so a touch only they show in an hour not watched is never found: since the fix of 2026-11-13 the recount does not expect it either); for an older bar its EMAs are seeded later than on the bar's own window (a difference under 1e-12 of the price). A touch it cannot find any more shows here as `missing` with `not_reached_in_table`.
- **A ride found late is shown twice**: on the day of the bar it was reached in (`reach_check` `same`), and on the day it was seen (`reached_bar_before_range`, the touch not recounted).
- **The Saturday key** (in winter the bar opened Friday 21:00 UTC) is not a day the Routine runs: an entry or a touch in that bar is seen only through the rides' rows of the days around it.
- **Gold**: the stored row is the latest read (production judged on the row as it was about a minute after each close); the recorded minutes are kept two days; the guard counts every judgeable hour without a bar (`judgeable_hours_without_a_bar`), as v8 does.
- **Subscriptions are those of now.** A chart nobody follows is not read by production: its entries are `not_mailable` `no_subscription`, its rides stay as they are, and a touch is not looked for.
- **A follower who has no email 1** (added later, or a mail that failed) is not seen: one mail row is enough for `ok` (as in v8; `mail_rows` against `guard.subscriptions` tells).
- **The shares** are not recounted (their bars are not stored). The Routine checks their rides' rows against their mails only.
- Winter time, holidays and the guards: v8's limits (sections v6, 8) hold as they are.

### v9.7 The function form: `mc.pairs_v9(START_MS, END_MS)` and `mc.gold_v9(START_MS, END_MS)`

v8's statements were 25,048 and 22,054 characters and went into one `execute_sql` call each, typed by the Routine every morning. v9's are 42,651 and 39,953: a `cat` of one no longer fits in one tool answer, and typing 80,000 characters a day without a slip is neither cheap nor safe. So the same statements are also kept in the database as two functions (migration `supabase/migrations/20261112130000_morning_check_v9.sql`, generated by `src/build.sh` with `src/mkfn.py`; never edited by hand):

```sql
select * from mc.pairs_v9(1794430800000, 1794517200000);
select * from mc.gold_v9(1794430800000, 1794517200000);
```

- `pairs-v9.fn.sql` / `gold-v9.fn.sql` are the functions' sources byte for byte: the `.min.sql` text with the two markers replaced by the parameters `p_start` / `p_end` and the `RUN` row's `sql_md5` / `sql_chars` read from `pg_proc.prosrc` (`run-v9-fn.part`), plus `via`. **Check every run**: `sql_md5` and `sql_chars` of the `RUN` row must equal the md5 and the length of the repository's `.fn.sql` file (`git show origin/main:scripts/morning-check/pairs-v9.fn.sql | md5sum`); if not, the function in the database is not the repository's: the answer is not to be trusted, and the migration is to be applied again.
- Read only: `language sql`, `stable`, `set search_path = ''`, one `WITH ... SELECT` each; they read the tables the statements read (no `user_id`, no `event_id`, no e-mail address) and write nothing. The schema `mc` is not served by the API; `public`, `anon` and `authenticated` have no right on the schema or the functions. To remove them: `drop schema mc cascade;`.
- The statement form stays (`.min.sql`): the same answer (compared on the bench, v9.4), for a database without the functions.
- A new version of a statement means a new migration (`create or replace`), applied by hand like every migration of this project; the `RUN` row's md5 tells whether it was.
- **How 85,000 characters get into the database without a slip** (docs/OPERATIONS.md 8.151). Not from GitHub Actions: the repository's token has no database permission (the Management API answered 403 `database_read`; the workflow written for it, `apply-migration.yml`, was removed again, and the token was not widened). Through the Supabase connector, in pieces: `python3 -I src/pieces.py OUTDIR` cuts the two sources into ten pieces at fixed lines (what the pairs and gold share is one piece for both) and prints each piece's length and md5; each piece is inserted into `mc._src (name, txt)` with `returning md5(txt), length(txt)` (`OUTDIR/NAME.sql`) and the answer compared with that list; then one block (`src/install-v9.sql`, migration name `morning_check_v9`) puts them together, creates the functions only if each whole text has the md5 and the length of its `.fn.sql` file, compares `md5(prosrc)` once more, and drops `mc._src`; any difference raises an exception and nothing is kept. The block was run on the bench's PostgreSQL 16 first (`bash bench/install.sh`, 16 checks, all as expected): the functions it creates have the definition (`pg_get_functiondef`) and the rights the migration file gives, and with a piece changed by one character, a piece missing, only gold's text changed, or no `mc._src`, it stops and creates nothing. In production the pieces went in through the connector (2026-11-12) and the block itself was run by the owner in the Supabase SQL Editor (2026-11-13), because the connector's confirmation for it never arrived in time: see "Production" in v9.4. Run that way, nothing is written to the migration ledger.
- **When the pieces cannot be sent** (2026-11-13: the Supabase connector answered 502 for some time): `src/install-v9-full.sql` (88,115 chars; written by `src/mkinstall.py` from `src/install-v9-full.part` and the `.fn.sql` files) is one block that holds the two sources in full, for the SQL Editor. It checks each text's md5 and length before creating anything (a text cut short or changed by a copy or a paste stops it, and so do CR LF line ends), compares `md5(prosrc)` after, and ends with a select that shows each function's md5 and length. Any difference raises an exception and the functions that were there before stay. Tested on the bench (`bash bench/install.sh`, now 33 checks, all as expected): on a database with the first version's functions it replaces them, with the definition and the rights the migration files give; with one character changed, only gold's text changed, the file cut short or CR LF line ends it stops and the first version stays.

## v8. The same rule on the 1-hour chart again (2026-10-30, task #386)

The owner, 2026-10-30: 「やっぱりメールの判断を1時間にしてください」. signal-alerts v33 mails the v6 rule on the **1-hour** chart of the same six instruments again (as v30 did), under rule id **`macdx_12_26_9_w600_1h_z95of120_v8`**, recorded in `public.signal_alerts` with `interval` **`'1h'`**; the owner's subscriptions moved back from `'15min'` to `'1h'` (docs/OPERATIONS.md 8.129). The v8 statements are the v6 statements with three constants changed and nothing else: the rule id (`back1-v8.part` twice, `back2-v8.part` once), the go-live constant (`syms-pairs-v8.part` five times, `syms-gold-v8.part` once) and the `RUN` row's `sql` (`pairs.sql v8` / `gold.sql v8`); the headers say v8 (`header-*-v8.part`). Checked after the build by replacing those constants on both sides: `pairs-v8.min.sql` equals `pairs-v6.min.sql`, `gold-v8.min.sql` equals `gold-v6.min.sql`. The v3, v4, v6 and v7 files did not change (md5 before and after the build equal; v3 also passes `src/v3.md5`).

### v8.1 Which files for which GMO day, and the go-live constant

| GMO day K | rule that judged its bars | files to send |
|---|---|---|
| 20261020 to 20261025 (1792443600000 <= START_MS < 1792962000000) | v6 (1-hour chart) | `pairs-v6.min.sql`, `gold-v6.min.sql` (the subscriptions are `'1h'` again from 2026-10-30 02:50 UTC, so a v6 statement run after that no longer shows the `no_subscription_row` of v7.1) |
| 20261026 to 20261029 (1792962000000 <= START_MS < 1793307600000) | v7 (15-minute chart) | `pairs-v7.min.sql`, `gold-v7.min.sql` (run after 2026-10-30 02:50 UTC they show `no_subscription_row`: the v7 statements count `'15min'` macdx subscriptions, and there are none any more; read them as v7.1 says of the v6 statements after the first switch) |
| **20261030** (START_MS = 1793307600000 = 2026-10-29 21:00 UTC): the switch day back | v7 for the 15-minute bars up to the one opened 02:30 UTC, v8 for the 1-hour bars from the one opened 02:00 UTC | `pairs-v8.min.sql`, `gold-v8.min.sql`; 1-hour entries before 02:00 UTC are `not_mailable` `before_go_live`; the 15-minute part is not checked |
| 20261031 and later (START_MS >= 1793394000000 = 2026-10-30 21:00 UTC) | v8 (1-hour chart) | `pairs-v8.min.sql`, `gold-v8.min.sql` |

**Go-live constant `live_ms`: 1793325600000 = 2026-10-30 02:00:00 UTC, all six** (the open of the first 1-hour bar v33 judged). The record:
- pull request #250 merged at about 02:49:30 UTC (main 3354f5a); the deploy job (run 40993911689) deployed from 02:49:38 to 02:50:21 UTC;
- the sweep's answers (`net._http_response`): `signal-alerts-v32-...` up to the call of 02:50:00 UTC, `signal-alerts-v33-2026-10-30T03:00:00Z` from the call of 02:51:00 UTC;
- the six macdx subscriptions were moved from `'15min'` to `'1h'` by one `update` at about 02:50:5x UTC (no other user had a macdx row);
- from the code (`gmoIntervalsDue`, `freshFor("1h")` 30 minutes, `twelveCloseDue`): the 1-hour bar opened 01:00 closed at 02:00 and was fresh until 02:30, before v33 was out, so the first 1-hour bar v33 could judge is the one opened 02:00 (closed 03:00; the pairs read at 03:00, 03:03 and 03:05, gold from 03:01).
The last 15-minute bar judged under v7 is the one opened 02:30 UTC (closed 02:45, read by v32 at 02:45 to 02:48; gold's at 02:46 to 02:50); the one opened 02:45 closed at 03:00, when v33 no longer judges the 15-minute chart.

### v8.2 How v8 was tested (2026-10-30, about 02:54 to 02:56 UTC, against the live database, read only)

- `pairs-v8.min.sql` for key 20261023 (a v6 day, START_MS 1792702800000): `sql_md5` 0509f772a20a97a643fd245168dcf177 and `sql_chars` 25052 equal the local text; 0.87 s. One expected entry, EUR/USD BUY on the bar opened 2026-10-23 11:00 UTC, `not_mailable` `before_go_live` (close 1.11903, `mark_dist_ticks` 1, `near_edge` false), and `other_macdx_1h_rule_rows=1` on EUR/USD: the v6 mail of that day is EUR/USD BUY, bar 11:00, entry 1.11903 (read from `signal_alerts`), the same bar, side and price.
- `gold-v8.min.sql` for the same key, on the gold 1-hour row as stored (read 2026-10-26 10:01:01 UTC, 1,017 bars): `sql_md5` 695cf68ea6422fe376229dc91a0e8d55, `sql_chars` 22058, equal; 0.17 s. One expected entry, BUY on the bar opened 2026-10-23 01:00 UTC (close 3994.9), `before_go_live`, and `other_macdx_1h_rule_rows=1`: the v6 mail of that day is gold BUY, bar 01:00, entry 3994.9.
- Every pair showed `key_file_answered_before_day_end(cut copy?)=2` on that key (a Friday: the stored 1-hour day files of key 20261023 were answered before 21:00 UTC, with all 24 bars; the bar opened 20:00 closes in the weekend window and is never judged). Not looked into further; a Tuesday run for a Friday may show the same.
- Not tested: a day with real v8 mails (none existed at the time), the switch day 20261030 (not over).

### v8.3 Files and md5 (2026-10-30)

| file | chars | md5 |
|---|---|---|
| `pairs-v8.min.sql` | 25,048 | 2aa693a619a504e5914be88c943f977b |
| `pairs-v8.sql` | 39,721 | b288efbce39e7a60cf131f00e5322e75 |
| `gold-v8.min.sql` | 22,054 | 3c75dbc2ad7c92e69fde46ee9c68f7d0 |
| `gold-v8.sql` | 35,697 | 63bf5f155941506dd477ab96fdd78939 |

(With the two markers replaced by 13-digit numbers, `pairs-v8.min.sql` is 25,052 chars and `gold-v8.min.sql` 22,058, as the `RUN` row's `sql_chars` says.) The limits of v6 (section v6 and 8) hold for v8 as they are; the 1-hour gold row is the latest read, as in v6.

## v7. The same rule on the 15-minute chart (2026-10-26, task #384)

The owner, 2026-10-26: 「メールの判断15分足に変更して」. signal-alerts v31 mails the v6 rule (MACD 12/26/9 on the 600 closed bars ending at the bar, the blue line coming into the top / bottom 95% band of the MACD pane of the newest 120 bars) on the **15-minute** chart of the same six instruments instead of the 1-hour chart, under rule id **`macdx_12_26_9_w600_15min_z95of120_v7`**, recorded in `public.signal_alerts` with `interval` **`'15min'`**; the owner's subscriptions move from `'1h'` to `'15min'`. The window (600 bars), the pane (120 bars), the share (0.95), the engine and `near_edge` (2 ticks) are unchanged. The v7 statements keep the output contract of v4 / v6 word for word (RUN / SUMMARY / LINE rows, the same columns, the same verdict words, the same field names); what changes is listed below and nothing else.

### v7.1 Which files for which GMO day, and the go-live constant

| GMO day K | rule that judged its bars | files to send |
|---|---|---|
| 20261020 to 20261025 (1792443600000 <= START_MS < 1792962000000) | v6 (1-hour chart) | `pairs-v6.min.sql`, `gold-v6.min.sql` (run now, they show `no_subscription_row`: see "Key 20261026" below) |
| **20261026** (START_MS = 1792962000000 = 2026-10-25 21:00 UTC): the switch day | v6 for the 1-hour bars opened up to 09:00 UTC, v7 for the 15-minute bars from 10:15 UTC (pairs) / 10:00 UTC (gold) | `pairs-v7.min.sql`, `gold-v7.min.sql`; the v6 part as described below |
| 20261027 and later (START_MS >= 1793048400000 = 2026-10-26 21:00:00 UTC) | v7 (15-minute chart) | `pairs-v7.min.sql`, `gold-v7.min.sql` |

The range is unchanged: one GMO day, `START_MS` = (X-2d) 21:00 UTC, `END_MS = START_MS + 86400000`. The 15-minute day files are keyed by the same GMO day as the 1-hour ones (stored keys checked on 2026-10-26: key K holds the bars opened K-1 21:00 .. K 20:45 UTC; a Monday key from Sunday 22:00, 92 bars; once, key 20260914, from Sunday 21:00, 96 bars; Saturday keys are stored with 0 bars, Sunday keys are not stored).

**Go-live constant `live_ms`: pairs 1793009700000 = 2026-10-26 10:15:00 UTC, gold 1793008800000 = 2026-10-26 10:00:00 UTC** (moved on 2026-10-26 in the fix round from the planned 1793050200000 = 21:30 UTC). v31 was not put out after GMO's day roll as planned but at once, in the middle of GMO day 20261026 (the merged code says so, `signal-alerts/index.ts` of commit 19d049a: "Put out at once ... in the middle of a GMO day"). The record, read on 2026-10-26 11:2x UTC:
- pull request #245 ("signal-alerts v31") merged at 2026-10-26 10:23:24 UTC (commit 19d049a, `git log`);
- the deployed `signal-alerts` function has `updated_at` 1793010231752 = 2026-10-26 10:23:51.752 UTC (Supabase `list_edge_functions`, version 38 of the function; its bytes were not compared with the commit);
- the six macdx subscriptions were `'1h'` until at least 10:23 UTC and `'15min'` at 10:29:36 UTC (read with SELECT during the first build); the stored gold 15-minute row was written at 10:25:01.00x UTC (and every quarter hour + 1 min since; the sweep's reads, `startWaitMs`), so gold's subscription was `'15min'` by then;
- no macdx mail of any id had a `created_at` in the two days before 11:26 UTC (so no v6 mail on key 20261026 and no v7 mail yet).
From the code: the pairs' 15-minute charts are read only at minutes m % 15 in {0, 1, 3} (`indicators.ts:558-562`), so the first v31 read was 10:30, which judged the bar opened 10:15; the bar opened 10:00 was read at 10:15 to 10:18 by v30, which has no 15-minute macdx chart (`MACDH_INTERVALS = ["1h"]` before #384). Gold is read from a minute after the close for as long as `twelveCloseDue('15min')` gives that close (`indicators.ts:640-646`), so the bar opened 10:00 (closed 10:15) was due until 10:30 and was read at 10:25:01. The first judged bars (10:15 pairs, 10:00 gold) are inferred from the code and these times; no v31 log was read. Both numbers sit in `src/syms-pairs-v7.part` (the same for the five pairs) and `src/syms-gold-v7.part`. Bars that open before them are `before_go_live` (an expected entry there is `not_mailable`; a mail there is still matched, `ok` with `why` "mailed although before_go_live"). **To move them:** change the numbers in both parts (the open, epoch ms, of the first 15-minute bar v31 judged, per instrument), run `bash src/build.sh`, check that the v3 / v4 / v6 md5 stay the same, and correct this paragraph and the table above.

**Key 20261026 (the switch day).** Its 1-hour bars opened 2026-10-25 21:00 .. 2026-10-26 09:00 UTC were judged by v30 (rule v6; the 09:00 bar at 10:00 to 10:05 UTC, before the deploy); the 1-hour bars opened 10:00 .. 20:00 were never judged by any 1-hour rule. Its 15-minute bars from the go-live opens above were judged by v31 (rule v7).
- **The v7 statements cover the 15-minute part**: run `pairs-v7.min.sql` and `gold-v7.min.sql` for START_MS = 1792962000000 as for any day. Entries before 10:15 / 10:00 come out `not_mailable` `before_go_live` (checked on gold for this key at 11:47 UTC: the 03:15 SELL is `before_go_live`). A v6 mail on that key would be counted in `other_macdx_1h_rule_rows` (there was none at 11:26 UTC).
- **The v6 part cannot be checked by the v6 statements any more.** They count the subscriptions as they are when they run (`pairs-v6.sql:232`, `gold-v6.sql:204`: `interval = '1h' and rule = 'macdx'`), and since 10:2x UTC on 2026-10-26 there is no `'1h'` macdx subscription. So a v6 statement run now, for ANY key, puts `no_subscription_row` in every instrument's attention (verdict `CHECK`) and turns every expected v6 entry into `not_mailable` `no_subscription`, a real miss included. (The first build of this section said the entries after the switch would show as `missing`; that was wrong, found by the reviewers of #384 and confirmed from the code and the subscription table.) Besides, the pairs' 1-hour day file of key 20261026 is not stored yet (11:5x UTC) and nothing in v31 reads the 1-hour chart any more, so it may never be stored (not known). How to read a v6 answer for key 20261026 if one is made: only LINE rows with `bar_open_utc` up to 2026-10-26 09:00 belong to v6; an expected entry there with reason `no_subscription` is a v6 entry that got no mail (no v6 mail exists for this key), i.e. what v6 would have called `missing`; LINE rows from 10:00 on are not v6 bars at all. The verdict `CHECK` with `no_subscription_row` is caused by the switch, not by the data. Not run for this key (the day is not over at the time of writing).
- The same holds for re-running a v3 / v4 / v6 statement for an older key after 2026-10-26 10:2x UTC: `no_subscription_row` everywhere (section 8.5: subscriptions are read as they are now).

### v7.2 What differs from v6, and nothing else (`diff pairs-v6.min.sql pairs-v7.min.sql`, the same for gold)

| constant | v6 | v7 | production code it mirrors |
|---|---|---|---|
| file interval | `f.interval = '1hour'` | `'15min'` | `track-outcomes/quotes.ts:76` (`GMO_INTERVALS['15min'].name`) |
| history reach (`from_key`) | `- 40` days | `- 13` days | `analyze/price-source.ts:197-199` (601 bars: 96 a day -> 7 open days -> ceil(7*7/5)+2 = 12 days) and `track-outcomes/quotes.ts:146` (dateKeys pads one day): the walk reaches the JST day of the judging moment minus 13 days. 600 bars before a Monday key's first bar need K-11 in a normal week (Fri 96 + Thu + Wed + Tue + Mon 92 + previous Fri + previous Thu) |
| closure test (`usableBars`) | `ot + 3599999` | `ot + 899999` | `track-outcomes/quotes.ts:228-233`, `_shared/market-hours.ts:152` (`barInsideClosure(open, intervalMs)`, `intervalMs` = `analyze/price-source.ts:249-255` `15 * 60 * 1000`) |
| gold row | `interval = '1h'` | `'15min'` | `signal-alerts/index.ts:675` (the sweep reads `live_chart_fallback` of the chart's own interval) |
| gold "closed" | `ot + 3600000 <= fetched_ms` | `ot + 900000` | `live-chart/logic.ts:86` (`LIVE_STEP_MS['15min']`), `:836` (`closedBy`), via `historyOfBars` (`signal-alerts/index.ts:689`) |
| day-end test (pairs `last_day_bar_not_at_day_end`) | `END_MS - 3600000` | `END_MS - 900000` | the last 15-minute bar of a GMO day opens 20:45 UTC (stored files) |
| `day_hours_missing` step | `/ 3600000` | `/ 900000` | (the name is v6's; in v7 it counts missing 15-minute slots) |
| weekend window, close time of a bar | `ot + 3600000` | `ot + 900000` | `signal-alerts/index.ts:514` (sweep skipped while `isPossiblyClosed(now)`, `_shared/market-hours.ts:40-41`: Fri >= 21:00, Sat, Sun < 22:00 UTC); pairs read only at minutes m % 15 in {0, 1, 3} (`signal-alerts/indicators.ts:558-562`) and only the newest closed bar (`index.ts:759`); gold from +1 min to the next close (`indicators.ts:640-646`, fresh 20 min `indicators.ts:204`). With closes on the quarter hours the never-judged bars are those whose CLOSE is in [Fri 21:00, Sun 22:00): the same hour limits as v6 on the 15-minute close |
| gold judgeable slots (`hj`, `last_judgeable_open_utc`, `judgeable_hours_without_a_bar`) | step 3600000 | step 900000 | as the line above (the field names are v6's; in v7 they count 15-minute slots) |
| gold `forming_bars_left_out` | `ot + 3600000 > fetched_ms` | `ot + 900000` | as "gold closed" |
| Twelve Data cap day (`extra_reasons`) | UTC date of `ot + 3600000` | of `ot + 900000` | `indicators.ts:694` (`ALERT_TWELVE_CAP` 780, unchanged) |
| mails read | `interval = '1h'`, rule `..._1h_z95of120_v6` | `interval = '15min'`, rule `macdx_12_26_9_w600_15min_z95of120_v7` | `indicators.ts:110` (`MACDH_RULE_ID`), `:172` (`MACDH_INTERVALS = ["15min"]`) |
| subscriptions counted | `interval = '1h'` | `interval = '15min'` | the owner's six subscriptions move to `'15min'` |
| other macdx rows (`other_macdx_1h_rows`, attention `other_macdx_1h_rule_rows=n`) | `interval = '1h'` and rule <> v6 id | `interval in ('1h', '15min')` and not (`'15min'` with the v7 id): every 1-hour macdx row (v6, v4, v3 or any id, the v7 id included) and every 15-minute macdx row of another id. **The field names are kept** (the Routine reads them); 5-minute macdx rows (the old 5-minute rule) are not counted, as in v4 / v6 | - |
| go-live | 1792443600000 | pairs 1793009700000 (10:15 UTC), gold 1793008800000 (10:00 UTC) on 2026-10-26 (v7.1) | the deploy record and `indicators.ts:558-562`, `:640-646` (v7.1) |
| `history_files_missing` (pairs) | every missing file of the keys `from_key` .. `k_last` | only the missing files of the keys production's walk would read for the range's first bar (v7.6: CTEs `gkb`, `gneed`, `gmiss`); `guard.files_expected` is unchanged (all keys from `from_key`) | `analyze/price-source.ts:210-226` (stops at 601 bars), `signal-alerts/index.ts:780` (601) |
| RUN `sql` | `pairs.sql v6` / `gold.sql v6` | `pairs.sql v7` / `gold.sql v7` | - |
| no_data_why texts | `no BID/ASK 1hour file ...`, `no XAU/USD 1h row ...` | `15min` | - |
| gold `guard.note` | "... about 1 minute after the close" | "... 1 to 15 minutes after the close" | `indicators.ts:640-646` |

Unchanged (read and confirmed, not copied): the engine (`engine-closes.part`, `engine-rec-v4.part`: rounding, ranks, 600-entry windows, the Pine recursion, the 120-position pane), the decision and `near_edge` (`back1`: only the rule id, intervals and comments differ from `back1-v6.part`), the verdict logic and output (`back2`: only the lines above differ), the gold day-end test (`dayend-gold-v4.part`, it compares with the last judgeable slot), the 21:00 UTC GMO day roll, the closure hours, `early_key_files`, the `missing_files` cap. `decideZoneOnWindow` / `zoneAt` (`_shared/macd-level.ts:199-254`) have no interval in them.

Parts: new `header-pairs-v7`, `header-gold-v7`, `head-v7`, `syms-pairs-v7`, `syms-gold-v7`, `front-pairs-v7`, `front-gold-v7`, `back1-v7`, `guard-pairs-v7`, `guard-gold-v7`, `dayend-pairs-v7`, `back2-v7`; shared (unchanged): `engine-head-v4`, `engine-closes`, `engine-rec-v4`, `dayend-gold-v4`. `bash src/build.sh` writes the four v7 files in addition to the sixteen others; the v3, v4 and v6 files stay byte for byte the same (md5 before and after the build listed in v7.4).

### v7.3 How v7 was tested (2026-10-26, about 10:00 to 10:50 UTC, against the live database, read only)

(The first build, with the go-live then planned, 1793050200000, and the first `history_files_missing`; the md5 / chars below are of that build. The fix round and its tests are v7.6.)

Tools and answers: the session folder `scratchpad/mc7/build/` (not in the repository): `truth.ts` / `truth_gold.ts` (ground truth), `mk.py` (builds the test statements from the shipped `.min.sql` text: `shipped`, `wrap` = the shipped text as a subquery plus a pad column, `win` / `wingmd5` = the shipped text up to `fx2` plus an own final select, `probe` = every judged bar made an expected entry), `fake.py`, `cmpwin.py`, `cmpday.py`, `expmd5.py`, `expprobe.py`, `structcheck.py`; `data/` (the exported files), `raw/` (the answers), `stmts/` (the statements sent).

- **Ground truth = production code.** The 15-minute day files of the five pairs were exported with SELECT (USD_JPY, EUR_JPY, AUD_JPY 76 files each, keys 20260911 .. 20261024; EUR_USD 50, to 20261009; AUD_USD 48, to 20261008; the md5 of each export computed by the server equals the local one). For every bar of the files, Deno ran the worktree's own `live-chart/logic.ts` `fetchLiveQuotes` (with a fetcher that serves the exported bodies by the URL production builds) and `historyRead` at `now` = close + 1 s, then `_shared/macd-level.ts` `decideZoneOnWindow` and `zoneAt`, and `signal-alerts/indicators.ts` `macdhSignals` (its side equalled `decideZoneOnWindow`'s on every bar; `MACDH_RULE_ID` printed `macdx_12_26_9_w600_15min_z95of120_v7`); `near_edge` by brute force (the production decision with the bar's own rounded close moved by -2 and +2 ticks, exact decimal); "judged" = some read at close + 1 s, + 61 s, + 181 s where `gmoIntervalsDue` has `15min` and `isPossiblyClosed` is false. Gold: the stored 15-minute row (three exports: read 09:45:04, 10:25:01, 10:31:01 UTC) through `historyOfBars` at close + 61 s, judged = some minute from + 1 to + 15 min where `twelveCloseDue('15min', ..., 0)` gives that close and `isPossiblyClosed` is false.
- **Every window, bit for bit (pairs).** The shipped text up to `fx2` with an own final select (IEEE bytes of m, signal, top, bottom and the close, the entry side, the band flags, `near_edge`), five weekly ranges 2026-09-20 21:00 .. 2026-10-24 21:00 (`q_md5` = local md5 each time): **9,785 windows** (USD/JPY, EUR/JPY, AUD/JPY 2,357 each, EUR/USD 1,405, AUD/USD 1,309) = the truth's window set, **0 differences** in side, `near_edge`, band, m, signal, top, bottom, close. 156 entries (36 / 37 / 33 / 27 / 23), 16 `near_edge` true (11 of them at entries), band bars 238 / 292 / 261 / 153 / 137. 6.0 to 12.7 s per week of 5 pairs.
- **Every window (gold).** The same export of all 457 windows of the row read 10:31:01 UTC (2026-10-19 21:15 .. 2026-10-26 10:15 opens): md5 of the per-bar string `8ec00ca65d775267a6b27550bb6b0d43` = the truth's on the same row, 9 entries equal, `near_edge` 0 both; 1.8 s. (The first attempt hit a row rewritten between export and run; compared again on the same version.)
- **Shipped text, one GMO day (real files).** Pairs: key 20261023 (Friday; plain run, `sql_md5` 51b57726473264373c55e72da485b79e / 25102 chars = the local text; 1.25 s), 20260928 (Monday: 92 bars from 22:00, no `day_hours_missing`, no day-end warning; 2.14 s), 20261002 (Friday whose files were answered at 20:59: `key_file_answered_before_day_end(cut copy?)=2` for USD/JPY and EUR/USD; 2.21 s), 20260921 (the first day with windows: 69 of 92, `bars_without_600_window=23; history_files_missing=6; history_shorter_than_600_before_day`; 1.52 s). Every `windows`, `band_bars`, `expected_fires`, `day_bars`, the set of LINEs (bar, side), `macd`, `top`/`bottom`, `mark` (relative < 1e-13), `close`, `near_edge`, `mark_dist_ticks` and `why` equal the truth (0 errors). Gold: key 20261022 (plain, `sql_md5` 19de5a330c73441d04791c56b595f6a7 / 22111; 4 BUY entries; `other_macdx_1h_rule_rows=2` = the two v6 1-hour gold mails of that day; 0.41 s), 20261023 (Friday: `last_judgeable_open_utc` 20:30, the 20:45 bar in the row, no day-end warning; 0.47 s). Every expected fire is `not_mailable` `before_go_live` (plus `no_subscription` in the runs made before the subscriptions were switched, about 10:19 to 10:23 UTC).
- **Weekend window, every bar.** Probe copies (every judged bar made an expected entry, `live_ms` 0): gold 2026-10-22 21:00 .. 10-26 21:00, 170 windows: the 24 bars marked `weekend_window` (Friday 20:45 .. 21:45, Sunday 17:00 .. 21:30 opens) are exactly the truth's never-judged bars; pairs 2026-10-08 21:00 .. 10-12 21:00 (660 windows): exactly the Friday 20:45 bar of each pair with data. No real entry fell on a never-judged bar in the data.
- **Fake mail rows** (pairs, key 20261002, `live_ms` 0, both reads of `signal_alerts` and the subscriptions read replaced by VALUES lists; `sql_md5` 7832244c35b97bbe8698005da70bcf9a = local, 38282 chars; 2.18 s): `ok` (2 rows, 2 subscriptions, one row 1 tick above the close), `not_sent` (`failed,sent`), `dup` (3 rows > 1 subscription), `missing`, `ok`, `unchecked` (a mail at 07:05, no such bar), 4 x `not_mailable` `no_subscription`, and `extra` with its four `why` texts (short of the mark, top; short of the mark, bottom; already in the band one bar earlier, with `band_before`; OPPOSITE entry). Counted as other macdx rows: a v6 `'1h'` row (USD/JPY), a `'1h'` row carrying the v7 id (EUR/JPY), a `'15min'` row of another macdx id (AUD/JPY). Ignored: kind `test`, a `'5min'` macdx row, another pair, a bar outside the day, a non-macdx rule, a v6 row before the range. Gold (key 20261023, Twelve Data usage of 2026-10-23 faked at 800; `sql_md5` c89418d7c98886ff8dae3d9a7ff0c95c): `not_mailable` `twelve_daily_cap`, `ok` "mailed although twelve_daily_cap", `extra`, a v6 1-hour gold row counted, a pair's row ignored.
- **Wrong ranges and empty days.** Pairs shifted by 15 minutes (key 20261023 + 15 min): 5 x `BAD_RANGE`, 95 bars, the numbers still computed (the same two AUD/JPY entries). Range in seconds: 5 x `NO_DATA` "no BID/ASK 15min file for key 19700121..19700121", `range_utc` 1970. Saturday key 20261024: pairs 5 x `NO_DATA` "files found but 0 bars"; gold `NO_DATA` "no hour of the range can be judged" (the row has the Friday 21:00 .. 21:45 bars, all in the weekend window). Gold today (key 20261026, row read 10:31): `STALE_ROW`, `judgeable_hours_without_a_bar=42` (10:30 .. 20:45), 1 entry (03:15 SELL, = truth).
- **Structure:** both `.min.sql`: markers once each, ASCII, no `;` outside string literals, start with `with recursive`, one final newline, none of the forbidden words outside string literals (pairs: `copy` inside the literal `key_file_answered_before_day_end(cut copy?)=`, as in v3 to v6); `strip(X.sql) == X.min.sql`.
- **Run time:** one day: pairs 1.25 to 2.21 s, gold 0.13 to 0.47 s (`elapsed_s`).

### v7.4 Files and md5 (2026-10-26, after the fix round of v7.6)

| file | chars | md5 |
|---|---|---|
| `pairs-v7.min.sql` | 25,630 | 831ff95e3a31e5c8933f3160e3f8d7c9 |
| `pairs-v7.sql` | 43,699 | 7cb7de525275fa07015d5cc36d598790 |
| `gold-v7.min.sql` | 22,107 | a5157e0d0e8d4fedafe8df6a7f7d7c4e |
| `gold-v7.sql` | 37,817 | 8c66010f5f87d21e73e40022d1719d44 |

(First build, before v7.6: `pairs-v7.min.sql` 54abe60de5b9f8c13830a1c7f5a2f114 25,098 chars, `gold-v7.min.sql` 170a74c69e817c2905114f5ab56d30e9 22,107.) The v3 files pass `src/v3.md5`; the v4 and v6 files have the md5 they had before the v7 build (`pairs-v4.min.sql` 56e89777eb79839d277afece87d0c3d4, `gold-v4.min.sql` f46d13252c8522715e4c52f785f3fc78, `pairs-v6.min.sql` 061bd8f3a6ef1affd0e444a0d525eb00, `gold-v6.min.sql` ccdaebd6ded40df6240e72c77f342b7e; all sixteen v3 / v4 / v6 / debug files byte for byte as before the fix round).

### v7.5 Not tested / limits

- No v7 mail existed when this was built: `ok` / `missing` / `extra` on REAL v7 mails, the real lag of a 15-minute mail and real `entry_diff_ticks` are not seen yet.
- The go-live constants (v7.1) come from the deploy time, the subscription switch seen between 10:23 and 10:29:36 UTC, the gold row's write times and the read schedule in the code; no sweep log of v31 was read, and the deployed bytes were not compared with commit 19d049a.
- Key 20261026: the v6 part (1-hour bars up to 09:00 UTC) cannot be checked cleanly by the v6 statements any more (v7.1, `no_subscription_row`); not run.
- Production's reach is 12 or 13 days depending on the JST day of the judging moment; the statement always loads 13. In a week with holidays (fewer bars) a window that needs the 13th day could be counted by the statement although production, judging after 15:00 UTC, had only 12 days and refused the read as short (`index.ts:789`). Not seen in the data (a normal week needs 11 days).
- The never-judged window was derived from the code and checked against production's functions on the stored bars; no real Sunday-evening 21:xx pair bar had a window in the data (key 20260914, the only Monday file with Sunday 21:00 bars, precedes the first window).
- Winter time (US daylight time ends 2026-11-01): not tested, as in v6 (section 8.7); the GMO day roll may move to 22:00 UTC. Derived from the code, not run: if it does, key K holds the bars opened K-1 22:00 .. K 21:45 UTC, the bars opened 21:00 .. 21:45 of the range come from key K-1 (loaded, since `from_key` reaches it), so the recount stays right, but `rows_outside_key_day(day roll moved?)` = 8 per pair (4 bars x BID and ASK; v6 had 2) every day, i.e. `CHECK` for every pair every day, until the constants are reviewed (task #358). `isMarketClosed` / `isPossiblyClosed` (`_shared/market-hours.ts:14-43`) do not change with the season, so the closure and `weekend_window` tests stay. Gold does not use the GMO day; whether Twelve Data's Sunday bars move in winter (a Monday-key `judgeable_hours_without_a_bar`) is not known.
- Gold's stored 15-minute row holds about 1,056 bars (counted 2026-10-26), which is about 11 days of 15-minute bars of which a 600-bar window needs the first 600: windows exist only for the bars from the 601st on, about the last 4 to 5 trading days. A gold day older than that, run again later, comes out with `bars_without_600_window` / `unchecked` (v6's 1-hour row reached back about 18 days). The morning run (yesterday's key) is not affected.
- A window across a missing day file (reviewer finding, inherited from v6): the recount joins the bars it has, so where a file the window needs is missing the windows bridge the gap, which production (that would have read the file from GMO) did not. On a one-day range this now always comes with `history_files_missing` (v7.6: a missing file inside the reach is always counted), i.e. `CHECK`; the numbers of such a day are not to be trusted. Seen only on multi-day (BAD_RANGE) runs.
- Run time: one day, pairs 3.95 to 4.07 s (two runs on 2026-10-26 11:44 to 11:46 UTC after v7.6; the first build measured 1.25 to 2.21 s; the guard-only part alone took 2.7 to 3.4 s at the same time, so the database was slower then; not separated further), gold 0.29 s.
- Damaged files (cut, removed, odd values), the "no top / bottom band" `extra` text, `near_edge` true on gold, a revised last close: not re-run for v7 (the guard and verdict parts are v6's apart from the constants above; v4.7 tested them). Gold's stored bars do get revised after the read: the 09:30 bar of 2026-10-26 read 4 s after its close at 09:45:04 had other values in the 10:25:01 read (seen while testing, not measured further).
- `twelve_daily_cap` was tested with a faked usage row only. With 15-minute gold reads the daily Twelve Data count grows faster than with hourly ones; whether 780 is reached was not measured.
- Win rate and profit or loss are not measured by these statements.

### v7.6 Fix round (2026-10-26, about 11:20 to 12:00 UTC): two reviewers' findings, what changed, how it was tested

What changed (only `src/syms-pairs-v7.part`, `src/syms-gold-v7.part`, `src/header-pairs-v7.part`, `src/header-gold-v7.part`, `src/guard-pairs-v7.part`; the field names and the output contract are unchanged):
1. **Go-live** moved to the real switch (v7.1): pairs 1793009700000 (10:15 UTC), gold 1793008800000 (10:00 UTC). With the planned 21:30 the bars of key 20261026 after the switch would have been `before_go_live` (a miss hidden as `not_mailable`), and on key 20261027 the bars opened 21:00 and 21:15 as well.
2. **Key 20261026** is now a v7 day with a v6 part (tables of v7.1 and of the v6 section, headers of `pairs-v7.sql` / `gold-v7.sql`); the earlier warning's claim that the v6 statement would show `missing` was wrong (v7.1 "Key 20261026").
3. **`history_files_missing` (pairs)** counts only the missing files that production's walk would read. `fetchRecentQuotes` (`analyze/price-source.ts:210-226`) reads the day keys newest first and stops as soon as it holds 601 usable bars (`signal-alerts/index.ts:780`), so older keys within the 13 days are never read, and on a pair whose 15-minute chart nobody had open they are never stored either: on 2026-10-26 EUR_USD and AUD_USD had no 15-minute files for keys 20261009/10 .. 20261015 (stored: .. 20261008/09 and 20261016 .. 20261024), which with the first build would have put `history_files_missing=4` (key 20261027) and `=2` (key 20261028) in the attention of both pairs although the windows were complete. New CTEs: `gkb` (usable bars per key up to the range's first bar, `sstat.first_day_ot`), `gneed` (for each expected key, the bars of the newer keys); `gmiss` counts a missing BID/ASK file only where that number is below 601. A missing newer file lowers the count, so an older file is then still counted (errs towards `CHECK`); the forming bar production also holds is not counted (one bar on the cautious side). `guard.files_expected` still counts every key from `from_key`; `guard.missing_files` names the counted ones.

Tests (live database, read only; tools in the session folder `scratchpad/mc7/fix/`, not in the repository):
- **Oracle = production's walk.** `oracle.ts` runs the worktree's `fetchRecentQuotes` (`analyze/price-source.ts`) for the first bar of a key (now = close + 1 s; `oracle_mon.ts`: the Monday first bar 22:00) with a fetcher that serves the exported 15-minute files (EUR_USD, AUD_USD exported again on 2026-10-26 11:3x UTC, keys from 20260925, server md5 = local) and records the keys it asks for. The SQL side ran the shipped text up to `gmiss` (front, `dates`, `gkb`, `gneed`, `gmiss` byte for byte) with an own final select listing every counted file (`q_md5` = local each time). (These guard-only runs used the draft that counted the newer bars up to START_MS; the final text counts up to the range's first bar, which differs by at most the first bar of a Monday key, and was run whole on 20261023 and 20261019 below with the same counts.) Equal on every case: key 20261023 (USD/EUR/AUD JPY none; EUR/USD and AUD/USD 20261010, 12, 13, 14, 15 = 10 files each), 20261019 (Monday: EUR/USD 10 files, AUD/USD 20261009 .. 15 = 12), 20261014 (EUR/USD 8, AUD/USD 10), and two simulations on key 20261023 with USD_JPY files left out of the `files` CTE: 20261012 + 20261013 removed -> 0 counted (the walk stops at 20261014; the first build would count 4), 20261014 removed -> exactly 20261014/ASK and /BID (the walk then reads 20261013 and stops).
- **Shipped text, whole day, against the production truth** (`truth.ts` on the same exports, `cmpday2.py` with the new go-live constants): key 20261023 (`sql_md5` 606dbdccfda5e2773ac1248a2d8b8ec8 = local, 25,796 chars wrapped; 4.07 s) and key 20261019 (Monday, 373fcdfb7483b685d32e18ec3de53d93; 3.95 s): errors 0 on day bars, windows, band bars, expected entries and every LINE value; the entries (AUD/JPY two on 10-23, EUR/JPY 10-18 22:15 BUY and USD/JPY 10-19 14:00 SELL) are `not_mailable` `before_go_live`; `go_live_utc` "2026-10-26 10:15"; EUR/USD and AUD/USD `history_files_missing` 10 / 10 (10-23) and 10 / 12 (10-19) as the oracle.
- **Gold, key 20261026** (the switch day, shipped text, `sql_md5` a78034b3c60c1dd7fc2b335dc6f5e6af = local, 0.29 s, row read 11:46:01 UTC): `go_live_utc` "2026-10-26 10:00", the one entry of the day so far (03:15 SELL) `not_mailable` `before_go_live`, no entry from 10:00 to 11:30, `STALE_ROW` (the day was not over).
- Build: the sixteen v3 / v4 / v6 / debug files byte for byte as before (md5 before and after), `src/v3.md5` OK; structure of the two v7 `.min.sql` as in v7.3 (re-checked).
- Not re-run in this round: the 9,785-window bit comparison and the fake-mail tests of v7.3 (the parts they cover, front / engine / back1 / back2, did not change; `syms` changed only in `live_ms`).

## v6. The band from 95% (2026-10-19, task #362)

The owner, 2026-10-19: 「やっぱりメールの判断を95%に設定して」. signal-alerts v30 mails the v4 rule with the band starting at **95%** of the way from the zero line to the pane's edge instead of 90% (`ZONE_PCT` 95, `ZONE_SHARE` = 95 / 100, the double nearest 0.95), under rule id **`macdx_12_26_9_w600_1h_z95of120_v6`** (`_v5` is not used: it was the id of the 80% cross rule of #359, never put out; docs/OPERATIONS.md 8.121). Nothing else of the rule changes (8.119, 8.122). v30 is put out at a GMO-day boundary like v28 (21:30 to 21:50 UTC on 2026-10-19), so every GMO day belongs to one rule:

| GMO day K = START_MS .. END_MS | rule that judged its bars | files to send |
|---|---|---|
| up to 20261014 (START_MS < 1792011600000) | v3 (signal-alerts v26 / v27) | `pairs.min.sql`, `gold.min.sql` |
| 20261015 to 20261019 (1792011600000 <= START_MS < 1792443600000) | v4 (signal-alerts v28) | `pairs-v4.min.sql`, `gold-v4.min.sql` |
| 20261020 to 20261025 (1792443600000 <= START_MS < 1792962000000) | v6 (signal-alerts v30) | `pairs-v6.min.sql`, `gold-v6.min.sql` (run after 2026-10-26 10:2x UTC they show `no_subscription_row`, v7.1) |
| 20261026 (START_MS = 1792962000000): v31 went live at 10:23:51 UTC in the middle of this day | v6 up to the 1-hour bar opened 09:00 UTC, v7 from the 15-minute bar opened 10:15 (pairs) / 10:00 (gold) | `pairs-v7.min.sql`, `gold-v7.min.sql`; the v6 part: see v7.1 "Key 20261026" |
| 20261027 and later (START_MS >= 1793048400000 = 2026-10-26 21:00:00 UTC) | v7 (signal-alerts v31, 15-minute chart) | `pairs-v7.min.sql`, `gold-v7.min.sql` |

The run of 2026-10-20 00:16 UTC (a Tuesday) checks K = 20261019 and, for the pairs, the Friday K = 20261016: both v4. The run of 2026-10-21 00:16 UTC checks K = 20261020: the first v6 day. **Merging the pull request IS the release:** `.github/workflows/deploy-functions.yml` runs on a push to main that touches `supabase/functions/**` and deploys `signal-alerts` with the others, so the pull request is merged no earlier than 21:30 UTC (docs/OPERATIONS.md 8.122). Merged before 21:00 UTC, v30 would judge the last bars of K = 20261019 (the v4 statement for that day then shows `CHECK` with `other_macdx_1h_rule_rows=n` and the v4 fires v30 did not mail as `missing`); merged between 21:00 and 21:30, the bar opened 20:00 UTC is still fresh and both v28 and v30 can mail it (the duplicate guard `on_conflict=user_id,kind,pair,interval,bar_time,side,rule` in `signal-alerts/index.ts` includes the rule id, so it does not stop the second mail; read from the code, not tested). If v30 goes out later than planned, the go-live constant below and this table move with it (a v4 day sent to v6 shows `CHECK` with `other_macdx_1h_rule_rows=n` and the v6 entries as `not_mailable` `before_go_live`, as in v4.1).

**What differs from v4, and nothing else** (`diff` of the word lists of `pairs-v4.min.sql` and `pairs-v6.min.sql`, and of the gold pair): `0.9::float8` -> `0.95::float8` (8 times: the bands at i and i-1, `near_edge`'s decision, `mk_top` / `mk_bot`), the rule id (3 times: the mail rows read, the rows of another macdx rule id, the `RUN` row), the go-live constant `1792011600000` -> `1792443600000` (5 times in the pairs' instrument table, once in gold's), and `'{{SQLNAME}} v4'` -> `v6` (the `RUN` row's `sql`: `pairs.sql v6` / `gold.sql v6`). The v4 files are unchanged (md5 before and after the rebuild equal), the v3 files too (`src/v3.md5`). Parts: new `header-pairs-v6.part`, `header-gold-v6.part`, `syms-pairs-v6.part`, `syms-gold-v6.part`, `back1-v6.part`, `back2-v6.part`; the engine, front, guard and day-end parts are v4's, shared. The output words, fields and verdicts are v4's (v4.3); `mark` is now 0.95 x top or 0.95 x bottom, and `mark_dist_ticks` is measured from it. The comments of the commented `pairs-v6.sql` / `gold-v6.sql` that come from the shared `engine-rec-v4.part` name `back1-v4.part`; in v6 that is `back1-v6.part` (left as it is so that the v4 files stay byte for byte the same).

**How v6 was tested (2026-10-19, against the live database, read only).** The tools and answers are in the session folder (`scratchpad/z95/`), not in the repository.
- Ground truth: the production TypeScript of the worktree with `ZONE_PCT` 95 (`decideZoneOnWindow`, and `macdhSignals` at each bar's own clock) over the stored 1-hour bars of #353 (8,023 bars; the same as the blind Python of #353 round 2 with its `ZONE_PCT` set to 95, every bar: side, m, top, bottom bit for bit). 110 entries on bars production judges (USD/JPY 28, EUR/JPY 32, AUD/JPY 14, EUR/USD 15, AUD/USD 12, gold 9), none on a weekend-window bar.
- The shipped `pairs-v6.min.sql` text, range 2026-05-26 21:00 .. 2026-10-13 21:00 UTC in one run (`BAD_RANGE` by design, every number still computed; 32.5 s): `sql_md5` 84bb231aab3d90f1bc87c495820ec574 and `sql_chars` 25052 equal the local text. 102 `LINE`s, all `not_mailable` `before_go_live`: 101 are exactly the ground truth's pair entries (bar and side), 0 missing; the 102nd (USD/JPY BUY, bar opened 2026-10-13 08:00 UTC) is after the end of the stored bars and was checked separately with the production TypeScript on the files of the table (BUY, m -0.0903303188053144, the same double as the statement's `macd`).
- The shipped `gold-v6.min.sql` text, range 2026-09-17 20:00 .. 2026-10-13 21:00 UTC, on the row as stored now (read 2026-10-19 14:01 UTC; 1.2 s): `sql_md5` cdbe2ead60a0d5902dff936c156501af, `sql_chars` 22058, equal. 7 `LINE`s, exactly the ground truth's gold entries from the first bar the row now has a 600-bar window for; the ground truth's 2 earlier entries (2026-09-18 08:00 SELL, 2026-09-23 13:00 BUY) fall in the 125 bars without a window (the row has slid since the stored copy; `bars_without_600_window=125`).
- Not re-tested for v6 (the text is v4's apart from the constants above, and v4.7 tested them): the verdict words on fake mail rows, the damaged files, `NO_DATA` / `STALE_ROW`, `near_edge` by brute force (its constant is changed with the others), the run time of one day.

## v4. The new mail rule (2026-10-14, task #357)

### v4.1 Which files for which GMO day

The owner changed the 1-hour MACD mail ("MACD の山・谷", docs/OPERATIONS.md 8.119): v3 (cross of the blue and the orange line, and MACD beyond 0.8 x the usual hourly move) is replaced by v4 (signal-alerts v28). v28 is deployed at a GMO-day boundary, about 21:30 to 21:50 UTC on 2026-10-14. A bar is judged by the rule that was live when it closed, so a GMO day (21:00 UTC to 21:00 UTC) belongs wholly to one rule:

| GMO day K = START_MS .. END_MS | rule that judged its bars | files to send |
|---|---|---|
| up to 20261014 (START_MS <= 1791925200000, last bar opened 2026-10-14 20:00 UTC) | v3 (signal-alerts v26 / v27) | `pairs.min.sql`, `gold.min.sql` |
| 20261015 to 20261019 (START_MS >= 1792011600000 = 2026-10-14 21:00:00 UTC; from 20261020 v6, see the v6 section) | v4 (signal-alerts v28) | `pairs-v4.min.sql`, `gold-v4.min.sql` |

The run of 2026-10-15 00:16 UTC checks K = 20261014 (START_MS 1791925200000, END_MS 1792011600000): the v3 files. The run of 2026-10-16 00:16 UTC checks K = 20261015 (START_MS 1792011600000, END_MS 1792098000000): the v4 files. Choose by START_MS: `START_MS < 1792011600000` -> v3 files, `1792011600000 <= START_MS < 1792443600000` -> v4 files, `START_MS >= 1792443600000` -> v6 files (from K = 20261020; the table of the v6 section, which replaces the one above for those days). Sending the v4 statement for a v3 day (or the other way round) gives `CHECK` with `other_macdx_1h_rule_rows=n` (the mails of the other rule are in the range). The v4 statement on a v3 day also shows every v4 entry before the constant as `not_mailable` `before_go_live`: measured on K = 20261013 (section v4.7, "v4 statement on a v3-era day"). The v3 statement on a v4 day would show the v3 rule's fires as `missing` (v3's go-live constants are in the past and no v3 mail exists after the switch): not run, it follows from the v3 text.

### v4.2 The rule that is recounted (rule id `macdx_12_26_9_w600_1h_z90of120_v4`)

Contract: docs/OPERATIONS.md 8.119 and the code `supabase/functions/_shared/macd-level.ts` (`zoneAt`, `zoneEntryAt`, `decideZoneOnWindow`) and `signal-alerts/indicators.ts` (`macdhSignals`). At a closed 1-hour bar i, on the 600 closed bars ending at i (an entry is a window entry, not an hour):

- `m` = MACD line (the blue line, EMA 12 - EMA 26), `s` = signal line (the orange line, EMA 9 of `m`), `h` = `m - s` (the bars) of those 600 closes, Pine EMAs, unrounded: the v3 recursion, unchanged (same order of double operations as the TypeScript).
- `T(i)` = the highest of 0 and of `m`, `s`, `h` over the 120 positions i-119 .. i (360 values; inside the 600-bar window these are positions 480 .. 599); `B(i)` = the lowest of the same 360 values and 0 (the edges of the chart's MACD pane, without the 8% margin the chart draws).
- Top band at i: `T(i) > 0` and `m[i] >= 0.9 x T(i)`; bottom band: `B(i) < 0` and `m[i] <= 0.9 x B(i)`. 0.9 is the double nearest 0.9 (`0.9::float8`, `ZONE_SHARE = 90 / 100`), the product is held against as it comes, nothing is rounded; only `m` comes into a band, `s` and `h` only set the edges.
- The bar before (i-1) is read from the SAME 600-bar computation, on the 120 positions i-120 .. i-1 (positions 479 .. 598), with `m[i-1]`.
- **SELL** = in the top band at i and not at i-1; **BUY** = in the bottom band at i and not at i-1. A bar that stays in a band mails nothing more; going out of the band and in again mails again (no gap).
- Everything else is as in v3: freshness, the weekend window (bars whose close falls in Friday >= 21:00, Saturday, Sunday < 22:00 UTC are never judged), the 5 pairs from the GMO day files and gold from the stored Twelve Data row, `signal_alerts` rows with `kind 'signal'`, `interval '1h'` and the v4 rule id, subscriptions with rule `macdx` and interval `1h`.

### v4.3 What changed in the statements and in the answer

Same layout: ONE `WITH ... SELECT`, the markers `{{START_MS}}` and `{{END_MS}}` once each, ASCII, no `;` outside string literals, starts with `with recursive`, ends with one newline, none of the forbidden words outside string literals (`src/test`-style screen of the Routine: insert update delete drop create alter truncate grant revoke copy call set do execute merge into user_id event_id email vault cron auth, pg_ lo_ dblink http net.). The verdict words are the same as in v3: `RUN` row `info`; `SUMMARY` `OK` / `CHECK` / `NO_DATA` / `BAD_RANGE` / `STALE_ROW`; `LINE` `ok` / `missing` / `extra` / `not_mailable` / `not_sent` / `dup` / `unchecked`.

| where | v3 | v4 |
|---|---|---|
| `RUN` | `sql` `pairs.sql v3` / `gold.sql v3`, `rule` the v3 id, `go_live_utc` `2026-10-12 16:00` (pairs) / `2026-10-13 05:00` (gold) | `sql` `pairs.sql v4` / `gold.sql v4`, `rule` `macdx_12_26_9_w600_1h_z90of120_v4`, `go_live_utc` `2026-10-14 21:00` for all six; `sql_md5` / `sql_chars` exactly as in v3 (md5 and length of the text the database received) |
| `SUMMARY` | `crosses` (bars with a cross), `expected_fires` | `crosses` is **removed** (no cross any more); **`band_bars`** = bars of the judged windows whose blue line is in a band (top or bottom) at that bar, entries or not; `expected_fires` = the recount's entries (SELL / BUY), whether production could mail them or not |
| `SUMMARY.guard.other_macdx_1h_rows`, attention `other_macdx_1h_rule_rows=n` | mails of another macdx 1h rule id in the range | the same test, now "any macdx 1h rule id except the v4 one": **also the v3 id**, so a v3 mail in a v4 range (or a v4 mail in a v3 range) is visible |
| `LINE` data | `macd`, `signal`, `usual_move`, `level`, `cross_edge_ticks`, `level_edge_ticks`, `near_edge` | `usual_move`, `level`, `cross_edge_ticks`, `level_edge_ticks` are **gone**; new: `top` (SELL lines: T(i)) or `bottom` (BUY lines: B(i)), `mark` (0.9 x top, 0.9 x bottom: where the band starts), `mark_dist_ticks`, `band_before` (only when true), `near_edge` (exact, below); kept: `macd`, `signal`, `close`, `entry`, `entry_diff_ticks`, `mail_rows`, `mail_status`, `lag_min_s`, `lag_max_s`, `why` |
| `LINE.why` of an `extra` line | `recount has the OPPOSITE cross`, `... has this cross but macd does not reach the level`, `... has no cross at this bar` | `recount has the OPPOSITE entry (SELL|BUY)`; `recount: the blue line is in the top|bottom band here but was already in it one bar earlier (no new entry)`; `recount has no top|bottom band here (no value above|below zero in the 120 bars of the pane)`; `recount: the blue line is not in the top|bottom band here (macd short of the mark)` |
| gold `last_day_bar_not_at_day_end` | compares the day's last bar with `END_MS - 1 h` (a Saturday-morning row ends with the Friday 19:00 bar: false warning, review finding F1) | compares it with the last bar production could judge (`last_judgeable_open_utc` of the gold guard): fixed (v4.5). The pairs keep the v3 test (their Friday file does hold the 20:00 bar) |

`mark_dist_ticks` = how far the blue line is inside the band's start, in ticks (1 tick = 0.001 for ...JPY pairs, 0.00001 for the other pairs, 0.01 for gold): `(macd - mark) / tick` for a SELL, `(mark - macd) / tick` for a BUY. For an entry it is >= 0 (0.2 means the line is 0.2 ticks past the mark: a knife edge; AUD/USD BUY 2026-10-12 23:00 had 0.2); for an `extra` line it is negative (the line is that far short of the mark). `band_before` = true says the recount has the line in the band one bar earlier too (that is why there is no new entry).

Numbers are `float8` printed with 15 significant digits, exactly as in section 3: compare numerically (relative 1e-9 is far more than enough; measured at most 2.3e-15 in the day runs below).

### v4.4 The engine and the go-live constant

The v4 engine is the v3 recursion with other columns (parts `engine-rec-v4.part`, `back1-v4.part`): per judged bar the recursion over its 600 closes carries, besides EMA 12 / EMA 26 / `m` / `s`, the running maximum `ta` and minimum `tb` of {0, `m`, `s`, `h`} from position 480 on (the edges at bar i, T and B), the same over positions 479 .. 598 frozen after 598 (`tp`, `bp`: the edges at bar i-1), `m` at position 598 (`mp`), and the state one step before the last (`e12_p`, `e26_p`, `sg_p`, `ta_p`, `tb_p`, used by `near_edge`). The last row (position 599) gives the decision: `in_top = tn > 0 and m >= 0.9::float8 * tn`, `in_bot` likewise, `p_top` / `p_bot` the same on (`tp`, `bp`, `mp`), `SELL = in_top and not p_top`, `BUY = in_bot and not p_bot`.

**Go-live constant `live_ms = 1792011600000`** (2026-10-14 21:00:00 UTC; in `syms-pairs-v4.part` and `syms-gold-v4.part`, the same for all six instruments). Bars that OPEN at or after it are judged by v28; bars that opened earlier are marked `before_go_live` (an entry the recount shows there is `not_mailable`: v28 did not exist when it closed). Why this instant: the GMO day starts at 21:00 UTC (06:00 JST, summer time); v28 goes out after that day change (21:30 to 21:50 UTC), so the last v27 judgement is the bar that opened 20:00 UTC (closed 21:00, judged by the sweep at 21:00 to 21:05) and the first v28 judgement is the bar that opened 21:00 (closed 22:00, judged at 22:00 to 22:05 for the pairs and from 22:01 for gold). The day is thereby split cleanly in two (v4.1). If v28 goes out later than 22:00 UTC the 21:00 bar would still be judged by v27, with a mail of the v3 id: the v4 run of K = 20261015 then shows `other_macdx_1h_rule_rows` and possibly `missing`; if it goes out earlier than 21:00, the 20:00 bar could carry a v4 mail in the v3 day (`other_macdx_1h_rule_rows` in the v3 run). Check the deploy time against the constant when the first v4 day is read.

### v4.5 `near_edge` (exact) and the gold Saturday fix

`near_edge` keeps its meaning and is now exact instead of a slope estimate: **moving the bar's own final close by 2 ticks (up or down) would change the entry decision at that bar** (SELL / BUY / none). Production read the live file 2 to 6 s after the close and the table holds the final one, so a revised last close could add or remove an entry. Only the last step of the recursion depends on that close, so the statement evaluates that step again from the state one row earlier (`e12_p`, `e26_p`, `sg_p`, the edge extremes of positions 480 .. 598) for the close moved by -2 and +2 ticks (the moved close is the rounded price 2 ticks away: exact decimal arithmetic, then the nearest double, like every rounded close), with the same double operations as the recursion, and compares the decision with the unmoved one. Bar i-1 does not depend on the last close. The decision is monotone in the last close (the top-band test can only turn true as the close rises, the bottom-band test only as it falls; the two cannot hold together; every term of T, `m - 0.9 s`, `m - 0.9 h` and `m - 0.9 T(i-1)` grows with the close), so the two end points tell whether any move inside +-2 ticks changes it. `near_edge` is on every `LINE` that has a window (entries and mails alike); read it first on a `missing` or `extra` line.

**Gold, Saturday morning (finding F1, fixed in v4 only).** The sweep stops at the weekend window, so on a Saturday the stored gold row ends with the Friday 19:00 bar: the 20:00 bar closes at Friday 21:00 (weekend window), is never judged, and is not in the row. v3 compared the day's last bar with `END_MS - 1 h` and answered `CHECK last_day_bar_not_at_day_end` for such a day. v4 compares it with the last judgeable bar of the range (`last_judgeable_open_utc`): `OK` when the row reaches it (a row read later that does hold the 20:00 bar is fine too). A Saturday KEY (K the Saturday, range Friday 21:00 to Saturday 21:00) is `NO_DATA` as before, without the false attention text.

**`twelve_daily_cap` looks at the day's last usage count only (finding S4, kept as it is).** `extra_reasons` joins `public.twelve_data_usage` on the UTC date the bar closed and tests `used >= 780` of that row, which is the day's count at its last update (the table holds one row per day: `day`, `used`, `updated_at`). The sweep stops reading Twelve Data when the count reaches 780, so a fire BEFORE that moment could have been mailed, but the statement marks every fire of that UTC day `not_mailable` with `twelve_daily_cap`. A `not_mailable` line with this reason hides a possible miss on a day with a high count: read the bar's time against the day's count (`used` was at most 170 in the 12 days up to 2026-10-14, so the cap has not been near in practice). Not changed.

### v4.6 Parts, rebuild

`bash src/build.sh` rebuilds the eight v3 files (and `src/v3.md5` proves them byte for byte equal to what they were when v3 went live; the build stops with a non-zero exit if one differs) and the four v4 files. The v3 engine part was split into `engine-head.part` (a comment), `engine-closes.part` (rounding, ranks, the judged bars), `engine-rec.part` (v3 recursion and decision) and the instrument tables `syms-*.part` were cut out of `front-*.part`; the concatenation is the same text. New v4 parts: `header-pairs-v4.part`, `header-gold-v4.part`, `syms-pairs-v4.part`, `syms-gold-v4.part`, `engine-head-v4.part`, `engine-rec-v4.part`, `back1-v4.part` (bands, entry, `near_edge`, mails), `dayend-pairs-v4.part`, `dayend-gold-v4.part` (the day-end test), `back2-v4.part` (comparison, verdicts, output); shared with v3: `head`, `engine-closes`, `front-pairs`, `front-gold`, `guard-pairs`, `guard-gold`. A change to a shared part changes v3 too: the build then fails on `v3.md5` unless that is updated on purpose. Section 10 lists every constant with its part.

### v4.7 How v4 was tested (2026-10-14, against the live database, read only)

The test tools (Python and Deno scripts that build the test statements from the part files, compare the answers with the ground truth, and do the brute-force references) are NOT in the repository, like those of v3; they and the saved answers are in the session folders (`scratchpad/morning/v4/b1/test`, `scratchpad/morning/v4/b2/test`). Truth used: (1) the production TypeScript of signal-alerts v28 (`_shared/macd-level.ts` `decideZoneOnWindow`, branch `work/macdz`, not merged when these tests ran) run bar by bar over the stored bars (8,023 bars, 125 entries: USD/JPY 36, EUR/JPY 36, AUD/JPY 16, EUR/USD 15, AUD/USD 14, gold 8; 124 of them on bars production judges and 1 on a weekend-window bar); (2) a blind Python recount of the same bars (bit-identical to the TypeScript); (3) own Python references (full 600-bar recomputation, brute-force `near_edge`). Pairs data end at the bar that opened 2026-10-12 20:00 UTC, gold at 2026-10-13 16:00; the database has newer days (extended by hand from the stored files for key 20261013, own reference only). Gold is the LATEST stored row, the ground-truth file is the 2026-10-13 17:01 read: gold is compared on the bars both have (447 of 449 in the file; the row has 4 newer bars and has dropped the 2 oldest).

**The text that ran was proven to be the file.** Each statement was sent either as the real `.min.sql` text with the two markers replaced (then the `RUN` row's `sql_md5` / `sql_chars` equal the md5 and length of the file text, final newline included: the tool keeps the trailing newline) or wrapped as `select (select jsonb_agg(to_jsonb(q)) from (<statement>) q) as rows_, md5(<the same expression>) as q_md5, repeat('#', 110000) as pad` (the pad makes the tool save the answer to a file); the server's `q_md5` equalled the md5 of the local wrapped text in every case listed here. Modified copies (fake mails, damaged files) replace only the table reads, each replacement asserted to happen exactly the expected number of times.

| test | result |
|---|---|
| **Engine, every judged bar.** Exports of m, s, h, T, B, T(i-1), B(i-1), m(i-1), the four band flags and the entry side as hex doubles, made from the SAME part files (their text up to `fx2` asserted byte-identical to the shipped file); 3 pair ranges 2026-05-26 .. 2026-10-13 and gold | 8,021 bars with ground truth (USD/JPY 2,353, EUR/JPY 2,305, AUD/JPY 972, EUR/USD 972, AUD/USD 972, gold 447): SQL = production TypeScript = blind Python = own reference, bit for bit, 0 differences in any of the 11 fields; entries 125 = 125 |
| **`near_edge`** | The shipped text (K = 2 ticks) equals the brute force with the PRODUCTION TypeScript (`decideZoneOnWindow` on the closes with the last close moved by -K and +K ticks) in all 8,141 bars (the 8,021 plus the 120 pair bars of key 20261013), 0 differences. Flags true at K = 2: 7 bars (4 at entry bars: 3 SELL, 1 BUY; 3 at non-entry bars). Copies of the shipped `ne` text with only the constant changed to 5 / 20 / 100 ticks: 15 / 46 / 258 bars true (K = 100: 74 at entry bars [35 BUY, 39 SELL], 184 at non-entry bars), again 0 differences in any flag of any instrument (pairs and gold). The closed form at the unmoved close equals the recursion in every bit of m, s, T, B and in the decision, in all bars |
| **Shipped statements on wide ranges** (`BAD_RANGE` by design, every number is still computed) | pairs 2026-05-26 21:00 .. 2026-10-13 21:00 in three runs (7.0 s, 13.1 s, 8.5 s) and gold 2026-09-17 20:00 .. 2026-10-13 21:00 (1.5 s): every `LINE` is an entry of the ground truth and every ground-truth entry is a `LINE` (117 pair entries + 8 gold entries); 3 more pair entries after the end of the ground-truth data (key 20261013, AUD/USD BUY 2026-10-12 23:00) agree with the own reference; macd, top|bottom and mark equal to the TypeScript doubles within 4.7e-15 relative, close, weekend / go-live reasons, `mark_dist_ticks` and `near_edge` equal |
| **One-day runs, pairs** (real files, the shipped text, 33 GMO days: 20260527 20260529 20260605 20260618 20260702 20260810 20260817 20260818 20260819 20260821 20260824 20260825 20260826 20260828 20260831 20260902 20260903 20260910 20260914 20260915 20260918 20260923 20260925 20260928 20260930 20261001 20261002 20261005 20261006 20261009 20261010 20261013 20261014) | 7 Mondays, 8 Fridays, 1 Saturday key (20261010: 5 x `NO_DATA`), the first day with data (20260527), today's key 20261014 (not over yet: 5 x `NO_DATA`), 29 days with at least one entry. 75 entries seen: the set of entries per instrument, `windows`, `band_bars`, `expected_fires`, macd, signal, top|bottom, mark (relative 1e-13), close, `mark_dist_ticks`, `near_edge` and the weekend / go-live reasons equal the references on every bar the references have (72 entries also checked against the TypeScript AND the blind Python; the other 3 are key 20261013, own reference). 0 differences. `elapsed_s` 0.15 to 0.79 (0.35 s with few files); answers 5.1 to 6.5 KB |
| **One-day runs, gold** (the stored row as it is now, the shipped text, 7 GMO days: 20260917 20260918 20260928 20260930 20261007 20261009 20261010) | 20260917: no bar has a 600-bar window in today's row (it dropped its oldest bars): `CHECK bars_without_600_window=24; history_shorter_than_600_before_day`, 0 windows; 20260918 (Friday): 21 of 24 windows, `CHECK bars_without_600_window=3; history_shorter_than_600_before_day`, `last_judgeable_open_utc` 19:00, 1 entry; 20260928 (Monday, 1 entry), 20260930 (2 entries), 20261007 (1 entry), 20261009 (Friday, 1 entry): `OK`, 24 windows; 20261010 (Saturday key): `NO_DATA` "no hour of the range can be judged ...", `attention` null (v3 added `last_day_bar_not_at_day_end` here). The 5 keys with entries (6 entries): set of entries, `windows`, `band_bars`, `expected_fires`, macd, signal, top|bottom, mark (<= 3.1e-15 relative), close, `mark_dist_ticks`, `near_edge` equal the TypeScript and the blind Python on every bar both have; 0.09 to 0.21 s, answers 1.5 to 2.0 KB. The gold ground truth has only 27 GMO keys with a bar and about 19 weekdays with full windows, so the brief's 25 distinct gold days cannot be reached; the wide gold run above covers all 8 gold entries (7 days) |
| **Fake mail rows**, pairs (key 20261001, 2 recipients): the table reads replaced by VALUES lists, go-live of four pairs set to 0 | all verdict words produced and right: `ok` (2 rows, 2 subscriptions, entry 1 tick above the close), `not_sent` (rows `failed,sent`, entry 2 ticks below), `dup` (3 rows, 1 subscription), `missing`, `unchecked` (a mail at 04:30: no bar), `not_mailable` (`before_go_live;no_subscription`), `extra` in its four `why` variants (OPPOSITE entry; in the band here but already one bar earlier; short of the mark in the bottom band; short of the mark in the top band). Rows that must be ignored are ignored (another pair, kind `test`, interval `5min`, a bar outside the day, another rule family). Two v3-rule rows are counted in `other_macdx_1h_rule_rows` (USD/JPY 1, EUR/JPY 1), not as mails. SUMMARY: `CHECK` with `extra=3; entry_differs=4; other_macdx_1h_rule_rows=1` (USD/JPY), `unchecked=1; not_sent_rows=1; entry_differs=1; other_macdx_1h_rule_rows=1` (EUR/JPY), `dup=1`, `missing=1; extra=1; entry_differs=1`, `no_subscription_row`. 0.83 s |
| **Fake rows**, gold (key 20260930; the Twelve Data usage of 2026-09-30 faked at 800) | `not_mailable` `twelve_daily_cap` (no mail), `ok` with `why` "mailed although twelve_daily_cap", `extra` (BUY short of the bottom mark); a pair's mail in the same table is ignored. 0.16 s |
| **The reason `no top band` / `no bottom band`** (no real bar produces it) | made-up files (USD/JPY declining, EUR/JPY rising for 40 days) and four fake mails: the two texts "recount has no top band here (no value above zero in the 120 bars of the pane)" and "... no bottom band ..." plus two "already one bar earlier" (statement md5 504d4b33.., 1.04 s); m, s, T, B, marks, flags and close equal the own reference in 24 of 24 bars |
| **Damaged / odd data** (key 20261009; the `files` read replaced by a subquery that cuts or removes files) | USD/JPY both sides cut to 10 bars: `CHECK last_day_bar_not_at_day_end`; EUR/JPY ASK cut to 20 bars: `CHECK last_day_bar_not_at_day_end; bid_ask_files_or_bars_differ; merge_dropped=4`; AUD/JPY BID file removed: `NO_DATA`; EUR/USD files of 20261008 removed: `CHECK history_files_missing=2`; AUD/USD bars 10..12 removed: `CHECK day_hours_missing=3`. Odd values (a zero BID close, a text close, a row without `high`, a doubled open time in USD/JPY): `CHECK unparsable_rows=2; merge_dropped=2; duplicate_bars=1; day_hours_missing=2; bid_ask_files_or_bars_differ`; a BID close of `0` is kept like production's `mergeSides` keeps it (a half-price bar; only a zero MID is flagged by `bad_mantissas`, see v3 section 0). 0.69 s and 0.73 s |
| **Wrong ranges** | range shifted by one hour (key 20261009 + 1 h): 5 x `BAD_RANGE` with the numbers still computed (23 windows; the four real entries of that Friday appear as lines); range in SECONDS (1791493200 .. 1791579600): 5 x `NO_DATA`, `range_utc` in 1970, 0.08 s; a day before the data (20260520): 3 x `NO_DATA`, USD/JPY and EUR/JPY `CHECK bars_without_600_window=24; history_files_missing=...; history_shorter_than_600_before_day` (windows 0) |
| **Gold edge cases** | Saturday-cut row (key 20261009 with the stored row cut like a Saturday 00:01 read: bars before 2026-10-09 20:00 only): `OK`, `attention` null, `day_bars` 23, last bar 19:00 = `last_judgeable_open_utc` (the F1 fix); today's key 20261014 (real file text, the row ends 2026-10-14 04:00): `STALE_ROW`, `attention` "last_day_bar_not_at_day_end; judgeable_hours_without_a_bar=16", 0.10 s |
| **Real files, md5** | the real `pairs-v4.min.sql` text for key 20261013 (25,044 chars with the markers replaced): `sql_md5` 3d1f3228686b4965ca58add3aa6b060f and `sql_chars` 25044 equal the md5 and length of the file text; the real `gold-v4.min.sql` text for key 20261014 (22,050 chars): `sql_md5` 07149b38cab063addddbbcc89f326bf3, 22050, equal |
| **v4 statement on a v3-era day** (key 20261013, real mails of the v3 rule in the table) | `LINE`: 3 entries, all `not_mailable` `before_go_live` (a v3 day has no v4 mail); `SUMMARY` `CHECK` with `other_macdx_1h_rule_rows=1` or `=2` for four pairs: the v3 mails are counted, not read as v4 mails |
| **Structure** | each of the four files: markers once, ASCII, no `;` outside string literals, starts with `with recursive`, ends with one newline, none of the forbidden words outside string literals (inside them, the pairs files have one: `copy` in the attention text `key_file_answered_before_day_end(cut copy?)=` of `guard-pairs.part`, in v3 too; the Routine's check removes string literals before it looks for the words, so the files pass it. Corrected 2026-10-15: this row said before that the `.min.sql` files had none inside string literals either); `strip(X.sql) == X.min.sql`; `bash src/build.sh` twice gives the same bytes; the eight v3 files equal `git show origin/main:...` byte for byte (md5s in `src/v3.md5`) |
| **Performance** | one day: pairs 0.15 to 0.83 s (the statement's `elapsed_s`), gold 0.10 to 0.21 s; the three wide pair ranges 7 to 13 s; an answer for a normal pairs day is 5 to 6.5 KB (the brief's limit was about 12 KB), gold 1.7 to 2.0 KB |

**Second, independent check (the lead, 2026-10-14 05:55 to 06:15 UTC, after the build above; the tools and answers are in `scratchpad/morning/v4/lead/`, `LOG.md`).** The build was done by a helper agent; the lead re-checked the main claims without using its tools:

- An own Python recount written from `_shared/pine.ts`, `macd.ts` and `macd-level.ts` (not from the SQL), with `near_edge` by brute force (the whole 600-bar MACD recomputed with the last close moved by -2 and +2 ticks), equals the production TypeScript run (`macdz/r2/ts-run.jsonl`) in every field of all 8,023 bars (side, m, top, bottom, the four band flags, close); 125 entries; `near_edge` true at 7 bars (4 of them entries).
- The shipped text up to `fx2` (byte-identical, the markers replaced) with an own final `select` that hashes, per instrument and bar in time order, the open time, the entry side, `near_edge`, the four band flags and the IEEE bytes (`float8send`) of m, T, B and the close: the md5 equals the md5 of the same string from the own recount for all 7,574 pair bars (2026-05-26 21:00 .. 2026-10-12 21:00, two runs) and for the 444 gold bars the stored row still has windows for (2026-09-18 01:00 .. 2026-10-13 16:00; the row has slid since the helper's run). 0 differences in 8,018 bars, `near_edge` included.
- The real `pairs-v4.min.sql` and `gold-v4.min.sql` texts for key 20261009 (a Friday with 4 pair entries, one of them `near_edge`, and 1 gold entry): `sql_md5` / `sql_chars` equal the local file text (c457b328c9ff7e31fd29c6fbd11a805c / 25,044 and ba676aa08d0d068651aea1a1686b5678 / 22,050); every `SUMMARY` `OK`; `windows`, `band_bars`, `expected_fires` and every `LINE` field (close, macd, top, mark, `mark_dist_ticks`, `near_edge`, `before_go_live`) equal the own recount; gold `last_judgeable_open_utc` 19:00 with the 20:00 bar in the row and no attention text; 0.77 s and 0.17 s.
- Fake mail rows on key 20261001 (the shipped pairs text with only the go-live of four pairs set to 0 and the two table reads replaced by VALUES lists; md5 of the sent text checked): the verdicts and attention texts written down before the run came out exactly: `ok` (with `entry_differs`), `not_sent`, `dup`, `missing`, `not_mailable` (`before_go_live;no_subscription`), `unchecked`, `extra` with three of its four `why` texts (opposite entry; already in the band one bar earlier, with `band_before`; short of the mark, SELL and BUY), a v3-rule row counted in `other_macdx_1h_rule_rows`, and the rows that must be ignored ignored.
- Not re-checked by the lead: the fourth `extra` text ("no top / bottom band", needs made-up files), the damaged-file cases, `NO_DATA` / `BAD_RANGE` / `STALE_ROW` (the guard parts are byte-for-byte the v3 ones, tested in the v3 round) and the run time of wide ranges.

## 0a. What changed in v3 (2026-10-13, 12:30 UTC) and where the files live

- **`RUN` carries `sql_md5` and `sql_chars`**: the md5 and the length of the statement text *as the database received it* (the MCP tool appends a comment after a blank line; `split_part(current_query(), E'\n\n-- source: POST /mcp', 1)` cuts it off). The caller computes the md5 of the text it MEANT to send (the `.min.sql` file with the two markers replaced) and compares. A difference means the text was altered while it was copied into the tool call: the answer is not to be trusted, send it again from the file. Tested on 2026-10-13: pairs and gold, key 20261012, md5 and length equal. The only differences between the verified v2 texts and v3 are the name (`v2` -> `v3`) and these two fields (the v2 files rebuild from the v2 parts byte for byte: md5 `9b800b3a988f2c330dbf5934ced03503` for `pairs.min.sql`, `75aeca6fd5deb89e69e76eb4eebd4a53` for `gold.min.sql`).
- **Where the files live:** `scripts/morning-check/` in the repository (the Routine reads `pairs.min.sql` / `gold.min.sql` from `origin/main`). The session's test tools (`test/`, 2.4 MB: made-up files, Deno and Python replays, the answers of the verifications) were NOT copied to the repository; sections 7 and 9 describe them as they were. `bash src/build.sh` rebuilds the eight deliverables from the parts (section 12).
- **Real mails so far** (the BRIEF of the session said three; the number grows): see `public.signal_alerts` (`rule = 'macdx_12_26_9_w600_1h_k0.8mv_v3'`), never a number written here.

## 0. What changed in v2 (the fix round) and the evidence

Two independent verifiers compared v1 with the production TypeScript and an independent Python (7,574 windows, bit for bit: no unexplained difference on real data). They found three differences that only made-up files can show, three gaps in the warnings, three minor items (9-digit display, a gold Saturday key that answered `OK`, a 70-key `missing_files` list), two suggestions that I took (compare `entry` with the recount's close; do not let a cut file pass silently) and two expectations that cannot be met before key 20261013 is stored (section 8.1: the three-fires range and the sweep-log comparison of the pairs). The statement items were reproduced first (on the OLD statement with made-up files, `test/r2/synth2.py old`) and then fixed. The rule, the engine (Pine recursion, usual move, level) and the comparison logic were NOT changed.

| finding | what v1 did | v2 | evidence (section 7) |
|---|---|---|---|
| (a) a bar whose BID close is 0 | dropped it (`bc > 0 and ac > 0`); production keeps it | no zero guard: a zero mid is kept like production, the rounding no longer fails on `ln(0)`, and the bar is flagged by `bad_mantissas` (so `CHECK`) | made-up files: 18 bars incl. two zero-mid bars, series md5 `60b7985477e7e9df949a32915f45ed10` = production's |
| (b) the same open time twice in ONE file | took the first row of each side | BID: the first row that passes `ask >= bid` in arrival order; ASK: the LAST ASK row (newest key, last row in a file) = `mergeSides` | same test: ranks, open times and rounded closes of production's list |
| (c) a row older than the rows before it | sorted by open time | `seq` = production's arrival order: files in ascending key order, inside a file by (open time, file position); never re-sorted | same test |
| NULL `ok` (a row with a missing field) | dropped silently, `unparsable_rows` stayed 0 | `coalesce(..., false)`: counted in `unparsable_rows` and shown in `attention` | made-up files: `unparsable_rows` 2 |
| ASK-only bars | not in `merge_dropped` | counted in `merge_dropped`; `merge_dropped` and `closure_dropped` are part of `attention` | made-up files: `merge_dropped` 5, `closure_dropped` 4; damaged-file test |
| numbers printed with 9 significant digits (relative error up to 4.6e-9, so the 1e-9 criterion could not be shown from the text) | a formatting step (`fmt`) rounded them | the `fmt` step is gone; `float8` in the JSON = 15 significant digits | 904 printed numbers vs the exact doubles: max relative difference 4.52e-15; gold 10 fires x 5 numbers: 3.87e-15 |
| the mail's `entry` was printed but never compared | - | `close` (the recount's rounded close of the judged bar) and `entry_diff_ticks` on every LINE, `entry_differs` in SUMMARY (and `attention`) | fake-mails test, real mail: `entry_diff_ticks 0` |
| a cut or half-day file was a silent `OK` | - | SUMMARY has `first_bar_utc`, `last_bar_utc`; `attention` gets `last_day_bar_not_at_day_end` and `day_hours_missing=n` | damaged-file test |
| `guard.missing_files` listed up to 70 keys | about 9 to 10 KB for a far key (the verifier's estimate) | the first 3 keys (6 files) plus `... (+N more)` | key 20991231: `... (+64 more)`, about 7 KB in all (estimated from the returned text, not measured) |
| gold, Saturday key: `OK` with one never-judged bar | - | `NO_DATA` ("no hour of the range can be judged by production ...") | gold 20261010 |
| BRIEF lists three real mails | - | there are FOUR (section 8.1); I cannot edit `BRIEF.md` | - |

## 1. Files

| file | what it is | size (chars) |
|---|---|---|
| `pairs.min.sql` / `pairs.sql` | **v3.** The five pairs (USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD): recount of one GMO day and comparison with `public.signal_alerts` (frozen: for GMO days up to key 20261014) | 22,388 / 33,490 |
| `gold.min.sql` / `gold.sql` | **v3.** Gold (XAU/USD): the same for the closed bars of the stored Twelve Data row | 19,378 / 29,172 |
| `pairs-v4.min.sql` / `pairs-v4.sql` | **v4** (rule `macdx_12_26_9_w600_1h_z90of120_v4`): the five pairs, for GMO days from key 20261015 to 20261019 (1792011600000 <= START_MS < 1792443600000) | 25,040 / 39,516 |
| `gold-v4.min.sql` / `gold-v4.sql` | **v4**: gold, same days | 22,046 / 35,537 |
| `pairs-v6.min.sql` / `pairs-v6.sql` | **v6** (rule `macdx_12_26_9_w600_1h_z95of120_v6`): the five pairs, for GMO days from key 20261020 (START_MS >= 1792443600000) | 25,048 / 39,602 |
| `gold-v6.min.sql` / `gold-v6.sql` | **v6**: gold, same days | 22,054 / 35,622 |
| `pairs-v7.min.sql` / `pairs-v7.sql` | **v7** (rule `macdx_12_26_9_w600_15min_z95of120_v7`, the 15-minute chart): the five pairs, for GMO days from key 20261026 (the switch day, v7.1) | 25,630 / 43,699 |
| `gold-v7.min.sql` / `gold-v7.sql` | **v7**: gold, same days | 22,107 / 37,817 |
| `pairs-v8.min.sql` / `pairs-v8.sql`, `gold-v8.min.sql` / `gold-v8.sql` | **v8** (rule `macdx_12_26_9_w600_1h_z95of120_v8`, the 1-hour chart again): for GMO days from key 20261030 to the switch day 20261112 (section v8.1, v9.1) | 25,048 / 39,721, 22,054 / 35,697 |
| `pairs-v9.min.sql` / `pairs-v9.sql`, `gold-v9.min.sql` / `gold-v9.sql` | **v9** (the MACD ride, rule ids `..._ride90to96of120_{in,at,out}_v9`): for GMO days from key 20261112 (the switch day, v9.1) | 42,651 / 63,886, 39,953 / 60,223 |
| `pairs-v9.fn.sql`, `gold-v9.fn.sql` | **v9** as the sources of the functions `mc.pairs_v9` / `mc.gold_v9` (v9.7; installed by `supabase/migrations/20261112130000_morning_check_v9.sql`, generated) | 42,754, 40,053 |
| `pairs-v11.min.sql` / `pairs-v11.sql`, `gold-v11.min.sql` / `gold-v11.sql` | **v11** (the MACD fade on the 1-hour chart, rule `macdx_12_26_9_w600_1h_fade96of120_in_v11`): from the switch day of v40 (v11.1); the go-live constant is a placeholder until the release | 26,762 / 46,097, 23,337 / 40,696 |
| `stocks-v11.min.sql` / `stocks-v11.sql` | **v11**: the shares' rows (rule `stockmacd_12_26_9_w600_1h_fade96of120_in_v4`), checked among themselves, no recount (v11.3) | 6,946 / 11,246 |
| `bench/` (v11) | **v11**: the local test bench (v11.4): `run11.sh`, `sim11.ts` (imports the function's own `fadeCloseEntryAt`, `ridePaidAt`, `isPossiblyClosed`), `check11.py`, `scen11.py`, `teeth11.py`, `schema-v11.sql`; the data from v9's `gen.py` and `gen_gold.py`, unchanged | |
| `bench/` | **v9**: the local test bench (v9.4): `run.sh`, `gen.py`, `gen_gold.py`, `sim.ts` (imports the function's shared code), `check.py`, `fncmp.py`, `scen.py`, `teeth.py`, `schema.sql`; `install.sh` (the test of `src/install-v9.sql`, v9.7) | |
| `debug-closes.min.sql` / `.sql` | the rounded closes the pairs recount used, as compact strings (for a Deno / Python replay) | 7,575 / 13,645 |
| `debug-closes-gold.min.sql` / `.sql` | the same for gold | 5,860 / 11,047 |
| `src/` | the parts the files are built from, `assemble.py`, `build.sh`, `v3.md5` (the md5 of the eight v3 files, checked by every build); **v9**: `mkfn.py` (writes the migration), `pieces.py` and `install-v9.sql` (how the functions get into the database, v9.7) | |
| `test/` | (v3; NOT in the repository, see section 0a and the v4 section v4.7) `x/` (raw inputs and Deno replays for the closes), `r2/` (the fix-round test tools, `final-log.txt` = the log of the final runs, `ref/` = production-side reference outputs) | |

`X.sql` and `X.min.sql` are the same statement: `.min.sql` has the comments, blank lines and indentation removed (use this one for pasting into a tool call; the comments in `.sql` explain every step; `strip(X.sql) == X.min.sql` was checked for all four pairs of files). `pairs`, `gold`: each of the two markers `{{START_MS}}` and `{{END_MS}}` occurs exactly once in both the `.sql` and the `.min.sql` (counted with `grep -o`: 1 and 1 in all four files). In `debug-closes.min.sql` `{{START_MS}}` and `{{END_MS}}` occur once, `{{CHUNK}}` three times and `{{SYMBOL}}` once; in `debug-closes-gold.min.sql` `{{CHUNK}}` three times; the commented `.sql` debug files also name the markers in their header comments: replace ALL occurrences. Nothing else is ever edited. All eight files are ASCII only; each `.min.sql` has no `;` and contains none of the words insert / update / delete / drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge outside quoted strings (checked by a script on 2026-10-13; the commented `.sql` files were not scanned for these words, their comments may contain them).

## 2. How to use it (every morning)

1. **Choose the day.** `X` = today's date in UTC. The GMO day key is `K = X - 1 day` as `YYYYMMDD`. The range is one GMO day, 21:00 UTC to 21:00 UTC:
   `START_MS` = epoch milliseconds of `(X - 2 days) 21:00:00 UTC`, `END_MS = START_MS + 86400000`. A bar belongs to the day when `START_MS <= its OPEN time < END_MS`.
   - Bash: `python3 -I -c "import datetime as d; x=d.datetime.now(d.timezone.utc).date(); s=int(d.datetime(x.year,x.month,x.day,21,tzinfo=d.timezone.utc).timestamp()*1000)-2*86400000; print(s, s+86400000, (x-d.timedelta(days=1)).strftime('%Y%m%d'))"`
   - or SQL (a separate cheap SELECT): `select (extract(epoch from (date_trunc('day', now() at time zone 'utc') - interval '2 days' + interval '21 hours') at time zone 'utc') * 1000)::bigint as start_ms`
   - Both agreed on 2026-10-13: `START_MS 1791752400000, END_MS 1791838800000, K 20261012`. The run of **2026-10-14 00:16 UTC** is `START_MS 1791838800000, END_MS 1791925200000, K 20261013`.
   - Tuesday run = Monday key (23 bars per pair, the first bar opens Sunday 22:00 UTC); Wednesday to Friday runs = 24 bars; Saturday run = Friday key (see limits: the file is not stored yet); the Tuesday run also counts the previous Friday key (X minus 4 days).
   - Give the START_MS and END_MS in MILLISECONDS. In seconds the answer is `NO_DATA` with `range_utc` in 1970 (tested); shifted by an hour it is `BAD_RANGE` (tested).
2. **Choose the version, then send.** `START_MS < 1792011600000` (a GMO day up to key 20261014) -> the v3 files `pairs.min.sql` / `gold.min.sql`; `START_MS >= 1792011600000` (key 20261015 and later) -> the v4 files `pairs-v4.min.sql` / `gold-v4.min.sql` (section v4.1; the v4 answer differs in the fields listed in section v4.3, the verdict words are the same; the run of 2026-10-16 00:16 UTC is the first one that uses the v4 files). **Pairs:** take the pairs file, replace `{{START_MS}}` and `{{END_MS}}` by the two numbers (plain text substitution), send it as `query` to `execute_sql`. **Gold:** the same with the gold file. Two calls; inside the database a day takes about 0.6 s (pairs) and 0.15 s (gold) (section 7). An answer is about 7 to 9 KB for a pairs day and 1.5 to 3 KB for gold (counted from the returned texts; the tool printed them inline).
3. **Read the answer in this order:** the `RUN` row (right range? how long?), the `SUMMARY` rows (one per instrument: verdict `OK` or what is wrong), then the `LINE` rows (one per expected fire and per mail).
4. Report only what the rows say. A day with no expected fire and no mail is a normal `OK` day, not a failure. `OK` can coexist with `not_mailable` lines (section 4). Do not call a `near_edge` line a defect without saying so (section 5). `CHECK`, `NO_DATA`, `STALE_ROW` and `BAD_RANGE` are the words that need a human look.
5. For the author of the Routine prompt: the two statements of a version are plain text of 22.4k and 19.4k characters (v3) or 25.0k and 22.0k characters (v4) (one `execute_sql` call each accepted them, many times), so they can be kept in the repository and read at run time, or pasted into the prompt. They must not be edited by the Routine. The prompt should name the verdict meanings of section 4 and the limits of section 8 (especially: Saturday-morning pairs = `NO_DATA` is expected; if the 2026-10-14 answer is `NO_DATA` the report must say "not checked", not "all fine"; gold is the latest row; win rate and profit or loss are not measured). The sweep log `net._http_response` is NOT used by these statements; it keeps only about 6 hours, so at 00:16 UTC it could support only the last two or three bars of the day (open 18:00, 19:00, 20:00) and the prompt should not promise a whole-day comparison with it.

## 3. Output contract (the same columns for pairs and gold)

Columns: `row_type, instrument, bar_open_utc, side, verdict, data`. `data` is a JSON object. Rows come in this order: `RUN`, then `SUMMARY` (pairs: USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD; gold: XAU/USD), then `LINE` sorted by bar open time and instrument. `bar_open_utc` is `YYYY-MM-DD HH24:MI` in UTC (the bar's OPEN; the bar closes one hour later). In `LINE` rows keys whose value is null are left out.

**Numbers are `float8` printed with 15 significant digits** (PostgreSQL 17.6, `extra_float_digits = 0`): compare them NUMERICALLY (relative difference <= 1e-9 is far more than enough; measured 4.5e-15), not as text. A text such as `0.109138900047242` is the double rounded to 15 digits; it is not guaranteed to be the shortest text that reads back as the same double.

Example, key 20261012 (shortened; the real `SUMMARY` rows also carry the `guard` object and all keys; real output of 2026-10-13 10:53 UTC):

```
RUN      -        -                -     info  {"sql":"pairs.sql v2","rule":"macdx_12_26_9_w600_1h_k0.8mv_v3","keys":"20261012..20261012","range_utc":"2026-10-11 21:00 .. 2026-10-12 21:00","range_is_one_gmo_day":true,"db_now_utc":"2026-10-13 10:53:39","go_live_utc":"2026-10-12 16:00","lines":4,"elapsed_s":0.63}
SUMMARY  USD/JPY  -                -     OK    {"history_bars":691,"day_bars":23,"first_bar_utc":"2026-10-11 22:00","last_bar_utc":"2026-10-12 20:00","windows":23,"bad_mantissas":0,"crosses":3,"expected_fires":1,"not_mailable":0,"mail_rows":1,"mail_signals":1,"matched":1,"missing":0,"extra":0,"unchecked":0,"not_sent_rows":0,"duplicates":0,"entry_differs":0,"lag_min_s":3.117,"lag_max_s":3.117,"attention":null,"no_data_why":null,"guard":{...}}
SUMMARY  AUD/JPY  -                -     OK    {"day_bars":23,"windows":23,"crosses":1,"expected_fires":1,"not_mailable":1,"not_mailable_why":"before_go_live:1","mail_rows":0,"matched":0,"missing":0,"attention":null,...}
LINE     AUD/JPY  2026-10-11 23:00  SELL  not_mailable  {"close":110.478,"macd":0.106635246245261,"signal":0.113584831640027,"usual_move":0.0832671118530892,"level":0.0666136894824714,"cross_edge_ticks":108.9,"level_edge_ticks":493.5,"near_edge":false,"why":"before_go_live"}
LINE     USD/JPY  2026-10-12 20:00  SELL  ok            {"mail_rows":1,"mail_status":"sent","lag_min_s":3.117,"lag_max_s":3.117,"entry":158.612,"close":158.612,"entry_diff_ticks":0,"macd":0.109138900047242,"signal":0.109643884454316,"usual_move":0.110437395659433,"level":0.0883499165275464,"cross_edge_ticks":7.9,"level_edge_ticks":256.3,"near_edge":false}
```

### RUN (1 row, verdict `info`)
`sql` (`pairs.sql v2` / `gold.sql v2`), `rule`, `keys` (`K..K`; a range over two GMO days shows `K1..K2`), `range_utc`, `range_is_one_gmo_day` (must be `true`), `db_now_utc`, `go_live_utc` (first bar open the rule was live for: pairs `2026-10-12 16:00`, gold `2026-10-13 05:00`), `lines` (number of LINE rows), `elapsed_s` (seconds inside the statement).

### SUMMARY (one per instrument)
`verdict`:

| verdict | meaning |
|---|---|
| `OK` | the data was there and nothing needs a look (`attention` is null). `not_mailable` lines may still exist (before go-live, weekend window, ...) |
| `CHECK` | the recount was made, but `attention` lists what to look at (below) |
| `NO_DATA` | nothing could be recounted: no BID or no ASK 1-hour file for the key in `public.gmo_kline_files`, or the file has 0 bars (a Saturday key, a holiday), or (gold) no stored row, no closed bar in the range, or no hour of the range that production can judge (a Saturday key). `no_data_why` says which. Mails found for the day are still listed as `unchecked` lines. `NO_DATA` wins over `BAD_RANGE` |
| `BAD_RANGE` | the range is not exactly one GMO day (24 h starting 21:00 UTC); the numbers are still computed, but fix `START_MS` / `END_MS` first |
| `STALE_ROW` | gold only: the stored row ends before the last bar production could judge in the range, so "no fire" cannot be told from "not read yet" |

`data` keys: `history_bars` (bars of the whole loaded series), `day_bars` (bars of the day), `first_bar_utc`, `last_bar_utc` (open of the day's first and last bar; null when the day has none), `windows` (judged bars that have a full 600-entry window), `bad_mantissas` (closes whose rounding input looked unusual, e.g. a zero mid; must be 0), `crosses`, `expected_fires`, `not_mailable`, `not_mailable_why` (e.g. `weekend_window:1;before_go_live:2`), `mail_rows` (rows in `signal_alerts` for the day), `mail_signals` (distinct pair/side/bar groups), `matched` (= `ok` + `not_sent` + `dup` lines), `missing`, `extra`, `unchecked`, `not_sent_rows` (rows whose status is not `sent`), `duplicates` (lines with more rows than subscriptions), `entry_differs` (lines whose `entry_diff_ticks` is not 0), `lag_min_s`, `lag_max_s` (min and max of `sent_at - closed_at` over the instrument's mail rows, seconds), `attention` (text or null), `no_data_why` (text or null), `guard` (object):

- pairs `guard`: `files_bid`, `files_ask` (files of the key; both must be 1 for a one-day range), `bars_in_files_bid`, `bars_in_files_ask`, `files_loaded` / `files_expected` (the 40-day load: non-Sunday keys x 2), `missing_files` (e.g. `20261013/ASK 20261013/BID`; at most 6 files, then `... (+N more)`), `early_key_files` (non-empty files of the key answered before the GMO day ended = a cut copy), `early_files_all` (same over the 40 days; **2 is normal**: USD_JPY key 20261002 BID and ASK), `bars_before_day` (rank of the day's first bar minus 1), `history_ok` (true when the first judged bar has rank >= 600; false when the day has no bars), `unparsable_rows` (rows whose openTime / open / high / low / close is not a plain number, a missing field included), `rows_outside_day` (rows of the key's files outside the key's GMO day: a moved day roll), `merge_dropped` (distinct BID open times that produced no bar in `mergeSides` because there is no ASK bar for them or every row had ask < bid, plus ASK-only open times), `closure_dropped` (bars dropped because the market was shut), `duplicate_bars` (the number of (side, open time) pairs that occur more than once in the 40-day load; production keeps the first BID and the last ASK of them), `subscriptions`, `other_macdx_1h_rows`.
- gold `guard`: `row_read_utc` (when the stored row was written), `row_bars`, `closed_bars`, `forming_bars_left_out`, `newest_closed_open_utc`, `last_judgeable_open_utc`, `judgeable_hours_without_a_bar`, `non_ascending`, `unparsable_rows`, `bars_before_day`, `history_ok`, `subscriptions`, `other_macdx_1h_rows`, `note`.

`attention` is the texts below joined by `; `:

| text | meaning |
|---|---|
| `missing=n` / `extra=n` / `unchecked=n` | counts of the LINE verdicts (section 4) |
| `not_sent_rows=n` / `dup=n` | rows with a status other than `sent` / lines with more rows than subscriptions |
| `entry_differs=n` | n mails whose `entry` is not the recount's rounded close (section 5: informational, but a human should look) |
| `bad_mantissas=n` | n closes with unusual rounding input (a zero mid, ...); must be 0 |
| `bars_without_600_window=n` | day bars with fewer than 600 entries before them; production judges none of these |
| `last_day_bar_not_at_day_end` | the day's last bar did not open at `END_MS - 1 h` (a cut file, or a day that ends early). Meaningful for a one-day range only |
| `day_hours_missing=n` | n one-hour holes between the day's first and last bar (a cut or damaged file). One-day ranges only: a longer range shows its weekends |
| `bid_ask_files_or_bars_differ`, `key_file_answered_before_day_end(cut copy?)=n`, `history_files_missing=n` (BID/ASK files missing in the 40-day span, the key's own included), `unparsable_rows=n`, `merge_dropped=n`, `closure_dropped=n`, `rows_outside_key_day(day roll moved?)=n`, `duplicate_bars=n`, `history_shorter_than_600_before_day`, `no_subscription_row`, `other_macdx_1h_rule_rows=n` (mails of ANOTHER macdx 1h rule id in the range: a renamed rule would otherwise make every mail look "extra") | the pairs guards |
| gold: `row_not_ascending=n`, `unparsable_rows=n`, `judgeable_hours_without_a_bar=n`, `history_shorter_than_600_before_day`, `no_subscription_row`, `other_macdx_1h_rule_rows=n` | the gold guards |

### LINE (one per expected fire and one per mail group)
`verdict` is one of `ok`, `missing`, `extra`, `not_mailable`, `not_sent`, `dup`, `unchecked` (section 4). `data` keys: `mail_rows`, `mail_status` (the distinct statuses joined, e.g. `sent` or `failed,sent`), `lag_min_s`, `lag_max_s`, `entry` (the mail's entry price), `close` (the recount's rounded close of the judged bar), `entry_diff_ticks` (the entry that is farthest from `close` minus `close`, in ticks; 0 for a normal mail), `macd`, `signal`, `usual_move`, `level` (the numbers of that bar's window; `level = 0.8 x usual_move`), `cross_edge_ticks`, `level_edge_ticks`, `near_edge`, `why`.

## 4. Verdict meanings and suggested wording for the Japanese report

| verdict | what it means | suggested wording (owner report) |
|---|---|---|
| `ok` | the recount expects this fire, a mail group exists, every row has status `sent`, rows <= max(subscriptions, 1) | 「数え直しの合図とメールが一致（◯通・送信済み・遅れ◯秒）」 |
| `missing` | the recount expects the fire, production COULD have mailed it (no reason in `why`), but there is no row | 「数え直しでは合図なのにメールの行が無い（要調査）」 |
| `extra` | a mail group exists but the recount has no fire there. `why`: `recount has the OPPOSITE cross (SELL)`, `recount has this cross but macd does not reach the level`, or `recount has no cross at this bar (side stays UP/DOWN)` | 「メールはあるが、数え直しではその足に合図が無い」 |
| `not_mailable` | the recount expects the fire, but production cannot mail it; `why` gives the reason(s) separated by `;` (below) | 「数え直しでは合図だが、本番は仕組み上メールを出せない（理由）」 |
| `not_sent` | expected fire, rows exist, but at least one row's status is not `sent` (see `mail_status`) | 「メールの行はあるが送信済みでない」 |
| `dup` | expected fire, all rows sent, but more rows than the pair has subscriptions now | 「購読数より行が多い」 |
| `unchecked` | a mail exists but the recount has no window for that bar (the key's files are not in the table yet, or fewer than 600 bars before it), so nothing can be said | 「数え直せなかった（データ未保存）」 |

SUMMARY wording: `NO_DATA` 「その日のデータが無く、数え直していない（確認できていない）」, `CHECK` 「数え直したが要確認の点がある（attention の内容）」, `entry_differs` 「メールの約定目安と数え直しの終値が◯ティックずれている（最後の終値の改定の可能性。near_edge も見る）」.

`not_mailable` reasons: `weekend_window` (the bar's CLOSE time is in Friday >= 21:00, Saturday or Sunday < 22:00 UTC, which the sweep never judges; the last summer bar of the week, opened Friday 20:00, is an example), `before_go_live` (the bar opened before the rule was live: pairs before 2026-10-12 16:00 UTC, gold before 2026-10-13 05:00 UTC), `no_subscription` (the pair has no row in `signal_alert_subscriptions` for interval 1h, rule macdx now), `twelve_daily_cap` (gold only: `public.twelve_data_usage.used >= 780` on the UTC day the bar closed; the sweep stops reading Twelve Data there).

A `missing` line is a question, not a verdict. First look at `near_edge`, then ask whether the sweep read that hour (`net._http_response` keeps only about 6 hours; its JSON answer also counts `not_allowed`), then the cap and subscriptions. A SUMMARY `NO_DATA` on a Saturday-morning run is expected for the pairs and is no alarm.

Statuses production writes for these mails (`signal-alerts/index.ts` `deliver`): `pending` (row claimed, mail not finished: a crash or a send in flight), `sent`, `failed` (the `error` column holds the provider's text or `no_email`; it is NOT read here, it may contain an address) and `not_configured` (no mail key set). On 2026-10-13 10:59 UTC the table held 498 rows (496 `signal`, 2 `test`), all `sent` (my own count by kind and status): so `not_sent` has never happened on real data and is tested only with the fake mails of section 7.

One reason for a legitimately absent row is invisible to the SQL: production writes NO row for a subscriber who is not allowed (`alertsAllowed` in `signal-alerts/logic.ts`: a paid plan light / standard / pro, or an e-mail on the admin allowlist); it only counts `not_allowed` in its JSON answer. On 2026-10-13 each of the 6 subscribed instruments has exactly 1 subscription and 0 of them has a paid plan (counts only, round 1), so the current mails depend on the e-mail allowlist, which cannot be evaluated without reading e-mail addresses (not done).

## 5. Reading the numbers: `near_edge`, ticks and the mail's `entry`

Production judged each pair bar on the live file 2 to 6 s after the close; the table holds the final file, and gold is the latest stored row. If the last close of a bar was revised, a decision can flip. `cross_edge_ticks` = how many ticks (1 tick = 10^-d, d = 3 for ...JPY, 5 for the other pairs, 2 for gold) the bar's own last close would have to move to turn the sign of `h = macd - signal`; `level_edge_ticks` = the same for macd crossing the level. `near_edge` is true when either is **2 ticks or less**. The slopes are exact consequences of the rule: `d(h)/d(last close) = (2/13 - 2/27) x (1 - 2/10) = 0.0638`, and `d(macd - level)/d(last close) <= (2/13 - 2/27) + 0.8/599 = 0.0811` (the verifier measured numerical slopes 0.06382 and 0.07844 to 0.08111). The 2-tick tolerance comes from the inventory's comparison of production `entry` values with the table (`inv/pairs-spec.md` 2.4): 2 of 61 differed, each by +1 tick, JPY pairs, 15-minute bars; on 1-hour bars 0 of 3 differed, which is too few to say anything. So the tolerance is **not measured for 1-hour bars** (and not at all for gold).

`entry` is the rounded close of the judged bar as production saw it (live file, 2 to 6 s after the close). `close` is the same bar in the final stored file. `entry_diff_ticks <> 0` therefore means either that the last close was revised between the live read and the final file, or that the recount and production read different data: it is not proof of an error, but `attention` shows `entry_differs=n` and the verdict is `CHECK` so that a human looks (read `near_edge` of that line first). The only real mail checked so far (USD/JPY SELL 2026-10-12 20:00) has `entry` 158.612 = `close`, `entry_diff_ticks 0`.

Examples from the tests: USD/JPY 2026-09-27 22:00 BUY had `cross_edge_ticks 0.7` (a knife-edge fire that a one-tick revision removes; verifier).

## 6. What the SQL does (the recount, in the app's own terms)

Rule (`_shared/macd.ts`, `pine.ts`, `macd-level.ts`, `macd-extreme.ts`, `signal-alerts/indicators.ts`): for every CLOSED 1-hour bar, on the 600 closed series entries ending at it (entries, not hours): MACD(12,26,9) as Pine computes it (SMA seed, then `alpha*v + (1-alpha)*prev`, the same order of double operations as the TypeScript); `h = macd - signal`; side = sign(h), `h = 0` keeps the previous side; a **cross** = the side changed; usual move = mean of `|close step|` over the 599 steps (added in order); `level = 0.8 x usual move` (not rounded). **SELL** when the cross is DOWN and `macd >= level`; **BUY** when the cross is UP and `macd <= -level`; equality fires; no rounding in the comparison.

Data path of the five pairs (`front-pairs.part`), now exactly the order production keeps: the 1-hour BID and ASK day files of the 40 days up to key K (`public.gmo_kline_files`) -> rows whose `openTime/open/high/low/close` are plain numbers (`parseKlines`; a file's rows are read sorted by open time, equal times keeping their file order) -> `mergeSides`: the ASK of an open time is the LAST ASK row in arrival order (files in ascending key order); the BID rows are walked in arrival order and the FIRST one that has an ASK and is not above it (`ask < bid` skips the row without emitting it) is the bar; no ASK -> dropped; nothing is dropped for a zero close; the list keeps this arrival order and is never sorted again (`seq`) -> `mid = (bid + ask) / 2` as a double -> drop bars the market was shut for the whole of (open and open + 1 h - 1 ms both in Friday >= 22:00, Saturday, Sunday < 21:00 UTC) -> round like JS `Number(m.toFixed(d))` (d = 3 for JPY pairs, else 5) -> rank 1..n in that order. Gold (`front-gold.part`): the ONE row of `public.live_chart_fallback` (XAU/USD, 1h), only bars whose end is not after the moment the row was read, in the row's order (the stored bars already passed `parseCandles`: price > 0, coherent, sorted, one bar per time), rounded like `Number(c.toFixed(2))`.

The rounding is emulated exactly: the double's 52-bit mantissa gives `m = mant / 2^(52-k)`, and the result is `round_half_up(mant x 10^d / 2^(52-k)) / 10^d`, which is what `toFixed` does on the exact binary value (half-way cases included). `bad_mantissas` counts closes whose mantissa is outside [2^52, 2^53) (a zero or absurd mid); it must be 0.

Each judged bar gets its own recursion over its 600 closes (the shipped SQL does not use one long recursion over the whole history; both were shown to give identical bits, section 7). Mails: `public.signal_alerts` with `kind = 'signal'`, `interval = '1h'`, the exact rule id, `bar_time` (= the bar's OPEN) in the range, grouped per (pair, side, bar). Subscriptions are only counted (`signal_alert_subscriptions`, interval 1h, rule macdx; no `user_id`).

Performance notes for whoever edits `src/`: do not join the series inside the recursion (the planner chose nested loops and a 35 s run); keep the decimals `d` in `syms`; keep `fin` `materialized`; look closes up by rank in the per-symbol array (`closes`).

## 7. Tests (all run on 2026-10-13 against the live database with the FINAL files; `elapsed_s` is the value the statement reports itself)

**How the text that ran was proven to be the file.** Each statement below was wrapped as `select (select jsonb_agg(to_jsonb(q)) from (<statement>) q) as rows_, md5(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)) as q_md5` (the tool appends a trailer comment; the md5 of the text before it is what the database received). The returned `q_md5` equalled `md5sum` of the local file in every case listed (`final-log.txt` has each value). The wrapper only adds the select around the deliverable; the wrapped files are rebuilt by `test/r2/mkw.sh` / `mk2.py` (section 9). One exception, named honestly: the 139-day run was pasted WITHOUT the 110,000-character pad column of `mk2.py shipped`, so its md5 (`4d22476125569cdb5770316454cb9133`) is that of the unpadded wrapped text, not of `shipped_full.sql`; the tool still saved the 95 KB answer to a file.

Truth used: the production TypeScript and an independent Python run by the verifiers on the same closes (`test/r2/ref/prod-*.txt`, `py-*.txt` for the pairs; `ts-0901.jsonl`, `py-0901.jsonl` for gold = `gold-macdh` files of the stored row of 2026-10-13 09:01 run through the production code), and `docs/OPERATIONS.md` 8.114 / 8.116 / 8.118 as summarised in `../inv/pairs-spec.md` section 5.

| test (key = GMO day) | result | elapsed_s |
|---|---|---|
| pairs 20261012 (Monday key, 23 bars per pair) | 5 x `OK`. Expected fires 4: **USD/JPY SELL 2026-10-12 20:00 = `ok`** (1 row, `sent`, lag 3.117 s, entry 158.612 = close, macd 0.109138900047242, level 0.0883499165275464, edge ticks 7.9 / 256.3); AUD/JPY SELL 10-11 23:00, AUD/USD SELL 10-11 23:00 and 10-12 02:00 = `not_mailable` `before_go_live` | 0.63 (0.66 in the first run) |
| pairs 20261009 (Friday key, 24 bars) | 5 x `OK`, 3 fires, all `not_mailable` `before_go_live` (EUR/USD SELL 09:00, AUD/USD SELL 13:00, AUD/JPY SELL 18:00; also seen in the 4-day run); no fire at Friday 20:00 | 0.65 |
| pairs 20261008 | 5 x `OK`, 24 windows each (first bar 10-07 21:00, last 10-08 20:00, 667 bars before the day), 4 fires, all `before_go_live` (EUR/JPY BUY 10-07 22:00 macd -0.198675001736774, AUD/JPY BUY 03:00, EUR/USD BUY 13:00, AUD/USD BUY 14:00) | 0.62 |
| pairs 20261001 | 5 x `OK`, 3 fires, all `before_go_live` (AUD/USD BUY 02:00, EUR/JPY SELL 09:00, USD/JPY SELL 11:00); macd, signal, usual move and level of the 3 equal production's doubles (relative difference <= 2.3e-15) | 0.65 |
| pairs 20261005 (Monday key) | 5 x `OK`, 23 windows (first bar 10-04 22:00), 3 fires, all `before_go_live` (AUD/USD SELL 01:00, EUR/JPY BUY 10:00, EUR/USD BUY 11:00); the 4 numbers of each equal production's doubles (<= 3.5e-15) | 0.64 |
| pairs 20261010 (Saturday key) | 5 x `NO_DATA`: "files found but 0 bars in the range (a Saturday key, a holiday)"; guard shows 72 of 72 files loaded, `attention` null | 0.33 |
| pairs, range 2026-10-12 21:00 .. 10-13 06:00 (`START_MS 1791838800000, END_MS 1791871200000`; key 20261013 is not stored yet) | 5 x `NO_DATA` ("no BID/ASK 1hour file for key 20261013 ..."), `missing_files` `20261013/ASK 20261013/BID`, `range_is_one_gmo_day false`; **both real mails of 10-13 inside the range are listed** as `unchecked`: EUR/USD BUY 01:00 (entry 1.11711, lag 5.265 s), AUD/USD BUY 03:00 (entry 0.69607, lag 3.962 s). The EUR/JPY BUY 07:00 mail is outside this range. **The three-fires expectation of the task (USD/JPY, EUR/USD, AUD/USD) can therefore NOT be shown today** (section 8.1) | 0.28 |
| pairs, 4 days 2026-10-08 21:00 .. 10-12 21:00 | 5 x `BAD_RANGE` by design, 47 windows per pair, 7 lines (6 `not_mailable before_go_live` + USD/JPY SELL 10-12 20:00 `ok`); `day_hours_missing=49` is the weekend gap | 0.90 |
| pairs, 139 days 2026-05-26 21:00 .. 10-12 21:00 (the shipped text, `BAD_RANGE` by design, every number still computed) | windows 2353 / 2305 / 972 / 972 / 972 = **7,574**, crosses 184 / 173 / 79 / 71 / 83, fires 61 / 69 / 34 / 29 / 33 = **226 LINE rows**; against the production TypeScript (`cmp_shipped.py`): every window count, every fire (none missing, none extra), 904 printed numbers (macd, signal, usual move, level of 226 fires): max relative difference to the exact doubles **4.52e-15**, 0 over 1e-12; closes, sides, verdict and `why` equal; `bad_mantissas` 0; "ALL MATCH". Verdicts: 225 `not_mailable` (1 of them `weekend_window;before_go_live`: EUR/USD 2026-09-25 20:00), 1 `ok` | 19.94 |
| pairs, key 20991231 (far away) | 5 x `NO_DATA`; `missing_files` = `20991121/ASK 20991121/BID 20991123/ASK 20991123/BID 20991124/ASK 20991124/BID ... (+64 more)` (about 7 KB in all) | 0.06 |
| pairs, START/END in seconds (1791752400 .. 1791838800) | 5 x `NO_DATA`, `range_utc` `1970-01-21 17:42 .. 17:43`, `keys 19700121` | 0.05 |
| pairs, range shifted by one hour (22:00 .. 22:00) | 5 x `BAD_RANGE` ("the range is not one whole GMO day"), 23 bars each, fires listed; key 20261013 is also looked up (`history_files_missing=2`) | 0.60 |
| pairs with fake mails (go-live set to 0 and 8 made-up mail groups put in place of the `mails` CTE, key 20261012; `mkfake.py`) | 9 LINES as designed: `ok` (USD/JPY SELL 20:00, entry 1 tick above the close: `entry_diff_ticks 1`), `not_sent` (AUD/JPY SELL, rows `failed,sent`, -2 ticks), `dup` (AUD/USD SELL, 3 rows sent > 1 subscription), `extra` x4 with the four different `why` texts (level not reached; OPPOSITE cross (SELL); no cross, side stays DOWN; side stays UP), `unchecked` (Saturday 03:00: no bar), `missing` (AUD/USD SELL 10-12 02:00). SUMMARY: USD/JPY `CHECK extra=2; entry_differs=3`, EUR/JPY `CHECK extra=1; entry_differs=1`, AUD/JPY `CHECK unchecked=1; not_sent_rows=1; entry_differs=1`, EUR/USD `OK`, AUD/USD `CHECK missing=1; extra=1; dup=1; entry_differs=1` | 0.68 |
| pairs, damaged files (key 20261009; the `files` source replaced by a subquery that cuts / removes files; `mkmod.py`) | USD/JPY both sides cut to 10 bars: `CHECK last_day_bar_not_at_day_end` (last bar 06:00); EUR/JPY ASK cut to 20 bars: `CHECK last_day_bar_not_at_day_end; bid_ask_files_or_bars_differ; merge_dropped=4`; AUD/JPY BID file removed: `NO_DATA` (`history_files_missing=1; merge_dropped=24`); EUR/USD files of 20261008 removed: `CHECK history_files_missing=2` (the day is still recounted, 667 bars before it); AUD/USD bars 10..12 removed: `CHECK day_hours_missing=3`. None of the five damages is a silent `OK` | 0.53 |
| pairs, made-up files (USD_JPY, shuffled rows, a zero BID close, a zero mid, a row without `high`, a close `abc`, the same open time twice in one file, a row older than the rows before it, the same open time in two keys; `synth2.py`) | the series of the final text = production's (`parseKlines` + `mergeSides` + `usableBars` + `midCandle`, `prod_synth.ts`): 18 bars, md5 of `rank:openTime:hex(close)` lines `60b7985477e7e9df949a32915f45ed10` on both sides. The OLD parts (`synth2.py old`, run the same way) give 16 bars, md5 `a6a671dbc0abe4cefb9ee88ce31ba952`, and differ from production in exactly the three ways of section 0: the two zero-mid bars are missing, the doubled open time 1791788400000 has another close (first/first instead of first BID / last ASK), and the bars are sorted by open time instead of arrival order (`unparsable_rows` 1 instead of 2, `merge_dropped` 4 instead of 5). Guard counters of the new text: `unparsable_rows 2`, `rows_outside_day 2`, `duplicate_bars 6`, `merge_dropped 5`, `closure_dropped 4`; the last bar (zero mid) has `bad` true | - |
| gold 20261012 | `OK`, 24 windows, 0 crosses, 0 fires (= the TS file); the row read 2026-10-13 10:01:01Z has 1041 bars, all closed | 0.14 |
| gold 20261009 | `OK`, 1 cross = 1 fire: SELL 12:00, macd 14.7463730314239, signal 14.9751682384266, usual move 7.88318864774624, level 6.306550918197 (equal to the TS and Python files: macd bit-exact, others <= 2.8e-15); `before_go_live`; `last_judgeable_open_utc 2026-10-09 19:00` (the 20:00 bar closes Friday 21:00 = weekend window) | 0.17 |
| gold 20261008 | `OK`, 1 fire: BUY 10-07 21:00, macd -10.5472744558083, level 6.37316861435726 (= the TS file, <= 3.1e-15) | 0.14 |
| gold 20261005 (Monday key) | `OK`, 24 windows (first bar 10-04 21:00), 2 crosses, 1 fire: BUY 10-04 23:00, macd -8.30251039266204, level 6.59771619365609 (= the TS file, <= 4.3e-16) | 0.15 |
| gold 20261001 | `OK`, 24 windows, 5 crosses, 0 fires (= the TS file: 5 crosses, 0 fires that day) | 0.15 |
| gold 20261010 (Saturday key) | `NO_DATA`: "no hour of the range can be judged by production (a Saturday key ...)", `last_judgeable_open_utc` null; `attention` shows `last_day_bar_not_at_day_end` (the one never-judged Friday 21:00 bar) | 0.08 |
| gold, 26 days 2026-09-17 20:00 .. 2026-10-13 12:00 | `STALE_ROW` (the range ends after the stored row: newest closed bar 10-13 09:00, last judgeable 11:00; also `BAD_RANGE` by design); 442 windows, 36 crosses, 10 fires, all `before_go_live`; the 10 LINE fires equal the TS and Python files (same side, `fire` true, max relative difference 3.87e-15, none missing); the previous row (06:01Z) had 438 windows, 36 crosses, 10 fires, so the 4 new windows added no cross | 1.24 |

**Bit for bit against production and Python (regression, on the SHARED text head + front + engine; the derived statements `win` / `wing` are regenerated from the current parts by `mk2.py` and are byte-identical to the ones that were run):** every window of the five pairs (7,574 windows, 590 crosses, 226 fires): macd, signal, usual move, level, both sides, cross, fire and the judged bar's own close, hex of the doubles, SQL = production TypeScript = independent Python, 0 differences (`cmp_win.py`; the first comparison run reported false differences because it compared ranks that depend on the chunk's history: fixed in the script, not in the SQL). Gold: every one of the 442 windows / 36 crosses against the TS and Python files (`cmp_gold.py`): bit-identical; ONE recursion over the whole history gives the same bits as the per-window recursion for all 7,574 pair windows and all 442 gold windows (`cmp_hist.py`, md5 comparison for gold). Rounding of the FINAL text (`mk2.py exp`, pasted with a pad column, saved by the tool to a file, `cmp_exp.py`): all 10,569 pair bars (AUD_JPY 1571, AUD_USD 1571, EUR_JPY 2904, EUR_USD 1571, USD_JPY 2952), `n_bad` 0: open times, float bits and rounded text equal the verifier's export (`ref/closes-*.tsv`) and equal exact arithmetic on the raw bid/ask strings (`Fraction`, half up on the exact binary value): 0 differences.

**debug-closes:** manifest (`CHUNK = -1`, key 20261012, `SYMBOL *`) lists 3 pieces per pair (250, 250, 122 bars; md5 each) and for gold (key 20261009) 3 pieces (250, 250, 123). Pieces checked against the production rounding in Deno (`test/x/cmp-closes-pairs.ts`, `test/x/cmp-closes-gold.ts`): USD_JPY chunk 2 (md5 `74b17bfeb9afa6eb3c36fc3747d9e44c`), EUR_USD chunk 2 (`04004d51b339604518095e5364658bc1`) and gold 20261009 chunk 2 (`10c9b5d8578cb710416f3b2d250927e9`): 122, 122 and 123 entries, 0 differences; the md5 the final statements return in their manifests equals the md5 of the stored strings that Deno re-rounded from the raw ticks (`test/x/*.raw`).

**Rebuild check:** `bash src/build.sh` rewrote all eight deliverables byte-identically (md5 list in `test/r2/deliverables.md5`; `strip(X.sql) == X.min.sql` for all four).

## 8. Limits and blind spots (what was NOT checked or cannot be seen)

1. **The three mails of 2026-10-13 have not been recounted by this toolkit, and the task's expectation "exactly three fires since go-live" cannot be shown today.** Key 20261013 is stored only after the GMO day ends (2026-10-13 21:00 UTC) and the sweep has read it, which the inventory saw at 00:00:03 to 00:00:07 UTC of the next day (one observation); so only the 10-12 mail (USD/JPY SELL 20:00) is a full `ok`. There are FOUR real mails of the rule (my own count query at 2026-10-13 10:59 UTC returned exactly these four groups, 1 row each, all `sent`, none for gold; the verifiers found the fourth at 09:01 to 09:34; `BRIEF.md` still lists three): USD/JPY SELL 2026-10-12 20:00 (1 row, `sent`, lag 3.117 s, entry 158.612), EUR/USD BUY 2026-10-13 01:00 (5.265 s, 1.11711), AUD/USD BUY 10-13 03:00 (3.962 s, 0.69607), EUR/JPY BUY 10-13 07:00 (4.722 s, 177.02). The first real test is the Routine run of **2026-10-14 00:16 UTC**. The inventory (`inv/pairs-spec.md` 4.5, **not verified by me**) expects macd -0.001013 / level 0.000433 for EUR/USD 01:00 and macd -0.000447 / level 0.000329 for AUD/USD 03:00. What to expect: for each pair `files_bid = files_ask = 1`; those three mails come out `ok` if the recount fires there; an `extra` or an unexpected `missing` is to be read with `near_edge` and `entry_diff_ticks` first. If the answer is `NO_DATA` again, the report must say "not checked". I tried to read GMO's live file from inside a SELECT (the database `http` extension, as the inventory did); the environment refused it in round 1 and I did not retry; whether the lead wants one read-only `http_get` SELECT for the 10 GMO files of 10-13 is for the lead to decide.
2. **Saturday-morning run:** according to the inventory (`inv/pairs-spec.md` 2.3 and 3.e; I did not re-measure it) the Friday day file is not in the table at 00:16 UTC (GMO builds that file when the new week opens, Sunday 22:00 UTC). The pairs answer will then be `NO_DATA` for all five (the Saturday-key and key-20261013 tests show what `NO_DATA` looks like). The Routine's Tuesday run counts the previous Friday key as well (the pairs statement a second time, with X minus 4 days); `mkday.py pairs KEY` works any time the file is stored. Gold on a Saturday: the sweep stops at Friday 21:00 UTC, so the stored row ends with the Friday 19:00 bar, and the 20:00 bar (it closes in the weekend window and is never judged) is absent; the answer is `CHECK` with `last_day_bar_not_at_day_end` after a full recount, because that attention test compares the day's last bar with `END_MS` minus one hour, not with the last judgeable bar (review finding F1, 2026-10-13). **Fixed in v4 only** (section v4.5: the v4 gold statement compares with the last judgeable bar; the v3 text is frozen and keeps this behaviour). Not run on a real Saturday yet (the v4 fix was tested on a stored row cut like a Saturday-morning read, section v4.7).
3. The Tuesday to Friday runs need the previous GMO day's file in the table by 00:16 UTC. The inventory saw this once (key 20261012 stored 00:00:04 to 00:00:07 UTC on 10-13: "one observation"); it is not guaranteed. If it fails, the answer is `NO_DATA` with the missing keys in `guard.missing_files`.
4. **Revisions:** pairs are recounted on the final stored files, production judged the live file 2 to 6 s after the close; gold is the LATEST row, production judged each bar on the row as it was about one minute after the close (bars may have been revised; per `BRIEF.md` the nearest known flip is a 0.78 USD change of the last close; the verifier found 0 revised cells among 1037 bars between the 06:01 and 09:01 reads). `near_edge` and `entry_diff_ticks` flag the cases; the 2-tick tolerance is not measured for 1-hour bars, and the size of real last-bar revisions on 1-hour bars is not measured.
5. **Subscriptions are only the count now.** Past subscription history is invisible: a recipient who has since unsubscribed makes a `dup` look like a duplicate, one who subscribed later is not missed.
6. Only `status`, `sent_at`, `closed_at`, `entry`, `side`, `bar_time` of `signal_alerts` are read; `skip_reason` and `error` are not. `sent_at - closed_at` is the mail service's acceptance time, not the inbox arrival.
7. **Winter time (US daylight time ends 2026-11-01) is untested.** The GMO day roll (21:00 UTC), the closure hours (Friday 22:00, Sunday 21:00 UTC) and the `weekend_window` hours are the summer constants; `rows_outside_key_day`, `closure_dropped` and bar counts would show a moved roll, nothing more. A reviewer (2026-10-13, finding F8, not verified yet) reads production's closure and weekend formulas (`isMarketClosed`, `isPossiblyClosed`) as the same in every season; if so, only the GMO day roll moves in winter and the closure and `weekend_window` constants must not be changed (task #358, before the run of 2026-11-03). A real holiday (fewer than 24 bars) was not tested; it would show as `last_day_bar_not_at_day_end` or `day_hours_missing`, i.e. `CHECK`.
8. Late revisions or purges of already stored day files, and the sweep's own errors, are not visible. The deployed bytes of `signal-alerts` were not compared with the reference tree (origin/main 30f662c); the verifiers only matched the version strings v26 / v27 in the sweep log.
9. The rule id (v3 `macdx_12_26_9_w600_1h_k0.8mv_v3`, v4 `macdx_12_26_9_w600_1h_z90of120_v4`, v6 `macdx_12_26_9_w600_1h_z95of120_v6`) is written in the statements (mails, other-rule guard, RUN row); a new rule version needs the constants of section 10.
10. Not measured: win rate, profit or loss per trade, drawdown (the owner's rule: any win rate must come with the profit and loss per trade; this check has neither).
11. Run time: one day takes 0.6 s (pairs) / 0.15 s (gold); 4 days 0.9 s; the longest run was 139 days, 19.9 s. The database `statement_timeout` was not probed.
12. `test/x/*.raw` and `test/r2/ref/*` are a snapshot of 2026-10-13; the database files for past keys are not expected to change, the gold row does (the gold tests compare the bars up to 2026-10-13 08:00 with the 09:01 snapshot).
13. A subscriber who is not allowed (lapsed plan and not on the admin allowlist) gets no row at all, so every expected fire would show as `missing` although production did what it is built to do (section 4). The SQL cannot tell; the sweep's JSON answer (`not_allowed`) can, for the last six hours only.
14. A mail that production sent but whose row never reached the final `sent` status (a crash between the send and the update) shows as `not_sent` with `mail_status` `pending`; whether the person got the mail is not visible.
15. The equality branch `macd == level` (fires on equality) was hit by no real or made-up window; the SQL uses `g >= 0` with `g = macd - level` (SELL) or `-macd - level` (BUY), the same relation as the TypeScript `m >= level` / `m <= -level` by IEEE subtraction (by reading only). The branch "h == 0 keeps the previous side" WAS exercised by the verifier (5 windows, SQL = production = Python).
16. The independent Python recount belongs to the verifiers; it was written after reading the TypeScript, so it is independent in structure but not a clean-room rewrite.
17. The round-1 raw-tick replays (`e2e*`, `hist.sql`) were not re-run and were removed; they are replaced by the window-by-window comparison against the verifiers' production outputs (7,574 windows) and the rounding comparison of all 10,569 bars. The "+-1 tick" sensitivity of a decision is by formula (section 5), not by experiment.

## 9. Test recipes (from the folder `build/test/r2`)

Output folders `stmts/` and `raw/` are created on demand. Deno is `.../scratchpad/denoinst/deno` with `--no-config --sloppy-imports`; Python is always `python3 -I`.

- Any day, wrapped with the md5 proof: `bash mkw.sh pairs|gold KEY` -> `stmts/w_<kind>_<KEY>.sql` (compare `md5sum` of the file with the `q_md5` of the answer). Any range: `python3 -I mk2.py wrapped|wrappedg START_MS END_MS OUT`. The same unwrapped: `python3 -I mkday.py pairs|gold KEY` or `... pairs|gold range START_MS END_MS NAME`.
- A big answer is saved by the tool to a file: `python3 -I mk2.py shipped|shippedg START_MS END_MS OUT` adds a 110,000-character pad column to force that; turn the saved file into JSON with `python3 -I loadres.py TOOL_RESULT_FILE raw/NAME.json`.
- Bit comparison of every window: `python3 -I mk2.py win START_MS END_MS stmts/win_cN.sql` (the verifier-style export: hex of the doubles per window) for the three chunks 1779829200000..1784926800000, ..1789678800000, ..1791838800000, save the answers as `raw/win_c1.json .. win_c3.json`, then `python3 -I cmp_win.py` (against `ref/prod-*.txt`, `py-*.txt`, `closes-*.tsv`). Whole-history recursion: `mk2.py hist 1779829200000 1791838800000 ...` -> `raw/hist_all.json` -> `python3 -I cmp_hist.py`. Gold: `mk2.py wing 1789675200000 1791892800000 ...` -> `raw/wing_wide.json` -> `python3 -I cmp_gold.py`. The shipped text on a wide range: `mk2.py shipped 1779829200000 1791838800000 ...` -> `raw/shipped_full.json` -> `python3 -I cmp_shipped.py raw/shipped_full.json MD5_OF_THE_FILE`.
- Rounding of all stored bars: `python3 -I mk2.py exp 1779829200000 1791838800000 stmts/exp_all.sql` -> `raw/exp_all.json` -> `python3 -I cmp_exp.py raw/exp_all.json`.
- One fire against the production doubles: `python3 -I chk_ref.py USD_JPY "2026-10-01 11" MACD SIGNAL USUAL LEVEL` (pairs), `python3 -I chk_gold.py 2026-10-09T12:00 CLOSE MACD SIGNAL USUAL LEVEL` (gold).
- Fake mails: `python3 -I mkfake.py START_MS END_MS OUT` (go-live constants set to 0 and the `mails` CTE replaced by a VALUES list; both replacements are asserted). Damaged files: `python3 -I mkmod.py OUT` (key 20261009). Made-up files: `python3 -I synth2.py old|new` writes `synth-files.json` and `synth-<variant>.sql` (run that statement in the database; no table is read); production's series: `deno run --no-config --sloppy-imports --allow-read --allow-write=synth-prod.txt prod_synth.ts`, compare its md5 with the `SMD5` row of the answer.
- debug-closes: build the statement with the markers replaced (`START_MS`, `END_MS`, `SYMBOL`, `CHUNK`), run it, save a piece and compare it: `deno run --no-config --allow-read ../x/cmp-closes-pairs.ts CHUNKFILE ../x/USD_JPY.raw 3` (the chunk must END at the last bar of the raw file) and `... ../x/cmp-closes-gold.ts CHUNKFILE ../x/XAU_USD.raw RANK_FROM` (RANK_FROM = `first_rank` of the piece).
- Rebuild check (from `build/`): `bash src/build.sh && md5sum -c test/r2/deliverables.md5` (8 x OK on 2026-10-13 after the rebuild; the md5 list describes the files of this version).
- `final-log.txt` has the result line of every final run (md5, seconds, key numbers).

## 10. Constants to review when the rule, the season or the code changes

Since 2026-10-14 the v3 engine is split into `engine-head.part`, `engine-closes.part` and `engine-rec.part`, and the instrument tables `syms` are in their own parts (`syms-pairs.part`, `syms-gold.part`; v4: `syms-pairs-v4.part`, `syms-gold-v4.part`). Parts shared by v3 and v4: `head`, `engine-closes`, `front-pairs`, `front-gold`, `guard-pairs`, `guard-gold`; a change there changes the frozen v3 files too and the build stops on `src/v3.md5` (section 12). v7 (section v7.2) has its own copy of every part that holds an interval-dependent constant and shares only the engine parts and `dayend-gold-v4`; v6 uses v4's parts but its own `header-*-v6`, `syms-*-v6`, `back1-v6` and `back2-v6`; its constants differ from v4's (the v4 columns of the table) only in three rows: rule id `macdx_12_26_9_w600_1h_z95of120_v6` (`back1-v6.part`, `back2-v6.part`), go-live 1792443600000 = 2026-10-19 21:00 UTC, all six (`syms-pairs-v6.part`, `syms-gold-v6.part`), and the share 0.95 (`back1-v6.part`, `0.95::float8`, 8 times).

v12 (section v12.2) has its own copies of the parts that hold its rule id, its markers or its price in, and shares the rest with v7 and v11: the rule id `macdx_12_26_9_w600_15min_fade96of120_in_v12` in `back1-v12.part` (`mails`, `othr`) and `back2-v12.part` (RUN row), the shares' `stockmacd_12_26_9_w600_15min_fade96of120_in_v5` in `stocks-v12.part` (three places); the go-live constants `live_ms` and `end_1h_ms` as markers in `syms-pairs-v12.part` (only the rows of USD/JPY and AUD/USD since the per-pair rewrite, v12.1, set at the release) and `syms-gold-v12.part` (never set: `gold-v12` is a record); the pairs of `pairs-v12` (USD/JPY, AUD/USD) in `syms-pairs-v12.part`, and its RUN count `macdx_15min_rows_other_pairs` in `src/build.sh` (`OTHER15`, filled into the slot `{{RUN_OTHER_PAIRS}}` of `back2-v12.part`; empty for `gold-v12`); the share 0.96 in `back1-v12.part` (`0.96::float8`, 8 times); the 15-minute steps in `head-v7.part` (`- 13` days), `front-pairs-v12.part` / `front-gold-v12.part` (`'15min'`, `ot + 899999`, `ot + 900000`), `guard-pairs-v7.part` / `guard-gold-v7.part` (shared with v7), `dayend-pairs-v7.part` (shared with v7), `back1-v12.part` (`swb`: `900000`) and `back2-v12.part` (`ot + 900000`, `/ 900000`); the subscriptions read on `'15min'` in `back1-v12.part` and `stocks-v12.part`, and the shares' bar length (900 seconds) in `stocks-v12.part`. `pairs1h-v11` (v12.1) has no constant of its own but its pairs: `syms-pairs1h-v11.part` holds EUR/JPY's, AUD/JPY's and EUR/USD's rows of `syms-pairs-v11.part` as they are (`live_ms` 1795003200000, decimals 3, 3, 5); every other constant is v11's, in v11's parts, so a change of v11's constants changes both `pairs-v11` and `pairs1h-v11` (and a change in `syms-pairs-v11.part` must be made in `syms-pairs1h-v11.part` too).

v13 (section v13.2) has its own copies of every part that holds a 5-minute constant or a v13-only field, and shares only the engine parts (`engine-head-v4`, `engine-closes`, `engine-rec-v4`): the rule id `macdx_12_26_9_w600_5min_fade96of120_in_v13` in `back1-v13.part` (`mails`, `othr`) and `back2-v13.part` (the RUN row and its `other_macdx_5min_rule_rows`); the go-live constant `live_ms` = 1795986000000 in the five rows of `syms-pairs-v13.part` (the ONE place; no end constant), and the five pairs and their decimals there; the share 0.96 in `back1-v13.part` (`0.96::float8`, 8 times); the 5-minute steps in `head-v13.part` (`- 8` days), `front-pairs-v13.part` (`'5min'`, `ot + 299999`), `dayend-pairs-v13.part` (`END_MS - 300000`), `back1-v13.part` (`mails`: `interval '5 minutes'` for the close and `interval '15 minutes'` for the close + `freshFor("5min")`, `closed_at_not_bar_close` / `sent_outside_window`) and `back2-v13.part` (`ot + 300000`, `/ 300000`); the file name in `guard-pairs-v13.part` (`no BID/ASK 5min file`; 601, the walk's bars, as v7); the subscriptions read on `'5min'` in `back1-v13.part`; the RUN counts' charts (`'5min'`) in `back2-v13.part`. The shares' chart map (4063.T on `'1h'`, v6, 3600 s) is the `ch` CTE of `stocks-v13.part`, with the 15-minute chart's id and 900 s as the default there. A share moved to the `'1h'` chart in `stocks.ts` `STOCKMACD_CHART_OF` needs only its `ch` row (chart, id, longest bar length). A share on a chart that has no id in the statement yet (another bar length, so another version of `STOCKMACD_FADE_VERSION_OF`, another id: `stockmacdRuleId` throws on an unknown chart, stocks.ts) needs its `ch` row **and** its id in the id lists the statement holds as text: `sr`'s `a.rule in (v5, v6)`, `othr`'s `a.rule not in (v5, v6)` and the RUN row's `rule` / `rule_1h` (without them its rows reach no LINE and count only as `other_stockmacd_rule_rows`); that is a new stocks statement version (and a prompt change), and the subscriptions it reads (`'15min'` `stockmacd`) are to be checked against how the run follows such a share.

| constant | v3: where | v3: now | v4: where | v4: now |
|---|---|---|---|---|
| rule id | `back1.part` (`mails`, `othr`), `back2.part` (RUN row) | `macdx_12_26_9_w600_1h_k0.8mv_v3` | `back1-v4.part` (`mails`, `othr`), `back2-v4.part` (RUN row) | `macdx_12_26_9_w600_1h_z90of120_v4` |
| go-live of the rule (bar open, epoch ms) | `syms-pairs.part` / `syms-gold.part` (`live_ms`) | pairs 1791820800000 = 2026-10-12 16:00 UTC; gold 1791867600000 = 2026-10-13 05:00 UTC | `syms-pairs-v4.part` / `syms-gold-v4.part` (`live_ms`) | 1792011600000 = 2026-10-14 21:00 UTC, all six (section v4.4: change it if signal-alerts v28 goes out at another time) |
| window and periods | `engine-closes.part` (`rn >= 600`), `engine-rec.part` (`r.t < 599`, 599 steps, 12 / 26 / 9, `0.8`) | 600, 599, 12/26/9, 0.8 | `engine-closes.part` (`rn >= 600`), `engine-rec-v4.part` (`r.t < 599`, 12 / 26 / 9) | 600, 599, 12/26/9 |
| the pane (bars, share) | - | - | `engine-rec-v4.part` (`>= 480`, `between 479 and 598`, `= 598`), `back1-v4.part` (`0.9::float8`, 8 times) | 120 bars (positions 480..599 at the bar, 479..598 one bar earlier), 0.9 |
| edge slopes | `back1.part` | 0.0638 and 0.0811 (section 5) | - (v4's `near_edge` is exact, section v4.5) | - |
| near-edge tolerance | `back2.part` (`<= 2`) | 2 ticks | `back1-v4.part` (`values (-2), (2)`) | 2 ticks |
| decimals `d` | `syms-*.part` | JPY 3, other pairs 5, gold 2 | `syms-*-v4.part` | the same |
| Twelve Data cap | `guard-gold.part` (`extra_reasons`) | `used >= 780` | shared | the same |
| history reach | `head.part` (`- 40`) | 40 days | shared | the same |
| GMO day roll | `head.part` (`10800000`, `75600000`), `guard-pairs.part` (`interval '21 hours'`), `front-pairs.part` (`10800`) | 21:00 UTC (summer) | shared | the same |
| closure and weekend hours | `front-pairs.part` (closure), `back2.part` / `guard-gold.part` (`weekend_window`) | Friday >= 22:00 / Saturday / Sunday < 21:00 for bar opens; close time in Friday >= 21 / Saturday / Sunday < 22 for the never-judged window | `front-pairs.part` (shared), `back2-v4.part` / `guard-gold.part` (`weekend_window`) | the same |
| day-end test (`last_day_bar_not_at_day_end`) | `back2.part` (`END_MS - 1 h`) | pairs and gold | `dayend-pairs-v4.part` (`END_MS - 1 h`), `dayend-gold-v4.part` (`last_judgeable_ot` of `guard-gold.part`) | gold: the last judgeable bar (F1 fix) |
| pairs and symbols | `syms-*.part` | USD_JPY, EUR_JPY, AUD_JPY, EUR_USD, AUD_USD; XAU_USD | `syms-*-v4.part` | the same |
| cap on `missing_files` | `guard-pairs.part` (`q.r <= 6`) | 6 files | shared | the same |

## 11. debug-closes (for a Deno or Python replay)

Replace `{{START_MS}}` / `{{END_MS}}` as above, and `{{SYMBOL}}` (`USD_JPY`, `EUR_JPY`, `AUD_JPY`, `EUR_USD`, `AUD_USD` or `*`) and `{{CHUNK}}` in `debug-closes.min.sql`; `{{CHUNK}}` only in `debug-closes-gold.min.sql`. `CHUNK = -1` returns the list of pieces with their md5 and no strings; `0, 1, 2 ...` returns one piece (about 250 bars) as `open_ms:close;open_ms:close;...` with the close written with its decimals (`158.612`, `1.11711`, `4137.60`). Take the pieces of a symbol in order and join them with `;`. The series runs from 599 bars before the day's first judged bar to the day's last bar, which is what the recount used. For gold the column `row_read_utc` says which version of the stored row was used.

## 12. Rebuild

`bash src/build.sh` (needs `python3`) rewrites the deliverables (v3 eight, v4 four, v6 four, v7 four, v8 four, v9 four and the function sources, v11 six and `pairs1h-v11` two, v12 six, v13 four: sections v7.2, v11.2, v12.2 and v13.2 list their parts) from the parts and then checks the eight v3 files against `src/v3.md5` (the md5 they had when v3 went live; the build exits non-zero if one differs):

- v3 `pairs.sql` / `gold.sql`: header, `head`, `syms-*`, `front-*`, `engine-head`, `engine-closes`, `engine-rec`, `back1`, `guard-*`, `back2`; the debug files: the same up to `engine-rec`, then `tail-closes-*`;
- v4 `pairs-v4.sql` / `gold-v4.sql`: header (`header-*-v4`), `head`, `syms-*-v4`, `front-*`, `engine-head-v4`, `engine-closes`, `engine-rec-v4`, `back1-v4`, `guard-*`, `dayend-*-v4`, `back2-v4`;
- v6 `pairs-v6.sql` / `gold-v6.sql`: the same as v4 with `header-*-v6`, `syms-*-v6`, `back1-v6` and `back2-v6` in place of v4's.
- v9 `pairs-v9.sql` / `gold-v9.sql`: header (`header-*-v9`), `head`, `syms-*-v9`, `front-*-v9`, `engine-head-v4`, `engine-closes`, `engine-rec-v4`, `back1-v9`, `guard-*`, `dayend-*-v4`, `back2-v9`, `run-v9`; the function sources `pairs-v9.fn.sql` / `gold-v9.fn.sql`: the same without the header and with `run-v9-fn` in place of `run-v9`, the two markers replaced by `p_start` / `p_end`; then `src/mkfn.py` writes the migration from `fn-header-v9.part` and the two sources (the build now also writes `supabase/migrations/20261112130000_morning_check_v9.sql`: a changed statement means a new migration file, with a new name, applied again).

- v11 `pairs-v11.sql` / `gold-v11.sql`: header (`header-*-v11`), `head`, `syms-*-v11` (the go-live markers), the FRONT (`front-pairs-v9` for the pairs, unchanged; `front-gold-v11` for gold), `engine-head-v4`, `engine-closes`, `engine-rec-v4`, `back1-v11`, `guard-*`, `dayend-*-v4`, `back2-v11`; `stocks-v11.sql`: `header-stocks-v11`, `stocks-v11`. `assemble.py` names the go-live markers as unreplaced until they are set in the `syms-*-v11` parts (v11.1): expected. The build also writes the v9 migration again (see above); a v11 build must leave it, and every v3 to v9 file, byte for byte as it was (`git status`).
- v12 `pairs-v12.sql` / `gold-v12.sql`: header (`header-*-v12`), `head-v7`, `syms-*-v12` (the go-live markers `GO_LIVE_MS_*` and `END_1H_MS_*`), the FRONT (`front-pairs-v12` / `front-gold-v12`), `engine-head-v4`, `engine-closes`, `engine-rec-v4`, `back1-v12`, `guard-*-v7`, the day's end (`dayend-pairs-v7` for the pairs, `dayend-gold-v4` for gold, as v7), `back2-v12`; `stocks-v12.sql`: `header-stocks-v12`, `stocks-v12`. `assemble.py` names the four markers as unreplaced until they are set in the `syms-*-v12` parts (v12.1): expected (the gold markers for good: `gold-v12` is never sent). `pairs-v12` gets `--sub "$OTHER15"` (the RUN count, v12.3) and `gold-v12` `--sub RUN_OTHER_PAIRS=` (empty: `gold-v12.*` byte for byte as before). A v12 build must leave the v9 migration, `src/install-v9*.sql` and every v3 to v11 file byte for byte as they were (`git status`; v12.4 ran the build in a copy of the tree).
- `pairs1h-v11.sql` (per pair, v12.1): `header-pairs1h-v11`, then `pairs-v11`'s parts with `syms-pairs1h-v11` in place of `syms-pairs-v11` (`head`, `front-pairs-v9`, `engine-head-v4`, `engine-closes`, `engine-rec-v4`, `back1-v11`, `guard-pairs`, `dayend-pairs-v4`, `back2-v11`), `--sub SQLNAME=pairs1h.sql`. No markers. `pairs-v11.*` stay byte for byte.
- v13 `pairs-v13.sql`: header (`header-pairs-v13`), `head-v13`, `syms-pairs-v13` (the go-live constant, set), `front-pairs-v13`, `engine-head-v4`, `engine-closes`, `engine-rec-v4`, `back1-v13`, `guard-pairs-v13`, `dayend-pairs-v13`, `back2-v13`, `--sub SQLNAME=pairs.sql`; `stocks-v13.sql`: `header-stocks-v13`, `stocks-v13`. No markers but `{{START_MS}}` / `{{END_MS}}`. A v13 build must leave every v3 to v12 file, `pairs1h-v11.*`, the v9 migration and `src/install-v9*.sql` byte for byte as they were (`git status`; v13.4). Then `python3 -I bench/structure13.py`.

`src/assemble.py` concatenates parts, replaces `{{NAME}}` given with `--sub NAME=VALUE`, and with `--strip` removes full-line comments, blank lines and leading blanks (the `.min.sql` files). Every comment in a part is a full line starting with `--`. Run the structural checks of section 1 again after a rebuild (markers once each, ASCII, no `;`).
