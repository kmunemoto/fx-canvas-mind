// docs/OPERATIONS.md §8.172: the app's own way of reading a Tokyo share's days (supabase/functions/live-chart/days.ts and
// stocks.ts) and its rule (_shared/dev25.ts) on Yahoo's real answers, on GitHub's runner (the development container cannot
// reach Yahoo). It asks:
//   1. are the rule's trades those of the study's program, ma25dev.py, trade for trade, on the same answers? The program is
//      run with the app's SPARE for this; and how far are they from what it counted, which took a billionth (less than the
//      rounding of Yahoo's single precision)?
//   2. are the chart's candles the same in the new, long answer (all days since 2000) as in the old one (ten years)? The day
//      of the last price is new: Yahoo leaves its close out at night, and the function gives it the last price (newestWhole)
//   3. is a finished day known as finished by Yahoo's last price and its time?
//   4. (60 shares) have the week's and the month's newest bars, which the function reads as before, their close? And is the
//      close before, as the one-day answer names it, that of the trading day before the last price's; and are its row's close
//      and that one the last price and the named one in single precision, to the last bit?
// Prints counts and clock times only: no price, and no share's own result (this repository and its logs are public).
// usage: deno run --allow-read --allow-net=query1.finance.yahoo.com research/dev25-live.ts DIR SAME.json COUNTED.json
//   DIR           Yahoo's answers as ma25dev-fetch.py kept them
//   SAME.json     the trades ma25dev.py found in them with the app's SPARE; COUNTED.json: as it is, as in docs §8.171
import { dayBars, dev25Read, dev25Walk, tokyoDay, tokyoDayOver, type Dev25Read } from "../supabase/functions/_shared/dev25.ts";
import { newestWhole, yahooDays, yahooDaysUrl } from "../supabase/functions/live-chart/days.ts";
import { parseYahooChart, yahooChartUrl, YAHOO_HEADERS, yahooQuoteUrl } from "../supabase/functions/live-chart/stocks.ts";

const END = "2026-12-24"; // the study's last day
const [dir, same, counted] = Deno.args;
const names = [...Deno.readDirSync(dir)].map((f) => f.name.replace(/\.json$/, "")).filter((n) => n.endsWith(".T")).sort();
let bad = 0;

// 1. trade for trade
{
  type Row = (string | number | boolean | null)[]; // "wait", the stop, bought, sold, paid, price, gain, days, lowest, held, odd day, ...
  const found = (file: string) => (JSON.parse(Deno.readTextFileSync(file)) as { shares: { id: string; bars: number; rows: Row[] }[] }).shares
    .filter((x) => x.id.endsWith(".T")).map((x) => ({ ...x, rows: x.rows.filter((r) => r[0] === "wait") }));
  const theirs = found(same);
  const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  let [shares, trades, held, odd, differ] = [0, 0, 0, 0, 0];
  for (const { id, bars: n, rows } of theirs) {
    const read = yahooDays(JSON.parse(Deno.readTextFileSync(`${dir}/${id}.json`)));
    const bars = dayBars(read?.rows ?? []).filter((b) => b.day <= END);
    const mine = dev25Walk(bars).trades;
    const last = bars[bars.length - 1];
    shares++;
    trades += rows.length;
    held += mine.filter((m) => m.sold === null).length;
    odd += mine.filter((m) => m.odd !== null).length;
    const ok = bars.length === n && rows.length === mine.length && rows.every((r, k) => {
      const m = mine[k];
      const price = m.price ?? last.close;
      return r[2] === m.bought && r[3] === (m.sold ?? last.day) && near(r[4] as number, m.paid) && near(r[5] as number, price) && near(r[6] as number, price / m.paid - 1) &&
        r[7] === m.days && near(r[8] as number, m.low / m.paid - 1) && r[9] === (m.sold === null) && (r[10] !== "") === (m.odd !== null) && /[qs]/.test(String(r[14] ?? "")) === m.thin;
    });
    if (!ok) differ++;
  }
  bad += differ;
  console.log(`1. the app's rule beside the study's program with the same SPARE, up to ${END}: ${shares} Tokyo shares, ${trades} trades (${held} still held, ${odd} with a jump): ${differ} shares differ`);
  const before = found(counted);
  const keys = (list: typeof theirs) => new Set(list.flatMap((x) => x.rows.map((r) => `${x.id} ${r[2]} ${r[9] ? "held" : r[3]}`)));
  const [now, was] = [keys(theirs), keys(before)];
  const mean = (v: number[]) => `${((v.reduce((x, y) => x + y, 0) / v.length) * 100).toFixed(2)}%`;
  const sums = (list: typeof theirs) => {
    const rows = list.flatMap((x) => x.rows.filter((r) => r[10] === ""));
    const [out, open] = [rows.filter((r) => !r[9]), rows.filter((r) => r[9])].map((v) => v.map((r) => r[6] as number));
    return `${rows.length} bought, ${out.length} sold (${out.filter((v) => v > 1e-6).length} with a gain), ${open.length} held at ${mean(open)}, all together ${mean([...out, ...open])} a trade`;
  };
  console.log(`   beside what the study counted, a billionth to spare: ${[...now].filter((k) => !was.has(k)).length} trades it has not, ${[...was].filter((k) => !now.has(k)).length} of its ${was.size} the app has not`);
  console.log(`   without those with a jump, as counted: ${sums(before)}`);
  console.log(`   with the app's SPARE: ${sums(theirs)}`);
}

