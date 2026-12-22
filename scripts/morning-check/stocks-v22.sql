-- stocks-v22 (scripts/morning-check/README.md v22): the rows of the shares' MACD fade under signal-alerts v55's TOUCH rule, as stocks-v21 (its header says what the
-- rule is and what this check cannot tell), for the same days (from key 20261221: TOUCH_FROM_MS = 1797800400000, 2026-12-20 21:00 UTC). It replaces stocks-v21.
-- What is new: the rows are taken bar by bar, by the open of the bar their bar_time falls in on the share's 1-hour chart (Tokyo's bars open on the hour, New York's at
-- half past it), not by bar_time itself, so two mails for one bar are told whatever bar_time they carry. On 2026-12-21 AMZN's bar of 14:30 UTC was mailed twice
-- (bar_time 14:30:00 and 14:30:41: signal-alerts v55 took Yahoo's last price, stamped with the trade's time, for a bar of its own; inferred from the two rows and the
-- code, Yahoo's answers of those reads were not kept) and stocks-v21 called both rows ok, each the only row of its bar_time. signal-alerts v56 (2026-12-22) writes the
-- bar's open. Told now: bar_time_not_its_open (a row whose bar_time is not its bar's
-- open), bar_times_differ (one bar's rows with more than one bar_time), and dup, other_side and entries_differ by the bar.
-- Built by src/build22.sh (src/assemble.py, then src/mk22.py's checks: no edit). Written from stocks-v21's part.
-- Read-only: reads no user_id, event_id or e-mail address, never touches cron.job or the vault, makes no network call. Nothing of the touch rule has been measured.
with
-- The ONLY two inputs: bar OPEN time in [START_MS, END_MS), epoch milliseconds (the Routine writes the numbers in place of the two markers).
p as (select {{START_MS}}::bigint as start_ms, {{END_MS}}::bigint as end_ms),
pp as (
  select start_ms, end_ms,
         to_char(to_timestamp((start_ms + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_first,
         to_char(to_timestamp((end_ms - 1 + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_last,
         (end_ms - start_ms = 86400000 and start_ms % 86400000 = 75600000) as range_ok
  from p
),
-- signal-alerts v55 (the touch rule, stocks.ts stockTouchOf): every share judged on its 1-hour chart while the bar forms and once more after its close, from the bars
-- that open at or after TOUCH_FROM_MS (FADE_TOUCH_FROM_MS, 2026-12-20 21:00 UTC: the 2026-12-21 sessions' bars are the first). A row's closed_at is the run's clock when the touch was seen (fadeSignal closeMs:
-- nowMs): no earlier than the bar's open. The 45 minutes after the bar's end (STOCK_FRESH_MS) bound the catch-up only (stockBarFresh: the newest closed bar while
-- it is fresh). The forming bar has no such bound: stockTouchOf keeps it forming while Yahoo's last price (market_time) stays inside it, so a share that has not
-- traded since before the bar's end (a halt; a limit lock into Tokyo's lunch break) can be judged in-bar, or a follower left by a failed lookup be mailed, later
-- than the end + 45 minutes (no later than 6 hours: noSession). closed_at_outside_window still takes the end + 45 minutes as the bound: before reading such a row
-- as production's fault, read that share's market_time and forming in the run records (mode "stocks"; README.md v21.2). Tokyo's in-bar reads see Yahoo's
-- prices some 15 minutes late, so a touch seen while Yahoo's bar formed may carry a closed_at after the bar's end.
tc as (select 1797800400000::bigint as from_ms, 2700 as fresh_s),
-- v22: the rows of the shares' id (any interval: a row not on '1h' is told), bar in the range; no user_id / event_id is read. bt = the row's bar_time, ot = the open of
-- the bar it falls in on the share's 1-hour chart (stocks.ts stockBarOpenOf: Tokyo's bars open on the hour, New York's at half past it, in UTC too: both markets are a
-- whole number of hours from UTC, daylight saving or not). Production writes the bar's open there; until signal-alerts v56 it could write the time of Yahoo's last price
-- when that was all it had of the bar, and mail the bar again (AMZN, 2026-12-21: 14:30:00 and 14:30:41 UTC; inferred from the two rows and the code, Yahoo's answers of
-- those reads were not kept)
rw as (
  select z.pair, z.side, z.bt, z.bt - case when z.pair like '%.T' then z.bt % 3600000 else (z.bt - 1800000) % 3600000 end as ot, z.iv, z.entry, z.stop, z.target, z.status, z.closed_at, z.lag_s
  from (
    select a.pair, a.side, (extract(epoch from a.bar_time) * 1000)::bigint as bt, a.interval as iv, a.entry, a.stop, a.target, a.status, a.closed_at,
           extract(epoch from (a.sent_at - a.closed_at)) as lag_s
    from public.signal_alerts a, pp
    where a.kind = 'signal' and a.rule = 'stockmacd_12_26_9_w600_1h_fade100of120_in_v10'
      and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
  ) z
),
-- seen_s = closed_at - the bar's open, lag_s = sent_at - closed_at (seen to sent), end_s = the bar's length on '1h' by stocks.ts stockBarEnd: Tokyo's (symbol ends with
-- .T) 11:00 and 15:00 bars 30 minutes (the lunch break, the closing auction), New York's 15:30 bar 30 minutes (its close), every other bar 60 minutes; and New York's
-- 12:30 bar on the four US_EARLY_CLOSES dates 30 minutes (the session ends 13:00: production shortens it by Yahoo's session end in stockBarEnd; the list is
-- stockTouchDue's, used here as its stand-in)
sr as (
  select r.*, extract(epoch from (r.closed_at - r.o)) as seen_s,
         case when r.pair like '%.T' then case when to_char(r.o at time zone 'Asia/Tokyo', 'HH24:MI') in ('11:00', '15:00') then 1800 else 3600 end
              when to_char(r.o at time zone 'America/New_York', 'HH24:MI') = '15:30' then 1800
              when to_char(r.o at time zone 'America/New_York', 'YYYY-MM-DD') in ('2026-11-27', '2026-12-24', '2027-11-26', '2028-11-24')
                   and to_char(r.o at time zone 'America/New_York', 'HH24:MI') = '12:30' then 1800
              else 3600 end as end_s
  from (select rw.*, to_timestamp(rw.ot / 1000.0) as o from rw) r
),
subs as (select pair, count(*) as n from public.signal_alert_subscriptions where interval = '15min' and rule = 'stockmacd' group by pair),
-- rows of another stockmacd id in the range (v54's close rule v9, a 96% id): a finding from key 20261221
othr as (
  select a.pair, count(*) as n
  from public.signal_alerts a, pp
  where a.kind = 'signal' and a.rule like 'stockmacd%' and a.rule <> 'stockmacd_12_26_9_w600_1h_fade100of120_in_v10'
    and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
  group by a.pair
),
-- per bar (v22: the rows of one bar together, whatever bar_time they carry): the moments its rows were seen at, and those with rows of different prices at the same moment (a follower mailed at a later read has another price:
-- that is right; at one moment the price is one)
sm as (
  select pair, ot, count(*) as moments, count(*) filter (where ne > 1) as n_moment_diff
  from (select pair, ot, closed_at, count(distinct entry) as ne from sr group by pair, ot, closed_at) z
  group by pair, ot
),
sb as (
  select r.pair, r.ot, count(*) as n_rows, count(*) filter (where r.status = 'sent') as n_sent, string_agg(distinct r.status, ',') as statuses,
         count(distinct r.side) as n_sides, string_agg(distinct r.side, ',') as sides,
         count(distinct r.entry) as n_entries, count(*) filter (where r.entry is null) as n_entry_null, min(r.entry) as entry, max(r.entry) as entry_max,
         count(*) filter (where r.stop is not null or r.target is not null) as n_st,
         count(*) filter (where r.iv is distinct from '1h') as n_iv,
         count(*) filter (where not coalesce(r.seen_s >= 0 and r.seen_s <= r.end_s + (select fresh_s from tc), false)) as n_len,
         count(*) filter (where r.ot < (select from_ms from tc)) as n_early,
         count(distinct r.bt) as n_times, count(*) filter (where r.bt <> r.ot) as n_off,
         string_agg(distinct to_char(to_timestamp(r.bt / 1000.0) at time zone 'UTC', 'HH24:MI:SS'), ',') as times,
         count(*) filter (where r.seen_s < r.end_s) as n_in, count(*) filter (where r.seen_s >= r.end_s) as n_after,
         min(r.seen_s) as seen_min, max(r.seen_s) as seen_max, min(r.lag_s) as lag_min, max(r.lag_s) as lag_max
  from sr r
  group by r.pair, r.ot
),
ln as (
  select b.*, coalesce(s.n, 0) as subs, coalesce(m.moments, 0) as moments, coalesce(m.n_moment_diff, 0) as n_moment_diff,
         concat_ws(';',
           case when b.n_sides > 1 then 'other_side' end,
           case when coalesce(m.n_moment_diff, 0) > 0 or b.n_entry_null > 0 then 'entries_differ' end,
           case when b.n_st > 0 then 'stop_or_target' end,
           case when b.n_iv > 0 then 'interval_not_its_chart' end,
           case when b.n_len > 0 then 'closed_at_outside_window' end,
           case when b.n_early > 0 then 'before_touch_rule' end,
           case when b.n_times > 1 then 'bar_times_differ' end,
           case when b.n_off > 0 then 'bar_time_not_its_open' end,
           case when b.n_rows > b.n_sent then 'not_sent' end,
           case when b.n_rows > greatest(coalesce(s.n, 0), 1) then 'dup' end) as parts
  from sb b left join subs s on s.pair = b.pair left join sm m on m.pair = b.pair and m.ot = b.ot
),
cnt as (
  select h.pair, coalesce(s.n, 0) as subs, coalesce(o.n, 0) as other_rows,
         count(l.ot) as bars, coalesce(sum(l.n_rows), 0) as mail_rows, coalesce(sum(l.n_rows - l.n_sent), 0) as not_sent_rows,
         count(l.ot) filter (where l.n_sides > 1) as other_side, count(l.ot) filter (where l.n_moment_diff > 0 or l.n_entry_null > 0) as entries_differ,
         coalesce(sum(l.n_st), 0) as stop_or_target, coalesce(sum(l.n_iv), 0) as interval_odd, coalesce(sum(l.n_len), 0) as closed_at_odd, coalesce(sum(l.n_early), 0) as early,
         coalesce(sum(l.n_in), 0) as rows_in, coalesce(sum(l.n_after), 0) as rows_after, min(l.seen_min) as seen_min, max(l.seen_max) as seen_max,
         count(l.ot) filter (where l.n_rows > greatest(coalesce(s.n, 0), 1)) as dups,
         count(l.ot) filter (where l.n_times > 1) as times_differ, coalesce(sum(l.n_off), 0) as off_open,
         count(l.ot) filter (where l.sides = 'BUY') as buy_bars, count(l.ot) filter (where l.sides = 'SELL') as sell_bars,
         min(l.lag_min) as lag_min, max(l.lag_max) as lag_max
  from (select pair from ln union select pair from othr) h
  left join ln l on l.pair = h.pair
  left join subs s on s.pair = h.pair
  left join othr o on o.pair = h.pair
  group by h.pair, s.n, o.n
),
u as (
  select 1 as o1, 0::bigint as o2, row_number() over (order by c.pair) as o3, 'SUMMARY'::text as row_type, c.pair as instrument, null::text as bar_open_utc, null::text as side,
         case when pp.range_ok and att.t = '' then 'OK' when not pp.range_ok then 'BAD_RANGE' else 'CHECK' end as verdict,
         json_strip_nulls(json_build_object(
           'chart', '1h', 'bars', c.bars, 'buy_bars', c.buy_bars, 'sell_bars', c.sell_bars, 'mail_rows', c.mail_rows, 'not_sent_rows', c.not_sent_rows, 'duplicates', c.dups,
           'other_side', c.other_side, 'entries_differ', c.entries_differ, 'stop_or_target', c.stop_or_target,
           'interval_not_its_chart', c.interval_odd, 'closed_at_outside_window', c.closed_at_odd, 'before_touch_rule', c.early, 'bar_times_differ', c.times_differ, 'bar_time_not_its_open', c.off_open,
           'rows_in_bar', c.rows_in, 'rows_after_end', c.rows_after, 'seen_min_s', round(c.seen_min::numeric, 3), 'seen_max_s', round(c.seen_max::numeric, 3),
           'lag_min_s', round(c.lag_min::numeric, 3), 'lag_max_s', round(c.lag_max::numeric, 3),
           'subscriptions', c.subs, 'other_stockmacd_rows', c.other_rows, 'attention', nullif(att.t, ''))) as data
  from cnt c cross join pp
  cross join lateral (select concat_ws('; ',
      case when c.other_side > 0 then 'other_side=' || c.other_side end, case when c.entries_differ > 0 then 'entries_differ=' || c.entries_differ end,
      case when c.stop_or_target > 0 then 'stop_or_target=' || c.stop_or_target end, case when c.interval_odd > 0 then 'interval_not_its_chart=' || c.interval_odd end,
      case when c.closed_at_odd > 0 then 'closed_at_outside_window=' || c.closed_at_odd end, case when c.early > 0 then 'before_touch_rule=' || c.early end,
      case when c.times_differ > 0 then 'bar_times_differ=' || c.times_differ end, case when c.off_open > 0 then 'bar_time_not_its_open=' || c.off_open end,
      case when c.not_sent_rows > 0 then 'not_sent_rows=' || c.not_sent_rows end, case when c.dups > 0 then 'dup=' || c.dups end,
      case when c.bars > 0 and c.subs = 0 then 'no_subscription_row' end,
      case when c.other_rows > 0 then 'other_stockmacd_rule_rows=' || c.other_rows end) as t) att
  union all
  select 2, l.ot, dense_rank() over (order by l.pair), 'LINE', l.pair, to_char(to_timestamp(l.ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), l.sides,
         case when l.parts = '' then 'ok' else 'check' end,
         json_strip_nulls(json_build_object(
           'chart', '1h', 'mail_rows', l.n_rows, 'mail_status', l.statuses, 'subscriptions', l.subs, 'entry', l.entry, 'entry_max', case when l.entry_max <> l.entry then l.entry_max end,
           'entries', l.n_entries, 'rows_without_entry', nullif(l.n_entry_null, 0), 'stop_or_target_rows', nullif(l.n_st, 0),
           'interval_not_its_chart_rows', nullif(l.n_iv, 0), 'closed_at_outside_window_rows', nullif(l.n_len, 0), 'before_touch_rule_rows', nullif(l.n_early, 0), 'bar_time_not_its_open_rows', nullif(l.n_off, 0), 'bar_times_utc', case when l.n_times > 1 or l.n_off > 0 then l.times end,
           'seen', case when l.n_in > 0 and l.n_after > 0 then 'in_bar,after_end' when l.n_in > 0 then 'in_bar' when l.n_after > 0 then 'after_end' end,
           'seen_min_s', round(l.seen_min::numeric, 3), 'seen_max_s', round(l.seen_max::numeric, 3), 'moments', l.moments,
           'lag_min_s', round(l.lag_min::numeric, 3), 'lag_max_s', round(l.lag_max::numeric, 3), 'why', nullif(l.parts, ''))) as data
  from ln l
  union all
  select 0, 0, 0, 'RUN', null, null, null, 'info',
         json_build_object('sql', 'stocks.sql v22', 'rule', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v10', 'rule_kind', 'touch',
           'touch_from_utc', (select to_char(to_timestamp(from_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from tc), 'window_after_end_s', (select fresh_s from tc),
           'us_early_closes', '2026-11-27,2026-12-24,2027-11-26,2028-11-24', 'bar_opens_utc', 'Tokyo HH:00, New York HH:30', 'keys', pp.k_first || '..' || pp.k_last,
           'range_utc', to_char(to_timestamp(pp.start_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' .. ' || to_char(to_timestamp(pp.end_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
           'range_is_one_gmo_day', pp.range_ok, 'db_now_utc', to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
           'recounted', false,
           'shares_followed_15min', (select count(*) from subs), 'subscriptions_15min', (select coalesce(sum(n), 0) from subs),
           'stockmacd_subscriptions_not_15min', (select count(*) from public.signal_alert_subscriptions where rule = 'stockmacd' and interval <> '15min'),
           'lines', (select count(*) from ln), 'elapsed_s', round(extract(epoch from clock_timestamp() - statement_timestamp())::numeric, 2),
           'sql_md5', md5(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)), 'sql_chars', length(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)))
  from pp
)
select row_type, instrument, bar_open_utc, side, verdict, data from u order by o1, o2, o3
