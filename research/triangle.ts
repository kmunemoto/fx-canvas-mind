// The owner asked whether a break of the app's automatic trend lines wins: ① (the line from the highest high, or the
// lowest low), ② (the steeper line of the last leg) and ④ (the line from the move's end the other way, dotted while it is
// provisional), the "triangle" of ① and ④, on the 1-hour chart, for the five FX pairs, gold and twelve shares. The lines
// are the chart's own (src/lib/trendGuide.ts, called as the chart calls it on the 120 bars it draws). A line broken at
// the newest closed bar is a signal; its trades are taken both ways (flow and fade), and measured twice: (A) take profit
// and stop at ATR(14) × 1, in R, against three kinds of random entries; (B) the owner's way, take profit, no stop, funds
// unlimited. The rule, the files and every number: research/triangle-spec.md (the authority; this file follows it).
//
//   MODE=synthetic  the worked examples, the hand cases, guides.csv (2,000 made-up windows), then each walk of SEEDS
//                   written as the real files (GMO's, Dukascopy's, Yahoo's) under OUT/walkK, read back through the real
//                   loaders, the look-ahead check, the study written to OUT/walkK (rows.csv, summary.json), and held
//                   byte for byte against the same walk computed in memory. What research/triangle-check.py is run on.
//   MODE=real       GMO's 1-hour files (research/.cache, the last days read again), Dukascopy's hourly gold files and
//                   Yahoo's share files (both fetched by the workflow); the data lines, the stops, the look-ahead check,
//                   OUT/{rows.csv, summary.json}.
//   MODE=null       driftless walks through the same code (NULL_SEEDS, every instrument; EXTRA_SEEDS, the chosen
//                   group's only): walks 1 and 2 written as files under WALKS/walkK with their rows.csv and summary.json;
//                   OUT/null.json (the walks' gaps, their own choice and confirmation, and the call).
//
// The look-ahead check (check 1) runs in every mode before anything is written: on the arrays whole, cut after the bar
// and with every later bar moved, everywhere; and the bars rebuilt from the files' rows before the bar's close wherever
// the bars were read from files (the synthetic walks, the real run, the null walks 1 and 2). The walks kept in memory
// have no files to rebuild from (their bars are the generator's own; check 8 holds such a walk equal to the same walk
// read back from its files).
//   MODE=print      the numbers, from OUT/summary.json, OUT/null.json and OUT_EARLY/summary.json (END a week earlier),
//                   only after every Python step agreed and check 12 held (the workflow's order); every percent to at
//                   most two decimals.
//
// SYNTHETIC, REAL and NULL print the data lines and the checks' outcomes only, never a result number nor the chosen
// variant (MODE=null's extra walks name neither its group nor check 1's count of bars on them, which would tell the
// group apart: the spec's "The run of record"), and nothing here prints a gold or share price, nor a percent to more than two decimals (check 11: a share's percent at full digits
// gives its entry back, so rows.csv and summary.json are not uploaded either): the repository and its Actions logs are
// public. Nothing here changes the chart or an email.

import { TREND_GUIDE, type GuideLine, type TrendGuide, trendGuide } from "../src/lib/trendGuide.ts";
import { pineAtr } from "../supabase/functions/_shared/pine.ts";
import { barFullyClosed, isGoldBreak, isPossiblyClosed } from "../supabase/functions/_shared/market-hours.ts";
import { historyRead } from "../supabase/functions/live-chart/logic.ts";
import { parseYahooChart } from "../supabase/functions/live-chart/stocks.ts";
import { GMO_SYMBOLS, type QuoteCandle } from "../supabase/functions/track-outcomes/quotes.ts";
import { mulberry32 } from "./flowz-lib.ts";
import { coarsen, keysFor, loadTf, quotesOf, walk5, writeWalk } from "./trend-data.ts";
import { type Bars, emptyBars, weekendOutOf } from "./trend-labels.ts";
import { digitsOf, type LoadStats, newLoadStats, type Source } from "./ownerhold-data.ts";
import { barsOf, synthYahoo } from "./stockmacd.ts";
import { DAY, HOUR } from "./lib.ts";

// ---- the constants (research/triangle-spec.md "Instruments and bars") -----------------------------------------------

const env = (k: string, d: string) => Deno.env.get(k) ?? d;
// a study of our own stops with this (its message is ours and names no price); any other error is printed by its name
class Stop extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "Stop";
  }
}
// a constant read wrongly stops the run before anything is read (outside main's catch: printed and exit here)
const stopNow = (msg: string): never => {
  console.log(`STOP: ${msg}`);
  Deno.exit(1);
};
const timeEnv = (k: string, d: string): number => {
  const v = env(k, "") || d;
  const ms = Date.parse(v);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(v) || !Number.isFinite(ms)) stopNow(`${k} "${v}": a time as 2024-01-01T00:00:00Z`);
  return ms;
};
const seedsEnv = (k: string, d: string): number[] => {
  const v = env(k, "") || d;
  const xs = v.split(",").map((x) => Number(x.trim()));
  if (!xs.every((x) => Number.isSafeInteger(x) && x > 0)) stopNow(`${k} "${v}": whole numbers above 0, by commas`);
  return xs;
};
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const MODE = env("MODE", "synthetic");
const LOAD_FROM = timeEnv("LOAD_FROM", "2023-10-01T00:00:00Z");
const START = timeEnv("START", "2024-01-01T00:00:00Z");
const END = timeEnv("END", "2026-12-05T00:00:00Z");
const MID = timeEnv("MID", "2025-06-18T12:00:00Z");
const SHARE_START = timeEnv("SHARE_START", "2025-02-03T00:00:00Z");
const SHARE_MID = timeEnv("SHARE_MID", "2026-01-04T00:00:00Z");
const RULES_SEEN = timeEnv("RULES_SEEN", "2026-10-26T00:00:00Z");
const DRAWS = Number(env("DRAWS", "") || "1000");
if (!(Number.isSafeInteger(DRAWS) && DRAWS >= 1)) stopNow(`DRAWS "${env("DRAWS", "")}": a whole number, at least 1`);
const OUT = env("OUT", "research/out/triangle");
const GMO_DIR = env("GMO_DIR", "research/.cache");
const DUKA_DIR = env("DUKA_DIR", "research/.cache/dukascopy");
const YAHOO_DIR = env("YAHOO_DIR", "research/out/yahoo");
const WALKS = env("WALKS", "research/out/triangle-null");
const OUT_EARLY = env("OUT_EARLY", "research/out/triangle-early");
const SEEDS = seedsEnv("SEEDS", "1,2");
const NULL_SEEDS = seedsEnv("NULL_SEEDS", range(1, 10).join(","));
const EXTRA_SEEDS = seedsEnv("EXTRA_SEEDS", range(11, 39).join(","));
if (!(LOAD_FROM <= START && START < MID && MID < END && LOAD_FROM <= SHARE_START && SHARE_START < SHARE_MID && SHARE_MID < END)) {
  stopNow("LOAD_FROM <= START < MID < END and LOAD_FROM <= SHARE_START < SHARE_MID < END, as times");
}

const SEED_BASE = 20261208;
const MIN_TRADES = 100;
const WINDOW = 120;
const LAST = WINDOW - 1;
const ATR_N = 14;
const FX_TP_PIPS = 10;
const GOLD_TP_USD = 10;
const SHARE_TP_PCT = [0.1, 0.25, 0.5, 1];
// check 1: every judged bar this far apart from the first is held too; (iii)'s generator
const LOOK_EVERY = 97;
const LOOK_SEED = 99;
// guides.csv (check 5 (b))
const GUIDES_SEED = 20261207;
const GUIDES_N = 2000;
// gold's walk starts here: a made-up level far from zero (not a gold price)
const GOLD_WALK_LEVEL = 20000;

type Group = "fx" | "gold" | "shares";
type Unit = "pips" | "usd" | "pct";
const FX = ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"];
const GOLD = "XAU/USD";
const SHARES = ["4063.T", "6861.T", "7974.T", "8035.T", "META", "TSLA", "7203.T", "8306.T", "MSFT", "7267.T", "8058.T", "9983.T"];
const INSTRUMENTS = [...FX, GOLD, ...SHARES];
const groupOf = (ii: number): Group => (ii < 5 ? "fx" : ii === 5 ? "gold" : "shares");
const UNIT_OF: Record<Group, Unit> = { fx: "pips", gold: "usd", shares: "pct" };
const GROUPS: Group[] = ["fx", "gold", "shares"];
// the scopes (zi 0 to 22): the 18 instruments, then fx, gold, shares, tse and us
interface Scope {
  name: string;
  zi: number;
  members: number[];
  group: Group;
}
const SCOPES: Scope[] = [
  ...INSTRUMENTS.map((name, ii) => ({ name, zi: ii, members: [ii], group: groupOf(ii) })),
  { name: "fx", zi: 18, members: range(0, 4), group: "fx" },
  { name: "gold", zi: 19, members: [5], group: "gold" },
  { name: "shares", zi: 20, members: range(6, 17), group: "shares" },
  { name: "tse", zi: 21, members: range(6, 17).filter((ii) => INSTRUMENTS[ii].endsWith(".T")), group: "shares" },
  { name: "us", zi: 22, members: range(6, 17).filter((ii) => !INSTRUMENTS[ii].endsWith(".T")), group: "shares" },
];
const GROUP_ZI: Record<Group, number> = { fx: 18, gold: 19, shares: 20 };

const SETS = ["main", "steep", "counter", "provisional", "triangle", "any"] as const;
type SetName = typeof SETS[number];
const DIRS = ["flow", "fade"] as const;
type Dir = typeof DIRS[number];
const KINDS = ["main", "steep", "counter", "provisional"] as const;
type Kind = typeof KINDS[number];
const BUY = 0;
const SELL = 1;
const SIDE_NAME = ["BUY", "SELL"];
// (A)'s and (B)'s ways out
const TP = 0;
const SL = 1;
const AMB = 2;
const OPEN = 3;
const NONE = 4;
const OUT_NAME = ["tp", "sl", "amb", "open", "none"];

const sizesOf = (g: Group): number[] => (g === "shares" ? SHARE_TP_PCT : g === "fx" ? [FX_TP_PIPS] : [GOLD_TP_USD]);
const sizeKey = (x: number) => `tp${String(x)}`;

// ---- small helpers -----------------------------------------------------------------------------------------------

// times as written in the files: toISOString less ".000"
const isoZ = (ms: number): string => new Date(ms).toISOString().replace(".000Z", "Z");
const isoOrDash = (ms: number): string => (Number.isFinite(ms) ? isoZ(ms) : "-");
// what is being read, for an error that is not ours (check 11: its name, the instrument and the time, never its message)
const where = { sym: "-", t: Number.NaN };

const medianOf = (xs: number[]): number | null => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const h = Math.floor(s.length / 2);
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
// P90: the value at rank (9k + 9) // 10 (1-based) in ascending order
const p90Of = (xs: number[]): number | null => {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((9 * s.length + 9) / 10) - 1];
};
const maxOf = (xs: number[]): number | null => {
  if (xs.length === 0) return null;
  let v = xs[0];
  for (const x of xs) if (x > v) v = x;
  return v;
};
const minOf = (xs: number[]): number | null => {
  if (xs.length === 0) return null;
  let v = xs[0];
  for (const x of xs) if (x < v) v = x;
  return v;
};
const lowerBound = (xs: ArrayLike<number>, v: number): number => {
  let lo = 0;
  let hi = xs.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (xs[m] < v) lo = m + 1;
    else hi = m;
  }
  return lo;
};

// ---- an instrument's bars -----------------------------------------------------------------------------------------

// The chart bars of one instrument, oldest first: t the open (ms), the chart's o h l c (mid, rounded as drawn), the
// bid and ask (a share's both its chart bar), flat (gold's filled hours), and the same prices in whole points (P).
interface Inst {
  sym: string;
  ii: number;
  group: Group;
  // chart decimals and point decimals; 10^dp exactly
  dc: number;
  dp: number;
  scale: number;
  N: number;
  t: Float64Array;
  o: Float64Array;
  h: Float64Array;
  l: Float64Array;
  c: Float64Array;
  bo: Float64Array;
  bh: Float64Array;
  bl: Float64Array;
  bc: Float64Array;
  ao: Float64Array;
  ah: Float64Array;
  al: Float64Array;
  ac: Float64Array;
  flat: Uint8Array;
  // P of the bid and the ask (a share's: of its chart bar)
  pbo: Float64Array;
  pbh: Float64Array;
  pbl: Float64Array;
  pbc: Float64Array;
  pao: Float64Array;
  pah: Float64Array;
  pal: Float64Array;
  pac: Float64Array;
  // gold's counts (XAU/USD only) and a share's moves over 15%
  gold: GoldCounts | null;
  bigMoves: Array<{ t: number; pct: number }> | null;
}
interface GoldCounts {
  rows: number;
  unmatched: number;
  oneSide: number;
  friday: number;
  sunday: number;
  weekday: number;
  fullyClosed: number;
}

const dcOf = (sym: string, ii: number): number => (ii < 5 ? digitsOf(sym) : ii === 5 ? 2 : sym.endsWith(".T") ? 1 : 2);
const dpOf = (sym: string, ii: number): number => (ii === 5 ? 3 : dcOf(sym, ii));

// the arrays of an instrument from its bars; every price in points is Math.round(x × 10^dp)
const instOf = (
  sym: string,
  ii: number,
  a: { t: ArrayLike<number>; o: ArrayLike<number>; h: ArrayLike<number>; l: ArrayLike<number>; c: ArrayLike<number>; bo: ArrayLike<number>; bh: ArrayLike<number>; bl: ArrayLike<number>; bc: ArrayLike<number>; ao: ArrayLike<number>; ah: ArrayLike<number>; al: ArrayLike<number>; ac: ArrayLike<number>; flat: ArrayLike<number> },
  gold: GoldCounts | null,
  bigMoves: Array<{ t: number; pct: number }> | null,
): Inst => {
  const dc = dcOf(sym, ii);
  const dp = dpOf(sym, ii);
  const scale = 10 ** dp;
  const f = (x: ArrayLike<number>) => Float64Array.from(x);
  const p = (x: ArrayLike<number>) => Float64Array.from(x, (v) => Math.round(v * scale));
  return {
    sym, ii, group: groupOf(ii), dc, dp, scale, N: a.t.length,
    t: f(a.t), o: f(a.o), h: f(a.h), l: f(a.l), c: f(a.c),
    bo: f(a.bo), bh: f(a.bh), bl: f(a.bl), bc: f(a.bc), ao: f(a.ao), ah: f(a.ah), al: f(a.al), ac: f(a.ac),
    flat: Uint8Array.from(a.flat),
    pbo: p(a.bo), pbh: p(a.bh), pbl: p(a.bl), pbc: p(a.bc), pao: p(a.ao), pah: p(a.ah), pal: p(a.al), pac: p(a.ac),
    gold, bigMoves,
  };
};

const candleMs = (dt: string) => Date.parse(dt.replace(" ", "T") + "Z");

// FX and gold: the chart's bars are historyRead's mid candles of the quotes, rounded as drawn; the run stops unless
// they are the quotes one for one (the same count and opens). Bid and ask: the quotes' own.
const instFromQuotes = (sym: string, ii: number, qs: QuoteCandle[], flat: ArrayLike<number>, now: number, gold: GoldCounts | null): Inst => {
  const cs = historyRead(sym, "1h", qs, now).candles;
  if (cs.length !== qs.length) throw new Stop(`${sym}: the chart has ${cs.length} bars for ${qs.length} loaded bars`);
  const n = qs.length;
  const t = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    t[k] = Date.parse(qs[k].datetime);
    if (candleMs(cs[k].datetime) !== t[k]) throw new Stop(`${sym} ${isoZ(t[k])}: the chart's bar opens at another time than the loaded bar`);
  }
  const col = <T>(xs: T[], f: (x: T) => number) => Float64Array.from(xs, f);
  return instOf(sym, ii, {
    t,
    o: col(cs, (x) => x.open), h: col(cs, (x) => x.high), l: col(cs, (x) => x.low), c: col(cs, (x) => x.close),
    bo: col(qs, (x) => x.bid.open), bh: col(qs, (x) => x.bid.high), bl: col(qs, (x) => x.bid.low), bc: col(qs, (x) => x.bid.close),
    ao: col(qs, (x) => x.ask.open), ah: col(qs, (x) => x.ask.high), al: col(qs, (x) => x.ask.low), ac: col(qs, (x) => x.ask.close),
    flat,
  }, gold, null);
};

// a share: research/stockmacd.ts barsOf (parseYahooChart, rounded, t < END); bid and ask both its chart bar. The run
// stops on a bar-to-bar close move over 30% (a split or a broken file suspected); moves over 15% are listed.
const instFromShare = (sym: string, ii: number, body: unknown): Inst => {
  const bars = barsOf(sym, body, END);
  const big: Array<{ t: number; pct: number }> = [];
  for (let k = 1; k < bars.length; k++) {
    const mv = bars[k].close / bars[k - 1].close - 1;
    if (Math.abs(mv) > 0.3) throw new Stop(`${sym} ${isoZ(bars[k].t)}: the close moved ${(100 * mv).toFixed(1)}% from the bar before (over 30%: a split or a broken file suspected)`);
    if (Math.abs(mv) > 0.15) big.push({ t: bars[k].t, pct: 100 * mv });
  }
  const o = bars.map((b) => b.open);
  const h = bars.map((b) => b.high);
  const l = bars.map((b) => b.low);
  const c = bars.map((b) => b.close);
  return instOf(sym, ii, { t: bars.map((b) => b.t), o, h, l, c, bo: o, bh: h, bl: l, bc: c, ao: o, ah: h, al: l, ac: c, flat: new Uint8Array(bars.length) }, null, big);
};

// ---- FX: GMO's 1-hour files ---------------------------------------------------------------------------------------

const FX_WEEKEND = weekendOutOf("inside");

// a Bars' quotes (trend-data quotesOf), every bar on both sides
const fxInstOf = (pair: string, ii: number, bars: Bars, now: number) => instFromQuotes(pair, ii, quotesOf(bars), new Uint8Array(bars.n), now, null);

// the walk's (or a rebuild's) hourly bars kept as loadTf keeps them: opened at or after LOAD_FROM, closed by END, not
// wholly inside the weekend closure (the walk has both sides at every time, its ask never under its bid)
const fxKept = (b: Bars): Bars => {
  const idx: number[] = [];
  for (let i = 0; i < b.n; i++) {
    const t = b.t[i];
    if (t >= LOAD_FROM && t + HOUR <= END && !FX_WEEKEND(t, HOUR)) idx.push(i);
  }
  const out = emptyBars(idx.length);
  idx.forEach((i, j) => {
    for (const k of ["t", "bo", "bh", "bl", "bc", "ao", "ah", "al", "ac"] as const) out[k][j] = b[k][i];
    out.key[j] = b.key[i];
  });
  return out;
};

// One pair's day files as text, held in memory (check 1 (iv) rebuilds from them): every key loadTf opens, both sides
interface HeldFile {
  text: string;
  // the same file with no row (every row at or after a cut)
  empty: string;
  body: { data: Array<{ openTime: unknown }> } & Record<string, unknown>;
  minT: number;
  maxT: number;
}
const holdGmo = async (dir: string, pair: string): Promise<Map<string, HeldFile>> => {
  const symbol = GMO_SYMBOLS[pair];
  const held = new Map<string, HeldFile>();
  for (const key of keysFor("1h", LOAD_FROM, END).keys) {
    for (const side of ["bid", "ask"]) {
      const path = `${dir}/${symbol}/1hour/${side}/${key}.json`;
      let text: string;
      try {
        text = await Deno.readTextFile(path);
      } catch {
        continue;
      }
      const body = JSON.parse(text);
      let minT = Infinity;
      let maxT = -Infinity;
      for (const r of Array.isArray(body?.data) ? body.data : []) {
        const t = Number(r?.openTime);
        if (t < minT) minT = t;
        if (t > maxT) maxT = t;
      }
      held.set(path, { text, empty: JSON.stringify({ ...body, data: [] }), body, minT, maxT });
    }
  }
  return held;
};

