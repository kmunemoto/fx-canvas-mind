// docs/OPERATIONS.md §8.172: a Tokyo day as the app reads it, looked at from before the open until after the close (research/
// dev25-look.ts is the night after). At each time, for some known shares and some drawn at random: of when is Yahoo's last
// price, what has the row of today in the long answer and in the one-day answer, of which day is the newest row before it and
// has it a close, whose close does the one-day answer name as the one before (the function trusts it only where it is not the
// last whole one's, days.ts), what does the function make of it (live-chart/days.ts newestWhole) and what does the method say
// of today (_shared/dev25.ts), and is the open still the one first seen? For the known shares also: has the newest week and
// month its close?
// Prints counts and clock times only: no price, and no share's own result (this repository and its logs are public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/dev25-day.ts SHARES TIMES
//   TIMES  when to look, in Japan, parted by commas (2026-12-28T09:05,2026-12-28T09:16), "now" for now; one gone by is left out
import { dev25Read, dayBars, tokyoDay } from "../supabase/functions/_shared/dev25.ts";
import { newestWhole, yahooDays, yahooDaysUrl } from "../supabase/functions/live-chart/days.ts";
import { yahooChartUrl, yahooQuoteUrl, YAHOO_HEADERS } from "../supabase/functions/live-chart/stocks.ts";

