// docs/OPERATIONS.md §8.176: a day of Tokyo's shares by the live chart's own rule of which bars are over (live-chart/tokyo.ts), on
// Yahoo's answers as they come. Each chart (a share on a timeframe) is asked for its bars when the rule says to, as the app's screen
// asks; each bar it calls over is kept as it was then, and at the end held against itself: was it whole? How long after its end was
// it called over, and by what: a later price, or a wait in which none came? How many more, or fewer, would have been called
// over too soon after another wait? And how old was Yahoo's newest price, by the time of the day?
// Prints counts, clock times and percentages over all the shares only: no price, and no share's own result (this repository and its
// logs are public).
// usage: deno run --allow-net=query1.finance.yahoo.com research/tokyo-rule-day.ts FROM TO [SHARES]
//   FROM TO  in Japan (2026-12-30T08:55 2026-12-30T12:31): the bars that trade between them, all read once more at TO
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
const rnd = seeded(2512);
const codes = [...new Set([...LISTED, ...Array.from({ length: most * 5 }, () => `${1300 + Math.floor(rnd() * 8700)}.T`)])];
// 1 hour and 15 minutes of every share; the short ones of a few, half of them drawn at random
const FEW: Record<string, number[]> = { "5min": [0, 1, 2, 3, 10, 11, 12, 13], "1min": [0, 1, 10, 11] };

const sleep = (ms: number) => new Promise((f) => setTimeout(f, Math.max(0, ms)));
const clock = (ms: number, n = 5) => new Date(ms + 540 * MIN).toISOString().slice(11, 11 + n);
const at = (v: number[], q: number) => { const s = [...v].sort((a, b) => a - b); return s.length >= 10 ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; }; // (of fewer than ten: not said)
const num = (v: number) => (Number.isNaN(v) ? "-" : v.toFixed(1));

interface Bar { open: number; high: number; low: number; close: number }
interface Over { at: number; bar: Bar; by: "a later price" | "the clock" | "a point"; changed: number | null }
interface Chart { symbol: string; tf: string; next: number; over: Map<number, Over>; held: Map<number, { minute: number; bar: Bar }[]>; last: Map<number, Bar>; reads: number }
const charts: Chart[] = [];
const ages = new Map<number, number[]>(); // by the time of the day, how old the last price was, in minutes
// (by the five minutes; by the minute from 11:25 and 15:25 on, where it was later than ever)
const slot = (m: number) => ((m >= 685 && m < 715) || (m >= 925 && m < 955) ? Math.floor(m) : Math.floor(m / 5) * 5);
const skew: number[] = [];
let [asked, failed, refused, offGrid, points] = [0, 0, 0, 0, 0];

const same = (a: number, b: number) => Math.abs(a / b - 1) < 1e-6;
const alike = (a: Bar, b: Bar) => same(a.open, b.open) && same(a.high, b.high) && same(a.low, b.low) && same(a.close, b.close);
const ohlc = (c: Bar): Bar => ({ open: c.open, high: c.high, low: c.low, close: c.close });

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
  } catch { failed++; }
  return null;
};
const barsOf = (symbol: string, tf: string, got: { nowMs: number; body: unknown }) => {
  const chart = parseYahooChart(symbol, got.body, tf, got.nowMs);
  return chart && joinClosing(chart.bars, true).slice(-TWELVE_CHART_BARS);
};
const mineIs = (tf: string, open: number) => open >= DAY && tokyoLast(barEndMs(tf, open)) > FROM;
const openMs = (c: { datetime: string }) => Date.parse(`${c.datetime.replace(" ", "T")}Z`);

