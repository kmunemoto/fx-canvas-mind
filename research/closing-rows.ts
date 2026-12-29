// docs/OPERATIONS.md §8.176: the price a day closes at is made by an auction as the trading ends (15:30 in Tokyo, 16:00 in New York).
// Till the next day trades the chart puts it into the day's last bar. Is it there too in the rows Yahoo keeps of that day? Of each
// day gone by: which bar is its last on 5 minutes to 1 hour, and does it close at the day's close, by the daily rows?
// Prints counts and percentages over all the shares only: no price, and no share's own result (this repository and its logs are
// public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/closing-rows.ts [SHARES]
import { YAHOO_HEADERS, yahooChartUrl } from "../supabase/functions/live-chart/stocks.ts";

const most = Number(Deno.args[0] ?? 40);
const NY = ["NVDA", "INTC", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "AMD", "JPM", "KO", "PFE", "F", "T", "WMT", "DIS", "BA", "CSCO", "XOM", "NKE", "PLTR", "SOFI", "RIVN", "SNAP", "AAL", "CCL", "UAL", "LUV", "M", "KSS", "WEN", "CAKE", "BJRI", "DENN", "HOG", "WGO", "LEG", "GT", "XRX", "SIRI", "PZZA", "SHAK", "PLAY", "EAT", "DIN", "CBRL", "TXRH", "RH", "WSM", "BBWI"];
const JP = ["7203.T", "6758.T", "7974.T", "9984.T", "8306.T", "7267.T", "4063.T", "9432.T", "6861.T", "8035.T"];
const seeded = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rnd = seeded(2512);
const drawn = [...new Set([...JP, ...Array.from({ length: most * 5 }, () => `${1300 + Math.floor(rnd() * 8700)}.T`)])];
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
interface Row { day: string; at: string; close: number; volume: number }
const read = async (symbol: string, tf: string): Promise<Row[] | null> => {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(yahooChartUrl(symbol, tf), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(12_000) });
      if (r.status === 404) { await r.body?.cancel(); return null; }
      if (r.ok) {
        const x = (await r.json() as { chart?: { result?: { meta?: { gmtoffset?: unknown }; timestamp?: unknown[]; indicators?: { quote?: { close?: unknown[]; volume?: unknown[] }[] } }[] } }).chart?.result?.[0];
        const q = x?.indicators?.quote?.[0];
        return (x?.timestamp ?? []).flatMap((t, i): Row[] => {
          const close = num(q?.close?.[i]);
          if (typeof t !== "number" || close === null) return [];
          // (the clock of the place: by its own zone, as the answer names today's offset only)
          const s = new Intl.DateTimeFormat("sv-SE", { timeZone: symbol.endsWith(".T") ? "Asia/Tokyo" : "America/New_York", dateStyle: "short", timeStyle: "medium" }).format(t * 1000);
          return [{ day: s.slice(0, 10), at: s.slice(11, 16), close, volume: num(q?.volume?.[i]) ?? 0 }];
        });
      }
      await r.body?.cancel();
    } catch { /* again */ }
    await new Promise((f) => setTimeout(f, 1_500 * (k + 1)));
  }
  return null;
};
const same = (a: number, b: number) => Math.abs(a / b - 1) < 1e-5; // (Yahoo's prices are of seven digits)
const mid = (v: number[]) => (v.length < 10 ? "-" : `${([...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] * 100).toFixed(2)}%`);

for (const [market, list, end] of [["Tokyo", drawn, "15:30"], ["New York", NY.slice(0, most), "16:00"]] as const) {
  const last = new Map<string, { at: string; same: boolean; off: number; prev: boolean }[]>(); // timeframe -> each share's each day
  let shares = 0;
  const queue = [...list];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let s = queue.shift(); s !== undefined && shares < most; s = queue.shift()) {
      const days = await read(s, "1day");
      if (!days || days.length < 100 || shares >= most) continue;
      shares++;
      const closeOf = new Map(days.map((d) => [d.day, d.close]));
      for (const tf of ["5min", "15min", "30min", "1h"]) {
        const rows = await read(s, tf);
        if (!rows) continue;
        const byDay = new Map<string, Row[]>();
        for (const r of rows) byDay.set(r.day, [...(byDay.get(r.day) ?? []), r]);
        const all = [...byDay.keys()].sort();
        // (not the newest day, whose closing price is a row of its own yet; nor the first, which may be cut)
        for (const d of all.slice(1, -1)) {
          const of = byDay.get(d)!;
          const x = of[of.length - 1];
          const close = closeOf.get(d);
          if (close === undefined) continue;
          last.set(tf, [...(last.get(tf) ?? []), { at: x.at, same: same(x.close, close), off: Math.abs(x.close / close - 1), prev: of.length > 1 && same(of[of.length - 2].close, close) }]);
        }
      }
    }
  }));
  console.log(`==== ${market}: ${shares} shares`);
  for (const [tf, v] of last) {
    const at = [...new Set(v.map((x) => x.at))].map((a) => [a, v.filter((x) => x.at === a)] as const).sort((a, b) => b[1].length - a[1].length);
    console.log(`-- ${tf}: ${v.length} days of a share; the day's last bar closes at the day's close in ${v.filter((x) => x.same).length}; where not, apart by ${mid(v.filter((x) => !x.same).map((x) => x.off))} in the middle`);
    console.log(`   it begins at ${at.slice(0, 8).map(([a, w]) => `${a} in ${w.length} (closing at the day's close ${w.filter((x) => x.same).length})`).join(", ")}${at.length > 8 ? `, at another time in ${at.slice(8).reduce((n, [, w]) => n + w.length, 0)} (${at.slice(8).reduce((n, [, w]) => n + w.filter((x) => x.same).length, 0)})` : ""}; at ${end} itself in ${v.filter((x) => x.at === end).length}`);
  }
}
