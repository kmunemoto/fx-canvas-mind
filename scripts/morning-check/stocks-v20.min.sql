with
p as (select {{START_MS}}::bigint as start_ms, {{END_MS}}::bigint as end_ms),
pp as (
select start_ms, end_ms,
to_char(to_timestamp((start_ms + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_first,
to_char(to_timestamp((end_ms - 1 + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_last,
(end_ms - start_ms = 86400000 and start_ms % 86400000 = 75600000) as range_ok
from p
),
ch as (select * from (values ('4063.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600), ('6861.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600),
('7203.T', '30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9', 1800), ('7267.T', '5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 600),
('7974.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600), ('8035.T', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600),
('8058.T', '5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 600), ('8306.T', '30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9', 1800),
('9983.T', '5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 600), ('META', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600),
('MSFT', '30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9', 1800), ('TSLA', '1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 3600)) v(pair, chart, rule, max_len)),
sw as (select 1796961000000::bigint as sw_ms),
sr as (
select a.pair, a.side, (extract(epoch from a.bar_time) * 1000)::bigint as ot, a.interval as iv, a.rule, a.entry, a.stop, a.target, a.status,
extract(epoch from (a.closed_at - a.bar_time)) as len_s, extract(epoch from (a.sent_at - a.closed_at)) as lag_s,
case when n.after_sw then '1h' else coalesce(c.chart, '15min') end as chart, case when n.after_sw then 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9' else coalesce(c.rule, 'stockmacd_12_26_9_w600_15min_fade100of120_in_v9') end as want_rule, case when n.after_sw then 3600 else coalesce(c.max_len, 900) end as max_len
from public.signal_alerts a left join ch c on c.pair = a.pair cross join lateral (select a.created_at >= to_timestamp((select sw_ms from sw) / 1000.0) as after_sw) n, pp
where a.kind = 'signal' and a.rule in ('stockmacd_12_26_9_w600_15min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9')
and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
),
subs as (select pair, count(*) as n from public.signal_alert_subscriptions where interval = '15min' and rule = 'stockmacd' group by pair),
othr as (
select a.pair, count(*) as n
from public.signal_alerts a, pp
where a.kind = 'signal' and a.rule like 'stockmacd%' and a.rule not in ('stockmacd_12_26_9_w600_15min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9')
and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
group by a.pair
),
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
select 2, l.ot, dense_rank() over (order by l.pair), 'LINE', l.pair, to_char(to_timestamp(l.ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), l.sides,
case when l.parts = '' then 'ok' else 'check' end,
json_strip_nulls(json_build_object(
'chart', l.chart, 'mail_rows', l.n_rows, 'mail_status', l.statuses, 'subscriptions', l.subs, 'entry', l.entry, 'entry_max', case when l.entry_max <> l.entry then l.entry_max end,
'entries', l.n_entries, 'rows_without_entry', nullif(l.n_entry_null, 0), 'stop_or_target_rows', nullif(l.n_st, 0),
'interval_not_its_chart_rows', nullif(l.n_iv, 0), 'rule_not_its_chart_rows', nullif(l.n_id, 0), 'closed_at_not_within_its_bar_rows', nullif(l.n_len, 0),
'lag_min_s', round(l.lag_min::numeric, 3), 'lag_max_s', round(l.lag_max::numeric, 3), 'why', nullif(l.parts, ''))) as data
from ln l
union all
select 0, 0, 0, 'RUN', null, null, null, 'info',
json_build_object('sql', 'stocks.sql v20', 'rule', 'stockmacd_12_26_9_w600_15min_fade100of120_in_v9', 'rule_1h', 'stockmacd_12_26_9_w600_1h_fade100of120_in_v9', 'rule_5min', 'stockmacd_12_26_9_w600_5min_fade100of120_in_v9', 'rule_30min', 'stockmacd_12_26_9_w600_30min_fade100of120_in_v9',
'charts', (select string_agg(pair || ':' || chart, ',' order by pair) from ch), 'switch_utc', (select to_char(to_timestamp(sw_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') from sw), 'chart_after_switch', '1h', 'keys', pp.k_first || '..' || pp.k_last,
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