// loadTf over the held files with every row opening at or after `cut` removed (Infinity: none removed)
const fxLoadHeld = async (dir: string, pair: string, held: Map<string, HeldFile>, cut: number) => {
  const read = (path: string): Promise<string> => {
    const f = held.get(path);
    if (!f) return Promise.reject(new Deno.errors.NotFound("not held"));
    if (f.maxT < cut) return Promise.resolve(f.text);
    if (f.minT >= cut) return Promise.resolve(f.empty);
    return Promise.resolve(JSON.stringify({ ...f.body, data: f.body.data.filter((r) => Number(r.openTime) < cut) }));
  };
  const st = newLoadStats();
  const q = await loadTf({ dir, fetch: false, read }, pair, "1h", LOAD_FROM, END, st, FX_WEEKEND);
  return q.bars;
};

// ---- gold: Dukascopy's hourly files (research/gold.ts readJoined and fillAsTwelve, copied) ---------------------------

type DukaRow = [number, number, number, number, number, number];
// the files of one folder, by name (YYYY-MM.json), read once
interface GoldRaw {
  bid: Map<string, DukaRow[]>;
  ask: Map<string, DukaRow[]>;
}
const monthOf = (ms: number) => new Date(ms).toISOString().slice(0, 7);

// the names YYYY-MM.json with LOAD_FROM's month <= YYYY-MM <= END's month, in name order (every other name ignored);
// each file's rows read whatever its status says
const readGoldRaw = async (dir: string): Promise<GoldRaw> => {
  const lo = monthOf(LOAD_FROM);
  const hi = monthOf(END);
  const side = async (folder: string) => {
    const names: string[] = [];
    try {
      for await (const e of Deno.readDir(`${dir}/XAUUSD/h1/${folder}`)) {
        if (!e.isFile || !/^\d{4}-\d\d\.json$/.test(e.name)) continue;
        const m = e.name.slice(0, 7);
        if (m >= lo && m <= hi) names.push(e.name);
      }
    } catch {
      // none kept
    }
    names.sort();
    const out = new Map<string, DukaRow[]>();
    for (const name of names) {
      where.t = Date.parse(`${name.slice(0, 7)}-01T00:00:00Z`);
      const body = JSON.parse(await Deno.readTextFile(`${dir}/XAUUSD/h1/${folder}/${name}`));
      out.set(name, Array.isArray(body?.rows) ? body.rows : []);
    }
    return out;
  };
  return { bid: await side("BID"), ask: await side("ASK") };
};

// readJoined: a name in one folder only is counted (unmatched) and left out; for each name in both, in name order, the
// ask rows put in a map by time (a later row of the same time replaces an earlier one), each bid row in file order with
// the ask row of its time (then taken out of the map); a bid row with none, and each ask row left, one side only. The
// pairs sorted by time (a stable sort). `cut`: the rows opening at or after it removed first (check 1 (iv)).
const goldJoin = (raw: GoldRaw, cut = Infinity) => {
  let unmatched = 0;
  let oneSide = 0;
  const rows: Array<[DukaRow, DukaRow]> = [];
  for (const name of raw.bid.keys()) if (!raw.ask.has(name)) unmatched++;
  for (const name of raw.ask.keys()) if (!raw.bid.has(name)) unmatched++;
  for (const [name, b0] of raw.bid) {
    const a0 = raw.ask.get(name);
    if (!a0) continue;
    const b = b0.filter((r) => r[0] < cut);
    const a = a0.filter((r) => r[0] < cut);
    const am = new Map(a.map((r) => [r[0], r]));
    for (const r of b) {
      const x = am.get(r[0]);
      if (x) {
        rows.push([r, x]);
        am.delete(r[0]);
      } else oneSide++;
    }
    oneSide += am.size;
  }
  rows.sort((p, q) => p[0][0] - q[0][0]);
  return { rows, unmatched, oneSide };
};

// the kept rows (t >= LOAD_FROM, t + 1 hour <= END), the fill (fillAsTwelve, FILL=twelve), the weekend (each bar for
// which barFullyClosed(t, 1 hour) holds removed), then the chart's bars (historyRead at `now`)
const goldInstOf = (pairs: Array<[DukaRow, DukaRow]>, unmatched: number, oneSide: number, now: number): Inst => {
  const kept = pairs.filter(([b]) => b[0] >= LOAD_FROM && b[0] + HOUR <= END);
  const counts: GoldCounts = { rows: kept.length, unmatched, oneSide, friday: 0, sunday: 0, weekday: 0, fullyClosed: 0 };
  // the bars after the fill: [t, source row, flat]
  const at: Array<[number, number, number]> = [];
  for (let i = 0; i < kept.length; i++) {
    at.push([kept[i][0][0], i, 0]);
    if (i + 1 >= kept.length) break;
    const a = kept[i][0][0];
    const b = kept[i + 1][0][0];
    if (b - a <= HOUR) continue;
    if (b - a > DAY) {
      if (new Date(a).getUTCDay() === 5) {
        for (let h = a + HOUR; h <= Math.floor(a / DAY) * DAY + 21 * HOUR && h < b; h += HOUR) {
          at.push([h, i, 1]);
          counts.friday++;
        }
      }
      if (new Date(b).getUTCDay() === 0) {
        for (let h = Math.max(Math.floor(b / DAY) * DAY + 17 * HOUR, a + HOUR); h < b; h += HOUR) {
          at.push([h, i, 1]);
          counts.sunday++;
        }
      }
    } else if (b - a <= 3 * HOUR) {
      for (let h = a + HOUR; h < b; h += HOUR) {
        at.push([h, i, 1]);
        counts.weekday++;
      }
    }
  }
  const qs: QuoteCandle[] = [];
  const flat: number[] = [];
  for (const [t, i, f] of at) {
    if (barFullyClosed(t, HOUR)) {
      counts.fullyClosed++;
      continue;
    }
    const [b, a] = kept[i];
    const datetime = new Date(t).toISOString();
    const bid = f ? { datetime, open: b[4], high: b[4], low: b[4], close: b[4] } : { datetime, open: b[1], high: b[2], low: b[3], close: b[4] };
    const ask = f ? { datetime, open: a[4], high: a[4], low: a[4], close: a[4] } : { datetime, open: a[1], high: a[2], low: a[3], close: a[4] };
    qs.push({ datetime, bid, ask });
    flat.push(f);
  }
  return instFromQuotes(GOLD, 5, qs, flat, now, counts);
};

// ---- shares: Yahoo's answer -----------------------------------------------------------------------------------------

// the points with ms >= cut removed from timestamp and every array of indicators.quote[0] (meta unchanged)
const shareCut = (body: unknown, cut: number): unknown => {
  const b = structuredClone(body) as { chart: { result: Array<{ timestamp: number[]; indicators: { quote: Array<Record<string, unknown[]>> } }> } };
  const r = b.chart.result[0];
  const keep = r.timestamp.map((s) => s * 1000 < cut);
  r.timestamp = r.timestamp.filter((_, i) => keep[i]);
  const q = r.indicators.quote[0];
  for (const k of Object.keys(q)) if (Array.isArray(q[k])) q[k] = q[k].filter((_, i) => keep[i]);
  return b;
};

// ---- the walks (research/triangle-spec.md "The walks") ----------------------------------------------------------------

interface Raw {
  // FX: each pair's 1-hour bars (the walk's, or none for real files)
  fx: Bars[];
  gold: GoldRaw;
  shares: unknown[];
}

// FX: trend-data walk5 (no drift) made 1-hour; gold: a walk of its own; shares: stockmacd synthYahoo
const goldWalk = (w: number): GoldRaw => {
  const rnd = mulberry32(w * 7919 + 31);
  const bid = new Map<string, DukaRow[]>();
  const ask = new Map<string, DukaRow[]>();
  for (let m = monthOf(LOAD_FROM); m <= monthOf(END);) {
    bid.set(`${m}.json`, []);
    ask.set(`${m}.json`, []);
    const [y, mo] = m.split("-").map(Number);
    m = monthOf(Date.UTC(y, mo, 1));
  }
  const r3 = (v: number) => Number(v.toFixed(3));
  let x = GOLD_WALK_LEVEL;
  for (let t = Math.ceil(LOAD_FROM / HOUR) * HOUR; t + HOUR <= END; t += HOUR) {
    if (isPossiblyClosed(t) || isPossiblyClosed(t + HOUR - 1) || isGoldBreak(t)) continue;
    const o = x;
    let hi = x;
    let lo = x;
    for (let s = 0; s < 60; s++) {
      x += (rnd() - 0.5) * 4.5;
      if (x > hi) hi = x;
      if (x < lo) lo = x;
    }
    const b: DukaRow = [t, r3(o - 0.15), r3(hi - 0.15), r3(lo - 0.15), r3(x - 0.15), 1];
    const a: DukaRow = [t, r3(o + 0.15), r3(hi + 0.15), r3(lo + 0.15), r3(x + 0.15), 1];
    if (b[3] <= 0) throw new Stop(`gold walk seed ${w}: a bid low reached 0`);
    const name = `${monthOf(t)}.json`;
    bid.get(name)!.push(b);
    ask.get(name)!.push(a);
  }
  return { bid, ask };
};

const walkRaw = (w: number, members: number[] = range(0, 17)): Raw => ({
  fx: FX.map((pair, pi) => (members.includes(pi) ? coarsen(walk5(pair, pi, { seed: w }, LOAD_FROM, END), "1h") : emptyBars(0))),
  gold: members.includes(5) ? goldWalk(w) : { bid: new Map(), ask: new Map() },
  shares: SHARES.map((sym, k) => (members.includes(6 + k) ? synthYahoo(sym, 1000 * w + k, 1100, END) : null)),
});

// the walk written as the real files: GMO's (writeWalk, its other timeframes empty), dukascopy.py's, Yahoo's
const writeRaw = async (dir: string, raw: Raw) => {
  for (let pi = 0; pi < FX.length; pi++) {
    await writeWalk(`${dir}/gmo`, FX[pi], { "5min": emptyBars(0), "15min": emptyBars(0), "1h": raw.fx[pi], "4h": emptyBars(0) }, LOAD_FROM, END);
  }
  for (const [folder, files] of [["BID", raw.gold.bid], ["ASK", raw.gold.ask]] as const) {
    await Deno.mkdir(`${dir}/duka/XAUUSD/h1/${folder}`, { recursive: true });
    for (const [name, rows] of files) await Deno.writeTextFile(`${dir}/duka/XAUUSD/h1/${folder}/${name}`, JSON.stringify({ status: 200, dropped: 0, rows }));
  }
  await Deno.mkdir(`${dir}/yahoo`, { recursive: true });
  for (let k = 0; k < SHARES.length; k++) await Deno.writeTextFile(`${dir}/yahoo/${SHARES[k]}.json`, JSON.stringify(raw.shares[k]));
};

// The instruments of a run, and (read from files) how each is rebuilt from its raw input (check 1)
interface Loaded {
  insts: Array<Inst | null>;
  // check 1 (iv): the bars rebuilt from the raw rows read from the files, with every row or point at or after `cut`
  // removed (null: a walk in memory, which has no files: its bars are the generator's own, and check 8 holds the walk
  // in memory equal to the same walk read back from its files)
  rebuild: Array<((cut: number) => Promise<Inst>) | null>;
}

const inMemory = (raw: Raw, members: number[] = range(0, 17)): Loaded => {
  const insts: Array<Inst | null> = INSTRUMENTS.map(() => null);
  for (const ii of members) {
    const sym = INSTRUMENTS[ii];
    where.sym = sym;
    if (ii < 5) insts[ii] = fxInstOf(sym, ii, fxKept(raw.fx[ii]), END);
    else if (ii === 5) {
      // both sides at every hour: the pairs as the join would make them
      const pairs: Array<[DukaRow, DukaRow]> = [];
      for (const [name, b] of raw.gold.bid) {
        const a = raw.gold.ask.get(name)!;
        b.forEach((r, k) => pairs.push([r, a[k]]));
      }
      insts[ii] = goldInstOf(pairs, 0, 0, END);
    } else insts[ii] = instFromShare(sym, ii, raw.shares[ii - 6]);
  }
  return { insts, rebuild: INSTRUMENTS.map(() => null) };
};

// The instruments read from the files through the real loaders: GMO's day files (loadTf; src.fetch reads the last days
// again from GMO), Dukascopy's (readJoined copied), Yahoo's (barsOf). The data lines of check 10 are collected.
interface DataLines {
  lines: string[];
}
const fromFiles = async (gmo: Source, dukaDir: string, yahooDir: string, data: DataLines, real: boolean, members: number[] = range(0, 17)): Promise<Loaded> => {
  const insts: Array<Inst | null> = INSTRUMENTS.map(() => null);
  const rebuild: Loaded["rebuild"] = INSTRUMENTS.map(() => null);
  for (const ii of members.filter((x) => x < 5)) {
    const pair = INSTRUMENTS[ii];
    where.sym = pair;
    where.t = Number.NaN;
    const st: LoadStats = newLoadStats();
    const q = await loadTf(gmo, pair, "1h", LOAD_FROM, END, st, FX_WEEKEND);
    data.lines.push(`${pair}: GMO 1-hour files read ${st.files} (from GMO ${st.requests}, kept ${st.cached}, kept but read again ${st.partial}), failed ${st.failed}${st.failedExamples.length ? ` (${st.failedExamples.join("; ")})` : ""}; rows on one side ${q.diag.oneSide}, crossed ${q.diag.crossed}, repeated ${q.diag.repeated}; bars ${q.bars.n} (${q.bars.n ? `${isoZ(q.bars.t[0])} .. ${isoZ(q.bars.t[q.bars.n - 1])}` : "-"})`);
    if (st.failed) throw new Stop(`${pair}: ${st.failed} GMO files could not be read`);
    // the hours between consecutive bars longer than 1 hour, outside the weekend
    let gaps = 0;
    let hours = 0;
    const ex: string[] = [];
    for (let i = 0; i + 1 < q.bars.n; i++) {
      let miss = 0;
      for (let h = q.bars.t[i] + HOUR; h < q.bars.t[i + 1]; h += HOUR) if (!FX_WEEKEND(h, HOUR)) miss++;
      if (miss > 0) {
        gaps++;
        hours += miss;
        if (ex.length < 10) ex.push(`${isoZ(q.bars.t[i])}..${isoZ(q.bars.t[i + 1])} (${miss} h)`);
      }
    }
    data.lines.push(`${pair}: gaps between bars outside the weekend ${gaps}, ${hours} hours missing${ex.length ? `: ${ex.join(", ")}` : ""}`);
    insts[ii] = fxInstOf(pair, ii, q.bars, END);
    const held = await holdGmo(gmo.dir, pair);
    rebuild[ii] = async (cut) => fxInstOf(pair, ii, await fxLoadHeld(gmo.dir, pair, held, cut), cut);
  }
  if (members.includes(5)) {
    where.sym = GOLD;
    const raw = await readGoldRaw(dukaDir);
    const j = goldJoin(raw);
    const inst = goldInstOf(j.rows, j.unmatched, j.oneSide, END);
    const g = inst.gold!;
    const perMonth = new Map<string, number>();
    for (const [b] of j.rows) if (b[0] >= LOAD_FROM && b[0] + HOUR <= END) perMonth.set(monthOf(b[0]), (perMonth.get(monthOf(b[0])) ?? 0) + 1);
    data.lines.push(`XAU/USD: Dukascopy hourly files BID ${raw.bid.size} ASK ${raw.ask.size}, unmatched ${g.unmatched}, rows on one side ${g.oneSide}; rows kept ${g.rows}; filled hours friday ${g.friday} sunday ${g.sunday} weekday ${g.weekday}; bars wholly closed removed ${g.fullyClosed}; bars ${inst.N}, flat ${inst.flat.reduce((s, v) => s + v, 0)} (${inst.N ? `${isoZ(inst.t[0])} .. ${isoZ(inst.t[inst.N - 1])}` : "-"})`);
    data.lines.push(`XAU/USD: rows a month ${[...perMonth].map(([m, k]) => `${m} ${k}`).join(", ")}`);
    if (real) {
      // a month from LOAD_FROM's to the month before END's with no row after the join stops the run
      const [ey, em] = monthOf(END).split("-").map(Number);
      for (let m = monthOf(LOAD_FROM); m < monthOf(Date.UTC(ey, em - 1, 1));) {
        if (!perMonth.has(m)) throw new Stop(`XAU/USD: no hourly row in ${m} after the join`);
        const [y, mo] = m.split("-").map(Number);
        m = monthOf(Date.UTC(y, mo, 1));
      }
    }
    insts[5] = inst;
    rebuild[5] = (cut) => {
      const jc = goldJoin(raw, cut);
      return Promise.resolve(goldInstOf(jc.rows, jc.unmatched, jc.oneSide, cut));
    };
  }
  for (const ii of members.filter((x) => x >= 6)) {
    const sym = INSTRUMENTS[ii];
    where.sym = sym;
    where.t = Number.NaN;
    const body = JSON.parse(await Deno.readTextFile(`${yahooDir}/${sym}.json`));
    if (real) {
      const ts = body?.chart?.result?.[0]?.timestamp;
      if (!Array.isArray(ts) || ts.length < 1000) throw new Stop(`${sym}: Yahoo's file holds ${Array.isArray(ts) ? ts.length : 0} timestamps (at least 1,000 wanted)`);
      const all = parseYahooChart(sym, body, "1h", END)?.bars ?? [];
      const lastT = all.length ? candleMs(all[all.length - 1].datetime) : Number.NaN;
      if (!(lastT >= END)) throw new Stop(`${sym}: the file's last bar opens at ${isoOrDash(lastT)}, before END (a point joined at the file's end could join a judged bar)`);
    }
    const inst = instFromShare(sym, ii, body);
    data.lines.push(`${sym}: bars ${inst.N} (${inst.N ? `${isoZ(inst.t[0])} .. ${isoZ(inst.t[inst.N - 1])}` : "-"}), moves over 15% ${inst.bigMoves!.length}${inst.bigMoves!.length ? `: ${inst.bigMoves!.map((m) => `${isoZ(m.t)} ${m.pct.toFixed(1)}%`).join(", ")}` : ""}`);
    insts[ii] = inst;
    rebuild[ii] = (cut) => Promise.resolve(instFromShare(sym, ii, shareCut(body, cut)));
  }
  return { insts, rebuild };
};

// ---- the lines at a bar's close (research/triangle-spec.md "The lines at a bar's close") ------------------------------

type Win = Array<{ high: number; low: number; close: number }>;
// the window W(n): an array of its own of the 120 chart bars n − 119 to n
const windowOf = (h: ArrayLike<number>, l: ArrayLike<number>, c: ArrayLike<number>, n: number): Win => {
  const w: Win = new Array(WINDOW);
  for (let k = 0; k < WINDOW; k++) w[k] = { high: h[n - LAST + k], low: l[n - LAST + k], close: c[n - LAST + k] };
  return w;
};
// G(n): the chart's call in its default view, and ATR(n) at index 119 (pineAtr on the window)
const guideOf = (w: Win): TrendGuide => {
  const g = trendGuide(w, 0, LAST, TREND_GUIDE);
  if (!g) throw new Stop("a window of 120 bars gave no guide");
  return g;
};
const atrOf = (w: Win): number => {
  const a = pineAtr(w, ATR_N)[LAST];
  if (a === null) throw new Stop("a window of 120 bars gave no ATR");
  return a;
};
const lineOf = (g: TrendGuide, k: Kind): GuideLine | null => g[k];
// a line's flow side: a close above a falling line BUY, below a rising one SELL; on a down move ① ② fall, ④ rises
const flowSideOf = (k: Kind, move: "down" | "up"): number => ((k === "main" || k === "steep") === (move === "down") ? BUY : SELL);

// the masks of a guide: lines drawn and lines broken at the newest bar (bit 1 main, 2 steep, 4 counter, 8 provisional)
const masksOf = (g: TrendGuide) => {
  let has = 0;
  let broke = 0;
  KINDS.forEach((k, i) => {
    const ln = lineOf(g, k);
    if (ln) has |= 1 << i;
    if (ln && ln.brokenAt === LAST) broke |= 1 << i;
  });
  return { has, broke, tri: g.main !== null && (g.counter !== null || g.provisional !== null) };
};

