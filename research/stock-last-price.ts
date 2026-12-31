// docs/OPERATIONS.md §8.176: New York's shares after the close. The price over a live chart comes from one of Yahoo's answers (the
// day's one bar) and the chart's bars from another (1 minute to 1 hour, or the days): is the last price in them the same, and does
// the chart's newest bar, as the app's function makes it, close at it?
// Prints counts, clock times and the sizes of the differences over all the shares only (never fewer than five): no price, and no
// share's own result (this repository and its logs are public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/stock-last-price.ts SHARES [TIMES]
//   TIMES  when to look, in Japan, parted by commas (2027-01-01T06:05); left out: once, now
import { YAHOO_HEADERS, parseYahooChart, yahooChartUrl, yahooQuoteUrl } from "../supabase/functions/live-chart/stocks.ts";

const most = Number(Deno.args[0] ?? 40);
const times = (Deno.args[1] ?? "").split(",").filter(Boolean).map((t) => Date.parse(`${t.length < 19 ? `${t}:00` : t}+09:00`));
const SHARES = ["NVDA", "INTC", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "AMD", "JPM", "KO", "PFE", "F", "T", "WMT", "DIS", "BA", "CSCO", "XOM", "NKE", "PLTR", "SOFI", "RIVN", "SNAP", "AAL", "CCL", "UAL", "LUV", "M", "KSS", "WEN", "CAKE", "BJRI", "DENN", "ORCL", "IBM", "QCOM", "TXN", "GE", "CAT"].slice(0, most);
const CHARTS = ["1min", "2min", "5min", "15min", "30min", "1h", "1day"];
const sleep = (ms: number) => new Promise((f) => setTimeout(f, Math.max(0, ms)));
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const tally = (v: string[]) => [...new Set(v)].map((k) => [k, v.filter((x) => x === k).length] as const).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} in ${n}`).join("; ") || "none";
let refused = 0;
const ask = async (url: string): Promise<unknown> => {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(12_000) });
      if (r.ok) return await r.json();
      await r.body?.cancel();
      refused++;
    } catch { /* again */ }
    await sleep(1_000 * (k + 1));
  }
  return null;
};
interface Seen { price: number; at: number; close: number | null; row: string }
// an answer's last price and its time, the chart's newest bar's close as the function makes it, and what Yahoo's last row is
const seen = (symbol: string, body: unknown, iv: string | null, nowMs: number): Seen | null => {
  const r = (body as { chart?: { result?: { meta?: Record<string, unknown>; timestamp?: number[]; indicators?: { quote?: Record<string, (number | null)[]>[] } }[] } } | null)?.chart?.result?.[0];
  const [price, at] = [num(r?.meta?.regularMarketPrice), num(r?.meta?.regularMarketTime)];
  if (!r || price === null || at === null) return null;
  const chart = iv ? parseYahooChart(symbol, body, iv, nowMs) : null;
  const n = (r.timestamp?.length ?? 0) - 1;
  const q = r.indicators?.quote?.[0];
  const row = n < 0 ? "none" : `${ny(r.timestamp![n] * 1000)}, ${q?.volume?.[n] === 0 ? "volume 0" : q?.volume?.[n] == null ? "no volume" : "a volume"}, ${q?.close?.[n] == null ? "no close" : same(q.close[n]!, price) ? "at its last price" : "at another price"}`;
  return { price, at: at * 1000, close: chart?.bars.at(-1)?.close ?? null, row };
};
const ny = (ms: number) => new Date(ms - 5 * 3_600_000).toISOString().slice(11, 16); // (winter time only)
const same = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.006, 1e-5 * b); // (as in research/live-chart-screen.test.tsx)
const sizes = (v: number[]) => {
  if (v.length < 5) return v.length ? "(fewer than five: no sizes)" : "";
  const s = v.map(Math.abs).sort((a, b) => a - b);
  const at = (q: number) => `${(100 * s[Math.min(s.length - 1, Math.floor(q * s.length))]).toFixed(3)}%`;
  return `(apart by ${at(0)} at least, ${at(0.5)} in the middle, ${at(1)} at most; the quote's the higher in ${v.filter((x) => x > 0).length})`;
};
for (const when of times.length ? times : [Date.now()]) {
  if (when < Date.now() - 60_000) continue;
  await sleep(when - Date.now());
  refused = 0;
  const from = Date.now();
  const got: Map<string, Seen>[] = [];
  const queue = [...SHARES];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const all = await Promise.all([null, ...CHARTS].map(async (iv) => [iv ?? "quote", seen(s!, await ask(iv ? yahooChartUrl(s!, iv) : yahooQuoteUrl(s!)), iv, Date.now())] as const));
      if (all.every(([, x]) => x)) got.push(new Map(all as [string, Seen][]));
    }
  }));
  console.log(`\n==== ${new Date(from + 9 * 3_600_000).toISOString().slice(0, 19).replace("T", " ")} in Japan (${ny(from)} in New York): ${got.length} shares, ${refused} answers refused`);
  if (got.length < 5) { console.log("too few shares"); continue; }
  console.log(`  the quote's last price is from ${tally(got.map((g) => ny(g.get("quote")!.at)))} (New York)`);
  for (const iv of CHARTS) {
    const pairs = got.map((g) => ({ q: g.get("quote")!, c: g.get(iv)! }));
    const other = pairs.filter(({ q, c }) => !same(q.price, c.price));
    const bar = pairs.filter(({ q, c }) => c.close === null || !same(q.price, c.close));
    console.log(`  ${iv}: its answer's last price is from ${tally(pairs.map(({ c }) => ny(c.at)))}; the quote's own in ${pairs.length - other.length} of ${pairs.length} ${sizes(other.map(({ q, c }) => q.price / c.price - 1))}`);
    console.log(`     the newest bar closes at its answer's last price in ${pairs.filter(({ c }) => c.close !== null && same(c.close, c.price)).length}, at the quote's in ${pairs.length - bar.length} ${sizes(bar.filter(({ c }) => c.close !== null).map(({ q, c }) => q.price / c.close! - 1))}`);
    console.log(`     Yahoo's last row: ${tally(pairs.map(({ c }) => c.row))}`);
  }
}