// 2. and 3., on answers asked for now, as the function asks
const count = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
const said = (m: Map<string, number>, most = 12) => [...m].sort((a, b) => b[1] - a[1]).slice(0, most).map(([k, n]) => `${k}: ${n}`).join("; ") + (m.size > most ? `; ${m.size - most} other kinds` : "");
const ask = async (url: string): Promise<{ body: unknown; kb: number; ms: number } | null> => {
  for (let k = 0; k < 3; k++) {
    try {
      const t = performance.now();
      const r = await fetch(url, { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(20_000) });
      const text = await r.text();
      if (r.ok) return { body: JSON.parse(text), kb: text.length / 1024, ms: performance.now() - t };
    } catch { /* again */ }
    await new Promise((f) => setTimeout(f, 3_000 * (k + 1)));
  }
  return null;
};
const clock = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(11, 16);
const middle = (v: number[], at: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * at))];
const [candles, rowsOff, where, priced, closeIs, over, stamps, twice, holes, state, lists, filled] = Array.from({ length: 12 }, () => new Map<string, number>());
const kbs: number[] = [], mss: number[] = [];
let [asked, none] = [0, 0];
const one = async (symbol: string) => {
  const nowMs = Date.now();
  const long = await ask(yahooDaysUrl(symbol, nowMs));
  await new Promise((f) => setTimeout(f, 300));
  const short = await ask(yahooChartUrl(symbol, "1day"));
  await new Promise((f) => setTimeout(f, 300));
  if (!long || !short) {
    none++;
    return;
  }
  asked++;
  kbs.push(long.kb);
  mss.push(long.ms);
  // the newest day made whole, as the function does it
  const once = newestWhole(long.body, nowMs);
  const whole = once.lacking ? newestWhole(long.body, nowMs, (await ask(yahooQuoteUrl(symbol)))?.body ?? null) : once;
  count(filled, whole.lacking ? "lacking" : once.lacking ? "from the answer of that day alone" : whole.body === long.body ? "whole as it came" : "its close from the last price");
  // a day's close lies between its lowest and its highest price: does the last price, where the row has no close?
  const came = yahooDays(long.body);
  const bare = came?.priced.at ? came.rows.find((x) => x.day === tokyoDay(came.priced.at!) && x.close === null && x.high !== null && x.low !== null) : undefined;
  if (bare && came?.priced.price) {
    const [off, p] = [Math.max(bare.low! / came.priced.price, came.priced.price / bare.high!) - 1, came.priced.price];
    count(within, off <= 1e-6 ? "yes" : off <= 0.01 ? "off by a hundredth at most" : off <= 0.1 ? "off by a tenth at most" : `no: ${p > bare.high! ? "over" : "under"} by more`);
  }
  // the chart's candles: the newest 800 of either answer (of the old one as the released function read it)
  const [a, b] = [whole.body, short.body].map((x) => parseYahooChart(symbol, x, "1day", nowMs)?.bars ?? []);
  const from = [a, b].map((x) => x[Math.max(0, x.length - 800)]?.datetime ?? "").sort()[1];
  const [ja, jb] = [a, b].map((x) => new Map(x.filter((c) => c.datetime >= from).map((c) => [c.datetime, JSON.stringify(c)])));
  const off = [...new Set([...ja.keys(), ...jb.keys()])].filter((d) => ja.get(d) !== jb.get(d));
  count(candles, off.length === 0 ? "the same" : "not the same");
  for (const d of off) count(rowsOff, !ja.has(d) ? "a day only in the ten years" : !jb.has(d) ? (d === a[a.length - 1]?.datetime ? "the newest day is new" : "an older day only in the long answer") : d === a[a.length - 1]?.datetime ? "the newest day's numbers" : "an older day's numbers");
  if (off.length > 0) count(where, off.length > 20 ? "over 20 days" : `${off.length} days`);
  // the newest day, by Yahoo's last price
  const days = yahooDays(whole.body);
  if (!days) return count(state, "not days");
  const rows = dayBars(days.rows);
  const last = rows[rows.length - 1];
  const p = days.priced;
  if (last && p.at !== null) {
    count(priced, `${tokyoDay(p.at) === last.day ? "the newest row's day" : tokyoDay(p.at) < last.day ? "a day before the newest row's" : "a day after the newest row's"} ${clock(p.at)}`);
    count(closeIs, p.price === null ? "no price" : Math.abs(last.close / p.price - 1) < 1e-5 ? "the row's close" : "another");
    // as if read at 16:00 in Japan on that very day
    const o = tokyoDayOver(last.day, last.close, Date.parse(`${last.day}T16:00:00+09:00`), p);
    count(over, o.over ? "known as over by its last price" : "not known before 16:30");
  } else count(priced, "no time of a last price");
  const raw = days.rows;
  count(twice, new Set(raw.map((x) => x.day)).size === raw.length ? "each day once" : raw[raw.length - 1].day === raw[raw.length - 2]?.day ? "the newest day twice" : "an older day twice");
  const half = (x: (typeof raw)[number]) => x.close === null && x.open !== null;
  count(holes, raw.length === 0 ? "none at all" : raw.some(half) ? "a row with an open and no close" : raw[raw.length - 1].close === null ? "the newest row without a price" : raw.some((x) => x.close === null) ? "older rows without a price" : "none");
  const ts = ((long.body as { chart: { result: { timestamp: number[] }[] } }).chart.result[0].timestamp ?? []) as number[];
  count(stamps, clock(ts[ts.length - 1] * 1000));
  const r = dev25Read(raw, nowMs, p, false, 121);
  if (!r) return count(state, "none");
  const held = (x: Dev25Read) => x.trades.length > 0 && x.trades[x.trades.length - 1].sold === null;
  count(state, `${r.today === null ? "all days judged" : "a day trading"}${r.missing === null ? "" : ", a day missing"}${r.sure ? "" : ", by the clock"}${r.order ? `, ${r.order.side} due` : ""}${held(r) ? ", held" : ""}${r.next?.odd ? ", a jump in the 25 days" : ""}`);
  // counted on ten years only: would the list be another?
  const ten = yahooDays(newestWhole(short.body, nowMs).body);
  const c = ten ? dev25Read(ten.rows, nowMs, ten.priced, true, 121) : null;
  const list = (x: Dev25Read | null) => JSON.stringify(x?.trades.map((t) => [t.bought, t.sold]));
  count(lists, list(c) === list(r) ? "the same" : held(r) && !(c && held(c)) ? "another, and one still held is missing" : "another");
};
const longer = new Map<string, number>();
const [prior, bits, single] = Array.from({ length: 3 }, () => new Map<string, number>());
const within = new Map<string, number>();
const weeks = async (symbol: string) => {
  const [day1, all] = [(await ask(yahooQuoteUrl(symbol)))?.body, (await ask(yahooDaysUrl(symbol, Date.now())))?.body];
  const said1 = (day1 as { chart?: { result?: { meta?: Record<string, unknown> }[] } } | undefined)?.chart?.result?.[0]?.meta;
  const rows1 = yahooDays(all);
  if (!said1 || !rows1 || rows1.priced.at === null) count(prior, "no answer");
  else {
    const was = rows1.rows.filter((x) => x.day < tokyoDay(rows1.priced.at!) && x.open !== null).pop();
    const near = (v: unknown, to: number | null | undefined) =>
      typeof v !== "number" ? "not there" : to == null ? "no close to compare" : Math.fround(v) === to ? "the same to the bit" : Math.abs(v / to - 1) < 1e-5 ? "about the same" : "another";
    count(prior, `chartPreviousClose ${near(said1.chartPreviousClose, was?.close)}, previousClose ${near(said1.previousClose, was?.close)}`);
    count(bits, near(said1.regularMarketPrice, yahooDays(day1)?.rows.filter((x) => x.close !== null).pop()?.close));
    count(single, rows1.rows.every((x) => x.close === null || Math.fround(x.close) === x.close) ? "every close" : "not every close");
  }
  for (const interval of ["1week", "1month"]) {
    const got = (await ask(yahooChartUrl(symbol, interval)))?.body as { chart?: { result?: { timestamp?: number[]; indicators?: { quote?: Record<string, (number | null)[]>[] } }[] } } | undefined;
    const x = got?.chart?.result?.[0];
    const q = x?.indicators?.quote?.[0];
    const n = (x?.timestamp?.length ?? 0) - 1;
    const without = (i: number) => {
      const none = ["open", "high", "low", "close"].filter((k) => q?.[k]?.[i] == null);
      return none.length === 0 ? "whole" : none.length === 4 ? "no price" : `no ${none.join(", no ")}`;
    };
    const drawn = got ? parseYahooChart(symbol, got, interval, Date.now())?.bars ?? [] : [];
    const day = n < 0 ? "" : new Date(x!.timestamp![n] * 1000 + 9 * 3_600_000).toISOString().slice(0, 10);
    count(longer, n < 1 ? `${interval}: no answer` : `${interval}: the newest bar (${day}) ${without(n)}, the one before ${without(n - 1)}, ${drawn[drawn.length - 1]?.datetime === day ? "drawn" : "not drawn"}`);
  }
};
const queue = [...names];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let s = queue.shift(); s !== undefined; s = queue.shift()) await one(s);
}));
const some = names.slice(0, 60);
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let s = some.shift(); s !== undefined; s = some.shift()) await weeks(s);
}));
console.log(`asked for now (${new Date().toISOString().slice(0, 16)} UTC): ${asked} Tokyo shares answered, ${none} did not`);
console.log(`   the long answer: ${Math.round(middle(kbs, 0.5))} KB and ${Math.round(middle(mss, 0.5))} ms in the middle, ${Math.round(middle(kbs, 1))} KB and ${Math.round(middle(mss, 1))} ms at most`);
console.log(`   the day of the last price: ${said(filled)}; that price within the row's low and high: ${said(within)}`);
console.log(`2. the chart's 800 newest candles in the long answer and in the ten years: ${said(candles)}`);
if (rowsOff.size) console.log(`   the days that differ: ${said(rowsOff)}; by share: ${said(where)}`);
console.log(`   the list of past signals, counted on ten years only: ${said(lists)}`);
console.log(`3. Yahoo's last price is of (Japan): ${said(priced, 25)}`);
console.log(`   it is: ${said(closeIs)}`);
console.log(`   the newest day, had it been read at 16:00 that day: ${said(over)}`);
console.log(`   the stamp of the newest row (Japan): ${said(stamps)}; days: ${said(twice)}; rows without prices: ${said(holes)}`);
console.log(`   what the app would say now: ${said(state, 20)}`);
console.log(`4. the week and the month: ${said(longer)}`);
console.log(`   the close before the last price's day, in the one-day answer: ${said(prior)}`);
console.log(`   the one-day answer's close is the last price: ${said(bits)}; in single precision: ${said(single)}`);
if (none > asked / 10) console.log("too few answers to say anything");
if (bad > 0 || none > asked / 10) Deno.exit(1);