// the sets in which each side is a flow or a fade trade at a bar (bit si of the six sets), from its broken lines
const setMasksOf = (broke: number, tri: boolean, move: "down" | "up") => {
  const flow = [0, 0];
  const fade = [0, 0];
  const flowSides = new Set<number>();
  KINDS.forEach((k, i) => {
    if (!(broke & (1 << i))) return;
    const fs = flowSideOf(k, move);
    flowSides.add(fs);
    flow[fs] |= 1 << i;
    fade[1 - fs] |= 1 << i;
  });
  for (const fs of flowSides) {
    for (const si of tri ? [4, 5] : [5]) {
      flow[fs] |= 1 << si;
      fade[1 - fs] |= 1 << si;
    }
  }
  return { flow, fade, flowSides: flowSides.size };
};

// ---- the study of one instrument ---------------------------------------------------------------------------------

// the results of each trade (index q × 2 + side over the judged bars) at one entry (the close or the next open)
interface Results {
  out: Uint8Array;
  rW: Float64Array;
  rB: Float64Array;
  bars: Int32Array;
  gap: Uint8Array;
  // the cut follow (half 1 at the close; NaN elsewhere)
  cut: Float64Array;
  E: Float64Array;
  // (B), one array a size
  bOut: Uint8Array[];
  bPl: Float64Array[];
  bMae: Float64Array[];
  bBars: Int32Array[];
  bHours: Float64Array[];
}
const newResults = (k: number, sizes: number): Results => ({
  out: new Uint8Array(k).fill(NONE),
  rW: new Float64Array(k).fill(Number.NaN),
  rB: new Float64Array(k).fill(Number.NaN),
  bars: new Int32Array(k),
  gap: new Uint8Array(k),
  cut: new Float64Array(k).fill(Number.NaN),
  E: new Float64Array(k).fill(Number.NaN),
  bOut: Array.from({ length: sizes }, () => new Uint8Array(k).fill(NONE)),
  bPl: Array.from({ length: sizes }, () => new Float64Array(k).fill(Number.NaN)),
  bMae: Array.from({ length: sizes }, () => new Float64Array(k).fill(Number.NaN)),
  bBars: Array.from({ length: sizes }, () => new Int32Array(k)),
  bHours: Array.from({ length: sizes }, () => new Float64Array(k).fill(Number.NaN)),
});

interface Study {
  I: Inst;
  start: number;
  mid: number;
  sizes: number[];
  // the bars: closing before the start, short (n < 119), gold's flat hours skipped; the first judged bar; L1
  before: number;
  short: number;
  flatSkipped: number;
  n0: number;
  L1: number;
  // the judged bars (index q)
  Q: number;
  n: Int32Array;
  half: Uint8Array;
  pre: Uint8Array;
  shut: Uint8Array;
  cls: Int32Array;
  m: Int32Array;
  ap: Float64Array;
  atrU: Float64Array;
  aCost: Float64Array;
  xCost: Float64Array;
  move: Uint8Array;
  has: Uint8Array;
  broke: Uint8Array;
  tri: Uint8Array;
  // the sets each side is a flow or fade trade in (index q × 2 + side), and the signal bars (q) in time
  flowIn: Uint8Array;
  fadeIn: Uint8Array;
  bothSides: Uint8Array;
  sigQ: number[];
  A: Results;
  X: Results;
  // each set and direction's trades (codes q × 2 + side) in rows.csv's order
  lists: number[][][];
  // overlapped (at the close and at the next open) and sameHour, aligned with lists (sameHour filled by the summary)
  overA: Uint8Array[][];
  overX: Uint8Array[][];
  same: Uint8Array[][];
}

const unitOf = (g: Group, x: number, E: number): number => (g === "fx" ? x / 10 : g === "gold" ? x / 1000 : (100 * x) / E);

// (A): the trade in at E (points) on `side`, followed from bar j0 (n + 1 at the close, m at the next open) through N − 1
const followA = (I: Inst, n: number, j0: number, side: number, E: number, Ap: number, next: boolean) => {
  const { N } = I;
  for (let j = j0; j < N; j++) {
    const up = side === BUY ? I.pbh[j] - E >= Ap : E - I.pal[j] >= Ap;
    const dn = side === BUY ? E - I.pbl[j] >= Ap : I.pah[j] - E >= Ap;
    if (!up && !dn) continue;
    const out = up && dn ? AMB : up ? TP : SL;
    let gap = 0;
    // at the next open's own bar no gap is counted (its open is the entry)
    if (!(next && j === j0)) {
      const tpGap = side === BUY ? I.pbo[j] - E >= Ap : E - I.pao[j] >= Ap;
      const slGap = side === BUY ? E - I.pbo[j] >= Ap : I.pao[j] - E >= Ap;
      gap = (out === TP ? tpGap : out === SL ? slGap : tpGap || slGap) ? 1 : 0;
    }
    return { out, rW: out === TP ? 1 : -1, rB: out === SL ? -1 : 1, bars: j - n, gap };
  }
  const r = side === BUY ? (I.pbc[N - 1] - E) / Ap : (E - I.pac[N - 1]) / Ap;
  return { out: OPEN, rW: r, rB: r, bars: N - 1 - n, gap: 0 };
};

// the cut follow (half 1, for the choice only): the trade followed only through L1; its rWorst when it went out at or
// before L1 (not open), otherwise open at L1's close on its side
const cutOf = (I: Inst, n: number, side: number, E: number, Ap: number, a: { out: number; rW: number; bars: number }, L1: number): number =>
  a.out !== OPEN && n + a.bars <= L1 ? a.rW : side === BUY ? (I.pbc[L1] - E) / Ap : (E - I.pac[L1]) / Ap;

// (B): take profit, no stop; in each bar the worst first, then the target
const followB = (I: Inst, n: number, j0: number, side: number, E: number, x: number) => {
  const { N, group } = I;
  const target = group === "fx" ? (side === BUY ? E + 100 : E - 100) : group === "gold" ? (side === BUY ? E + 10000 : E - 10000) : side === BUY ? E * (1 + x / 100) : E * (1 - x / 100);
  let worst = 0;
  for (let j = j0; j < N; j++) {
    const adv = side === BUY ? E - I.pbl[j] : I.pah[j] - E;
    if (adv > worst) worst = adv;
    if (side === BUY ? I.pbh[j] >= target : I.pal[j] <= target) {
      return { out: TP, pl: group === "shares" ? x : group === "fx" ? FX_TP_PIPS : GOLD_TP_USD, mae: unitOf(group, worst, E), bars: j - n, hours: (I.t[j] - I.t[n]) / HOUR };
    }
  }
  const pl = unitOf(group, side === BUY ? I.pbc[N - 1] - E : E - I.pac[N - 1], E);
  return { out: OPEN, pl, mae: unitOf(group, worst, E), bars: N - 1 - n, hours: (I.t[N - 1] - I.t[n]) / HOUR };
};

// the first bar after n with flat 0 (-1: none)
const nextOf = (I: Inst, n: number): number => {
  for (let j = n + 1; j < I.N; j++) if (!I.flat[j]) return j;
  return -1;
};
// the entry's label (it reads the next bar's time: it describes the trade and is not part of the signal): shut when
// the first bar after n with flat 0 (m) opens more than 1 hour after t[n], or there is none, or n is a .T share's bar
// opening at 02:00 UTC (11:00 JST: it ends at 11:30 for the lunch break, and Yahoo stamps the next bar 03:00 UTC though
// it opens at 12:30, so the time test alone would call it live); live otherwise
const TSE_BEFORE_LUNCH = 2 * HOUR;
const shutOf = (I: Inst, n: number, m: number): boolean =>
  m < 0 || I.t[m] - I.t[n] > HOUR || (I.group === "shares" && I.sym.endsWith(".T") && I.t[n] % DAY === TSE_BEFORE_LUNCH);
// the hour class: FX and gold the UTC hour of the open; a share its place in its session (its bars before it that day)
const clsOf = (I: Inst, t: ArrayLike<number>, n: number): number => {
  if (I.group !== "shares") return Math.floor((t[n] % DAY) / HOUR);
  const day = Math.floor(t[n] / DAY);
  let k = 0;
  for (let j = n - 1; j >= 0 && Math.floor(t[j] / DAY) === day; j--) k++;
  return k;
};

const studyOf = (I: Inst): Study => {
  const start = I.group === "shares" ? SHARE_START : START;
  const mid = I.group === "shares" ? SHARE_MID : MID;
  const sizes = sizesOf(I.group);
  let before = 0;
  let short = 0;
  let flatSkipped = 0;
  const js: number[] = [];
  for (let n = 0; n < I.N; n++) {
    const T = I.t[n] + HOUR;
    if (T < start) before++;
    else if (n < LAST) short++;
    else if (I.flat[n]) flatSkipped++;
    else js.push(n);
  }
  let L1 = -1;
  for (let n = 0; n < I.N; n++) if (I.t[n] + HOUR < mid) L1 = n;
  const Q = js.length;
  const K = 2 * Q;
  const s: Study = {
    I, start, mid, sizes, before, short, flatSkipped, n0: Q ? js[0] : -1, L1, Q,
    n: Int32Array.from(js), half: new Uint8Array(Q), pre: new Uint8Array(Q), shut: new Uint8Array(Q), cls: new Int32Array(Q), m: new Int32Array(Q),
    ap: new Float64Array(Q), atrU: new Float64Array(Q), aCost: new Float64Array(Q), xCost: new Float64Array(Q).fill(Number.NaN),
    move: new Uint8Array(Q), has: new Uint8Array(Q), broke: new Uint8Array(Q), tri: new Uint8Array(Q),
    flowIn: new Uint8Array(K), fadeIn: new Uint8Array(K), bothSides: new Uint8Array(Q), sigQ: [],
    A: newResults(K, sizes.length), X: newResults(K, sizes.length),
    lists: SETS.map(() => DIRS.map(() => [])), overA: [], overX: [], same: [],
  };
  for (let q = 0; q < Q; q++) {
    const n = js[q];
    where.sym = I.sym;
    where.t = I.t[n];
    const T = I.t[n] + HOUR;
    s.half[q] = T < mid ? 1 : 2;
    s.pre[q] = T < RULES_SEEN ? 1 : 0;
    const w = windowOf(I.h, I.l, I.c, n);
    const g = guideOf(w);
    const Ap = atrOf(w) * I.scale;
    if (!(Ap > 0)) throw new Stop(`${I.sym} ${isoZ(I.t[n])}: ATR(14) is not above 0 on a judged bar`);
    s.ap[q] = Ap;
    s.move[q] = g.dir === "up" ? 1 : 0;
    const mk = masksOf(g);
    s.has[q] = mk.has;
    s.broke[q] = mk.broke;
    s.tri[q] = mk.tri ? 1 : 0;
    const m = nextOf(I, n);
    s.m[q] = m;
    s.shut[q] = shutOf(I, n, m) ? 1 : 0;
    s.cls[q] = clsOf(I, I.t, n);
    const share = I.group === "shares";
    const Eb = share ? Math.round(I.c[n] * I.scale) : I.pac[n];
    const Es = share ? Math.round(I.c[n] * I.scale) : I.pbc[n];
    s.aCost[q] = (I.pac[n] - I.pbc[n]) / Ap;
    s.atrU[q] = unitOf(I.group, Ap, Eb);
    if (m >= 0) s.xCost[q] = (I.pao[m] - I.pbo[m]) / Ap;
    if (mk.broke) {
      const sm = setMasksOf(mk.broke, mk.tri, g.dir);
      for (const side of [BUY, SELL]) {
        s.flowIn[2 * q + side] = sm.flow[side];
        s.fadeIn[2 * q + side] = sm.fade[side];
      }
      s.bothSides[q] = sm.flowSides > 1 ? 1 : 0;
      s.sigQ.push(q);
    }
    // the trades at this bar, both sides: at the close and at the next open
    for (const side of [BUY, SELL]) {
      const k = 2 * q + side;
      const E = side === BUY ? Eb : Es;
      const a = followA(I, n, n + 1, side, E, Ap, false);
      s.A.out[k] = a.out;
      s.A.rW[k] = a.rW;
      s.A.rB[k] = a.rB;
      s.A.bars[k] = a.bars;
      s.A.gap[k] = a.gap;
      s.A.E[k] = E;
      if (s.half[q] === 1) s.A.cut[k] = cutOf(I, n, side, E, Ap, a, L1);
      sizes.forEach((x, z) => {
        const b = followB(I, n, n + 1, side, E, x);
        s.A.bOut[z][k] = b.out;
        s.A.bPl[z][k] = b.pl;
        s.A.bMae[z][k] = b.mae;
        s.A.bBars[z][k] = b.bars;
        s.A.bHours[z][k] = b.hours;
      });
      if (m >= 0) {
        const Ex = share ? I.pbo[m] : side === BUY ? I.pao[m] : I.pbo[m];
        const xa = followA(I, n, m, side, Ex, Ap, true);
        s.X.out[k] = xa.out;
        s.X.rW[k] = xa.rW;
        s.X.rB[k] = xa.rB;
        s.X.bars[k] = xa.bars;
        s.X.gap[k] = xa.gap;
        s.X.E[k] = Ex;
        sizes.forEach((x, z) => {
          const b = followB(I, n, m, side, Ex, x);
          s.X.bOut[z][k] = b.out;
          s.X.bPl[z][k] = b.pl;
          s.X.bMae[z][k] = b.mae;
          s.X.bBars[z][k] = b.bars;
          s.X.bHours[z][k] = b.hours;
        });
      }
    }
  }
  // each set and direction's trades in rows.csv's order (by bar, the BUY before the SELL), and overlapped
  for (const q of s.sigQ) {
    for (const side of [BUY, SELL]) {
      const k = 2 * q + side;
      for (let si = 0; si < SETS.length; si++) {
        if (s.flowIn[k] & (1 << si)) s.lists[si][0].push(k);
        if (s.fadeIn[k] & (1 << si)) s.lists[si][1].push(k);
      }
    }
  }
  const overOf = (R: Results, list: number[], next: boolean): Uint8Array => {
    const f = new Uint8Array(list.length);
    const maxEnd = [-Infinity, -Infinity];
    list.forEach((k, i) => {
      const q = k >> 1;
      const side = k & 1;
      if (next && s.m[q] < 0) return;
      const n = s.n[q];
      if (maxEnd[side] > n) f[i] = 1;
      const end = R.out[k] === OPEN ? Infinity : n + R.bars[k];
      if (end > maxEnd[side]) maxEnd[side] = end;
    });
    return f;
  };
  s.overA = s.lists.map((ds) => ds.map((list) => overOf(s.A, list, false)));
  s.overX = s.lists.map((ds) => ds.map((list) => overOf(s.X, list, true)));
  s.same = s.lists.map((ds) => ds.map((list) => new Uint8Array(list.length)));
  return s;
};

// sameHour: a trade for which another instrument of the same group has a trade of the same set, direction and side
// with the same T0
const markSameHour = (studies: Array<Study | null>) => {
  for (const g of GROUPS) {
    const sts = studies.filter((s): s is Study => s !== null && s.I.group === g);
    for (let si = 0; si < SETS.length; si++) {
      for (let di = 0; di < 2; di++) {
        const count = new Map<string, number>();
        for (const s of sts) for (const k of s.lists[si][di]) {
          const key = `${k & 1}|${s.I.t[s.n[k >> 1]]}`;
          count.set(key, (count.get(key) ?? 0) + 1);
        }
        for (const s of sts) s.lists[si][di].forEach((k, i) => {
          s.same[si][di][i] = (count.get(`${k & 1}|${s.I.t[s.n[k >> 1]]}`) ?? 0) > 1 ? 1 : 0;
        });
      }
    }
  }
};

// ---- rows.csv -------------------------------------------------------------------------------------------------------

const HEADER = "sym,group,openAt,T0,half,move,has,broke,tri,side,flowIn,fadeIn,entry,cls,atr,aCost,aOut,aRWorst,aRBest,aBars,aGap,aCut,size,bOut,bPl,bMae,bBars,bHours,xCost,xOut,xRWorst,xRBest,xBars,xGap,xbOut,xbPl,xbMae,xbBars,xbHours";
const kindsJoined = (mask: number) => KINDS.filter((_, i) => mask & (1 << i)).join("+");
const setsJoined = (mask: number) => SETS.filter((_, i) => mask & (1 << i)).join("+");
const num = (v: number) => (Number.isNaN(v) ? "" : String(v));

const rowsOf = (studies: Array<Study | null>): string => {
  const out: string[] = [HEADER];
  for (const s of studies) {
    if (!s) continue;
    const I = s.I;
    for (const q of s.sigQ) {
      const n = s.n[q];
      for (const side of [BUY, SELL]) {
        const k = 2 * q + side;
        const hasNext = s.m[q] >= 0;
        const head = [I.sym, I.group, isoZ(I.t[n]), isoZ(I.t[n] + HOUR), String(s.half[q]), s.move[q] ? "up" : "down", kindsJoined(s.has[q]), kindsJoined(s.broke[q]), String(s.tri[q]), SIDE_NAME[side], setsJoined(s.flowIn[k]), setsJoined(s.fadeIn[k]), s.shut[q] ? "shut" : "live", String(s.cls[q]), String(s.atrU[q]), String(s.aCost[q]), OUT_NAME[s.A.out[k]], String(s.A.rW[k]), String(s.A.rB[k]), String(s.A.bars[k]), String(s.A.gap[k]), num(s.A.cut[k])];
        const xa = hasNext ? [String(s.xCost[q]), OUT_NAME[s.X.out[k]], String(s.X.rW[k]), String(s.X.rB[k]), String(s.X.bars[k]), String(s.X.gap[k])] : ["", "none", "", "", "", ""];
        s.sizes.forEach((x, z) => {
          const b = [String(x), OUT_NAME[s.A.bOut[z][k]], String(s.A.bPl[z][k]), String(s.A.bMae[z][k]), String(s.A.bBars[z][k]), String(s.A.bHours[z][k])];
          const xb = hasNext ? [OUT_NAME[s.X.bOut[z][k]], String(s.X.bPl[z][k]), String(s.X.bMae[z][k]), String(s.X.bBars[z][k]), String(s.X.bHours[z][k])] : ["none", "", "", "", ""];
          out.push([...head, ...b, ...xa, ...xb].join(","));
        });
      }
    }
  }
  return out.join("\n") + "\n";
};

// ---- the summary: GA, GB, the baselines ------------------------------------------------------------------------------

// one trade in a list: its study, judged bar, side, and (signal trades) overlapped and sameHour
interface Ref {
  s: Study;
  q: number;
  side: number;
  over: number;
  same: number;
}
type Half = 1 | 2 | 0;
type Obj = "a" | "aLive" | "aNext";
const nextObj = (o: Obj) => o === "aNext";
const keep = (s: Study, q: number, h: Half, o: Obj, pre: boolean): boolean =>
  (h === 0 || s.half[q] === h) && (o !== "aLive" || s.shut[q] === 0) && (o !== "aNext" || s.m[q] >= 0) && (!pre || s.half[q] === 1 || s.pre[q] === 1);

const setRefs = (sts: Study[], si: number, di: number, h: Half, o: Obj, pre = false): Ref[] => {
  const out: Ref[] = [];
  for (const s of sts) {
    const list = s.lists[si][di];
    const over = (nextObj(o) ? s.overX : s.overA)[si][di];
    const same = s.same[si][di];
    list.forEach((k, i) => {
      const q = k >> 1;
      if (keep(s, q, h, o, pre)) out.push({ s, q, side: k & 1, over: over[i], same: same[i] });
    });
  }
  return out;
};
// the baseline: every judged bar, by bar; `sides` BUY, SELL or both (the BUY before the SELL)
const baseRefs = (sts: Study[], sides: number[], h: Half, o: Obj): Ref[] => {
  const out: Ref[] = [];
  for (const s of sts) for (let q = 0; q < s.Q; q++) if (keep(s, q, h, o, false)) for (const side of sides) out.push({ s, q, side, over: 0, same: 0 });
  return out;
};

type Num = number | null;
interface GA {
  trades: number;
  buy: number;
  sell: number;
  tp: number;
  sl: number;
  amb: number;
  open: number;
  gapExits: number;
  winWorst: Num;
  winBest: Num;
  rWorstSum: Num;
  rWorstMean: Num;
  rBestSum: Num;
  rBestMean: Num;
  rWorstMix: Num;
  plWorstMean: Num;
  plBestMean: Num;
  openRSum: Num;
  openRWorst: Num;
  barsMedian: Num;
  barsMax: Num;
  costMean: Num;
  entryShut: number;
  overlapped: Num;
  apartRWorstMean: Num;
  sameHour: Num;
}

