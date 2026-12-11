-- stocks-v20 (README.md v20; signal-alerts v53, 2026-12-11, the owner's two instructions of that day, neither measured first: v53 (first answer 03:42 UTC)
-- cancels gold's 15-minute chart and judges everything else on the 1-hour chart; v54 (first answer 13:22 UTC) judges gold on the 30-minute chart after all).
-- stocks-v20 is stocks-v16 with the chart of each row chosen by the time the row was judged: v53 judges EVERY share on its 1-hour chart under
-- stockmacd_12_26_9_w600_1h_fade100of120_in_v9 (the follows stay the '15min' stockmacd rows). sw_ms = STOCK_SW = 1796961000000 (2026-12-11 03:50:00 UTC),
-- after the last row v52 could write and before the first share row v53 could write: v52 last answered 03:41:00 UTC (its last share reads were due on
-- the 03:35 and 03:40 closes; its 03:41 stocks run starts Yahoo reads until 29 s after its start, each cut at 5 s or at the run's 30 s, and claims a row
-- after a read; the run itself may start late, so a v52 row may be created after 03:41:30, about 03:41:35 to 03:41:40 by estimate, not measured);
-- v53 first answered 03:42:00, and no share is due on its 1-hour chart before 04:00 (Tokyo's 1-hour closes run 11:30 JST, then
-- 13:00 JST = 04:00 UTC; New York closed). A row created before it is v52's: its share's chart, id and longest bar from the map ch (v45 to v52's, as
-- stocks-v16); a row created at or after it is v53's: '1h', the 1-hour v9 id and 3600 s. Why created_at: production writes a share's row in the run that
-- judged the bar (the claim, index.ts mailerFor -> claimRow, a POST with no created_at, so the column's default now() of public.signal_alerts is the moment of
-- that run); closed_at is the bar's end (it says nothing of which version judged it: a Tokyo bar is judged about 15 minutes after its end, Yahoo's delay);
-- sent_at is set after the send and is empty on a row that was not sent. Made by src/mk20.py from stocks-v16, each change counted on the code lines: the CTE
-- sw; sr's chart, want_rule and max_len by n.after_sw (a.created_at >= sw_ms); the SUMMARY's chart, the charts the share's rows of the day were judged on
-- ('15min,1h' on the switch day), or for a share with other-id rows only the chart in force at the day's end; the RUN row's name 'stocks.sql v20', switch_utc
-- and chart_after_switch '1h' ('charts' stays the map before the switch). interval_not_its_chart, rule_not_its_chart and closed_at_not_within_its_bar now read:
-- not the chart / id / length in force when the row was judged. Every comment below this block is stocks-v16's (and below its header stocks-v13's): where it
-- gives a share's chart from the map, that holds for rows created before sw_ms only. Nothing is recounted (the shares' bars are not stored).
-- stocks-v16 (README.md v16; signal-alerts v49, 2026-12-06, the owner: the emails judged at 100% instead of 96%, not measured first) is stocks-v13 with the
-- share 0.96 made 1 (the MACD line is at the share only when it is itself the edge of the newest 120 bars' pane) and the ids and the RUN name made v49's
-- ('stockmacd' v9, tag fade100of120), by src/mk100.py, each change counted on the code lines. Every comment below this block is stocks-v13's: where it says 96%,
-- fade96of120 or the old version numbers, read 100%, fade100of120 and v49's ids. The 100% rule has not been measured.
-- stocks-v13.sql  -  the morning check of the MACD fade e-mails of the SHARES, each on its own chart (signal-alerts v45): 4063.T, 6861.T, 7974.T, 8035.T, META and TSLA on
-- the 1-hour chart (rule stockmacd_12_26_9_w600_1h_fade96of120_in_v6), 7203.T, 8306.T and MSFT on the 30-minute chart (rule stockmacd_12_26_9_w600_30min_fade96of120_in_v8),
-- 7267.T, 8058.T and 9983.T on the 5-minute chart (rule stockmacd_12_26_9_w600_5min_fade96of120_in_v7), every other share on the 15-minute chart (rule
-- stockmacd_12_26_9_w600_15min_fade96of120_in_v5).
-- ONE read-only statement (WITH ... SELECT) for mcp__Supabase__execute_sql. Replace the two markers START_MS and END_MS (each written once, in double curly braces, in the first CTE) by the epoch
-- milliseconds of the range: the same GMO day as pairs-v13 / gold-v11, (X-2d) 21:00 UTC .. (X-1d) 21:00 UTC, END_MS = START_MS + 86400000; a row belongs to the range by its
-- bar's OPEN (bar_time). Nothing else is to be edited. It has no go-live constant: it reads rows only; it is sent for the GMO days from key 20261130 on (README.md v13.1).
-- The shares' bars are not stored, so NOTHING IS RECOUNTED: an entry production missed, a mail at a bar with no entry, a wrong side or a wrong price cannot be seen here
-- (rows against mails only). What is checked are the rows of public.signal_alerts themselves, per bar: one side a bar (other_side), one entry in every row of the bar
-- (entries_differ), no stop and no target (stop_or_target), the row on its share's own chart (interval_not_its_chart: a row not on its share's chart, '1h', '30min',
-- '5min' or '15min') and under that chart's id (rule_not_its_chart), closed_at within the share's longest bar after the open (closed_at_not_within_its_bar: 1 hour on
-- '1h', 30 minutes on '30min', 10 minutes on '5min' (Tokyo's 15:20 bar), 15 minutes on '15min'; stockBarEnd), and, as for the pairs, rows not sent (not_sent) and more
-- rows than followers (dup). Every share is followed by its '15min' subscription row, those of the twelve shares too
-- (signal-alerts/index.ts stockSweep hands their followers the signal of the share's own chart): that row is expected, not a finding.
-- It is stocks-v12.sql with the chart map (ch: stocks.ts STOCKMACD_CHART_OF), the four ids and those per-chart bounds.
-- It reads no user_id / event_id / e-mail address and writes nothing.
-- Result: the same columns as pairs-v13.sql: row_type (RUN | SUMMARY | LINE), instrument, bar_open_utc, side, verdict, data (json). See README.md (section v13).
with
-- The ONLY two inputs: bar OPEN time in [START_MS, END_MS), epoch milliseconds (the Routine writes the numbers in place of the two markers). One GMO day (21:00 UTC to 21:00 UTC)
-- holds one Tokyo session and one New York session. range_ok = the range is one whole GMO day (24 h, starting at 21:00 UTC); keys as in pairs-v13.
p as (select {{START_MS}}::bigint as start_ms, {{END_MS}}::bigint as end_ms),
pp as (
  select start_ms, end_ms,
         to_char(to_timestamp((start_ms + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_first,
         to_char(to_timestamp((end_ms - 1 + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_last,
         (end_ms - start_ms = 86400000 and start_ms % 86400000 = 75600000) as range_ok
  from p
),
-- v13 (signal-alerts v45, each share on its own chart). ch = the shares judged on a chart other than the 15-minute one, with that chart's rule id and the longest length of
-- its bars: stocks.ts STOCKMACD_CHART_OF (the owner's decisions: Shin-Etsu Chemical on 1-hour bars, 2026-11-27, signal-alerts v43; the other ten on 2026-11-29, v44 and
-- v45): 4063.T, 6861.T, 7974.T, 8035.T, META and TSLA on '1h'; 7203.T, 8306.T and MSFT on '30min'; 7267.T, 8058.T and 9983.T on '5min'. stockmacdRuleId(chart) =
-- fadeRuleId("stockmacd", chart, STOCKMACD_FADE_VERSION_OF[chart]), STOCKMACD_FADE_VERSION_OF = {"5min": 7, "15min": 5, "30min": 8, "1h": 6}. stockBarEnd on '1h': an hour
-- after the open, or half an hour for Tokyo's 11:00 and 15:00 bars and New York's 15:30 bar, or the session's end when earlier: so within (0, 3600] s; on '30min': 30
-- minutes after the open (Tokyo's 11:30 auction bar to 12:00, its 15:00 bar to the closing auction, New York's 15:30 bar to its close), or the session's end when earlier:
-- so within (0, 1800] s; on '5min': 5 minutes after the open, 10 minutes for Tokyo's 15:20 bar (it ends at the closing auction, 15:30): so within (0, 600] s. Every other
-- share is on the 15-minute chart (stockmacdChartOf's default, STOCKMACD_INTERVALS[0]) under stockmacd_12_26_9_w600_15min_fade96of120_in_v5 (stockmacdRuleId("15min")), its bars
-- within (0, 900] s (stockBarEnd on '15min'). v45 first answered on Sunday 2026-11-29 (README.md v13.9 gives the time read from the run's records), before Tokyo's first
-- session of GMO day 20261130 (Monday 00:00 UTC) and New York's (Monday 14:30 UTC); v43 and v44 judged no share's bar before it (no session from v43's first answer,
-- Sunday 08:04 UTC, on), so this one map holds for every day this statement is sent for (README.md v13.8, v13.9).
ch as (select * from (values ('4063.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600), ('6861.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600),
                             ('7203.T', '30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9', 1800), ('7267.T', '5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 600),
                             ('7974.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600), ('8035.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600),
                             ('8058.T', '5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 600), ('8306.T', '30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9', 1800),
                             ('9983.T', '5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 600), ('META', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600),
                             ('MSFT', '30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9', 1800), ('TSLA', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600)) v(pair, chart, rule, max_len)),
                             sw as (select 1796961000000::bigint as sw_ms),
-- every row of THE SHARES' FADE RULE under any chart's id (v5, v6, v7, v8; any interval and any share: a row on another chart than its share's, or under another chart's id, is
-- told) whose bar opened in the range; no user_id / event_id is read. chart / want_rule / max_len = the share's own chart, its id and its bars' longest length (ch, else
-- the 15-minute chart's). len_s = closed_at - bar_time (stockBarEnd: this checks only that it lies within (0, max_len], not which of the lengths is due); lag_s = sent_at -
-- closed_at
sr as (
  select a.pair, a.side, (extract(epoch from a.bar_time) * 1000)::bigint as ot, a.interval as iv, a.rule, a.entry, a.stop, a.target, a.status,
         extract(epoch from (a.closed_at - a.bar_time)) as len_s, extract(epoch from (a.sent_at - a.closed_at)) as lag_s,
         case when n.after_sw then '1h' else coalesce(c.chart, '15min') end as chart, case when n.after_sw then 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9' else coalesce(c.rule, 'stockmacd_12_26_9_w600_15min_fade100of120_in_v9') end as want_rule, case when n.after_sw then 3600 else coalesce(c.max_len, 900) end as max_len
  from public.signal_alerts a left join ch c on c.pair = a.pair cross join lateral (select a.created_at >= to_timestamp((select sw_ms from sw) / 1000.0) as after_sw) n, pp
  where a.kind = 'signal' and a.rule in ('stockmacd_12_26_9_w600_15min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9')
    and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
),
-- subscriptions now (count only): the shares' 15-minute stockmacd subscriptions, which v45 reads for every share (index.ts stockSweep: interval=eq.15min), those of the
-- shares in ch included: each one's '15min' row is its follow (each follower is handed the signal of its share's chart, stockmacdChartOf), expected, not a finding; for the
-- RUN row, any stockmacd subscription on another interval (read by no run of v43, v44 or v45)
subs as (select pair, count(*) as n from public.signal_alert_subscriptions where interval = '15min' and rule = 'stockmacd' group by pair),
-- the stockmacd rows in the range under any OTHER rule id than v5, v6, v7 and v8 (v40's stockmacd_12_26_9_w600_1h_fade96of120_in_v4, not used again; a renamed rule): counted, never compared
othr as (
  select a.pair, count(*) as n
  from public.signal_alerts a, pp
  where a.kind = 'signal' and a.rule like 'stockmacd%' and a.rule not in ('stockmacd_12_26_9_w600_15min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9')
    and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
  group by a.pair
),
-- one line per bar (share, bar open) with rows of the rule. n_sides = how many sides its rows have (production mails one side a bar: mailRide reads the bar's rows whatever
-- their side); n_entries = how many different entries its rows hold (every follower of a bar gets the same price in, the bar's close: one); n_st = rows with a stop or a target
-- (the fade states neither); n_iv = rows whose interval is not the share's chart (a 4063.T row on '15min', an 8306.T row on '15min', another share's on '1h', '30min'
-- or '5min': v45 judges each share on its own chart only); n_id = rows under another chart's id than the share's (a 4063.T row under v5, v7 or v8, an 8306.T row under v5,
-- v6 or v7, another share's under v6, v7 or v8); n_len = rows whose closed_at is not within the share's bar length after the open (this checks the longest length only: a 5-minute share's row
-- closed 10 minutes after the open of a bar that is not Tokyo's 15:20 bar is not told)
sb as (
  select r.pair, r.ot, count(*) as n_rows, count(*) filter (where r.status = 'sent') as n_sent, string_agg(distinct r.status, ',') as statuses,
         count(distinct r.side) as n_sides, string_agg(distinct r.side, ',') as sides,
         count(distinct r.entry) as n_entries, count(*) filter (where r.entry is null) as n_entry_null, min(r.entry) as entry, max(r.entry) as entry_max,
         count(*) filter (where r.stop is not null or r.target is not null) as n_st,
         count(*) filter (where r.iv is distinct from r.chart) as n_iv, count(*) filter (where r.rule <> r.want_rule) as n_id,
         count(*) filter (where not coalesce(r.len_s > 0 and r.len_s <= r.max_len, false)) as n_len, max(r.chart) as chart,
         min(r.lag_s) as lag_min, max(r.lag_s) as lag_max
  from sr r
  group by r.pair, r.ot
),
-- the verdict of each bar: ok, or check with the parts that failed (why)
ln as (
  select b.*, coalesce(s.n, 0) as subs,
         concat_ws(';',
           case when b.n_sides > 1 then 'other_side' end,
           case when b.n_entries > 1 or b.n_entry_null > 0 then 'entries_differ' end,
           case when b.n_st > 0 then 'stop_or_target' end,
           case when b.n_iv > 0 then 'interval_not_its_chart' end,
           case when b.n_id > 0 then 'rule_not_its_chart' end,
           case when b.n_len > 0 then 'closed_at_not_within_its_bar' end,
           case when b.n_rows > b.n_sent then 'not_sent' end,
           case when b.n_rows > greatest(coalesce(s.n, 0), 1) then 'dup' end) as parts
  from sb b left join subs s on s.pair = b.pair
),
-- the shares listed: those with rows of the rule or of another stockmacd rule in the range, each with its own chart
sh as (select q.pair, coalesce((select string_agg(distinct r.chart, ',' order by r.chart) from sr r where r.pair = q.pair), case when (select sw_ms from sw) < (select end_ms from pp) then '1h' else coalesce(c.chart, '15min') end) as chart from (select pair from ln union select pair from othr) q left join ch c on c.pair = q.pair),
cnt as (
  select h.pair, h.chart, coalesce(s.n, 0) as subs, coalesce(o.n, 0) as other_rows,
         count(l.ot) as bars, coalesce(sum(l.n_rows), 0) as mail_rows, coalesce(sum(l.n_rows - l.n_sent), 0) as not_sent_rows,
         count(l.ot) filter (where l.n_sides > 1) as other_side, count(l.ot) filter (where l.n_entries > 1 or l.n_entry_null > 0) as entries_differ,
         coalesce(sum(l.n_st), 0) as stop_or_target, coalesce(sum(l.n_iv), 0) as interval_odd, coalesce(sum(l.n_id), 0) as rule_odd, coalesce(sum(l.n_len), 0) as closed_at_odd,
         count(l.ot) filter (where l.n_rows > greatest(coalesce(s.n, 0), 1)) as dups,
         count(l.ot) filter (where l.sides = 'BUY') as buy_bars, count(l.ot) filter (where l.sides = 'SELL') as sell_bars,
         min(l.lag_min) as lag_min, max(l.lag_max) as lag_max
  from sh h
  left join ln l on l.pair = h.pair
  left join subs s on s.pair = h.pair
  left join othr o on o.pair = h.pair
  group by h.pair, h.chart, s.n, o.n
),
u as (
  -- one SUMMARY row per share listed
  select 1 as o1, 0::bigint as o2, row_number() over (order by c.pair) as o3, 'SUMMARY'::text as row_type, c.pair as instrument, null::text as bar_open_utc, null::text as side,
         case when pp.range_ok and att.t = '' then 'OK' when not pp.range_ok then 'BAD_RANGE' else 'CHECK' end as verdict,
         json_strip_nulls(json_build_object(
           'chart', c.chart, 'bars', c.bars, 'buy_bars', c.buy_bars, 'sell_bars', c.sell_bars, 'mail_rows', c.mail_rows, 'not_sent_rows', c.not_sent_rows, 'duplicates', c.dups,
           'other_side', c.other_side, 'entries_differ', c.entries_differ, 'stop_or_target', c.stop_or_target,
           'interval_not_its_chart', c.interval_odd, 'rule_not_its_chart', c.rule_odd, 'closed_at_not_within_its_bar', c.closed_at_odd,
           'lag_min_s', round(c.lag_min::numeric, 3), 'lag_max_s', round(c.lag_max::numeric, 3),
           'subscriptions', c.subs, 'other_stockmacd_rows', c.other_rows, 'attention', nullif(att.t, ''))) as data
  from cnt c cross join pp
  cross join lateral (select concat_ws('; ',
      case when c.other_side > 0 then 'other_side=' || c.other_side end, case when c.entries_differ > 0 then 'entries_differ=' || c.entries_differ end,
      case when c.stop_or_target > 0 then 'stop_or_target=' || c.stop_or_target end, case when c.interval_odd > 0 then 'interval_not_its_chart=' || c.interval_odd end,
      case when c.rule_odd > 0 then 'rule_not_its_chart=' || c.rule_odd end, case when c.closed_at_odd > 0 then 'closed_at_not_within_its_bar=' || c.closed_at_odd end,
      case when c.not_sent_rows > 0 then 'not_sent_rows=' || c.not_sent_rows end, case when c.dups > 0 then 'dup=' || c.dups end,
      case when c.bars > 0 and c.subs = 0 then 'no_subscription_row' end,
      case when c.other_rows > 0 then 'other_stockmacd_rule_rows=' || c.other_rows end) as t) att
  union all
  -- one LINE per bar with rows of the rule
  select 2, l.ot, dense_rank() over (order by l.pair), 'LINE', l.pair, to_char(to_timestamp(l.ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), l.sides,
         case when l.parts = '' then 'ok' else 'check' end,
         json_strip_nulls(json_build_object(
           'chart', l.chart, 'mail_rows', l.n_rows, 'mail_status', l.statuses, 'subscriptions', l.subs, 'entry', l.entry, 'entry_max', case when l.entry_max <> l.entry then l.entry_max end,
           'entries', l.n_entries, 'rows_without_entry', nullif(l.n_entry_null, 0), 'stop_or_target_rows', nullif(l.n_st, 0),
           'interval_not_its_chart_rows', nullif(l.n_iv, 0), 'rule_not_its_chart_rows', nullif(l.n_id, 0), 'closed_at_not_within_its_bar_rows', nullif(l.n_len, 0),
           'lag_min_s', round(l.lag_min::numeric, 3), 'lag_max_s', round(l.lag_max::numeric, 3), 'why', nullif(l.parts, ''))) as data
  from ln l
  union all
  -- the run itself (last in this list, so that elapsed_s is read after everything else was done; shown first)
  select 0, 0, 0, 'RUN', null, null, null, 'info',
         json_build_object('sql', 'stocks.sql v20', 'rule', 'stockmacd_12_26_9_w600_15min_fade100of120_in_v9', 'rule_1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 'rule_5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 'rule_30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9',
           'charts', (select string_agg(pair || ':' || chart, ',' order by pair) from ch), 'switch_utc', (select to_char(to_timestamp(sw_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') from sw), 'chart_after_switch', '1h', 'keys', pp.k_first || '..' || pp.k_last,
           'range_utc', to_char(to_timestamp(pp.start_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' .. ' || to_char(to_timestamp(pp.end_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
           'range_is_one_gmo_day', pp.range_ok, 'db_now_utc', to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
           'recounted', false,
           'shares_followed_15min', (select count(*) from subs), 'subscriptions_15min', (select coalesce(sum(n), 0) from subs),
           'stockmacd_subscriptions_not_15min', (select count(*) from public.signal_alert_subscriptions where rule = 'stockmacd' and interval <> '15min'),
           'lines', (select count(*) from ln), 'elapsed_s', round(extract(epoch from clock_timestamp() - statement_timestamp())::numeric, 2),
           -- the md5 and length of the statement text AS THE DATABASE RECEIVED IT (the tool appends a comment after a blank line: cut off), as in pairs-v13
           'sql_md5', md5(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)), 'sql_chars', length(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)))
  from pp
)
select row_type, instrument, bar_open_utc, side, verdict, data from u order by o1, o2, o3
