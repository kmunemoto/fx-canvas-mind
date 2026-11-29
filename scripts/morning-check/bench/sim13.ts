// Local test bench of morning-check v13 (README.md v13.4): plays production's MACD fade on the 5-minute chart of the five pairs (signal-alerts v43) over the synthetic
// 5-minute GMO day files of gen13.py (made-up prices) with the function's OWN code, read the way the run reads them:
//   the chart's read: live-chart/logic.ts fetchLiveQuotes (the day-file walk of analyze/price-source.ts fetchRecentQuotes, for HISTORY_BARS + 1 bars, with a fetcher that
//   serves the files by the URL production builds, parsed back with signal-alerts/indicators.ts klineFileOf / klineFileKey) and historyRead (the closed bars, rounded as
//   drawn); the newest closed bar's open as the run expects it (index.ts: floor(now / step) * step - step), a read short of HISTORY_BARS not judged;
//   the rule: _shared/macd-fade.ts fadeCloseEntryAt (and closeZonesAt for the bars at 96%, band_bars); the price in: indicators.ts ridePaidAt on the read's own quote of
//   the bar (fadeQuotes); the reads: indicators.ts gmoIntervalsDue ('5min' at minute % 5 in 0, 1, 3), latestCloseMs (the close a read is for) and freshFor('5min'), a
//   second into the minute (startWaitMs); the sweep does nothing while _shared/market-hours.ts isPossiblyClosed; the id: indicators.ts macdhRuleId('5min'); the pairs:
//   indicators.ts MACDH_INTERVAL_OF (the five on '5min').
// It writes (1) the rows production would have left (signal_alerts, one per follower, interval '5min', entry = the price in, stop and target null; the '5min' subscriptions,
// and the pairs' old '15min' / '1h' rows and gold's '1h' row, which v43 does not read) as SQL, (2) the lines the morning check should answer (every entry with its verdict:
// ok where mailed, not_mailable where production could not mail it; its price in, close, near_edge and the MACD numbers), and (3) per pair the bars judged and whether the
// line was at 96% there (windows, band_bars).
//   deno run -A sim13.ts OUTDIR [LIVE_MS]     (LIVE_MS: the go-live constant, default 1795986000000 = 2026-11-29 21:00 UTC, as pairs-v13's syms)
import { closeZonesAt, FADE_SHARE, fadeCloseEntryAt } from "../../../supabase/functions/_shared/macd-fade.ts";
import { isPossiblyClosed } from "../../../supabase/functions/_shared/market-hours.ts";
import {
  freshFor,
  gmoIntervalsDue,
  klineFileKey,
  klineFileOf,
  latestCloseMs,
  MACDH_INTERVAL_OF,
  macdhRuleId,
  ridePaidAt,
} from "../../../supabase/functions/signal-alerts/indicators.ts";
import { fetchLiveQuotes, HISTORY_BARS, historyRead, LIVE_STEP_MS } from "../../../supabase/functions/live-chart/logic.ts";
import { barOpenMs } from "../../../supabase/functions/analyze/state.ts";

const dir = Deno.args[0];
const LIVE = Number(Deno.args[1] ?? 1795986000000);
const MIN = 60_000;
const TF = "5min";
const STEP = LIVE_STEP_MS[TF];
const RULE = macdhRuleId(TF);
// the pairs v43 judges on the 5-minute chart (the five; gold's chart is '1h')
const PAIRS = Object.entries(MACDH_INTERVAL_OF).filter(([, iv]) => iv === TF).map(([p]) => p);
// followers (the user column is a stand-in): two on USD/JPY, one on each other pair, all on '5min' (each pair's twin, added before the release); and the rows production
// keeps that v43 reads no more (the pairs' v41 / v42 rows, gold's '1h' row): written, never followed here
const followersOf = (pair: string) => (pair === "USD/JPY" ? ["u1", "u2"] : ["u1"]);
const OLD_ROWS: [string, string][] = [["USD/JPY", "15min"], ["AUD/USD", "15min"], ["EUR/JPY", "1h"], ["AUD/JPY", "1h"], ["EUR/USD", "1h"], ["XAU/USD", "1h"]];