// (A) over a list of trades, in its order; `mix` the side-matched baseline's BUY and SELL (null: a baseline itself)
const gaOf = (refs: Ref[], o: Obj, mix: { BUY: GA; SELL: GA } | null): GA => {
  const nx = nextObj(o);
  let trades = 0, buy = 0, sell = 0, tp = 0, sl = 0, amb = 0, open = 0, gapExits = 0, shut = 0, over = 0, same = 0;
  let rWs = 0, rBs = 0, plW = 0, plB = 0, openRs = 0, cost = 0, apart = 0, apartN = 0;
  const openR: number[] = [];
  const bars: number[] = [];
  for (const r of refs) {
    const R = nx ? r.s.X : r.s.A;
    const k = 2 * r.q + r.side;
    trades++;
    if (r.side === BUY) buy++;
    else sell++;
    const out = R.out[k];
    if (out === TP) tp++;
    else if (out === SL) sl++;
    else if (out === AMB) amb++;
    else open++;
    if (R.gap[k]) gapExits++;
    rWs += R.rW[k];
    rBs += R.rB[k];
    plW += R.rW[k] * r.s.atrU[r.q];
    plB += R.rB[k] * r.s.atrU[r.q];
    if (out === OPEN) {
      openRs += R.rW[k];
      openR.push(R.rW[k]);
    }
    bars.push(R.bars[k]);
    cost += nx ? r.s.xCost[r.q] : r.s.aCost[r.q];
    if (r.s.shut[r.q]) shut++;
    if (r.over) over++;
    else {
      apart += R.rW[k];
      apartN++;
    }
    if (r.same) same++;
  }
  const t = trades;
  const rWorstMean = t ? rWs / t : null;
  let rWorstMix: Num = null;
  if (mix && t && mix.BUY.rWorstMean !== null && mix.SELL.rWorstMean !== null) rWorstMix = (buy * mix.BUY.rWorstMean + sell * mix.SELL.rWorstMean) / t;
  return {
    trades, buy, sell, tp, sl, amb, open, gapExits,
    winWorst: t ? (100 * tp) / t : null,
    winBest: t ? (100 * (tp + amb)) / t : null,
    rWorstSum: t ? rWs : null,
    rWorstMean,
    rBestSum: t ? rBs : null,
    rBestMean: t ? rBs / t : null,
    rWorstMix,
    plWorstMean: t ? plW / t : null,
    plBestMean: t ? plB / t : null,
    openRSum: open ? openRs : null,
    openRWorst: minOf(openR),
    barsMedian: medianOf(bars),
    barsMax: maxOf(bars),
    costMean: t ? cost / t : null,
    entryShut: shut,
    overlapped: mix ? over : null,
    apartRWorstMean: mix ? (apartN ? apart / apartN : null) : null,
    sameHour: mix ? same : null,
  };
};

interface GB {
  trades: number;
  buy: number;
  sell: number;
  tp: number;
  open: number;
  win: Num;
  openShare: Num;
  plSum: Num;
  plMean: Num;
  plMedian: Num;
  openPlSum: Num;
  openPlMean: Num;
  openPlWorst: Num;
  tpHoursMedian: Num;
  tpHoursP90: Num;
  tpHoursMax: Num;
  within1: number;
  within24: number;
  within168: number;
  maeMedian: Num;
  maeP90: Num;
  maeMax: Num;
  tpMaeMax: Num;
  openMaeMax: Num;
  openHoursMedian: Num;
  openHoursMedianBuy: Num;
  openHoursMedianSell: Num;
  openHoursMax: Num;
  hoursHeld: Num;
  hoursHeldBuy: Num;
  hoursHeldSell: Num;
  plMix: Num;
  winMix: Num;
  openShareMix: Num;
  openPlMeanMix: Num;
  plGap: Num;
  winGap: Num;
}

// (B) at size index z over a list of trades, in its order
const gbOf = (refs: Ref[], o: Obj, z: number, mix: { BUY: GB; SELL: GB } | null): GB => {
  const nx = nextObj(o);
  let trades = 0, buy = 0, sell = 0, tp = 0, open = 0, w1 = 0, w24 = 0, w168 = 0;
  let plS = 0, openPlS = 0, held = 0, heldB = 0, heldS = 0;
  const pls: number[] = [], openPls: number[] = [], tpH: number[] = [], maes: number[] = [], tpMae: number[] = [], openMae: number[] = [];
  const openH: number[] = [], openHB: number[] = [], openHS: number[] = [];
  for (const r of refs) {
    const R = nx ? r.s.X : r.s.A;
    const k = 2 * r.q + r.side;
    trades++;
    if (r.side === BUY) buy++;
    else sell++;
    const pl = R.bPl[z][k];
    const hours = R.bHours[z][k];
    const mae = R.bMae[z][k];
    plS += pl;
    pls.push(pl);
    maes.push(mae);
    held += hours;
    if (r.side === BUY) heldB += hours;
    else heldS += hours;
    if (R.bOut[z][k] === TP) {
      tp++;
      tpH.push(hours);
      tpMae.push(mae);
      if (hours <= 1) w1++;
      if (hours <= 24) w24++;
      if (hours <= 168) w168++;
    } else {
      open++;
      openPlS += pl;
      openPls.push(pl);
      openMae.push(mae);
      openH.push(hours);
      if (r.side === BUY) openHB.push(hours);
      else openHS.push(hours);
    }
  }
  const t = trades;
  const win = t ? (100 * tp) / t : null;
  const openShare = t ? (100 * open) / t : null;
  const plMean = t ? plS / t : null;
  const openPlSum = open ? openPlS : null;
  let plMix: Num = null, winMix: Num = null, openShareMix: Num = null, openPlMeanMix: Num = null;
  if (mix && t) {
    const B = mix.BUY;
    const S = mix.SELL;
    if (B.plMean !== null && S.plMean !== null) plMix = (buy * B.plMean + sell * S.plMean) / t;
    if (B.win !== null && S.win !== null) winMix = (buy * B.win + sell * S.win) / t;
    if (B.openShare !== null && S.openShare !== null) openShareMix = (buy * B.openShare + sell * S.openShare) / t;
    const div = buy * B.open + sell * S.open;
    if (div !== 0) openPlMeanMix = (buy * (B.openPlSum ?? 0) + sell * (S.openPlSum ?? 0)) / div;
  }
  return {
    trades, buy, sell, tp, open, win, openShare,
    plSum: t ? plS : null,
    plMean,
    plMedian: medianOf(pls),
    openPlSum,
    openPlMean: open ? openPlS / open : null,
    openPlWorst: minOf(openPls),
    tpHoursMedian: medianOf(tpH),
    tpHoursP90: p90Of(tpH),
    tpHoursMax: maxOf(tpH),
    within1: w1,
    within24: w24,
    within168: w168,
    maeMedian: medianOf(maes),
    maeP90: p90Of(maes),
    maeMax: maxOf(maes),
    tpMaeMax: maxOf(tpMae),
    openMaeMax: maxOf(openMae),
    openHoursMedian: medianOf(openH),
    openHoursMedianBuy: medianOf(openHB),
    openHoursMedianSell: medianOf(openHS),
    openHoursMax: maxOf(openH),
    hoursHeld: t ? held : null,
    hoursHeldBuy: buy ? heldB : null,
    hoursHeldSell: sell ? heldS : null,
    plMix,
    winMix,
    openShareMix,
    openPlMeanMix,
    plGap: plMean !== null && plMix !== null ? plMean - plMix : null,
    winGap: win !== null && winMix !== null ? win - winMix : null,
  };
};

// ---- the random entries (A) ------------------------------------------------------------------------------------------

// the per-draw sums of one kind of draws
interface Draws {
  n: number;
  nB: number;
  nS: number;
  sW: Float64Array;
  sB: Float64Array;
  sC: Float64Array;
  tp: Int32Array;
  amb: Int32Array;
  sCut: Float64Array | null;
}
type DrawKind = "uniform" | "hour" | "shift";
type DrawEntry = "close" | "next" | "pre";
const OFF: Record<DrawKind, Record<DrawEntry, number>> = {
  uniform: { close: 0, next: 3000, pre: 6000 },
  hour: { close: 1000, next: 4000, pre: 7000 },
  shift: { close: 2000, next: 5000, pre: 8000 },
};
const seedOf = (kind: DrawKind, entry: DrawEntry, x: number, hh: number, si: number, di: number) => SEED_BASE + OFF[kind][entry] + (((x * 2 + hh) * 6 + si) * 2 + di);

// the pool: an instrument's judged bars in the half, in order (at the next open, those with a next bar; before
// RULES_SEEN, half 2's bars from it on left out)
const poolOf = (s: Study, h: 1 | 2, entry: DrawEntry): number[] => {
  const o: Obj = entry === "next" ? "aNext" : "a";
  const out: number[] = [];
  for (let q = 0; q < s.Q; q++) if (keep(s, q, h, o, entry === "pre")) out.push(q);
  return out;
};
const entryObj = (e: DrawEntry): Obj => (e === "next" ? "aNext" : "a");

const newDraws = (n: number, nB: number, nS: number, cut: boolean): Draws => ({
  n, nB, nS, sW: new Float64Array(DRAWS), sB: new Float64Array(DRAWS), sC: new Float64Array(DRAWS), tp: new Int32Array(DRAWS), amb: new Int32Array(DRAWS), sCut: cut ? new Float64Array(DRAWS) : null,
});
// add one drawn trade (bar q, side) to draw d
const addDrawn = (dr: Draws, d: number, s: Study, q: number, side: number, entry: DrawEntry) => {
  const R = entry === "next" ? s.X : s.A;
  const k = 2 * q + side;
  dr.sW[d] += R.rW[k];
  dr.sB[d] += R.rB[k];
  dr.sC[d] += entry === "next" ? s.xCost[q] : s.aCost[q];
  if (R.out[k] === TP) dr.tp[d]++;
  else if (R.out[k] === AMB) dr.amb[d]++;
  if (dr.sCut) dr.sCut[d] += R.cut[k];
};

// uniform (an instrument): nB times a pool bar at random and the BUY there, then nS times for a SELL
const uniformDraws = (s: Study, h: 1 | 2, si: number, di: number, entry: DrawEntry, trades: Ref[]): Draws => {
  const nB = trades.filter((r) => r.side === BUY).length;
  const nS = trades.length - nB;
  const dr = newDraws(trades.length, nB, nS, false);
  const pool = poolOf(s, h, entry);
  const M = pool.length;
  const rnd = mulberry32(seedOf("uniform", entry, s.I.ii, h - 1, si, di));
  for (let d = 0; d < DRAWS; d++) {
    for (let k = 0; k < nB; k++) addDrawn(dr, d, s, pool[Math.floor(rnd() * M)], BUY, entry);
    for (let k = 0; k < nS; k++) addDrawn(dr, d, s, pool[Math.floor(rnd() * M)], SELL, entry);
  }
  return dr;
};

// hour (an instrument): for each of the set's trades in order, a pool bar of the trade's hour class at random, on the
// trade's side; in half 1 at the close also the drawn trades' cut follow
const hourDraws = (s: Study, h: 1 | 2, si: number, di: number, entry: DrawEntry, trades: Ref[]): Draws => {
  const nB = trades.filter((r) => r.side === BUY).length;
  const dr = newDraws(trades.length, nB, trades.length - nB, h === 1 && entry === "close");
  const byCls = new Map<number, number[]>();
  for (const q of poolOf(s, h, entry)) {
    const c = s.cls[q];
    let xs = byCls.get(c);
    if (!xs) byCls.set(c, (xs = []));
    xs.push(q);
  }
  const lists = trades.map((r) => byCls.get(s.cls[r.q])!);
  const rnd = mulberry32(seedOf("hour", entry, s.I.ii, h - 1, si, di));
  for (let d = 0; d < DRAWS; d++) {
    trades.forEach((r, i) => {
      const xs = lists[i];
      addDrawn(dr, d, s, xs[Math.floor(rnd() * xs.length)], r.side, entry);
    });
  }
  return dr;
};

// shift (a scope): one whole-day shift a draw, every member's trades moved together; null when the scope has fewer
// than two days
const shiftDraws = (sts: Study[], zi: number, h: 1 | 2, si: number, di: number, entry: DrawEntry, trades: Ref[]): Draws | null => {
  const pools = new Map<Study, { q: number[]; t: Float64Array }>();
  let d0 = Infinity;
  let d1 = -Infinity;
  for (const s of sts) {
    const q = poolOf(s, h, entry);
    const t = Float64Array.from(q, (x) => s.I.t[s.n[x]]);
    pools.set(s, { q, t });
    if (q.length) {
      d0 = Math.min(d0, Math.floor(t[0] / DAY));
      d1 = Math.max(d1, Math.floor(t[t.length - 1] / DAY));
    }
  }
  const Dn = d1 - d0 + 1;
  if (!(Dn >= 2)) return null;
  const nB = trades.filter((r) => r.side === BUY).length;
  const dr = newDraws(trades.length, nB, trades.length - nB, false);
  const rnd = mulberry32(seedOf("shift", entry, zi, h - 1, si, di));
  const tt = trades.map((r) => r.s.I.t[r.s.n[r.q]]);
  for (let d = 0; d < DRAWS; d++) {
    const D = 1 + Math.floor(rnd() * (Dn - 1));
    trades.forEach((r, i) => {
      const t = tt[i];
      const k = Math.floor(t / DAY);
      const x = (d0 + ((k - d0 + D) % Dn)) * DAY + (t - k * DAY);
      const p = pools.get(r.s)!;
      const j = lowerBound(p.t, x);
      addDrawn(dr, d, r.s, j < p.q.length ? p.q[j] : p.q[0], r.side, entry);
    });
  }
  return dr;
};

// a scope's uniform or hour draws: the members' draws d added from 0 in the instruments' order
const sumDraws = (parts: Draws[], cut: boolean): Draws | null => {
  const live = parts.filter((p) => p.n > 0);
  if (live.length === 0) return null;
  const dr = newDraws(live.reduce((a, p) => a + p.n, 0), live.reduce((a, p) => a + p.nB, 0), live.reduce((a, p) => a + p.nS, 0), cut);
  for (const p of live) {
    for (let d = 0; d < DRAWS; d++) {
      dr.sW[d] += p.sW[d];
      dr.sB[d] += p.sB[d];
      dr.sC[d] += p.sC[d];
      dr.tp[d] += p.tp[d];
      dr.amb[d] += p.amb[d];
      if (dr.sCut && p.sCut) dr.sCut[d] += p.sCut[d];
    }
  }
  return dr;
};

interface RA {
  n: number;
  buy: number;
  sell: number;
  draws: number;
  rWorstDrawMean: number;
  rWorstDrawSd: number;
  rWorstDrawLo: number;
  rWorstDrawHi: number;
  rBestDrawMean: number;
  winWorstDrawMean: number;
  winBestDrawMean: number;
  costDrawMean: number;
  excess: number;
  pRWorst: number;
  pRBest: number;
  pWinWorst: number;
  pWinBest: number;
}
const pctOf = (v: number, xs: ArrayLike<number>): number => {
  let below = 0;
  let equal = 0;
  for (let d = 0; d < xs.length; d++) {
    if (xs[d] < v) below++;
    else if (xs[d] === v) equal++;
  }
  return (100 * (below + equal / 2)) / DRAWS;
};
const raOf = (dr: Draws, g: { rWorstMean: number; rBestMean: number; tp: number; amb: number }): RA => {
  const n = dr.n;
  const v = Float64Array.from(dr.sW, (x) => x / n);
  let sum = 0;
  for (let d = 0; d < DRAWS; d++) sum += v[d];
  const mean = sum / DRAWS;
  let ss = 0;
  for (let d = 0; d < DRAWS; d++) ss += (v[d] - mean) * (v[d] - mean);
  const sorted = [...v].sort((a, b) => a - b);
  const e = Math.floor(0.025 * DRAWS);
  const meanOf = (f: (d: number) => number) => {
    let s = 0;
    for (let d = 0; d < DRAWS; d++) s += f(d);
    return s / DRAWS;
  };
  const vb = Float64Array.from(dr.sB, (x) => x / n);
  return {
    n, buy: dr.nB, sell: dr.nS, draws: DRAWS,
    rWorstDrawMean: mean,
    rWorstDrawSd: Math.sqrt(ss / DRAWS),
    rWorstDrawLo: sorted[e],
    rWorstDrawHi: sorted[DRAWS - 1 - e],
    rBestDrawMean: meanOf((d) => dr.sB[d] / n),
    winWorstDrawMean: meanOf((d) => (100 * dr.tp[d]) / n),
    winBestDrawMean: meanOf((d) => (100 * (dr.tp[d] + dr.amb[d])) / n),
    costDrawMean: meanOf((d) => dr.sC[d] / n),
    excess: g.rWorstMean - mean,
    pRWorst: pctOf(g.rWorstMean, v),
    pRBest: pctOf(g.rBestMean, vb),
    pWinWorst: pctOf(g.tp, dr.tp),
    pWinBest: pctOf(g.tp + g.amb, Int32Array.from(dr.tp, (x, d) => x + dr.amb[d])),
  };
};

// the three kinds for a scope, half, set, direction and entry (null each where the set has no trade)
interface QD {
  uniform: RA | null;
  hour: RA | null;
  shift: RA | null;
}
const drawsOf = (studies: Array<Study | null>, sc: Scope, h: 1 | 2, si: number, di: number, entry: DrawEntry) => {
  const sts = sc.members.map((ii) => studies[ii]!);
  const per = sts.map((s) => setRefs([s], si, di, h, entryObj(entry), entry === "pre"));
  const all = per.flat();
  if (all.length === 0) return { uniform: null, hour: null, shift: null, refs: all };
  const uniform = sumDraws(sts.map((s, i) => uniformDraws(s, h, si, di, entry, per[i])), false);
  const hour = sumDraws(sts.map((s, i) => hourDraws(s, h, si, di, entry, per[i])), h === 1 && entry === "close");
  const shift = shiftDraws(sts, sc.zi, h, si, di, entry, all);
  return { uniform, hour, shift, refs: all };
};

// ---- the summary --------------------------------------------------------------------------------------------------

const metaOf = () => ({
  loadFrom: isoZ(LOAD_FROM), start: isoZ(START), end: isoZ(END), mid: isoZ(MID), shareStart: isoZ(SHARE_START), shareMid: isoZ(SHARE_MID), rulesSeen: isoZ(RULES_SEEN),
  draws: DRAWS, seedBase: SEED_BASE, minTrades: MIN_TRADES, window: WINDOW, pivot: TREND_GUIDE.pivot, minBars: TREND_GUIDE.minBars, atrN: ATR_N,
  fxTpPips: FX_TP_PIPS, goldTpUsd: GOLD_TP_USD, shareTpPct: SHARE_TP_PCT, instruments: INSTRUMENTS, sets: [...SETS], scopes: SCOPES.map((z) => z.name),
});

