// docs/OPERATIONS.md §8.176: a day of Tokyo's shares by the live chart's own rule of which bars are over (live-chart/tokyo.ts), on
// Yahoo's answers as they come. Each chart (a share on a timeframe) is asked for its bars when the rule says to, as the app's screen
// asks; each bar it calls over is kept as it was then, and at the end held against itself: was it whole? How long after its end was
// it called over, and by what: a later price, or a wait in which none came? How many more, or fewer, would have been called
// over too soon after another wait? And how old was Yahoo's newest price, by the time of the day? Told every hour, not only at the
// end: a run cut short leaves its log.
// Prints counts, clock times and percentages over all the shares only: no price, and no share's own result (this repository and its
// logs are public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/tokyo-rule-day.ts FROM TO [SHARES] [DRAW]
//   FROM TO  in Japan (2026-12-30T08:55 2026-12-30T12:31): the bars that trade between them, all read once more at TO
//   DRAW     a number: the ten known shares, and others than with another number
import { barEndMs, LIVE_STEP_MS, TWELVE_CHART_BARS } from "../supabase/functions/live-chart/logic.ts";
import { parseYahooChart, yahooChartUrl, YAHOO_HEADERS } from "../supabase/functions/live-chart/stocks.ts";
import { joinClosing, pricedOf } from "../supabase/functions/live-chart/closing.ts";
import { tokyoBars } from "../supabase/functions/live-chart/tokyo.ts";
import { tokyoLast, tokyoOver } from "../supabase/functions/_shared/tokyo.ts";

const [FROM, TO] = Deno.args.slice(0, 2).map((t) => Date.parse(`${t.length < 19 ? `${t}:00` : t}+09:00`));
const most = Number(Deno.args[2] ?? 40);
const MIN = 60_000;
const DAY = Math.floor((FROM + 540 * MIN) / (1440 * MIN)) * 1440 * MIN - 540 * MIN;
const LISTED = ["7203.T", "6758.T", "7974.T", "9984.T", "8306.T", "7267.T", "4063.T", "9432.T", "6861.T", "8035.T"];
const seeded = (seed: number) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rnd = seeded(Number(Deno.args[3] ?? 2512));
const codes = [...new Set([...LISTED, ...Array.from({ length: most * 5 }, () => `${1300 + Math.floor(rnd() * 8700)}.T`)])];
// 1 hour and 15 minutes of every share; the short ones of a few, half of them drawn at random
const FEW: Record<string, number[]> = { "5min": [0, 1, 2, 3, 10, 11, 12, 13], "1min": [0, 1, 10, 11] };

const sleep = (ms: number) => new Promise((f) => setTimeout(f, Math.max(0, ms)));
const clock = (ms: number, n = 5) => new Date(ms + 540 * MIN).toISOString().slice(11, 11 + n);
const at = (v: number[], q: number, least = 10) => { const s = [...v].sort((a, b) => a - b); return s.length >= least ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; }; // (of fewer than ten: not said)
const num = (v: number) => (Number.isNaN(v) ? "-" : v.toFixed(1));

const tally = (v: number[], say: (x: number) => string) => [...new Set(v)].sort((a, b) => a - b).map((x) => `${say(x)} in ${v.filter((y) => y === x).length}`).join(", ") || "none";

interface Bar { open: number; high: number; low: number; close: number; volume: number | null }
interface Over { at: number; bar: Bar; seen: Bar; by: "a later price" | "the clock" | "a point"; changed: number | null; gone: boolean }
interface Chart { symbol: string; tf: string; next: number; over: Map<number, Over>; held: Map<number, { minute: number; bar: Bar; lone: boolean }[]>; last: Map<number, Bar>; lastAt: number; priced: number; holes: Map<number, number>; reads: number }
const charts: Chart[] = [];
const ages = new Map<number, number[]>(); // by the time of the day, how old the last price was, in minutes
// (by the five minutes; by the minute from 11:25 and 15:25 on, where it was later than ever)
const slot = (m: number) => ((m >= 685 && m < 715) || (m >= 925 && m < 955) ? Math.floor(m) : Math.floor(m / 5) * 5);
const tens = new Map<number, number[]>(); // the same of the ten known shares alone, which trade all the time: asked every minute about the breaks, whatever the rule says
const near = (m: number) => (m >= 684 && m < 712) || (m >= 924 && m < 952); // (11:24-11:52, 15:24-15:52)
const nearNext = (m: number) => (m < 684 ? 684 : m < 924 ? 924 : Infinity);
const skew: number[] = [];
let [asked, failed, refused, points, older] = [0, 0, 0, 0, 0];
const unread = new Map<string, number>(); // refused, or not answered: how, and when
const note = (what: string) => { const k = `${clock(Math.floor(Date.now() / (15 * MIN)) * 15 * MIN)} ${what}`; unread.set(k, (unread.get(k) ?? 0) + 1); };
const odd = new Map<string, number>(); // the rows off the timeframe's times with later ones after them, and in how many looks