// one look at a chart, and when to look again
const look = async (ch: Chart, last = false): Promise<void> => {
  const got = await answer(ch.symbol, ch.tf);
  const bars = got && got !== "404" ? barsOf(ch.symbol, ch.tf, got) : null;
  if (!got || got === "404" || !bars || bars.length === 0) { ch.next = Date.now() + 20_000; return; }
  ch.reads++;
  const { nowMs, body } = got;
  const step = LIVE_STEP_MS[ch.tf as keyof typeof LIVE_STEP_MS];
  const priced = pricedOf(body);
  if (priced !== null && priced >= DAY + 540 * MIN) {
    const k = slot((nowMs - DAY) / MIN);
    ages.set(k, [...(ages.get(k) ?? []), (nowMs - priced) / MIN]);
  }
  const today = bars.filter((c) => openMs(c) >= DAY);
  offGrid += today.slice(0, -1).filter((c) => openMs(c) % step !== 0).length;
  const newest = today[today.length - 1];
  const lone = newest !== undefined && (openMs(newest) % step !== 0 || (newest.volume === 0 && newest.high === newest.low));
  if (lone) points++;
  const b = tokyoBars(bars, ch.tf, nowMs, nowMs, priced);
  for (const c of b.closed) {
    const open = openMs(c);
    if (!mineIs(ch.tf, open)) continue;
    const was = ch.over.get(open);
    if (was) { if (was.changed === null && !alike(was.bar, c)) was.changed = nowMs; continue; }
    const newer = newest !== undefined && openMs(newest) - (openMs(newest) % step) > open;
    const by = newer || (!lone && priced !== null && priced >= tokyoLast(barEndMs(ch.tf, open))) ? "a later price" : lone ? "a point" : "the clock";
    ch.over.set(open, { at: nowMs, bar: ohlc(c), by, changed: null });
  }
  const f = b.forming;
  if (f && !lone) {
    const [open, end] = [openMs(f), barEndMs(ch.tf, openMs(f))];
    if (mineIs(ch.tf, open) && nowMs >= tokyoOver(end)) ch.held.set(open, [...(ch.held.get(open) ?? []), { minute: Math.floor((nowMs - tokyoLast(end)) / MIN), bar: ohlc(f) }]);
  }
  if (last) for (const c of today) ch.last.set(openMs(c) - (openMs(c) % step), ohlc(c));
  // (in the breaks, with nothing on its way, every five minutes will do)
  const m = (nowMs - DAY) / MIN;
  const idle = f === null && !lone && ((m >= 690 && m < 750) || m >= 930);
  ch.next = Math.min(Math.max(b.askAt + 4_000, nowMs + (idle ? 5 * MIN : 5_000)), nowMs + 60 * MIN);
};

await sleep(FROM - Date.now());
// the shares: those Yahoo has, with bars enough
const shares: string[] = [];
const queue = [...codes];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let s = queue.shift(); s !== undefined && shares.length < most; s = queue.shift()) {
    const got = await answer(s, "1h");
    if (!got || got === "404" || (barsOf(s, "1h", got)?.length ?? 0) < 100 || shares.length >= most) continue;
    shares.push(s);
  }
}));
shares.sort((a, b) => codes.indexOf(a) - codes.indexOf(b));
const TFS = ["1h", "15min", "5min", "1min"];
for (const tf of TFS) shares.forEach((symbol, i) => { if (!FEW[tf] || FEW[tf].includes(i)) charts.push({ symbol, tf, next: Date.now(), over: new Map(), held: new Map(), last: new Map(), reads: 0 }); });
console.log(`==== ${clock(Date.now(), 8)} in Japan: ${shares.length} shares, ${charts.length} charts, until ${clock(TO, 8)}`);

while (Date.now() < TO - 5_000) {
  const now = Date.now();
  const due = charts.filter((c) => c.next <= now).sort((a, b) => a.next - b.next).slice(0, 8);
  if (due.length === 0) { await sleep(Math.min(TO - 5_000, ...charts.map((c) => c.next)) - now + 1); continue; }
  await Promise.all(due.map((c) => look(c).catch((e) => { c.next = Date.now() + 20_000; console.log(`not read: ${e instanceof Error ? e.name : "an error"}`); })));
}
await sleep(TO - Date.now());
// every chart once more, whoever does not answer again and again
let left = [...charts];
for (let k = 0; k < 6 && left.length > 0; k++) {
  for (let i = 0; i < left.length; i += 6) await Promise.all(left.slice(i, i + 6).map((c) => look(c, true).catch(() => undefined)));
  left = left.filter((c) => c.last.size === 0);
  if (left.length > 0) await sleep(10_000);
}
console.log(`==== ${clock(Date.now(), 8)} in Japan: all read once more but ${left.length}; ${asked} times asked, ${refused} refused, ${failed} without an answer; this clock ${num(at(skew, 0.5))} s ahead of Yahoo's; a price alone at the end ${points} times, a row off the timeframe's times before the last one ${offGrid} times`);