const instRowOf = (s: Study) => {
  const I = s.I;
  const lines = { main: 0, steep: 0, counter: 0, provisional: 0, triangle: 0 };
  const broken = { main: 0, steep: 0, counter: 0, provisional: 0 };
  let down = 0, up = 0, h1 = 0, h2 = 0, live = 0, shutN = 0, noNext = 0, both = 0, triSig = 0, sigShut = 0;
  for (let q = 0; q < s.Q; q++) {
    if (s.move[q]) up++;
    else down++;
    if (s.half[q] === 1) h1++;
    else h2++;
    if (s.shut[q]) shutN++;
    else live++;
    if (s.m[q] < 0) noNext++;
    KINDS.forEach((k, i) => {
      if (s.has[q] & (1 << i)) lines[k]++;
      if (s.broke[q] & (1 << i)) broken[k]++;
    });
    if (s.tri[q]) lines.triangle++;
  }
  for (const q of s.sigQ) {
    if (s.bothSides[q]) both++;
    if (s.tri[q]) triSig++;
    if (s.shut[q]) sigShut++;
  }
  const trades = { main: 0, steep: 0, counter: 0, provisional: 0, triangle: 0, any: 0 };
  SETS.forEach((name, si) => (trades[name] = s.lists[si][0].length));
  return {
    sym: I.sym, group: I.group, unit: UNIT_OF[I.group], bars: I.N,
    first: I.N ? isoZ(I.t[0]) : null, last: I.N ? isoZ(I.t[I.N - 1]) : null,
    short: s.short, flatSkipped: s.flatSkipped, judged: s.Q,
    from: s.Q ? isoZ(I.t[s.n[0]] + HOUR) : null, mid: isoZ(s.mid), to: I.N ? isoZ(I.t[I.N - 1] + HOUR) : null,
    lastH1: s.L1 >= 0 ? isoZ(I.t[s.L1]) : null,
    judgedH1: h1, judgedH2: h2, judgedLive: live, judgedShut: shutN, noNext, down, up,
    lines, broken, signalBars: s.sigQ.length, bothSides: both, triangleSignalBars: triSig, signalShut: sigShut, trades,
    bigMoves: I.group === "shares" ? I.bigMoves!.length : null,
    gold: I.gold ? { ...I.gold } : null,
  };
};

// A, B (a size's), and Q of one scope, half and object
const aObjOf = (sts: Study[], h: Half, o: Obj) => {
  const base = { BUY: gaOf(baseRefs(sts, [BUY], h, o), o, null), SELL: gaOf(baseRefs(sts, [SELL], h, o), o, null), both: gaOf(baseRefs(sts, [BUY, SELL], h, o), o, null) };
  const A: Record<string, unknown> = {};
  SETS.forEach((name, si) => {
    const flow = gaOf(setRefs(sts, si, 0, h, o), o, base);
    const fade = gaOf(setRefs(sts, si, 1, h, o), o, base);
    A[name] = { flow, fade, paired: flow.rWorstMean !== null && fade.rWorstMean !== null ? (flow.rWorstMean - fade.rWorstMean) / 2 : null };
  });
  A.base = base;
  return A as Record<SetName, { flow: GA; fade: GA; paired: Num }> & { base: { BUY: GA; SELL: GA; both: GA } };
};
const bObjOf = (sts: Study[], sizes: number[], h: Half, o: Obj) => {
  const BB: Record<string, unknown> = {};
  sizes.forEach((x, z) => {
    const base = { BUY: gbOf(baseRefs(sts, [BUY], h, o), o, z, null), SELL: gbOf(baseRefs(sts, [SELL], h, o), o, z, null), both: gbOf(baseRefs(sts, [BUY, SELL], h, o), o, z, null) };
    const B: Record<string, unknown> = {};
    SETS.forEach((name, si) => (B[name] = { flow: gbOf(setRefs(sts, si, 0, h, o), o, z, base), fade: gbOf(setRefs(sts, si, 1, h, o), o, z, base) }));
    B.base = base;
    BB[sizeKey(x)] = B;
  });
  return BB as Record<string, Record<SetName, { flow: GB; fade: GB }> & { base: { BUY: GB; SELL: GB; both: GB } }>;
};
type AObj = ReturnType<typeof aObjOf>;
type BObj = ReturnType<typeof bObjOf>;

const qObjOf = (studies: Array<Study | null>, sc: Scope, h: 1 | 2, entry: "close" | "next", A: AObj) => {
  const Q: Record<string, unknown> = {};
  SETS.forEach((name, si) => {
    const one = (di: number): QD => {
      const g = A[name][DIRS[di]];
      if (g.trades === 0) return { uniform: null, hour: null, shift: null };
      const dr = drawsOf(studies, sc, h, si, di, entry);
      const st = { rWorstMean: g.rWorstMean!, rBestMean: g.rBestMean!, tp: g.tp, amb: g.amb };
      return { uniform: dr.uniform ? raOf(dr.uniform, st) : null, hour: dr.hour ? raOf(dr.hour, st) : null, shift: dr.shift ? raOf(dr.shift, st) : null };
    };
    Q[name] = { flow: one(0), fade: one(1) };
  });
  return Q as Record<SetName, { flow: QD; fade: QD }>;
};

const judgedIn = (sts: Study[], h: Half) => sts.reduce((a, s) => a + (h === 0 ? s.Q : s.half.reduce((b, v) => b + (v === h ? 1 : 0), 0)), 0);

const halfOf = (studies: Array<Study | null>, sc: Scope, h: Half) => {
  const sts = sc.members.map((ii) => studies[ii]!);
  const sizes = sizesOf(sc.group);
  const a = aObjOf(sts, h, "a");
  const aLive = aObjOf(sts, h, "aLive");
  const aNext = aObjOf(sts, h, "aNext");
  return {
    judged: judgedIn(sts, h),
    a,
    rand: h === 0 ? null : qObjOf(studies, sc, h, "close", a),
    b: bObjOf(sts, sizes, h, "a"),
    aLive,
    bLive: bObjOf(sts, sizes, h, "aLive"),
    aNext,
    randNext: h === 0 ? null : qObjOf(studies, sc, h, "next", aNext),
    bNext: bObjOf(sts, sizes, h, "aNext"),
  };
};
type H = ReturnType<typeof halfOf>;
interface ScopeOut {
  scope: string;
  unit: Unit;
  halves: { h1: H; h2: H; all: H };
}

// ---- out of sample: the choice on half 1, the confirmation on half 2 -------------------------------------------------

interface Cand {
  group: Group;
  set: SetName;
  dir: Dir;
  trades: number;
  crossMid: number;
  rCutMean: Num;
  rCutDrawMean: Num;
  rCutDrawSd: Num;
  score: Num;
}
const candidatesOf = (studies: Array<Study | null>, scopes: ScopeOut[]): Cand[] => {
  const out: Cand[] = [];
  for (const g of GROUPS) {
    const sc = SCOPES[GROUP_ZI[g]];
    const sts = sc.members.map((ii) => studies[ii]!);
    SETS.forEach((name, si) => {
      DIRS.forEach((dir, di) => {
        const refs = setRefs(sts, si, di, 1, "a");
        let crossMid = 0;
        let cs = 0;
        for (const r of refs) {
          const k = 2 * r.q + r.side;
          if (r.s.n[r.q] + r.s.A.bars[k] > r.s.L1) crossMid++;
          cs += r.s.A.cut[k];
        }
        const trades = refs.length;
        let rCutDrawMean: Num = null, rCutDrawSd: Num = null, score: Num = null;
        if (trades) {
          const parts = sts.map((s) => hourDraws(s, 1, si, di, "close", setRefs([s], si, di, 1, "a")));
          const dr = sumDraws(parts, true)!;
          const u = Float64Array.from(dr.sCut!, (x) => x / dr.n);
          let sum = 0;
          for (let d = 0; d < DRAWS; d++) sum += u[d];
          rCutDrawMean = sum / DRAWS;
          let ss = 0;
          for (let d = 0; d < DRAWS; d++) ss += (u[d] - rCutDrawMean) * (u[d] - rCutDrawMean);
          rCutDrawSd = Math.sqrt(ss / DRAWS);
          // the hour draws here are summary.json's own (the same generators and bars): held against them
          const ra = scopes[sc.zi].halves.h1.rand![name][dir].hour;
          if (!ra || ra.n !== dr.n) throw new Stop(`${g} ${name} ${dir}: the choice's hour draws are not summary.json's`);
        }
        const rCutMean = trades ? cs / trades : null;
        if (trades >= MIN_TRADES && rCutDrawSd !== null && rCutDrawSd > 0) score = (rCutMean! - rCutDrawMean!) / rCutDrawSd;
        out.push({ group: g, set: name, dir, trades, crossMid, rCutMean, rCutDrawMean, rCutDrawSd, score });
      });
    });
  }
  return out;
};
const chosenOf = (cs: Cand[]) => {
  let best: Cand | null = null;
  for (const c of cs) {
    if (c.score === null) continue;
    if (!best || c.score > best.score! || (c.score === best.score && c.trades > best.trades)) best = c;
  }
  return best ? { group: best.group, set: best.set, dir: best.dir, trades: best.trades, score: best.score } : null;
};
type Chosen = NonNullable<ReturnType<typeof chosenOf>>;

// the hour draws' excess of a variant on its group scope in half 2 at the close (full, or before RULES_SEEN), with the
// three kinds' pRWorst
const confirmOf = (studies: Array<Study | null>, c: { group: Group; set: SetName; dir: Dir }, pre: boolean) => {
  const sc = SCOPES[GROUP_ZI[c.group]];
  const si = SETS.indexOf(c.set);
  const di = DIRS.indexOf(c.dir);
  const entry: DrawEntry = pre ? "pre" : "close";
  const dr = drawsOf(studies, sc, 2, si, di, entry);
  const refs = dr.refs;
  if (refs.length === 0) return { trades: 0, buy: 0, sell: 0, rWorstMean: null, excess: null, pUniform: null, pHour: null, pShift: null, aboveDraws: false };
  const g = gaOf(refs, "a", null);
  const st = { rWorstMean: g.rWorstMean!, rBestMean: g.rBestMean!, tp: g.tp, amb: g.amb };
  const u = dr.uniform ? raOf(dr.uniform, st) : null;
  const hh = dr.hour ? raOf(dr.hour, st) : null;
  const sh = dr.shift ? raOf(dr.shift, st) : null;
  const pU = u ? u.pRWorst : null;
  const pH = hh ? hh.pRWorst : null;
  const pS = sh ? sh.pRWorst : null;
  return {
    trades: g.trades, buy: g.buy, sell: g.sell, rWorstMean: g.rWorstMean, excess: hh ? hh.excess : null, pUniform: pU, pHour: pH, pShift: pS,
    aboveDraws: pU !== null && pH !== null && pS !== null && pU >= 97.5 && pH >= 97.5 && pS >= 97.5,
  };
};

const fOf = (studies: Array<Study | null>, scopes: ScopeOut[], c: Chosen) => {
  const sc = SCOPES[GROUP_ZI[c.group]];
  const h2 = scopes[sc.zi].halves.h2;
  const g = h2.a[c.set][c.dir];
  const full = confirmOf(studies, c, false);
  const pre = confirmOf(studies, c, true);
  // the full half's numbers are summary.json's own (the same trades and draws)
  const r = h2.rand![c.set][c.dir];
  if (g.trades !== full.trades || (r.hour ? r.hour.pRWorst : null) !== full.pHour || (r.uniform ? r.uniform.pRWorst : null) !== full.pUniform || (r.shift ? r.shift.pRWorst : null) !== full.pShift) throw new Stop(`${c.group} ${c.set} ${c.dir}: the confirmation is not summary.json's half 2`);
  const nx = h2.randNext![c.set][c.dir].hour;
  return {
    group: c.group, set: c.set, dir: c.dir, trades: g.trades, buy: g.buy, sell: g.sell, rWorstMean: g.rWorstMean, rWorstMix: g.rWorstMix,
    excess: full.excess, pUniform: full.pUniform, pHour: full.pHour, pShift: full.pShift, aboveDraws: full.aboveDraws,
    nextPHour: nx ? nx.pRWorst : null,
    pre: { trades: pre.trades, rWorstMean: pre.rWorstMean, excess: pre.excess, pUniform: pre.pUniform, pHour: pre.pHour, pShift: pre.pShift, aboveDraws: pre.aboveDraws },
  };
};

// every instrument studied: the summary and the rows
const summaryOf = (studies: Array<Study | null>) => {
  markSameHour(studies);
  const scopes: ScopeOut[] = SCOPES.map((sc) => {
    where.sym = sc.name;
    return { scope: sc.name, unit: UNIT_OF[sc.group], halves: { h1: halfOf(studies, sc, 1), h2: halfOf(studies, sc, 2), all: halfOf(studies, sc, 0) } };
  });
  const candidates = candidatesOf(studies, scopes);
  const chosen = chosenOf(candidates);
  return {
    meta: metaOf(),
    instruments: studies.map((s) => instRowOf(s!)),
    scopes,
    selection: { candidates, chosen },
    confirm: chosen ? fOf(studies, scopes, chosen) : null,
  };
};
type Summary = ReturnType<typeof summaryOf>;

// ---- check 5 (a): the worked examples and the test values ----------------------------------------------------------

const BASE41 = [100, 105, 110, 115, 120, 117, 114, 111, 108, 110, 112, 114, 116, 112, 108, 104, 100, 103, 106, 109, 112, 108, 104, 100, 96, 98, 100, 102, 104, 100, 96, 92, 88, 90, 92, 94, 96, 92, 88, 84, 80];
const barsOfCloses = (cs: number[]): Win => cs.map((c) => ({ high: c + 1, low: c - 1, close: c }));
const lineStr = (l: GuideLine | null) => (l ? `${l.a},${l.pa},${l.b},${l.pb},${l.brokenAt}` : "null");
const guideStr = (g: TrendGuide) => `${g.dir} main ${lineStr(g.main)} steep ${lineStr(g.steep)} extreme ${g.extreme.i},${g.extreme.price} counter ${lineStr(g.counter)} provisional ${lineStr(g.provisional)}`;

const checkExamples = (bad: (m: string) => void): number => {
  let n = 0;
  const E1 = [...BASE41, 84, 88, 92, 90, 88, 86, 88, 90, 92, 94, 84];
  const E2 = [...BASE41, 84, 88, 92, 90, 95, 101];
  const E3 = E2.map((c) => 200 - c);
  const cases: Array<{ name: string; closes: number[]; want: string; atr: Array<[number, number]>; prefix: string }> = [
    { name: "E1", closes: E1, want: "down main 4,121,20,113,null steep 28,105,36,97,43 extreme 40,79 counter 40,79,46,85,51 provisional null", atr: [[13, 4.214285714285714], [14, 4.270408163265306], [51, 4.341986487264311]], prefix: "43 steep|51 counter" },
    { name: "E2", closes: E2, want: "down main 4,121,20,113,46 steep 28,105,36,97,43 extreme 40,79 counter null provisional 40,79,44,89,null", atr: [[46, 4.600859656400718]], prefix: "43 steep|46 main" },
    { name: "E3", closes: E3, want: "up main 4,79,20,87,46 steep 28,95,36,103,43 extreme 40,121 counter null provisional 40,121,44,111,null", atr: [[46, 4.600859656400718]], prefix: "43 steep|46 main" },
  ];
  for (const c of cases) {
    const w = barsOfCloses(c.closes);
    const g = trendGuide(w, 0, w.length - 1, TREND_GUIDE)!;
    n++;
    if (guideStr(g) !== c.want) bad(`worked example ${c.name}: the guide differs from the spec's`);
    const a = pineAtr(w, ATR_N);
    for (const [i, v] of c.atr) {
      n++;
      if (a[i] !== v) bad(`worked example ${c.name}: ATR(14) at index ${i} differs from the spec's`);
    }
    const got: string[] = [];
    for (let t = 30; t < c.closes.length; t++) {
      const gp = trendGuide(w.slice(0, t + 1), 0, t, TREND_GUIDE)!;
      for (const k of KINDS) if (gp[k] && gp[k]!.brokenAt === t) got.push(`${t} ${k}`);
    }
    n++;
    if (got.join("|") !== c.prefix) bad(`worked example ${c.name}: the prefixes broken at their last bar differ from the spec's (${got.join("|")})`);
  }
  // the last bars' signals and sides: E1 counter broken (flow SELL), E2 main (flow BUY), E3 main (flow SELL); all triangle
  const lastSig = (closes: number[]) => {
    const g = trendGuide(barsOfCloses(closes), 0, closes.length - 1, TREND_GUIDE)!;
    const mk = masksOf({ ...g, main: g.main && { ...g.main, brokenAt: g.main.brokenAt === closes.length - 1 ? LAST : null }, steep: g.steep && { ...g.steep, brokenAt: g.steep.brokenAt === closes.length - 1 ? LAST : null }, counter: g.counter && { ...g.counter, brokenAt: g.counter.brokenAt === closes.length - 1 ? LAST : null }, provisional: g.provisional && { ...g.provisional, brokenAt: g.provisional.brokenAt === closes.length - 1 ? LAST : null } });
    const sm = setMasksOf(mk.broke, mk.tri, g.dir);
    return `${kindsJoined(mk.broke)} ${sm.flow[BUY] ? "BUY" : "SELL"} ${mk.tri ? "triangle" : "-"}`;
  };
  for (const [name, closes, want] of [["E1", E1, "counter SELL triangle"], ["E2", E2, "main BUY triangle"], ["E3", E3, "main SELL triangle"]] as const) {
    n++;
    if (lastSig(closes as number[]) !== want) bad(`worked example ${name}: the last bar's signal, flow side or triangle differs from the spec's`);
  }
  // mulberry32's test values (flowz-lib.ts)
  const tests: Array<[number, number[]]> = [[20261208, [0.542741094250232, 0.5620936970226467, 0.782015377888456]], [20261639, [0.98502690019086, 0.7020832891575992]], [99, [0.2604658124037087]]];
  for (const [seed, want] of tests) {
    const r = mulberry32(seed);
    for (const v of want) {
      n++;
      if (r() !== v) bad(`mulberry32 seed ${seed}: differs from the spec's test value`);
    }
  }
  return n;
};

// guides.csv: 2,000 made-up windows from one mulberry32 (seed 20261207), each its guide and ATR at index 119
const guidesCsv = (): string => {
  const rnd = mulberry32(GUIDES_SEED);
  const out = ["w,move,mainA,mainPa,mainB,mainPb,mainBroken,steepA,steepPa,steepB,steepPb,steepBroken,counterA,counterPa,counterB,counterPb,counterBroken,provA,provPa,provB,provPb,provBroken,extremeAt,extreme,atr"];
  const ln = (l: GuideLine | null) => (l ? [String(l.a), String(l.pa), String(l.b), String(l.pb), l.brokenAt === null ? "" : String(l.brokenAt)] : ["", "", "", "", ""]);
  for (let w = 0; w < GUIDES_N; w++) {
    const g = w % 3 === 0;
    let c = 100;
    const bars: Win = [];
    for (let i = 0; i < WINDOW; i++) {
      c = c + (rnd() - 0.5) * 4;
      const hh = c + rnd() * 2;
      const ll = c - rnd() * 2;
      bars.push({ high: g ? Math.floor(hh) : hh, low: g ? Math.floor(ll) : ll, close: g ? Math.floor(c) : c });
    }
    const gd = guideOf(bars);
    out.push([String(w), gd.dir, ...ln(gd.main), ...ln(gd.steep), ...ln(gd.counter), ...ln(gd.provisional), String(gd.extreme.i), String(gd.extreme.price), String(atrOf(bars))].join(","));
  }
  return out.join("\n") + "\n";
};

// ---- check 6: hand cases (each worked out by hand; the numbers in the comments) -------------------------------------

// a made-up instrument from rows [t offset (hours), bid o h l c] with the ask `spread` points above each (USD/JPY: 3
// decimals, 1 point = 0.001); a share's rows are its chart bars
const handInst = (sym: string, ii: number, t0: number, rows: number[][], spread: number, flat: number[] = []): Inst => {
  const dp = dpOf(sym, ii);
  const sc = 10 ** dp;
  const col = (j: number, add: number) => rows.map((r) => (r[j] + add) / sc);
  const mid = (j: number) => rows.map((r) => (r[j] + r[j] + spread) / 2 / sc);
  return instOf(sym, ii, {
    t: rows.map((r) => t0 + r[0] * HOUR), o: mid(1), h: mid(2), l: mid(3), c: mid(4),
    bo: col(1, 0), bh: col(2, 0), bl: col(3, 0), bc: col(4, 0), ao: col(1, spread), ah: col(2, spread), al: col(3, spread), ac: col(4, spread),
    flat: rows.map((_, k) => flat[k] ?? 0),
  }, null, null);
};

