-- signal-alerts v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメール
-- ちょうだい。…すべてそれに変えて。」, not measured first, as CLAUDE.md says): the MACD fade email is sent the moment
-- the MACD line reaches the pane's edge (100%) during the bar, without waiting for the bar to close
-- (supabase/functions/_shared/macd-fade-touch.ts, the touch rule).
--
-- The state of each forming bar of a fade chart (the five pairs' and gold's 1-hour charts, interval '1h'; gold's closed
-- bars Twelve Data's, its stored 1-hour row's. v55 was first built on gold's 30-minute chart and moved to its 1-hour
-- chart the same day, the owner's 「金は1時間足で判断して」: no '30min' row is written), so that the
-- minute-by-minute check reads one row of some 200 bytes instead of the 600 bars it is made from (a pair's GMO files
-- some 150 KB a read, gold's stored Twelve Data bars some 120 KB; the project's database egress is limited, docs
-- §8.138). Written by the function at the reads right after a close (or, when none of them wrote it, by the minute
-- check from a read of its own, at most once a bar an instance: the state fallback), from the closed closes through
-- that close (macd-fade-touch.ts fadeStateOf): EMA 12, EMA 26 and the signal line at the newest closed bar, the highest and
-- lowest of the MACD line, the signal line and the histogram over the 119 closed bars before the forming one (and 0),
-- and whether the newest closed bar's line was at the pane's top or bottom edge at its close (zp_top, zp_bottom). The
-- shares keep no state: each of their reads brings the bars. Rows over three days old are dropped by the function
-- when a state is written. Written and read by signal-alerts only (service role). Nothing in it is measured.
--
-- Applied before the function that writes it (docs §10: migration → functions → screen).
create table if not exists public.macd_fade_state (
  pair text not null,
  interval text not null,
  -- the open (UTC) of the bar the state is for (the bar that forms after the closes it was made from)
  bar_time timestamptz not null,
  -- the open of the newest closed bar the state was made from
  closes_to timestamptz not null,
  e12 double precision not null,
  e26 double precision not null,
  sig double precision not null,
  top119 double precision not null check (top119 >= 0),
  bottom119 double precision not null check (bottom119 <= 0),
  zp_top boolean not null,
  zp_bottom boolean not null,
  computed_at timestamptz not null default now(),
  primary key (pair, interval, bar_time)
);

alter table public.macd_fade_state enable row level security;
-- no policy: only the service role (the edge function) reads and writes it
revoke all on public.macd_fade_state from anon, authenticated;
grant all on public.macd_fade_state to service_role;
