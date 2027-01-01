// #113: the live chart's two reads (logic.ts says what they are).
//
//   {action: "bars", pair, interval} — the bars, both rules' signals and
//     their readings on the newest closed bar;
//   {action: "ticker", pair?} — every live pair's bid and ask now (#154:
//     the pair on screen's read again each time, see "the pairs' prices");
//   {action: "dow", pair} — #129: Dow theory on 4h, 1h, 15min and 5min;
//   {action: "history", pair, interval} — #124: HISTORY_BARS closed bars,
//     for an indicator that needs more than the chart draws (Zone Shift);
//     #176: with `deep: true`, DEEP_HISTORY_BARS of them, for the Zero-lag
//     TEMA (logic.ts, "the deep history"), and `complete: false` while the
//     read stopped short (the client asks again).
// #127: gold (XAU/USD) reads its bars from Twelve Data and its price from
// Swissquote (logic.ts, "gold"). #146: every pair on every timeframe, 1 and
// 5 minutes too; Twelve Data's reads counted per day (logic.ts, "Twelve
// Data's day"). #147: gold's price recorded a minute at a time, and its bars
// going on from it when Twelve Data cannot be read again (logic.ts, "gold
// between Twelve Data's reads"). #154: 15 more pairs, read as gold is
// (logic.ts, "the broker's pairs GMO does not serve"); the ticker is told
// the pair on screen. #175: the yen pairs and gold only, 18 (logic.ts,
// LIVE_PAIRS; docs §8.86). #177: and EUR/USD again, 19 (docs §8.88).
// #178: and AUD/USD again, 20 (docs §8.89). #180: and USD/CAD again, 21,
// read as gold is (docs §8.91). #181: the broker's 15 bar timeframes, 1
// minute to a month; the 9 added are read as logic.ts says ("the timeframes
// the feeds do not serve as they are"), the 6 before as they were (docs §8.92).
// #182: a GMO bar is thrown away only when the market was shut for all of it
// (quotes.ts usableBars, market-hours.ts barInsideClosure), so the 4-hour bar
// stamped Sunday 20:00 UTC, the week's first two hours, is drawn (docs §8.93).
// #291: gold's 1-minute bars are the minutes recorded from Swissquote's
// prices all day by the signal-alerts function (docs §8.112), not Twelve
// Data's.
// #389: US and Japanese shares, named by Yahoo's symbol (AAPL, 7203.T): their
// bars and price from Yahoo Finance (stocks.ts), on the timeframes Yahoo has;
// and {action: "search", q} finds a share by ticker, code or English name
// (docs §8.132).
//
// Signed-in users only, like the analysis. Both answers are kept for a few
// seconds in this instance, so several people watching one chart cost the
// public feed one read, not one each.

import {
  LIVE_INTERVALS,
  LIVE_PAIRS,
  TICKER_URL,
  fetchLiveQuotes,
  closedOf,
  dowOf,
  dowTfsFor,
  fetchDowQuotes,
  splitBars,
  LIVE_STEP_MS,
  GOLD,
  GOLD_BARS,
  CHART_BARS,
  TWELVE_CHART_BARS,
  GOLD_QUOTE_URL,
  goldFresh,
  twelveRead,
  TWELVE_FX_PAIRS,
  isTwelveFx,
  isTwelvePair,
  parseSwissquoteFx,
  swissquoteDue,
  swissquoteUrl,
  HISTORY_BARS,
  DEEP_HISTORY_BARS,
  READ_BARS,
  FALLBACK_BARS,
  NO_KLINE_FILE,
  fetchDeepQuotes,
  historyOfBars,
  historyRead,
  intervalsFor,
  isGold,
  parseSwissquote,
  isLiveInterval,
  isLivePair,
  isMaintenance,
  liveRead,
  parseTicker,
  FALLBACK_TTL_MS,
  fallbackRead,
  parseTwelveData,
  twelveCapFor,
  twelveDataUrl,
  extendWithTicks,
  parseTickMinutes,
  readTickPages,
  TICK_PAGE_ROWS,
  isGoldMinute,
  tickMinuteCandles,
  CHART_GMO,
  isChartGmoInterval,
  chartDaySpan,
  fetchChartQuotes,
  isTwelveServed,
  twelveSourceOf,
  twelveMinBars,
  builtFresh,
  newestBarFresh,
  buildCandles,
  twelveBuiltOffset,
  twelveReadBars,
  gmoFileClosed,
  type ReadSource,
  type Tick,
} from "./logic.ts";
import type { Candle } from "../analyze/indicators.ts";
import { barOpenMs } from "../analyze/state.ts";
import { isPossiblyClosed, isPossiblyClosedFor, nextOpen } from "../_shared/market-hours.ts";
import { GMO_INTERVALS, GMO_SYMBOLS, jstDayKey, type Fetcher } from "../track-outcomes/quotes.ts";
import { keepableKlines, klineFileEnded, klineFileKey, klineFileOf } from "../signal-alerts/indicators.ts";
import { dev25Read, isDev25Chart, type Dev25Read } from "../_shared/dev25.ts";
import { joinClosing, pricedOf } from "./closing.ts";
import { newestWhole, yahooDays, yahooDaysUrl } from "./days.ts";
import { beforeClosing, type Day, dayOf, LATE_MS, newYorkBars, newYorkRead, upTo } from "./newyork.ts";
import { isSpan, spansOf } from "./spans.ts";
import { isTokyo, tokyoBars, tokyoRead } from "./tokyo.ts";
import {
  YAHOO_HEADERS,
  isStockQuery,
  isStockSymbol,
  parseYahooChart,
  parseYahooQuote,
  parseYahooSearch,
  yahooChartUrl,
  yahooQuoteUrl,
  yahooSearchUrl,
  type StockCandle,
  type StockChart,
  type StockHit,
  type StockQuote,
} from "./stocks.ts";

