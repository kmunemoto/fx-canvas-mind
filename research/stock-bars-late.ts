// docs/OPERATIONS.md §8.172: Yahoo's Tokyo prices come some 15 minutes late (§8.141), and live-chart calls a share's bar closed
// by the clock. What does the app's 1-hour and 15-minute chart show, then, of the bar that has just ended, against the same bar
// once all its prices are in? And how long after its end is it whole, with or without a price from after that end?
// At each time the charts of some known shares and some drawn at random are read as the function reads them (stocks.ts
// parseYahooChart, logic.ts fallbackRead); the bars of the last two hours are kept; and at the first time 40 minutes or more
// after a bar's end (at the last time: 16) what was kept of it at each time before is held against the bar as it is then.
// Beside it, of a Tokyo share, the rule to be tried (docs §8.176): a bar is over once its last price is in, not at its end; and
// the point Yahoo puts at its last price, before the bar's own row is there, is no bar.
// Prints counts, clock times and percentages over all the shares only: no price, and no share's own result (this repository and
// its logs are public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/stock-bars-late.ts SHARES TIMES [us]
//   TIMES  when to look, in Japan, parted by commas (2026-12-29T10:00:04); one gone by is left out
//   us     shares of New York instead, whose prices come at once: is a bar whole a few seconds after its end?
import { barEndMs, fallbackRead, TWELVE_CHART_BARS } from "../supabase/functions/live-chart/logic.ts";
import { parseYahooChart, yahooChartUrl, YAHOO_HEADERS } from "../supabase/functions/live-chart/stocks.ts";