const most = Number(Deno.args[0] ?? 40);
const times = (Deno.args[1] ?? "now").split(",").map((t) => (t === "now" ? Date.now() : Date.parse(`${t}:00+09:00`)));
const LISTED = ["7203.T", "6758.T", "7974.T", "9984.T", "8306.T", "7267.T", "4063.T", "9432.T", "6861.T", "8035.T"];
const seeded = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rnd = seeded(2512);
const codes = [...new Set([...LISTED, ...Array.from({ length: most * 5 }, () => `${1300 + Math.floor(rnd() * 8700)}.T`)])];
const sleep = (ms: number) => new Promise((f) => setTimeout(f, Math.max(0, ms)));
const clock = (ms: number) => (Math.abs(ms) < 4e12 ? new Date(ms + 9 * 3_600_000).toISOString().slice(11, 16) : "an odd time");
const ask = async (url: string): Promise<unknown | "404"> => {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(20_000) });
      if (r.ok) return await r.json();
      await r.body?.cancel();
      if (r.status === 404) return "404";
    } catch { /* again */ }
    await sleep(2_000 * (k + 1));
  }
  return null;
};
let shares: string[] | null = null;
const first = new Map<string, number>(); // the open of a day as first seen
const closed = new Map<string, { day: string; price: number }>(); // the last price, as last seen before today's first
for (const [n, at] of times.entries()) {
  if (at < Date.now() - 60_000 && n < times.length - 1) continue;
  await sleep(at - Date.now());
  const began = Date.now();
  const today = tokyoDay(began);
  const tables = new Map<string, Map<string, number>>();
  const count = (table: string, k: string) => {
    const m = tables.get(table) ?? new Map<string, number>();
    tables.set(table, m.set(k, (m.get(k) ?? 0) + 1));
  };
  const looked: string[] = [];
  // (the known shares first at every time: a refusal at the first one is not to leave them out of the rest)
  const queue = [...new Set([...LISTED, ...(shares ?? codes)])];
  const one = async (symbol: string) => {
    const nowMs = Date.now();
    const long = await ask(yahooDaysUrl(symbol, nowMs));
    if (long === "404") return;
    const day1 = await ask(yahooQuoteUrl(symbol));
    const raw = yahooDays(long);
    if (!raw || raw.rows.length === 0) return;
    if (shares === null && looked.length >= most) return;
    looked.push(symbol);
    const rel = (d: string | null) => (d === null ? "none" : d === today ? "today" : d > today ? "a later day" : `${Math.round((Date.parse(today) - Date.parse(d)) / 86_400_000)} days ago`);
    const p = raw.priced;
    count("the last price", p.at === null ? "without a time" : tokyoDay(p.at) === today ? `today, ${Math.round((nowMs - p.at) / 60_000)} minutes old` : `${rel(tokyoDay(p.at))}, ${clock(p.at)}`);
    const kind = (rows: typeof raw.rows) => rows.map((r) => {
      const none = (["open", "high", "low", "close"] as const).filter((k) => r[k] === null);
      const flat = r.open !== null && r.open === r.high && r.high === r.low && r.low === r.close;
      return `${none.length === 4 ? "no price" : none.length ? `no ${none.join(", no ")}` : flat ? "one price" : "four prices"}${r.volume === null ? ", no volume" : r.volume === 0 ? ", volume 0" : ""}${r.close !== null && p.price !== null ? Math.abs(r.close / p.price - 1) < 1e-6 ? ", closes at the last price" : ", closes at another price" : ""}`;
    }).join(" + ") || "no row";
    count("the row of today, long answer", kind(raw.rows.filter((r) => r.day === today)));
    const alone = yahooDays(day1);
    count("the newest row, one-day answer", alone && alone.rows.length ? `${rel(alone.rows[alone.rows.length - 1].day)}: ${kind(alone.rows.slice(-1))}` : "none");
    const past = raw.rows.filter((r) => r.day < today && [r.open, r.high, r.low, r.close, r.volume].some((v) => v !== null));
    const before = past.slice(-3);
    count("the three days before, long answer", before.every((r) => r.close !== null) ? "all have a close" : `no close ${before.filter((r) => r.close === null).map((r) => rel(r.day)).join(", ")}`);
    const newest = past[past.length - 1];
    if (p.price !== null && p.at !== null && tokyoDay(p.at) < today) closed.set(symbol, { day: tokyoDay(p.at), price: p.price });
    const was = closed.get(symbol);
    count("the newest row before today, long answer", `${rel(newest?.day ?? null)}${newest ? `, ${newest.close === null ? "no" : "with its"} close` : ""}${!was || !newest ? "" : was.day === newest.day ? "" : `, though the last price before today was of ${rel(was.day)}`}`);
    // (only once today has a price does the one-day answer name the day before's)
    if (p.at !== null && tokyoDay(p.at) === today) {
      const named = Number((day1 as { chart?: { result?: { meta?: { chartPreviousClose?: unknown } }[] } } | null)?.chart?.result?.[0]?.meta?.chartPreviousClose ?? NaN);
      const closes = past.flatMap((r) => (r.close === null ? [] : [r.close]));
      const whole = closes[closes.length - 1] ?? NaN;
      const [right, last] = [was !== undefined && Math.fround(named) === Math.fround(was.price), Math.fround(named) === Math.fround(whole)];
      // (2026-12-28: it was another in 34 shares of 37 at 9:17, in 2 of 39 at 9:25, in none of 40 at 9:40)
      const back = closes.slice(-6, -1).reverse().findIndex((c) => Math.fround(c) === Math.fround(named)) + 1;
      count("the close before, as the one-day answer names it", Number.isNaN(named) ? "none"
        : !was ? `the last price before today was not seen; ${last ? "the last whole close there is" : "not the last whole close there is"}`
        : right && last ? "the last price before today, and the last whole close there is" : right ? "the last price before today, whose close is not there" : last ? "the last whole close there is, not the last price before today"
        : back ? `another: the close ${back === 1 ? "one trading day" : `${back} trading days`} before the last whole one` : "another, and none of the five closes before the last whole one");
      // what the function makes of the close of the day before where it is out; and what it would make of it, were it out: taken
      // out of a copy, the one-day answer being the one Yahoo gave while that close was there (as in every share on 2026-12-28)
      const truth = newest?.close ?? (was && was.day === newest?.day ? was.price : null);
      const out = JSON.parse(JSON.stringify(long)) as { chart: { result: { timestamp: number[]; indicators: { quote: { close: (number | null)[] }[] } }[] } };
      const res = out.chart.result[0];
      const row = res.timestamp.findLastIndex((t) => Math.abs(t) < 4e9 && tokyoDay(t * 1000) === newest?.day);
      if (row >= 0 && newest && truth !== null) {
        res.indicators.quote[0].close[row] = null;
        const made = newestWhole(out, nowMs, day1);
        const got = yahooDays(made.body)?.rows.find((r) => r.day === newest.day)?.close ?? null;
        count(`the day before's close, ${newest.close === null ? "which is out" : "had it been out"}`, got === null ? "waited for" : Math.fround(got) === Math.fround(truth) ? "made right" : "MADE WRONG");
      }
    }
    // as the function does it
    const once = newestWhole(long, nowMs);
    const whole = once.lacking ? newestWhole(long, nowMs, day1) : once;
    count("the day of the last price, made whole", whole.lacking ? "still lacking" : once.lacking ? "from the one-day answer" : whole.body === long ? "whole as it came" : "its close, high or low from the last price");
    const days = yahooDays(whole.body)!;
    const r = dev25Read(days.rows, nowMs, days.priced, false, 121);
    if (!r) return count("the method", "no answer");
    const said = r.to === today ? `today is judged${r.sure ? "" : ", by the clock"}` : r.today === today ? "today is trading" : `judged to ${rel(r.to)}${r.today ? `, ${rel(r.today)} trading` : ""}`;
    count("the method", `${said}${r.missing ? `, ${rel(r.missing)} missing` : ""}${r.ask_at ? `, asks again at ${clock(Date.parse(r.ask_at))}` : ""}`);
    if (LISTED.includes(symbol)) for (const [name, interval] of [["week", "1week"], ["month", "1month"]] as const) {
      const w = (await ask(yahooChartUrl(symbol, interval)) as { chart?: { result?: { timestamp?: number[]; indicators?: { quote?: Record<string, (number | null)[]>[] } }[] } } | null)?.chart?.result?.[0];
      const q = w?.indicators?.quote?.[0];
      const n = (w?.timestamp?.length ?? 0) - 1;
      if (!q || n < 1) { count(`the newest ${name}`, "no answer"); continue; }
      const none = (i: number) => ["open", "high", "low", "close"].filter((k) => q[k]?.[i] == null);
      const said = (i: number) => (none(i).length === 0 ? "whole" : none(i).length === 4 ? "no price" : `no ${none(i).join(", no ")}`);
      count(`the newest ${name}`, `${said(n)} (from ${clock(w!.timestamp![n] * 1000)}), the one before ${said(n - 1)}`);
    }
    const mine = dayBars(days.rows).find((d) => d.day === today);
    if (mine) {
      const had = first.get(`${today} ${symbol}`);
      if (had === undefined) first.set(`${today} ${symbol}`, mine.open);
      else count("the open of today", Math.abs(mine.open / had - 1) < 1e-6 ? "as first seen" : "another than first seen");
    }
  };
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let s = queue.shift(); s !== undefined && (shares !== null || looked.length < most); s = queue.shift()) {
      // (one answer that cannot be read is counted: the times after it are looked at all the same)
      await one(s).catch((e) => count("not read", e instanceof Error ? e.name : "an error"));
    }
  }));
  // (as many as were asked for, or the next time looks for them again)
  if (looked.length >= most) shares ??= looked;
  console.log(`==== ${today} ${clock(began)} in Japan: ${looked.length} shares`);
  for (const [table, m] of tables) console.log(`${table}: ${[...m].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${v} ${k}`).join("; ")}`);
}
