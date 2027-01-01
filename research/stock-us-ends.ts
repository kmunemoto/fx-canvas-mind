// docs/OPERATIONS.md §8.179: a New York share's bar at its end, in Yahoo's answers, looked at second by second. Its newest bar is
// at first only a point at the last price, stamped with that price's own time (15:30:03); its own row (15:30:00) comes later.
// live-chart takes the point for the bar, so its end, and the next read of an open chart, come that many seconds late, and the
// next read may leave two bars of one time. To name the bar by the timeframe's own time instead one must know: how many seconds
// after its end is a bar's own row there, is it whole then, and is the next bar's point there already? And after the closing
// auction: when is the closing price in the day's last bars?
// At each end asked for, the answers of the timeframes with a bar that ends there are read again and again (OFFSETS): within the
// first minute a quarter of the shares at a look, by turns, so that no chart is asked for twice within ten seconds (a cache on the
// way may give the answer before once more, and Yahoo may refuse so many at once); all of them 64 seconds on ("a minute on", when
// a chart asks again), two minutes on and 21 minutes on ("later": Yahoo corrects its rows some 15 minutes after).
// Prints counts, clock times and percentages over all the shares only: no price, and no share's own result (this repository and
// its logs are public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/stock-us-ends.ts SHARES ENDS
//   ENDS  when bars end, in Japan, parted by commas (2027-01-01T00:30); one gone by is left out; 06:00 (05:00 in summer) is the close
import { YAHOO_HEADERS, yahooChartUrl } from "../supabase/functions/live-chart/stocks.ts";