const most = Number(Deno.args[0] ?? 40);
const times = (Deno.args[1] ?? "").split(",").filter(Boolean).map((t) => Date.parse(`${t.length < 19 ? `${t}:00` : t}+09:00`));
const US = Deno.args[2] === "us";
const LISTED = US ? ["NVDA", "INTC", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "AMD", "JPM", "KO", "PFE", "F", "T", "WMT", "DIS", "BA", "CSCO", "XOM", "NKE", "PLTR", "SOFI", "RIVN", "SNAP", "AAL", "CCL", "UAL", "LUV", "M", "KSS", "WEN", "CAKE", "BJRI", "DENN", "HOG", "WGO", "LEG", "GT", "XRX", "SIRI", "PZZA", "SHAK", "PLAY", "EAT", "DIN", "CBRL", "TXRH", "RH", "WSM", "BBWI"] : ["7203.T", "6758.T", "7974.T", "9984.T", "8306.T", "7267.T", "4063.T", "9432.T", "6861.T", "8035.T"];
const seeded = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rnd = seeded(2512);
const codes = [...new Set([...LISTED, ...(US ? [] : Array.from({ length: most * 5 }, () => `${1300 + Math.floor(rnd() * 8700)}.T`))])];
const TFS = ["1h", "15min"] as const;
// when a bar of that time begins, on the timeframe's own grid (Tokyo's hours are whole hours of the world's clock; New York's
// begin at its half hours)
const startOf = (ms: number, tf: string): number => {
  const [step, off] = tf === "1h" ? [3_600_000, US ? 1_800_000 : 0] : [900_000, 0];
  return Math.floor((ms - off) / step) * step + off;
};
// The rule to be tried: over once Yahoo's last price is from the last moment of trading in the bar's time or after (11:30 for the
// hour the lunch break cuts, 15:30 for the last one), or once one made then would be there, 16 minutes on
const IN_MS = 16 * 60_000;
const lastTrade = (end: number): number => {
  const day = Math.floor((end + 9 * 3_600_000) / 86_400_000) * 86_400_000 - 9 * 3_600_000;
  const m = (end - day) / 60_000;
  return m <= 540 ? day - 86_400_000 + 930 * 60_000 : m > 690 && m <= 750 ? day + 690 * 60_000 : m > 930 ? day + 930 * 60_000 : end;
};
type Tried = "over" | "on its way" | "a point" | "left out";
const triedOf = (c: Bar, t: number, newer: boolean, tf: string, nowMs: number, priced: number | null): Tried => {
  const end = barEndMs(tf, t);
  const last = lastTrade(end);
  if (end <= nowMs && (newer || last <= Math.max(priced ?? -Infinity, nowMs - IN_MS))) return "over";
  if (t > nowMs || nowMs >= Math.max(end, last + IN_MS)) return "left out";
  return t !== startOf(t, tf) || (c.volume === 0 && c.open === c.close && c.high === c.low) ? "a point" : "on its way";
};
const WHOLE_MS = 40 * 60_000;
const LAST_WHOLE_MS = 16 * 60_000; // at the last time
const sleep = (ms: number) => new Promise((f) => setTimeout(f, Math.max(0, ms)));
const clock = (ms: number, n = 8) => new Date(ms + 9 * 3_600_000).toISOString().slice(11, 11 + n);
let skew: number[] = []; // how far this clock is ahead of Yahoo's (whole seconds only)
let until = Infinity; // when the look is over, whoever has not answered: the next one is not to wait for it
const ask = async (url: string): Promise<unknown | "404"> => {
  for (let k = 0; k < 3 && Date.now() < until; k++) {
    try {
      const r = await fetch(url, { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(Math.max(1, Math.min(12_000, until - Date.now()))) });
      const told = Date.parse(r.headers.get("date") ?? "");
      if (Number.isFinite(told)) skew.push((Date.now() - told) / 1000);
      if (r.ok) return await r.json();
      await r.body?.cancel();
      if (r.status === 404) return "404";
    } catch { /* again */ }
    await sleep(Math.min(1_000 * (k + 1), until - Date.now()));
  }
  return null;
};
interface Bar { open: number; high: number; low: number; close: number; volume?: number }
interface Look {
  at: number; // when it was read
  bar: Bar | null; // the bar as the function gives it; null: none
  own: boolean; // at its own time, not at a price's (docs §8.168)
  closed: boolean; // called closed
  rsi: number | null;
  marks: string[]; // the function's marks on it
  priced: number | null; // when Yahoo's last price was made
  next: string | null; // when the chart asks again
  tried: Tried; // by the rule to be tried
}
// a chart's bars, by when each one began on the timeframe's own grid
const kept = new Map<string, Look[]>();
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const same = (a: number, b: number) => Math.abs(a / b - 1) < 1e-6;
const alike = (a: Bar, b: Bar) => same(a.open, b.open) && same(a.high, b.high) && same(a.low, b.low) && same(a.close, b.close);
const at = (v: number[], q: number) => { const s = [...v].sort((a, b) => a - b); return s.length >= 10 ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; }; // (of fewer than ten shares: not said)
const pct = (v: number) => (Number.isNaN(v) ? "-" : `${(v * 100).toFixed(2)}%`);
// Yahoo's rows as they come, before the function reads them: when, whether with a price, and the shares traded in them
const rowsOf = (body: unknown): { ms: number; price: boolean; volume: number | null }[] => {
  const r = (body as { chart?: { result?: { timestamp?: unknown[]; indicators?: { quote?: { close?: unknown[]; volume?: unknown[] }[] } }[] } }).chart?.result?.[0];
  const q = r?.indicators?.quote?.[0];
  return (r?.timestamp ?? []).flatMap((t, i) => (typeof t === "number" ? [{ ms: t * 1000, price: num(q?.close?.[i]) !== null, volume: num(q?.volume?.[i]) }] : []));
};
const tally = (v: string[]) => [...new Set(v)].sort().map((k) => `${k} in ${v.filter((x) => x === k).length}`).join(", ") || "none";
let shares: string[] | null = null;
const told = new Set<string>();
const readAt = new Map<number, Set<string>>(); // the shares read at each time
const newest = new Map<string, number>(); // the newest of Yahoo's last prices of a chart so far
let again = 0;
// the chart asks for its bars a few seconds after a bar's end, and what it is given then it keeps: all the day's such looks
const day = new Map<string, { bars: number; shares: number; wrong: number; off: number[]; rsi: number[]; zones: number; marks: number; gone: number; come: number; forming: number; none: number }>();
// and by the rule to be tried, 16 minutes and a few seconds after a bar's last moment of trading
const tries = new Map<string, { bars: number; over: number; wrong: number; close: number; zones: number; points: number; not: number }>();