const handCases = (bad: (m: string) => void): number => {
  let n = 0;
  const T0 = Date.parse("2024-02-05T10:00:00Z");
  // `share`: a share's case prints a difference without its values (check 11: a share's percent at full digits gives
  // its entry back; these are made-up, but no message prints one)
  const want = (name: string, got: Record<string, unknown>, exp: Record<string, unknown>, share = false) => {
    n++;
    for (const k of Object.keys(exp)) if (got[k] !== exp[k]) bad(`hand case "${name}": ${k} differs${share ? "" : ` (${String(got[k])}, by hand ${String(exp[k])})`}`);
  };
  // USD/JPY in points; the ask 2 points above the bid; Ap 100 points (10 pips)
  const Ap = 100;
  // (A) a BUY whose bar touches both levels: in at the ask close 150002; bar 1's bid high 150102 (+100) and low 149902
  // (−100): amb, −1 and +1, out at bar 1, no gap (its bid open 150000)
  {
    const I = handInst("USD/JPY", 0, T0, [[0, 150000, 150000, 150000, 150000], [1, 150000, 150102, 149902, 150000], [2, 150000, 150000, 150000, 150000]], 2);
    const a = followA(I, 0, 1, BUY, I.pac[0], Ap, false);
    want("BUY touching both levels", a, { out: AMB, rW: -1, rB: 1, bars: 1, gap: 0 });
  }
  // (A) a SELL whose bar opens beyond its stop: in at the bid close 150000; bar 1's ask opens 150150 (150 against), ask
  // high 150160, ask low 150140: sl, −1, aGap 1
  {
    const I = handInst("USD/JPY", 0, T0, [[0, 150000, 150000, 150000, 150000], [1, 150148, 150158, 150138, 150150], [2, 150150, 150150, 150150, 150150]], 2);
    const a = followA(I, 0, 1, SELL, I.pbc[0], Ap, false);
    want("SELL opening beyond its stop", a, { out: SL, rW: -1, rB: -1, bars: 1, gap: 1 });
  }
  // (A) a BUY reaching neither: in at 150002; the bid stays within 150002 ± 99; open at the last bid close 150032:
  // (150032 − 150002) / 100 = 0.3, aBars 2
  {
    const I = handInst("USD/JPY", 0, T0, [[0, 150000, 150000, 150000, 150000], [1, 150000, 150100, 149910, 150050], [2, 150050, 150060, 150000, 150032]], 2);
    const a = followA(I, 0, 1, BUY, I.pac[0], Ap, false);
    want("BUY reaching neither", a, { out: OPEN, rW: 0.3, rB: 0.3, bars: 2, gap: 0 });
  }
  // (A) a half-1 trade whose tp comes after L1: bars 0 to 3, L1 = 1 (the halves at bar 2's close... set by hand here);
  // in at 150002; bar 1 closes at the bid 150052; bar 2's bid high 150110: tp at bar 2 (aBars 2, past L1: crossMid);
  // the cut follow open at L1's bid close: (150052 − 150002) / 100 = 0.5
  {
    const I = handInst("USD/JPY", 0, T0, [[0, 150000, 150000, 150000, 150000], [1, 150000, 150060, 149990, 150052], [2, 150052, 150110, 150040, 150100], [3, 150100, 150100, 150100, 150100]], 2);
    const a = followA(I, 0, 1, BUY, I.pac[0], Ap, false);
    const L1 = 1;
    const cut = cutOf(I, 0, BUY, I.pac[0], Ap, a, L1);
    want("half-1 trade whose tp comes after L1", { ...a, cut, cross: 0 + a.bars > L1 }, { out: TP, rW: 1, bars: 2, cut: 0.5, cross: true });
  }
  // (B) a BUY whose target bar also sets its worst: in at 150002, the target 150102; bar 1's bid low 149990 (12
  // against), bar 2's bid low 149950 (52 against) and high 150102: tp at bar 2, bMae 5.2 pips, bPl 10, 2 bars, 2 hours
  {
    const I = handInst("USD/JPY", 0, T0, [[0, 150000, 150000, 150000, 150000], [1, 150000, 150050, 149990, 150000], [2, 150000, 150102, 149950, 150080]], 2);
    const b = followB(I, 0, 1, BUY, I.pac[0], 10);
    want("BUY whose target bar sets its worst", b, { out: TP, pl: 10, mae: 5.2, bars: 2, hours: 2 });
  }
  // (B) a SELL never reaching its target: in at 150000, the target 149900; the ask low never under 149902; the worst ask
  // high 150080 (8 pips); open at the last ask close 150040: −4 pips
  {
    const I = handInst("USD/JPY", 0, T0, [[0, 150000, 150000, 150000, 150000], [1, 150000, 150078, 149900, 150010], [2, 150010, 150050, 149950, 150038]], 2);
    const b = followB(I, 0, 1, SELL, I.pbc[0], 10);
    want("SELL never reaching its target", b, { out: OPEN, pl: -4, mae: 8, bars: 2, hours: 2 });
  }
  // (B) a share at size 0.25 (4063.T, 1 decimal): in at the close 3000.0 (30000 points), the target 30000 × 1.0025 =
  // 30075; bar 1's low 2990.0 (100 points against), high 3008.0: tp, bPl 0.25, bMae (100 × 100) / 30000
  {
    const I = handInst("4063.T", 6, T0, [[0, 30000, 30000, 30000, 30000], [1, 30000, 30080, 29900, 30050]], 0);
    const b = followB(I, 0, 1, BUY, Math.round(I.c[0] * I.scale), 0.25);
    want("share at size 0.25", b, { out: TP, pl: 0.25, mae: (100 * 100) / 30000, bars: 1, hours: 1 }, true);
  }
  // at the next open, a BUY whose entry bar's bid low reaches its stop: the signal bar 0, the next bar 1 opens at the
  // ask 150010 (the entry); its bid low 149905 (105 against): sl at bar 1, no gap, xBars 1
  {
    const I = handInst("USD/JPY", 0, T0, [[0, 150000, 150000, 150000, 150000], [1, 150008, 150050, 149905, 150000], [2, 150000, 150000, 150000, 150000]], 2);
    const m = nextOf(I, 0);
    const a = followA(I, 0, m, BUY, I.pao[m], Ap, true);
    want("next open BUY stopped on its entry bar", { ...a, m }, { out: SL, rW: -1, bars: 1, gap: 0, m: 1 });
  }
  // gold: a flat hour where a line breaks: 73 bars at 100 then E2's 47 closes (bar 119 breaks ① at the window's newest
  // bar), bar 119 a flat hour, one bar after it: bar 119 is not judged, no signal and no baseline there
  {
    const closes = [...Array(73).fill(100), ...BASE41, 84, 88, 92, 90, 95, 101, 100];
    const t0 = START - 119 * HOUR;
    const rows = closes.map((c, k) => [k, 1000 * c, 1000 * (c + 1), 1000 * (c - 1), 1000 * c]);
    const I = handInst(GOLD, 5, t0, rows, 0, closes.map((_, k) => (k === 119 ? 1 : 0)));
    const g = guideOf(windowOf(I.h, I.l, I.c, 119));
    if (!(g.main && g.main.brokenAt === LAST)) bad(`hand case "gold flat hour": the made-up window does not break ① at its newest bar`);
    const s = studyOf(I);
    const judged119 = Array.from(s.n).includes(119);
    const rows119 = rowsOf([s]).split("\n").some((r) => r.includes(`,${isoZ(t0 + 119 * HOUR)},`));
    want("gold flat hour where a line breaks", { judged119, rows119, flatSkipped: s.flatSkipped, base: s.Q }, { judged119: false, rows119: false, flatSkipped: 1, base: 1 });
  }
  // the entry's label as the study sets it (shutOf, with the next bar nextOf finds)
  const lab = (I: Inst, k: number) => (shutOf(I, k, nextOf(I, k)) ? "shut" : "live");
  // a share's last bar of a session: bars 00:00 to 06:00 UTC, then the next day's 00:00; the 06:00 bar is shut (the
  // next bar opens 18 hours later), the 05:00 bar live; the 06:00 bar's hour class 6 (its place in the session)
  {
    const day = Date.parse("2024-02-05T00:00:00Z");
    const rows = [0, 1, 2, 3, 4, 5, 6, 24].map((h) => [h, 30000, 30010, 29990, 30000]);
    const I = handInst("4063.T", 6, day, rows, 0);
    want("share's last bar of a session", { at6: lab(I, 6), at5: lab(I, 5), cls6: clsOf(I, I.t, 6), cls7: clsOf(I, I.t, 7) }, { at6: "shut", at5: "live", cls6: 6, cls7: 0 });
  }
  // a .T share's bar at 02:00 UTC (11:00 JST, ending at the 11:30 lunch break) followed by its bar at 03:00 UTC: shut by
  // the clock rule, though the next bar opens only 1 hour later; its 01:00 bar, followed at 02:00, live. A US share's
  // bar (META at 14:30 UTC) followed one hour later by the next: live
  {
    const day = Date.parse("2024-02-05T00:00:00Z");
    const tse = handInst("4063.T", 6, day, [0, 1, 2, 3, 4].map((h) => [h, 30000, 30010, 29990, 30000]), 0);
    const us = handInst("META", 10, day + 14 * HOUR + 30 * 60000, [0, 1, 2].map((h) => [h, 50000, 50010, 49990, 50000]), 0);
    want(".T bar before the lunch break; a US share's bar an hour before the next", { tse2: lab(tse, 2), tse2next: nextOf(tse, 2), tse1: lab(tse, 1), us0: lab(us, 0), us0next: nextOf(us, 0) }, { tse2: "shut", tse2next: 3, tse1: "live", us0: "live", us0next: 1 });
  }
  return n;
};

// ---- check 1: the look-ahead ---------------------------------------------------------------------------------------

// everything read at bar n's close from the arrays given: the guide (every number), ATR(n), the signals and their
// sides, the triangle flag, the hour class and the close's entry prices (BUY and SELL)
const readAt = (I: Inst, a: Pick<Inst, "t" | "h" | "l" | "c" | "bc" | "ac">, n: number): string => {
  const w = windowOf(a.h, a.l, a.c, n);
  const g = guideOf(w);
  const atr = atrOf(w);
  const mk = masksOf(g);
  const sm = setMasksOf(mk.broke, mk.tri, g.dir);
  const share = I.group === "shares";
  const eb = share ? Math.round(a.c[n] * I.scale) : Math.round(a.ac[n] * I.scale);
  const es = share ? Math.round(a.c[n] * I.scale) : Math.round(a.bc[n] * I.scale);
  return `${guideStr(g)} atr ${atr} broke ${mk.broke} tri ${mk.tri} flow ${sm.flow.join(",")} fade ${sm.fade.join(",")} cls ${clsOf(I, a.t, n)} E ${eb},${es}`;
};

const PRICE_KEYS = ["o", "h", "l", "c", "bo", "bh", "bl", "bc", "ao", "ah", "al", "ac"] as const;
const sameBars = (x: Inst, y: Inst, n: number): string | null => {
  for (let j = 0; j <= n; j++) {
    if (x.t[j] !== y.t[j]) return `the time of bar ${j}`;
    if (x.flat[j] !== y.flat[j]) return `flat at ${isoZ(x.t[j])}`;
    for (const k of PRICE_KEYS) if (x[k][j] !== y[k][j]) return `${k} at ${isoZ(x.t[j])}`;
  }
  return null;
};

// what the study itself stored at judged bar q, in readAt's words (the guide's own numbers are not stored: readAt's
// whole guide on the instrument's arrays stands for them, and its masks, ATR, class and entries are held against these)
const storedAt = (s: Study, q: number): string => {
  const k = 2 * q;
  return `atr ${s.ap[q]} has ${s.has[q]} broke ${s.broke[q]} tri ${s.tri[q] === 1} flow ${s.flowIn[k]},${s.flowIn[k + 1]} fade ${s.fadeIn[k]},${s.fadeIn[k + 1]} move ${s.move[q] ? "up" : "down"} cls ${s.cls[q]} E ${s.A.E[k]},${s.A.E[k + 1]}`;
};
const storedOf = (I: Inst, a: Pick<Inst, "t" | "h" | "l" | "c" | "bc" | "ac">, n: number): string => {
  const w = windowOf(a.h, a.l, a.c, n);
  const g = guideOf(w);
  const mk = masksOf(g);
  const sm = setMasksOf(mk.broke, mk.tri, g.dir);
  const share = I.group === "shares";
  const eb = share ? Math.round(a.c[n] * I.scale) : Math.round(a.ac[n] * I.scale);
  const es = share ? Math.round(a.c[n] * I.scale) : Math.round(a.bc[n] * I.scale);
  return `atr ${atrOf(w) * I.scale} has ${mk.has} broke ${mk.broke} tri ${mk.tri} flow ${mk.broke ? sm.flow.join(",") : "0,0"} fade ${mk.broke ? sm.fade.join(",") : "0,0"} move ${g.dir} cls ${clsOf(I, a.t, n)} E ${eb},${es}`;
};

const checkLookAhead = async (s: Study, rebuild: ((cut: number) => Promise<Inst>) | null, bad: (m: string) => void) => {
  const I = s.I;
  const qOf = new Map<number, number>();
  for (let q = 0; q < s.Q; q++) qOf.set(s.n[q], q);
  const at = new Set<number>(s.sigQ.map((q) => s.n[q]));
  for (let q = 0; q < s.Q; q++) if ((s.n[q] - s.n0) % LOOK_EVERY === 0) at.add(s.n[q]);
  let compared = 0;
  let rebuilt = 0;
  for (const n of [...at].sort((a, b) => a - b)) {
    where.sym = I.sym;
    where.t = I.t[n];
    const here = `${I.sym} ${isoZ(I.t[n])}`;
    const full = readAt(I, I, n);
    // (i) on the instrument's arrays: what the study stored
    if (storedOf(I, I, n) !== storedAt(s, qOf.get(n)!)) bad(`${here}: the reading on the instrument's arrays differs from what the study stored`);
    // (ii) the arrays cut after n
    const cut = { t: I.t.subarray(0, n + 1), h: I.h.subarray(0, n + 1), l: I.l.subarray(0, n + 1), c: I.c.subarray(0, n + 1), bc: I.bc.subarray(0, n + 1), ac: I.ac.subarray(0, n + 1) };
    if (readAt(I, cut, n) !== full) bad(`${here}: the reading on the arrays cut after the bar differs`);
    // (iii) every price of every bar after n that the reading takes (the chart's high, low and close and the bid and ask
    // closes) moved by a factor of its own bar (mulberry32(99), one a bar, in order); the opens and the bid and ask highs
    // and lows are not handed to it, and the times are not moved
    const rnd = mulberry32(LOOK_SEED);
    const moved = { t: I.t, h: I.h.slice(), l: I.l.slice(), c: I.c.slice(), bc: I.bc.slice(), ac: I.ac.slice() };
    for (let j = n + 1; j < I.N; j++) {
      const f = 1 + (rnd() - 0.5) * 0.1;
      moved.h[j] *= f;
      moved.l[j] *= f;
      moved.c[j] *= f;
      moved.bc[j] *= f;
      moved.ac[j] *= f;
    }
    if (readAt(I, moved, n) !== full) bad(`${here}: the reading with every bar after it moved differs`);
    compared++;
    // (iv) the bars rebuilt from the raw input with every row or point at or after T(n) removed
    if (rebuild) {
      const r = await rebuild(I.t[n] + HOUR);
      rebuilt++;
      if (r.N !== n + 1) bad(`${here}: the bars rebuilt from the input before the bar's close are ${r.N}, not ${n + 1}`);
      else {
        const d = sameBars(I, r, n);
        if (d !== null) bad(`${here}: the bars rebuilt from the input before the bar's close: ${d} differs`);
      }
    }
  }
  // no trade at the close follows a bar at or before n; a trade at the next open follows from its bar m > n
  for (let q = 0; q < s.Q; q++) {
    const n = s.n[q];
    for (const side of [BUY, SELL]) {
      const k = 2 * q + side;
      const here = `${I.sym} ${isoZ(I.t[n])} ${SIDE_NAME[side]}`;
      if (s.A.out[k] !== OPEN && !(s.A.bars[k] >= 1)) bad(`${here}: (A) at the close goes out at or before its own bar`);
      if (s.A.out[k] === OPEN && n + s.A.bars[k] !== I.N - 1) bad(`${here}: (A) open not valued at the last bar`);
      s.sizes.forEach((_, z) => {
        if (s.A.bOut[z][k] === TP && !(s.A.bBars[z][k] >= 1)) bad(`${here}: (B) at the close reaches its target at or before its own bar`);
      });
      const m = s.m[q];
      if (m >= 0) {
        if (!(m > n)) bad(`${here}: the next open's bar is not after the signal bar`);
        if (s.X.out[k] !== OPEN && !(n + s.X.bars[k] >= m)) bad(`${here}: (A) at the next open goes out before its bar m`);
        s.sizes.forEach((_, z) => {
          if (s.X.bOut[z][k] === TP && !(n + s.X.bBars[z][k] >= m)) bad(`${here}: (B) at the next open reaches its target before its bar m`);
        });
      } else if (s.X.out[k] !== NONE) bad(`${here}: a next-open trade without a next bar`);
    }
  }
  return { compared, rebuilt };
};

// ---- check 7: the counts add up --------------------------------------------------------------------------------------

const checkCounts = (sum: Summary, studies: Array<Study | null>, rowsText: string, bad: (m: string) => void): number => {
  let n = 0;
  const ok = (c: boolean, m: string) => {
    n++;
    if (!c) bad(m);
  };
  for (const sc of sum.scopes) {
    const sts = SCOPES.find((z) => z.name === sc.scope)!.members.map((ii) => studies[ii]!);
    for (const hk of ["h1", "h2", "all"] as const) {
      const H = sc.halves[hk];
      const at = `${sc.scope} ${hk}`;
      const hv: Half = hk === "h1" ? 1 : hk === "h2" ? 2 : 0;
      const count = (o: Obj) => sts.reduce((a, s) => {
        let k = 0;
        for (let q = 0; q < s.Q; q++) if (keep(s, q, hv, o, false)) k++;
        return a + k;
      }, 0);
      ok(H.judged === count("a"), `${at}: judged is not the scope's judged bars in the half`);
      const objs = [["a", H.a, H.b], ["aLive", H.aLive, H.bLive], ["aNext", H.aNext, H.bNext]] as const;
      for (const [on, A, BB] of objs) {
        const gas: Array<[string, GA]> = [];
        for (const name of SETS) for (const d of DIRS) gas.push([`${name} ${d}`, A[name][d]]);
        for (const k of ["BUY", "SELL", "both"] as const) gas.push([`base ${k}`, A.base[k]]);
        for (const [gn, g] of gas) {
          ok(g.buy + g.sell === g.trades && g.tp + g.sl + g.amb + g.open === g.trades, `${at} ${on} ${gn}: buy + sell or tp + sl + amb + open is not trades`);
          if (g.overlapped !== null) ok(g.overlapped <= g.trades && g.sameHour! <= g.trades, `${at} ${on} ${gn}: overlapped or sameHour above trades`);
          ok(g.entryShut <= g.trades, `${at} ${on} ${gn}: entryShut above trades`);
          if (on === "aLive") ok(g.entryShut === 0, `${at} aLive ${gn}: a shut trade among the live ones`);
        }
        for (const name of SETS) ok(A[name].flow.trades === A[name].fade.trades && A[name].flow.buy === A[name].fade.sell, `${at} ${on} ${name}: flow and fade do not have the same trades, or flow's buy is not fade's sell`);
        const base = A.base;
        const judged = count(on);
        ok(base.BUY.trades === judged && base.SELL.trades === judged && base.both.trades === 2 * judged, `${at} ${on}: the baseline's BUY and SELL are not each the judged bars, or both not twice`);
        if (on === "aLive") {
          for (const name of SETS) for (const d of DIRS) ok(A[name][d].trades === H.a[name][d].trades - H.a[name][d].entryShut, `${at} aLive ${name} ${d}: not a's trades less entryShut`);
          ok(base.BUY.trades === H.a.base.BUY.trades - H.a.base.BUY.entryShut, `${at} aLive: the baseline is not the live judged bars`);
        }
        for (const [key, B] of Object.entries(BB)) {
          for (const name of SETS) for (const d of DIRS) {
            const gb = B[name][d];
            const ga = A[name][d];
            ok(gb.trades === ga.trades && gb.buy === ga.buy && gb.sell === ga.sell && gb.tp + gb.open === gb.trades, `${at} ${on} ${key} ${name} ${d}: GB's trades, buy, sell or tp + open`);
          }
          for (const k of ["BUY", "SELL", "both"] as const) ok(B.base[k].trades === A.base[k].trades && B.base[k].tp + B.base[k].open === B.base[k].trades, `${at} ${on} ${key} base ${k}: GB's trades or tp + open`);
        }
      }
      for (const [rn, Q, A] of [["rand", H.rand, H.a], ["randNext", H.randNext, H.aNext]] as const) {
        if (!Q) continue;
        for (const name of SETS) for (const d of DIRS) for (const kind of ["uniform", "hour", "shift"] as const) {
          const ra = Q[name][d][kind];
          const g = A[name][d];
          if (ra) ok(ra.n === g.trades && ra.buy === g.buy && ra.sell === g.sell, `${at} ${rn} ${name} ${d} ${kind}: n, buy or sell is not the set's`);
          else if (kind !== "shift") ok(g.trades === 0, `${at} ${rn} ${name} ${d} ${kind}: no draws for a set with trades`);
        }
      }
    }
  }
  // the rows: the signal bars × 2 × the sizes; aCut set exactly on the half-1 rows
  const lines = rowsText.split("\n").filter((x) => x !== "").slice(1);
  let want = 0;
  for (const s of studies) if (s) want += s.sigQ.length * 2 * s.sizes.length;
  ok(lines.length === want, `rows.csv has ${lines.length} rows, the signal bars × 2 × the sizes are ${want}`);
  const hi = HEADER.split(",");
  for (const line of lines) {
    const f = line.split(",");
    const half = f[hi.indexOf("half")];
    const cut = f[hi.indexOf("aCut")];
    if ((half === "1") !== (cut !== "")) {
      ok(false, `${f[0]} ${f[2]}: aCut is not set exactly on the half-1 rows`);
      break;
    }
  }
  for (const I of sum.instruments) {
    const s = studies[INSTRUMENTS.indexOf(I.sym)]!;
    let sides = 0;
    for (const q of s.sigQ) sides += s.bothSides[q] ? 2 : 1;
    ok(I.trades.any === sides, `${I.sym}: trades.any is not the distinct sides of the signal bars`);
    ok(I.judged + I.short + I.flatSkipped + s.before === I.bars, `${I.sym}: judged + short + flatSkipped + the bars before the start is not bars`);
    ok(I.judgedH1 + I.judgedH2 === I.judged && I.judgedLive + I.judgedShut === I.judged, `${I.sym}: the halves or the labels do not add up to judged`);
  }
  return n;
};