// v18 (#291): gold's 1-minute bars are the minutes recorded from Swissquote's
// prices all day (public.gold_tick_bars; logic.ts, "gold's 1-minute bars,
// recorded all day"), the bars the gold 1-minute email judges, and the read
// says so (`recorded`); the ticker records gold's price in the hours the
// minute-by-minute recording does, no others. Every other chart's bars are
// as they were, but for the minutes recorded for a pair read as gold is,
// now read whole past the REST API's thousand rows (withTicks).
// v19 (#389): shares, from Yahoo (stocks.ts; docs §8.132). Every pair's
// chart is as it was.
// v20 (docs §8.140): a share's last point of volume 0 that falls inside the
// bar before it (the price now while a session trades; Tokyo's 15:30 point
// at night) is joined to that bar, not drawn as a bar of its own. Every
// other chart is as it was.
// v21 (2026-12-17, the chart's volume pane): a share's bars carry Yahoo's
// volume where it has one (stocks.ts StockCandle; a point joined to the bar
// before it adds its volume), in the bars read's candles only (not the
// history's, not the Dow reading's). The pairs' and gold's answers are as
// they were: their pane is each bar's high − low, worked out in the browser.
// v22 (2026-12-25, docs §8.172): a Tokyo share's daily bars come with the
// owner's 25-day-average method (`read.dev25`: the means its buy line stands
// on, what is held or due at the next open, every trade of the last ten years;
// _shared/dev25.ts), counted on the share's days from 2000 on. Those are read
// in one answer (days.ts), whose newest bars are the chart's, as before; when
// Yahoo does not answer it, the ten years of before are read. The day just
// finished is there too: Yahoo leaves its close out of the daily row from
// midnight in Japan until the morning (days.ts newestWhole), so until now the
// chart lacked its candle. Every other answer is as it was.
// v23 (2026-12-29, docs §8.172): were a day still without its close once the next
// one's first price is in, the chart would be without its candle, and the method
// would say that it is not there yet. v22 took the close that Yahoo names as the
// one before (days.ts), which that morning was another number in the 16 shares of
// 195 that began to trade without their dividend. No such day has been seen; every
// other answer is as it was.
// v24 (2026-12-31, docs §8.176, §8.177): a Tokyo share's bar goes on forming until
// its last price is in Yahoo's answer, a quarter of an hour after its time is up,
// and the read says when to ask again (`read.ask_at`; tokyo.ts): called closed by
// the clock, it stood at the price of a quarter of an hour before its end until the
// next one was closed too. The closing price is the last bar's all night, no bar of
// its own (closing.ts). And a share's weeks and months are made of its days
// (spans.ts): asked for its weeks, Yahoo had answered months or quarters. The newest
// day is made whole (days.ts, v22) for a share of New York too: from about 20:00 to
// 21:30 there Yahoo's row of it has no close (2026-12-29, each of 38 shares).
// v25 (docs §8.179): a New York share's bars to an hour have their timeframe's own times, are over
// once a price from after them is in the answer's bars (the day's last one: the closing auction's),
// and the read says when to ask again (newyork.ts)
const FUNCTION_VERSION = "live-chart-v25-draft-2026-12-31";
// v3: Twelve Data fetches this instance may make in a minute for the
// fallback, so a person flipping through every pair and timeframe cannot
// spend the analysis's shared eight-a-minute key. #146: five — gold's
// 1-minute chart and its Dow reading (5 and 15 minutes, 1 and 4 hours) can
// all be due in the same minute; the key allows eight.
const FALLBACK_FETCHES_PER_MIN = 5;
// #154: the minute's last two of those are left for a chart's bars: the
// Dow reading (four timeframes at once, on a pair just opened) does not
// take them, so the chart itself is not the one left waiting a minute
const DOW_ROOM = 2;

// A bar read is good until its forming bar has moved on a little; the ticker
// for a couple of seconds
const BARS_TTL_MS = 20_000;
const TICKER_TTL_MS = 2_000;
// #124: the history is of closed bars, which do not change; the client
// joins it to the chart's newest bars itself
const HISTORY_TTL_MS = 10 * 60_000;
const AUTH_TTL_MS = 60_000;
const FETCH_BUDGET_MS = 20_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// `missing`: what GMO's 404 gives (#176: NO_KLINE_FILE for the deep history)
const gmoFetch = (missing: unknown): Fetcher => async (url) => {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!r.ok) {
      await r.body?.cancel();
      return r.status === 404 ? missing : null;
    }
    return await r.json().catch(() => null);
  } catch {
    return null;
  }
};
const gmoFetcher: Fetcher = gmoFetch(null);
const gmoDeepFetcher: Fetcher = gmoFetch(NO_KLINE_FILE);

// #153: room for every pair's every timeframe (#154: 37 × 6; #175: 18 × 6,
// #177: 19 × 6, #178: 20 × 6, #180: 21 × 6, the room left as it was; #181:
// 21 × 15 = 315, and room), so a cache is not emptied each time the chart
// moves to another pair
const CACHE_KEYS = 400;
const barsCache = new Map<string, { at: number; body: unknown }>();
const historyCache = new Map<string, { at: number; body: unknown }>();
// #129: each pair's and timeframe's closed bars for the Dow read, until a
// newer bar has closed (and not asked again within DOW_RETRY_MS of a read)
const dowCache = new Map<string, { at: number; closed: Candle[] }>();
const DOW_RETRY_MS = 30_000;
const DOW_SHUT_RETRY_MS = 5 * 60_000;
let tickerCache: { at: number; body: unknown } | null = null;
const authCache = new Map<string, number>();
const fallbackFetches: number[] = [];
// #154: the pairs' prices from Swissquote (logic.ts, "the broker's pairs GMO
// does not serve"). The pair on screen is read again with each ticker read,
// as gold is; the others a few at a time, each at most once a minute, so
// the pair list's prices stay near the market without six requests
// (#154: fifteen; #175: five) every few seconds. `at` is the last try, `readAt` the last answer; a
// price not answered for SQ_KEEP_MS is left out.
const SQ_OTHERS_MS = 60_000;
const SQ_OTHERS_PER_READ = 3;
const SQ_KEEP_MS = 3 * 60_000;
const sqCache = new Map<string, { at: number; readAt: number; tick: Tick | null }>();
// #176: GMO's ended files for the deep history (logic.ts, "the deep
// history"): from this instance's memory, else the table the email sweep
// keeps them in (public.gmo_kline_files, read once an instance for a pair
// and timeframe), else from GMO, and kept there. A file still being written
// is always GMO's. Requests to GMO DEEP_GMO_GAP_MS apart from each
// instance, so up to ten a second (the email sweep's are 200 ms apart;
// GMO's own limit has not been looked up here). A 429 or another failure
// stops the read short, and the client asks again.
const klineMemory = new Map<string, unknown>();
const KLINE_MEMORY_MAX = 4000;
// #181: by the earliest day read in (a later read reaching further back reads the table again)
const klinePreloaded = new Map<string, string>();
// emptied together: what was read in is read in again from the table, not
// fetched from GMO file by file
const clearKlineMemory = () => {
  klineMemory.clear();
  klinePreloaded.clear();
};
const DEEP_GMO_GAP_MS = 100;
let deepGmoNextAt = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

