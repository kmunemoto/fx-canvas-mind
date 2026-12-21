-- gold1h-v21 (scripts/morning-check/README.md v21): the morning check of gold's MACD fade under signal-alerts v55's TOUCH rule on its 1-hour chart (the owner,
-- 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」 and 「金は1時間足で判断して」, both
-- implemented without measuring first), for the GMO days from key 20261221 (bars that OPEN at or after TOUCH_FROM_MS = 1797800400000, 2026-12-20 21:00 UTC,
-- Sunday, the start of the week). Twelve Data's series has a bar for every hour from Sunday 17:00 UTC; gold trades from Sunday 23:00 UTC (US winter time): its
-- Sunday 21:00 and 22:00 UTC bars, and every weekday's bar of gold's daily hour off (17:00 New York, 22:00 UTC in winter), have no recorded minute and are judged
-- only by the catch-up after their close; the Sunday 17:00 to 20:00 UTC bars are never judged (their catch-up falls in the weekend window).
-- Rule id macdx_12_26_9_w600_1h_fade100of120_in_v16 (interval '1h'; the five pairs' rows hold the same id and are told by their pair). Two sources, as production
-- reads them: the stored Twelve Data bar (public.live_chart_fallback XAU/USD '1h': the closes, the state and the catch-up 1 to 30 minutes after the close) and the
-- recorded minutes (public.gold_tick_bars, Swissquote's mids: the minute check while the bar forms, from the minute the bar's state is there). A row must be there
-- when the stored bar reaches exactly one side, or when the minutes reach a side early enough that no read could see the other side with it; a touch in the
-- bar's last minute only is not_mailable last_minute; a bar whose two sides are both reached: either side or no row is right (verdict both when none). When the
-- stored row lacks the bar after its newest (Saturday: the Friday 20:00 bar), a phantom bar recounts it on the minutes. Every row is checked on its own: seen in
-- the bar or after the close, its window, its price (in-bar: inside the minutes' range so far; after the close: the stored close), its source.
-- V55_FIRST_MS = 1797854940000 (v55's first answer; README.md v21.1 says whether it was read from production or is the planned 2026-12-19 01:30 UTC, before the
-- switch): the catch-up's bound (it changes nothing up to 2026-12-20 22:00 UTC). GOLD_STATE_FIRST_MS = 1797854940000 (the minute gold's minute check
-- first judged a bar; README.md v21.1 says whether it was read from production or worked out from V55_FIRST_MS by the plan, 2026-12-20 23:01 UTC for a release
-- before the switch): the bar it falls in is judged while it formed from that minute (normally the bar opened 2026-12-20 23:00 UTC, from minute 1). The real
-- minute can be later than the plan's (a failed Twelve Data read, the fallback at minutes 31, 41, 51); and for a v55 first minute at minute 30 to 51 of an hour
-- from 2026-12-20 23:00 UTC on it can be EARLIER than the next hour, at the next of minutes 31, 41, 51, whenever the stored '1h' row was fetched after the hour
-- opened (the app's live chart, or v54's read for another rule), so there is no plan then and src/mk21.py takes only a minute read from production.
-- Built by src/build21.sh (src/assemble.py and src/mk21.py, which counts its edits of guard-gold.part on the code lines). Made of: head, syms-gold1h-v21,
-- front-gold-v21, the engine (engine-head-v4, engine-closes, engine-rec-v4), touch-v21, ex-gold-v21, mails-gold1h-v21, back1b-v21, guard-gold (with mk21.py's
-- edits), dayend-gold-v4, back2-v21. The comments of the reused parts are theirs (where they say "v4" or the close, read this statement's touch rule).
-- Read-only: reads no user_id, event_id or e-mail address, never touches cron.job or the vault, makes no network call. Nothing of the touch rule has been measured,
-- nor how far Swissquote's minutes and Twelve Data's bars differ.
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
-- ===== FRONT (gold, v21: signal-alerts v55's touch rule): the stored row (XAU/USD, '1h') -> us0 / us, the recorded minutes -> gmin / grun, hsrc, ph and paid =====
-- instrument table (gold): the live_chart_fallback pair, the app's pair name, display order, live_ms = TOUCH_FROM_MS (signal-alerts v55's FADE_TOUCH_FROM_MS:
-- v55 judges only the bars that OPEN at or after it), the decimals (2), v55_ms = V55_FIRST_MS (the minute v55 first answered, read from production by the main
-- session: README.md v21.1; it bounds the catch-up, a close v55 could still catch up, and marks the bar it began in, v55_began_in_bar; planned before the switch,
-- when it changes nothing), gst_ms = GOLD_STATE_FIRST_MS (the minute gold's minute check first judged
-- a bar, state hit or miss: from it the bar running then was judged while it formed, and every later bar from minute 1; the bars that ended before it were not
-- judged in-bar. Read from production by the main session (README.md v21.1); until then the plan's minute, worked out from V55_FIRST_MS: from the later of v55's
-- first minute and gold's first bar of trading after the switch (2026-12-20 23:00 UTC; no minute is recorded while gold is shut), the Twelve Data loop makes the
-- state then when that is minute 1 to 29 of the hour, at minute 1 when it is minute 0, at minute 1 of the next hour when it is minute 52 to 59: 2026-12-20 23:01
-- UTC for a release before the switch; no plan when it is minute 30 to 51, where the state can come at the next of minutes 31, 41, 51 from a stored '1h' row
-- fetched after the hour opened, or at minute 1 of the next hour, and only a read minute is taken; src/mk21.py checks it) and catch_s = the catch-up's window
-- after the close in seconds (Twelve Data's loop judges a close from 1 minute after it, twelveCloseDue, while it is fresh, freshFor("1h") = 30 minutes, inclusive).
syms as (select 'XAU_USD'::text as symbol, 'XAU/USD'::text as pair, 1 as ord, 1797800400000::bigint as live_ms, 2 as d, 1797854940000::bigint as v55_ms,
                1797854940000::bigint as gst_ms, 1800::float8 as catch_s),
-- gold has ONE stored row (the latest read of Twelve Data); the sweep replaces it at every read, so older versions of the row do not exist
grow0 as (
  select f.bars, f.fetched_at, floor(extract(epoch from f.fetched_at) * 1000)::bigint as fetched_ms
  from public.live_chart_fallback f where f.pair = 'XAU/USD' and f.interval = '1h'
),
-- every bar of the row in the row's own order; datetime = the bar's OPEN, 'YYYY-MM-DD HH:MM:SS' UTC
braw as (
  select e.ord as pos, e.x ->> 'datetime' as dt_s, e.x ->> 'close' as c_s, e.x ->> 'high' as h_s, e.x ->> 'low' as l_s, g.fetched_ms
  from grow0 g
  cross join lateral jsonb_array_elements(case when jsonb_typeof(g.bars) = 'array' then g.bars else '[]'::jsonb end) with ordinality as e(x, ord)
),
bgold as (
  select pos, fetched_ms, coalesce(dt_s ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}$' and c_s ~ '^[0-9]+(\.[0-9]+)?$', false) as ok, dt_s, c_s,
         case when h_s ~ '^[0-9]+(\.[0-9]+)?$' then h_s::float8 end as hi, case when l_s ~ '^[0-9]+(\.[0-9]+)?$' then l_s::float8 end as lo
  from braw
),
bgold2 as (
  select pos, fetched_ms, ok,
         case when ok then floor(extract(epoch from (dt_s::timestamp at time zone 'UTC')) * 1000)::bigint end as ot,
         case when ok then c_s::float8 end as cl, hi, lo
  from bgold
),
-- us0 = the stored row's closed bars (closedOf / closedBy: a bar counts as closed only when its end is not after the moment the row was read), with their highs and
-- lows; seq = the place of the bar in the row (production keeps the row's order). The closes the state and the catch-up are made of; the bars the catch-up reads.
us0 as (
  select y.symbol, b.ot, b.pos as seq, b.cl as m8, y.d, b.hi as h8, b.lo as l8
  from bgold2 b cross join syms y
  where b.ok and b.ot + 3600000 <= b.fetched_ms and b.cl > 0
),
-- gmin = the recorded minutes of the range (public.gold_tick_bars, any source, as the minute check's goldMinutes reads them), on the UTC hour's grid (Twelve Data's
-- 1-hour phase 0, twelvePhaseOf's default; a stored bar off the hour is told by bars_off_the_hour): the bar's open ot and the minute k (0..59) of it
gmin as (
  select q.mt - q.mt % 3600000 as ot, ((q.mt % 3600000) / 60000)::int as k, q.hi, q.lo, q.cl
  from (select (extract(epoch from g.minute) * 1000)::bigint as mt, g.high::float8 as hi, g.low::float8 as lo, g.close::float8 as cl
        from public.gold_tick_bars g, pp
        where g.minute >= to_timestamp(pp.start_ms / 1000.0) and g.minute < to_timestamp(pp.end_ms / 1000.0)
          and g.high is not null and g.low is not null and g.close is not null) q
),
-- grun = the high and low the minute check sees once minute k of the bar is recorded: the highest high and the lowest low of the bar's minutes up to and including k
grun as (
  select ot, k, max(hi) over w as hx8, min(lo) over w as lx8
  from gmin
  window w as (partition by ot order by k rows between unbounded preceding and current row)
),
-- hj2 = the hours of the range whose bar can be judged while it forms: its open outside the weekend window (isPossiblyClosed, Friday 21:00 to Sunday 22:00 UTC:
-- h % 604800000, the milliseconds since the week's Thursday 00:00 UTC (the epoch began on a Thursday), from 162000000 (Friday 21:00) to 338400000 (Sunday 22:00);
-- the whole hour is then, on the hour's grid) and outside gold's daily hour off (17:00 to 18:00 New York, market-hours.ts isGoldBreak: 22:00 UTC in winter, 21:00
-- in summer; Sunday's 22:00 UTC bar too, gold opening at 23:00): no minute is recorded while gold is shut (index.ts goldTicks and live-chart skip
-- isPossiblyClosedFor), so the minute check finds none then
hj2 as (
  select h as ot_h
  from pp, generate_series(pp.start_ms, pp.end_ms - 3600000, 3600000::bigint) h
  where not (h % 604800000 >= 162000000 and h % 604800000 < 338400000) and extract(hour from to_timestamp(h / 1000.0) at time zone 'America/New_York') <> 17
),
-- ph = the PHANTOM bar: the bar right after the stored row's newest closed bar, when it opens in the range, is judged while it forms (hj2) and has a recorded minute.
-- Why: the Twelve Data loop last reads the row at the close before (Friday 20:01 UTC for the 19:00 bar) and the sweep stops at Friday 21:00, so on Saturday the row
-- ends with the 19:00 bar while v55 judged the 20:00 bar on the minutes (the same can happen within the day after a read that failed). Its state is the 599 stored
-- closes before it, which the engine works out as t = 598 of a window ending at it: so the phantom is put into us with a PLACEHOLDER close, the newest stored close
-- (a close must be there: the engine's mantissa cast would overflow on none), seq after the row's. Only t = 598 of its window (the state, Zp) is read; its close is
-- never (fx2.clo is null on it, phantom true).
ph as (
  select y.symbol, n.ot
  from syms y cross join pp cross join (select max(ot) + 3600000 as ot from us0) n
  where n.ot >= pp.start_ms and n.ot < pp.end_ms
    and exists (select 1 from hj2 where hj2.ot_h = n.ot) and exists (select 1 from gmin m where m.ot = n.ot)
),
-- us = the engine's input: the stored closed bars and the phantom bar
us as (
  select symbol, ot, seq, m8, d, h8, l8 from us0
  union all
  select y.symbol, p.ot, (select max(seq) from us0) + 1, (select u.m8 from us0 u where u.ot = p.ot - 3600000), y.d, null::float8, null::float8
  from ph p join syms y on y.symbol = p.symbol
),
-- hsrc = the highs and lows each production path reads, per bar of the range (unrounded; TOUCH rounds them): 'twelve' k 60 = the stored bar's (the catch-up),
-- 'ticks' k = the running high and low of the recorded minutes up to and including minute k (the minute check). The phantom bar has only the minutes.
hsrc as (
  select symbol, ot, 'twelve'::text as src, 60 as k, h8, l8, d from us0 where ot >= (select start_ms from pp) and ot < (select end_ms from pp)
  union all
  select y.symbol, g.ot, 'ticks'::text, g.k, g.hx8, g.lx8, y.d from grun g cross join syms y
),
-- gold has no bid / ask: an after-close row's price is the stored bar's close (clo), an in-bar row's a recorded minute's close (MAILS); no row here
paid as (select symbol, ot, null::float8 as paid_buy, null::float8 as paid_sell, null::float8 as bh, null::float8 as bl, null::float8 as ah, null::float8 as al from us0 where false),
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
-- ===== EXPECTATION (gold, v21): two sources, as production reads them =====
-- twelve: the stored Twelve Data bar (k 60), what the catch-up reads 1 to 30 minutes after the close (fadeAtClose on the Twelve Data loop). ticks: the recorded
-- minutes (public.gold_tick_bars, Swissquote's mids), what the minute check reads while the bar forms (fadeTouchRead: H = r2(max(high)), L = r2(min(low)) of the
-- bar's minutes so far). The two feeds differ (how far has not been measured), so a touch only one of them shows is counted only on the path that reads it.
-- gk = per bar with a window: the stored bar's touch per side (raw, Zp left apart) and values, the first recorded minute whose running high (low) puts the line at
-- the top (bottom) (kr_*), the bar's last recorded minute, and whether the bar before is a stored bar (pred: the bar's state is made at the close before from the
-- stored row's newest closed bar, which must be the bar right before: fadeAtClose, fadeStateMade's fits)
gk as (
  select x.symbol, x.ot, (t1.ot is not null) as in_tw, coalesce(t1.raw, false) as tw_raw_top, coalesce(t2.raw, false) as tw_raw_bot,
         t1.x as tw_hi, t2.x as tw_lo, t1.m as m_tw_t, t1.edge as e_tw_t, t2.m as m_tw_b, t2.edge as e_tw_b, coalesce(t1.near, false) as n_tw_t, coalesce(t2.near, false) as n_tw_b,
         kq.kr_top, kq.kr_bot,
         (select max(m.k) from gmin m where m.ot = x.ot) as k_last,
         exists (select 1 from us0 u where u.ot = x.ot - 3600000) as pred
  from fx2 x
  left join ts t1 on t1.symbol = x.symbol and t1.ot = x.ot and t1.src = 'twelve' and t1.k = 60 and t1.zside = 'top'
  left join ts t2 on t2.symbol = x.symbol and t2.ot = x.ot and t2.src = 'twelve' and t2.k = 60 and t2.zside = 'bottom'
  left join (select symbol, ot, min(k) filter (where zside = 'top' and raw) as kr_top, min(k) filter (where zside = 'bottom' and raw) as kr_bot from ts where src = 'ticks' group by symbol, ot) kq
    on kq.symbol = x.symbol and kq.ot = x.ot
),
-- lv = the line's values per bar (the same columns as the pairs' part): tw_* / k_* = the entry sides per source (Zp at that edge: none), g_* = either source's,
-- raw_* without Zp; the values of the deciding source per side (the stored bar when it touches that side or the minutes do not, else the recorded minutes at the
-- bar's last recorded minute, which touch there too once they touched: the running high and low only grow); near = either source's (the stored bar's, the
-- minutes' at the last minute); src = which sources touch
lv as (
  select g.symbol, g.ot, (tw.t or kk.t is not null) as g_top, (tw.b or kk.b is not null) as g_bot, (g.tw_raw_top or g.kr_top is not null) as raw_top, (g.tw_raw_bot or g.kr_bot is not null) as raw_bot,
         null::float8 as hi, null::float8 as lo, g.tw_hi, g.tw_lo, lt.x as tk_hi, lb.x as tk_lo,
         case when tw.t or kk.t is null then coalesce(g.m_tw_t, lt.m) else lt.m end as m_top, case when tw.t or kk.t is null then coalesce(g.e_tw_t, lt.edge) else lt.edge end as e_top,
         case when tw.b or kk.b is null then coalesce(g.m_tw_b, lb.m) else lb.m end as m_bot, case when tw.b or kk.b is null then coalesce(g.e_tw_b, lb.edge) else lb.edge end as e_bot,
         g.n_tw_t or coalesce(lt.near, false) as near_top, g.n_tw_b or coalesce(lb.near, false) as near_bot,
         nullif(concat_ws(',', case when tw.t then 'twelve' end, case when kk.t is not null then 'ticks' end), '') as src_top,
         nullif(concat_ws(',', case when tw.b then 'twelve' end, case when kk.b is not null then 'ticks' end), '') as src_bot,
         nullif(concat_ws(',', case when tw.t or tw.b then 'twelve' end, case when kk.t is not null or kk.b is not null then 'ticks' end), '') as src_all,
         kk.t as k_top, kk.b as k_bot, (g.k_last is not null) as has_min, tw.t as tw_top, tw.b as tw_bot, g.in_tw, g.pred, g.k_last, g.kr_top, g.kr_bot, g.tw_raw_top, g.tw_raw_bot
  from gk g join fx2 x on x.symbol = g.symbol and x.ot = g.ot
  cross join lateral (select g.tw_raw_top and not x.p_top as t, g.tw_raw_bot and not x.p_bot as b) tw
  cross join lateral (select case when not x.p_top then g.kr_top end as t, case when not x.p_bot then g.kr_bot end as b) kk
  left join ts lt on lt.symbol = g.symbol and lt.ot = g.ot and lt.src = 'ticks' and lt.k = g.k_last and lt.zside = 'top'
  left join ts lb on lb.symbol = g.symbol and lb.ot = g.ot and lb.src = 'ticks' and lb.k = g.k_last and lb.zside = 'bottom'
),
-- gc = could v55 have seen the bar, per source (README.md v21.2):
--   tw_c  the catch-up: the bar's close outside the weekend window (cu), the bar in the stored row, v55 live before the end of the window (a run's clock is at
--         least a second into its minute, so a first answer at the close + 30 minutes is already past freshFor)
--   tk_c  in-bar: the bar's open outside the weekend window (ib), recorded minutes, the bar before in the stored row, and gold's minute check judging before the
--         bar's end (gst_ms, the minute it first judged a bar, syms: the bars that ended before it were not judged in-bar; tk_why before_v55)
--   s0    the first minute whose read had the state: 1 (the Twelve Data loop makes it at minute 1, then the minute check), or, in the bar gst_ms falls in, its
--         minute (normally the bar opened 2026-12-20 23:00 UTC, gold's first bar of trading after the switch, from minute 1; on a release after the switch v55's
--         first minute when the loop's read worked then; or a later one: a failed read, the fallback at minutes 31, 41, 51)
gc as (
  select l.symbol, l.ot, (x.cu and l.in_tw and x.v55_ms < x.ot + 3600000 + 1800000) as tw_c, (x.ib and l.has_min and l.pred and y.gst_ms < x.ot + 3600000) as tk_c,
         case when x.ot <= y.gst_ms then ((y.gst_ms - x.ot) / 60000)::int else 1 end as s0,
         case when not x.ib and not x.cu then 'weekend_window' when not x.cu then 'weekend_no_catch_up' else 'before_v55' end as tw_why,
         case when not x.ib then 'weekend_window' when not l.pred then 'no_state' else 'before_v55' end as tk_why
  from lv l join fx2 x on x.symbol = l.symbol and x.ot = l.ot join syms y on y.symbol = l.symbol
),
-- ex = the bars with an expectation, the contract BACK 2 reads (the same columns as the pairs' part):
--   A (a_top / a_bot)  St (the stored bar's touch, when tw_c) and Sk (the minutes' touch, when tk_c); all_* = either source's, counted or not
--   need               a row must be there: the stored bar reaches exactly one side (the catch-up mails it, unless a row of the other side was mailed while the bar
--                      formed: that side is in A too), or the minutes reach side S at minute k_S early enough that no read could see the other side with it: the
--                      read at minute vS = max(k_S + 1, s0) sees minutes 0..k_S whole (so S), and S' can be seen from the read at max(k_S', s0) at the earliest (its
--                      own minute's first prices), so vS <= 59 and vS < max(k_S', s0) (k_S' null: S' never). Otherwise one read may have seen both (no mail) or S'
--                      first: any outcome on the sides of A is right. Assumed, not measured: S' is seen no earlier than the read whose clock is in its minute (a
--                      read whose clock is in minute k_S' - 1 but reads the minutes in minute k_S', which the row checks allow, can see both at a gap of 2), and
--                      the state is there from s0 (a later state can see both too): such a line reads missing though production followed its rule (README v21.2)
--   unmailed_as        missing (need), both (A holds both sides), not_mailable: last_minute (a side only the minutes reach, first in minute 59: the bar's last read
--                      sees that minute's first seconds only), or, A empty, the reasons of the sources that touch but are not counted: twelve weekend_window /
--                      weekend_no_catch_up (Friday 20:00 UTC: no catch-up) / before_v55; ticks weekend_window / no_state (the bar before not stored) / before_v55
--   why_top / why_bot  the same reasons per side (a row on a side only an uncounted source reaches reads "mailed although ...")
ex as (
  select l.*, x.pair, x.p_top, x.p_bot, x.v55b, d.a_top, d.a_bot, l.g_top as all_top, l.g_bot as all_bot,
         case when d.a_top and d.a_bot then 'BOTH' when d.a_top then 'SELL' when d.a_bot then 'BUY' when l.g_top and l.g_bot then 'BOTH' when l.g_top then 'SELL' else 'BUY' end as sd,
         case when d.need then 'missing' when d.a_top and d.a_bot then 'both' else 'not_mailable' end as unmailed_as,
         case when d.need or (d.a_top and d.a_bot) then null when d.a_top or d.a_bot then 'last_minute'
              else case when r.tw_r = r.tk_r then r.tw_r else concat_ws(';', r.tw_r, r.tk_r) end end as why0,
         coalesce(case when r.tw_t = r.tk_t then r.tw_t else concat_ws(';', r.tw_t, r.tk_t) end, '') as why_top,
         coalesce(case when r.tw_b = r.tk_b then r.tw_b else concat_ws(';', r.tw_b, r.tk_b) end, '') as why_bot
  from lv l join fx2 x on x.symbol = l.symbol and x.ot = l.ot join gc c on c.symbol = l.symbol and c.ot = l.ot
  cross join lateral (select c.tw_c and l.tw_top as st_t, c.tw_c and l.tw_bot as st_b, c.tk_c and l.k_top is not null as sk_t, c.tk_c and l.k_bot is not null as sk_b,
                             greatest(l.k_top + 1, c.s0) as v_t, greatest(l.k_bot + 1, c.s0) as v_b) e
  cross join lateral (select (e.st_t or e.sk_t) as a_top, (e.st_b or e.sk_b) as a_bot,
                             (e.st_t <> e.st_b)
                             or (e.sk_t and e.v_t <= 59 and (l.k_bot is null or e.v_t < greatest(l.k_bot, c.s0)))
                             or (e.sk_b and e.v_b <= 59 and (l.k_top is null or e.v_b < greatest(l.k_top, c.s0))) as need) d
  cross join lateral (select case when (l.tw_top or l.tw_bot) and not c.tw_c then c.tw_why end as tw_r,
                             case when (l.k_top is not null or l.k_bot is not null) and not c.tk_c then c.tk_why end as tk_r,
                             case when l.tw_top and not c.tw_c then c.tw_why end as tw_t, case when l.k_top is not null and not c.tk_c then c.tk_why end as tk_t,
                             case when l.tw_bot and not c.tw_c then c.tw_why end as tw_b, case when l.k_bot is not null and not c.tk_c then c.tk_why end as tk_b) r
  where l.g_top or l.g_bot
),
-- band_bars: the bars where a counted source reached an edge during the bar (Zp left apart)
bnd as (select l.symbol, l.ot from lv l join gc c on c.symbol = l.symbol and c.ot = l.ot where (c.tw_c and (l.tw_raw_top or l.tw_raw_bot)) or (c.tk_c and (l.kr_top is not null or l.kr_bot is not null))),
-- ===== MAILS (gold, v21): every row of the rule, checked one by one =====
-- mr = public.signal_alerts rows of THIS rule on the 1-hour chart (kind 'signal', interval '1h', macdx_12_26_9_w600_1h_fade100of120_in_v16; the five pairs' rows hold
-- the same id and are told by their pair), bar in the range; no user_id / event_id is read. seen_s = closed_at - bar_time (v55 writes closed_at = the run's clock when
-- the touch was seen), lag_s = sent_at - closed_at (seen to sent), wk = closed_at in the weekend window (no sweep runs then). Each row is checked on its own.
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
-- per row: in_bar = seen while the bar formed (seen_s < 3600); kr = the minute of the bar its closed_at falls in (the run's clock), kq = the newest recorded minute
-- at or before kr + 1 (the run reads the minutes after its clock, within its budget of 90 s: a read in the minute after the clock's is allowed, one later is not);
-- cl_odd = closed_at before the bar's open, after the catch-up's window (the close + 30 minutes, freshFor("1h")), in the minute after the close (the Twelve Data
-- loop judges a close from 60 s after it, twelveCloseDue), or in the weekend window;
-- the price: an in-bar row's entry is r2 of the newest recorded minute's close when the touch was seen, which lies in the minutes' running low..high at kq (the rounded
-- extremes, hl src 'ticks': exact, r2 being monotone and the close inside its minute's own low..high; entry_out otherwise; an in-bar entry is not held against the
-- stored Twelve Data bar, another feed); an after-close row's is the stored bar's close: diff = (entry - clo) in cents, 0 (gold1h-v17's check);
-- entry_unk = no recorded minute at or before kr (in-bar), or no close (the phantom bar, after close);
-- src_odd = the row's side is not reached by the source its path reads: in-bar, the recorded minutes had not put the line at that edge by kr (k_top / k_bot null or
-- after kr + 1); after the close, the stored bar does not (tw_top / tw_bot). Not told where it cannot be: a bar with no window, an in-bar row on a bar with no recorded
-- minute (unchecked no_minutes), an after-close row on a bar the stored row lacks (the phantom bar)
mx as (
  select r.*, y.symbol, coalesce(r.seen_s < 3600, false) as in_bar,
         (r.seen_s is null or r.seen_s < 0 or r.seen_s > 3600 + y.catch_s or (r.seen_s >= 3600 and r.seen_s < 3660) or r.wk) as cl_odd,
         case when coalesce(r.seen_s < 3600, false) and q.kq is not null and r.entry is not null then not (r.entry between q.lx and q.hx) else false end as entry_out,
         case when coalesce(r.seen_s < 3600, false) then (q.kq is null or r.entry is null) else (x.clo is null or r.entry is null) end as entry_unk,
         case when not coalesce(r.seen_s < 3600, false) and x.clo is not null and r.entry is not null then round(((r.entry - x.clo) * 100)::numeric)::int end as diff,
         case when l.ot is null then false
              when coalesce(r.seen_s < 3600, false) and not l.has_min then false
              when coalesce(r.seen_s < 3600, false)
              then coalesce((case r.side when 'SELL' then l.k_top else l.k_bot end) is null or (case r.side when 'SELL' then l.k_top else l.k_bot end) > q.kr + 1, true)
              when not l.in_tw then false
              else not (case r.side when 'SELL' then l.tw_top else l.tw_bot end) end as src_odd
  from mr r join syms y on y.pair = r.pair
  left join fx2 x on x.symbol = y.symbol and x.ot = r.ot
  left join lv l on l.symbol = y.symbol and l.ot = r.ot
  cross join lateral (select floor(r.seen_s / 60)::int as kr) k0
  cross join lateral (select k0.kr, (select max(m.k) from gmin m where m.ot = r.ot and m.k <= k0.kr + 1) as kq) k1
  cross join lateral (select k1.kr, k1.kq,
                             (select h.vn::float8 from hl h where h.symbol = y.symbol and h.ot = r.ot and h.src = 'ticks' and h.k = k1.kq and h.w = 'l') as lx,
                             (select h.vn::float8 from hl h where h.symbol = y.symbol and h.ot = r.ot and h.src = 'ticks' and h.k = k1.kq and h.w = 'h') as hx) q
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
-- ===== GUARDS (gold): is the stored row there, does it reach the end of the range, is the history long enough =====
-- the hours of the range whose bar production can judge (its close time is not in isPossiblyClosed: Fri >= 21:00, Sat, Sun < 22:00 UTC)
hj as (
  select h as ot_h
  from pp, generate_series(pp.start_ms, pp.end_ms - 3600000, 3600000::bigint) h
  cross join lateral (select extract(dow from to_timestamp((h + 3600000) / 1000.0) at time zone 'UTC') as cdw,
                             extract(hour from to_timestamp((h + 3600000) / 1000.0) at time zone 'UTC') as chh) c
  where not ((c.cdw = 5 and c.chh >= 21) or c.cdw = 6 or (c.cdw = 0 and c.chh < 22))
),
gchk as (
  select count(*) filter (where lag_ot is not null and ot <= lag_ot) as non_ascending
  from (select ot, lag(ot) over (order by pos) as lag_ot from bgold2 where ok) q
),
gg as (
  select (select count(*) from grow0) as row_found,
         (select fetched_at from grow0) as fetched_at,
         (select count(*) from braw) as row_bars,
         (select count(*) from bgold2 where not ok) as unparsable_rows,
         (select count(*) from bgold2 where ok and ot + 3600000 > fetched_ms) as forming_in_row,
         (select count(*) from us0) as closed_bars,
         (select max(ot) from us0) as newest_closed_ot,
         (select max(ot_h) from hj) as last_judgeable_ot,
         (select count(*) from hj h where not exists (select 1 from us0 where us0.ot = h.ot_h)) as missing_judgeable_hours,
         (select non_ascending from gchk) as non_ascending
),
gd as (
  select y.symbol,
         case when g.row_found = 0 or ss.day_bars = 0 or g.last_judgeable_ot is null then 'NO_DATA'
              when g.newest_closed_ot < g.last_judgeable_ot then 'STALE_ROW'
              when not pp.range_ok then 'BAD_RANGE'
              else 'ok' end as status,
         case when g.row_found = 0 then 'no XAU/USD 1h row in public.live_chart_fallback: nothing was recounted'
              when ss.day_bars = 0 then 'the stored row holds no closed bar in the range: nothing to recount'
              when g.last_judgeable_ot is null then 'no hour of the range can be judged by production (a Saturday key: its bars all close in the weekend window): nothing to recount'
              when g.newest_closed_ot < g.last_judgeable_ot then 'the stored row (read ' || to_char(g.fetched_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') || ' UTC) ends before the range does: its newest closed bar opened '
                   || to_char(to_timestamp(g.newest_closed_ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ', the last bar production could judge opened '
                   || to_char(to_timestamp(g.last_judgeable_ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ': "no fire" cannot be told from "not read yet"'
              when not pp.range_ok then 'the range is not one whole GMO day (24 h from 21:00 UTC): check START_MS / END_MS'
              else null end as why,
         concat_ws('; ',
           case when g.non_ascending > 0 then 'row_not_ascending=' || g.non_ascending end,
           case when g.unparsable_rows > 0 then 'unparsable_rows=' || g.unparsable_rows end,
           case when g.missing_judgeable_hours > 0 then 'judgeable_hours_without_a_bar=' || g.missing_judgeable_hours end,
           case when ss.day_bars > 0 and ss.first_day_rank < 600 then 'history_shorter_than_600_before_day' end,
           case when coalesce(sb.n, 0) = 0 then 'no_subscription_row' end,
           case when coalesce(ot.n, 0) > 0 then 'other_macdx_1h_rule_rows=' || ot.n end) as warn,
         json_build_object(
           'row_read_utc', to_char(g.fetched_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS'), 'row_bars', g.row_bars, 'closed_bars', g.closed_bars, 'forming_bars_left_out', g.forming_in_row,
           'newest_closed_open_utc', to_char(to_timestamp(g.newest_closed_ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
           'last_judgeable_open_utc', to_char(to_timestamp(g.last_judgeable_ot / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
           'judgeable_hours_without_a_bar', g.missing_judgeable_hours, 'non_ascending', g.non_ascending, 'unparsable_rows', g.unparsable_rows,
           'bars_before_day', ss.first_day_rank - 1, 'history_ok', coalesce(ss.first_day_rank >= 600, false),
           'subscriptions', coalesce(sb.n, 0), 'other_macdx_1h_rows', coalesce(ot.n, 0),
           'minutes_in_day', (select count(*) from gmin), 'hours_with_minutes', (select count(distinct ot) from gmin),
           'inbar_hours_without_minutes', (select count(*) from hj2 h where not exists (select 1 from gmin m where m.ot = h.ot_h)),
           'phantom_bar_utc', (select to_char(to_timestamp(min(ot) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from ph),
           'note', 'latest stored row: v55 caught each bar up 1 to 30 minutes after its close on Twelve Data; while it formed it judged gold_tick_bars minutes') as guard
  from syms y cross join pp cross join gg g
  join sstat ss on ss.symbol = y.symbol
  left join subs sb on sb.pair = y.pair
  left join othr ot on ot.pair = y.pair
),
-- gold only: Twelve Data's daily credit cap (the sweep reads only while the UTC day's count is below 780); a fire on a day that reached it may have been blocked
extra_reasons as (
  select 'XAU/USD'::text as pair, f.ot, 'twelve_daily_cap'::text as reason
  from fx2 f
  join public.twelve_data_usage u on u.day = (to_timestamp((f.ot + 3600000) / 1000.0) at time zone 'UTC')::date
  where u.used >= 780
),
-- cut = the day's last bar opened BEFORE the last bar production could judge in the range (last_judgeable_ot of the gold guard): the stored row is cut, or has a hole at the end of
-- the day. Gold's stored row is the latest read of Twelve Data and the sweep stops at the weekend window: on a Saturday the row of a Friday day ends with the 19:00 bar, because
-- the 20:00 bar closes at Friday 21:00 (weekend window), is never judged and is not in the row yet. v3 compared the last bar with END_MS minus 1 h and flagged that as
-- last_day_bar_not_at_day_end (review finding F1, 2026-10-13); v4 compares it with the last judgeable bar. A row read later that does hold the 20:00 bar is fine too.
dayend as (
  select y.symbol, coalesce(ss.day_bars > 0 and ss.last_day_ot < g.last_judgeable_ot, false) as cut
  from syms y cross join gg g join sstat ss on ss.symbol = y.symbol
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
         json_build_object('sql', 'gold1h.sql v21', 'rule', 'macdx_12_26_9_w600_1h_fade100of120_in_v16', 'rule_kind', 'touch', 'keys', pp.k_first || '..' || pp.k_last,
           'range_utc', to_char(to_timestamp(pp.start_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' .. ' || to_char(to_timestamp(pp.end_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI'),
           'range_is_one_gmo_day', pp.range_ok, 'db_now_utc', to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
           'go_live_utc', (select to_char(to_timestamp(min(live_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),
           'v55_first_utc', (select to_char(to_timestamp(min(v55_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),
           'catch_up_window_s', (select min(catch_s) from syms), 'inbar_source', 'gold_tick_bars (Swissquote mids)', 'catch_up_source', 'live_chart_fallback XAU/USD 1h (Twelve Data)', 'gold_state_first_utc', (select to_char(to_timestamp(min(gst_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),
           'lines', (select count(*) from verdicts), 'elapsed_s', round(extract(epoch from clock_timestamp() - statement_timestamp())::numeric, 2),
           -- the md5 and length of the statement text AS THE DATABASE RECEIVED IT (the tool appends a comment after a blank line: cut off). The caller compares it with the
           -- md5 of the text it meant to send, so that a slip made while copying the text into the tool call shows (a mismatch means: send again from the file)
           'sql_md5', md5(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)), 'sql_chars', length(split_part(current_query(), E'\n\n-- source: POST /mcp', 1)))
  from pp
)
select row_type, instrument, bar_open_utc, side, verdict, data from u order by o1, o2, o3