// ---- a run: the stops, the study, the files -------------------------------------------------------------------------

// the stops every run makes on its instruments: short 0, a judged bar in each half
const stopsOf = (studies: Array<Study | null>) => {
  for (const s of studies) {
    if (!s) continue;
    if (s.short !== 0) throw new Stop(`${s.I.sym}: ${s.short} bars from the start with fewer than 119 bars before them (short must be 0)`);
    if (!s.half.includes(1) || !s.half.includes(2)) throw new Stop(`${s.I.sym}: no judged bar in ${s.half.includes(1) ? "half 2" : "half 1"}`);
  }
};

const studyAll = (insts: Array<Inst | null>) => {
  const studies = insts.map((I) => (I ? studyOf(I) : null));
  stopsOf(studies);
  return studies;
};

interface Written {
  studies: Array<Study | null>;
  summary: Summary;
  rows: string;
  json: string;
}
const writtenOf = (studies: Array<Study | null>): Written => {
  const summary = summaryOf(studies);
  return { studies, summary, rows: rowsOf(studies), json: JSON.stringify(summary, null, 1) };
};

const newBad = () => {
  const st = { fail: 0 };
  const bad = (msg: string) => {
    st.fail++;
    if (st.fail <= 40) console.log(`  CHECK FAILED: ${msg}`);
  };
  return { st, bad };
};

// check 1 over every instrument, then the study and check 7; the outcome lines only
const checkedRun = async (label: string, loaded: Loaded, bad: (m: string) => void): Promise<Written> => {
  const studies = studyAll(loaded.insts);
  let compared = 0;
  let rebuilt = 0;
  const t0 = performance.now();
  const secs: string[] = [];
  for (let ii = 0; ii < INSTRUMENTS.length; ii++) {
    const s = studies[ii];
    if (!s) continue;
    const t1 = performance.now();
    const r = await checkLookAhead(s, loaded.rebuild[ii], bad);
    compared += r.compared;
    rebuilt += r.rebuilt;
    secs.push(`${s.I.sym} ${((performance.now() - t1) / 1000).toFixed(1)}`);
  }
  console.log(`${label}: check 1 (look-ahead): ${compared} bars read on the arrays whole, cut after the bar and with every later bar moved; ${rebuilt} of them also rebuilt from the files' rows before the bar's close${rebuilt ? "" : " (a walk in memory: no files)"} (${((performance.now() - t0) / 1000).toFixed(0)} s: ${secs.join(", ")})`);
  const t2 = performance.now();
  const w = writtenOf(studies);
  console.log(`${label}: the summary computed (${((performance.now() - t2) / 1000).toFixed(0)} s)`);
  const c = checkCounts(w.summary, studies, w.rows, bad);
  console.log(`${label}: check 7 (the counts add up): ${c} held`);
  for (const s of studies) if (s) console.log(`${label}: ${s.I.sym}: bars ${s.I.N}, judged ${s.Q} (before the start ${s.before}, short ${s.short}, flat hours skipped ${s.flatSkipped}), signal bars ${s.sigQ.length}`);
  return w;
};

// ---- MODE=null: the walks' gaps and the call ------------------------------------------------------------------------

const naOf = (H: H, name: SetName, d: Dir) => {
  const g = H.a[name][d];
  const r = H.rand![name][d];
  return { trades: g.trades, excess: r.hour ? r.hour.excess : null, pUniform: r.uniform ? r.uniform.pRWorst : null, pHour: r.hour ? r.hour.pRWorst : null, pShift: r.shift ? r.shift.pRWorst : null };
};
const walkEntryOf = (seed: number, sum: Summary) => {
  const gaps: Record<string, unknown> = {};
  for (const sc of sum.scopes) {
    const per: Record<string, unknown> = {};
    for (const name of SETS) {
      const ng = (d: Dir) => {
        const b: Record<string, unknown> = {};
        for (const [key, B] of Object.entries(sc.halves.all.b)) b[key] = { trades: B[name][d].trades, plGap: B[name][d].plGap, winGap: B[name][d].winGap };
        return { h1: naOf(sc.halves.h1, name, d), h2: naOf(sc.halves.h2, name, d), b };
      };
      per[name] = { flow: ng("flow"), fade: ng("fade"), paired: { h1: sc.halves.h1.a[name].paired, h2: sc.halves.h2.a[name].paired } };
    }
    gaps[sc.scope] = per;
  }
  const ch = sum.selection.chosen;
  const cf = sum.confirm;
  return {
    seed,
    chosen: ch,
    confirm: cf ? { trades: cf.trades, excess: cf.excess, pUniform: cf.pUniform, pHour: cf.pHour, pShift: cf.pShift, aboveDraws: cf.aboveDraws } : null,
    gaps,
  };
};

// ---- MODE=print ---------------------------------------------------------------------------------------------------

const f2 = (v: Num | undefined, k = 2) => (v === null || v === undefined ? "-" : v.toFixed(k));
const sg = (v: Num | undefined, k = 3) => (v === null || v === undefined ? "-" : `${v >= 0 ? "+" : ""}${v.toFixed(k)}`);
// the decimals of a value in a scope's unit: a share's percent to at most two (check 11: a share's percent at full
// digits gives its entry back), pips and dollars as asked
const dOf = (unit: Unit, k: number) => (unit === "pct" ? Math.min(k, 2) : k);
const EXPLORE = "(exploration, not a result)";

interface NullFile {
  meta: Record<string, unknown> & { seeds: number[]; extraSeeds: number[] };
  walks: Array<ReturnType<typeof walkEntryOf>>;
  chosenWalks: { group: Group; set: SetName; dir: Dir; seeds: number[]; excess: Num[]; excessPre: Num[] } | null;
  call: CallOut | null;
}
interface CallOut {
  group: Group;
  set: SetName;
  dir: Dir;
  excess: Num;
  walksMax: Num;
  walksN: number;
  pUniform: Num;
  pHour: Num;
  pShift: Num;
  aboveDraws: boolean;
  confirmed: boolean;
  pre: { excess: Num; walksMax: Num; walksN: number; pUniform: Num; pHour: Num; pShift: Num; aboveDraws: boolean; confirmed: boolean };
}

const callOf = (F: NonNullable<Summary["confirm"]>, cw: NonNullable<NullFile["chosenWalks"]>): CallOut => {
  const band = (xs: Num[]) => {
    const v = xs.filter((x): x is number => x !== null);
    return { walksMax: maxOf(v), walksN: v.length };
  };
  const full = band(cw.excess);
  const pre = band(cw.excessPre);
  const conf = (above: boolean, ex: Num, b: { walksMax: Num; walksN: number }) => above && b.walksN >= 1 && ex !== null && b.walksMax !== null && ex > b.walksMax;
  return {
    group: F.group, set: F.set, dir: F.dir, excess: F.excess, walksMax: full.walksMax, walksN: full.walksN, pUniform: F.pUniform, pHour: F.pHour, pShift: F.pShift, aboveDraws: F.aboveDraws,
    confirmed: conf(F.aboveDraws, F.excess, full),
    pre: { excess: F.pre.excess, walksMax: pre.walksMax, walksN: pre.walksN, pUniform: F.pre.pUniform, pHour: F.pre.pHour, pShift: F.pre.pShift, aboveDraws: F.pre.aboveDraws, confirmed: conf(F.pre.aboveDraws, F.pre.excess, pre) },
  };
};

const readJsonIfAny = async <T>(path: string): Promise<T | null> => {
  try {
    return JSON.parse(await Deno.readTextFile(path)) as T;
  } catch (e) {
    if (e instanceof Deno.errors.NotFound) return null;
    throw e;
  }
};
const sameMeta = (a: Record<string, unknown>, b: Record<string, unknown>) => {
  const strip = (m: Record<string, unknown>) => {
    const { seeds: _s, extraSeeds: _e, ...rest } = m;
    return JSON.stringify(rest);
  };
  return strip(a) === strip(b);
};