// #389: a share's bars as Yahoo answered them, per timeframe, kept a few
// seconds in this instance (its chart, history and Dow reading are one read;
// a bar that has closed since is read again: barsCache's next_close), its
// price a few seconds, and a search ten minutes
const STOCK_TTL_MS = 20_000;
const STOCK_QUOTE_TTL_MS = 4_000;
const STOCK_SEARCH_TTL_MS = 10 * 60_000;
// (`dev25`: worked out as the bars were read, for the chart that has it; null
// where it could not be)
// (`priced`: the time of the answer's last price; `day`: the trading day it names: tokyo.ts, newyork.ts)
interface StockRead { bars: StockCandle[]; dev25?: Dev25Read | null; priced: number | null; day: Day | null }
const stockCache = new Map<string, StockRead & { at: number }>();
const stockQuoteCache = new Map<string, { at: number; quote: StockQuote | null }>();
const stockSearchCache = new Map<string, { at: number; hits: StockHit[] }>();

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const twelveKey = Deno.env.get("TWELVE_DATA_API_KEY") ?? "";
    if (!supabaseUrl || !anonKey || !serviceKey) return json({ ok: false, error: "サーバー設定エラー" }, 500);
    const rest = (path: string, init: RequestInit = {}) =>
      fetch(`${supabaseUrl}/rest/v1/${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey, "Content-Type": "application/json", ...(init.headers ?? {}) },
      });

    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ ok: false, error: "認証が必要です" }, 401);
    const nowMs = Date.now();
    const known = authCache.get(auth);
    if (known === undefined || known < nowMs) {
      const res = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { Authorization: auth, apikey: anonKey } });
      const user = res.ok ? await res.json().catch(() => null) : null;
      if (!user || typeof user.id !== "string") return json({ ok: false, error: "認証に失敗しました" }, 401);
      if (authCache.size > 500) authCache.clear();
      authCache.set(auth, nowMs + AUTH_TTL_MS);
    }

    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    const action = typeof body?.action === "string" ? body.action : "bars";
    // v2: whether GMO said it is down for maintenance on any call below.
    // Once it has, the rest of the calls are not made: they would all say so.
    let maintenance = false;
    const watched = (f: Fetcher): Fetcher => async (url) => {
      if (maintenance) return null;
      const got = await f(url);
      if (isMaintenance(got)) maintenance = true;
      return got;
    };
    const fetcher = watched(gmoFetcher);
    // v3: the market's reopening, while it may be shut
    const reopens = isPossiblyClosed(nowMs) ? new Date(nextOpen(nowMs)).toISOString() : null;

    // #146: one more Twelve Data read counted for the UTC day, unless the
    // day's count has reached `cap` (false). Counting that fails lets the
    // read go ahead: the chart is not taken down by its own bookkeeping.
    const takeTwelveRead = async (cap: number): Promise<boolean> => {
      try {
        const r = await rest("rpc/take_twelve_data_credit", { method: "POST", body: JSON.stringify({ p_cap: cap }) });
        if (!r.ok) {
          console.error("twelve data count failed:", r.status, await r.text().catch(() => ""));
          return true;
        }
        return (await r.json().catch(() => true)) !== false;
      } catch (err) {
        console.error("twelve data count failed:", err);
        return true;
      }
    };

    // v3: the last bars from Twelve Data, from the table while they are
    // fresh, fetched again when not (within this instance's allowance and,
    // #146, the day's for the timeframe), and stale ones rather than none
    // (#146: `limited` when it was the day's that stopped them)
    const fallbackBars = async (
      pair: string,
      interval: string,
      // #127: gold's own rule for "fresh", and how many bars it reads
      // (#181: given the stored bars too, for a rule that goes by them)
      fresh: (fetchedAtMs: number, bars: Candle[]) => boolean = (t) => nowMs - t < FALLBACK_TTL_MS,
      outputsize?: number,
      // #154: of the minute's allowance, how many to leave (DOW_ROOM)
      room = 0,
    ): Promise<{ bars: Candle[]; fetchedAt: string; limited?: boolean } | null> => {
      const key = `pair=eq.${encodeURIComponent(pair)}&interval=eq.${encodeURIComponent(interval)}`;
      const res = await rest(`live_chart_fallback?${key}&select=bars,fetched_at`);
      const rows = res.ok ? await res.json().catch(() => null) : null;
      const row = Array.isArray(rows) && rows.length > 0 ? rows[0] as { bars?: unknown; fetched_at?: unknown } : null;
      const stored = row && Array.isArray(row.bars) && typeof row.fetched_at === "string"
        ? { bars: row.bars as Candle[], fetchedAt: row.fetched_at }
        : null;
      if (stored && fresh(Date.parse(stored.fetchedAt), stored.bars)) return stored;
      // #181: only a timeframe Twelve Data has is ever asked for (a name it
      // does not know would take the day's read and bring nothing)
      if (!isTwelveServed(interval)) return stored;
      while (fallbackFetches.length > 0 && nowMs - fallbackFetches[0] > 60_000) fallbackFetches.shift();
      if (!twelveKey || fallbackFetches.length >= FALLBACK_FETCHES_PER_MIN - room) return stored;
      // #154: the minute's slot is taken before the day's count is asked, so
      // reads made at once (the Dow reading's timeframes) cannot all pass
      // the check above together; given back when the day's cap says no
      fallbackFetches.push(nowMs);
      if (!(await takeTwelveRead(twelveCapFor(interval)))) {
        const k = fallbackFetches.lastIndexOf(nowMs);
        if (k >= 0) fallbackFetches.splice(k, 1);
        return stored ? { ...stored, limited: true } : null;
      }
      try {
        const r = await fetch(twelveDataUrl(pair, interval, twelveKey, outputsize), { signal: AbortSignal.timeout(10_000) });
        const bars = parseTwelveData(await r.json().catch(() => null), interval);
        // #181: a week's or a month's fewer (twelveMinBars)
        if (!r.ok || !bars || bars.length < twelveMinBars(interval)) return stored;
        const fetchedAt = new Date(nowMs).toISOString();
        const up = await rest("live_chart_fallback?on_conflict=pair,interval", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify({ pair, interval, bars, source: "twelvedata", fetched_at: fetchedAt }),
        });
        if (!up.ok) console.error("fallback store failed:", up.status, await up.text().catch(() => ""));
        return { bars, fetchedAt };
      } catch (err) {
        console.error("fallback fetch failed:", err);
        return stored;
      }
    };
    // #127: gold's bars, from the table while no bar has closed since.
    // #147: bars that could not be read again go on from the prices
    // recorded since they were read. #154: any pair's read as gold is (its
    // prices recorded in live_tick_bars; gold's in gold_tick_bars).
    // #176: GOLD_BARS are read and kept, and the newest `depth` of them are
    // used: TWELVE_CHART_BARS, all of them for the deep history
    type TwelveBars = { bars: Candle[]; fetchedAt: string; limited?: boolean; ticksFrom?: string | null; recorded?: boolean };
    // #291: gold's 1-minute bars, the minutes recorded from Swissquote's
    // prices all day (logic.ts, "gold's 1-minute bars, recorded all day"):
    // the newest `depth` closed ones and the one forming, as of now. No
    // Twelve Data read is taken for them
    const goldMinuteBars = async (depth: number): Promise<TwelveBars | null> => {
      try {
        const res = await rest("rpc/gold_tick_minutes", { method: "POST", body: JSON.stringify({ p_count: depth + 1 }) });
        if (!res.ok) {
          console.error("gold minutes read failed:", res.status, await res.text().catch(() => ""));
          return null;
        }
        const bars = tickMinuteCandles(parseTickMinutes(await res.json().catch(() => null)));
        return bars.length > 0 ? { bars, fetchedAt: new Date(nowMs).toISOString(), recorded: true } : null;
      } catch (err) {
        console.error("gold minutes read failed:", err);
        return null;
      }
    };
    // #147: bars read at `fb.fetchedAt` that could not be read again, gone on
    // with the prices recorded since (#181: on the timeframe read, before a
    // longer one is made of them)
    const withTicks = async (pair: string, interval: string, fb: TwelveBars): Promise<TwelveBars> => {
      try {
        const from = new Date(Math.floor(Date.parse(fb.fetchedAt) / 60_000) * 60_000).toISOString();
        // #291: gold's, a row every minute all day now, through the function
        // that answers them all as one; any other pair's a page at a time
        // until an empty one (the REST API answers a limited number of rows,
        // a thousand by default: some 17 hours of them; logic.ts readTickPages)
        let rows: unknown = null;
        if (isGold(pair)) {
          const res = await rest("rpc/gold_tick_minutes", { method: "POST", body: JSON.stringify({ p_count: 20_000, p_from: from }) });
          if (!res.ok) {
            await res.body?.cancel();
            return fb;
          }
          rows = await res.json().catch(() => null);
        } else {
          const base = `live_tick_bars?pair=eq.${encodeURIComponent(pair)}&select=minute,open,high,low,close,last_at&order=minute.asc&limit=${TICK_PAGE_ROWS}`;
          rows = await readTickPages(async (after) => {
            const res = await rest(`${base}&minute=${after === null ? `gte.${encodeURIComponent(from)}` : `gt.${encodeURIComponent(after)}`}`);
            const got = res.ok ? await res.json().catch(() => null) : null;
            if (!res.ok) await res.body?.cancel();
            return Array.isArray(got) ? got : null;
          });
          if (rows === null) return fb;
        }
        const ext = extendWithTicks(fb.bars, interval, fb.fetchedAt, parseTickMinutes(rows));
        return { ...fb, ...ext };
      } catch (err) {
        console.error("ticks read failed:", pair, err);
        return fb;
      }
    };
    // #181: the timeframes added for the broker's menu (logic.ts, "the
    // timeframes the feeds do not serve as they are"): made of the bars kept
    // for a shorter one, fresh while none of their own bars has closed since
    // those were read (builtFresh) — or, a week's and a month's, Twelve
    // Data's own, by their newest bar (newestBarFresh)
    const twelveAddedBars = async (pair: string, interval: string, room: number, depth: number): Promise<TwelveBars | null> => {
      const from = twelveSourceOf(interval);
      const shut = isPossiblyClosed(nowMs);
      // on the grid of the shorter bars as read (twelveBuiltOffset)
      const fresh = (t: number, bars: Candle[]) =>
        from.of > 1 ? builtFresh(t, nowMs, interval, shut, twelveBuiltOffset(interval, bars)) : newestBarFresh(t, nowMs, interval, bars, shut);
      const read = await fallbackBars(pair, from.base, fresh, twelveReadBars(from.base), room);
      if (!read) return null;
      const fb = fresh(Date.parse(read.fetchedAt), read.bars) ? read : await withTicks(pair, from.base, read);
      const bars = from.of > 1 ? buildCandles(fb.bars, LIVE_STEP_MS[interval], twelveBuiltOffset(interval, read.bars)) : fb.bars;
      return { ...fb, bars: bars.length > depth ? bars.slice(-depth) : bars };
    };
    const twelveBars = async (
      pair: string,
      interval: string,
      room = 0,
      depth = TWELVE_CHART_BARS,
    ): Promise<TwelveBars | null> => {
      if (isGoldMinute(pair, interval)) return goldMinuteBars(depth);
      if (isChartGmoInterval(interval)) return twelveAddedBars(pair, interval, room, depth);
      const fresh = (t: number) => goldFresh(t, nowMs, interval, isPossiblyClosed(nowMs));
      // (#181: the 1-minute bars, more of them: twelveReadBars)
      const read = await fallbackBars(pair, interval, fresh, twelveReadBars(interval), room);
      const fb = read && read.bars.length > depth ? { ...read, bars: read.bars.slice(-depth) } : read;
      if (!fb || fresh(Date.parse(fb.fetchedAt))) return fb;
      return withTicks(pair, interval, fb);
    };
    // v3: GMO cannot be read — Twelve Data's last bars instead (#181: an
    // added timeframe made of the shorter one's, as twelveSourceOf says)
    const outageBars = async (pair: string, interval: string) => {
      const from = twelveSourceOf(interval);
      if (from.of === 1) return fallbackBars(pair, interval);
      // the shorter one's row is shared with its own chart, which reads
      // FALLBACK_BARS of them: too few to make as many of the longer ones
      const fb = await fallbackBars(pair, from.base, (t, bars) => nowMs - t < FALLBACK_TTL_MS && bars.length >= FALLBACK_BARS * from.of, FALLBACK_BARS * from.of);
      if (!fb) return fb;
      return { ...fb, bars: buildCandles(fb.bars, LIVE_STEP_MS[interval], twelveBuiltOffset(interval, fb.bars)) };
    };
    // #176: GMO's ended files for the deep history (logic.ts, "the deep
    // history"): from this instance's memory, else the table the email sweep
    // keeps them in (public.gmo_kline_files; a day's files read once an
    // instance for a pair and timeframe), else from GMO, paced, and kept
    // there. A file still being written is always GMO's. #181: and for the
    // added timeframes' bars and history (fetchChartQuotes), by the file GMO
    // keys them under (a 2-minute chart's are the 1-minute files): the days
    // a read of `count` bars walks are those read from the table.
    // A read of the table, or a store to it, that fails is logged and the
    // read goes on from GMO: the chart is not taken down by its own
    // bookkeeping. The walk does not wait for the stores; `stored` does.
    const keptReader = async (pair: string, interval: string, count: number) => {
      const symbol = GMO_SYMBOLS[pair];
      const spec = CHART_GMO[interval] ?? GMO_INTERVALS[interval];
      // the day files kept, read once an instance (a year's file is asked
      // for as it is needed, newest first: two on the 4-hour chart; on the
      // daily, back to where GMO's files end and the empty year before them,
      // DEEP_YEARS at most)
      const kept = `${symbol}|${spec.name}`;
      const since = jstDayKey(nowMs - (chartDaySpan(interval, count) + 1) * 24 * 60 * 60_000);
      const loaded = klinePreloaded.get(kept);
      if (spec.key === "day" && (loaded === undefined || since < loaded)) {
        try {
          const res = await rest(
            `gmo_kline_files?symbol=eq.${encodeURIComponent(symbol)}&interval=eq.${encodeURIComponent(spec.name)}&date_key=gte.${since}&select=price_type,date_key,body`,
          );
          const rows = res.ok ? await res.json().catch(() => null) : null;
          if (Array.isArray(rows)) {
            for (const r of rows as Array<Record<string, unknown>>) {
              if (typeof r.price_type !== "string" || typeof r.date_key !== "string" || !keepableKlines(r.body)) continue;
              if (klineMemory.size >= KLINE_MEMORY_MAX) clearKlineMemory();
              klineMemory.set(klineFileKey({ symbol, priceType: r.price_type, interval: spec.name, date: r.date_key }), r.body);
            }
            klinePreloaded.set(kept, since);
          } else {
            console.error("kline preload failed:", res.status);
          }
        } catch (err) {
          console.error("kline preload failed:", err);
        }
      }
      const stores: Array<Promise<void>> = [];
      const deepFetcher = watched(gmoDeepFetcher);
      const paced = async (url: string) => {
        const at = Math.max(Date.now(), deepGmoNextAt);
        deepGmoNextAt = at + DEEP_GMO_GAP_MS;
        await sleep(at - Date.now());
        return deepFetcher(url);
      };
      const fetcher: Fetcher = async (url) => {
        const f = klineFileOf(url);
        if (!f || !klineFileEnded(f.date, nowMs)) return paced(url);
        const k = klineFileKey(f);
        if (klineMemory.has(k)) return klineMemory.get(k);
        const got = await paced(url);
        // #181: a year of weeks whose last week has not closed is not kept
        if (got !== NO_KLINE_FILE && keepableKlines(got) && gmoFileClosed(f.interval, got, nowMs)) {
          if (klineMemory.size >= KLINE_MEMORY_MAX) clearKlineMemory();
          klineMemory.set(k, got);
          stores.push(
            rest("gmo_kline_files?on_conflict=symbol,price_type,interval,date_key", {
              method: "POST",
              headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
              body: JSON.stringify({ symbol: f.symbol, price_type: f.priceType, interval: f.interval, date_key: f.date, body: got }),
            })
              .then(async (res) => {
                if (!res.ok) console.error("kline store failed:", res.status, await res.text().catch(() => ""));
              })
              .catch((err) => console.error("kline store failed:", err)),
          );
        }
        return got;
      };
      return { fetcher, stored: async () => void (await Promise.all(stores)) };
    };
    // #181: an added timeframe's bars from GMO (logic.ts fetchChartQuotes),
    // `count` of them at most, through the files kept. A read stopped short
    // (the time allowed, a file not answered) is none, as the old
    // timeframes' walk gives none: not drawn or kept as if it were whole.
    const chartQuotes = async (pair: string, interval: string, count: number) => {
      const reader = await keptReader(pair, interval, count);
      const got = await fetchChartQuotes(pair, interval, count, nowMs, Date.now() + FETCH_BUDGET_MS, reader.fetcher);
      await reader.stored();
      return got && got.complete ? got.bars : null;
    };
    const unavailable = () =>
      maintenance
        ? json({ ok: false, error: "maintenance", reopens, version: FUNCTION_VERSION }, 503)
        : json({ ok: false, error: "feed_unavailable", reopens, version: FUNCTION_VERSION }, 502);

    // #389: a share's bars from Yahoo (kept STOCK_TTL_MS here), and when
    // they were read; while Yahoo does not answer with bars, the last ones
    // this instance read (as of when they were read: one forming then is
    // left out once its time is up, closedBy), else none. `long`: every day from
    // 2000 on, for a Tokyo share's daily chart, and for a share's weeks and months
    // (a share's bars are over, and asked for, on a whole minute, a New York one's at once: an answer from
    // before it would leave the one just over out, one from its first seconds may lack its last prices, and
    // once it is time to ask for these again, none from before that will do)
    const stockStale = (symbol: string, interval: string, at: number): boolean => {
      const minute = Math.floor(nowMs / 60_000) * 60_000;
      if (isTokyo(symbol)) return interval !== "1day" && at < minute;
      return at < minute + [LATE_MS, 4_000, 0].find((x) => nowMs >= minute + x)!;
    };
    const stockBars = async (symbol: string, interval: string, long = isDev25Chart(symbol, interval)): Promise<(StockRead & { fetchedAt: string }) | null> => {
      if (isSpan(interval)) {
        const days = await stockBars(symbol, "1day", true);
        return days && { ...days, dev25: undefined, bars: spansOf(days.bars, interval) };
      }
      const tokyoDays = isDev25Chart(symbol, interval);
      const key = `${symbol}|${interval}${long && !tokyoDays ? "|long" : ""}`;
      const hit = stockCache.get(key);
      const kept = hit ? { bars: hit.bars, dev25: hit.dev25, priced: hit.priced, day: hit.day, fetchedAt: new Date(hit.at).toISOString() } : null;
      if (hit && nowMs - hit.at <= STOCK_TTL_MS && !stockStale(symbol, interval, hit.at)) return kept;
      // v22: the 25-day-average method on the days of an answer. An error there
      // leaves the chart as it is, without it.
      const dev25Of = (days: ReturnType<typeof yahooDays>, cut: boolean): Dev25Read | null => {
        try {
          return days ? dev25Read(days.rows, nowMs, days.priced, cut, CHART_BARS + 1) : null;
        } catch (err) {
          console.error("dev25 failed:", symbol, err);
          return null;
        }
      };
      const keep = (got: StockChart, body: unknown, dev25?: Dev25Read | null) => {
        const tokyo = isTokyo(symbol);
        const bars = interval === "1day" ? got.bars : joinClosing(got.bars, tokyo);
        // (New York's may name the closing price before their bars have it: as good as none then)
        const read: StockRead = { bars, dev25, priced: tokyo || upTo(bars, got.quote?.price) ? pricedOf(body) : null, day: dayOf(body) };
        if (stockCache.size > CACHE_KEYS) stockCache.clear();
        stockCache.set(key, { at: nowMs, ...read });
        // (open or shut as the answer comes: stockTick)
        if (got.quote) stockQuoteCache.set(symbol, { at: nowMs, quote: { ...got.quote, open: got.quote.open && !(read.day !== null && Date.now() >= read.day[1]) } });
        return { ...read, fetchedAt: new Date(nowMs).toISOString() };
      };
      // ... and its newest day made whole; where the answer lacks what that
      // takes, Yahoo's answer of the newest day alone is asked for too
      const withNewest = async (body: unknown): Promise<unknown> => {
        const behind = isTokyo(symbol);
        const got = newestWhole(body, nowMs, null, behind);
        if (!got.lacking) return got.body;
        try {
          const r = await fetch(yahooQuoteUrl(symbol), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(4_000) });
          if (r.ok) return newestWhole(body, nowMs, await r.json().catch(() => null), behind).body;
          console.error("yahoo day failed:", symbol, r.status);
          await r.body?.cancel();
        } catch (err) {
          console.error("yahoo day failed:", symbol, err);
        }
        return got.body;
      };
      if (long) {
        try {
          const r = await fetch(yahooDaysUrl(symbol, nowMs), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(8_000) });
          const body = r.ok ? await r.json().catch(() => null) : null;
          if (!r.ok) {
            console.error("yahoo days failed:", symbol, r.status);
            await r.body?.cancel();
          }
          const whole = yahooDays(body) ? await withNewest(body) : null;
          const got = whole ? parseYahooChart(symbol, whole, interval, nowMs) : null;
          if (got && got.bars.length > 0) return keep(got, whole, tokyoDays ? dev25Of(yahooDays(whole), false) : undefined);
        } catch (err) {
          console.error("yahoo days failed:", symbol, err);
        }
      }
      try {
        const r = await fetch(yahooChartUrl(symbol, interval), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(10_000) });
        const answer = r.ok ? await r.json().catch(() => null) : null;
        const body = interval === "1day" ? await withNewest(answer) : isTokyo(symbol) ? answer : beforeClosing(answer, interval, nowMs);
        const got = parseYahooChart(symbol, body, interval, nowMs);
        if (!r.ok) {
          console.error("yahoo bars failed:", symbol, interval, r.status);
          await r.body?.cancel();
        }
        if (!got || got.bars.length === 0) return kept;
        return keep(got, body, tokyoDays ? dev25Of(yahooDays(body), true) : undefined);
      } catch (err) {
        console.error("yahoo bars failed:", symbol, interval, err);
        return kept;
      }
    };
    // a share's bars that are over: its prices are in (a New York one's days, weeks and months: by the clock)
    const closedStock = (symbol: string, got: StockRead & { fetchedAt: string }, interval: string, bars: StockCandle[] = got.bars): Candle[] =>
      isTokyo(symbol)
        ? tokyoBars(bars, interval, nowMs, Date.parse(got.fetchedAt), got.priced).closed
        : LIVE_STEP_MS[interval] < 86_400_000
        ? newYorkBars(bars, interval, nowMs, Date.parse(got.fetchedAt), got.priced, got.day).closed
        : closedOf(bars, interval, nowMs, got.fetchedAt);
    // #389: a share's price now (kept STOCK_QUOTE_TTL_MS), as a tick: no bid
    // and ask from Yahoo, so both are the price
    const stockTick = async (symbol: string): Promise<Tick | null> => {
      const hit = stockQuoteCache.get(symbol);
      let quote = hit && nowMs - hit.at <= STOCK_QUOTE_TTL_MS ? hit.quote : undefined;
      if (quote === undefined) {
        try {
          const r = await fetch(yahooQuoteUrl(symbol), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(5_000) });
          const body = r.ok ? await r.json().catch(() => null) : null;
          if (!r.ok) await r.body?.cancel();
          const result = (body as { chart?: { result?: Array<{ meta?: Record<string, unknown> }> } } | null)?.chart?.result?.[0];
          // (docs §8.179: open or shut as the answer comes, not as it was asked for: one asked for just before the close
          // may bring the closing price, which would begin a bar of its own)
          quote = parseYahooQuote(symbol, result?.meta ?? null, Date.now());
        } catch (err) {
          console.error("yahoo price failed:", symbol, err);
          quote = null;
        }
        if (stockQuoteCache.size > CACHE_KEYS) stockQuoteCache.clear();
        stockQuoteCache.set(symbol, { at: nowMs, quote });
      }
      return quote ? { bid: quote.price, ask: quote.price, mid: quote.price, time: quote.time, open: quote.open } : null;
    };

    // #389: a share found by ticker, code or English name
    if (action === "search") {
      const q = body?.q;
      if (!isStockQuery(q)) return json({ ok: false, error: "invalid_request" }, 400);
      const key = q.trim().toLowerCase();
      const hit = stockSearchCache.get(key);
      if (hit && nowMs - hit.at <= STOCK_SEARCH_TTL_MS) return json({ ok: true, version: FUNCTION_VERSION, hits: hit.hits });
      try {
        const r = await fetch(yahooSearchUrl(q.trim()), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(8_000) });
        // a word Yahoo will not search for (a Japanese one: 400) finds nothing
        if (r.status === 400) {
          await r.body?.cancel();
          return json({ ok: true, version: FUNCTION_VERSION, hits: [] });
        }
        if (!r.ok) {
          console.error("yahoo search failed:", r.status);
          await r.body?.cancel();
          return json({ ok: false, error: "feed_unavailable", version: FUNCTION_VERSION }, 502);
        }
        const hits = parseYahooSearch(await r.json().catch(() => null));
        if (stockSearchCache.size > CACHE_KEYS) stockSearchCache.clear();
        stockSearchCache.set(key, { at: nowMs, hits });
        return json({ ok: true, version: FUNCTION_VERSION, hits });
      } catch (err) {
        console.error("yahoo search failed:", err);
        return json({ ok: false, error: "feed_unavailable", version: FUNCTION_VERSION }, 502);
      }
    }

    if (action === "ticker") {
      // #154: the pair on screen, if it is one read from Swissquote
      const viewed = isLivePair(body?.pair) && isTwelveFx(body.pair) ? body.pair : null;
      // #389: or a share, whose price is Yahoo's
      const share = isStockSymbol(body?.pair) ? body.pair : null;
      const shareRead = share ? stockTick(share) : Promise.resolve(null);
      const due = swissquoteDue(viewed, (p) => sqCache.get(p)?.at, nowMs, TICKER_TTL_MS, SQ_OTHERS_MS, SQ_OTHERS_PER_READ);
      // taken before the reads, so a read at the same moment does not ask again
      for (const p of due) sqCache.set(p, { readAt: 0, tick: null, ...sqCache.get(p), at: nowMs });
      const sqRead = Promise.all(due.map(async (p) => {
        try {
          const r = await fetch(swissquoteUrl(p), { signal: AbortSignal.timeout(5_000) });
          const tick = r.ok ? parseSwissquoteFx(await r.json().catch(() => null), nowMs) : null;
          if (!r.ok) await r.body?.cancel();
          if (!tick) return;
          sqCache.set(p, { at: nowMs, readAt: nowMs, tick });
          // the pair on screen's price kept, a minute at a time, for its bars
          // between Twelve Data's reads (as gold's, #147)
          if (p === viewed && tick.open && tick.time) {
            const rec = await rest("rpc/record_live_tick", { method: "POST", body: JSON.stringify({ p_pair: p, p_at: tick.time, p_mid: tick.mid }) });
            if (!rec.ok) console.error("tick record failed:", p, rec.status, await rec.text().catch(() => ""));
          }
        } catch (err) {
          console.error("swissquote read failed:", p, err);
        }
      }));
      if (!tickerCache || nowMs - tickerCache.at > TICKER_TTL_MS) {
        // #127: gold's price from Swissquote, beside GMO's
        const goldQuote = async () => {
          try {
            const r = await fetch(GOLD_QUOTE_URL, { signal: AbortSignal.timeout(5_000) });
            return r.ok ? parseSwissquote(await r.json().catch(() => null), nowMs) : null;
          } catch {
            return null;
          }
        };
        const [raw, gold] = await Promise.all([fetcher(TICKER_URL), goldQuote()]);
        const ticks = { ...parseTicker(raw), ...(gold ? { [GOLD]: gold } : {}) };
        // #147: gold's price kept, a minute at a time, for its bars between
        // Twelve Data's reads (only a price from a market trading now). #291:
        // and, as the minute-by-minute recording takes it (signal-alerts
        // goldTicks), none stamped while gold may be shut: whether somebody
        // watched a winter Friday's 21:00-22:00 UTC must not change the bars
        if (gold && gold.open && gold.time && !isPossiblyClosedFor(GOLD, Date.parse(gold.time))) {
          try {
            const r = await rest("rpc/record_gold_tick", { method: "POST", body: JSON.stringify({ p_at: gold.time, p_mid: gold.mid }) });
            if (!r.ok) console.error("gold tick record failed:", r.status, await r.text().catch(() => ""));
          } catch (err) {
            console.error("gold tick record failed:", err);
          }
        }
        if (Object.keys(ticks).length > 0) {
          tickerCache = { at: nowMs, body: { ok: true, version: FUNCTION_VERSION, at: new Date(nowMs).toISOString(), ticks } };
        }
      }
      await sqRead;
      const shareTick = await shareRead;
      const fxTicks: Record<string, Tick> = {};
      for (const p of TWELVE_FX_PAIRS) {
        const hit = sqCache.get(p);
        if (hit?.tick && nowMs - hit.readAt <= SQ_KEEP_MS) fxTicks[p] = hit.tick;
      }
      // GMO's and gold's prices as before: none read (GMO's maintenance)
      // says so, unless the pair on screen is one Swissquote answered for
      const cached = tickerCache && nowMs - tickerCache.at <= TICKER_TTL_MS ? tickerCache.body as { ticks: Record<string, Tick> } : null;
      if (!cached && !(viewed && fxTicks[viewed]) && !shareTick) return unavailable();
      return json({
        ok: true,
        version: FUNCTION_VERSION,
        at: new Date(nowMs).toISOString(),
        ticks: { ...(cached?.ticks ?? {}), ...fxTicks, ...(share && shareTick ? { [share]: shareTick } : {}) },
      });
    }

    if (action === "bars") {
      const pair = body?.pair;
      const interval = body?.interval;
      if (!(isLivePair(pair) || isStockSymbol(pair)) || !isLiveInterval(interval) || !intervalsFor(pair).includes(interval)) {
        return json({ ok: false, error: "invalid_request", pairs: LIVE_PAIRS, intervals: LIVE_INTERVALS }, 400);
      }
      const key = `${pair}|${interval}`;
      const hit = barsCache.get(key);
      if (hit && nowMs - hit.at <= BARS_TTL_MS) {
        // a cached read whose forming bar has since closed is stale (a
        // share's: one past the time it says to ask again; a New York
        // one's also once a new minute has begun: stockStale)
        const was = (hit.body as { read?: { next_close?: string | null; ask_at?: string } }).read;
        const next = was?.ask_at ?? was?.next_close;
        const old = isStockSymbol(pair) && !isTokyo(pair) && stockStale(pair, interval, hit.at);
        if (!old && (!next || Date.parse(next) > nowMs)) return json(hit.body);
      }
      // #389: a share, from Yahoo — the newest TWELVE_CHART_BARS of them, as
      // the pairs read as gold is (no reopening said: the FX week's is not a
      // share's, and Yahoo does not say the next session's)
      if (isStockSymbol(pair)) {
        const got = await stockBars(pair, interval);
        if (!got) return json({ ok: false, error: "feed_unavailable", reopens: null, version: FUNCTION_VERSION }, 502);
        const bars = got.bars.length > TWELVE_CHART_BARS ? got.bars.slice(-TWELVE_CHART_BARS) : got.bars;
        const from: ReadSource = { source: "yahoo", feed: "stock", fetchedAt: got.fetchedAt };
        const read = isTokyo(pair)
          ? tokyoRead(pair, interval, tokyoBars(bars, interval, nowMs, Date.parse(got.fetchedAt), got.priced), nowMs, from)
          : newYorkRead(pair, interval, bars, nowMs, Date.parse(got.fetchedAt), got.priced, got.day, from);
        const out = { ok: true, version: FUNCTION_VERSION, reopens: null, read: got.dev25 ? { ...read, dev25: got.dev25 } : read };
        if (barsCache.size > CACHE_KEYS) barsCache.clear();
        barsCache.set(key, { at: nowMs, body: out });
        return json(out);
      }
      // #127: gold, from Twelve Data (GMO has none); #154: and the pairs GMO
      // does not serve
      if (isTwelvePair(pair)) {
        const fb = await twelveBars(pair, interval);
        if (!fb) return json({ ok: false, error: "feed_unavailable", reopens, version: FUNCTION_VERSION }, 502);
        const out = {
          ok: true,
          version: FUNCTION_VERSION,
          reopens,
          read: twelveRead(pair, fb.bars, interval, nowMs, fb.fetchedAt, fb.limited === true, fb.ticksFrom ?? null, fb.recorded === true),
        };
        if (barsCache.size > CACHE_KEYS) barsCache.clear();
        barsCache.set(key, { at: nowMs, body: out });
        return json(out);
      }
      const quotes = isChartGmoInterval(interval)
        ? await chartQuotes(pair, interval, READ_BARS + 1)
        : await fetchLiveQuotes(pair, interval, nowMs, nowMs + FETCH_BUDGET_MS, fetcher);
      if (!quotes || quotes.length === 0) {
        // v3: GMO cannot be read — the last bars from Twelve Data instead
        const fb = await outageBars(pair, interval);
        if (!fb) return unavailable();
        const read = fallbackRead(pair, interval, fb.bars, nowMs, {
          source: "twelvedata",
          feed: maintenance ? "maintenance" : "unavailable",
          fetchedAt: fb.fetchedAt,
          limited: fb.limited === true,
        });
        // not cached here: the next read should try GMO again
        return json({ ok: true, version: FUNCTION_VERSION, reopens, read });
      }
      const out = { ok: true, version: FUNCTION_VERSION, reopens, read: liveRead(pair, interval, quotes, nowMs) };
      if (barsCache.size > CACHE_KEYS) barsCache.clear();
      barsCache.set(key, { at: nowMs, body: out });
      return json(out);
    }

    // #124: the closed bars before the chart's, from GMO only (Twelve
    // Data's shared key is kept for the chart itself)
    if (action === "history") {
      const pair = body?.pair;
      const interval = body?.interval;
      if (!(isLivePair(pair) || isStockSymbol(pair)) || !isLiveInterval(interval) || !intervalsFor(pair).includes(interval)) {
        return json({ ok: false, error: "invalid_request", pairs: LIVE_PAIRS, intervals: LIVE_INTERVALS }, 400);
      }
      // #176: the deep one (DEEP_HISTORY_BARS), for the Zero-lag TEMA
      const deep = body?.deep === true;
      // #389: a share's, from the same read as its chart (as many as Yahoo keeps)
      if (isStockSymbol(pair)) {
        const got = await stockBars(pair, interval);
        if (!got) return json({ ok: false, error: "feed_unavailable", reopens: null, version: FUNCTION_VERSION }, 502);
        const depth = deep ? GOLD_BARS : TWELVE_CHART_BARS;
        const bars = got.bars.length > depth ? got.bars.slice(-depth) : got.bars;
        return json({ ok: true, version: FUNCTION_VERSION, history: historyOfBars(pair, interval, closedStock(pair, got, interval, bars), nowMs), complete: true });
      }
      // #127: gold's history is the bars it already reads; #154: so is each
      // pair's read as gold is. #176: TWELVE_CHART_BARS of them, as before;
      // the deep one, all GOLD_BARS (one read, the same credit)
      if (isTwelvePair(pair)) {
        const fb = await twelveBars(pair, interval, 0, deep ? GOLD_BARS : TWELVE_CHART_BARS);
        if (!fb) return json({ ok: false, error: "feed_unavailable", reopens, version: FUNCTION_VERSION }, 502);
        return json({ ok: true, version: FUNCTION_VERSION, history: historyOfBars(pair, interval, fb.bars, nowMs, fb.fetchedAt), complete: true });
      }
      if (deep) {
        const key = `${pair}|${interval}|deep`;
        const hit = historyCache.get(key);
        if (hit && nowMs - hit.at <= HISTORY_TTL_MS) return json(hit.body);
        const reader = await keptReader(pair, interval, DEEP_HISTORY_BARS + 1);
        const got = await fetchDeepQuotes(pair, interval, DEEP_HISTORY_BARS + 1, nowMs, Date.now() + FETCH_BUDGET_MS, reader.fetcher);
        await reader.stored();
        if (!got) return unavailable();
        const out = { ok: true, version: FUNCTION_VERSION, history: historyRead(pair, interval, got.bars, nowMs), complete: got.complete };
        // a partial answer is not kept: the next ask goes on reading
        if (got.complete) {
          if (historyCache.size > CACHE_KEYS) historyCache.clear();
          historyCache.set(key, { at: nowMs, body: out });
        }
        return json(out);
      }
      const key = `${pair}|${interval}`;
      const hit = historyCache.get(key);
      if (hit && nowMs - hit.at <= HISTORY_TTL_MS) return json(hit.body);
      const quotes = isChartGmoInterval(interval)
        ? await chartQuotes(pair, interval, HISTORY_BARS + 1)
        : await fetchLiveQuotes(pair, interval, nowMs, nowMs + FETCH_BUDGET_MS, fetcher, HISTORY_BARS + 1);
      if (!quotes || quotes.length === 0) return unavailable();
      const out = { ok: true, version: FUNCTION_VERSION, history: historyRead(pair, interval, quotes, nowMs) };
      if (historyCache.size > CACHE_KEYS) historyCache.clear();
      historyCache.set(key, { at: nowMs, body: out });
      return json(out);
    }

    // #129: Dow theory on four timeframes
    if (action === "dow") {
      const pair = body?.pair;
      // #389: a share's, on its own timeframes (dowTfsFor), from Yahoo
      if (isStockSymbol(pair)) {
        const out = await Promise.all(dowTfsFor(pair).map(async (tf) => {
          const got = await stockBars(pair, tf);
          const closed = got ? closedStock(pair, got, tf) : null;
          return closed && closed.length > 0 ? dowOf(pair, tf, closed) : { tf, error: "unavailable" };
        }));
        return json({ ok: true, version: FUNCTION_VERSION, at: new Date(nowMs).toISOString(), dow: out });
      }
      if (!isLivePair(pair)) return json({ ok: false, error: "invalid_request", pairs: LIVE_PAIRS }, 400);
      const shut = isPossiblyClosedFor(pair, nowMs);
      // the timeframes at once (each within the same fetch budget)
      const out = await Promise.all(dowTfsFor(pair).map(async (tf) => {
        const key = `${pair}|${tf}`;
        const step = LIVE_STEP_MS[tf];
        const hit = dowCache.get(key);
        const newest = hit && hit.closed.length > 0 ? barOpenMs(hit.closed[hit.closed.length - 1].datetime) : NaN;
        // a newer bar has closed since this was read (and a while has
        // passed); while the market may be shut, every few minutes
        const stale = !hit || !Number.isFinite(newest) ||
          (shut ? nowMs - hit.at > DOW_SHUT_RETRY_MS : nowMs >= newest + 2 * step && nowMs - hit.at > DOW_RETRY_MS);
        let closed = hit?.closed ?? null;
        if (stale) {
          if (isTwelvePair(pair)) {
            // #154: within DOW_ROOM, so the chart's own bars come first
            const fb = await twelveBars(pair, tf, DOW_ROOM);
            closed = fb ? closedOf(fb.bars, tf, nowMs, fb.fetchedAt) : closed;
          } else {
            const quotes = await fetchDowQuotes(pair, tf, nowMs, nowMs + FETCH_BUDGET_MS, fetcher);
            closed = quotes && quotes.length > 0 ? splitBars(quotes, tf, nowMs).closed : closed;
          }
          if (closed) {
            if (dowCache.size > CACHE_KEYS) dowCache.clear();
            dowCache.set(key, { at: nowMs, closed });
          }
        }
        return closed && closed.length > 0 ? dowOf(pair, tf, closed) : { tf, error: "unavailable" };
      }));
      return json({ ok: true, version: FUNCTION_VERSION, at: new Date(nowMs).toISOString(), dow: out });
    }

    return json({ ok: false, error: "invalid_request" }, 400);
  } catch (err) {
    console.error("live-chart failed:", err);
    return json({ ok: false, error: "internal_error" }, 500);
  }
});