const meta = JSON.parse(Deno.readTextFileSync(`${dir}/meta.json`)) as { from: number; to: number; symbols: Record<string, { pair: string; d: number; bars: number }> };
const files = new Map<string, unknown>();
const opens = new Map<string, number[]>();
for (const ln of Deno.readTextFileSync(`${dir}/files.tsv`).split("\n")) {
  if (!ln) continue;
  const [symbol, priceType, interval, date, body] = ln.split("\t");
  const b = JSON.parse(body) as { data: { openTime: string }[] };
  files.set(klineFileKey({ symbol, priceType, interval, date }), b);
  if (priceType === "BID") {
    const list = opens.get(symbol) ?? [];
    for (const r of b.data) list.push(Number(r.openTime));
    opens.set(symbol, list);
  }
}
// the fetcher the walk asks: the kept file of the URL's symbol, side, interval and day; null where none is kept (GMO's answer for a day with no file is not modeled).
// `asked` = the day keys the walk asked for (kept or not), for the reach below
let asked: string[] = [];
const fetcher = (url: string): Promise<unknown | null> => {
  const f = klineFileOf(url);
  if (f) asked.push(f.date);
  return Promise.resolve(f ? (files.get(klineFileKey(f)) ?? null) : null);
};

const iso = (ms: number) => new Date(ms).toISOString();
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const num = (v: number) => `'${JSON.stringify(v)}'::float8`;
const sql: string[] = [];
const expect: Record<string, unknown>[] = [];
const judged: Record<string, { open: number[]; band: number[] }> = {};
const notJudged: Record<string, number> = {};
// the reach of production's walk at the first bar of each GMO day (the oldest day key it asked for), by the key's weekday and how many days back: README.md v13.1
const reach: Record<string, number> = {};
const gmoKey = (ms: number) => new Date(ms + 3 * 3_600_000).toISOString().slice(0, 10).replace(/-/g, "");
const daysBack = (k: string, old: string) => (Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6)) - Date.UTC(+old.slice(0, 4), +old.slice(4, 6) - 1, +old.slice(6))) / 86_400_000;
let entriesAll = 0;
let mailed = 0;

// the moments production reads a bar's close, a second into the minute: while the close's own five minutes last, where gmoIntervalsDue has '5min' and the close a read
// is for (latestCloseMs) is this one, within freshFor('5min') of it (the run's fadeAtClose: age = now - close, in [0, freshFor])
const readsOf = (closeMs: number): number[] => {
  const out: number[] = [];
  for (let m = 0; m * MIN <= freshFor(TF); m++) {
    const t = closeMs + m * MIN + 1000;
    if (gmoIntervalsDue(t).includes(TF) && latestCloseMs(TF, t) === closeMs && t - closeMs <= freshFor(TF)) out.push(t);
  }
  return out;
};

