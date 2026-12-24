with recursive
p as (select p_start::bigint as start_ms, p_end::bigint as end_ms),
pp as (
select start_ms, end_ms,
to_char(to_timestamp((start_ms + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_first,
to_char(to_timestamp((end_ms - 1 + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_last,
to_char((to_timestamp((start_ms + 10800000) / 1000.0) at time zone 'UTC')::date - 40, 'YYYYMMDD') as from_key,
(end_ms - start_ms = 86400000 and start_ms % 86400000 = 75600000) as range_ok
from p
),
syms as (
select * from (values
('USD_JPY', 'USD/JPY', 1, 1797800400000::bigint, 3, 1797854940000::bigint, 359.999::float8),
('EUR_JPY', 'EUR/JPY', 2, 1797800400000::bigint, 3, 1797854940000::bigint, 359.999::float8),
('AUD_JPY', 'AUD/JPY', 3, 1797800400000::bigint, 3, 1797854940000::bigint, 359.999::float8),
('EUR_USD', 'EUR/USD', 4, 1797800400000::bigint, 5, 1797854940000::bigint, 359.999::float8),
('AUD_USD', 'AUD/USD', 5, 1797800400000::bigint, 5, 1797854940000::bigint, 359.999::float8)
) v(symbol, pair, ord, live_ms, d, v55_ms, catch_s)
),
ph as (select symbol, null::bigint as ot from syms where false),
files as (
select f.symbol, f.price_type, f.date_key, f.body,
case when jsonb_typeof(f.body -> 'data') = 'array' then jsonb_array_length(f.body -> 'data') else 0 end as nbars,
case when f.body ->> 'responsetime' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z$' then (f.body ->> 'responsetime')::timestamptz end as resp,
(extract(epoch from to_date(f.date_key, 'YYYYMMDD'))::bigint - 10800) * 1000 as key_start_ms
from public.gmo_kline_files f, pp
where f.interval = '1hour' and f.price_type in ('BID', 'ASK') and f.symbol in (select symbol from syms)
and f.date_key between pp.from_key and pp.k_last
),
rows_ as (
select f.symbol, f.price_type, f.date_key, f.key_start_ms, e.pos, e.x ->> 'openTime' as ot_s, e.x ->> 'open' as o_s, e.x ->> 'high' as h_s, e.x ->> 'low' as l_s, e.x ->> 'close' as c_s
from files f
cross join lateral jsonb_array_elements(case when jsonb_typeof(f.body -> 'data') = 'array' then f.body -> 'data' else '[]'::jsonb end) with ordinality as e(x, pos)
),
rows2 as (
select *, coalesce(ot_s ~ '^[0-9]{1,15}$' and o_s ~ '^[0-9]+(\.[0-9]+)?$' and h_s ~ '^[0-9]+(\.[0-9]+)?$' and l_s ~ '^[0-9]+(\.[0-9]+)?$' and c_s ~ '^[0-9]+(\.[0-9]+)?$', false) as ok from rows_
),
parsed as (
select symbol, price_type, date_key, key_start_ms, pos, ok,
case when ok then ot_s::bigint end as ot, case when ok then c_s::float8 end as cl,
case when ok then h_s::float8 end as hi, case when ok then l_s::float8 end as lo
from rows2
),
bid as (select symbol, date_key, pos, ot, cl as bc, hi as bh, lo as bl from parsed where price_type = 'BID' and ok),
ask as (select distinct on (symbol, ot) symbol, ot, cl as ac, hi as ah, lo as al from parsed where price_type = 'ASK' and ok order by symbol, ot, date_key desc, pos desc),
mg0 as (
select distinct on (b.symbol, b.ot) b.symbol, b.ot, b.date_key, b.pos, (b.bc + a.ac) / 2 as m8,
(b.bh + a.ah) / 2 as h8, (b.bl + a.al) / 2 as l8, b.bc, a.ac, b.bh, b.bl, a.ah, a.al
from bid b join ask a on a.symbol = b.symbol and a.ot = b.ot
where not (a.ac < b.bc)
order by b.symbol, b.ot, b.date_key, b.pos
),
mg as (select *, row_number() over (partition by symbol order by date_key, ot, pos) as seq from mg0),
mc as (
select symbol, ot, seq, m8, h8, l8, bc, ac, bh, bl, ah, al,
extract(dow from to_timestamp(ot / 1000.0) at time zone 'UTC') as dw0, extract(hour from to_timestamp(ot / 1000.0) at time zone 'UTC') as hr0,
extract(dow from to_timestamp((ot + 3599999) / 1000.0) at time zone 'UTC') as dw1, extract(hour from to_timestamp((ot + 3599999) / 1000.0) at time zone 'UTC') as hr1
from mg
),
us as (
select m.symbol, m.ot, m.seq, m.m8, y.d, m.h8, m.l8, m.bc, m.ac, m.bh, m.bl, m.ah, m.al
from mc m join syms y on y.symbol = m.symbol
where not ((m.dw0 = 6 or (m.dw0 = 5 and m.hr0 >= 22) or (m.dw0 = 0 and m.hr0 < 21)) and (m.dw1 = 6 or (m.dw1 = 5 and m.hr1 >= 22) or (m.dw1 = 0 and m.hr1 < 21)))
),
hsrc as (select symbol, ot, 'gmo'::text as src, 60 as k, h8, l8, d from us where ot >= (select start_ms from pp) and ot < (select end_ms from pp)),
paid as (select symbol, ot, ac as paid_buy, bc as paid_sell, bh, bl, ah, al from us where ot >= (select start_ms from pp) and ot < (select end_ms from pp)),
kk as (select symbol, ot, seq, m8, d, case when m8 > 0 then floor(ln(m8) / ln(2::float8))::int else 0 end as k0 from us),
k1 as (
select symbol, ot, seq, m8, d,
case when m8 >= power(2::float8, k0 + 1) then k0 + 1 when m8 < power(2::float8, k0) then k0 - 1 else k0 end as k
from kk
),
fx as (select symbol, ot, seq, d, k, (least(m8, 1e15::float8) * power(2::float8, 52 - k))::bigint as mant from k1),
r0 as (select symbol, ot, seq, d, k, mant, (10::float8 ^ d)::numeric as p10, (1::bigint << least(greatest(52 - k, 0), 62))::numeric as den from fx),
r1 as (select symbol, ot, seq, d, k, mant, p10, mant::numeric * p10 as num, den from r0),
r as (
select symbol, ot, seq, d,
(div(num, den) + case when 2 * mod(num, den) >= den then 1 else 0 end) / p10 as cn,
(mant < 4503599627370496 or mant >= 9007199254740992 or 52 - k < 0 or 52 - k > 62) as bad
from r1
),
s as (select symbol, ot, d, row_number() over (partition by symbol order by seq) as rn, cn, cn::float8 as c, bad from r),
w as (select symbol, rn as jr, ot from s where rn >= 600 and ot >= (select start_ms from pp) and ot < (select end_ms from pp)),
closes as (select symbol, array_agg(c order by rn) as arr from s group by symbol),
rec(symbol, jr, ot, t, c, acc12, e12, acc26, e26, m, acc9, sg, ta, tb, tp, bp, mp, e12_p, e26_p, sg_p, ta_p, tb_p) as (
select w.symbol, w.jr, w.ot, 0, cl.arr[w.jr - 599], cl.arr[w.jr - 599], null::float8, cl.arr[w.jr - 599], null::float8, null::float8, null::float8, null::float8,
0::float8, 0::float8, 0::float8, 0::float8, null::float8, null::float8, null::float8, null::float8, null::float8, null::float8
from w join closes cl on cl.symbol = w.symbol
union all
select r.symbol, r.jr, r.ot, r.t + 1, sn.c,
case when r.t + 1 <= 11 then r.acc12 + sn.c else r.acc12 end,
x.ne12,
case when r.t + 1 <= 25 then r.acc26 + sn.c else r.acc26 end,
x.ne26,
y.nm,
z.nacc9,
z.nsg,
case when r.t + 1 >= 480 then greatest(r.ta, y.nm, z.nsg, y.nm - z.nsg) else r.ta end,
case when r.t + 1 >= 480 then least(r.tb, y.nm, z.nsg, y.nm - z.nsg) else r.tb end,
case when r.t + 1 between 479 and 598 then greatest(r.tp, y.nm, z.nsg, y.nm - z.nsg) else r.tp end,
case when r.t + 1 between 479 and 598 then least(r.bp, y.nm, z.nsg, y.nm - z.nsg) else r.bp end,
case when r.t + 1 = 598 then y.nm else r.mp end,
r.e12, r.e26, r.sg, r.ta, r.tb
from rec r join closes cl on cl.symbol = r.symbol
cross join lateral (select cl.arr[r.jr - 598 + r.t] as c) sn
cross join lateral (select
case when r.t + 1 < 11 then null::float8 when r.t + 1 = 11 then (r.acc12 + sn.c) / 12.0::float8
else (2.0::float8 / 13.0::float8) * sn.c + (1 - (2.0::float8 / 13.0::float8)) * r.e12 end as ne12,
case when r.t + 1 < 25 then null::float8 when r.t + 1 = 25 then (r.acc26 + sn.c) / 26.0::float8
else (2.0::float8 / 27.0::float8) * sn.c + (1 - (2.0::float8 / 27.0::float8)) * r.e26 end as ne26) x
cross join lateral (select case when r.t + 1 >= 25 then x.ne12 - x.ne26 end as nm) y
cross join lateral (select
case when r.t + 1 < 25 then null::float8 when r.t + 1 = 25 then y.nm when r.t + 1 <= 33 then r.acc9 + y.nm else r.acc9 end as nacc9,
case when r.t + 1 < 33 then null::float8 when r.t + 1 = 33 then (r.acc9 + y.nm) / 9.0::float8
else (2.0::float8 / 10.0::float8) * y.nm + (1 - (2.0::float8 / 10.0::float8)) * r.sg end as nsg) z
where r.t < 599
),
fin as materialized (
select symbol, ot, jr, m, sg, (m - sg) as h, ta as tn, tb as bn, tp, bp, mp, c as clo, e12_p, e26_p, sg_p, ta_p, tb_p
from rec where t = 599
),
hv as (
select u.symbol, u.ot, u.src, u.k, u.d, q.w, case q.w when 'h' then u.h8 else u.l8 end as v8
from hsrc u cross join (values ('h'), ('l')) q(w)
),
hk as (select symbol, ot, src, k, d, w, v8, case when v8 > 0 then floor(ln(v8) / ln(2::float8))::int else 0 end as k0 from hv where v8 is not null),
hk1 as (
select symbol, ot, src, k, d, w, v8, case when v8 >= power(2::float8, k0 + 1) then k0 + 1 when v8 < power(2::float8, k0) then k0 - 1 else k0 end as kx
from hk
),
hfx as (select symbol, ot, src, k, d, w, kx, (least(v8, 1e15::float8) * power(2::float8, 52 - kx))::bigint as mant from hk1),
hr0 as (select symbol, ot, src, k, d, w, kx, mant, (10::float8 ^ d)::numeric as p10, (1::bigint << least(greatest(52 - kx, 0), 62))::numeric as den from hfx),
hl as (
select symbol, ot, src, k, d, w,
(div(mant::numeric * p10, den) + case when 2 * mod(mant::numeric * p10, den) >= den then 1 else 0 end) / p10 as vn,
(mant < 4503599627370496 or mant >= 9007199254740992 or 52 - kx < 0 or 52 - kx > 62) as bad
from hr0
),
tq as (
select f.symbol, f.ot, h.src, h.k, z.zside, q.dk, x.xv, b.nm, e.edge,
case z.zside when 'top' then e.edge > 0 and b.nm >= 1::float8 * e.edge else e.edge < 0 and b.nm <= 1::float8 * e.edge end as raw
from fin f
cross join (values ('top', 'h'), ('bottom', 'l')) z(zside, w)
join hl h on h.symbol = f.symbol and h.ot = f.ot and h.w = z.w and not h.bad
cross join (values (-2), (0), (2)) q(dk)
cross join lateral (select (h.vn + q.dk / (10::float8 ^ h.d)::numeric)::float8 as xv) x
cross join lateral (select (2.0::float8 / 13.0::float8) * x.xv + (1 - (2.0::float8 / 13.0::float8)) * f.e12_p as ne12,
(2.0::float8 / 27.0::float8) * x.xv + (1 - (2.0::float8 / 27.0::float8)) * f.e26_p as ne26) a
cross join lateral (select a.ne12 - a.ne26 as nm) b
cross join lateral (select (2.0::float8 / 10.0::float8) * b.nm + (1 - (2.0::float8 / 10.0::float8)) * f.sg_p as nsg) g
cross join lateral (select case z.zside when 'top' then greatest(f.ta_p, b.nm, g.nsg, b.nm - g.nsg) else least(f.tb_p, b.nm, g.nsg, b.nm - g.nsg) end as edge) e
),
ts as (
select symbol, ot, src, k, zside, bool_or(raw) filter (where dk = 0) as raw, (bool_or(raw) filter (where dk = -2)) <> (bool_or(raw) filter (where dk = 2)) as near,
max(xv) filter (where dk = 0) as x, max(nm) filter (where dk = 0) as m, max(edge) filter (where dk = 0) as edge
from tq group by symbol, ot, src, k, zside
),
fx2 as (
select f.symbol, y.pair, f.ot, f.jr, y.d, y.ord, y.live_ms, y.v55_ms, y.catch_s, f.m, f.sg, f.tn, f.bn,
case when p.ot is null then f.clo end as clo,
(f.tp > 0 and f.mp >= 1::float8 * f.tp) as p_top, (f.bp < 0 and f.mp <= 1::float8 * f.bp) as p_bot,
(p.ot is not null) as phantom,
not (c.q >= 162000000 and c.q < 338400000) as ib, not (c.q >= 158400000 and c.q < 334800000) as cu,
(f.ot < y.v55_ms and y.v55_ms < f.ot + 3600000) as v55b,
power(10::float8, -y.d) as tick
from fin f join syms y on y.symbol = f.symbol
left join ph p on p.symbol = f.symbol and p.ot = f.ot
cross join lateral (select f.ot % 604800000 as q) c
),
sx as (select * from s where not exists (select 1 from ph where ph.symbol = s.symbol and ph.ot = s.ot)),
sstat as (
select y.symbol, count(s.rn) as history_bars,
count(s.rn) filter (where s.ot >= pp.start_ms and s.ot < pp.end_ms) as day_bars,
count(s.rn) filter (where s.bad) + (select count(*) from hl where hl.symbol = y.symbol and hl.bad) as bad_mantissas,
min(s.rn) filter (where s.ot >= pp.start_ms and s.ot < pp.end_ms) as first_day_rank,
min(s.ot) filter (where s.ot >= pp.start_ms and s.ot < pp.end_ms) as first_day_ot,
max(s.ot) filter (where s.ot >= pp.start_ms and s.ot < pp.end_ms) as last_day_ot
from syms y cross join pp left join sx s on s.symbol = y.symbol
group by y.symbol
),
lv as (
select x.symbol, x.ot, coalesce(tt.raw, false) and not x.p_top as g_top, coalesce(tb.raw, false) and not x.p_bot as g_bot,
coalesce(tt.raw, false) as raw_top, coalesce(tb.raw, false) as raw_bot,
tt.x as hi, tb.x as lo, null::float8 as tw_hi, null::float8 as tw_lo, null::float8 as tk_hi, null::float8 as tk_lo,
tt.m as m_top, tt.edge as e_top, tb.m as m_bot, tb.edge as e_bot, coalesce(tt.near, false) as near_top, coalesce(tb.near, false) as near_bot,
case when coalesce(tt.raw, false) and not x.p_top then 'gmo' end as src_top, case when coalesce(tb.raw, false) and not x.p_bot then 'gmo' end as src_bot,
'gmo'::text as src_all, null::int as k_top, null::int as k_bot, true as has_min, false as tw_top, false as tw_bot
from fx2 x
left join ts tt on tt.symbol = x.symbol and tt.ot = x.ot and tt.src = 'gmo' and tt.k = 60 and tt.zside = 'top'
left join ts tb on tb.symbol = x.symbol and tb.ot = x.ot and tb.src = 'gmo' and tb.k = 60 and tb.zside = 'bottom'
),
ex as (
select l.*, x.pair, x.p_top, x.p_bot, x.v55b,
l.g_top and c.cnt as a_top, l.g_bot and c.cnt as a_bot, l.g_top as all_top, l.g_bot as all_bot,
case when l.g_top and l.g_bot then 'BOTH' when l.g_top then 'SELL' else 'BUY' end as sd,
case when not c.cnt then 'not_mailable' when l.g_top and l.g_bot then 'both' when c.c_cu then 'missing' else 'unchecked' end as unmailed_as,
case when not c.cnt then case when not x.ib and not x.cu then 'weekend_window' else 'before_v55' end
when not (l.g_top and l.g_bot) and not c.c_cu then 'weekend_last_bar' end as why0,
case when not c.cnt then case when not x.ib and not x.cu then 'weekend_window' else 'before_v55' end else '' end as why_top,
case when not c.cnt then case when not x.ib and not x.cu then 'weekend_window' else 'before_v55' end else '' end as why_bot
from lv l join fx2 x on x.symbol = l.symbol and x.ot = l.ot
cross join lateral (select (x.ib and x.v55_ms < x.ot + 3600000) as c_ib, (x.cu and x.v55_ms < x.ot + 3600000 + 360000) as c_cu) c0
cross join lateral (select c0.c_ib, c0.c_cu, (c0.c_ib or c0.c_cu) as cnt) c
where l.g_top or l.g_bot
),
bnd as (select symbol, ot from lv where raw_top or raw_bot),
mr as (
select a.pair, a.side, (extract(epoch from a.bar_time) * 1000)::bigint as ot, a.status, a.entry, a.stop, a.target,
extract(epoch from (a.closed_at - a.bar_time)) as seen_s, extract(epoch from (a.sent_at - a.closed_at)) as lag_s,
coalesce((c.dw = 5 and c.hr >= 21) or c.dw = 6 or (c.dw = 0 and c.hr < 22), true) as wk
from public.signal_alerts a
cross join pp
cross join lateral (select extract(dow from a.closed_at at time zone 'UTC') as dw, extract(hour from a.closed_at at time zone 'UTC') as hr) c
where a.kind = 'signal' and a.interval = '1h' and a.rule = 'macdx_12_26_9_w600_1h_fade100of120_in_v16'
and a.pair in (select pair from syms)
and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
),
mx as (
select r.*, y.symbol, coalesce(r.seen_s < 3600, false) as in_bar,
(r.seen_s is null or r.seen_s < 0 or r.seen_s > 3600 + y.catch_s or r.wk) as cl_odd,
case when coalesce(r.seen_s < 3600, false) and pd.ot is not null and r.entry is not null
then not (case r.side when 'SELL' then r.entry between pd.bl and pd.bh else r.entry between pd.al and pd.ah end) else false end as entry_out,
(pd.ot is null or r.entry is null) as entry_unk,
case when not coalesce(r.seen_s < 3600, false) and pd.ot is not null and r.entry is not null
then round(((r.entry - case r.side when 'SELL' then pd.paid_sell else pd.paid_buy end) * power(10::float8, y.d))::numeric)::int end as diff,
false as src_odd
from mr r join syms y on y.pair = r.pair
left join paid pd on pd.symbol = y.symbol and pd.ot = r.ot
),
mails as (
select pair, side, ot, count(*) as n_rows, count(*) filter (where status = 'sent') as n_sent, string_agg(distinct status, ',') as statuses,
min(lag_s) as lag_min, max(lag_s) as lag_max, min(entry) as entry, max(entry) as entry_max,
count(*) filter (where stop is not null or target is not null) as n_st,
count(*) filter (where in_bar) as n_in, count(*) filter (where not in_bar) as n_after, min(seen_s) as seen_min, max(seen_s) as seen_max,
count(*) filter (where cl_odd) as n_cl_odd, count(*) filter (where entry_out) as n_entry_out, count(*) filter (where entry_unk) as n_entry_unk,
(array_agg(diff order by abs(diff) desc nulls last))[1] as diff_ticks, count(*) filter (where diff <> 0) as n_diff,
count(*) filter (where src_odd) as n_src_odd
from mx group by pair, side, ot
),
msides as (select pair, ot, count(*) as n_sides from mails group by pair, ot having count(*) > 1),
subs as (select pair, count(*) as n from public.signal_alert_subscriptions where interval = '1h' and rule = 'macdx' group by pair),
othr as (
select a.pair, count(*) as n
from public.signal_alerts a, pp
where a.kind = 'signal' and a.rule like 'macdx%' and not (a.interval = '1h' and a.rule = 'macdx_12_26_9_w600_1h_fade100of120_in_v16')
and a.pair in (select pair from syms)
and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
group by a.pair
),
wstat as (
select y.symbol, (select count(*) from fx2 f where f.symbol = y.symbol and not f.phantom) as windows, (select count(*) from bnd b where b.symbol = y.symbol) as band_bars,
(select count(*) from ex e where e.symbol = y.symbol) as exp_fires, (select count(*) from ex e where e.symbol = y.symbol and e.sd = 'BOTH') as both_bars
from syms y
),
dates as (
select to_char(d, 'YYYYMMDD') as dk
from pp, generate_series(to_date(pp.from_key, 'YYYYMMDD')::timestamp, to_date(pp.k_last, 'YYYYMMDD')::timestamp, interval '1 day') d
where extract(dow from d) <> 0
),
gmiss as (
select q.symbol, count(*) as n,
string_agg(q.dk || '/' || q.t, ' ' order by q.dk, q.t) filter (where q.r <= 6) || case when count(*) > 6 then ' ... (+' || (count(*) - 6) || ' more)' else '' end as keys
from (
select y.symbol, dt.dk, pt.t, row_number() over (partition by y.symbol order by dt.dk, pt.t) as r
from syms y cross join dates dt cross join (values ('BID'), ('ASK')) pt(t)
where not exists (select 1 from files f where f.symbol = y.symbol and f.date_key = dt.dk and f.price_type = pt.t)
) q
group by q.symbol
),
gfile as (
select y.symbol,
count(f.date_key) filter (where f.price_type = 'BID' and f.date_key between pp.k_first and pp.k_last) as files_bid,
count(f.date_key) filter (where f.price_type = 'ASK' and f.date_key between pp.k_first and pp.k_last) as files_ask,
coalesce(sum(f.nbars) filter (where f.price_type = 'BID' and f.date_key between pp.k_first and pp.k_last), 0) as bars_bid,
coalesce(sum(f.nbars) filter (where f.price_type = 'ASK' and f.date_key between pp.k_first and pp.k_last), 0) as bars_ask,
count(f.date_key) as files_loaded,
count(f.date_key) filter (where f.nbars > 0 and f.resp < (to_date(f.date_key, 'YYYYMMDD') + interval '21 hours') at time zone 'UTC' and f.date_key between pp.k_first and pp.k_last) as early_key_files,
count(f.date_key) filter (where f.nbars > 0 and f.resp < (to_date(f.date_key, 'YYYYMMDD') + interval '21 hours') at time zone 'UTC') as early_files_all
from syms y cross join pp left join files f on f.symbol = y.symbol
group by y.symbol
),
grow as (
select y.symbol, count(r.symbol) filter (where not r.ok) as unparsable_rows,
count(r.symbol) filter (where r.ok and r.date_key between pp.k_first and pp.k_last and (r.ot < r.key_start_ms or r.ot >= r.key_start_ms + 86400000)) as rows_outside_day
from syms y cross join pp left join parsed r on r.symbol = y.symbol
group by y.symbol
),
gmerge as (
select y.symbol,
(select count(*) from (select distinct b.symbol, b.ot from bid b where b.symbol = y.symbol) q) - (select count(*) from mg where mg.symbol = y.symbol)
+ (select count(*) from ask a where a.symbol = y.symbol and not exists (select 1 from bid b where b.symbol = a.symbol and b.ot = a.ot)) as merge_dropped,
(select count(*) from mg where mg.symbol = y.symbol) - (select count(*) from us where us.symbol = y.symbol) as closure_dropped,
(select count(*) from (select 1 from parsed pr where pr.symbol = y.symbol and pr.ok group by pr.price_type, pr.ot having count(*) > 1) q) as dup_ots
from syms y
),
gd as (
select y.symbol,
case when gf.files_bid = 0 or gf.files_ask = 0 then 'NO_DATA'
when ss.day_bars = 0 then 'NO_DATA'
when not pp.range_ok then 'BAD_RANGE'
else 'ok' end as status,
case when gf.files_bid = 0 or gf.files_ask = 0 then 'no BID/ASK 1hour file for key ' || pp.k_first || '..' || pp.k_last || ' in public.gmo_kline_files (a day not over yet, not stored yet, or no trading): nothing was recounted'
when ss.day_bars = 0 then 'files found but 0 bars in the range (a Saturday key, a holiday): nothing to recount'
when not pp.range_ok then 'the range is not one whole GMO day (24 h from 21:00 UTC): check START_MS / END_MS'
else null end as why,
concat_ws('; ',
case when gf.files_bid <> gf.files_ask or gf.bars_bid <> gf.bars_ask then 'bid_ask_files_or_bars_differ' end,
case when gf.early_key_files > 0 then 'key_file_answered_before_day_end(cut copy?)=' || gf.early_key_files end,
case when coalesce(gm.n, 0) > 0 then 'history_files_missing=' || gm.n end,
case when gr.unparsable_rows > 0 then 'unparsable_rows=' || gr.unparsable_rows end,
case when gx.merge_dropped > 0 then 'merge_dropped=' || gx.merge_dropped end,
case when gx.closure_dropped > 0 then 'closure_dropped=' || gx.closure_dropped end,
case when gr.rows_outside_day > 0 then 'rows_outside_key_day(day roll moved?)=' || gr.rows_outside_day end,
case when gx.dup_ots > 0 then 'duplicate_bars=' || gx.dup_ots end,
case when ss.day_bars > 0 and ss.first_day_rank < 600 then 'history_shorter_than_600_before_day' end,
case when coalesce(sb.n, 0) = 0 then 'no_subscription_row' end,
case when coalesce(ot.n, 0) > 0 then 'other_macdx_1h_rule_rows=' || ot.n end) as warn,
json_build_object(
'files_bid', gf.files_bid, 'files_ask', gf.files_ask, 'bars_in_files_bid', gf.bars_bid, 'bars_in_files_ask', gf.bars_ask,
'files_loaded', gf.files_loaded, 'files_expected', (select count(*) * 2 from dates), 'missing_files', gm.keys,
'early_key_files', gf.early_key_files, 'early_files_all', gf.early_files_all,
'bars_before_day', ss.first_day_rank - 1, 'history_ok', coalesce(ss.first_day_rank >= 600, false),
'unparsable_rows', gr.unparsable_rows, 'rows_outside_day', gr.rows_outside_day,
'merge_dropped', gx.merge_dropped, 'closure_dropped', gx.closure_dropped, 'duplicate_bars', gx.dup_ots,
'subscriptions', coalesce(sb.n, 0), 'other_macdx_1h_rows', coalesce(ot.n, 0)) as guard
from syms y cross join pp
join gfile gf on gf.symbol = y.symbol
join grow gr on gr.symbol = y.symbol
join gmerge gx on gx.symbol = y.symbol
join sstat ss on ss.symbol = y.symbol
left join gmiss gm on gm.symbol = y.symbol
left join subs sb on sb.pair = y.pair
left join othr ot on ot.pair = y.pair
),
extra_reasons as (select null::text as pair, null::bigint as ot, null::text as reason where false),
dayend as (
select y.symbol, (ss.day_bars > 0 and ss.last_day_ot <> pp.end_ms - 3600000) as cut
from syms y cross join pp join sstat ss on ss.symbol = y.symbol
),
j as (
select e.pair, e.ot, m.side, true as has_exp, true as has_mail, m.n_rows, m.n_sent, m.statuses, m.lag_min, m.lag_max, m.entry, m.entry_max, m.n_st,
m.n_in, m.n_after, m.seen_min, m.seen_max, m.n_cl_odd, m.n_entry_out, m.n_entry_unk, m.diff_ticks, m.n_diff, m.n_src_odd
from ex e join mails m on m.pair = e.pair and m.ot = e.ot and ((m.side = 'SELL' and e.all_top) or (m.side = 'BUY' and e.all_bot))
union all
select e.pair, e.ot, e.sd, true, false, null::bigint, null::bigint, null::text, null::numeric, null::numeric, null::float8, null::float8, 0::bigint,
0::bigint, 0::bigint, null::numeric, null::numeric, 0::bigint, 0::bigint, 0::bigint, null::int, 0::bigint, 0::bigint
from ex e
where not exists (select 1 from mails m where m.pair = e.pair and m.ot = e.ot and ((m.side = 'SELL' and e.all_top) or (m.side = 'BUY' and e.all_bot)))
union all
select m.pair, m.ot, m.side, false, true, m.n_rows, m.n_sent, m.statuses, m.lag_min, m.lag_max, m.entry, m.entry_max, m.n_st,
m.n_in, m.n_after, m.seen_min, m.seen_max, m.n_cl_odd, m.n_entry_out, m.n_entry_unk, m.diff_ticks, m.n_diff, m.n_src_odd
from mails m
where not exists (select 1 from ex e where e.pair = m.pair and e.ot = m.ot and ((m.side = 'SELL' and e.all_top) or (m.side = 'BUY' and e.all_bot)))
),
j2 as (
select j.*, y.symbol, y.ord, y.live_ms, y.d, coalesce(sb.n, 0) as subs,
x.ot as x_ot, x.clo as x_clo, x.tick as x_tick, x.phantom as x_ph, x.v55b as x_v55b, x.p_top as x_p_top, x.p_bot as x_p_bot,
e.sd as e_sd, e.a_top, e.a_bot, e.unmailed_as, e.why0, e.why_top, e.why_bot,
l.hi, l.lo, l.tw_hi, l.tw_lo, l.tk_hi, l.tk_lo, l.m_top, l.e_top, l.m_bot, l.e_bot, l.near_top, l.near_bot, l.src_top, l.src_bot, l.src_all, l.k_top, l.k_bot,
l.has_min, l.tw_top, l.tw_bot, l.raw_top, l.raw_bot,
case j.side when 'SELL' then coalesce(pd.paid_sell, x.clo) when 'BUY' then coalesce(pd.paid_buy, x.clo) end as x_paid,
(ms.ot is not null) as other_side
from j join syms y on y.pair = j.pair
left join subs sb on sb.pair = j.pair
left join fx2 x on x.symbol = y.symbol and x.ot = j.ot
left join lv l on l.symbol = y.symbol and l.ot = j.ot
left join ex e on e.symbol = y.symbol and e.ot = j.ot
left join paid pd on pd.symbol = y.symbol and pd.ot = j.ot
left join msides ms on ms.pair = j.pair and ms.ot = j.ot
),
v0 as (
select j2.*, concat_ws(';',
case when j2.ot < j2.live_ms then 'before_go_live' end,
case when j2.subs = 0 then 'no_subscription' end,
(select string_agg(r.reason, ';') from extra_reasons r where r.pair = j2.pair and r.ot = j2.ot)) as breasons,
case j2.side when 'SELL' then not coalesce(j2.a_top, false) when 'BUY' then not coalesce(j2.a_bot, false) else false end as uncounted,
case j2.side when 'SELL' then j2.why_top when 'BUY' then j2.why_bot end as side_why
from j2
),
verdicts as (
select v1.*,
case when has_exp and has_mail then (case when n_rows > n_sent then 'not_sent' when n_rows > greatest(subs, 1) then 'dup' else 'ok' end)
when has_exp then (case when breasons <> '' then 'not_mailable' else unmailed_as end)
when x_ot is null then 'unchecked'
when n_in > 0 and not coalesce(has_min, true) and not coalesce(case side when 'SELL' then tw_top else tw_bot end, false) then 'unchecked'
else 'extra' end as verdict,
nullif(concat_ws(';', nullif(breasons, ''), case when unmailed_as = 'not_mailable' then why0 end), '') as nm_reasons,
case when has_exp and not has_mail and breasons = '' and unmailed_as = 'unchecked' then why0
when not has_exp and x_ot is null then 'no_window'
when not has_exp and n_in > 0 and not coalesce(has_min, true) and not coalesce(case side when 'SELL' then tw_top else tw_bot end, false) then 'no_minutes' end as uc_why,
nullif(concat_ws(';', nullif(breasons, ''), case when uncounted then nullif(side_why, '') end), '') as ok_reasons
from v0 v1
),
cnt as (
select y.symbol,
count(v.pair) filter (where v.verdict in ('ok', 'not_sent', 'dup')) as matched,
count(v.pair) filter (where v.verdict = 'missing') as missing,
count(v.pair) filter (where v.verdict = 'extra') as extra,
count(v.pair) filter (where v.verdict = 'unchecked') as unchecked,
count(v.pair) filter (where v.verdict = 'not_mailable') as not_mailable,
count(v.pair) filter (where v.verdict = 'both') as both_unmailed,
count(v.pair) filter (where v.verdict = 'dup') as dups,
coalesce(sum(v.n_diff), 0) as entry_diff, coalesce(sum(v.n_entry_out), 0) as entry_out, coalesce(sum(v.n_entry_unk), 0) as entry_unk,
coalesce(sum(v.n_cl_odd), 0) as cl_odd, coalesce(sum(v.n_src_odd), 0) as src_odd,
coalesce(sum(v.n_in), 0) as rows_in, coalesce(sum(v.n_after), 0) as rows_after, min(v.seen_min) as seen_min, max(v.seen_max) as seen_max,
coalesce(sum(v.n_rows), 0) as mail_rows, count(v.pair) filter (where v.has_mail) as mail_signals,
coalesce(sum(v.n_rows - v.n_sent), 0) as not_sent_rows,
min(v.lag_min) as lag_min, max(v.lag_max) as lag_max,
(select string_agg(z.r || ':' || z.n, ';' order by z.r) from (select x.r, count(*) as n from verdicts w cross join lateral unnest(string_to_array(w.nm_reasons, ';')) x(r)
where w.symbol = y.symbol and w.verdict = 'not_mailable' group by x.r) z) as nm_why,
(select string_agg(z.r || ':' || z.n, ';' order by z.r) from (select w.uc_why as r, count(*) as n from verdicts w
where w.symbol = y.symbol and w.verdict = 'unchecked' group by w.uc_why) z) as uc_why,
count(distinct v.ot) filter (where v.other_side) as other_side_bars,
coalesce(sum(v.n_st), 0) as st_rows
from syms y left join verdicts v on v.symbol = y.symbol
group by y.symbol
),
u as (
select 1 as o1, y.ord::bigint as o2, 0::bigint as o3, 'SUMMARY'::text as row_type, y.pair as instrument, null::text as bar_open_utc, null::text as side,
case when gd.status <> 'ok' then gd.status when att.t <> '' then 'CHECK' else 'OK' end as verdict,
json_build_object(
'history_bars', ss.history_bars, 'day_bars', ss.day_bars,
'first_bar_utc', to_char(to_timestamp(ss.first_day_ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
'last_bar_utc', to_char(to_timestamp(ss.last_day_ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
'windows', ws.windows, 'bad_mantissas', ss.bad_mantissas,
'band_bars', ws.band_bars, 'expected_fires', ws.exp_fires, 'both_bars', ws.both_bars,
'not_mailable', c.not_mailable, 'not_mailable_why', c.nm_why,
'mail_rows', c.mail_rows, 'mail_signals', c.mail_signals, 'matched', c.matched, 'both_unmailed', c.both_unmailed,
'missing', c.missing, 'extra', c.extra, 'unchecked', c.unchecked, 'unchecked_why', c.uc_why,
'not_sent_rows', c.not_sent_rows, 'duplicates', c.dups, 'entry_differs', c.entry_diff, 'entry_outside_bar', c.entry_out, 'entry_unchecked', c.entry_unk,
'closed_at_outside_window', c.cl_odd, 'rows_in_bar', c.rows_in, 'rows_after_close', c.rows_after,
'seen_min_s', round(c.seen_min::numeric, 3), 'seen_max_s', round(c.seen_max::numeric, 3),
'other_side', c.other_side_bars, 'stop_or_target', c.st_rows,
'lag_min_s', round(c.lag_min::numeric, 3), 'lag_max_s', round(c.lag_max::numeric, 3), 'rows_not_by_their_source', c.src_odd,
'attention', nullif(att.t, ''), 'no_data_why', gd.why, 'guard', gd.guard) as data
from syms y cross join pp
join gd on gd.symbol = y.symbol join sstat ss on ss.symbol = y.symbol join wstat ws on ws.symbol = y.symbol join cnt c on c.symbol = y.symbol join dayend de on de.symbol = y.symbol
cross join lateral (select (select count(*) from us where us.symbol = y.symbol and us.ot % 3600000 <> 0 and us.ot >= pp.start_ms and us.ot < pp.end_ms) as off_hour) oh
cross join lateral (select concat_ws('; ',
case when c.missing > 0 then 'missing=' || c.missing end, case when c.extra > 0 then 'extra=' || c.extra end,
case when c.unchecked > 0 then 'unchecked=' || c.unchecked end, case when c.not_sent_rows > 0 then 'not_sent_rows=' || c.not_sent_rows end,
case when c.dups > 0 then 'dup=' || c.dups end, case when c.entry_diff > 0 then 'entry_differs=' || c.entry_diff end,
case when c.entry_out > 0 then 'entry_outside_bar=' || c.entry_out end, case when c.cl_odd > 0 then 'closed_at_outside_window=' || c.cl_odd end,
case when c.other_side_bars > 0 then 'other_side=' || c.other_side_bars end, case when c.st_rows > 0 then 'stop_or_target=' || c.st_rows end,
case when c.src_odd > 0 then 'rows_not_by_their_source=' || c.src_odd end,
case when ss.bad_mantissas > 0 then 'bad_mantissas=' || ss.bad_mantissas end,
case when ws.windows < ss.day_bars then 'bars_without_600_window=' || (ss.day_bars - ws.windows) end,
case when de.cut then 'last_day_bar_not_at_day_end' end,
case when ss.day_bars > 0 and (ss.last_day_ot - ss.first_day_ot) / 3600000 + 1 > ss.day_bars then 'day_hours_missing=' || ((ss.last_day_ot - ss.first_day_ot) / 3600000 + 1 - ss.day_bars) end,
case when oh.off_hour > 0 then 'bars_off_the_hour=' || oh.off_hour end,
nullif(gd.warn, '')) as t) att
union all
select 2, f.ot, f.ord::bigint, 'LINE', f.pair, to_char(to_timestamp(f.ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), f.side, f.verdict,
json_strip_nulls(json_build_object(
'mail_rows', f.n_rows, 'mail_status', f.statuses, 'lag_min_s', round(f.lag_min::numeric, 3), 'lag_max_s', round(f.lag_max::numeric, 3),
'entry', f.entry, 'entry_max', case when f.entry_max <> f.entry then f.entry_max end,
'paid', f.x_paid, 'close', f.x_clo, 'entry_diff_ticks', f.diff_ticks,
'seen', case when f.n_in > 0 and f.n_after > 0 then 'in_bar,after_close' when f.n_in > 0 then 'in_bar' when f.n_after > 0 then 'after_close' end,
'seen_min_s', round(f.seen_min::numeric, 3), 'seen_max_s', round(f.seen_max::numeric, 3),
'high', f.hi, 'low', f.lo, 'high_twelve', f.tw_hi, 'low_twelve', f.tw_lo, 'high_ticks', f.tk_hi, 'low_ticks', f.tk_lo,
'macd', case f.side when 'SELL' then f.m_top when 'BUY' then f.m_bot end,
'top', case when f.side in ('SELL', 'BOTH') then f.e_top end, 'bottom', case when f.side in ('BUY', 'BOTH') then f.e_bot end,
'mark', case f.side when 'SELL' then f.e_top when 'BUY' then f.e_bot end,
'mark_dist_ticks', round(((case f.side when 'SELL' then f.m_top - f.e_top when 'BUY' then f.e_bot - f.m_bot end) / f.x_tick)::numeric, 1),
'band_before', case when (case f.side when 'SELL' then f.x_p_top when 'BUY' then f.x_p_bot end) then true end,
'near_edge', case f.side when 'SELL' then f.near_top when 'BUY' then f.near_bot else f.near_top or f.near_bot end,
'both', case when f.e_sd = 'BOTH' then true end,
'src', case f.side when 'SELL' then f.src_top when 'BUY' then f.src_bot else f.src_all end,
'k_first', case f.side when 'BUY' then f.k_bot else f.k_top end, 'k_other', case f.side when 'BUY' then f.k_top else f.k_bot end,
'phantom', case when f.x_ph then true end, 'v55_began_in_bar', case when f.x_v55b then true end,
'other_side', case when f.other_side then true end, 'stop_or_target_rows', nullif(f.n_st, 0),
'entry_outside_bar_rows', nullif(f.n_entry_out, 0), 'closed_at_outside_window_rows', nullif(f.n_cl_odd, 0),
'entry_unchecked_rows', nullif(f.n_entry_unk, 0), 'rows_not_by_their_source', nullif(f.n_src_odd, 0),
'why', nullif(concat_ws('; ', case f.verdict
when 'not_mailable' then f.nm_reasons
when 'missing' then 'no row in signal_alerts for a touch production would have mailed'
when 'dup' then 'rows ' || f.n_rows || ' > subscriptions ' || f.subs
when 'unchecked' then case f.uc_why
when 'weekend_last_bar' then 'weekend_last_bar: opened Friday 20:00 UTC, judged only while it formed (no catch-up); whether the touch came before its last read cannot be told'
when 'no_minutes' then 'no_minutes: rows seen in the bar, no recorded minute of it'
else 'no_window: no window for this bar (not in the data, or fewer than 600 bars before it)' end
when 'extra' then case when f.e_sd in ('SELL', 'BUY') and f.e_sd <> f.side then 'recount has the OPPOSITE entry (' || f.e_sd || ')'
when case f.side when 'SELL' then f.raw_top and f.x_p_top else f.raw_bot and f.x_p_bot end
then 'the bar before closed at the ' || case f.side when 'SELL' then 'top' else 'bottom' end || ' (no new entry)'
when case f.side when 'SELL' then f.e_top <= 0 else f.e_bot >= 0 end
then 'no ' || case f.side when 'SELL' then 'top band (nothing above' else 'bottom band (nothing below' end || ' zero in the 120 bars)'
else 'recount: the ' || case f.side when 'SELL' then 'high does not put the line at the top' else 'low does not put the line at the bottom' end end
when 'ok' then case when f.ok_reasons is not null then 'mailed although ' || f.ok_reasons end
when 'not_sent' then case when f.ok_reasons is not null then 'also ' || f.ok_reasons end end,
case when f.other_side then 'other_side: rows of both sides (one side a bar)' end,
case when f.n_st > 0 then 'stop_or_target: ' || f.n_st || ' row(s)' end,
case when f.n_entry_out > 0 then 'entry_outside_bar: ' || f.n_entry_out || ' row(s)' end,
case when f.n_cl_odd > 0 then 'closed_at_outside_window: ' || f.n_cl_odd || ' row(s)' end,
case when f.n_diff > 0 then 'entry_differs: ' || f.n_diff || ' row(s), farthest ' || f.diff_ticks || ' ticks' end,
case when f.n_src_odd > 0 then 'rows_not_by_their_source: ' || f.n_src_odd || ' row(s)' end,
case when f.n_entry_unk > 0 then 'entry_unchecked: ' || f.n_entry_unk || ' row(s)' end), '')))
from verdicts f
union all
select 0, 0, 0, 'RUN', null, null, null, 'info',
json_build_object('sql', 'pairs1h.sql v21', 'rule', 'macdx_12_26_9_w600_1h_fade100of120_in_v16', 'rule_kind', 'touch', 'keys', pp.k_first || '..' || pp.k_last,
'range_utc', to_char(to_timestamp(pp.start_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' .. ' || to_char(to_timestamp(pp.end_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
'range_is_one_gmo_day', pp.range_ok, 'db_now_utc', to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
'go_live_utc', (select to_char(to_timestamp(min(live_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),
'v55_first_utc', (select to_char(to_timestamp(min(v55_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),
'catch_up_window_s', (select min(catch_s) from syms), 'inbar_source', 'GMO 1-hour files (BID/ASK mid)', 'catch_up_source', 'GMO 1-hour files',
'lines', (select count(*) from verdicts), 'elapsed_s', round(extract(epoch from clock_timestamp() - statement_timestamp())::numeric, 2),
'via', 'function mc.pairs1h_v21', 'sql_md5', (select md5(q.prosrc) from pg_catalog.pg_proc q where q.oid = 'mc.pairs1h_v21(bigint,bigint)'::regprocedure), 'sql_chars', (select length(q.prosrc) from pg_catalog.pg_proc q where q.oid = 'mc.pairs1h_v21(bigint,bigint)'::regprocedure))
from pp
)
select row_type, instrument, bar_open_utc, side, verdict, data from u order by o1, o2, o3