const same = (a: number, b: number) => Math.abs(a / b - 1) < 1e-6;
const alike = (a: Bar, b: Bar) => same(a.open, b.open) && same(a.high, b.high) && same(a.low, b.low) && same(a.close, b.close);
const ohlc = (c: { open: number; high: number; low: number; close: number; volume?: number }): Bar => ({ open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume ?? null });

const answer = async (symbol: string, tf: string): Promise<{ nowMs: number; body: unknown } | "404" | null> => {
  asked++;
  try {
    const nowMs = Date.now();
    const r = await fetch(yahooChartUrl(symbol, tf), { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(10_000) });
    const told = Date.parse(r.headers.get("date") ?? "");
    if (Number.isFinite(told)) skew.push((Date.now() - told) / 1000);
    if (r.ok) return { nowMs, body: await r.json() };
    await r.body?.cancel();
    if (r.status === 404) return "404";
    refused++;
    note(String(r.status));
  } catch (e) { failed++; note(e instanceof Error ? e.name : "an error"); }
  return null;
};
const barsOf = (symbol: string, tf: string, got: { nowMs: number; body: unknown }) => {
  const chart = parseYahooChart(symbol, got.body, tf, got.nowMs);
  return chart && joinClosing(chart.bars, true).slice(-TWELVE_CHART_BARS);
};
const mineIs = (tf: string, open: number) => open >= DAY && tokyoLast(barEndMs(tf, open)) > FROM;
const openMs = (c: { datetime: string }) => Date.parse(`${c.datetime.replace(" ", "T")}Z`);

