-- pairs1h-v21 (scripts/morning-check/README.md v21): the morning check of the five pairs' MACD fade under signal-alerts v55's TOUCH rule (the owner, 2026-12-17:
-- 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」, implemented without measuring first), for the GMO days
-- from key 20261221 (bars that OPEN at or after TOUCH_FROM_MS = 1797800400000, 2026-12-20 21:00 UTC, Sunday, the start of the week: FADE_TOUCH_FROM_MS in
-- _shared/macd-fade-touch.ts; the pairs' first such bar is the week's first, opened Sunday 22:00 UTC, its 599 closes before it ending with Friday's bars).
-- Rule id macdx_12_26_9_w600_1h_fade100of120_in_v16 (interval '1h'; gold's rows hold the same id and are told by their pair). The recount: for each bar of the day, the
-- touch with the bar's final high and low (GMO's mid, rounded as the chart rounds) against the state of the 599 closes before it (the engine's row at t = 598) and the
-- bar before at its own close (Zp): a SELL when the high puts the line at the pane's top, a BUY when the low puts it at the bottom, both = no entry. A single-side touch
-- must have a row (the catch-up 0, 3 and 5 minutes after the close sees the final high and low); both sides: either side or no row is right (verdict both when none);
-- the bar opened Friday 20:00 UTC has no catch-up (unchecked weekend_last_bar when unmailed). Every row is checked on its own: seen in the bar or after the close
-- (closed_at - bar_time), its window, its price (in-bar: inside the bar's BID / ASK range; after the close: the BID / ASK close).
-- V55_FIRST_MS = 1797854940000 (v55's first answer; README.md v21.1 says whether it was read from production or is the planned 2026-12-19 01:30 UTC, a release
-- over the weekend before the switch). For the pairs every value up to 2026-12-20 23:05 UTC gives the same verdicts (the catch-up of the week's first bar reads its
-- final high and low up to its close + 5 minutes); only a release that slipped later makes a bar before_v55 (README.md v21.1).
-- Built by src/build21.sh (src/assemble.py and src/mk21.py, which counts its edits of front-pairs-v9.part on the code lines). Made of: head, syms-pairs1h-v21,
-- front-pairs-v9 (with mk21.py's edits), the engine (engine-head-v4, engine-closes, engine-rec-v4), touch-v21, ex-pairs-v21, mails-pairs-v21, back1b-v21,
-- guard-pairs, dayend-pairs-v4, back2-v21. The comments of the reused parts are theirs (where they say "v9" / "v11" or a ride, read this statement's touch rule).
-- Read-only: reads no user_id, event_id or e-mail address, never touches cron.job or the vault, makes no network call. Nothing of the touch rule has been measured.
with recursive
-- The ONLY two inputs: bar OPEN time in [START_MS, END_MS), epoch milliseconds (the Routine writes the numbers in place of the two markers).
p as (select {{START_MS}}::bigint as start_ms, {{END_MS}}::bigint as end_ms),
-- GMO's day starts at 21:00 UTC (06:00 JST), so START_MS + 3 h falls on the key's date. k_first / k_last = the keys of the first and the last instant of the range;
-- from_key = 40 days before (production's own reach back); range_ok = the range is one whole GMO day (24 h, starting at 21:00 UTC).
pp as (
  select start_ms, end_ms,
         to_char(to_timestamp((start_ms + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_first,
         to_char(to_timestamp((end_ms - 1 + 10800000) / 1000.0) at time zone 'UTC', 'YYYYMMDD') as k_last,
         to_char((to_timestamp((start_ms + 10800000) / 1000.0) at time zone 'UTC')::date - 40, 'YYYYMMDD') as from_key,
         (end_ms - start_ms = 86400000 and start_ms % 86400000 = 75600000) as range_ok
  from p
),
-- ===== FRONT (the five pairs, v21: signal-alerts v55's touch rule): public.gmo_kline_files -> us(symbol, ot, seq, m8, d, h8, l8, bc, ac, bh, bl, ah, al), hsrc and paid =====
-- instrument table: GMO symbol, the app's pair name, display order, the instant from which the touch rule was live (live_ms = TOUCH_FROM_MS, signal-alerts v55's
-- FADE_TOUCH_FROM_MS: _shared/macd-fade-touch.ts; v55 judges only the bars that OPEN at or after it), the decimals of the chart's rounding (decimalsOf: 3 on a ...JPY
-- pair, 5 on the others), v55_ms = V55_FIRST_MS (the minute v55 first answered, read from production by the main session: README.md v21.1; planned before the
-- switch, when it changes nothing: a bar is counted when v55 was live before its last read, in-bar or the catch-up) and catch_s = the
-- catch-up's window after the close in seconds (the reads at minutes 0, 3 and 5 after it, gmoIntervalsDue: a row of the catch-up has closed_at - end <= 359.999 s,
-- the minute-5 run's clock being before minute 6).
-- The rest of the FRONT is v9's (front-pairs-v9.part) with src/mk21.py's counted edits: the merged bar's own BID and ASK highs and lows carried to us and paid
-- (bh, bl, ah, al, as given: an in-bar row's entry is the bar's BID close (SELL) or ASK close (BUY) when the touch was seen, so it lies inside them), and hsrc's
-- k = 60 (the whole bar). ph = gold's phantom bar (front-gold-v21.part); the pairs have none.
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
-- the day files of the 40 days up to the last key (1-hour files, BID and ASK)
files as (
  select f.symbol, f.price_type, f.date_key, f.body,
         case when jsonb_typeof(f.body -> 'data') = 'array' then jsonb_array_length(f.body -> 'data') else 0 end as nbars,
         case when f.body ->> 'responsetime' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z$' then (f.body ->> 'responsetime')::timestamptz end as resp,
         (extract(epoch from to_date(f.date_key, 'YYYYMMDD'))::bigint - 10800) * 1000 as key_start_ms
  from public.gmo_kline_files f, pp
  where f.interval = '1hour' and f.price_type in ('BID', 'ASK') and f.symbol in (select symbol from syms)
    and f.date_key between pp.from_key and pp.k_last
),
-- every row of every file, with its place (pos) in the file: parseKlines reads the rows of a file sorted by openTime, equal times keeping their file order
rows_ as (
  select f.symbol, f.price_type, f.date_key, f.key_start_ms, e.pos, e.x ->> 'openTime' as ot_s, e.x ->> 'open' as o_s, e.x ->> 'high' as h_s, e.x ->> 'low' as l_s, e.x ->> 'close' as c_s
  from files f
  cross join lateral jsonb_array_elements(case when jsonb_typeof(f.body -> 'data') = 'array' then f.body -> 'data' else '[]'::jsonb end) with ordinality as e(x, pos)
),
-- a row counts only if openTime/open/high/low/close are plain numbers (production's parseKlines drops the others; a missing field is not a number: ok = false, never NULL)
rows2 as (
  select *, coalesce(ot_s ~ '^[0-9]{1,15}$' and o_s ~ '^[0-9]+(\.[0-9]+)?$' and h_s ~ '^[0-9]+(\.[0-9]+)?$' and l_s ~ '^[0-9]+(\.[0-9]+)?$' and c_s ~ '^[0-9]+(\.[0-9]+)?$', false) as ok from rows_
),
parsed as (
  select symbol, price_type, date_key, key_start_ms, pos, ok,
         case when ok then ot_s::bigint end as ot, case when ok then c_s::float8 end as cl,
         case when ok then h_s::float8 end as hi, case when ok then l_s::float8 end as lo
  from rows2
),
-- mergeSides (track-outcomes/quotes.ts), arrival order = files in ascending key order, inside a file by (openTime, file position):
--   the ASK of a bar is the LAST ASK row for its openTime (a Map built from the ASK rows in arrival order: the newest key, in one file the last row);
--   the BID rows are walked in arrival order and the FIRST one that has an ASK and is not above it (ask < bid skips the row without emitting it, so a later
--   duplicate may still be emitted) is the bar; a bar with no ASK row is dropped (an ASK row with no BID row never appears). Nothing is dropped for a zero close.
-- v9: the same bar's high and low (h8, l8: the mid of the BID row's and the ASK row's, midCandle) and the two closes as given (bc, ac: the ride pays the ask close on a BUY and
--   the bid close on a SELL) are carried along; the engine reads symbol, ot, seq, m8 and d only.
bid as (select symbol, date_key, pos, ot, cl as bc, hi as bh, lo as bl from parsed where price_type = 'BID' and ok),
ask as (select distinct on (symbol, ot) symbol, ot, cl as ac, hi as ah, lo as al from parsed where price_type = 'ASK' and ok order by symbol, ot, date_key desc, pos desc),
mg0 as (
  select distinct on (b.symbol, b.ot) b.symbol, b.ot, b.date_key, b.pos, (b.bc + a.ac) / 2 as m8,
         (b.bh + a.ah) / 2 as h8, (b.bl + a.al) / 2 as l8, b.bc, a.ac, b.bh, b.bl, a.ah, a.al
  from bid b join ask a on a.symbol = b.symbol and a.ot = b.ot
  where not (a.ac < b.bc)
  order by b.symbol, b.ot, b.date_key, b.pos
),
-- the merged list keeps the BID arrival order (never sorted again by production): seq = the place of the emitted BID row in that order
mg as (select *, row_number() over (partition by symbol order by date_key, ot, pos) as seq from mg0),
-- usableBars: drop a bar the market was shut for the whole of (barInsideClosure = isMarketClosed(open) and isMarketClosed(open + 1 h - 1 ms);
-- isMarketClosed = Saturday, Friday from 22:00, Sunday before 21:00, UTC)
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
-- v9: the highs and lows a ride's touch is read from, per bar of the range (unrounded; BACK 1 rounds them as the chart draws them). The pairs have one source, GMO's own bar:
-- the minute's check reads the forming bar's high and low so far from the same feed (rideFormingOf), the catch-up the closed bar's (rideCatchUp), so the final bar's high and low
-- tell whether either could see a touch in the bar.
hsrc as (select symbol, ot, 'gmo'::text as src, 60 as k, h8, l8, d from us where ot >= (select start_ms from pp) and ot < (select end_ms from pp)),
-- v9: what a ride pays at a bar's close (ridePaidAt): the ask close on a BUY, the bid close on a SELL, as given (unrounded)
paid as (select symbol, ot, ac as paid_buy, bc as paid_sell, bh, bl, ah, al from us where ot >= (select start_ms from pp) and ot < (select end_ms from pp)),
-- ===== ENGINE (the same text in pairs-v4.sql and gold-v4.sql): rounded closes -> ranks -> MACD -> the edges of its pane at each judged bar =====
-- Input: us(symbol, ot, seq, m8, d)  = the unrounded mid close m8 (a double) of every usable bar, ot = bar OPEN (epoch ms), seq = its place in the order production keeps
-- (pairs: the merged list's arrival order; gold: the row's order), d = decimals (JPY 3, other pairs 5, gold 2).
-- 1. Rounding: JS  Number(m.toFixed(d))  of the EXACT double m8 (half up on the exact binary value), done with the double's 52-bit mantissa:
--    m8 = mant / 2^(52-k) exactly, k = floor(log2(m8)); n = round_half_up(mant * 10^d / 2^(52-k)); close = n / 10^d. bad = mant outside [2^52, 2^53), or a close that
--    is zero / absurdly small or large (nothing is dropped for it: production keeps such a bar, and bad_mantissas makes it visible; the statement must not stop on it).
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
-- 2. The series, in the order production keeps (seq), rank rn = 1, 2, ... per symbol. A window is the 600 ENTRIES ending at a bar (not 600 hours).
s as (select symbol, ot, d, row_number() over (partition by symbol order by seq) as rn, cn, cn::float8 as c, bad from r),
-- 3. The judged bars: open in [START_MS, END_MS) with a full window (rank >= 600). closes = each symbol's whole series as one array, so that the
--    recursion below looks a close up by its rank (arr[rn]) and never joins the series again (a join inside a recursion can be planned badly).
w as (select symbol, rn as jr, ot from s where rn >= 600 and ot >= (select start_ms from pp) and ot < (select end_ms from pp)),
closes as (select symbol, array_agg(c order by rn) as arr from s group by symbol),
-- 4. MACD(12, 26, 9) of each window as Pine / _shared/pine.ts computes it, on that window's 600 closes alone: SMA seed, then alpha*v + (1-alpha)*prev,
--    same order of double operations as the TypeScript (this step is the v3 text). t = index inside the window (0..599; the close at t has rank jr - 599 + t);
--    acc = running seed sums; m = the blue line (MACD), sg = the orange line (signal), h = m - sg (the bars): all unrounded.
--    The edges of the chart's MACD pane (macd-level.ts zoneAt, without the chart's drawing margin) are kept as running extremes of 0 and of m, sg and h:
--      ta / tb  highest / lowest from t = 480 on: in the last row (t = 599) the 120 positions 480..599 ending at the judged bar, i.e. T(i) and B(i)
--      tp / bp  highest / lowest over t = 479..598 and frozen after that: the 120 positions ending at the bar BEFORE the judged one, T(i-1) and B(i-1)
--      mp       m at t = 598: the blue line one bar earlier, read from the SAME 600-bar computation (as zoneEntryAt reads it)
--    e12_p, e26_p, sg_p, ta_p, tb_p = e12, e26, sg, ta, tb of the row before (in the last row: the state at t = 598), kept so that near_edge can evaluate the
--    last step again for another last close (back1-v4.part).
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
-- 5. The numbers at the last bar of each window (t = 599): m, sg, h and the pane's top / bottom tn / bn (T(i), B(i)) at the judged bar; tp, bp, mp one bar earlier;
--    clo = the judged bar's own (rounded) close, the last of its 600: the mail's `entry` must be this. The decision (the bands, the entry) is made in back1-v4.part.
fin as materialized (
  select symbol, ot, jr, m, sg, (m - sg) as h, ta as tn, tb as bn, tp, bp, mp, c as clo, e12_p, e26_p, sg_p, ta_p, tb_p
  from rec where t = 599
),
-- ===== TOUCH (v21; the same text in pairs1h-v21.sql and gold1h-v21.sql): signal-alerts v55's touch rule per bar, source and minute =====
-- The rule (supabase/functions/_shared/macd-fade-touch.ts, touchEntryFromState = touchEntryAt): for bar n, with the state of the 599 closed closes before it and the
-- bar's high H (low L) so far, rounded as the chart rounds them: a SELL when the line computed with H as the bar's close is at the pane's top (top > 0 and m >= 1 * top,
-- atShare at FADE_SHARE 1) and the bar before, at its own close (Zp), was not at the top; a BUY the same with L at the bottom; both at once: no entry. The state is the
-- engine's last row before the bar's own close (t = 598 of the bar's 600-close window: e12_p, e26_p, sg_p = EMA 12, EMA 26 and the signal line; ta_p / tb_p = the
-- pane's top / bottom over the 119 positions before the bar, and 0), and Zp is tp, bp, mp of the same window: so the touch needs no close of bar n (the engine's
-- close of bar n, clo, is read only for the price an after-close row must carry). rideLineAt: f = A12 x + (1 - A12) e12, s = A26 x + (1 - A26) e26, m = f - s,
-- g = A9 m + (1 - A9) sig, h = m - g, top = max(top119, m, g, h), bottom = min(bottom119, m, g, h): the recursion's last step again, the same double operations in
-- the same order (back1-v9's tq, back1-v11's near_edge). Monotone in x: "the line reached the edge at some moment of the bar so far" = "the bar's high (low) so far
-- puts it there".
-- Input hsrc(symbol, ot, src, k, h8, l8, d): the highs and lows a production path reads, unrounded. The pairs: src 'gmo', k 60 (the merged bar's mid high and low:
-- the minute check reads the forming bar's so far from GMO's newest 1-hour file, the catch-up the closed bar's; the final ones tell whether either could see a touch).
-- Gold: src 'twelve', k 60 (the stored Twelve Data bar: the catch-up 1 to 30 minutes after the close) and src 'ticks', k 0..59 (the recorded minutes of
-- public.gold_tick_bars up to and including minute k: the minute check's high and low once minute k is recorded).
-- 1. The highs and lows as the chart rounds them: JS Number(v.toFixed(d)) of the exact double (half up on the exact binary value), the engine's own rounding (ENGINE
--    step 1) done again (back1-v9's hv .. hl, with k). vn = the rounded price (numeric), bad = a mantissa out of range.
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
-- 2. The line with x = the high (top side) or the low (bottom side) as the bar's close, per bar, source, minute and side, at the price itself (dk 0) and two ticks
--    lower and higher (dk -2, 2: near, would that change it? the touch is monotone in x). raw = at the edge (Zp left apart: the entry also needs Zp not at that edge).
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
-- 3. per bar, source, minute and side: the touch at the price itself, the price (x), the line (m) and the edge there, and near (two ticks either way change it)
ts as (
  select symbol, ot, src, k, zside, bool_or(raw) filter (where dk = 0) as raw, (bool_or(raw) filter (where dk = -2)) <> (bool_or(raw) filter (where dk = 2)) as near,
         max(xv) filter (where dk = 0) as x, max(nm) filter (where dk = 0) as m, max(edge) filter (where dk = 0) as edge
  from tq group by symbol, ot, src, k, zside
),
-- 4. one row per bar with a window (fin): Zp at the edge (p_top / p_bot: the bar before at its close, atShare at 1), the bar's close (clo; null on gold's phantom bar,
--    whose close in the engine is a placeholder: front-gold-v21.part), whether its open (ib: the bar is judged while it forms) and its close (cu: its catch-up runs) fall
--    outside the weekend window (isPossiblyClosed: Friday from 21:00, Saturday, Sunday before 22:00 UTC; the sweep does nothing then: index.ts; on the bars' hour
--    grid: q = (ot % 604800000), the milliseconds since the week's Thursday 00:00 UTC (the epoch began on a Thursday), in the window from 162000000, Friday 21:00, to
--    338400000, Sunday 22:00, for the open; from 158400000 to 334800000 for the close, an hour later), one tick. guard-gold's extra_reasons reads it.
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
-- 5. the series per instrument without the phantom bar (sx): its length, the bars of the day (first / last open: a whole day ends with the bar that opened 1 h before
--    the range ends; hours missing between the first and the last bar of the day mean a hole in the data), bad closes (and highs / lows), the rank of the day's first bar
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
-- ===== EXPECTATION (the five pairs, v21) =====
-- One source, GMO's mid high and low (src 'gmo', k 60), read by both production paths: the minute check (fadeTouchRead, every minute while the bar forms, from the
-- minute the bar's state is there) and the catch-up (fadeAtClose, the reads at minutes 0, 3 and 5 after the close, on the final high and low). The touch is
-- monotone in the price, so the final high (low) puts the line at the top (bottom) exactly when some moment of the bar did.
-- lv = the line's values per bar with a window (every bar, for the LINE of a row the recount does not expect too): g_top / g_bot = the touch with Zp (an entry side;
-- raw_top / raw_bot without it), the rounded high and low, the line and the edge on each side, near (two ticks either way change the touch), the sources.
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
-- ex = the bars with an expectation (a touch on either side), the contract BACK 2 reads (the same columns from gold's part):
--   a_top / a_bot   the sides production could mail (A): the touch, counted when v55 could still see the bar: while it formed (ib, v55 live before its end) or at its
--                   catch-up (cu, v55 live before the minute-5 read after its close: end + 6 min)
--   all_top / all_bot  the sides any source reaches, counted or not (for the pairs the same sides as A)
--   sd              SELL, BUY or BOTH (both sides: the top reached first is mailed, or the bottom, or neither when one read sees both; every one of the three is right)
--   unmailed_as     the verdict when no row of a side in all_* exists: missing (a single side the catch-up reads: a row must be there), both, not_mailable (not
--                   counted: weekend_window = a bar opened and closed in the weekend window; before_v55 = v55 first answered after the bar's last read), unchecked
--                   (weekend_last_bar: the bar opened Friday 20:00 UTC, judged only while it formed, no catch-up after Friday 21:00 UTC; whether the high or low got
--                   there before the bar's last read cannot be told from the 1-hour files)
--   why0            the reasons of not_mailable / unchecked; why_top / why_bot: why a side is not counted (a row there reads "mailed although ...")
--   v55b            the bar was running when v55 first answered (only on a release after the switch: judged in-bar from the state's first read on; information)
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
-- band_bars: the bars where the line reached an edge during the bar (the high at the top or the low at the bottom, Zp left apart)
bnd as (select symbol, ot from lv where raw_top or raw_bot),
-- ===== MAILS (the five pairs, v21): every row of the rule, checked one by one =====
-- mr = public.signal_alerts rows of THIS rule on the 1-hour chart (kind 'signal', interval '1h', macdx_12_26_9_w600_1h_fade100of120_in_v16; gold's rows hold the same
-- id and are told by their pair), bar in the range; no user_id / event_id is read. seen_s = closed_at - bar_time: v55 writes closed_at = the run's clock when the touch
-- was seen (fadeSignal closeMs: nowMs), no longer the bar's end, so one bar's rows may carry different moments and prices (a follower left by a failed lookup is
-- mailed by a later read): each row is checked on its own. lag_s = sent_at - closed_at (seen to sent). wk = closed_at in the weekend window (no sweep runs then).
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
-- per row: in_bar = seen while the bar formed (seen_s < 3600: the minute check, open <= closed_at < end), else after its close (the catch-up);
-- cl_odd = closed_at outside the window production writes in: before the bar's open, after the catch-up's last read (the close + catch_s), or in the weekend window;
-- the price: an in-bar row's entry is the bar's BID close (SELL) or ASK close (BUY) when the touch was seen (ridePaidAt on GMO's newest 1-hour file), so it lies in
-- the stored bar's BID (SELL) or ASK (BUY) low..high (entry_out otherwise; the values as given, the doubles JS parses); an after-close row's is that close of the
-- read after the close: diff = (entry - the stored file's BID / ASK close) in ticks, 0 (v18's check); entry_unk = the bar is not in the files (no range to check)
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
-- ===== BACK 1b (v21; the same text in pairs1h-v21.sql and gold1h-v21.sql): the rows per signal, the sides per bar, subscriptions, other rows, per instrument =====
-- mails = the rows of mx per signal (pair, side, bar): rows, sent, statuses, seen to sent (lag), the entries (min, max), stop / target rows, rows seen in-bar and
-- after the close, the first and last seen_s, and the rows' checks (closed_at outside the window, entry outside the bar, entry unchecked, the after-close row
-- farthest from the price in ticks and how many are off it, rows not by their source)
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
-- one side a bar (index.ts mailRide reads the bar's rows under the id whatever their side, and a row of the other side holds a later touch back): msides = the bars
-- with rows of both sides; every line of such a bar is told, other_side
msides as (select pair, ot, count(*) as n_sides from mails group by pair, ot having count(*) > 1),
-- subscriptions now (count only; the '1h' macdx rows v55 reads) and rows of ANOTHER macdx id or interval in the range (any interval: a v15 row of v54's close rule,
-- gold's '30min' or '15min' rows, a 96% id's): every one is a finding from key 20261221 (the name other_macdx_1h_rule_rows is kept for the Routine)
subs as (select pair, count(*) as n from public.signal_alert_subscriptions where interval = '1h' and rule = 'macdx' group by pair),
othr as (
  select a.pair, count(*) as n
  from public.signal_alerts a, pp
  where a.kind = 'signal' and a.rule like 'macdx%' and not (a.interval = '1h' and a.rule = 'macdx_12_26_9_w600_1h_fade100of120_in_v16')
    and a.pair in (select pair from syms)
    and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)
  group by a.pair
),
-- per instrument: windows (gold's phantom bar left out), band_bars (the line reached an edge during the bar), expected_fires (the bars with an expectation, counted
-- or not), both_bars (an expectation on both sides)
wstat as (
  select y.symbol, (select count(*) from fx2 f where f.symbol = y.symbol and not f.phantom) as windows, (select count(*) from bnd b where b.symbol = y.symbol) as band_bars,
         (select count(*) from ex e where e.symbol = y.symbol) as exp_fires, (select count(*) from ex e where e.symbol = y.symbol and e.sd = 'BOTH') as both_bars
  from syms y
),
-- ===== GUARDS (five pairs): is the data there, is it whole, is the history long enough =====
-- the dates (not Sundays: a JST-Sunday key is never stored) the 40-day load should hold, 2 files each (BID, ASK)
dates as (
  select to_char(d, 'YYYYMMDD') as dk
  from pp, generate_series(to_date(pp.from_key, 'YYYYMMDD')::timestamp, to_date(pp.k_last, 'YYYYMMDD')::timestamp, interval '1 day') d
  where extract(dow from d) <> 0
),
-- the files that are missing (all of them are counted; only the first 6 are named, so that a far-away key does not print 70 names)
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
         -- a non-empty file whose answer was made before its GMO day had ended is a cut copy (its last bar may be unfinished)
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
-- merge_dropped = the bars (openTimes) mergeSides leaves out: a BID bar with no ASK bar or with an ask below its bid, and an ASK bar with no BID bar;
-- closure_dropped = the merged bars usableBars leaves out (the market was shut for the whole bar); dup_ots = openTimes present more than once on one side
gmerge as (
  select y.symbol,
         (select count(*) from (select distinct b.symbol, b.ot from bid b where b.symbol = y.symbol) q) - (select count(*) from mg where mg.symbol = y.symbol)
           + (select count(*) from ask a where a.symbol = y.symbol and not exists (select 1 from bid b where b.symbol = a.symbol and b.ot = a.ot)) as merge_dropped,
         (select count(*) from mg where mg.symbol = y.symbol) - (select count(*) from us where us.symbol = y.symbol) as closure_dropped,
         (select count(*) from (select 1 from parsed pr where pr.symbol = y.symbol and pr.ok group by pr.price_type, pr.ot having count(*) > 1) q) as dup_ots
  from syms y
),
-- the guard row of each pair: status says whether the recount could be made at all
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
-- reasons beyond the weekend window / go-live / subscription that make a fire unmailable: none for the pairs
extra_reasons as (select null::text as pair, null::bigint as ot, null::text as reason where false),
-- cut = the day's last bar is not the last bar of the GMO day (it opened at END_MS minus 1 h): a cut file, or a day that ends early (a holiday). The pairs' day files hold the
-- Friday 20:00 bar although its close (Friday 21:00) is in the weekend window and production never judges it, so the same test as in v3 is right for the pairs.
dayend as (
  select y.symbol, (ss.day_bars > 0 and ss.last_day_ot <> pp.end_ms - 3600000) as cut
  from syms y cross join pp join sstat ss on ss.symbol = y.symbol
),
-- ===== BACK 2 (v21; the same text in pairs1h-v21.sql and gold1h-v21.sql): the lines, the verdicts, the summaries, the result =====
-- j = the lines, three kinds (a FULL JOIN cannot take "the side or BOTH"):
--   1. the rows of a side the recount accepts (all_top for SELL, all_bot for BUY): one line per mailed side (on a BOTH bar, the side mailed);
--   2. a bar with an expectation and no row of a side it accepts: one line, its side sd (SELL, BUY or BOTH);
--   3. the rows of a side the recount does not accept (or of a bar with no expectation): one line per side.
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
-- the facts of the line's bar (its window fx2, its values lv, its expectation ex) and x_paid = the price an after-close row must carry: a pair's BID close (SELL) or ASK
-- close (BUY) of the stored file (the FRONT's paid), gold's stored close clo (null on the phantom bar); none on a BOTH line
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
-- breasons = why production could not mail anything of the bar (before_go_live, no_subscription, gold's twelve_daily_cap); side_why = why the line's side is not counted
-- (a row there reads "mailed although ..."); uncounted = the line's side is not in A
v0 as (
  select j2.*, concat_ws(';',
           case when j2.ot < j2.live_ms then 'before_go_live' end,
           case when j2.subs = 0 then 'no_subscription' end,
           (select string_agg(r.reason, ';') from extra_reasons r where r.pair = j2.pair and r.ot = j2.ot)) as breasons,
         case j2.side when 'SELL' then not coalesce(j2.a_top, false) when 'BUY' then not coalesce(j2.a_bot, false) else false end as uncounted,
         case j2.side when 'SELL' then j2.why_top when 'BUY' then j2.why_bot end as side_why
  from j2
),
-- the verdict of each line and, for not_mailable / unchecked / ok, its reasons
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
  -- one SUMMARY row per instrument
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
  -- one LINE per expectation and per side mailed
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
  -- the run itself (last in this list, so that elapsed_s is read after everything else was done; shown first)
  select 0, 0, 0, 'RUN', null, null, null, 'info',
         json_build_object('sql', 'pairs1h.sql v21', 'rule', 'macdx_12_26_9_w600_1h_fade100of120_in_v16', 'rule_kind', 'touch', 'keys', pp.k_first || '..' || pp.k_last,
           'range_utc', to_char(to_timestamp(pp.start_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' .. ' || to_char(to_timestamp(pp.end_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
           'range_is_one_gmo_day', pp.range_ok, 'db_now_utc', to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
           'go_live_utc', (select to_char(to_timestamp(min(live_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),
           'v55_first_utc', (select to_char(to_timestamp(min(v55_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),
           'catch_up_window_s', (select min(catch_s) from syms), 'inbar_source', 'GMO 1-hour files (BID/ASK mid)', 'catch_up_source', 'GMO 1-hour files',
           'lines', (select count(*) from verdicts), 'elapsed_s', round(extract(epoch from clock_timestamp() - statement_timestamp())::numeric, 2),
           -- the md5 and length of the statement text AS THE DATABASE RECEIVED IT (the tool appends a comment after a blank line: cut off). The caller compares it with the
           -- md5 of the text it meant to send, so that a slip made while copying the text into the tool call shows (a mismatch means: send again from the file)
           'sql_md5', md5(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)), 'sql_chars', length(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)))
  from pp
)
select row_type, instrument, bar_open_utc, side, verdict, data from u order by o1, o2, o3