const printAll = (s: Summary, nul: NullFile | null, early: Summary | null) => {
  const say = (x: string) => console.log(x);
  const nulOk = nul && sameMeta(nul.meta, s.meta as unknown as Record<string, unknown>) ? nul : null;

  // the walks' band (the lowest and highest of the walks of NULL_SEEDS), printed right after the number it bounds and
  // named: the hour excess and paired (halves 1 and 2 at the close), plGap and winGap ((B) at the close, the whole
  // period); the walks' excess is the hour draws', so the uniform and shift excess have none. The band is shown at the
  // decimals of the number it bounds (rounding keeps the order, so a number inside the band never reads as outside
  // it); where the number's shown digits equal an edge's, the band also says which side the number is on, from the
  // unrounded numbers
  const bandText = (label: string, vs: number[], x: Num, k: number) => {
    if (!vs.length) return ` (walks' ${label} -)`;
    const lo = Math.min(...vs);
    const hi = Math.max(...vs);
    const r = (v: number) => Number(v.toFixed(k));
    const edge = x !== null && (r(x) === r(lo) || r(x) === r(hi));
    const side = x === null ? "" : x < lo ? "below the band" : x > hi ? "above the band" : "inside";
    return ` (walks' ${label} ${sg(lo, k)}..${sg(hi, k)}${edge ? `; on an edge at these digits: ${side}` : ""})`;
  };
  const band = (sc: string, name: SetName, d: Dir | null, h: "h1" | "h2", f: "excess" | "paired", x: Num) => {
    if (!nulOk) return "";
    const vs = nulOk.walks.map((w) => {
      const g = (w.gaps as Record<string, Record<string, { flow: Record<string, { excess: Num }>; fade: Record<string, { excess: Num }>; paired: Record<string, Num> }>>)[sc][name];
      return f === "paired" ? g.paired[h] : g[d!][h].excess;
    }).filter((v): v is number => v !== null);
    return bandText(f === "paired" ? "paired" : "hour excess", vs, x, 3);
  };
  // `k` the decimals the (B) line shows the gap at
  const bBand = (sc: string, name: SetName, d: Dir, key: string, f: "plGap" | "winGap", x: Num, k: number) => {
    if (!nulOk) return "";
    const vs = nulOk.walks.map((w) => (w.gaps as Record<string, Record<string, Record<string, { b: Record<string, Record<string, Num>> }>>>)[sc][name][d].b[key]?.[f] ?? null).filter((v): v is number => v !== null);
    return bandText(f, vs, x, k);
  };
  // winGap (percent points of trades) to two decimals, its band the same
  const WIN_GAP_K = 2;
  const gaLine = (g: GA, A: AObj, unit: Unit) => `trades ${g.trades} (BUY ${g.buy}, SELL ${g.sell}) apart ${g.overlapped === null ? "-" : g.trades - g.overlapped} (mean ${sg(g.apartRWorstMean)}) sameHour ${g.sameHour ?? "-"} shut ${g.entryShut}; win ${f2(g.winWorst, 1)}/${f2(g.winBest, 1)}%; R ${sg(g.rWorstMean)}/${sg(g.rBestMean)} mix ${sg(g.rWorstMix)} (BUY ${sg(A.base.BUY.rWorstMean)}, SELL ${sg(A.base.SELL.rWorstMean)}); in the unit ${sg(g.plWorstMean, dOf(unit, 3))}/${sg(g.plBestMean, dOf(unit, 3))}; open ${g.open} R sum ${sg(g.openRSum, 2)}; bars median ${f2(g.barsMedian, 1)}; cost ${f2(g.costMean, 3)}`;
  const days = (x: Num) => f2(x === null ? null : x / 24, 0);
  // what every (B) line says: take profit, no stop; the entry it was made at; the trade-days held of its own GB
  const common = (x: GB, unit: Unit, next: boolean) => `take profit, no stop; limit orders not filled: 0 (every entry at ${next ? "the next bar's open" : "the close"}); swap, financing and dividends not counted: ${days(x.hoursHeld)} trade-days held (BUY ${days(x.hoursHeldBuy)}, SELL ${days(x.hoursHeldSell)})${unit === "pct" ? "; no spread, commission or dividend; at 0.1% the spread may be much of the target (not measured)" : ""}`;
  // a (B) line; `wb`, `pb` the walks' winGap and plGap bands (the whole period at the close only)
  const bLine = (x: GB, base: { BUY: GB; SELL: GB }, unit: Unit, wb: string, pb: string) => {
    const k = dOf(unit, 3);
    const k1 = dOf(unit, 1);
    return `trades ${x.trades} (BUY ${x.buy}, SELL ${x.sell}); win ${f2(x.win, 1)}% mix ${f2(x.winMix, 1)} winGap ${sg(x.winGap, WIN_GAP_K)}${wb}; P/L a trade ${sg(x.plMean, k)} ${unit} mix ${sg(x.plMix, k)} plGap ${sg(x.plGap, k)}${pb}; open: mean ${sg(x.openPlMean, k)} mix ${sg(x.openPlMeanMix, k)}, ${x.open} (${f2(x.openShare, 1)}% mix ${f2(x.openShareMix, 1)}), sum ${sg(x.openPlSum, k1)}, worst ${sg(x.openPlWorst, k1)}; mae max ${f2(x.maeMax, k1)}; tp hours median ${f2(x.tpHoursMedian, 0)} max ${f2(x.tpHoursMax, 0)}; open hours median ${f2(x.openHoursMedian, 0)} (BUY ${f2(x.openHoursMedianBuy, 0)}, SELL ${f2(x.openHoursMedianSell, 0)}) max ${f2(x.openHoursMax, 0)}; baselines BUY win ${f2(base.BUY.win, 1)}% P/L ${sg(base.BUY.plMean, k)}, SELL win ${f2(base.SELL.win, 1)}% P/L ${sg(base.SELL.plMean, k)}`;
  };
  // a scope's (B) at the close: the line with its bands, beside it the run with END a week earlier, and the companions
  const bClose = (sc: ScopeOut, h: "h1" | "h2" | "all", name: SetName, d: Dir, key: string) => {
    const x = sc.halves[h].b[key][name][d];
    const e = early ? early.scopes.find((z) => z.scope === sc.scope)?.halves[h].b[key]?.[name][d] ?? null : null;
    const wb = h === "all" ? bBand(sc.scope, name, d, key, "winGap", x.winGap, WIN_GAP_K) : "";
    const pb = h === "all" ? bBand(sc.scope, name, d, key, "plGap", x.plGap, dOf(sc.unit, 3)) : "";
    return `${bLine(x, sc.halves[h].b[key].base, sc.unit, wb, pb)}; END a week earlier: P/L ${sg(e?.plMean, dOf(sc.unit, 3))} open ${e ? e.open : "-"} sum ${sg(e?.openPlSum, dOf(sc.unit, 1))}; ${common(x, sc.unit, false)}`;
  };

  // 1. the data lines (check 10, as summary.json holds them): each instrument's last bar in this run and in the run with
  // END a week earlier
  say("== 1. the data (no price; every percent in this print to at most two decimals)");
  say(`meta ${JSON.stringify(s.meta)}`);
  say(early ? `the run with END a week earlier: ${OUT_EARLY}/summary.json (END ${early.meta.end})` : `the run with END a week earlier: no ${OUT_EARLY}/summary.json`);
  for (const I of s.instruments) {
    const e = early ? early.instruments.find((x) => x.sym === I.sym) ?? null : null;
    const apart = e && I.last !== null && e.last !== null ? `, ${f2((Date.parse(I.last) - Date.parse(e.last)) / HOUR, 0)} hours apart` : "";
    say(`${I.sym} (${I.group}): bars ${I.bars} ${I.first} .. ${I.last} (its last bar in the run with END a week earlier ${e ? e.last : "-"}${apart}); judged ${I.judged} from ${I.from} to ${I.to} (half 1 ${I.judgedH1}, half 2 ${I.judgedH2}; live ${I.judgedLive}, shut ${I.judgedShut}; no next bar ${I.noNext}); short ${I.short}, flat hours skipped ${I.flatSkipped}; the last bar of half 1 opens ${I.lastH1}${I.bigMoves !== null ? `; moves over 15% ${I.bigMoves}` : ""}${I.gold ? `; gold ${JSON.stringify(I.gold)}` : ""}`);
    if (I.group === "gold") say(`${I.sym}: gold ends at its own last hour when Dukascopy has no file for END's month yet: its two runs then differ by less than a week, and its week-earlier comparison spans only from the early END to its last bar`);
  }
  if (nul && !nulOk) say(`null.json is for another run (its meta differs from summary.json's): the walks are not shown`);
  // 2. what chance alone gives
  say("== 2. what chance alone gives (before any table)");
  const cells: Array<{ sc: string; name: SetName; d: Dir; h: "h1" | "h2"; q: QD; ex: Num }> = [];
  for (const sc of s.scopes) for (const h of ["h1", "h2"] as const) for (const name of SETS) for (const d of DIRS) {
    const q = sc.halves[h].rand![name][d];
    cells.push({ sc: sc.scope, name, d, h, q, ex: q.hour ? q.hour.excess : null });
  }
  for (const kind of ["uniform", "hour", "shift"] as const) {
    const live = cells.filter((c) => c.q[kind] !== null);
    const M = live.length;
    const hi = live.filter((c) => c.q[kind]!.pRWorst >= 97.5).length;
    const lo = live.filter((c) => c.q[kind]!.pRWorst <= 2.5).length;
    const walkMed = (f: (p: number) => boolean) => {
      if (!nulOk) return "-";
      const per = nulOk.walks.map((w) => {
        let k = 0;
        for (const sc of Object.values(w.gaps) as Array<Record<string, { flow: { h1: Record<string, Num>; h2: Record<string, Num> }; fade: { h1: Record<string, Num>; h2: Record<string, Num> } }>>) {
          for (const set of Object.values(sc)) for (const d of DIRS) for (const h of ["h1", "h2"] as const) {
            const p = set[d][h][kind === "uniform" ? "pUniform" : kind === "hour" ? "pHour" : "pShift"];
            if (p !== null && f(p)) k++;
          }
        }
        return k;
      });
      return f2(medianOf(per), 1);
    };
    say(`${kind}: cells at pRWorst >= 97.5: ${hi} of ${M} (about 2.5% of ${M} with no edge; median over the walks: ${walkMed((p) => p >= 97.5)})`);
    say(`${kind}: cells at pRWorst <= 2.5: ${lo} of ${M} (about 2.5% of ${M} with no edge; median over the walks: ${walkMed((p) => p <= 2.5)})`);
  }
  if (nulOk) {
    let outside = 0;
    let M = 0;
    for (const c of cells) {
      if (c.ex === null) continue;
      const vs = nulOk.walks.map((w) => (w.gaps as Record<string, Record<string, Record<string, Record<string, { excess: Num }>>>>)[c.sc][c.name][c.d][c.h].excess).filter((x): x is number => x !== null);
      if (vs.length === 0) continue;
      M++;
      if (c.ex < Math.min(...vs) || c.ex > Math.max(...vs)) outside++;
    }
    say(`outside the walks' range (the hour excess): ${outside} of ${M} (about 2 in ${nulOk.walks.length + 1} with no edge)`);
    say(`the draws on the walks (check 3): aboveDraws true on ${nulOk.walks.filter((w) => w.confirm && w.confirm.aboveDraws).length} of ${nulOk.walks.length} walks (a walk has nothing to find: each such walk is a false call by the draws alone)`);
    for (const kind of ["pUniform", "pHour", "pShift"] as const) {
      let all = 0, hi = 0, lo = 0;
      for (const w of nulOk.walks) {
        for (const sc of Object.values(w.gaps) as Array<Record<string, Record<string, Record<string, Record<string, Num>>>>>) {
          for (const set of Object.values(sc)) for (const d of DIRS) for (const h of ["h1", "h2"]) {
            const p = set[d][h][kind];
            if (p === null) continue;
            all++;
            if (p >= 97.5) hi++;
            if (p <= 2.5) lo++;
          }
        }
      }
      say(`the walks' (walk, scope, set, direction, half) cells, ${kind}: at >= 97.5 ${hi} of ${all} (${f2(all ? (100 * hi) / all : null, 1)}%), at <= 2.5 ${lo} (${f2(all ? (100 * lo) / all : null, 1)}%) (each about 2.5% if the draws fit the walks)`);
    }
  } else say("no driftless walks for this run: the gaps have no measure of their noise");
  // 3. the candidates and the chosen variant
  say("== 3. the choice on half 1 (cut follow, hour draws; written before any number)");
  for (const c of s.selection.candidates) say(`${c.group.padEnd(6)} ${c.set.padEnd(11)} ${c.dir}: trades ${c.trades} crossMid ${c.crossMid} rCutMean ${sg(c.rCutMean)} rCutDrawMean ${sg(c.rCutDrawMean)} rCutDrawSd ${f2(c.rCutDrawSd, 4)} score ${sg(c.score)}`);
  const ch = s.selection.chosen;
  say(ch ? `chosen: ${ch.group} ${ch.set} ${ch.dir} (trades ${ch.trades}, score ${sg(ch.score)}); its half-1 numbers are chosen on half 1 (raised by the choice)` : "chosen: none (no variant with a score); nothing is confirmed");
  // 4. the call: on (A); then the chosen variant's (B), deciding nothing
  say("== 4. the call (half 2, the chosen variant's group, at the close): the call is on (A): take profit and stop at ATR × 1, in R; not the owner's way (no stop), whose (B) decides nothing");
  const F = s.confirm;
  // null.json's call, when it is for summary.json's chosen variant
  const call0 = nulOk?.call ?? null;
  const call = call0 && F && call0.group === F.group && call0.set === F.set && call0.dir === F.dir ? call0 : null;
  if (call0 && !call) say("null.json's call is for another variant than summary.json's: not shown");
  // with no call to read, or walksN 0, the call is not confirmed; the bracket gives the reason that holds: "the walks
  // gave no band" only for walksN 0
  const noCall = !nul ? `no ${OUT}/null.json` : !nulOk ? "null.json is for another run" : !call0 ? "null.json holds no call" : !call ? "null.json's call is for another variant" : null;
  const verdict = (c: { confirmed: boolean; walksN: number } | null, yes: string) => (c && c.walksN >= 1 ? (c.confirmed ? yes : "not confirmed") : `not confirmed (${c ? "the walks gave no band" : noCall})`);
  if (F) {
    const base = s.scopes[GROUP_ZI[F.group]].halves.h2.a.base;
    // pUniform, pHour and pShift to two decimals, excess and walksMax to six: which side of 97.5 and which is larger
    say(`${F.group} ${F.set} ${F.dir}: trades ${F.trades} (BUY ${F.buy}, SELL ${F.sell}); rWorstMean ${sg(F.rWorstMean)} rWorstMix ${sg(F.rWorstMix)} (BUY baseline ${sg(base.BUY.rWorstMean)}, SELL ${sg(base.SELL.rWorstMean)}); excess ${sg(F.excess, 6)}; pUniform ${f2(F.pUniform)} pHour ${f2(F.pHour)} pShift ${f2(F.pShift)} aboveDraws ${F.aboveDraws}; walksMax ${sg(call?.walksMax, 6)} walksN ${call ? call.walksN : "-"}: ${verdict(call, "confirmed on the second half")}; the next open's pHour ${f2(F.nextPHour)} (decides nothing)`);
    say(`  without the weeks from RULES_SEEN on (the rules were made on charts from November 2026; not a second call): trades ${F.pre.trades} rWorstMean ${sg(F.pre.rWorstMean)} excess ${sg(F.pre.excess, 6)} pUniform ${f2(F.pre.pUniform)} pHour ${f2(F.pre.pHour)} pShift ${f2(F.pre.pShift)} aboveDraws ${F.pre.aboveDraws} walksMax ${sg(call?.pre.walksMax, 6)} walksN ${call ? call.pre.walksN : "-"}: ${verdict(call ? call.pre : null, "confirmed")}`);
    // the chosen variant's (B) at the close, its group, half 2, one line a size, with every companion of the tables
    const zs = s.scopes[GROUP_ZI[F.group]];
    for (const key of Object.keys(zs.halves.h2.b)) say(`${zs.scope} h2 ${F.set} ${F.dir} (B) ${key} close: ${bClose(zs, "h2", F.set, F.dir, key)}; (B) decides nothing`);
  } else say("no chosen variant: no call");
  say(`run ${env("GITHUB_RUN_ID", "-")} commit ${env("GITHUB_SHA", "-")}; the run of record is the first real run in which every Python step agrees and check 12 holds`);
  // 5. the exploration tables
  say(`== 5. the exploration tables ${EXPLORE}`);
  say(nulOk ? `the walks' band (the lowest and highest of the ${nulOk.walks.length} walks of NULL_SEEDS) is printed right after the number it bounds, named and at that number's decimals (where the digits equal an edge's, "on an edge at these digits" says which side the number is on): the hour excess and paired (halves 1 and 2), plGap and winGap ((B) at the close, the whole period); the walks' excess is the hour draws', so the walks give no band for the uniform and shift excess` : "no driftless walks for this run: no band beside any number");
  for (const sc of s.scopes) {
    for (const h of ["h1", "h2", "all"] as const) {
      const H = sc.halves[h];
      for (const name of SETS) for (const d of DIRS) {
        const g = H.a[name][d];
        const q = H.rand ? H.rand[name][d] : null;
        const raised = ch && h === "h1" && sc.scope === ch.group && name === ch.set && d === ch.dir ? " chosen on half 1 (raised by the choice)" : "";
        const kinds = q && h !== "all"
          ? "; " + (["uniform", "hour", "shift"] as const).map((k) => {
            const r = q[k];
            return `${k} excess ${r ? `${sg(r.excess)}${k === "hour" ? band(sc.scope, name, d, h, "excess", r.excess) : ""} pRWorst ${f2(r.pRWorst)}` : "-"}`;
          }).join(", ")
          : "";
        say(`${sc.scope} ${h} ${name} ${d} (A) close: ${gaLine(g, H.a, sc.unit)}; draws' cost ${f2(q?.hour?.costDrawMean, 3)}${kinds}; paired ${sg(H.a[name].paired)}${h !== "all" ? band(sc.scope, name, null, h, "paired", H.a[name].paired) : ""}${raised} ${EXPLORE}`);
        say(`${sc.scope} ${h} ${name} ${d} (A) live only: ${gaLine(H.aLive[name][d], H.aLive, sc.unit)} ${EXPLORE}`);
        const qn = H.randNext ? H.randNext[name][d] : null;
        say(`${sc.scope} ${h} ${name} ${d} (A) next open: ${gaLine(H.aNext[name][d], H.aNext, sc.unit)}${qn ? `; hour excess ${qn.hour ? `${sg(qn.hour.excess)} pRWorst ${f2(qn.hour.pRWorst)}` : "-"}` : ""} ${EXPLORE}`);
        for (const key of Object.keys(H.b)) {
          say(`${sc.scope} ${h} ${name} ${d} (B) ${key} close: ${bClose(sc, h, name, d, key)} ${EXPLORE}`);
          const xl = H.bLive[key][name][d];
          say(`${sc.scope} ${h} ${name} ${d} (B) ${key} live only: ${bLine(xl, H.bLive[key].base, sc.unit, "", "")}; ${common(xl, sc.unit, false)} ${EXPLORE}`);
          const xn = H.bNext[key][name][d];
          say(`${sc.scope} ${h} ${name} ${d} (B) ${key} next open: ${bLine(xn, H.bNext[key].base, sc.unit, "", "")}; ${common(xn, sc.unit, true)} ${EXPLORE}`);
        }
      }
    }
  }
  // 6. the triangle line
  say("== 6. triangle bars (triangle here: ① and a ④ line both drawn; the lines are not tested for converging; ② breaks are included)");
  let tj = 0, j = 0, ts = 0, sb = 0;
  for (const I of s.instruments) {
    tj += I.lines.triangle;
    j += I.judged;
    ts += I.triangleSignalBars;
    sb += I.signalBars;
    say(`${I.sym}: triangle windows ${I.lines.triangle} of ${I.judged} judged (${f2(I.judged ? (100 * I.lines.triangle) / I.judged : null, 1)}%), triangle signal bars ${I.triangleSignalBars} of ${I.signalBars} (${f2(I.signalBars ? (100 * I.triangleSignalBars) / I.signalBars : null, 1)}%)`);
  }
  say(`all: triangle windows ${tj} of ${j} (${f2(j ? (100 * tj) / j : null, 1)}%), triangle signal bars ${ts} of ${sb} (${f2(sb ? (100 * ts) / sb : null, 1)}%)`);
  // 7. the walks' calibration
  say("== 7. the walks");
  say(nulOk ? `the walks' band is printed above right after each number it bounds ("(walks' ... lo..hi)", the ${nulOk.walks.length} walks of NULL_SEEDS): the hour excess, paired, plGap and winGap; none for the uniform and shift excess; aboveDraws true on ${nulOk.walks.filter((w) => w.confirm && w.confirm.aboveDraws).length} of ${nulOk.walks.length} walks` : "no walks");
  // 8. check 4's marks
  say("== 8. near 100% (check 4)");
  let marks = 0;
  for (const sc of s.scopes) for (const h of ["h1", "h2", "all"] as const) for (const on of ["a", "aLive", "aNext"] as const) {
    const A = sc.halves[h][on];
    const gs: Array<[string, GA]> = [];
    for (const name of SETS) for (const d of DIRS) gs.push([`${name} ${d}`, A[name][d]]);
    for (const k of ["BUY", "SELL", "both"] as const) gs.push([`base ${k}`, A.base[k]]);
    for (const [gn, g] of gs) {
      if (g.trades >= 30 && g.winWorst !== null && g.winWorst >= 80) {
        marks++;
        say(`${sc.scope} ${h} ${on} ${gn}: winWorst ${f2(g.winWorst, 1)}% over ${g.trades} trades: suspected first of look-ahead (CLAUDE.md): not read as a result until looked into`);
      }
    }
  }
  say(`marks: ${marks}`);
  // 9. the chosen variant on tse and us
  if (ch && ch.group === "shares") {
    say(`== 9. the chosen variant on tse and us ${EXPLORE}`);
    for (const name of ["tse", "us"]) {
      const sc = s.scopes.find((x) => x.scope === name)!;
      for (const h of ["h1", "h2"] as const) say(`${name} ${h} ${ch.set} ${ch.dir}: ${gaLine(sc.halves[h].a[ch.set][ch.dir], sc.halves[h].a, sc.unit)} ${EXPLORE}`);
    }
  }
};

// ---- the modes ------------------------------------------------------------------------------------------------------

const preamble = (bad: (m: string) => void) => {
  console.log(`period: LOAD_FROM ${isoZ(LOAD_FROM)} START ${isoZ(START)} MID ${isoZ(MID)} END ${isoZ(END)} SHARE_START ${isoZ(SHARE_START)} SHARE_MID ${isoZ(SHARE_MID)} RULES_SEEN ${isoZ(RULES_SEEN)} DRAWS ${DRAWS}`);
  console.log(`check 5 (a): the worked examples and the test values: ${checkExamples(bad)} held`);
  console.log(`check 6: the hand cases: ${handCases(bad)} held`);
};

const synthetic = async () => {
  const { st, bad } = newBad();
  preamble(bad);
  await Deno.mkdir(OUT, { recursive: true });
  await Deno.writeTextFile(`${OUT}/guides.csv`, guidesCsv());
  console.log(`check 5 (b): ${OUT}/guides.csv written (${GUIDES_N} made-up windows)`);
  for (const seed of SEEDS) {
    const dir = `${OUT}/walk${seed}`;
    const t0 = performance.now();
    const raw = walkRaw(seed);
    await writeRaw(dir, raw);
    const data: DataLines = { lines: [] };
    const files = await fromFiles({ dir: `${dir}/gmo`, fetch: false }, `${dir}/duka`, `${dir}/yahoo`, data, false);
    for (const x of data.lines) console.log(`walk ${seed}: ${x}`);
    const w = await checkedRun(`walk ${seed}`, files, bad);
    await Deno.writeTextFile(`${dir}/rows.csv`, w.rows);
    await Deno.writeTextFile(`${dir}/summary.json`, w.json);
    // check 8: the same walk in memory (the same code after the loaders)
    const mem = writtenOf(studyAll(inMemory(raw).insts));
    const same = mem.rows === w.rows && mem.json === w.json;
    console.log(`walk ${seed}: check 8: the files read back give ${same ? "the same rows.csv and summary.json as" : "OTHER BYTES THAN"} the walk in memory (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
    if (!same) bad(`walk ${seed}: the files read back differ from the walk in memory (rows.csv ${mem.rows === w.rows ? "same" : "differs"}, summary.json ${mem.json === w.json ? "same" : "differs"})`);
    console.log(`walk ${seed}: written ${dir}/rows.csv and ${dir}/summary.json`);
  }
  console.log(st.fail === 0 ? "ALL CHECKS PASSED" : `${st.fail} CHECKS FAILED`);
  if (st.fail) Deno.exit(1);
};

const real = async () => {
  const { st, bad } = newBad();
  preamble(bad);
  if (st.fail) throw new Stop(`${st.fail} checks failed before any file was read`);
  const data: DataLines = { lines: [] };
  let loaded: Loaded;
  try {
    loaded = await fromFiles({ dir: GMO_DIR, fetch: true }, DUKA_DIR, YAHOO_DIR, data, true);
  } finally {
    for (const x of data.lines) console.log(x);
  }
  const w = await checkedRun("real", loaded, bad);
  if (st.fail) throw new Stop(`${st.fail} checks failed: rows.csv and summary.json not written`);
  await Deno.mkdir(OUT, { recursive: true });
  await Deno.writeTextFile(`${OUT}/rows.csv`, w.rows);
  await Deno.writeTextFile(`${OUT}/summary.json`, w.json);
  console.log(`written ${OUT}/rows.csv and ${OUT}/summary.json (numbers printed by MODE=print only, after the Python agreed)`);
};

const nullRun = async () => {
  const { st, bad } = newBad();
  preamble(bad);
  const sum = await readJsonIfAny<Summary>(`${OUT}/summary.json`);
  if (!sum) throw new Stop(`${OUT}/summary.json is not there: MODE=null reads the chosen variant from it`);
  if (JSON.stringify(sum.meta) !== JSON.stringify(metaOf())) throw new Stop(`${OUT}/summary.json's meta is not this run's constants`);
  const ch = sum.selection.chosen;
  const walks: NullFile["walks"] = [];
  const excess: Num[] = [];
  const excessPre: Num[] = [];
  const chosenExcess = (studies: Array<Study | null>) => {
    if (!ch) return;
    excess.push(confirmOf(studies, ch, false).excess);
    excessPre.push(confirmOf(studies, ch, true).excess);
  };
  for (const seed of NULL_SEEDS) {
    const t0 = performance.now();
    const raw = walkRaw(seed);
    let w: Written;
    if (seed === 1 || seed === 2) {
      const dir = `${WALKS}/walk${seed}`;
      await writeRaw(dir, raw);
      const data: DataLines = { lines: [] };
      w = await checkedRun(`null walk ${seed}`, await fromFiles({ dir: `${dir}/gmo`, fetch: false }, `${dir}/duka`, `${dir}/yahoo`, data, false), bad);
      await Deno.writeTextFile(`${dir}/rows.csv`, w.rows);
      await Deno.writeTextFile(`${dir}/summary.json`, w.json);
    } else {
      w = await checkedRun(`null walk ${seed}`, inMemory(raw), bad);
    }
    walks.push(walkEntryOf(seed, w.summary));
    chosenExcess(w.studies);
    console.log(`null walk ${seed}: done (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
  }
  if (ch) {
    const members = SCOPES[GROUP_ZI[ch.group]].members;
    for (const seed of EXTRA_SEEDS) {
      const t0 = performance.now();
      const loaded = inMemory(walkRaw(seed, members), members);
      const studies = loaded.insts.map((I) => (I ? studyOf(I) : null));
      stopsOf(studies);
      let compared = 0;
      for (const ii of members) compared += (await checkLookAhead(studies[ii]!, null, bad)).compared;
      markSameHour(studies);
      chosenExcess(studies);
      // neither the group nor check 1's count of bars is printed (the count tells the group apart): the choice is not
      // shown before every Python step agrees (the spec's "The run of record"); a walk on which check 1 read no bar
      // fails instead
      if (compared === 0) bad(`extra walk ${seed}: check 1 read no bar`);
      console.log(`extra walk ${seed} (the chosen variant's group only, in memory): check 1 on its bars (the arrays whole, cut and moved; no files to rebuild from); done (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
    }
  }
  if (st.fail) throw new Stop(`${st.fail} checks failed: null.json not written`);
  const chosenWalks = ch ? { group: ch.group, set: ch.set, dir: ch.dir, seeds: [...NULL_SEEDS, ...EXTRA_SEEDS], excess, excessPre } : null;
  const nul: NullFile = {
    meta: { ...metaOf(), seeds: NULL_SEEDS, extraSeeds: EXTRA_SEEDS },
    walks,
    chosenWalks,
    call: sum.confirm && chosenWalks ? callOf(sum.confirm, chosenWalks) : null,
  };
  await Deno.writeTextFile(`${OUT}/null.json`, JSON.stringify(nul, null, 1));
  console.log(`written ${OUT}/null.json (${walks.length} walks${ch ? `, the chosen variant on ${excess.length} walks` : ""})`);
};

const print = async () => {
  const s = await readJsonIfAny<Summary>(`${OUT}/summary.json`);
  if (!s) throw new Stop(`${OUT}/summary.json is not there`);
  const nul = await readJsonIfAny<NullFile>(`${OUT}/null.json`);
  const early = await readJsonIfAny<Summary>(`${OUT_EARLY}/summary.json`);
  printAll(s, nul, early);
};

if (import.meta.main) {
  try {
    if (MODE === "synthetic") await synthetic();
    else if (MODE === "real") await real();
    else if (MODE === "null") await nullRun();
    else if (MODE === "print") await print();
    else throw new Stop(`MODE "${MODE}": synthetic, real, null or print`);
  } catch (e) {
    if (e instanceof Stop) console.log(`STOP: ${e.message}`);
    else console.log(`STOP: an error not the study's own (${e instanceof Error ? e.name : typeof e}; its message is not printed) while reading ${where.sym} ${isoOrDash(where.t)}`);
    Deno.exit(1);
  }
}