// one look at a chart, and when to look again
const look = async (ch: Chart): Promise<void> => {
  const got = await answer(ch.symbol, ch.tf);
  const bars = got && got !== "404" ? barsOf(ch.symbol, ch.tf, got) : null;
  if (!got || got === "404" || !bars || bars.length === 0) { ch.next = Date.now() + MIN; return; }
  ch.reads++;
  const { nowMs, body } = got;
  const step = LIVE_STEP_MS[ch.tf as keyof typeof LIVE_STEP_MS];
  const priced = pricedOf(body);
  const ten = ch.tf === "15min" && LISTED.includes(ch.symbol) && near((nowMs - DAY) / MIN);
  const old = priced !== null && priced < ch.priced;
  if (old) older++; else ch.priced = priced ?? ch.priced;
  if (priced !== null && priced >= DAY + 540 * MIN) {
    const k = slot((nowMs - DAY) / MIN);
    ages.set(k, [...(ages.get(k) ?? []), (nowMs - priced) / MIN]);
    if (ten) tens.set(k, [...(tens.get(k) ?? []), (nowMs - priced) / MIN]);
  }
  const today = bars.filter((c) => openMs(c) >= DAY);
  for (const c of today.slice(0, -1)) if (openMs(c) % step !== 0) { const k = `${ch.symbol}|${ch.tf}|${openMs(c)}`; odd.set(k, (odd.get(k) ?? 0) + 1); }
  const newest = today[today.length - 1];
  const lone = newest !== undefined && (openMs(newest) % step !== 0 || (newest.volume === 0 && newest.high === newest.low));
  if (lone) points++;
  const b = tokyoBars(bars, ch.tf, nowMs, nowMs, priced);
  for (const c of b.closed) {
    const open = openMs(c);
    if (!mineIs(ch.tf, open) || open % step !== 0) continue;
    const was = ch.over.get(open);
    if (was) { if (!old && !alike(was.seen, ohlc(c))) [was.seen, was.changed] = [ohlc(c), nowMs]; continue; }
    const newer = newest !== undefined && openMs(newest) - (openMs(newest) % step) > open;
    const by = newer || (!lone && priced !== null && priced >= tokyoLast(barEndMs(ch.tf, open))) ? "a later price" : lone ? "a point" : "the clock";
    ch.over.set(open, { at: nowMs, bar: ohlc(c), seen: ohlc(c), by, changed: null, gone: false });
  }
  if (!old) for (const [open, o] of ch.over) if (!today.some((c) => openMs(c) - (openMs(c) % step) === open)) o.gone = true;
  // a later price is there, and no row of the bar: a hole in the chart
  if (priced !== null && !old) for (let o = DAY + 540 * MIN; barEndMs(ch.tf, o) <= priced; o += step) if (mineIs(ch.tf, o) && !today.some((c) => openMs(c) - (openMs(c) % step) === o)) ch.holes.set(o, nowMs);
  const f = b.forming;
  const w = lone ? newest : f; // (the one not over yet: with a row of its own, or a price alone)
  if (w) {
    const open = openMs(w) - (openMs(w) % step);
    const end = barEndMs(ch.tf, open);
    if (mineIs(ch.tf, open) && nowMs >= tokyoOver(end) && !ch.over.has(open)) ch.held.set(open, [...(ch.held.get(open) ?? []), { minute: Math.floor((nowMs - tokyoLast(end)) / MIN), bar: ohlc(w), lone }]);
  }
  // (a row off the timeframe's times with later ones after it is counted by itself)
  ch.last = new Map(today.flatMap((c, i) => (openMs(c) % step !== 0 && i < today.length - 1 ? [] : [[openMs(c) - (openMs(c) % step), ohlc(c)] as const])));
  ch.lastAt = nowMs;
  // (in the breaks, with nothing on its way, every five minutes will do)
  const m = (nowMs - DAY) / MIN;
  const idle = f === null && !lone && ((m >= 690 && m < 750) || m >= 930);
  ch.next = Math.min(Math.max(b.askAt + 4_000, nowMs + (idle ? 5 * MIN : 5_000)), nowMs + 60 * MIN);
  if (ten) ch.next = Math.min(ch.next, (Math.floor(nowMs / MIN) + 1) * MIN + 4_000);
  else if (ch.tf === "15min" && LISTED.includes(ch.symbol)) ch.next = Math.min(ch.next, DAY + nearNext(m) * MIN + 4_000);
};

await sleep(FROM - Date.now());
// the shares: those Yahoo has, with bars enough
const shares: string[] = [];
const queue = [...codes];
const till = Math.max(FROM, Date.now()) + 14 * MIN; // (who is refused, or not answered, is asked again: a few seconds of that had left 4 shares of 40)
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let s = queue.shift(); s !== undefined && shares.length < most && Date.now() < till; s = queue.shift()) {
    const got = await answer(s, "1h");
    if (!got) { queue.push(s); await sleep(10_000); continue; }
    if (got === "404" || (barsOf(s, "1h", got)?.length ?? 0) < 100 || shares.length >= most) continue;
    shares.push(s);
  }
}));
shares.sort((a, b) => codes.indexOf(a) - codes.indexOf(b));
const TFS = ["1h", "15min", "5min", "1min"];
if (shares.length < most / 4) { console.log(`only ${shares.length} shares: ${refused} refused, ${failed} without an answer`); Deno.exit(1); }
for (const tf of TFS) shares.forEach((symbol, i) => { if (!FEW[tf] || FEW[tf].includes(i)) charts.push({ symbol, tf, next: Date.now(), over: new Map(), held: new Map(), last: new Map(), lastAt: 0, priced: 0, holes: new Map(), reads: 0 }); });
console.log(`==== ${clock(Date.now(), 8)} in Japan: ${shares.length} shares, ${charts.length} charts, until ${clock(TO, 8)}`);

