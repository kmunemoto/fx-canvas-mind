// docs/OPERATIONS.md §8.172: how Yahoo answers a Tokyo share's newest day, looked at again and again on GitHub's runner. On
// 2026-12-26 at 01:57 in Japan the daily row of the day just finished had no price at all, on 434 shares of 434.
// For every form of the request: is the row of the last price's day there, and with prices? What does Yahoo's meta say of that
// day beside it, and what do the 5-minute and 1-hour bars? On the days before, are those bars' open, high, low, close and
// volume the daily row's?
// Prints counts and clock times only: no price, and no share's own result (this repository and its logs are public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/dev25-look.ts [SHARES] [WAIT_UNTIL (2026-12-26T04:00, Japan)]
import { YAHOO_CHART, YAHOO_HEADERS } from "../supabase/functions/live-chart/stocks.ts";

const LISTED = ["7203.T", "6758.T", "7974.T", "9984.T", "8306.T", "7267.T", "4063.T", "9432.T", "6861.T", "8035.T"];
const most = Number(Deno.args[0] ?? 60);
if (Deno.args[1]) {
  const until = Date.parse(`${Deno.args[1]}:00+09:00`);
  if (until > Date.now()) await new Promise((f) => setTimeout(f, until - Date.now()));
}
type Any = Record<string, unknown>;
const rec = (v: unknown): Any => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Any) : {});
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const jst = (s: number) => new Date((s + 9 * 3600) * 1000).toISOString();
const dayOf = (s: number) => jst(s).slice(0, 10);
const clock = (s: number) => jst(s).slice(11, 16);
interface Row { t: number; day: string; o: number | null; h: number | null; l: number | null; c: number | null; v: number | null }
interface Answer { meta: Any; rows: Row[] }
const ask = async (symbol: string, query: string): Promise<Answer | string> => {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(`${YAHOO_CHART}/${encodeURIComponent(symbol)}?${query}`, { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(20_000) });
      if (r.status === 404) {
        await r.body?.cancel();
        return "404";
      }
      if (r.ok) {
        const res = (rec(rec(await r.json()).chart).result as unknown[] | null)?.[0];
        const x = rec(res);
        const q = rec((rec(x.indicators).quote as unknown[] | undefined)?.[0]);
        const at = (n: string, i: number) => num((q[n] as unknown[] | undefined)?.[i]);
        const ts = (x.timestamp as number[] | undefined) ?? [];
        return { meta: rec(x.meta), rows: ts.map((t, i) => ({ t, day: dayOf(t), o: at("open", i), h: at("high", i), l: at("low", i), c: at("close", i), v: at("volume", i) })) };
      }
      await r.body?.cancel();
    } catch { /* again */ }
    await new Promise((f) => setTimeout(f, 2_000 * (k + 1)));
  }
  return "no answer";
};
const counts = new Map<string, Map<string, number>>();
const count = (table: string, k: string) => {
  const m = counts.get(table) ?? new Map<string, number>();
  counts.set(table, m.set(k, (m.get(k) ?? 0) + 1));
};
const same = (a: number | null, b: number | null) => (a === null || b === null ? "one missing" : Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b), 1e-9) ? "same" : "another");
const kind = (r: Row | undefined) => {
  if (!r) return "no row";
  const four = [r.o, r.h, r.l, r.c].filter((v) => v !== null).length;
  return `${four === 4 ? "four prices" : four === 0 ? "no price" : `${four} prices of 4`}${r.v === null ? ", no volume" : r.v === 0 ? ", volume 0" : ", volume"}, stamp ${clock(r.t)}`;
};
const now = Math.floor(Date.now() / 1000);
const FORMS: Record<string, string> = {
  "since 2000": `interval=1d&period1=946684800&period2=${now + 86_400}&includePrePost=false`,
  "10 years": "interval=1d&range=10y&includePrePost=false",
  "1 month": "interval=1d&range=1mo&includePrePost=false",
  "5 days": "interval=1d&range=5d",
  "1 day (the ticker's)": "interval=1d&range=1d",
  "14 days by period": `interval=1d&period1=${now - 14 * 86_400}&period2=${now + 86_400}`,
  "14 days to now": `interval=1d&period1=${now - 14 * 86_400}&period2=${now}`,
  "since 2000, events": `interval=1d&period1=946684800&period2=${now + 86_400}&includePrePost=false&events=div%2Csplits&includeAdjustedClose=true`,
};
// the shares: the known ones, then codes drawn at random
const seeded = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rnd = seeded(2512);
const drawn = [...new Set(Array.from({ length: most * 5 }, () => `${1300 + Math.floor(rnd() * 8700)}.T`))].filter((s) => !LISTED.includes(s));
const queue = [...LISTED, ...drawn];
let looked = 0;
const one = async (symbol: string) => {
  const quote = await ask(symbol, FORMS["1 day (the ticker's)"]);
  if (typeof quote === "string") return;
  if (quote.meta.instrumentType !== "EQUITY") return;
  const priced = num(quote.meta.regularMarketTime);
  if (priced === null) return count("shares", "no time of a last price");
  looked++;
  const D = dayOf(priced);
  count("the day of the last price, and its time", `${D} ${clock(priced) >= "15:30" ? "15:30 or later" : clock(priced) >= "15:00" ? "15:00-15:29" : "before 15:00"}`);
  const reg = rec(rec(quote.meta.currentTradingPeriod).regular);
  count("the session Yahoo calls the current one", `${jst(num(reg.start) ?? 0).slice(0, 16)} to ${jst(num(reg.end) ?? 0).slice(11, 16)}`);
  for (const [k, v] of Object.entries(quote.meta)) count("numbers in meta", `${k}${num(v) === null ? " (no number)" : ""}`);
  const daily: Record<string, Answer> = {};
  for (const [name, q] of Object.entries(FORMS)) {
    const a = name.startsWith("1 day") ? quote : await ask(symbol, q);
    if (typeof a === "string") {
      count(`the row of that day, asked as "${name}"`, a);
      continue;
    }
    daily[name] = a;
    const of = a.rows.filter((r) => r.day === D);
    count(`the row of that day, asked as "${name}"`, of.length > 1 ? `${of.length} rows: ${of.map(kind).join(" + ")}` : kind(of[0]));
    const after = a.rows.filter((r) => r.day > D);
    if (after.length) count(`the row of that day, asked as "${name}"`, `and a later row: ${kind(after[0])}`);
  }
  // the shorter bars' day beside the daily row's
  for (const [name, q] of [["5-minute", "interval=5m&range=5d&includePrePost=false"], ["1-hour", "interval=1h&range=5d&includePrePost=false"]]) {
    const a = await ask(symbol, q);
    if (typeof a === "string") {
      count(`${name} bars`, a);
      continue;
    }
    for (const day of [...new Set(a.rows.map((r) => r.day))]) {
      const of = a.rows.filter((r) => r.day === day && r.o !== null && r.h !== null && r.l !== null && r.c !== null);
      if (!of.length) continue;
      const sum = { o: of[0].o, h: Math.max(...of.map((r) => r.h!)), l: Math.min(...of.map((r) => r.l!)), c: of[of.length - 1].c, v: of.reduce((s, r) => s + (r.v ?? 0), 0) };
      const row = daily["since 2000"]?.rows.find((r) => r.day === day);
      if (row && row.c !== null) {
        const t = `${name} bars of a day beside its daily row (${day === D ? "that day" : "a day before"})`;
        for (const k of ["o", "h", "l", "c", "v"] as const) count(t, `${{ o: "open", h: "high", l: "low", c: "close", v: "volume" }[k]} ${same(sum[k], row[k])}`);
      }
      if (day === D) {
        const m = quote.meta;
        const t = `${name} bars of that day beside meta`;
        count(t, `high ${same(sum.h, num(m.regularMarketDayHigh))}`);
        count(t, `low ${same(sum.l, num(m.regularMarketDayLow))}`);
        count(t, `close ${same(sum.c, num(m.regularMarketPrice))}`);
        count(t, `volume ${same(sum.v, num(m.regularMarketVolume))}`);
        count(`${name} bars of that day: first and last stamp`, `${clock(of[0].t)} to ${clock(of[of.length - 1].t)}`);
      }
    }
  }
  const row = daily["since 2000"]?.rows.find((r) => r.day === D);
  if (row && row.c !== null) {
    const m = quote.meta;
    const t = "the daily row of that day beside meta";
    count(t, `high ${same(row.h, num(m.regularMarketDayHigh))}`);
    count(t, `low ${same(row.l, num(m.regularMarketDayLow))}`);
    count(t, `close ${same(row.c, num(m.regularMarketPrice))}`);
    count(t, `volume ${same(row.v, num(m.regularMarketVolume))}`);
  }
};
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let s = queue.shift(); s !== undefined && looked < most; s = queue.shift()) await one(s);
}));
console.log(`looked at ${jst(now).slice(0, 16)} in Japan: ${looked} shares`);
for (const [table, m] of counts) console.log(`${table}\n${[...m].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => `    ${n}  ${k}`).join("\n")}`);