const most = Number(Deno.args[0] ?? 40);
const ends = (Deno.args[1] ?? "").split(",").filter(Boolean).map((t) => Date.parse(`${t}:00+09:00`)).sort((a, b) => a - b);
const NY = ["NVDA", "INTC", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA", "AMD", "JPM", "KO", "PFE", "F", "T", "WMT", "DIS", "BA", "CSCO", "XOM", "NKE", "PLTR", "SOFI", "RIVN", "SNAP", "AAL", "CCL", "UAL", "LUV", "M", "KSS", "WEN", "CAKE", "BJRI", "DENN", "HOG", "WGO", "LEG", "GT", "XRX", "SIRI", "PZZA", "SHAK", "PLAY", "EAT", "DIN", "CBRL", "TXRH", "RH", "WSM", "BBWI"];
const MIN = 60_000;
const HOUR = 60 * MIN;
const TFS: Record<string, number> = { "1min": MIN, "2min": 2 * MIN, "5min": 5 * MIN, "15min": 15 * MIN, "30min": 30 * MIN, "1h": HOUR };
const [SOON, LATER] = [64, 1_290]; // (no other end's looks at that time: 23:40's is at 00:01:30)
const HELD = 1_264; // (the app waits twenty-one minutes for the closing price)
const OFFSETS = [2, 4, 6, 8, 12, 16, 25, 30, 45, SOON, 124, LATER]; // (4, 25 and 64 seconds on the draft's chart asks)
// (each minute from the fourteenth to the twenty-first: on 2026-12-31 a third of the shares had it between the tenth and the
// twentieth. Then none for ten minutes: all of it is told before the last look too, in case the run is cut off or Yahoo refuses that one)
const CLOSE_OFFSETS = [4, 10, 20, 30, 40, SOON, 90, 124, 184, 244, 304, 424, 544, 664, 784, 844, 904, 964, 1_024, 1_084, 1_144, 1_204, HELD, 1_860];
const AFTER = [...Object.keys(TFS), "1day"]; // (the daily chart too, whose newest row is the day's)
const sleep = (ms: number) => new Promise((f) => setTimeout(f, Math.max(0, ms)));
const clock = (ms: number, n = 5) => new Date(ms + 9 * HOUR).toISOString().slice(11, 11 + n);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
// New York's hours begin at half past
const slotOf = (ms: number, step: number) => { const off = step === HOUR ? HOUR / 2 : 0; return Math.floor((ms - off) / step) * step + off; };

interface Row { ms: number; v: (number | null)[] } // open, high, low, close, volume
// (`empty`: the times of the rows without a price; `bare`: the answer's last row is one; `at`: when the answer began to come)
interface Answer { rows: Row[]; empty: number[]; bare: boolean; pricedMs: number | null; price: number | null; at: number; of: string }
const read = (body: unknown, came: number): Answer | null => {
  const r = (body as { chart?: { result?: { meta?: Record<string, unknown>; timestamp?: unknown[]; indicators?: { quote?: Record<string, unknown[]>[] } }[] } } | null)?.chart?.result?.[0];
  if (!r?.meta || !Array.isArray(r.timestamp)) return null;
  const q = r.indicators?.quote?.[0] ?? {};
  const s = num(r.meta.regularMarketTime);
  const rows = r.timestamp.slice(-40).flatMap((t, i, a): Row[] => {
    const at = r.timestamp!.length - a.length + i;
    return num(t) === null ? [] : [{ ms: (t as number) * 1000, v: ["open", "high", "low", "close", "volume"].map((k) => num(q[k]?.[at])) }];
  });
  const bare = (x: Row) => x.v.slice(0, 4).some((y) => y === null);
  const tail = rows[rows.length - 1];
  if (tail && bare(tail)) ending++;
  return {
    rows: rows.filter((x) => !bare(x)),
    empty: rows.filter(bare).map((x) => x.ms),
    bare: tail !== undefined && bare(tail),
    pricedMs: s === null ? null : s * 1000,
    price: num(r.meta.regularMarketPrice),
    at: came,
    of: String(r.meta.exchangeName ?? "?"),
  };
};
// how the answers came, by status; how old those of a cache on the way were; how far this clock is ahead of Yahoo's (seconds)
// (`ending`: how many had a row without prices for their last)
const answers = new Map<string, number>();
const [ages, ahead]: number[][] = [[], []];
let ending = 0;
const count = (how: string) => answers.set(how, (answers.get(how) ?? 0) + 1);
const ask = async (symbol: string, tf: string): Promise<Answer | null> => {
  let how = "none";
  try {
    // (ten seconds, as live-chart waits)
    const r = await fetch(yahooChartUrl(symbol, tf), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(10_000) });
    const came = Date.now();
    how = String(r.status);
    if (Number(r.headers.get("age")) > 0) ages.push(Number(r.headers.get("age")));
    if (r.headers.has("date")) ahead.push((came - Date.parse(r.headers.get("date")!)) / 1000);
    if (r.ok) return read(await r.json(), came);
    await r.body?.cancel();
  } catch { how += ", cut off"; }
  finally { count(how); }
  return null;
};
// (a chart shows cents)
const near = (a: number | null, b: number | null) => a !== null && b !== null && Math.abs(a - b) < 0.005;
// a row of the bar's own, or only the point at the last price in its time
const own = (x: Row | undefined, open: number) => x !== undefined && x.ms === open && !((x.v[4] ?? 0) === 0 && x.v[1] === x.v[2]);
// what a look had of the bar that ended (its own row's prices, the last row of its time where there are two), and of the next one
interface Seen { is: "own" | "point" | "empty" | "none"; v: (number | null)[] | null; next: "own" | "point" | "none"; newest: "it" | "older" | "newer"; behind: number | null; upTo: boolean; at: number }
const seenOf = (a: Answer, open: number, step: number): Seen => {
  const of = (from: number) => a.rows.filter((x) => x.ms >= from && x.ms < from + step);
  const [mine, next] = [of(open), of(open + step)];
  const row = mine.find((x) => own(x, open));
  const last = a.rows[a.rows.length - 1];
  const point = mine[mine.length - 1];
  // (as stocks.ts parseYahooChart joins a point into the row before it: only when it is the answer's last row)
  const joined = row && point !== row && !a.bare ? [row.v[0], Math.max(row.v[1]!, point.v[1]!), Math.min(row.v[2]!, point.v[2]!), point.v[3]] : row?.v.slice(0, 4);
  return {
    is: row ? "own" : point ? "point" : a.empty.includes(open) ? "empty" : "none",
    v: joined ?? point?.v.slice(0, 4) ?? null,
    next: next.some((x) => own(x, open + step)) ? "own" : next.length > 0 ? "point" : "none",
    newest: !last || last.ms < open ? "older" : last.ms < open + step ? "it" : "newer",
    behind: a.pricedMs === null ? null : (a.at - a.pricedMs) / 1000,
    upTo: a.price === null || near(last?.v[3] ?? null, a.price),
    at: (a.at - open - step) / 1000,
  };
};