// a bar's place in the day, by its last moment of trading: around the breaks Yahoo's prices were later than ever
// (that of 11:30 is of one price, the morning's closing one, and its own row comes late)
const PLACES: [string, (last: number, open: number) => boolean][] = [
  ["the one of 11:30", (m, o) => o === m],
  ["those that end 11:01-11:30", (m) => m > 660 && m <= 690],
  ["those that end 15:01-15:30", (m) => m > 900],
  ["the others", () => true],
];
const placeOf = (last: number, open: number) => PLACES.find(([, is]) => is((last - DAY) / MIN, (open - DAY) / MIN))![0];
for (const tf of TFS) {
  const mine = charts.filter((c) => c.tf === tf && c.last.size > 0);
  const all = mine.flatMap((c) => [...c.over].map(([open, o]) => ({ o, open, last: tokyoLast(barEndMs(tf, open)), due: tokyoOver(barEndMs(tf, open)), now: c.last.get(open) ?? null, newest: open === Math.max(...c.last.keys()) })));
  if (all.length === 0) continue;
  console.log(`---- ${tf}: ${mine.length} charts, asked ${num(at(mine.map((c) => c.reads), 0.5))} times in the middle (${num(at(mine.map((c) => c.reads), 0.9))} at the 90th of 100); ${all.length} times a bar was called over, ${new Set(all.map((x) => x.open)).size} bars of the day`);
  for (const by of ["a later price", "the clock", "a point"] as const) for (const [place] of PLACES) {
    const v = all.filter((x) => x.o.by === by && placeOf(x.last, x.open) === place);
    if (v.length === 0) continue;
    const bad = v.filter((x) => x.now === null || !alike(x.o.bar, x.now));
    const after = v.map((x) => (x.o.at - x.last) / MIN);
    const late = v.map((x) => (x.o.at - x.due) / MIN);
    console.log(`   by ${by}, ${place}: ${v.length}; not the whole bar ${bad.length} (its close ${bad.filter((x) => x.now !== null && !same(x.o.bar.close, x.now.close)).length}, its high or low ${bad.filter((x) => x.now !== null && (!same(x.o.bar.high, x.now.high) || !same(x.o.bar.low, x.now.low))).length}, its open ${bad.filter((x) => x.now !== null && !same(x.o.bar.open, x.now.open)).length}, not there at the end ${bad.filter((x) => x.now === null).length}; the closing price put into a bar before the last ${bad.filter((x) => x.newest && x.last < DAY + 930 * MIN).length}); changed after it was called over ${v.filter((x) => x.o.changed !== null).length}; over ${num(at(after, 0.5))} minutes after its last moment of trading in the middle, ${num(at(after, 0.9))} at the 90th of 100; at the first asking ${late.filter((m) => m < 1).length}, within five minutes more ${late.filter((m) => m >= 1 && m < 6).length}, later ${late.filter((m) => m >= 6).length}`);
  }
  // had the wait been shorter: the bars still without a later price so many minutes after, and were they whole then?
  const held = mine.flatMap((c) => [...c.held].flatMap(([open, looks]) => looks.map((l) => ({ ...l, place: placeOf(tokyoLast(barEndMs(tf, open)), open), now: c.last.get(open) ?? null }))));
  for (const [place] of PLACES) {
    const v = held.filter((x) => x.place === place && x.now !== null);
    const by = [...new Set(v.map((x) => x.minute))].sort((a, b) => a - b).map((m) => { const w = v.filter((x) => x.minute === m); return `${m}: ${w.filter((x) => !alike(x.bar, x.now!)).length} of ${w.length}`; });
    if (by.length > 0) console.log(`   no later price yet, minutes after the last moment of trading, not whole then, ${place}: ${by.join("; ")}`);
  }
  const none = mine.flatMap((c) => [...c.last.keys()].filter((open) => mineIs(tf, open) && !c.over.has(open)));
  console.log(`   there at the end and never called over: ${none.length}${none.length ? ` (${[...new Set(none)].sort().map((o) => `${clock(o)} in ${none.filter((x) => x === o).length}`).join(", ")})` : ""}`);
}
console.log("---- how old Yahoo's last price was, minutes, at the 10th of 100 and in the middle, by the time of the day");
console.log(`   ${[...ages].sort(([a], [b]) => a - b).map(([k, v]) => `${clock(DAY + k * MIN)} ${num(at(v, 0.1))}/${num(at(v, 0.5))} (${v.length})`).join("; ")}`);
