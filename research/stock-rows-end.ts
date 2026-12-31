// docs/OPERATIONS.md §8.176, §8.177: how Yahoo's answers of a share end, looked at by the clock.
//   close  Tokyo's shares on 1 minute to 1 hour: how long after its first price has a bar a row of its own, not only the point
//          Yahoo puts at its last price? And around the day's end: which row has the closing price (the auction's, 15:30:00), when
//          are the last bars' own rows whole, with all their volume, and which day's session does Yahoo name?
//   days   shares of New York (and some of Tokyo) in the daily answers the chart asks for: is the newest day whole in them, and
//          which of its prices is missing through the night there?
// Prints counts and clock times over all the shares only: no price, and no share's own result (this repository and its logs are
// public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/stock-rows-end.ts close|days SHARES TIMES
//   TIMES  when to look, in Japan, parted by commas (2026-12-29T15:00:04); one gone by is left out
import { yahooDaysUrl } from "../supabase/functions/live-chart/days.ts";
import { YAHOO_HEADERS, yahooChartUrl, yahooQuoteUrl } from "../supabase/functions/live-chart/stocks.ts";

const MODE = Deno.args[0];
const most = Number(Deno.args[1] ?? 40);
const times = (Deno.args[2] ?? "").split(",").filter(Boolean).map((t) => Date.parse(`${t.length < 19 ? `${t}:00` : t}+09:00`));
const NY = ["NVDA", "INTC", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "AMD", "JPM", "KO", "PFE", "F", "T", "WMT", "DIS", "BA", "CSCO", "XOM", "NKE", "PLTR", "SOFI", "RIVN", "SNAP", "AAL", "CCL", "UAL", "LUV", "M", "KSS", "WEN", "CAKE", "BJRI", "DENN", "HOG", "WGO", "LEG", "GT", "XRX", "SIRI", "PZZA", "SHAK", "PLAY", "EAT", "DIN", "CBRL", "TXRH", "RH", "WSM", "BBWI"];
const JP = ["7203.T", "6758.T", "7974.T", "9984.T", "8306.T", "7267.T", "4063.T", "9432.T", "6861.T", "8035.T"];
// (the same draw as research/stock-bars-late.ts)
const seeded = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rnd = seeded(2512);
const drawn = [...new Set([...JP, ...Array.from({ length: 200 }, () => `${1300 + Math.floor(rnd() * 8700)}.T`)])];
const JST = 9 * 3_600_000;
const DAY = 86_400_000;
const sleep = (ms: number) => new Promise((f) => setTimeout(f, Math.max(0, ms)));
const clock = (ms: number, n = 8) => new Date(ms + JST).toISOString().slice(11, 11 + n);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const tally = (v: string[]) => [...new Set(v)].map((k) => [k, v.filter((x) => x === k).length] as const).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} in ${n}`).join("; ") || "none";
let until = Infinity;
const ask = async (url: string): Promise<unknown | "404"> => {
  for (let k = 0; k < 3 && Date.now() < until; k++) {
    try {
      const r = await fetch(url, { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(Math.max(1, Math.min(12_000, until - Date.now()))) });
      if (r.ok) return await r.json();
      await r.body?.cancel();
      if (r.status === 404) return "404";
      refused++;
    } catch { /* again */ }
    await sleep(Math.min(1_000 * (k + 1), until - Date.now()));
  }
  return null;
};
let refused = 0;
interface Row { ms: number; v: (number | null)[] } // open, high, low, close, volume
interface Meta { offset: number; priced: number | null; price: number | null; session: string }
const FIELDS = ["open", "high", "low", "close", "volume"] as const;
const read = (body: unknown): { rows: Row[]; meta: Meta } | null => {
  const r = (body as { chart?: { result?: { meta?: Record<string, unknown>; timestamp?: unknown[]; indicators?: { quote?: Record<string, unknown[]>[] } }[] } } | null)?.chart?.result?.[0];
  if (!r?.meta || !Array.isArray(r.timestamp)) return null;
  const q = r.indicators?.quote?.[0] ?? {};
  const offset = (num(r.meta.gmtoffset) ?? 0) * 1000;
  const reg = (r.meta.currentTradingPeriod as { regular?: { start?: unknown; end?: unknown } } | undefined)?.regular;
  const there = (s: unknown, a: number, b: number) => { const v = num(s); return v === null ? "?" : new Date(v * 1000 + offset).toISOString().slice(a, b).replace("T", " "); };
  const s = num(r.meta.regularMarketTime);
  return {
    rows: r.timestamp.flatMap((t, i): Row[] => (num(t) === null ? [] : [{ ms: (t as number) * 1000, v: FIELDS.map((k) => num(q[k]?.[i])) }])),
    meta: { offset, priced: s === null ? null : s * 1000, price: num(r.meta.regularMarketPrice), session: `${there(reg?.start, 5, 16)}-${there(reg?.end, 11, 16)}` },
  };
};
const near = (a: number | null, b: number | null) => a !== null && b !== null && Math.abs(a / b - 1) < 1e-6;
const priced = (x: Row) => x.v.slice(0, 4).every((v) => v !== null);
const looks = async (each: (at: number, last: boolean) => Promise<void>) => {
  for (const [n, when] of times.entries()) {
    if (when < Date.now() - 60_000 && n < times.length - 1) { console.log(`==== ${clock(when)} in Japan: left out, it was ${clock(Date.now())} already`); continue; }
    await sleep(when - Date.now());
    until = Math.min(Date.now() + 45_000, Math.max(Date.now() + 15_000, (times[n + 1] ?? Infinity) - 2_000));
    refused = 0;
    await each(Date.now(), n === times.length - 1);
  }
};
const spread = async <T>(list: T[], one: (x: T) => Promise<void>) => {
  const queue = [...list];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let x = queue.shift(); x !== undefined && Date.now() < until; x = queue.shift()) await one(x).catch((e) => console.log(`not read: ${e instanceof Error ? e.name : "an error"}`));
  }));
};

if (MODE === "close") {
  const TFS = { "1min": 60_000, "5min": 300_000, "15min": 900_000, "30min": 1_800_000, "1h": 3_600_000 } as const;
  type Tf = keyof typeof TFS;
  let shares: string[] | null = null;
  // what each look had of the day's last bars: share|timeframe|open -> [look, row]
  const kept = new Map<string, [number, Row][]>();
  const seen: number[] = [];
  const from = Math.floor((times[times.length - 1] + JST) / DAY) * DAY - JST;
  await looks(async (at, last) => {
    const got: { symbol: string; tf: Tf; rows: Row[]; meta: Meta }[] = [];
    const looked: string[] = [];
    if (shares === null) until = at + 45_000;
    await spread(shares ?? drawn, async (symbol) => {
      if (shares === null && looked.length >= most) return;
      const all = await Promise.all((Object.keys(TFS) as Tf[]).map(async (tf) => ({ symbol, tf, ...read(await ask(yahooChartUrl(symbol, tf))) })));
      if (all.some((g) => !g.rows || !g.meta || g.rows.length < 100)) return;
      if (shares === null && looked.length >= most) return;
      looked.push(symbol);
      got.push(...(all as typeof got));
    });
    if (looked.length >= most) shares ??= looked;
    seen.push(at);
    console.log(`\n==== ${clock(at)} in Japan: ${looked.length} shares, read by ${clock(Date.now())}, ${refused} answers refused; the session named: ${tally(got.filter((g) => g.tf === "1h").map((g) => g.meta.session))}`);
    for (const tf of Object.keys(TFS) as Tf[]) {
      const step = TFS[tf];
      const mine = got.filter((g) => g.tf === tf);
      const kinds = mine.flatMap(({ rows, meta }) => {
        if (meta.priced === null) return [];
        const open = Math.floor(meta.priced / step) * step;
        const there = rows.filter((x) => x.ms >= open && x.ms < open + step);
        const own = there.find((x) => x.ms === open && x.v[4] !== 0);
        const is = own ? (priced(own) ? "its own row" : "its own row without a price") : there.some(priced) ? "only the point at the price" : "nothing";
        return [{ is, late: Math.floor((at - 15 * 60_000 - open) / 60_000) }];
      });
      const ends = mine.map(({ rows }) => {
        const x = [...rows].reverse().find(priced);
        return !x ? "none" : `${x.ms % step === 0 ? clock(x.ms, 5) : "a price's time"}, ${x.v[1] === x.v[2] ? "one price" : "a range"}, ${x.v[4] === null ? "no volume named" : x.v[4] === 0 ? "volume 0" : "a volume"}`;
      });
      // whether the bar began this minute, the minute before ... by the prices' own clock
      const by = [...new Set(kinds.map((k) => k.late))].sort((a, b) => a - b).slice(0, 4);
      console.log(`  ${tf}: the bar the last price is in has ${tally(kinds.map((k) => k.is))}` + (step > 60_000 ? "" : ` (began ${by.map((m) => `${m} min before now's prices: ${tally(kinds.filter((k) => k.late === m).map((k) => k.is))}`).join(" / ")})`));
      console.log(`     the last row with a price: ${tally(ends)}`);
      for (const { symbol, rows } of mine)
        for (const x of rows) if (x.ms >= from + 14.5 * 3_600_000 && x.ms <= from + 15.5 * 3_600_000 && x.ms % step === 0 && (step > 60_000 || x.ms >= from + 15.25 * 3_600_000)) {
          const key = `${symbol}|${tf}|${x.ms}`;
          kept.set(key, [...(kept.get(key) ?? []), [at, x]]);
        }
    }
    if (!last || shares === null) return;
    console.log(`\n==== the day's last bars, each look at them against the last one (${clock(at)})`);
    for (const tf of Object.keys(TFS) as Tf[]) {
      const closes = got.filter((g) => g.tf === tf && g.meta.priced === from + 15.5 * 3_600_000);
      const tail = (g: (typeof got)[number]) => [...g.rows].reverse().filter((x) => priced(x) && x.ms >= from);
      console.log(`-- ${tf}: the last price is from 15:30:00 in ${closes.length} of ${got.filter((g) => g.tf === tf).length}; the last row with a volume of the day begins at ${tally(closes.map((g) => { const x = tail(g).find((y) => (y.v[4] ?? 0) > 0); return !x ? "none" : `${clock(x.ms, 5)}, closing at ${near(x.v[3], g.meta.price) ? "the last price" : "another price"}`; }))}`);
      const opens = [...new Set([...kept.keys()].filter((k) => k.split("|")[1] === tf).map((k) => Number(k.split("|")[2])))].sort((a, b) => a - b);
      for (const open of opens) {
        const now = new Map(looked.flatMap((s) => { const k = kept.get(`${s}|${tf}|${open}`)?.find(([t]) => t === at)?.[1]; return k && priced(k) && (k.v[4] ?? 0) > 0 ? [[s, k] as const] : []; }));
        const line = seen.filter((t) => t !== at && t - 15 * 60_000 >= open).map((t) => {
          const then = [...now].map(([s, k]) => ({ k, was: kept.get(`${s}|${tf}|${open}`)?.find(([u]) => u === t)?.[1] ?? null }));
          const has = then.filter((x) => x.was && priced(x.was)) as { k: Row; was: Row }[];
          const eq = (i: number) => has.filter((x) => near(x.was.v[i], x.k.v[i])).length;
          return `${clock(t)} ${has.length}/${has.filter((x) => [0, 1, 2, 3].every((i) => near(x.was.v[i], x.k.v[i]))).length}/${eq(3)}/${has.filter((x) => x.was.v[4] === x.k.v[4]).length}`;
        });
        console.log(`   ${clock(open, 5)}: a row with a volume in ${now.size} at the end; at each look before, there / whole / its close / its volume: ${line.join(", ") || "-"}`);
      }
    }
  });
} else {
  const FORMS = {
    "every day from 2000": (s: string) => yahooDaysUrl(s, Date.now()),
    "ten years": (s: string) => yahooChartUrl(s, "1day"),
    "three months": (s: string) => yahooChartUrl(s, "1day").replace("range=10y", "range=3mo"),
    "that day alone": yahooQuoteUrl,
  };
  const names = ["open", "high", "low", "close", "volume"];
  await looks(async (at) => {
    for (const [market, list] of [["New York", NY.slice(0, most)], ["Tokyo", JP]] as const) {
      until = Date.now() + 60_000;
      const got: { form: string; rows: Row[]; meta: Meta }[] = [];
      await spread([...list], async (s) => {
        for (const [form, url] of Object.entries(FORMS)) {
          const r = read(await ask(url(s)));
          if (r) got.push({ form, ...r });
        }
      });
      const one = got.find((g) => g.form === "that day alone") ?? got[0];
      if (!one) { console.log(`\n==== ${clock(at)} in Japan, ${market}: no answer`); continue; }
      const day = (ms: number | null, m: Meta) => (ms === null ? "?" : new Date(ms + m.offset).toISOString().slice(0, 10));
      console.log(`\n==== ${clock(at)} in Japan, ${new Date(at + one.meta.offset).toISOString().slice(0, 16).replace("T", " ")} in ${market}: ${refused} answers refused; the session named: ${tally(got.filter((g) => g.form === "ten years").map((g) => g.meta.session))}`);
      for (const form of Object.keys(FORMS)) {
        const mine = got.filter((g) => g.form === form);
        const of = mine.map(({ rows, meta }) => {
          const d = day(meta.priced, meta);
          const own = rows.filter((x) => day(x.ms, meta) === d);
          const later = rows.some((x) => day(x.ms, meta) > d);
          const lacks = (x: Row) => names.filter((_, i) => x.v[i] === null);
          const now = own.length === 0 ? "no row" : `${own.length > 1 ? `${own.length} rows, ` : ""}${own.map((x) => { const l = lacks(x); return l.length === 0 ? `whole, closing at ${near(x.v[3], Math.fround(meta.price ?? NaN)) || near(x.v[3], meta.price) ? "the last price" : "another price"}` : l.length === 5 ? "nothing in it" : `no ${l.join(", no ")}`; }).join(" + ")}`;
          const before = [...new Set(rows.map((x) => day(x.ms, meta)))].filter((x) => x < d).pop();
          const prev = rows.filter((x) => day(x.ms, meta) === before);
          return { d, now: `${now}${later ? ", and a row of a later day" : ""}`, prev: prev.length === 1 && lacks(prev[0]).length === 0 ? "whole" : `not whole (${prev.map((x) => lacks(x).join(" ")).join(" + ")})` };
        });
        console.log(`  ${form}: ${mine.length} answers; the day of the last price: ${tally(of.map((x) => x.d))}; that day has ${tally(of.map((x) => x.now))}; the day before it: ${tally(of.map((x) => x.prev))}`);
      }
    }
  });
}