// share|timeframe|open -> offset -> what was seen; and the closing price: share|timeframe -> offset -> is it in the newest bar
// (in the one before it, where the day's last bar has no row yet; of the daily chart: is there no close in the day's row yet, for
// which live-chart takes the last price), and its own time
const kept = new Map<string, Map<number, Seen>>();
const closing = new Map<string, Map<number, "in" | "bare" | "not in" | "no closing price yet">>();
const shutAt = new Map<string, number>();
const tails = new Map<string, number>(); // the first minute's answers by their rows from the close on (live-chart/newyork.ts beforeClosing takes them for one)
const closes = new Map<string, Map<number, number>>(); // what the newest row closes at where that is the closing price: is it still so at the last look?
// ... and what it closes at (a day without a close: the last price), and the answer's own last price, whether that is from the close on by its
// stamp or not: does the price come late, or its time only? And which exchange a share is of (counts by exchange only)
const nowAt = new Map<string, Map<number, { stamped: boolean; close: number | null; price: number | null }>>();
const exchange = new Map<string, string>();
const looks = ends.flatMap((end, turn) => {
  const ny = new Date(end + 9 * HOUR).getUTCHours();
  const last = new Date(end + 9 * HOUR).getUTCMinutes() === 0 && (ny === 6 || ny === 5) && end === ends[ends.length - 1] && Deno.args[2] === "close";
  return (last ? CLOSE_OFFSETS : OFFSETS).map((s, k) => ({ end, s, turn: turn + k, when: end + s * 1000, last }));
}).sort((a, b) => a.when - b.when);
// (those Yahoo has; refused now, they are asked for again each five minutes till the first look)
const shares: string[] = [];
for (let n = 0; n < 30 && shares.length < most && (n === 0 || Date.now() + 6 * MIN < looks[0]?.when); n++) {
  if (n > 0) await sleep(5 * MIN);
  for (const symbol of NY) if (shares.length < most && !shares.includes(symbol) && (await ask(symbol, "1day"))?.price) shares.push(symbol);
}
const how = () => [...answers].map(([k, n]) => `${k}: ${n}`).join("; ");
console.log(`${shares.length} shares of New York (answers by status: ${how()}); ${ends.map((e) => clock(e)).join(" ")} in Japan${looks.some((l) => l.last) ? " (the last one the close)" : ""}`);
// (a look may have a quarter of them: never fewer than five)
if (shares.length < 20) throw new Error("too few shares: nothing to tell");
answers.clear();
ending = 0;
const look = async (l: (typeof looks)[number], symbol: string, tf: string) => {
  const a = await ask(symbol, tf);
  if (!a) return;
  const step = TFS[tf];
  if (l.last) {
    // the close: the day's last bar is the newest one that begins before it
    const bare = tf === "1day" ? a.empty.some((x) => x >= l.end - 390 * MIN) : !a.rows.some((x) => own(x, slotOf(l.end - 1, step)));
    const tail = a.rows[a.rows.length - 1];
    const ready = a.pricedMs !== null && a.pricedMs >= l.end;
    if (l.s < 60 && tf !== "1day") {
      const n = [...a.rows.map((x) => x.ms), ...a.empty].filter((x) => x >= l.end).length;
      const kind = `${n} row${n === 1 ? "" : "s"}${n > 0 && a.bare ? ", the last without prices" : ""}, the day's last bar ${bare ? "without" : "with"} its own`;
      tails.set(kind, (tails.get(kind) ?? 0) + 1);
    }
    if (ready) shutAt.set(symbol, a.pricedMs! - l.end);
    exchange.set(symbol, a.of);
    const key = `${symbol}|${tf}`;
    nowAt.set(key, (nowAt.get(key) ?? new Map()).set(l.s, { stamped: ready, close: tf === "1day" && bare ? a.price : tail?.v[3] ?? null, price: a.price }));
    const k = closing.get(key) ?? new Map();
    k.set(l.s, !ready ? "no closing price yet" : tail && near(tail.v[3], a.price) ? (bare ? "bare" : "in") : tf === "1day" && bare ? "bare" : "not in");
    closing.set(key, k);
    if (k.get(l.s) === "in") closes.set(key, (closes.get(key) ?? new Map()).set(l.s, tail.v[3]!));
    return;
  }
  const open = l.end - step;
  const key = `${symbol}|${tf}|${open}`;
  const k = kept.get(key) ?? new Map();
  k.set(l.s, seenOf(a, open, step));
  kept.set(key, k);
};
let [going, skipped]: [Promise<unknown>[], number] = [[], 0];
for (const [i, l] of looks.entries()) {
  if (l.when < Date.now() - 1_500) {
    skipped++;
    if (l.s === OFFSETS[0]) console.log(`${clock(l.end)}: gone by at ${clock(Date.now(), 8)}`);
    continue;
  }
  await sleep(l.when - Date.now());
  const tfs = l.last ? AFTER : Object.keys(TFS).filter((tf) => slotOf(l.end, TFS[tf]) === l.end);
  const parts = l.s > 60 ? 1 : l.last ? 2 : 4;
  // (not waited for: a slow answer does not hold the next look up)
  going.push(...shares.filter((_, j) => (j + l.turn) % parts === 0).flatMap((symbol) => tfs.map((tf) => look(l, symbol, tf).catch(() => count("an error here")))));
  // (all of it is told whenever there is nothing to look at for a while: a run cut off later has told what it had till then)
  if ((looks[i + 1]?.when ?? Infinity) - Date.now() < 9 * MIN) continue;
  await Promise.all(going);
  going = [];
  tell();
}
if (going.length > 0) { await Promise.all(going); tell(); }
function tell() {
  const pct = (a: number, b: number) => (b === 0 ? "-" : `${((100 * a) / b).toFixed(a === b || a === 0 ? 0 : 1)}%`);
  const q = (v: number[], p: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(p * v.length))];
  console.log(`\n======== at ${clock(Date.now(), 8)} in Japan: answers by status: ${how()}; of a cache ${ages.length}${ages.length === 0 ? "" : `, ${q(ages, 0.5)} s old in the middle, ${q(ages, 1)} at the most`}; this clock ${ahead.length === 0 ? "-" : q(ahead, 0.5).toFixed(1)} s ahead of Yahoo's (half a second of it its rounding); ${ending} answers end with a row without prices; ${skipped} looks gone by`);
  const same = (a: (number | null)[] | null, b: (number | null)[] | null) => a !== null && b !== null && a.every((x, j) => near(x, b[j]));
  for (const tf of Object.keys(TFS)) {
    const mine = [...kept].filter(([k]) => k.split("|")[1] === tf).map(([, v]) => v);
    if (mine.length === 0) continue;
    console.log(`\n-- ${tf}: ${mine.length} bars (a share and an end)`);
    console.log("   seconds on | the answers' own: middle, 90th of 100, most | read | own row, only a point, a row without prices, nothing | not its own row, of those that have it later | of the own rows: the four prices as a minute on, as later; the close as a minute on, as later | the next bar: own row, point, nothing | the newest is another than the bar and the next | the last price so many seconds old: middle, 90th of 100 | own rows with a newer bar, or with a price from the bar's end or later that the newest row closes at (over, as the draft has it): the four prices as a minute on, as later");
    for (const s of OFFSETS) {
      const has = mine.filter((m) => m.has(s)).map((m) => ({ now: m.get(s)!, soon: m.get(SOON), later: m.get(LATER) }));
      if (has.length < 5) continue;
      const of = (is: string) => has.filter((x) => x.now.is === is).length;
      const had = has.filter((x) => x.later?.is === "own");
      const late = had.filter((x) => x.now.is !== "own").length;
      const rows = has.filter((x) => x.now.is === "own");
      const after = rows.filter((x) => x.now.newest === "newer" || (x.now.upTo && x.now.behind !== null && x.now.behind <= x.now.at));
      const as = (k: "soon" | "later", f: (a: Seen, b: Seen) => boolean, of = rows) => { const w = of.filter((x) => x[k]?.is === "own"); return `${w.filter((x) => f(x.now, x[k]!)).length}/${w.length}`; };
      const next = (is: string) => has.filter((x) => x.now.next === is).length;
      const old = has.flatMap((x) => (x.now.behind === null ? [] : [x.now.behind]));
      const at = (p: number) => q(has.map((x) => x.now.at), p).toFixed(1);
      console.log(`   ${String(s).padStart(5)} | ${at(0.5)} ${at(0.9)} ${at(1)} | ${has.length} | ${of("own")} ${of("point")} ${of("empty")} ${of("none")} | ${late}/${had.length} (${pct(late, had.length)}) | ${as("soon", (a, b) => same(a.v, b.v))} ${as("later", (a, b) => same(a.v, b.v))}; ${as("soon", (a, b) => near(a.v![3], b.v![3]))} ${as("later", (a, b) => near(a.v![3], b.v![3]))} | ${next("own")} ${next("point")} ${next("none")} | ${has.filter((x) => x.now.newest === "older").length} | ${old.length === 0 ? "-" : `${q(old, 0.5).toFixed(0)} ${q(old, 0.9).toFixed(0)}`} | ${after.length}: ${as("soon", (a, b) => same(a.v, b.v), after)} ${as("later", (a, b) => same(a.v, b.v), after)}`);
    }
  }
  if (closing.size > 0) {
    const end = CLOSE_OFFSETS[CLOSE_OFFSETS.length - 1];
    console.log("\n==== after the close: is the closing price (the last price, once it is from the close or later) the close of the newest row?");
    for (const tf of AFTER) {
      const mine = [...closing].filter(([k]) => k.endsWith(`|${tf}`)).map(([, v]) => v);
      console.log(`-- ${tf}: ${CLOSE_OFFSETS.map((s) => { const v = mine.flatMap((m) => (m.has(s) ? [m.get(s)!] : [])); return `${s} s: ${v.filter((x) => x === "in").length} in, ${v.filter((x) => x === "bare").length} ${tf === "1day" ? "without a close" : "in the bar before"}, ${v.filter((x) => x === "not in").length} not, ${v.filter((x) => x === "no closing price yet").length} without one`; }).join(" | ")}`);
      const had = [...closes].filter(([k]) => k.endsWith(`|${tf}`)).flatMap(([, m]) => [end, HELD].filter((s) => m.has(s)).slice(0, 1).map((e) => ({ m, e })));
      if (had.length > 0) console.log(`   of those in, at another price than at the end (${end} s, or ${HELD}): ${CLOSE_OFFSETS.slice(0, -1).map((s) => { const v = had.filter((x) => s < x.e && x.m.has(s)); return `${s} s: ${v.length < 5 ? "-" : `${v.filter((x) => !near(x.m.get(s)!, x.m.get(x.e)!)).length}/${v.length}`}`; }).join(" | ")}`);
    }
    // (each share against its newest look from the twenty-first minute on, its last price being from the close on by then; of five at least.
    // Where a price did not move it is the same by chance: how often, the looks of the first forty seconds tell)
    console.log(`\n==== is the price late, or only its time? The newest row's close (a day without one: the last price) against the one at the end (${end} s, or ${HELD}), by whether the last price was from the close on by its own time; at 4 to 40 s the same by chance`);
    for (const tf of AFTER) {
      const all = [...nowAt].filter(([k]) => k.endsWith(`|${tf}`));
      const mine = all.flatMap(([k, m]) => [end, HELD].filter((s) => m.get(s)?.stamped).slice(0, 1).map((e) => ({ k, m, e, final: m.get(e)! })));
      if (mine.length < 5) continue;
      const as = (s: number, stamped: boolean) => {
        const v = mine.filter((x) => s < x.e && x.m.get(s)?.stamped === stamped);
        if (v.length < 5) return v.length === 0 ? "none" : "under five";
        const [row, last] = [v.filter((x) => near(x.m.get(s)!.close, x.final.close)).length, v.filter((x) => near(x.m.get(s)!.price, x.final.close)).length];
        return `${row}/${v.length}${stamped || row === last ? "" : ` (the answer's own last price: ${last})`}`;
      };
      console.log(`-- ${tf} (${mine.length} shares${all.length > mine.length ? `, ${all.length - mine.length} more without a price from the close on till then` : ""}; the same/all): ${CLOSE_OFFSETS.filter((s) => mine.some((x) => s < x.e && x.m.has(s))).map((s) => `${s} s: from the close on ${as(s, true)}, from before it ${as(s, false)}`).join("; ")}`);
      // (as live-chart/newyork.ts has it: over from a minute after the close on, once the last price is from the close on and the newest row
      // closes at it; else after 21 minutes. An hour's goes on till half past four, a day's till midnight)
      if (!(TFS[tf] < HOUR)) continue;
      const over = mine.flatMap((x) => CLOSE_OFFSETS.filter((s) => s >= 60 && x.m.has(s) && (s >= 1_260 || (x.m.get(s)!.stamped && closing.get(x.k)?.get(s) === "in"))).slice(0, 1).map((s) => ({ s, right: near(x.m.get(s)!.close, x.final.close) })));
      console.log(`   over by the app's rule: ${over.length}, ${over.filter((x) => x.right).length} of them at the price of the end; ${q(over.map((x) => x.s), 0.5)} s after the close in the middle, ${q(over.map((x) => x.s), 1)} at the most`);
    }
    // (none told where fewer than five are left of other exchanges: those would be one share's own result)
    const groups = [...new Set(exchange.values())].map((e) => ({ e, v: [...nowAt].filter(([k]) => k.endsWith("|5min") && exchange.get(k.split("|")[0]) === e).map(([, m]) => m) }));
    const [told, few] = [groups.filter((x) => x.v.length >= 5), groups.filter((x) => x.v.length < 5).reduce((n, x) => n + x.v.length, 0)];
    if (few > 0 && few < 5) console.log("   by exchange: not told, fewer than five shares being of another one");
    else for (const { e, v } of told) console.log(`   exchange ${e} (${v.length} shares): the last price from the close on by its time: ${[SOON, 304, 664, 904, 964, 1_024, 1_084, 1_144, 1_204, HELD, end].map((s) => `${s} s: ${v.filter((m) => m.get(s)?.stamped).length}/${v.filter((m) => m.has(s)).length}`).join("; ")}`);
    console.log(`rows from the close on, in the answers of its first minute (1 minute to 1 hour together): ${[...tails].sort().map(([k, n]) => `${k}: ${n}`).join("; ")}`);
    const by = [...shutAt.values()];
    console.log(`the closing price's own time: within a minute of the close ${by.filter((x) => x < MIN).length}, within five ${by.filter((x) => x >= MIN && x < 5 * MIN).length}, later ${by.filter((x) => x >= 5 * MIN).length}`);
  }
}
console.log("\ndone");