// a bar's place in the day, by its last moment of trading: around the breaks Yahoo's prices were later than ever
// (that of 11:30 is of one price, the morning's closing one, and its own row comes late)
const PLACES: [string, (last: number, open: number) => boolean][] = [
  ["the one of 11:30", (m, o) => o === m],
  ["those that end 11:01-11:30", (m) => m > 660 && m <= 690],
  ["those that end 15:01-15:30", (m) => m > 900],
  ["the others", () => true],
];
const placeOf = (last: number, open: number) => PLACES.find(([, is]) => is((last - DAY) / MIN, (open - DAY) / MIN))![0];
// (the day's closing price, there from 15:45 on, goes into the last bar there is: in the morning there is none)
const closingIn = (c: Chart, tf: string, open: number) => Date.now() >= DAY + 945 * MIN && open === Math.max(...c.last.keys()) && tokyoLast(barEndMs(tf, open)) < DAY + 930 * MIN;
const report = (what: string) => {
  console.log(`==== ${clock(Date.now(), 8)} in Japan: ${what}; ${asked} times asked, ${refused} refused, ${failed} without an answer; this clock ${num(at(skew, 0.5))} s ahead of Yahoo's; a price alone at the end ${points} times, rows off the timeframe's times with later ones after them ${odd.size}, on ${new Set([...odd.keys()].map((k) => k.slice(0, k.lastIndexOf("|")))).size} charts`);
  if (unread.size > 0) console.log(`   refused, or without an answer, by the quarter of an hour: ${[...unread].map(([k, n]) => `${k} ${n} times`).join("; ")}`);

  for (const tf of TFS) {
    const mine = charts.filter((c) => c.tf === tf && c.last.size > 0);
    const all = mine.flatMap((c) => [...c.over].map(([open, o]) => ({ o, open, last: tokyoLast(barEndMs(tf, open)), due: tokyoOver(barEndMs(tf, open)), now: c.last.get(open) ?? null, closing: closingIn(c, tf, open) })));
    if (all.length === 0) { console.log(`---- ${tf}: ${mine.length} charts read, no bar called over`); continue; }
    console.log(`---- ${tf}: ${mine.length} charts, asked ${num(at(mine.map((c) => c.reads), 0.5))} times in the middle (${num(at(mine.map((c) => c.reads), 0.9))} at the 90th of 100); ${all.length} times a bar was called over, ${new Set(all.map((x) => x.open)).size} bars of the day`);
    for (const by of ["a later price", "the clock", "a point"] as const) for (const [place] of PLACES) {
      const v = all.filter((x) => x.o.by === by && placeOf(x.last, x.open) === place);
      if (v.length === 0) continue;
      const bad = v.filter((x) => x.now === null || !alike(x.o.bar, x.now));
      const after = v.map((x) => (x.o.at - x.last) / MIN);
      const late = v.map((x) => (x.o.at - x.due) / MIN);
      const off = (is: (a: Bar, b: Bar) => boolean) => bad.filter((x) => x.now !== null && !is(x.o.bar, x.now)).length;
      const many = (is: (x: (typeof v)[number]) => boolean) => v.filter(is).length;
      console.log([
        `   by ${by}, ${place}: ${v.length}`,
        `not the whole bar ${bad.length} (its close ${off((a, b) => same(a.close, b.close))}, its high or low ${off((a, b) => same(a.high, b.high) && same(a.low, b.low))}, its open ${off((a, b) => same(a.open, b.open))}, not there at the end ${bad.filter((x) => x.now === null).length}`,
        `the closing price put into a bar before the last ${bad.filter((x) => x.closing).length})`,
        `changed after it was called over ${many((x) => x.o.changed !== null)}, gone from an answer since ${many((x) => x.o.gone)}, its volume alone another at the end ${many((x) => x.now !== null && alike(x.o.bar, x.now) && x.o.bar.volume !== x.now.volume)}`,
        `over ${num(at(after, 0.5))} minutes after its last moment of trading in the middle, ${num(at(after, 0.9))} at the 90th of 100`,
        `at the first asking ${late.filter((m) => m < 1).length}, within five minutes more ${late.filter((m) => m >= 1 && m < 6).length}, later ${late.filter((m) => m >= 6).length}`,
      ].join("; "));
      if (bad.length > 0) console.log(`      those not whole: the bars of ${tally(bad.map((x) => x.open), clock)}; changed for the last time so many minutes after their last moment of trading: ${tally(bad.flatMap((x) => (x.o.changed === null ? [] : [Math.floor((x.o.changed - x.last) / MIN)])), String)}`);
    }
    // had the wait been shorter: the bars still without a later price so many minutes after, and were they whole then?
    const held = mine.flatMap((c) => [...c.held].flatMap(([open, looks]) => looks.map((l) => ({ ...l, place: placeOf(tokyoLast(barEndMs(tf, open)), open), now: c.last.get(open) ?? null, closing: closingIn(c, tf, open) }))));
    for (const lone of [false, true]) for (const [place] of PLACES) {
      const v = held.filter((x) => x.place === place && x.now !== null && x.lone === lone && !x.closing);
      const by = [...new Set(v.map((x) => x.minute))].sort((a, b) => a - b).map((m) => { const w = v.filter((x) => x.minute === m); return `${m}: ${w.filter((x) => !alike(x.bar, x.now!)).length} of ${w.length}`; });
      if (by.length > 0) console.log(`   ${lone ? "a price alone" : "no later price"} yet, minutes after the last moment of trading, not whole then, ${place}: ${by.join("; ")}`);
    }
    const holes = mine.flatMap((c) => [...c.holes].filter(([open]) => c.last.has(open)).map(([open, ms]) => Math.floor((ms - tokyoLast(barEndMs(tf, open))) / MIN)));
    console.log(`   not in an answer yet though it had a later price: ${holes.length} bars, last so many minutes after their last moment of trading: ${tally(holes, String)}`);
    const none = mine.flatMap((c) => [...c.last.keys()].filter((open) => mineIs(tf, open) && !c.over.has(open)));
    console.log(`   there at the end and never called over: ${none.length}${none.length ? ` (${[...new Set(none)].sort().map((o) => `${clock(o)} in ${none.filter((x) => x === o).length}`).join(", ")})` : ""}`);
  }
  console.log("---- how old Yahoo's last price was, minutes, at the 10th of 100 and in the middle, by the time of the day");
  console.log(`   ${[...ages].sort(([a], [b]) => a - b).map(([k, v]) => `${clock(DAY + k * MIN)} ${num(at(v, 0.1))}/${num(at(v, 0.5))} (${v.length})`).join("; ")}`);
  console.log(`   the ten known shares alone, the youngest, in the middle and the oldest: ${[...tens].sort(([a], [b]) => a - b).map(([k, v]) => `${clock(DAY + k * MIN)} ${num(at(v, 0, 5))}/${num(at(v, 0.5, 5))}/${num(at(v, 1, 5))} (${v.length})`).join("; ")}; answers older than the one before ${older}`);
};
let tell = Math.max(FROM, Date.now()) + 80 * MIN;
while (Date.now() < TO - 5_000) {
  const now = Date.now();
  if (now >= tell) { try { report(`so far, ${charts.filter((c) => c.lastAt < now - 65 * MIN).length} charts not read for an hour`); } catch { console.log("no report"); } tell += 60 * MIN; }
  const due = charts.filter((c) => c.next <= now).sort((a, b) => a.next - b.next).slice(0, 8);
  if (due.length === 0) { await sleep(Math.min(TO - 5_000, ...charts.map((c) => c.next)) - now + 1); continue; }
  await Promise.all(due.map((c) => look(c).catch((e) => { c.next = Date.now() + 20_000; console.log(`not read: ${e instanceof Error ? e.name : "an error"}`); })));
}
await sleep(TO - Date.now());
// every chart once more, whoever does not answer again and again
let left = [...charts];
for (let k = 0; k < 6 && left.length > 0; k++) {
  for (let i = 0; i < left.length; i += 6) await Promise.all(left.slice(i, i + 6).map((c) => look(c).catch(() => undefined)));
  left = left.filter((c) => c.lastAt < TO);
  if (left.length > 0) await sleep(10_000);
}
report(`all read once more but ${left.length}`);