for (const pair of PAIRS) {
  const symbol = Object.keys(meta.symbols).find((s) => meta.symbols[s].pair === pair) as string;
  const d = meta.symbols[symbol].d;
  const tick = 10 ** -d;
  for (const w of followersOf(pair)) sql.push(`insert into public.signal_alert_subscriptions (who, pair, interval, rule) values (${q(w)}, ${q(pair)}, '5min', 'macdx');`);
  const list = (opens.get(symbol) ?? []).slice().sort((a, b) => a - b);
  judged[pair] = { open: [], band: [] };
  notJudged[pair] = 0;
  for (let j = 599; j < list.length; j++) {
    const open = list[j];
    const closeMs = open + STEP;
    const reads = readsOf(closeMs);
    if (reads.length !== 3) throw new Error(`reads of ${iso(closeMs)}: ${reads.length}`);
    // the chart's read at the first of them (the files are final, so the later two read the same bars)
    const t0 = reads[0];
    asked = [];
    const quotes = await fetchLiveQuotes(pair, TF, t0, Number.POSITIVE_INFINITY, fetcher, HISTORY_BARS + 1);
    if (gmoKey(open) !== gmoKey(list[j - 1]) && asked.length > 0) {
      const k = gmoKey(open);
      const tag = `${"SunMonTueWedThuFriSat".slice(new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6))).getUTCDay() * 3).slice(0, 3)} K-${daysBack(k, asked.slice().sort()[0])}`;
      reach[tag] = (reach[tag] ?? 0) + 1;
    }
    const closed = quotes ? historyRead(pair, TF, quotes, t0).candles : [];
    const newest = closed.length > 0 ? barOpenMs(closed[closed.length - 1].datetime) : Number.NaN;
    if (closed.length < HISTORY_BARS || newest !== Math.floor(t0 / STEP) * STEP - STEP) {
      notJudged[pair]++;
      continue;
    }
    if (newest !== open) throw new Error(`${pair} ${iso(open)}: the read's newest bar is ${iso(newest)}`);
    const closes = closed.map((c) => c.close);
    const zs = closeZonesAt(closes);
    if (zs === null) throw new Error(`${pair} ${iso(open)}: no zones`);
    const band = (zs.z.top > 0 && zs.z.m >= FADE_SHARE * zs.z.top) || (zs.z.bottom < 0 && zs.z.m <= FADE_SHARE * zs.z.bottom);
    judged[pair].open.push(open);
    judged[pair].band.push(band ? 1 : 0);
    const entry = fadeCloseEntryAt(closes);
    if (!entry) continue;
    entriesAll++;
    const close = closes[closes.length - 1];
    // near_edge, worked out here on its own: the decision with the bar's own close two ticks lower and higher (the 599 closes before it as they are)
    const moved = (k: number) => {
      const w2 = closes.slice(closes.length - 600);
      w2[599] = Number((close + k * tick).toFixed(d));
      return fadeCloseEntryAt(w2)?.side ?? null;
    };
    const near = moved(-2) !== entry.side || moved(2) !== entry.side;
    // the price in: the ask close (BUY) or the bid close (SELL) of the read's own quote of the bar (fadeQuotes), through production's ridePaidAt
    const quote = (quotes ?? []).find((x) => Date.parse(x.datetime) === newest);
    if (!quote) throw new Error(`${pair} ${iso(open)}: no quote`);
    const price = ridePaidAt(entry.side, quote);
    const at = reads.find((ms) => !isPossiblyClosed(ms)) ?? null;
    const why: string[] = [];
    if (at === null) why.push("weekend_window");
    if (open < LIVE) why.push("before_go_live");
    const mail = why.length === 0;
    if (mail) {
      mailed++;
      for (const w of followersOf(pair)) {
        sql.push(
          `insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who) values ('signal', ${q(pair)}, '${TF}', ` +
            `'${iso(open)}', '${iso(closeMs)}', '${entry.side}', ${num(price)}, null, null, '${RULE}', 'sent', '${iso((at as number) + 1500)}', '${iso((at as number) + 2500)}', ${q(w)});`,
        );
      }
    }
    const z = entry.z;
    expect.push({
      pair, bar: open, side: entry.side, zside: entry.zside, verdict: mail ? "ok" : "not_mailable", why: why.join(";"), near, price, close,
      m: z.m, edge: entry.zside === "top" ? z.top : z.bottom, mark: FADE_SHARE * (entry.zside === "top" ? z.top : z.bottom), share0: entry.share0,
    });
  }
}
for (const [pair, iv] of OLD_ROWS) sql.push(`insert into public.signal_alert_subscriptions (who, pair, interval, rule) values ('u1', ${q(pair)}, '${iv}', 'macdx');`);

Deno.writeTextFileSync(`${dir}/rows.sql`, sql.join("\n") + "\n");
Deno.writeTextFileSync(`${dir}/expect.json`, JSON.stringify(expect));
Deno.writeTextFileSync(`${dir}/judged.json`, JSON.stringify({ live: LIVE, rule: RULE, followers: Object.fromEntries(PAIRS.map((p) => [p, followersOf(p).length])), reach, judged }));
const nm = expect.filter((x) => x.verdict === "not_mailable");
console.log(
  `pairs ${PAIRS.join(", ")} on ${TF} (${RULE}); the walk's oldest key at a GMO day's first bar (key's weekday, days back: days x pairs) ${JSON.stringify(reach)}; bars not judged (short or not yet) ${JSON.stringify(notJudged)}; entries ${entriesAll} (mailed ${mailed}, not mailable ${nm.length}: weekend ${nm.filter((x) => String(x.why).includes("weekend")).length}, before go-live ${nm.filter((x) => String(x.why).includes("before")).length}); near_edge true ${expect.filter((x) => x.near).length}; rows ${sql.length}`,
);