for (const [n, when] of times.entries()) {
  if (when < Date.now() - 60_000 && n < times.length - 1) { console.log(`==== ${clock(when)} in Japan: left out, it was ${clock(Date.now())} already`); continue; }
  await sleep(when - Date.now());
  const began = Date.now();
  until = Math.min(began + (shares === null ? 240_000 : 20_000), Math.max(began + 15_000, (times[n + 1] ?? Infinity) - 2_000));
  const looked: string[] = [];
  const ages: number[] = [];
  let back = 0;
  skew = [];
  const shapes: { tf: string; open: number; kind: string; minutes: number }[] = [];
  const ends: { tf: string; at: string; today: boolean; kind: string }[] = [];
  const queue = [...new Set(shares ?? codes)];
  const one = async (symbol: string) => {
    const got = await Promise.all(TFS.map(async (tf) => ({ tf, nowMs: Date.now(), body: await ask(yahooChartUrl(symbol, tf)) })));
    if (got.some((g) => g.body === "404" || g.body === null)) return;
    if (shares === null && looked.length >= most) return;
    const reads = got.map((g) => ({ ...g, chart: parseYahooChart(symbol, g.body, g.tf, g.nowMs) }));
    if (reads.some((g) => !g.chart || g.chart.bars.length < 100)) return;
    looked.push(symbol);
    for (const { tf, nowMs, body, chart } of reads) {
      const meta = (body as { chart?: { result?: { meta?: { regularMarketTime?: unknown } }[] } }).chart?.result?.[0]?.meta;
      const s = num(meta?.regularMarketTime);
      const priced = s === null ? null : s * 1000;
      if (tf === "1h" && priced !== null) ages.push((nowMs - priced) / 60_000);
      if (priced !== null) {
        const k = `${symbol}|${tf}`;
        if (priced < (newest.get(k) ?? 0)) back++;
        else newest.set(k, priced);
      }
      const read = fallbackRead(symbol, tf, chart!.bars.slice(-TWELVE_CHART_BARS), nowMs, { source: "yahoo", feed: "stock", fetchedAt: new Date(nowMs).toISOString() });
      const step = tf === "1h" ? 3_600_000 : 900_000;
      const forming = read.forming_open === null ? null : Date.parse(read.forming_open);
      // of the bar its last price is in: has the answer that bar's own row yet, or only the point it puts at the price?
      const rows = rowsOf(body);
      if (priced !== null) {
        const open = startOf(priced, tf);
        const there = rows.filter((x) => x.ms >= open && x.ms < open + step);
        const own = there.find((x) => x.ms === open && x.volume !== 0);
        shapes.push({ tf, open, kind: own ? (own.price ? "its own row" : "its own row without a price") : there.some((x) => x.price) ? "the price's point only" : "nothing", minutes: (priced - open) / 60_000 });
      }
      // and the rows that begin just as Tokyo stops, at 11:30 and at 15:30: a bar of their own?
      const today = clock(began, 5) >= "09:00" ? Math.floor((began + 9 * 3_600_000) / 86_400_000) : 0;
      for (const d of new Set(rows.map((x) => Math.floor((x.ms + 9 * 3_600_000) / 86_400_000))))
        for (const [hm, min] of [["11:30", 690], ["15:30", 930]] as const) {
          const x = rows.find((y) => y.ms === d * 86_400_000 - 9 * 3_600_000 + min * 60_000);
          ends.push({ tf, at: hm, today: d === today, kind: !x ? "no row" : !x.price ? "a row without a price" : x.volume === null ? "a row without a volume" : x.volume === 0 ? "a row of volume 0" : "a row with a volume" });
        }
      // the bars of the last two hours, as they are in this answer
      for (let i = read.candles.length - 1; i >= 0; i--) {
        const c = read.candles[i];
        const t = Date.parse(`${c.datetime.replace(" ", "T")}Z`);
        if (t < nowMs - 2 * 3_600_000 - step) break;
        const key = `${symbol}|${tf}|${startOf(t, tf)}`;
        const looks = kept.get(key) ?? [];
        // (two rows of one bar: the first of them is the bar)
        const mine: Look = {
          at: began, bar: { open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume }, own: t === startOf(t, tf) && c.volume !== 0, closed: t !== forming,
          rsi: read.rsi[i] ?? null, marks: read.marks.filter((m) => m.datetime === c.datetime).map((m) => `${m.rule} ${m.side}`).sort(), priced, next: read.next_close,
          tried: triedOf(c, t, i < read.candles.length - 1, tf, nowMs, priced),
        };
        if (looks[looks.length - 1]?.at === began) looks[looks.length - 1] = mine;
        else looks.push(mine);
        kept.set(key, looks);
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let s = queue.shift(); s !== undefined && Date.now() < until && (shares !== null || looked.length < most); s = queue.shift()) await one(s).catch((e) => console.log(`not read: ${e instanceof Error ? e.name : "an error"}`));
  }));
  if (looked.length >= most || (queue.length === 0 && looked.length >= 0.75 * most)) shares ??= looked;
  else if (shares === null) codes.unshift(...looked);
  if (n === times.length - 1 && shares !== null && looked.length < 0.75 * shares.length && again++ < 6) times.push(Date.now() + 60_000);
  readAt.set(began, new Set(looked));
  console.log(`==== ${clock(began)} in Japan: ${looked.length} shares, read by ${clock(Date.now())}; Yahoo's last price ${at(ages, 0.5).toFixed(1)} minutes old in the middle (${at(ages, 0.1).toFixed(1)} at the 10th of 100, ${at(ages, 0.9).toFixed(1)} at the 90th); ${back} answers older than one before; this clock ${at(skew, 0.5).toFixed(1)} s ahead of Yahoo's`);

  for (const tf of TFS) {
    const mine = shapes.filter((x) => x.tf === tf);
    console.log(`   ${tf}: the bar Yahoo's last price is in opened at ${tally(mine.map((x) => clock(x.open, 5)))}; there: ${tally(mine.map((x) => x.kind))}; from its start to that price ${at(mine.filter((x) => x.kind === "its own row").map((x) => x.minutes), 0.5).toFixed(1)} minutes in the middle with its own row, ${at(mine.filter((x) => x.kind === "the price's point only").map((x) => x.minutes), 0.5).toFixed(1)} with the point only`);
    for (const hm of ["11:30", "15:30"]) {
      const v = ends.filter((x) => x.tf === tf && x.at === hm);
      const today = v.filter((x) => x.today);
      if (tf === "15min" && (n === 0 || shares === null) && v.length) console.log(`   ${tf}, a row that begins at ${hm} on the days before, all the shares' days: ${tally(v.filter((x) => !x.today).map((x) => x.kind))}`);
      if (tf === "15min" && clock(began, 5) >= hm && today.length) console.log(`   ${tf}, a row that begins at ${hm} today: ${tally(today.map((x) => x.kind))}`);
    }
  }

  // the bars that ended long enough ago and are not told yet: each earlier look at them, against the bar as it is now
  for (const tf of TFS) {
    const opens = [...new Set([...kept.keys()].filter((k) => k.split("|")[1] === tf).map((k) => Number(k.split("|")[2])))].sort((a, b) => a - b);
    for (const open of opens) {
      const end = barEndMs(tf, open);
      const lastLook = n === times.length - 1;
      if (end + (lastLook ? LAST_WHOLE_MS : WHOLE_MS) > began || told.has(`${tf}|${open}`)) continue;
      const had = (shares ?? looked).filter((s) => (kept.get(`${s}|${tf}|${open}`) ?? []).some((l) => l.at >= end && l.at < began)).length;
      const all = looked.flatMap((symbol) => {
        const looks = kept.get(`${symbol}|${tf}|${open}`) ?? [];
        const last = looks[looks.length - 1];
        return last?.at === began && last.bar ? [{ symbol, looks, last, bar: last.bar }] : [];
      });
      const whens = [...readAt.keys()].filter((w) => w >= end && w < began);
      // (few of its shares answered now: at the next time)
      if (whens.length === 0 || had === 0 || (all.length < 0.75 * had && !lastLook)) continue;
      told.add(`${tf}|${open}`);
      console.log(`-- ${tf} bar ${clock(open, 5)}-${clock(end, 5)}, against itself at ${clock(began)}: ${all.length} shares with it now, of ${had} seen with it after its end`);
      for (const w of whens) {
        const seen = all.flatMap((a) => a.looks.filter((l) => l.at === w).map((l) => ({ l, last: a.last, bar: a.bar })));
        const read = all.filter((a) => readAt.get(w)!.has(a.symbol)).length;
        const closed = seen.filter((x) => x.l.closed);
        const off = closed.map((x) => Math.abs(x.l.bar!.close / x.bar.close - 1));
        const wrong = closed.filter((x) => !alike(x.l.bar!, x.bar));
        const [late, past] = [seen.filter((x) => x.l.priced !== null && x.l.priced < end), seen.filter((x) => x.l.priced !== null && x.l.priced >= end)];
        const whole = (v: typeof seen) => `${v.filter((x) => alike(x.l.bar!, x.bar)).length}, its close ${v.filter((x) => same(x.l.bar!.close, x.bar.close)).length}`;
        const rsi = closed.flatMap((x) => (x.l.rsi !== null && x.last.rsi !== null ? [Math.abs(x.l.rsi - x.last.rsi)] : []));
        const zone = (r: number) => (r <= 30 ? -1 : r >= 70 ? 1 : 0);
        const marks = closed.flatMap((x) => x.l.marks.map((m) => x.last.marks.includes(m)));
        const more = closed.flatMap((x) => x.last.marks.filter((m) => !x.l.marks.includes(m))).length;
        const zones = closed.filter((x) => x.l.rsi !== null && x.last.rsi !== null && zone(x.l.rsi) !== zone(x.last.rsi)).length;
        // (not the hour with the lunch break: its last price is of 11:30)
        if (w < end + 9_000 && !(tf === "1h" && clock(end, 5) === "12:00")) {
          const d = day.get(tf) ?? { bars: 0, shares: 0, wrong: 0, off: [], rsi: [], zones: 0, marks: 0, gone: 0, come: 0, forming: 0, none: 0 };
          day.set(tf, { bars: d.bars + 1, shares: d.shares + closed.length, wrong: d.wrong + wrong.length, off: [...d.off, ...off], rsi: [...d.rsi, ...rsi], zones: d.zones + zones, marks: d.marks + marks.length, gone: d.gone + marks.filter((m) => !m).length, come: d.come + more, forming: d.forming + seen.length - closed.length, none: d.none + read - seen.length });
        }
        console.log(`   read at ${clock(w)}, ${((w - end) / 60_000).toFixed(1)} minutes after its end: ${seen.length} of the ${read} read then had it, ${closed.length} called closed, ${seen.filter((x) => !x.l.own).length} at a price's time; not the whole bar yet ${wrong.length} of ${closed.length} (its close ${off.filter((v) => v > 1e-6).length}, its high or low ${closed.filter((x) => !same(x.l.bar!.high, x.bar.high) || !same(x.l.bar!.low, x.bar.low)).length}, its open ${closed.filter((x) => !same(x.l.bar!.open, x.bar.open)).length})`);
        console.log(`      its close apart by ${pct(at(off, 0.5))} in the middle, ${pct(at(off, 0.9))} at the 90th of 100; RSI by ${at(rsi, 0.5).toFixed(1)} and ${at(rsi, 0.9).toFixed(1)}, on another side of 30 or 70 in ${zones}; marks on it ${marks.length}, gone since ${marks.filter((m) => !m).length}, come since ${more}`);
        console.log(`      Yahoo's last price from its end or after in ${past.length}: whole there ${whole(past)}; from before its end in ${late.length}: whole there ${whole(late)}; without a time in ${seen.length - past.length - late.length}; asks again ${[...new Map(seen.map((x) => [x.l.next === null ? "never" : clock(Date.parse(x.l.next), 5), 0])).keys()].map((k) => `${k} in ${seen.filter((x) => (x.l.next === null ? "never" : clock(Date.parse(x.l.next), 5)) === k).length}`).join(", ")}`);
        if (US) continue;
        const over = seen.filter((x) => x.l.tried === "over");
        const bad = over.filter((x) => !alike(x.l.bar!, x.bar)).length;
        const badClose = over.filter((x) => !same(x.l.bar!.close, x.bar.close)).length;
        const badZone = over.filter((x) => x.l.rsi !== null && x.last.rsi !== null && zone(x.l.rsi) !== zone(x.last.rsi)).length;
        const points = seen.filter((x) => x.l.tried === "a point").length;
        console.log(`      by the rule to be tried: over in ${over.length}, not the whole bar yet in ${bad} of them (its close ${badClose}), RSI on another side of 30 or 70 in ${badZone}; still on its way in ${seen.filter((x) => x.l.tried === "on its way").length}, only a point in ${points}, left out in ${seen.filter((x) => x.l.tried === "left out").length}`);
        const since = w - (Math.max(end, lastTrade(end) + IN_MS));
        if (since >= 0 && since < 9_000) {
          const d = tries.get(tf) ?? { bars: 0, over: 0, wrong: 0, close: 0, zones: 0, points: 0, not: 0 };
          tries.set(tf, { bars: d.bars + 1, over: d.over + over.length, wrong: d.wrong + bad, close: d.close + badClose, zones: d.zones + badZone, points: d.points + points, not: d.not + seen.length - over.length - points });
        }
      }
    }
  }
}
for (const [tf, d] of tries) console.log(`==== ${tf}, by the rule to be tried, all the looks a few seconds after a bar's last price is due (16 minutes): ${d.bars} bars, ${d.over} times a share's bar was over, not the whole bar yet ${d.wrong} (its close ${d.close}), RSI on another side of 30 or 70 in ${d.zones}; ${d.points} times only a point there, ${d.not} times not over`);
for (const [tf, d] of day) console.log(`==== ${tf}, all the looks a few seconds after a bar's end: ${d.bars} bars, ${d.shares} times a share's bar was called closed (${d.forming} times still forming, ${d.none} times not on the chart), not the whole bar yet ${d.wrong}; its close apart by ${pct(at(d.off, 0.5))} in the middle, ${pct(at(d.off, 0.9))} at the 90th of 100; RSI by ${at(d.rsi, 0.5).toFixed(1)} and ${at(d.rsi, 0.9).toFixed(1)}, on another side of 30 or 70 in ${d.zones}; marks ${d.marks}, gone since ${d.gone}, come since ${d.come}`);
