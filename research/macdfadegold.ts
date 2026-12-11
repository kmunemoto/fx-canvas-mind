// The owner (2026-12-11): 「金の判断1時間足でやるか30分足でやるかどっちが正確やと思う？ちょっと測ってみて。過去のデータから。」
// Gold's (XAU/USD's) "MACD の逆張り" email as it is now (signal-alerts v49 on: 100%, FADE_SHARE 1), judged on the
// 30-minute chart and on the 1-hour chart, both cut from the SAME Dukascopy minute bid/ask files over the same period,
// and measured as the owner holds (take profit $1.00, no stop, funds unlimited), the other side (flow) beside it, and
// the same holding with no signal (the baseline). The rule, the outputs and the checks: research/macdfadegold-spec.md
// (the authority). Research only: nothing here changes an email, the screen or production.
//
//   MODE=synthetic  the hand cases (check 1), then two seeded walks (SEEDS, default 1,2) over the period of the
//                   environment, each in memory and written as dukascopy.py's files and read back through the real
//                   loader (check 3), with the look-ahead (2), the shipped code (4), the follow two ways (5), the counts
//                   (6) and no level (8). Writes OUT/walkK/duka (the walk's minute files) and OUT/walkK/{twelve,none}/
//                   {rows.csv, summary.json}, what research/macdfadegold-check.py is then run on.
//   MODE=real       Dukascopy's minute files (DUKA, default research/.cache/dukascopy; no network): the data lines
//                   (counts and dates only), checks 2 and 4 to 6, OUT/{twelve,none}/{rows.csv, summary.json}; no result
//                   printed.
//   MODE=null       driftless walks (NULL_SEEDS, default 1..10) over the period, in memory, through the same code, both
//                   fills: OUT/null.json (the noise of the edges and of Δ).
//   MODE=print      the numbers of the spec's (f) from OUT/{twelve,none}/summary.json and OUT/null.json, the verdict
//                   worked out mechanically, and sha256 of each file.
//
// The repository and its logs are public: no line printed and no file written holds a gold price level (counts,
// times, ratios and dollar differences only; check 8). The walks start at a made-up 50,000.

import { closeZonesAt, FADE_SHARE, fadeCloseEntryAt, type FadeEntry, type FadeZone } from "../supabase/functions/_shared/macd-fade.ts";
import { LEVEL_WINDOW, ZONE_BARS, zoneAt } from "../supabase/functions/_shared/macd-level.ts";
import { macd } from "../supabase/functions/_shared/macd.ts";
import { barFullyClosed, isGoldBreak, isPossiblyClosed } from "../supabase/functions/_shared/market-hours.ts";
import { historyRead } from "../supabase/functions/live-chart/logic.ts";
import type { QuoteCandle } from "../supabase/functions/track-outcomes/quotes.ts";
import { freshFor, twelveCloseDue } from "../supabase/functions/signal-alerts/indicators.ts";
import { mulberry32 } from "./flowz-lib.ts";
import { DAY, HOUR, MINUTE, WEEK } from "./lib.ts";

class Stop extends Error {}
const stop = (msg: string): never => {
  throw new Stop(msg);
};

// ---- the constants (research/macdfadegold-spec.md "Constants") -----------------------------------------------------

const envOf = (k: string, d: string): string => {
  const v = Deno.env.get(k);
  return v === undefined || v.trim() === "" ? d : v.trim();
};
const timeOf = (k: string, d: string): number => {
  const t = Date.parse(envOf(k, d));
  if (!Number.isFinite(t)) stop(`${k}: not a time`);
  return t;
};
// "1,2" or "1..10"
const seedsOf = (k: string, d: string): number[] => {
  const s = envOf(k, d);
  const r = /^(\d+)\.\.(\d+)$/.exec(s);
  const out = r ? Array.from({ length: Number(r[2]) - Number(r[1]) + 1 }, (_, i) => Number(r[1]) + i) : s.split(",").map((x) => Number(x.trim()));
  if (!out.length || out.some((x) => !Number.isSafeInteger(x) || x < 1)) stop(`${k}: whole numbers from 1`);
  return out;
};

const MODE = envOf("MODE", "synthetic");
interface Period {
  loadFrom: number;
  start: number;
  end: number;
  mid: number;
}
const PERIOD: Period = {
  loadFrom: timeOf("LOAD_FROM", "2023-11-01T00:00:00Z"),
  start: timeOf("START", "2024-01-01T00:00:00Z"),
  end: timeOf("END", "2026-12-10T00:00:00Z"),
  mid: timeOf("MID", "2025-06-21T00:00:00Z"),
};
const DUKA = envOf("DUKA", "research/.cache/dukascopy");
const OUT = envOf("OUT", "research/out/macdfadegold");
const SEEDS = seedsOf("SEEDS", "1,2");
const NULL_SEEDS = seedsOf("NULL_SEEDS", "1..10");

const checkPeriod = (p: Period) => {
  if (!(p.loadFrom % DAY === 0 && p.end % DAY === 0)) stop("LOAD_FROM and END: UTC midnights");
  if (!(p.loadFrom <= p.start && p.start < p.mid && p.mid < p.end)) stop("LOAD_FROM <= START < MID < END");
};

type Chart = "30min" | "1h";
const CHARTS: Chart[] = ["30min", "1h"];
const D_OF: Record<Chart, number> = { "30min": 30 * MINUTE, "1h": HOUR };
type Fill = "twelve" | "none";
const FILLS: Fill[] = ["twelve", "none"];
type Side = "BUY" | "SELL";
type Dir = "fade" | "flow" | "base";
const GOLD = "XAU/USD";
const W = LEVEL_WINDOW; // 600
const TP_PTS = 1000; // $1.00 in points
const HS = [60, 240, 1440] as const;
const AT_LEAST = [1, 5, 10, 50, 100, 500] as const;
const LOOK_AT = [0.1, 0.35, 0.6, 0.85] as const;
const PLAIN_EVERY = 97;
const B = 64; // the index's block
const P = (x: number): number => Math.round(x * 1000);
const isoZ = (ms: number): string => new Date(ms).toISOString().slice(0, 19) + "Z";
const dateOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const weeksOf = (p: Period): number => (p.end - p.start) / WEEK;

// ---- (a) the minutes ------------------------------------------------------------------------------------------------

// a Dukascopy row: [ms (the minute's open), open, high, low, close, volume]
type Row = number[];
interface Day {
  date: string;
  bid: Row[];
  ask: Row[];
  // the file's status (written; a read day keeps what the file says)
  status: number;
}
interface Raw {
  days: Day[];
}

// each UTC date from LOAD_FROM's to the day before END's, Saturdays left out (dukascopy.py targets)
const datesOf = (p: Period): string[] => {
  const out: string[] = [];
  for (let d = Math.floor(p.loadFrom / DAY) * DAY; d < Math.floor(p.end / DAY) * DAY; d += DAY) {
    if (new Date(d).getUTCDay() !== 6) out.push(dateOf(d));
  }
  return out;
};

// the files as dukascopy.py keeps them: DIR/XAUUSD/m1/{BID,ASK}/YYYY-MM-DD.json; a date missing in either folder stops
// the run (the count and the first 20 dates printed); rows read whatever status says
const readRaw = async (dir: string, p: Period): Promise<Raw> => {
  const days: Day[] = [];
  const missing: string[] = [];
  for (const date of datesOf(p)) {
    const sides: Row[][] = [];
    let status = 200;
    for (const side of ["BID", "ASK"]) {
      let text: string | null = null;
      try {
        text = await Deno.readTextFile(`${dir}/XAUUSD/m1/${side}/${date}.json`);
      } catch {
        text = null;
      }
      if (text === null) {
        if (!missing.includes(date)) missing.push(date);
        sides.push([]);
        continue;
      }
      const body = JSON.parse(text);
      if (typeof body?.status === "number") status = body.status;
      sides.push(Array.isArray(body?.rows) ? body.rows : []);
    }
    days.push({ date, bid: sides[0], ask: sides[1], status });
  }
  if (missing.length) stop(`filesMissing ${missing.length}: ${missing.slice(0, 20).join(" ")}`);
  return { days };
};

const writeRaw = async (dir: string, raw: Raw) => {
  for (const side of ["BID", "ASK"] as const) {
    await Deno.mkdir(`${dir}/XAUUSD/m1/${side}`, { recursive: true });
    for (const d of raw.days) {
      const rows = side === "BID" ? d.bid : d.ask;
      await Deno.writeTextFile(`${dir}/XAUUSD/m1/${side}/${d.date}.json`, JSON.stringify({ status: d.status, dropped: 0, rows }));
    }
  }
};

interface Minutes {
  n: number;
  u: Float64Array;
  bo: Float64Array;
  bh: Float64Array;
  bl: Float64Array;
  bc: Float64Array;
  ao: Float64Array;
  ah: Float64Array;
  al: Float64Array;
  ac: Float64Array;
}
const PRICE_KEYS = ["bo", "bh", "bl", "bc", "ao", "ah", "al", "ac"] as const;
const newMinutes = (n: number): Minutes => ({
  n,
  u: new Float64Array(n),
  bo: new Float64Array(n),
  bh: new Float64Array(n),
  bl: new Float64Array(n),
  bc: new Float64Array(n),
  ao: new Float64Array(n),
  ah: new Float64Array(n),
  al: new Float64Array(n),
  ac: new Float64Array(n),
});

interface Data {
  files: number;
  emptyFiles: number;
  oneSide: number;
  crossed: number;
  minutes: number;
  shortDays: Array<[string, number]>;
}

// The join (research/gold.ts readJoined, as research/triangle-spec.md "The join" writes it): per date in date order,
// the ask rows put in a map by time (a later row of a time replaces an earlier one); each bid row in file order with
// the ask row of its time, then taken out of the map; a bid row with none, and each ask row left in the map, one side
// (left out). The pairs sorted by time (stable). Then a minute whose ask close is under its bid close is left out
// (crossed), and kept: LOAD_FROM <= u and u + 1 minute <= END.
const joinOf = (raw: Raw, p: Period): { m: Minutes; data: Data } => {
  let files = 0;
  let emptyFiles = 0;
  let oneSide = 0;
  let crossed = 0;
  const pairs: Array<[Row, Row]> = [];
  for (const d of raw.days) {
    files += 2;
    if (d.bid.length === 0) emptyFiles++;
    if (d.ask.length === 0) emptyFiles++;
    const am = new Map<number, Row>(d.ask.map((r) => [r[0], r]));
    for (const r of d.bid) {
      const x = am.get(r[0]);
      if (x) {
        pairs.push([r, x]);
        am.delete(r[0]);
      } else oneSide++;
    }
    oneSide += am.size;
  }
  pairs.sort((x, y) => x[0][0] - y[0][0]);
  const kept: Array<[Row, Row]> = [];
  for (const pr of pairs) {
    if (pr[1][4] < pr[0][4]) {
      crossed++;
      continue;
    }
    const u = pr[0][0];
    if (u >= p.loadFrom && u + MINUTE <= p.end) kept.push(pr);
  }
  const m = newMinutes(kept.length);
  const perDate = new Map<string, number>();
  kept.forEach(([b, a], k) => {
    m.u[k] = b[0];
    m.bo[k] = b[1];
    m.bh[k] = b[2];
    m.bl[k] = b[3];
    m.bc[k] = b[4];
    m.ao[k] = a[1];
    m.ah[k] = a[2];
    m.al[k] = a[3];
    m.ac[k] = a[4];
    const dt = dateOf(b[0]);
    perDate.set(dt, (perDate.get(dt) ?? 0) + 1);
  });
  const shortDays: Array<[string, number]> = [];
  for (const d of raw.days) {
    if (new Date(`${d.date}T00:00:00Z`).getUTCDay() === 0) continue;
    const k = perDate.get(d.date) ?? 0;
    if (k < 1000) shortDays.push([d.date, k]);
  }
  return { m, data: { files, emptyFiles, oneSide, crossed, minutes: m.n, shortDays } };
};

// the minutes' prices in points (P), as the trades hold them
interface Pts {
  bh: Int32Array;
  bl: Int32Array;
  bc: Int32Array;
  ah: Int32Array;
  al: Int32Array;
  ac: Int32Array;
}
const ptsOf = (m: Minutes): Pts => {
  const conv = (a: Float64Array) => {
    const o = new Int32Array(m.n);
    for (let k = 0; k < m.n; k++) o[k] = P(a[k]);
    return o;
  };
  return { bh: conv(m.bh), bl: conv(m.bl), bc: conv(m.bc), ah: conv(m.ah), al: conv(m.al), ac: conv(m.ac) };
};

const lowerBound = (xs: ArrayLike<number>, v: number): number => {
  let lo = 0;
  let hi = xs.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (xs[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

// ---- (a) the chart's bars -------------------------------------------------------------------------------------------

interface Bars {
  C: Chart;
  D: number;
  n: number;
  t: number[];
  flat: number[];
  bo: number[];
  bh: number[];
  bl: number[];
  bc: number[];
  ao: number[];
  ah: number[];
  al: number[];
  ac: number[];
  // the chart's close (historyRead: the mid, 2 decimals)
  c: number[];
  cut: number;
  friday: number;
  sunday: number;
  weekday: number;
  removedWeekend: number;
}

const barsOf = (m: Minutes, C: Chart, fill: Fill, p: Period): Bars => {
  const D = D_OF[C];
  // 1. the cut, on the UTC grid
  const cut: Array<{ t: number; v: number[] }> = [];
  for (let k = 0; k < m.n;) {
    const t = Math.floor(m.u[k] / D) * D;
    let j = k;
    let bh = -Infinity, bl = Infinity, ah = -Infinity, al = Infinity;
    while (j < m.n && Math.floor(m.u[j] / D) * D === t) {
      if (m.bh[j] > bh) bh = m.bh[j];
      if (m.bl[j] < bl) bl = m.bl[j];
      if (m.ah[j] > ah) ah = m.ah[j];
      if (m.al[j] < al) al = m.al[j];
      j++;
    }
    cut.push({ t, v: [m.bo[k], bh, bl, m.bc[j - 1], m.ao[k], ah, al, m.ac[j - 1]] });
    k = j;
  }
  // 2. the fill: [t, source bar, flat]
  const at: Array<[number, number, number]> = [];
  let friday = 0, sunday = 0, weekday = 0;
  for (let i = 0; i < cut.length; i++) {
    at.push([cut[i].t, i, 0]);
    if (fill === "none" || i + 1 >= cut.length) continue;
    const a = cut[i].t;
    const b = cut[i + 1].t;
    if (b - a <= D) continue;
    if (b - a > DAY) {
      if (new Date(a).getUTCDay() === 5) {
        for (let h = a + D; h + D <= Math.floor(a / DAY) * DAY + 22 * HOUR && h < b; h += D) {
          at.push([h, i, 1]);
          friday++;
        }
      }
      if (new Date(b).getUTCDay() === 0) {
        for (let h = Math.max(Math.floor(b / DAY) * DAY + 17 * HOUR, a + D); h < b; h += D) {
          at.push([h, i, 1]);
          sunday++;
        }
      }
    } else if (b - a <= 3 * HOUR) {
      for (let h = a + D; h < b; h += D) {
        at.push([h, i, 1]);
        weekday++;
      }
    }
  }
  // 3. the weekend
  const bars: Bars = {
    C, D, n: 0, t: [], flat: [], bo: [], bh: [], bl: [], bc: [], ao: [], ah: [], al: [], ac: [], c: [],
    cut: cut.length, friday, sunday, weekday, removedWeekend: 0,
  };
  const qs: QuoteCandle[] = [];
  for (const [t, i, f] of at) {
    if (barFullyClosed(t, D)) {
      bars.removedWeekend++;
      continue;
    }
    const v = cut[i].v;
    const x = f ? [v[3], v[3], v[3], v[3], v[7], v[7], v[7], v[7]] : v;
    bars.t.push(t);
    bars.flat.push(f);
    bars.bo.push(x[0]);
    bars.bh.push(x[1]);
    bars.bl.push(x[2]);
    bars.bc.push(x[3]);
    bars.ao.push(x[4]);
    bars.ah.push(x[5]);
    bars.al.push(x[6]);
    bars.ac.push(x[7]);
    const datetime = new Date(t).toISOString();
    qs.push({
      datetime,
      bid: { datetime, open: x[0], high: x[1], low: x[2], close: x[3] },
      ask: { datetime, open: x[4], high: x[5], low: x[6], close: x[7] },
    });
  }
  bars.n = bars.t.length;
  // 4. as drawn: historyRead's candles, the bars one for one
  const candles = historyRead(GOLD, C, qs, p.end).candles;
  if (candles.length !== bars.n) stop(`as drawn (${C} ${fill}): ${candles.length} candles for ${bars.n} bars`);
  for (let i = 0; i < bars.n; i++) {
    if (Date.parse(candles[i].datetime.replace(" ", "T") + "Z") !== bars.t[i]) stop(`as drawn (${C} ${fill}): bar ${i}'s open`);
    bars.c.push(candles[i].close);
  }
  return bars;
};

// ---- (b) the signal -------------------------------------------------------------------------------------------------

// the production run's reads of a close T (signal-alerts: now = T + r minutes + 1 second, r = 0..59; judged when
// twelveCloseDue(C, now) === T; not run while isPossiblyClosed(now))
const mailMemo = new Map<string, boolean>();
const mailedOf = (C: Chart, T: number): boolean => {
  const key = `${C}|${T}`;
  const got = mailMemo.get(key);
  if (got !== undefined) return got;
  let ok = false;
  for (let r = 0; r < 60 && !ok; r++) {
    const now = T + r * MINUTE + 1000;
    if (twelveCloseDue(C, now) === T && !isPossiblyClosed(now)) ok = true;
  }
  mailMemo.set(key, ok);
  return ok;
};
// the r that read a weekday close (meta.reads), from the shipped code
const readsOf = (C: Chart): [number, number] => {
  const T = Date.parse("2024-01-10T12:00:00Z");
  const rs: number[] = [];
  for (let r = 0; r < 60; r++) if (twelveCloseDue(C, T + r * MINUTE + 1000) === T) rs.push(r);
  if (!rs.length || rs[rs.length - 1] - rs[0] + 1 !== rs.length) stop(`check 4: the reads of ${C} are not one run`);
  return [rs[0], rs[rs.length - 1]];
};

interface Entry {
  n: number;
  T0: number;
  zside: "top" | "bottom";
  side: Side;
  share0: number;
}
interface Sig {
  inRange: number;
  short: number;
  zoneless: number;
  flatInRange: number;
  judged: number;
  flatMailed: number;
  flatNotMailed: number;
  notMailed: number;
  entries: Entry[];
  // the judged, mailed, non-flat bars (the baseline)
  baseBars: number[];
  // check 4: the bars whose zones were held against zoneAt
  zonesHeld: number;
}

// the email's rule at bar n: the shipped fadeCloseEntryAt on the 600 closes ending at n (the study's only signal path;
// check 2 runs it again on the bars rebuilt without what came after the close)
const entryAt = (c: number[], n: number): FadeEntry | null => fadeCloseEntryAt(c.slice(n - W + 1, n + 1));

const sameZone = (a: FadeZone, r: ReturnType<typeof zoneAt>): boolean =>
  r !== null && Object.is(a.m, r.m) && Object.is(a.top, r.top) && Object.is(a.bottom, r.bottom);

const signalsOf = (b: Bars, p: Period, check4: boolean): Sig => {
  const s: Sig = { inRange: 0, short: 0, zoneless: 0, flatInRange: 0, judged: 0, flatMailed: 0, flatNotMailed: 0, notMailed: 0, entries: [], baseBars: [], zonesHeld: 0 };
  for (let n = 0; n < b.n; n++) {
    const T = b.t[n] + b.D;
    if (T < p.start || T >= p.end) continue;
    s.inRange++;
    if (n < W - 1) {
      s.short++;
      continue;
    }
    const w = b.c.slice(n - W + 1, n + 1);
    const zs = closeZonesAt(w);
    if (zs === null) {
      s.zoneless++;
      continue;
    }
    if (check4) {
      if (!sameZone(zs.z, zoneAt(macd(w), W - 1)) || !sameZone(zs.zp, zoneAt(macd(b.c.slice(n - W + 1, n)), W - 2))) {
        stop(`check 4 (${b.C}): closeZonesAt is not zoneAt at bar ${n}`);
      }
      s.zonesHeld++;
    }
    const e = entryAt(b.c, n);
    const mailed = mailedOf(b.C, T);
    if (b.flat[n]) {
      s.flatInRange++;
      if (e) {
        if (mailed) s.flatMailed++;
        else s.flatNotMailed++;
      }
      continue;
    }
    s.judged++;
    if (mailed) s.baseBars.push(n);
    if (e) {
      if (mailed) s.entries.push({ n, T0: T, zside: e.zside, side: e.side, share0: e.share0 });
      else s.notMailed++;
    }
  }
  if (s.short) stop(`short ${s.short} (${b.C}): the warm-up does not cover the bars in range`);
  if (s.zoneless) stop(`zoneless ${s.zoneless} (${b.C})`);
  return s;
};

// ---- (c) the trades -------------------------------------------------------------------------------------------------

// the index: a two-level block table (blocks of B minutes, and of B blocks) of the highest (or lowest) of a column, for
// the first minute from l at or beyond a price and the extreme of a range; check 5 holds it against the minute walk
class Ext {
  readonly blk: Int32Array;
  readonly sup: Int32Array;
  constructor(readonly a: Int32Array, readonly isMax: boolean) {
    const f = isMax ? Math.max : Math.min;
    const nb = Math.ceil(a.length / B);
    this.blk = new Int32Array(nb);
    for (let i = 0; i < nb; i++) {
      let v = a[i * B];
      for (let k = i * B + 1; k < Math.min(a.length, i * B + B); k++) v = f(v, a[k]);
      this.blk[i] = v;
    }
    const ns = Math.ceil(nb / B);
    this.sup = new Int32Array(ns);
    for (let i = 0; i < ns; i++) {
      let v = this.blk[i * B];
      for (let k = i * B + 1; k < Math.min(nb, i * B + B); k++) v = f(v, this.blk[k]);
      this.sup[i] = v;
    }
  }
  private hit(v: number, x: number): boolean {
    return this.isMax ? v >= x : v <= x;
  }
  private scanBlock(bi: number, x: number): number {
    for (let k = bi * B; k < Math.min(this.a.length, bi * B + B); k++) if (this.hit(this.a[k], x)) return k;
    return -1;
  }
  // the first k >= l with a[k] >= x (max) or a[k] <= x (min); -1 when none
  first(l: number, x: number): number {
    const n = this.a.length;
    const nb = this.blk.length;
    const e = (Math.floor(l / B) + 1) * B;
    for (let k = l; k < Math.min(n, e); k++) if (this.hit(this.a[k], x)) return k;
    if (e >= n) return -1;
    const b0 = e / B;
    const e2 = (Math.floor(b0 / B) + 1) * B;
    for (let bi = b0; bi < Math.min(nb, e2); bi++) if (this.hit(this.blk[bi], x)) return this.scanBlock(bi, x);
    if (e2 >= nb) return -1;
    for (let si = e2 / B; si < this.sup.length; si++) {
      if (!this.hit(this.sup[si], x)) continue;
      for (let bi = si * B; bi < Math.min(nb, si * B + B); bi++) if (this.hit(this.blk[bi], x)) return this.scanBlock(bi, x);
    }
    return -1;
  }
  // the highest (lowest) of a[l..r], both in
  range(l: number, r: number): number {
    const f = this.isMax ? Math.max : Math.min;
    let res = this.a[l];
    let i = l;
    let j = r;
    while (i <= j && i % B !== 0) res = f(res, this.a[i++]);
    while (j >= i && (j + 1) % B !== 0) res = f(res, this.a[j--]);
    if (i > j) return res;
    let bi = i / B;
    let bj = (j + 1) / B - 1;
    while (bi <= bj && bi % B !== 0) res = f(res, this.blk[bi++]);
    while (bj >= bi && (bj + 1) % B !== 0) res = f(res, this.blk[bj--]);
    if (bi > bj) return res;
    for (let si = bi / B; si <= (bj + 1) / B - 1; si++) res = f(res, this.sup[si]);
    return res;
  }
}

interface Book {
  m: Minutes;
  P: Pts;
  bh: Ext;
  al: Ext;
  bl: Ext;
  ah: Ext;
}
const bookOf = (m: Minutes): Book => {
  const pts = ptsOf(m);
  return { m, P: pts, bh: new Ext(pts.bh, true), al: new Ext(pts.al, false), bl: new Ext(pts.bl, false), ah: new Ext(pts.ah, true) };
};

interface Out {
  result: "tp" | "open";
  T: number;
  pl: number;
  mae: number;
  minutes: number;
  plH: Array<number | null>;
}

// (1) the owner's holding and (2) the fixed exits, with the index
const follow = (bk: Book, side: Side, E: number, T0: number, kFrom: number, end: number): Out => {
  const { m, P: pt } = bk;
  const last = m.n - 1;
  let k: number;
  let worst: number;
  if (side === "BUY") {
    k = bk.bh.first(kFrom, E + TP_PTS);
    worst = Math.max(0, E - bk.bl.range(kFrom, k >= 0 ? k : last));
  } else {
    k = bk.al.first(kFrom, E - TP_PTS);
    worst = Math.max(0, bk.ah.range(kFrom, k >= 0 ? k : last) - E);
  }
  const tp = k >= 0;
  const T = (tp ? m.u[k] : m.u[last]) + MINUTE;
  const pl = tp ? 1 : side === "BUY" ? (pt.bc[last] - E) / 1000 : (E - pt.ac[last]) / 1000;
  const plH = HS.map((H) => {
    const at = T0 + H * MINUTE;
    if (at > end) return null;
    const j = lowerBound(m.u, at - MINUTE + 1) - 1;
    return side === "BUY" ? (pt.bc[j] - E) / 1000 : (E - pt.ac[j]) / 1000;
  });
  return { result: tp ? "tp" : "open", T, pl, mae: worst / 1000, minutes: (T - T0) / MINUTE, plH };
};

// the same, minute by minute (check 5), with every price from minute `from` on moved by `by` points (check 2 (iii))
const followPlain = (m: Minutes, pt: Pts, side: Side, E: number, T0: number, kFrom: number, end: number, from = Infinity, by = 0): Out => {
  const sh = (k: number) => (k >= from ? by : 0);
  let worst = 0;
  let hit = -1;
  for (let k = kFrom; k < m.n; k++) {
    const s = sh(k);
    const adverse = side === "BUY" ? E - (pt.bl[k] + s) : pt.ah[k] + s - E;
    if (adverse > worst) worst = adverse;
    if (side === "BUY" ? pt.bh[k] + s >= E + TP_PTS : pt.al[k] + s <= E - TP_PTS) {
      hit = k;
      break;
    }
  }
  const last = m.n - 1;
  const T = (hit >= 0 ? m.u[hit] : m.u[last]) + MINUTE;
  const pl = hit >= 0 ? 1 : side === "BUY" ? (pt.bc[last] + sh(last) - E) / 1000 : (E - (pt.ac[last] + sh(last))) / 1000;
  const plH = HS.map((H) => {
    const at = T0 + H * MINUTE;
    if (at > end) return null;
    let j = kFrom - 1;
    while (j + 1 < m.n && m.u[j + 1] + MINUTE <= at) j++;
    return side === "BUY" ? (pt.bc[j] + sh(j) - E) / 1000 : (E - (pt.ac[j] + sh(j))) / 1000;
  });
  return { result: hit >= 0 ? "tp" : "open", T, pl, mae: worst / 1000, minutes: (T - T0) / MINUTE, plH };
};

const sameOut = (a: Out, b: Out): boolean =>
  a.result === b.result && a.T === b.T && Object.is(a.pl, b.pl) && Object.is(a.mae, b.mae) && a.minutes === b.minutes &&
  a.plH.every((v, i) => Object.is(v, b.plH[i]));

interface Trade extends Out {
  chart: Chart;
  dir: Dir;
  n: number;
  open: number;
  T0: number;
  zside: string;
  side: Side;
  spread: number;
  share0: number;
  E: number;
  kFrom: number;
}

const other = (s: Side): Side => (s === "BUY" ? "SELL" : "BUY");

const tradeOf = (bk: Book, b: Bars, n: number, dir: Dir, side: Side, zside: string, share0: number, p: Period): Trade => {
  const T0 = b.t[n] + b.D;
  const kFrom = lowerBound(bk.m.u, T0);
  if (kFrom >= bk.m.n) stop(`no minute after an entry (${b.C})`);
  const E = side === "BUY" ? P(b.ac[n]) : P(b.bc[n]);
  return {
    chart: b.C, dir, n, open: b.t[n], T0, zside, side, spread: (P(b.ac[n]) - P(b.bc[n])) / 1000, share0, E, kFrom,
    ...follow(bk, side, E, T0, kFrom, p.end),
  };
};

interface ChartRun {
  C: Chart;
  fill: Fill;
  b: Bars;
  sig: Sig;
  fade: Trade[];
  flow: Trade[];
  base: Trade[];
}

const chartRunOf = (bk: Book, C: Chart, fill: Fill, p: Period, check4: boolean): ChartRun => {
  const b = barsOf(bk.m, C, fill, p);
  const sig = signalsOf(b, p, check4);
  const fade: Trade[] = [];
  const flow: Trade[] = [];
  for (const e of sig.entries) {
    fade.push(tradeOf(bk, b, e.n, "fade", e.side, e.zside, e.share0, p));
    flow.push(tradeOf(bk, b, e.n, "flow", other(e.side), e.zside, e.share0, p));
  }
  const base: Trade[] = [];
  for (const n of sig.baseBars) {
    base.push(tradeOf(bk, b, n, "base", "BUY", "", 0, p));
    base.push(tradeOf(bk, b, n, "base", "SELL", "", 0, p));
  }
  return { C, fill, b, sig, fade, flow, base };
};

// ---- (5) the groups -------------------------------------------------------------------------------------------------

const asc = (xs: number[]) => xs.slice().sort((a, b) => a - b);
const sumOf = (xs: number[]): number | null => {
  if (!xs.length) return null;
  let s = 0;
  for (const x of xs) s += x;
  return s;
};
const meanOf = (xs: number[]): number | null => (xs.length ? (sumOf(xs) as number) / xs.length : null);
const medianOf = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = asc(xs);
  const k = s.length;
  return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2;
};
const rankOf = (xs: number[], r: (k: number) => number): number | null => (xs.length ? asc(xs)[r(xs.length) - 1] : null);
const p90Of = (xs: number[]) => rankOf(xs, (k) => Math.floor((9 * k + 9) / 10));
const p99Of = (xs: number[]) => rankOf(xs, (k) => Math.floor((99 * k + 99) / 100));
const maxOf = (xs: number[]): number | null => (xs.length ? asc(xs)[xs.length - 1] : null);
const minOf = (xs: number[]): number | null => (xs.length ? asc(xs)[0] : null);

const hStatOf = (ts: Trade[], i: number) => {
  const vs = ts.map((t) => t.plH[i]).filter((v): v is number => v !== null);
  const profit = vs.filter((v) => v > 0).length;
  return {
    trades: vs.length,
    beyond: ts.length - vs.length,
    profit,
    profitPct: vs.length ? (100 * profit) / vs.length : null,
    plSum: sumOf(vs),
    plMean: meanOf(vs),
    plMedian: medianOf(vs),
  };
};
type HStat = ReturnType<typeof hStatOf>;

const gOf = (ts: Trade[]) => {
  const tp = ts.filter((t) => t.result === "tp");
  const open = ts.filter((t) => t.result === "open");
  const pl = ts.map((t) => t.pl);
  const mae = ts.map((t) => t.mae);
  const h: Record<string, HStat> = {};
  HS.forEach((H, i) => (h[String(H)] = hStatOf(ts, i)));
  const maeAtLeast: Record<string, number> = {};
  for (const k of AT_LEAST) maeAtLeast[String(k)] = mae.filter((v) => v >= k).length;
  return {
    trades: ts.length,
    tp: tp.length,
    open: open.length,
    winPct: ts.length ? (100 * tp.length) / ts.length : null,
    plSum: sumOf(pl),
    plMean: meanOf(pl),
    plMedian: medianOf(pl),
    maeMedian: medianOf(mae),
    maeP90: p90Of(mae),
    maeP99: p99Of(mae),
    maeMax: maxOf(mae),
    maeAtLeast,
    tpMinutesMedian: medianOf(tp.map((t) => t.minutes)),
    tpMinutesP90: p90Of(tp.map((t) => t.minutes)),
    tpMinutesMax: maxOf(tp.map((t) => t.minutes)),
    openPlSum: sumOf(open.map((t) => t.pl)),
    openPlWorst: minOf(open.map((t) => t.pl)),
    openMaeMax: maxOf(open.map((t) => t.mae)),
    openMinutesMax: maxOf(open.map((t) => t.minutes)),
    h,
  };
};
type G = ReturnType<typeof gOf>;

const GROUPS = ["all", "BUY", "SELL", "half1", "half2"] as const;
type GroupKey = typeof GROUPS[number];
const BASE_MORE = ["half1BUY", "half1SELL", "half2BUY", "half2SELL"] as const;
const memberOf = (k: string, t: Trade, mid: number): boolean => {
  const h1 = t.T0 < mid;
  switch (k) {
    case "all":
      return true;
    case "BUY":
    case "SELL":
      return t.side === k;
    case "half1":
      return h1;
    case "half2":
      return !h1;
    case "half1BUY":
      return h1 && t.side === "BUY";
    case "half1SELL":
      return h1 && t.side === "SELL";
    case "half2BUY":
      return !h1 && t.side === "BUY";
    case "half2SELL":
      return !h1 && t.side === "SELL";
  }
  return stop(`group ${k}`);
};
const groupsOf = (ts: Trade[], keys: readonly string[], mid: number) => {
  const out: Record<string, { ts: Trade[]; g: G }> = {};
  for (const k of keys) {
    const sub = ts.filter((t) => memberOf(k, t, mid));
    out[k] = { ts: sub, g: gOf(sub) };
  }
  return out;
};
type Groups = ReturnType<typeof groupsOf>;

// match = (b * XB + s * XS) / (b + s); a term whose weight is 0 is 0 (its cell not read); a cell read with no trade
// (X null), or b + s = 0: null
const matchOf = (b: number, s: number, XB: () => number | null, XS: () => number | null): number | null => {
  if (b + s === 0) return null;
  let tb = 0;
  let tsum = 0;
  if (b > 0) {
    const x = XB();
    if (x === null) return null;
    tb = b * x;
  }
  if (s > 0) {
    const x = XS();
    if (x === null) return null;
    tsum = s * x;
  }
  return (tb + tsum) / (b + s);
};
const diff = (x: number | null, y: number | null): number | null => (x === null || y === null ? null : x - y);
const BASE_CELLS: Record<GroupKey, [string, string]> = {
  all: ["BUY", "SELL"],
  BUY: ["BUY", "SELL"],
  SELL: ["BUY", "SELL"],
  half1: ["half1BUY", "half1SELL"],
  half2: ["half2BUY", "half2SELL"],
};
interface EdH {
  pct: number | null;
  pl: number | null;
}
const edOf = (gs: Groups, base: Groups) => {
  const out: Record<string, Record<string, number | null | EdH>> = {};
  for (const k of GROUPS) {
    const { ts, g } = gs[k];
    const [cb, cs] = BASE_CELLS[k];
    const gb = base[cb].g;
    const gsl = base[cs].g;
    const b = ts.filter((t) => t.side === "BUY").length;
    const s = ts.length - b;
    const e: Record<string, number | null | EdH> = {
      win: diff(g.winPct, matchOf(b, s, () => gb.winPct, () => gsl.winPct)),
    };
    HS.forEach((H, i) => {
      const keep = ts.filter((t) => t.plH[i] !== null);
      const bH = keep.filter((t) => t.side === "BUY").length;
      const sH = keep.length - bH;
      const hk = String(H);
      e[hk] = {
        pct: diff(g.h[hk].profitPct, matchOf(bH, sH, () => gb.h[hk].profitPct, () => gsl.h[hk].profitPct)),
        pl: diff(g.h[hk].plMean, matchOf(bH, sH, () => gb.h[hk].plMean, () => gsl.h[hk].plMean)),
      };
    });
    out[k] = e;
  }
  return out;
};
type ED = ReturnType<typeof edOf>;

// ---- the run of one fill: rows.csv and summary.json -------------------------------------------------------------------

const COLS = ["chart", "dir", "open", "T0", "zside", "side", "spread", "share0", "result", "T", "pl", "mae", "minutes", "pl60", "pl240", "pl1440"];
const csvOf = (trades: Trade[]): string => {
  const lines = [COLS.join(",")];
  for (const t of trades) {
    lines.push([
      t.chart, t.dir, isoZ(t.open), isoZ(t.T0), t.zside, t.side, String(t.spread), String(t.share0), t.result, isoZ(t.T),
      String(t.pl), String(t.mae), String(t.minutes), ...t.plH.map((v) => (v === null ? "" : String(v))),
    ].join(","));
  }
  return lines.join("\n") + "\n";
};

const metaOf = (p: Period) => ({
  loadFrom: isoZ(p.loadFrom),
  start: isoZ(p.start),
  end: isoZ(p.end),
  mid: isoZ(p.mid),
  fill: "",
  tpUsd: TP_PTS / 1000,
  horizons: [...HS],
  fadeShare: FADE_SHARE,
  window: W,
  pane: ZONE_BARS,
  reads: { "30min": readsOf("30min"), "1h": readsOf("1h") },
});

interface FillRun {
  fill: Fill;
  runs: Record<Chart, ChartRun>;
  rows: Trade[];
  csv: string;
  summary: Record<string, unknown>;
  json: string;
  // for null.json
  ed: Record<Chart, { fade: ED; flow: ED }>;
  compare: Record<string, unknown>;
}

const fillRunOf = (bk: Book, data: Data, fill: Fill, p: Period, check4: boolean): FillRun => {
  const runs = {} as Record<Chart, ChartRun>;
  for (const C of CHARTS) runs[C] = chartRunOf(bk, C, fill, p, check4);
  const ci = (c: Chart) => CHARTS.indexOf(c);
  const rows = CHARTS.flatMap((C) => runs[C].fade.flatMap((t, i) => [t, runs[C].flow[i]]));
  rows.sort((x, y) => x.T0 - y.T0 || ci(x.chart) - ci(y.chart) || (x.dir === y.dir ? 0 : x.dir === "fade" ? -1 : 1));
  const charts: Record<string, unknown> = {};
  const ed = {} as Record<Chart, { fade: ED; flow: ED }>;
  for (const C of CHARTS) {
    const r = runs[C];
    const fadeG = groupsOf(r.fade, GROUPS, p.mid);
    const flowG = groupsOf(r.flow, GROUPS, p.mid);
    const baseG = groupsOf(r.base, [...GROUPS, ...BASE_MORE], p.mid);
    const gr = (gs: Groups) => Object.fromEntries(Object.entries(gs).map(([k, v]) => [k, v.g]));
    ed[C] = { fade: edOf(fadeG, baseG), flow: edOf(flowG, baseG) };
    const ents = r.sig.entries;
    charts[C] = {
      bars: r.b.n,
      flat: { friday: r.b.friday, sunday: r.b.sunday, weekday: r.b.weekday },
      removedWeekend: r.b.removedWeekend,
      inRange: r.sig.inRange,
      short: r.sig.short,
      zoneless: r.sig.zoneless,
      flatInRange: r.sig.flatInRange,
      judged: r.sig.judged,
      flatSignals: { mailed: r.sig.flatMailed, notMailed: r.sig.flatNotMailed },
      signals: ents.length + r.sig.notMailed,
      entries: ents.length,
      notMailed: r.sig.notMailed,
      top: ents.filter((e) => e.zside === "top").length,
      bottom: ents.filter((e) => e.zside === "bottom").length,
      entriesPerWeek: ents.length / weeksOf(p),
      baseEntries: r.sig.baseBars.length,
      fade: gr(fadeG),
      flow: gr(flowG),
      base: gr(baseG),
      edge: ed[C],
    };
  }
  const delta = (k: "all" | "half1" | "half2", pick: (e: Record<string, number | null | EdH>) => number | null) =>
    diff(pick(ed["30min"].fade[k]), pick(ed["1h"].fade[k]));
  const compare: Record<string, unknown> = {
    win: Object.fromEntries((["all", "half1", "half2"] as const).map((k) => [k, delta(k, (e) => e.win as number | null)])),
  };
  for (const H of HS) {
    const hk = String(H);
    compare[hk] = Object.fromEntries((["all", "half1", "half2"] as const).map((k) => [k, {
      pct: delta(k, (e) => (e[hk] as EdH).pct),
      pl: delta(k, (e) => (e[hk] as EdH).pl),
    }]));
  }
  const meta = { ...metaOf(p), fill };
  const summary = { meta, data, charts, compare };
  return { fill, runs, rows, csv: csvOf(rows), summary, json: JSON.stringify(summary, null, 1), ed, compare };
};

// ---- the checks of one run --------------------------------------------------------------------------------------------

// check 5: every fade and flow trade and every PLAIN_EVERY-th baseline trade followed again minute by minute
const checkFollow = (bk: Book, fr: FillRun, p: Period): number => {
  let n = 0;
  for (const C of CHARTS) {
    const r = fr.runs[C];
    const all = [...r.fade, ...r.flow, ...r.base.filter((_, i) => i % PLAIN_EVERY === 0)];
    for (const t of all) {
      const u = bk.m.u;
      if (!(u[t.kFrom] >= t.T0 && (t.kFrom === 0 || u[t.kFrom - 1] < t.T0))) stop(`check 5 (${fr.fill} ${C} ${t.dir}): the first minute followed is not the first at or after the close`);
      const q = followPlain(bk.m, bk.P, t.side, t.E, t.T0, t.kFrom, p.end);
      if (!sameOut(t, q)) stop(`check 5 (${fr.fill} ${C} ${t.dir}): the index and the minute walk differ`);
      n++;
    }
  }
  return n;
};

// check 6: the counts
const checkCounts = (fr: FillRun) => {
  const bad = (what: string) => stop(`check 6 (${fr.fill}): ${what}`);
  const s = fr.summary as { charts: Record<string, Record<string, unknown>> };
  for (const C of CHARTS) {
    const r = fr.runs[C];
    const ch = s.charts[C];
    const num = (k: string) => ch[k] as number;
    if (num("inRange") !== num("short") + num("zoneless") + num("flatInRange") + num("judged")) bad(`${C} inRange`);
    if (num("signals") !== num("entries") + num("notMailed")) bad(`${C} signals`);
    if (num("top") + num("bottom") !== num("entries")) bad(`${C} top + bottom`);
    if (r.fade.length !== r.flow.length || r.fade.length !== num("entries")) bad(`${C} fade and flow`);
    r.fade.forEach((t, i) => {
      const f = r.flow[i];
      if (f.T0 !== t.T0 || f.n !== t.n || f.side !== other(t.side)) bad(`${C} fade and flow at an entry`);
    });
    if (r.base.length !== 2 * num("baseEntries")) bad(`${C} baseline trades`);
    for (let i = 0; i < r.base.length; i += 2) {
      if (r.base[i].side !== "BUY" || r.base[i + 1].side !== "SELL" || r.base[i].T0 !== r.base[i + 1].T0) bad(`${C} baseline BUY and SELL`);
    }
    if (r.b.n !== r.b.cut + r.b.friday + r.b.sunday + r.b.weekday - r.b.removedWeekend) bad(`${C} bars`);
    for (const dir of ["fade", "flow", "base"] as const) {
      const gr = ch[dir] as Record<string, G>;
      for (const [k, g] of Object.entries(gr)) {
        if (g.tp + g.open !== g.trades) bad(`${C} ${dir} ${k} tp + open`);
        for (const H of HS) if (g.h[String(H)].trades + g.h[String(H)].beyond !== g.trades) bad(`${C} ${dir} ${k} h${H}`);
      }
      if (gr.BUY.trades + gr.SELL.trades !== gr.all.trades || gr.half1.trades + gr.half2.trades !== gr.all.trades) bad(`${C} ${dir} groups`);
      if (dir === "base") {
        if (gr.half1BUY.trades + gr.half1SELL.trades !== gr.half1.trades || gr.half2BUY.trades + gr.half2SELL.trades !== gr.half2.trades) bad(`${C} base halves`);
      }
    }
  }
};

// check 2: the look-ahead, at the entries and the baseline bars at 10%, 35%, 60% and 85% of each chart's
const sliceMinutes = (m: Minutes, k0: number): Minutes => {
  const o = { ...m, n: k0, u: m.u.subarray(0, k0) };
  for (const k of PRICE_KEYS) o[k] = m[k].subarray(0, k0);
  return o;
};
const shiftMinutes = (m: Minutes, k0: number, usd: number): Minutes => {
  const o = { ...m };
  for (const k of PRICE_KEYS) {
    const a = new Float64Array(m[k]);
    for (let j = k0; j < m.n; j++) a[j] = a[j] + usd;
    o[k] = a;
  }
  return o;
};
const BAR_KEYS = ["t", "flat", "bo", "bh", "bl", "bc", "ao", "ah", "al", "ac", "c"] as const;

const checkLookAhead = (bk: Book, fr: FillRun, p: Period): number => {
  let cases = 0;
  const SHIFT_USD = 300;
  const SHIFT_PTS = 300_000;
  for (const C of CHARTS) {
    const r = fr.runs[C];
    // what the run recorded at each bar: its entry (a baseline bar is mailed: a signal there is an entry), or none
    const recorded = new Map<number, Entry>(r.sig.entries.map((e) => [e.n, e]));
    const picks: Array<{ n: number; trades: Trade[] }> = [];
    for (const q of LOOK_AT) {
      if (r.fade.length) {
        const i = Math.min(r.fade.length - 1, Math.floor(q * r.fade.length));
        picks.push({ n: r.fade[i].n, trades: [r.fade[i], r.flow[i]] });
      }
      const nb = r.base.length / 2;
      if (nb) {
        const i = Math.min(nb - 1, Math.floor(q * nb));
        picks.push({ n: r.base[2 * i].n, trades: [r.base[2 * i], r.base[2 * i + 1]] });
      }
    }
    if (picks.length < 8) stop(`check 2 (${fr.fill} ${C}): ${picks.length} cases of 8`);
    for (const { n, trades } of picks) {
      const T0 = r.b.t[n] + r.b.D;
      const k0 = lowerBound(bk.m.u, T0);
      const rec = recorded.get(n) ?? null;
      for (const [way, m2] of [["removed", sliceMinutes(bk.m, k0)], ["moved", shiftMinutes(bk.m, k0, SHIFT_USD)]] as const) {
        const b2 = barsOf(m2, C, fr.fill, p);
        if (b2.n <= n) stop(`check 2 (${fr.fill} ${C}, ${way}): fewer bars`);
        for (let i = 0; i <= n; i++) {
          for (const k of BAR_KEYS) if (!Object.is(b2[k][i], r.b[k][i])) stop(`check 2 (${fr.fill} ${C}, ${way}): bar ${i} ${k}`);
        }
        const e2 = entryAt(b2.c, n);
        const same = rec === null ? e2 === null : e2 !== null && e2.side === rec.side && e2.zside === rec.zside && Object.is(e2.share0, rec.share0);
        if (!same) stop(`check 2 (${fr.fill} ${C}, ${way}): the signal`);
        cases++;
      }
      for (const t of trades) {
        if (t.E !== (t.side === "BUY" ? P(r.b.ac[n]) : P(r.b.bc[n]))) stop(`check 2 (${fr.fill} ${C}): the entry price`);
        HS.forEach((H, i) => {
          if (t.plH[i] === null) return;
          const k1 = lowerBound(bk.m.u, t.T0 + H * MINUTE);
          const q = followPlain(bk.m, bk.P, t.side, t.E, t.T0, t.kFrom, p.end, k1, SHIFT_PTS);
          if (!Object.is(q.plH[i], t.plH[i])) stop(`check 2 (${fr.fill} ${C} ${t.dir}): pl${H} moved`);
          cases++;
        });
        if (t.result === "tp") {
          const k2 = lowerBound(bk.m.u, t.T);
          const q = followPlain(bk.m, bk.P, t.side, t.E, t.T0, t.kFrom, p.end, k2, SHIFT_PTS);
          if (q.result !== t.result || q.T !== t.T || !Object.is(q.pl, t.pl) || !Object.is(q.mae, t.mae)) stop(`check 2 (${fr.fill} ${C} ${t.dir}): the tp moved`);
          cases++;
        }
      }
    }
  }
  return cases;
};

// check 4: the shipped constants
const checkShipped = () => {
  if (FADE_SHARE !== 1) stop("check 4: FADE_SHARE is not 1");
  if (LEVEL_WINDOW !== 600) stop("check 4: LEVEL_WINDOW is not 600");
  if (ZONE_BARS !== 120) stop("check 4: ZONE_BARS is not 120");
  if (freshFor("30min") !== 20 * MINUTE) stop("check 4: freshFor(30min) is not 20 minutes");
  if (freshFor("1h") !== 30 * MINUTE) stop("check 4: freshFor(1h) is not 30 minutes");
  const r30 = readsOf("30min");
  const r1h = readsOf("1h");
  if (r30[0] !== 1 || r30[1] !== 19 || r1h[0] !== 1 || r1h[1] !== 29) stop("check 4: the reads are not 1..19 and 1..29");
};

// check 8: no level in rows.csv and summary.json (MODE=synthetic: the walks' prices are 30,000 to 70,000)
const COUNT_KEYS = new Set([
  "files", "emptyFiles", "oneSide", "crossed", "minutes", "shortDays", "bars", "friday", "sunday", "weekday", "removedWeekend",
  "inRange", "short", "zoneless", "flatInRange", "judged", "mailed", "notMailed", "signals", "entries", "top", "bottom",
  "baseEntries", "trades", "tp", "open", "beyond", "profit", "1", "5", "10", "50", "100", "500", "tpMinutesMedian",
  "tpMinutesP90", "tpMinutesMax", "openMinutesMax", "horizons", "window", "pane", "reads",
]);
const PRICE_NAMES = new Set(["entry", "target", "exit", "close"]);
const checkNoLevel = (fr: FillRun) => {
  let seen = 0;
  const walk = (v: unknown, key: string) => {
    if (PRICE_NAMES.has(key.toLowerCase())) stop(`check 8: a field named ${key}`);
    if (typeof v === "number") {
      if (!COUNT_KEYS.has(key) && !(Math.abs(v) < 20000)) stop(`check 8: ${key} is 20,000 or more`);
      seen++;
    } else if (Array.isArray(v)) {
      for (const x of v) walk(x, key);
    } else if (v && typeof v === "object") {
      for (const [k, x] of Object.entries(v)) walk(x, k);
    }
  };
  walk(fr.summary, "");
  const lines = fr.csv.trimEnd().split("\n");
  const head = lines[0].split(",");
  for (const h of head) if (PRICE_NAMES.has(h.toLowerCase())) stop(`check 8: a column named ${h}`);
  for (const line of lines.slice(1)) {
    line.split(",").forEach((cell, i) => {
      if (head[i] === "minutes" || cell === "" || !/^-?[0-9]/.test(cell)) return;
      const x = Number(cell);
      if (Number.isFinite(x) && !(Math.abs(x) < 20000)) stop(`check 8: rows.csv ${head[i]} is 20,000 or more`);
      seen++;
    });
  }
  return seen;
};

// ---- the study of one set of minute files -------------------------------------------------------------------------------

interface Study {
  data: Data;
  book: Book;
  fills: Record<Fill, FillRun>;
}
const studyOf = (raw: Raw, p: Period, check4: boolean): Study => {
  const { m, data } = joinOf(raw, p);
  if (m.n === 0) stop("no minute kept");
  const book = bookOf(m);
  const fills = {} as Record<Fill, FillRun>;
  for (const f of FILLS) fills[f] = fillRunOf(book, data, f, p, check4);
  return { data, book, fills };
};

const writeStudy = async (dir: string, s: Study) => {
  for (const f of FILLS) {
    await Deno.mkdir(`${dir}/${f}`, { recursive: true });
    await Deno.writeTextFile(`${dir}/${f}/rows.csv`, s.fills[f].csv);
    await Deno.writeTextFile(`${dir}/${f}/summary.json`, s.fills[f].json);
  }
};

// ---- the walks (research/macdfadegold-spec.md (d) "The walks") ------------------------------------------------------------

const walkRaw = (seed: number, p: Period): Raw => {
  const rnd = mulberry32(seed * 7919 + 31);
  const dates = datesOf(p);
  const byDate = new Map<string, Day>(dates.map((d) => [d, { date: d, bid: [], ask: [], status: 200 }]));
  // the first Wednesday on or after START + 14 days: empty files (404, no row)
  let wd = Math.floor((p.start + 14 * DAY) / DAY) * DAY;
  if (wd < p.start + 14 * DAY) wd += DAY;
  while (new Date(wd).getUTCDay() !== 3) wd += DAY;
  const empty = dateOf(wd);
  const r3 = (v: number) => Number(v.toFixed(3));
  let x = 50_000;
  for (let u = p.loadFrom; u + MINUTE <= p.end; u += MINUTE) {
    if (isPossiblyClosed(u) || isGoldBreak(u)) continue;
    const o = x;
    let hi = x;
    let lo = x;
    for (let s = 0; s < 10; s++) {
      x += (rnd() - 0.5) * 1.2;
      if (x > hi) hi = x;
      if (x < lo) lo = x;
    }
    if (!(lo >= 30_000 && hi <= 70_000)) stop(`walk ${seed}: the price left 30,000 to 70,000`);
    const date = dateOf(u);
    if (date === empty) continue;
    const q = Math.floor(u / (30 * MINUTE));
    const v = u / MINUTE;
    if (q % 211 === 5) continue;
    if (v % 37 === 3) continue;
    const bid: Row = [u, r3(o - 0.175), r3(hi - 0.175), r3(lo - 0.175), r3(x - 0.175), 1];
    const ask: Row = [u, r3(o + 0.175), r3(hi + 0.175), r3(lo + 0.175), r3(x + 0.175), 1];
    const day = byDate.get(date);
    if (!day) stop(`walk ${seed}: a minute on ${date}, which has no file`);
    day!.bid.push(bid);
    if (v % 101 === 7) continue;
    if (v % 307 === 11) ask[4] = r3(bid[4] - 0.01);
    day!.ask.push(ask);
  }
  byDate.get(empty)!.status = 404;
  return { days: dates.map((d) => byDate.get(d)!) };
};

// ---- check 1: the hand cases ----------------------------------------------------------------------------------------------

// (a) the bars: minute rows written by hand (level 50,000) over a Thursday to Monday in New York's winter and one in its
// summer, and each chart's bars under each fill, against a table written by hand: [open, flat, bid o h l c, ask o h l c,
// chart close]; `rep` repeats a flat bar `k` times from its open, stepping the chart's length
type HandBar = [string, number, number, number, number, number, number, number, number, number, number];
const mrow = (ms: string, b: number[], a: number[]): [Row | null, Row | null] => {
  const u = Date.parse(ms);
  return [b.length ? [u, ...b, 1] : null, a.length ? [u, ...a, 1] : null];
};
const handRaw = (rows: Array<[Row | null, Row | null]>, dates: string[]): Raw => {
  const days: Day[] = dates.map((d) => ({ date: d, bid: [], ask: [], status: 200 }));
  for (const [b, a] of rows) {
    for (const [r, side] of [[b, "bid"], [a, "ask"]] as const) {
      if (!r) continue;
      const day = days.find((d) => d.date === dateOf(r[0]));
      if (!day) stop("hand case: a row on a date with no file");
      day![side].push(r);
    }
  }
  return { days };
};
const expandHand = (rows: Array<HandBar | ["rep", number, HandBar]>, D: number): HandBar[] => {
  const out: HandBar[] = [];
  for (const r of rows) {
    if (r[0] === "rep") {
      const [, k, x] = r as ["rep", number, HandBar];
      for (let i = 0; i < k; i++) out.push([isoZ(Date.parse(x[0]) + i * D), ...x.slice(1)] as HandBar);
    } else out.push(r as HandBar);
  }
  return out;
};
const flatOf = (open: string, bc: number, ac: number, c: number): HandBar => [open, 1, bc, bc, bc, bc, ac, ac, ac, ac, c];

const handBars = async () => {
  let n = 0;
  // New York's winter: Thu 2024-01-11 to Mon 2024-01-15 (gold's hour off 22:00-23:00 UTC; Friday's close 22:00, Sunday's
  // open 23:00). Thu 21:01 missing; 21:31 a bid row only, 21:32 an ask row only (one side); 21:45 crossed; 22:00-22:59
  // none (the hour off); Thu 23:30 a half hour with no minute; Fri 22:10 a stray minute (its bar fully closed, removed)
  const winter = handRaw([
    mrow("2024-01-11T21:00:00Z", [50000.1, 50000.5, 49999.9, 50000.2], [50000.4, 50000.8, 50000.2, 50000.5]),
    mrow("2024-01-11T21:02:00Z", [50000.2, 50000.9, 50000.0, 50000.6], [50000.5, 50001.2, 50000.3, 50000.9]),
    mrow("2024-01-11T21:31:00Z", [50001.0, 50001.0, 50001.0, 50001.0], []),
    mrow("2024-01-11T21:32:00Z", [], [50001.3, 50001.3, 50001.3, 50001.3]),
    mrow("2024-01-11T21:45:00Z", [50000.7, 50000.8, 50000.6, 50000.7], [50001.0, 50001.1, 50000.9, 50000.65]),
    mrow("2024-01-11T21:59:00Z", [50000.6, 50000.7, 50000.1, 50000.3], [50000.9, 50001.0, 50000.4, 50000.6]),
    mrow("2024-01-11T23:00:00Z", [50000.3, 50000.35, 49999.5, 49999.8], [50000.6, 50000.65, 49999.8, 50000.1]),
    mrow("2024-01-12T00:00:00Z", [49999.8, 50000.0, 49999.7, 49999.9], [50000.1, 50000.3, 50000.0, 50000.2]),
    mrow("2024-01-12T20:10:00Z", [50002.123, 50002.5, 50002.0, 50002.4], [50002.444, 50002.8, 50002.321, 50002.717]),
    mrow("2024-01-12T21:20:00Z", [50002.4, 50003.0, 50002.2, 50002.9], [50002.7, 50003.3, 50002.5, 50003.2]),
    mrow("2024-01-12T21:59:00Z", [50002.9, 50003.1, 50002.8, 50003.0], [50003.2, 50003.4, 50003.1, 50003.3]),
    mrow("2024-01-12T22:10:00Z", [50003.0, 50003.05, 50002.95, 50003.05], [50003.3, 50003.35, 50003.25, 50003.35]),
    mrow("2024-01-14T23:00:00Z", [50004.0, 50004.5, 50003.8, 50004.2], [50004.3, 50004.8, 50004.1, 50004.5]),
    mrow("2024-01-14T23:31:00Z", [50004.2, 50004.3, 50004.0, 50004.1], [50004.5, 50004.6, 50004.3, 50004.4]),
    mrow("2024-01-15T00:00:00Z", [50004.1, 50004.6, 50004.05, 50004.55], [50004.4, 50004.9, 50004.35, 50004.85]),
  ], ["2024-01-11", "2024-01-12", "2024-01-14", "2024-01-15"]);
  const wp: Period = { loadFrom: Date.parse("2024-01-11T00:00:00Z"), start: Date.parse("2024-01-11T00:00:00Z"), mid: Date.parse("2024-01-13T00:00:00Z"), end: Date.parse("2024-01-16T00:00:00Z") };
  // New York's summer: Thu 2024-06-13 to Mon 2024-06-17 (the hour off 21:00-22:00 UTC; Friday's close 21:00, Sunday's
  // open 22:00). Thu 22:00's bid row twice (the second finds no ask: one side); Fri 20:00's ask row twice (the later
  // replaces the earlier)
  const summer = handRaw([
    mrow("2024-06-13T20:30:00Z", [50010.0, 50010.4, 50009.8, 50010.2], [50010.3, 50010.7, 50010.1, 50010.5]),
    mrow("2024-06-13T20:59:00Z", [50010.2, 50010.6, 50010.1, 50010.4], [50010.5, 50010.9, 50010.4, 50010.7]),
    mrow("2024-06-13T22:00:00Z", [50010.4, 50010.5, 50009.9, 50010.0], [50010.7, 50010.8, 50010.2, 50010.3]),
    mrow("2024-06-13T22:00:00Z", [50020.0, 50020.0, 50020.0, 50020.0], []),
    mrow("2024-06-14T20:00:00Z", [], [50030.0, 50030.0, 50030.0, 50030.0]),
    mrow("2024-06-14T20:00:00Z", [50011.0, 50011.2, 50010.9, 50011.1], [50011.3, 50011.5, 50011.2, 50011.4]),
    mrow("2024-06-14T20:59:00Z", [50011.1, 50011.6, 50011.0, 50011.5], [50011.4, 50011.9, 50011.3, 50011.8]),
    mrow("2024-06-16T22:00:00Z", [50012.0, 50012.3, 50011.9, 50012.2], [50012.3, 50012.6, 50012.2, 50012.5]),
    mrow("2024-06-17T00:15:00Z", [50012.2, 50012.4, 50012.1, 50012.3], [50012.5, 50012.7, 50012.4, 50012.6]),
  ], ["2024-06-13", "2024-06-14", "2024-06-16", "2024-06-17"]);
  const sp: Period = { loadFrom: Date.parse("2024-06-13T00:00:00Z"), start: Date.parse("2024-06-13T00:00:00Z"), mid: Date.parse("2024-06-15T00:00:00Z"), end: Date.parse("2024-06-18T00:00:00Z") };

  const W_TH21_1H: HandBar = ["2024-01-11T21:00:00Z", 0, 50000.1, 50000.9, 49999.9, 50000.3, 50000.4, 50001.2, 50000.2, 50000.6, 50000.45];
  const W_TH23: HandBar = ["2024-01-11T23:00:00Z", 0, 50000.3, 50000.35, 49999.5, 49999.8, 50000.6, 50000.65, 49999.8, 50000.1, 49999.95];
  const W_FR00: HandBar = ["2024-01-12T00:00:00Z", 0, 49999.8, 50000.0, 49999.7, 49999.9, 50000.1, 50000.3, 50000.0, 50000.2, 50000.05];
  const W_FR20: HandBar = ["2024-01-12T20:00:00Z", 0, 50002.123, 50002.5, 50002.0, 50002.4, 50002.444, 50002.8, 50002.321, 50002.717, 50002.56];
  const W_FR21_1H: HandBar = ["2024-01-12T21:00:00Z", 0, 50002.4, 50003.1, 50002.2, 50003.0, 50002.7, 50003.4, 50002.5, 50003.3, 50003.15];
  const W_SU23_1H: HandBar = ["2024-01-14T23:00:00Z", 0, 50004.0, 50004.5, 50003.8, 50004.1, 50004.3, 50004.8, 50004.1, 50004.4, 50004.25];
  const W_MO00: HandBar = ["2024-01-15T00:00:00Z", 0, 50004.1, 50004.6, 50004.05, 50004.55, 50004.4, 50004.9, 50004.35, 50004.85, 50004.7];
  const W_TH21_30: HandBar = ["2024-01-11T21:00:00Z", 0, 50000.1, 50000.9, 49999.9, 50000.6, 50000.4, 50001.2, 50000.2, 50000.9, 50000.75];
  const W_TH2130: HandBar = ["2024-01-11T21:30:00Z", 0, 50000.6, 50000.7, 50000.1, 50000.3, 50000.9, 50001.0, 50000.4, 50000.6, 50000.45];
  const W_FR21_30: HandBar = ["2024-01-12T21:00:00Z", 0, 50002.4, 50003.0, 50002.2, 50002.9, 50002.7, 50003.3, 50002.5, 50003.2, 50003.05];
  const W_FR2130: HandBar = ["2024-01-12T21:30:00Z", 0, 50002.9, 50003.1, 50002.8, 50003.0, 50003.2, 50003.4, 50003.1, 50003.3, 50003.15];
  const W_SU23_30: HandBar = ["2024-01-14T23:00:00Z", 0, 50004.0, 50004.5, 50003.8, 50004.2, 50004.3, 50004.8, 50004.1, 50004.5, 50004.35];
  const W_SU2330: HandBar = ["2024-01-14T23:30:00Z", 0, 50004.2, 50004.3, 50004.0, 50004.1, 50004.5, 50004.6, 50004.3, 50004.4, 50004.25];
  const S_TH20_1H: HandBar = ["2024-06-13T20:00:00Z", 0, 50010.0, 50010.6, 50009.8, 50010.4, 50010.3, 50010.9, 50010.1, 50010.7, 50010.55];
  const S_TH22: HandBar = ["2024-06-13T22:00:00Z", 0, 50010.4, 50010.5, 50009.9, 50010.0, 50010.7, 50010.8, 50010.2, 50010.3, 50010.15];
  const S_FR20_1H: HandBar = ["2024-06-14T20:00:00Z", 0, 50011.0, 50011.6, 50010.9, 50011.5, 50011.3, 50011.9, 50011.2, 50011.8, 50011.65];
  const S_SU22: HandBar = ["2024-06-16T22:00:00Z", 0, 50012.0, 50012.3, 50011.9, 50012.2, 50012.3, 50012.6, 50012.2, 50012.5, 50012.35];
  const S_MO00: HandBar = ["2024-06-17T00:00:00Z", 0, 50012.2, 50012.4, 50012.1, 50012.3, 50012.5, 50012.7, 50012.4, 50012.6, 50012.45];
  const S_TH2030: HandBar = ["2024-06-13T20:30:00Z", 0, 50010.0, 50010.6, 50009.8, 50010.4, 50010.3, 50010.9, 50010.1, 50010.7, 50010.55];
  const S_FR20_30: HandBar = ["2024-06-14T20:00:00Z", 0, 50011.0, 50011.2, 50010.9, 50011.1, 50011.3, 50011.5, 50011.2, 50011.4, 50011.25];
  const S_FR2030: HandBar = ["2024-06-14T20:30:00Z", 0, 50011.1, 50011.6, 50011.0, 50011.5, 50011.4, 50011.9, 50011.3, 50011.8, 50011.65];

  type Case = { name: string; raw: Raw; p: Period; data: [number, number, number, number]; C: Chart; fill: Fill; cnt: [number, number, number, number, number]; rows: Array<HandBar | ["rep", number, HandBar]> };
  // data: files, oneSide, crossed, minutes; cnt: cut, friday, sunday, weekday, removedWeekend
  const cases: Case[] = [
    { name: "winter 1h twelve", raw: winter, p: wp, data: [8, 2, 1, 12], C: "1h", fill: "twelve", cnt: [8, 0, 6, 1, 1], rows: [
      W_TH21_1H, flatOf("2024-01-11T22:00:00Z", 50000.3, 50000.6, 50000.45), W_TH23, W_FR00, W_FR20, W_FR21_1H,
      ["rep", 6, flatOf("2024-01-14T17:00:00Z", 50003.05, 50003.35, 50003.2)], W_SU23_1H, W_MO00,
    ] },
    { name: "winter 1h none", raw: winter, p: wp, data: [8, 2, 1, 12], C: "1h", fill: "none", cnt: [8, 0, 0, 0, 1], rows: [
      W_TH21_1H, W_TH23, W_FR00, W_FR20, W_FR21_1H, W_SU23_1H, W_MO00,
    ] },
    { name: "winter 30min twelve", raw: winter, p: wp, data: [8, 2, 1, 12], C: "30min", fill: "twelve", cnt: [11, 0, 12, 4, 1], rows: [
      W_TH21_30, W_TH2130, flatOf("2024-01-11T22:00:00Z", 50000.3, 50000.6, 50000.45), flatOf("2024-01-11T22:30:00Z", 50000.3, 50000.6, 50000.45),
      W_TH23, flatOf("2024-01-11T23:30:00Z", 49999.8, 50000.1, 49999.95), W_FR00, W_FR20,
      flatOf("2024-01-12T20:30:00Z", 50002.4, 50002.717, 50002.56), W_FR21_30, W_FR2130,
      ["rep", 12, flatOf("2024-01-14T17:00:00Z", 50003.05, 50003.35, 50003.2)], W_SU23_30, W_SU2330, W_MO00,
    ] },
    { name: "winter 30min none", raw: winter, p: wp, data: [8, 2, 1, 12], C: "30min", fill: "none", cnt: [11, 0, 0, 0, 1], rows: [
      W_TH21_30, W_TH2130, W_TH23, W_FR00, W_FR20, W_FR21_30, W_FR2130, W_SU23_30, W_SU2330, W_MO00,
    ] },
    { name: "summer 1h twelve", raw: summer, p: sp, data: [8, 1, 0, 7], C: "1h", fill: "twelve", cnt: [5, 1, 5, 2, 0], rows: [
      S_TH20_1H, flatOf("2024-06-13T21:00:00Z", 50010.4, 50010.7, 50010.55), S_TH22, S_FR20_1H,
      flatOf("2024-06-14T21:00:00Z", 50011.5, 50011.8, 50011.65), ["rep", 5, flatOf("2024-06-16T17:00:00Z", 50011.5, 50011.8, 50011.65)],
      S_SU22, flatOf("2024-06-16T23:00:00Z", 50012.2, 50012.5, 50012.35), S_MO00,
    ] },
    { name: "summer 1h none", raw: summer, p: sp, data: [8, 1, 0, 7], C: "1h", fill: "none", cnt: [5, 0, 0, 0, 0], rows: [
      S_TH20_1H, S_TH22, S_FR20_1H, S_SU22, S_MO00,
    ] },
    { name: "summer 30min twelve", raw: summer, p: sp, data: [8, 1, 0, 7], C: "30min", fill: "twelve", cnt: [6, 2, 10, 5, 0], rows: [
      S_TH2030, flatOf("2024-06-13T21:00:00Z", 50010.4, 50010.7, 50010.55), flatOf("2024-06-13T21:30:00Z", 50010.4, 50010.7, 50010.55),
      S_TH22, S_FR20_30, S_FR2030, flatOf("2024-06-14T21:00:00Z", 50011.5, 50011.8, 50011.65),
      flatOf("2024-06-14T21:30:00Z", 50011.5, 50011.8, 50011.65),
      ["rep", 10, flatOf("2024-06-16T17:00:00Z", 50011.5, 50011.8, 50011.65)], S_SU22,
      ["rep", 3, flatOf("2024-06-16T22:30:00Z", 50012.2, 50012.5, 50012.35)], S_MO00,
    ] },
    { name: "summer 30min none", raw: summer, p: sp, data: [8, 1, 0, 7], C: "30min", fill: "none", cnt: [6, 0, 0, 0, 0], rows: [
      S_TH2030, S_TH22, S_FR20_30, S_FR2030, S_SU22, S_MO00,
    ] },
  ];
  // the hand files written as dukascopy.py's and read back through the real loader
  const dirs = new Map<Raw, string>([[winter, `${OUT}/hand/winter`], [summer, `${OUT}/hand/summer`]]);
  const read = new Map<Raw, Raw>();
  for (const [raw, dir] of dirs) {
    await writeRaw(dir, raw);
    read.set(raw, await readRaw(dir, raw === winter ? wp : sp));
  }
  for (const cs of cases) {
    const { m, data } = joinOf(read.get(cs.raw)!, cs.p);
    if (data.files !== cs.data[0] || data.oneSide !== cs.data[1] || data.crossed !== cs.data[2] || data.minutes !== cs.data[3]) stop(`check 1a ${cs.name}: the data counts`);
    const b = barsOf(m, cs.C, cs.fill, cs.p);
    const cnt = [b.cut, b.friday, b.sunday, b.weekday, b.removedWeekend];
    if (cnt.some((v, i) => v !== cs.cnt[i])) stop(`check 1a ${cs.name}: the counts ${cnt.join(",")}`);
    const want = expandHand(cs.rows, b.D);
    if (want.length !== b.n) stop(`check 1a ${cs.name}: ${b.n} bars, ${want.length} by hand`);
    want.forEach((w, i) => {
      const got = [isoZ(b.t[i]), b.flat[i], b.bo[i], b.bh[i], b.bl[i], b.bc[i], b.ao[i], b.ah[i], b.al[i], b.ac[i], b.c[i]];
      got.forEach((v, j) => {
        if (!Object.is(v, w[j])) stop(`check 1a ${cs.name}: bar ${i} field ${j}`);
      });
    });
    n++;
  }
  return n;
};

// (b) the follow, by hand: minutes from T0 = Wednesday 2024-01-10 10:00 UTC, level 50,000, ask = bid + 0.3 unless said
const handFollow = () => {
  const T0 = Date.parse("2024-01-10T10:00:00Z");
  const mk = (rows: Array<[number, number[], number[]]>): Book => {
    const m = newMinutes(rows.length);
    rows.forEach(([at, b, a], k) => {
      m.u[k] = T0 + at * MINUTE;
      [m.bo[k], m.bh[k], m.bl[k], m.bc[k]] = b;
      [m.ao[k], m.ah[k], m.al[k], m.ac[k]] = a.length ? a : b.map((v) => Number((v + 0.3).toFixed(3)));
    });
    return bookOf(m);
  };
  const end = T0 + 1000 * MINUTE;
  type Want = [Side, "tp" | "open", number, number, number, number, Array<number | null>];
  const cases: Array<[string, Book, Want]> = [
    // a BUY (in at the ask close 50000.300, target 50001.300) whose tp minute also sets its mae: at +1 the bid's low
    // 49998.000 (worst 2.3) and its high 50001.300 (the target, exactly)
    ["tp minute sets the mae", mk([
      [-1, [50000.0, 50000.1, 49999.9, 50000.0], []],
      [0, [50000.0, 50000.2, 49999.5, 50000.1], []],
      [1, [50000.1, 50001.3, 49998.0, 50000.5], []],
      [2, [50000.5, 50009.0, 50000.4, 50008.0], []],
    ]), ["BUY", "tp", T0 + 2 * MINUTE, 1, 2.3, 2, [7.7, 7.7, null]]],
    // a BUY through a minute that opens beyond the target: out at the target, pl exactly 1
    ["opens beyond the target", mk([
      [-1, [50000.0, 50000.1, 49999.9, 50000.0], []],
      [0, [50000.0, 50000.5, 49999.9, 50000.4], []],
      [1, [50003.0, 50003.5, 50002.8, 50003.2], []],
    ]), ["BUY", "tp", T0 + 2 * MINUTE, 1, 0.4, 2, [2.9, 2.9, null]]],
    // a SELL (in at the bid close 50000.000, target 49999.000) never reaching it: open at the last ask close 49999.500
    ["a SELL never reaching it", mk([
      [-1, [50000.0, 50000.1, 49999.9, 50000.0], []],
      [0, [50000.0, 50000.5, 49999.5, 50000.3], [50000.3, 50000.8, 50000.1, 50000.6]],
      [1, [50000.3, 50001.2, 49999.0, 50000.7], [50000.6, 50001.5, 49999.2, 50001.0]],
      [5, [50000.6, 50000.6, 49998.7, 49999.2], [50000.9, 50000.9, 49999.001, 49999.5]],
    ]), ["SELL", "open", T0 + 6 * MINUTE, 0.5, 1.5, 6, [0.5, 0.5, null]]],
    // a BUY with no minute for two hours: at 60 minutes the price is the entry bar's own (minus the spread); the minute
    // at +239 ends at T0 + 240 exactly (in), the one at +240 opens beyond the target (tp); 1440 is beyond END
    ["the horizons", mk([
      [-1, [50000.0, 50000.1, 49999.9, 50000.0], []],
      [120, [50000.5, 50000.6, 50000.4, 50000.55], []],
      [239, [50000.75, 50000.9, 50000.7, 50000.8], []],
      [240, [50009.0, 50009.0, 50009.0, 50009.0], []],
    ]), ["BUY", "tp", T0 + 241 * MINUTE, 1, 0, 241, [-0.3, 0.5, null]]],
  ];
  for (const [name, bk, [side, result, T, pl, mae, minutes, plH]] of cases) {
    const E = side === "BUY" ? bk.P.ac[0] : bk.P.bc[0];
    const want: Out = { result, T, pl, mae, minutes, plH };
    const a = follow(bk, side, E, T0, 1, end);
    const b = followPlain(bk.m, bk.P, side, E, T0, 1, end);
    if (!sameOut(a, want)) stop(`check 1b ${name}: the indexed follow`);
    if (!sameOut(b, want)) stop(`check 1b ${name}: the minute walk`);
  }
  // the index on a longer column against the plain scan, from every start, for several prices
  const rnd = mulberry32(77);
  const a = new Int32Array(9000);
  for (let k = 0; k < a.length; k++) a[k] = Math.floor(rnd() * 100000);
  const mx = new Ext(a, true);
  const mn = new Ext(a, false);
  for (let l = 0; l < a.length; l += 7) {
    for (const x of [99000, 99990, 99999, 100000]) {
      let want = -1;
      for (let k = l; k < a.length; k++) if (a[k] >= x) {
        want = k;
        break;
      }
      if (mx.first(l, x) !== want) stop("check 1b: the index's first");
      let want2 = -1;
      for (let k = l; k < a.length; k++) if (a[k] <= 100000 - x) {
        want2 = k;
        break;
      }
      if (mn.first(l, 100000 - x) !== want2) stop("check 1b: the index's first (min)");
    }
    const r = Math.min(a.length - 1, l + Math.floor(rnd() * 9000));
    let hi = -Infinity, lo = Infinity;
    for (let k = l; k <= r; k++) {
      hi = Math.max(hi, a[k]);
      lo = Math.min(lo, a[k]);
    }
    if (mx.range(l, r) !== hi || mn.range(l, r) !== lo) stop("check 1b: the index's range");
  }
  return cases.length;
};

// (c) the planted signal: c_k = 50000 - 0.02 k^2 (k = 0..799), then c_799 + 0.02 (k - 799)^2 (k = 800..1199), each to 2
// decimals; through the shipped function bar by bar: exactly one entry, a SELL at 928 with share0 1; mirrored, a BUY
const handPlanted = () => {
  const c: number[] = [];
  for (let k = 0; k <= 799; k++) c.push(Number((50000 - 0.02 * k ** 2).toFixed(2)));
  for (let k = 800; k <= 1199; k++) c.push(Number((c[799] + 0.02 * (k - 799) ** 2).toFixed(2)));
  const mirror = c.map((v) => Number((100000 - v).toFixed(2)));
  for (const [xs, side] of [[c, "SELL"], [mirror, "BUY"]] as const) {
    const got: string[] = [];
    for (let n = 599; n <= 1199; n++) {
      const e = fadeCloseEntryAt(xs.slice(n - 599, n + 1));
      if (e) got.push(`${n} ${e.side} ${e.share0}`);
    }
    if (got.length !== 1 || got[0] !== `928 ${side} 1`) stop(`check 1c: the planted ${side}: ${got.length} entries`);
  }
  return 2;
};

// (d) the reads, from the shipped twelveCloseDue and isPossiblyClosed
const handReads = () => {
  const cases: Array<[Chart, string, boolean]> = [
    ["30min", "2024-01-12T20:30:00Z", true], ["30min", "2024-01-12T21:00:00Z", false], ["30min", "2024-01-12T21:30:00Z", false],
    ["30min", "2024-01-14T21:30:00Z", false], ["30min", "2024-01-14T22:00:00Z", true], ["30min", "2024-01-14T22:30:00Z", true],
    ["1h", "2024-01-12T20:00:00Z", true], ["1h", "2024-01-12T21:00:00Z", false], ["1h", "2024-01-12T22:00:00Z", false],
    ["1h", "2024-01-14T21:00:00Z", false], ["1h", "2024-01-14T22:00:00Z", true], ["1h", "2024-01-14T23:00:00Z", true],
  ];
  for (const [C, at, want] of cases) if (mailedOf(C, Date.parse(at)) !== want) stop(`check 1d: ${C} ${at}`);
  return cases.length;
};

// ---- print (the numbers of the spec's (f)) ------------------------------------------------------------------------------

const f2 = (v: unknown) => (typeof v === "number" ? v.toFixed(2) : "-");
const f3 = (v: unknown) => (typeof v === "number" ? v.toFixed(3) : "-");
const f0 = (v: unknown) => (typeof v === "number" ? String(v) : "-");

// Fisher's exact test, two-sided (the tables no more likely than the one seen, a relative 1e-7 tolerance)
const fisher = (a: number, b: number, c: number, d: number): number => {
  const n = a + b + c + d;
  const lf = [0];
  for (let i = 1; i <= n; i++) lf.push(lf[i - 1] + Math.log(i));
  const r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d;
  const lp = (x: number) => lf[r1] + lf[r2] + lf[c1] + lf[c2] - lf[n] - lf[x] - lf[r1 - x] - lf[c1 - x] - lf[r2 - c1 + x];
  const p0 = lp(a);
  let p = 0;
  for (let x = Math.max(0, c1 - r2); x <= Math.min(r1, c1); x++) {
    const q = lp(x);
    if (q <= p0 + 1e-7) p += Math.exp(q);
  }
  return Math.min(1, p);
};

const sha256 = async (path: string): Promise<string> => {
  const buf = await Deno.readFile(path);
  const h = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(h)).map((x) => x.toString(16).padStart(2, "0")).join("");
};

// deno-lint-ignore no-explicit-any
type J = any;
const printAll = async () => {
  const files = [`${OUT}/twelve/rows.csv`, `${OUT}/twelve/summary.json`, `${OUT}/none/rows.csv`, `${OUT}/none/summary.json`, `${OUT}/null.json`];
  for (const f of files) console.log(`sha256 ${await sha256(f)}  ${f}`);
  const S: Record<Fill, J> = { twelve: JSON.parse(await Deno.readTextFile(files[1])), none: JSON.parse(await Deno.readTextFile(files[3])) };
  const NUL: J = JSON.parse(await Deno.readTextFile(files[4]));
  const metaLess = (m: J, k: string) => JSON.stringify(Object.fromEntries(Object.entries(m).filter(([x]) => x !== k)));
  for (const f of FILLS) {
    if (metaLess(NUL.meta, "seeds") !== metaLess(S[f].meta, "fill")) stop(`print: null.json's meta is not summary.json's (${f})`);
  }
  const m = S.twelve.meta;
  console.log(`\nperiod ${m.start} .. ${m.end} (halves at ${m.mid}); take profit $${m.tpUsd} no stop, funds unlimited, every mailed signal taken; ` +
    `rule: MACD(12,26,9) of ${m.window} closes, the newest ${m.pane} bars' pane, share ${m.fadeShare}; reads 30min ${m.reads["30min"].join("-")} min, 1h ${m.reads["1h"].join("-")} min after the close`);
  console.log(`data: minute files ${S.twelve.data.files} (empty ${S.twelve.data.emptyFiles}), one-sided rows ${S.twelve.data.oneSide}, crossed ${S.twelve.data.crossed}, minutes kept ${S.twelve.data.minutes}, short days ${S.twelve.data.shortDays.length}`);
  const verdicts: Record<string, string> = {};
  for (const f of FILLS) {
    const s = S[f];
    console.log(`\n==================== fill ${f}${f === "twelve" ? " (the verdict's)" : " (beside it)"} ====================`);
    for (const C of CHARTS) {
      const ch = s.charts[C];
      const weeks = (Date.parse(m.end) - Date.parse(m.start)) / WEEK;
      console.log(`\n--- ${C}: bars ${ch.bars} (flat friday ${ch.flat.friday} sunday ${ch.flat.sunday} weekday ${ch.flat.weekday}; removed ${ch.removedWeekend}); in range ${ch.inRange}, judged ${ch.judged}, flat in range ${ch.flatInRange}`);
      console.log(`    signals ${ch.signals} (${f2(ch.signals / weeks)} a week), mailed and traded ${ch.entries} (${f2(ch.entriesPerWeek)} a week; top/SELL ${ch.top}, bottom/BUY ${ch.bottom}), not mailed ${ch.notMailed}; ` +
      `flat-bar signals mailed ${ch.flatSignals.mailed} not mailed ${ch.flatSignals.notMailed} (emails in production, not traded here); baseline bars ${ch.baseEntries}; orders not filled 0`);
      for (const dir of ["fade", "flow", "base"] as const) {
        const gr = ch[dir];
        for (const k of Object.keys(gr)) {
          const g = gr[k];
          if (!g.trades) {
            console.log(`    ${dir.padEnd(4)} ${k.padEnd(9)} no trade`);
            continue;
          }
          console.log(`    ${dir.padEnd(4)} ${k.padEnd(9)} trades ${g.trades} tp ${g.tp} open ${g.open} win ${f2(g.winPct)}% | P/L a trade mean $${f3(g.plMean)} median $${f3(g.plMedian)} sum $${f2(g.plSum)}` +
            ` | mae median $${f2(g.maeMedian)} p90 $${f2(g.maeP90)} p99 $${f2(g.maeP99)} max $${f2(g.maeMax)} (>= $1/5/10/50/100/500: ${AT_LEAST.map((x) => g.maeAtLeast[String(x)]).join("/")})` +
            ` | to target min median ${f0(g.tpMinutesMedian)} p90 ${f0(g.tpMinutesP90)} max ${f0(g.tpMinutesMax)}` +
            ` | open ${g.open}: P/L sum $${f2(g.openPlSum)} worst $${f2(g.openPlWorst)} mae max $${f2(g.openMaeMax)} held max ${f0(g.openMinutesMax)} min`);
          console.log(`    ${"".padEnd(14)} fixed exits: ${HS.map((H) => {
            const h = g.h[String(H)];
            return `${H}m in profit ${f2(h.profitPct)}% (${h.profit}/${h.trades}, beyond ${h.beyond}) mean $${f3(h.plMean)} median $${f3(h.plMedian)}`;
          }).join(" | ")}`);
        }
      }
      for (const dir of ["fade", "flow"] as const) {
        const ed = ch.edge[dir];
        console.log(`    edge ${dir} (signal minus the baseline at its own sides): ${GROUPS.map((k) => `${k} win ${f2(ed[k].win)} ${HS.map((H) => `${H}m ${f2(ed[k][String(H)].pct)}pt $${f3(ed[k][String(H)].pl)}`).join(" ")}`).join(" | ")}`);
      }
    }
    const a30 = s.charts["30min"].fade.all;
    const a1h = s.charts["1h"].fade.all;
    console.log(`\nowner's measure (win rate at $1.00, no stop; near 100% by construction, does not decide): 30min ${f2(a30.winPct)}% (${a30.tp}/${a30.trades}) vs 1h ${f2(a1h.winPct)}% (${a1h.tp}/${a1h.trades}); ` +
      `Fisher's exact, two-sided, tp/open: p = ${a30.trades && a1h.trades ? fisher(a30.tp, a30.open, a1h.tp, a1h.open).toPrecision(3) : "-"} (the trades overlap: the real evidence is weaker)`);
    // the walks
    const walksOf = (pick: (w: J) => number | null) => NUL.walks.map((w: J) => pick(w[f]));
    const range = (xs: Array<number | null>) => (xs.some((x) => x === null) ? null : { lo: Math.min(...(xs as number[])), hi: Math.max(...(xs as number[])) });
    let up = true, down = true;
    console.log(`\nΔ = fade's edge on 30min minus fade's edge on 1h (percentage points in profit), against ${NUL.walks.length} driftless walks:`);
    for (const H of HS) {
      const c = s.compare[String(H)];
      const r = range(walksOf((w) => w.compare[String(H)].all.pct));
      const d = c.all.pct;
      const above = r !== null && d !== null && d > r.hi;
      const below = r !== null && d !== null && d < r.lo;
      const h1 = c.half1.pct, h2 = c.half2.pct;
      up = up && above && h1 !== null && h2 !== null && h1 > 0 && h2 > 0;
      down = down && below && h1 !== null && h2 !== null && h1 < 0 && h2 < 0;
      console.log(`  ${String(H).padStart(4)}m: Δ all ${f2(d)} (walks ${r ? `${f2(r.lo)} .. ${f2(r.hi)}` : "-"}: ${above ? "above all" : below ? "below all" : "inside"}), half1 ${f2(h1)}, half2 ${f2(h2)}; Δ dollars a trade all $${f3(c.all.pl)}`);
    }
    console.log(`  win-rate Δ (does not decide): all ${f2(s.compare.win.all)} half1 ${f2(s.compare.win.half1)} half2 ${f2(s.compare.win.half2)}`);
    for (const C of CHARTS) {
      let better = true;
      const parts: string[] = [];
      for (const H of HS) {
        const e = s.charts[C].edge.fade.all[String(H)].pct;
        const r = range(walksOf((w) => w[C].edge.all[String(H)].pct));
        better = better && r !== null && e !== null && e > r.hi;
        parts.push(`${H}m ${f2(e)} (walks max ${r ? f2(r.hi) : "-"})`);
      }
      console.log(`  ${C}: fade better than no signal? ${better ? "yes" : "no"} — pct edge ${parts.join(", ")}; dollar edges ${HS.map((H) => `$${f3(s.charts[C].edge.fade.all[String(H)].pl)}`).join(" ")} (do not decide)`);
    }
    verdicts[f] = up ? "the 30-minute chart is more accurate" : down ? "the 1-hour chart is more accurate" : "not told apart";
    console.log(`  VERDICT (${f}): ${verdicts[f]}`);
    // the owner's measure beside the verdict: when the two name different charts, it is said
    const w30 = a30.winPct, w1h = a1h.winPct;
    const winSays = w30 === null || w1h === null || w30 === w1h ? null : w30 > w1h ? "30min" : "1h";
    if (winSays !== null && (up || down) && winSays !== (up ? "30min" : "1h")) {
      console.log(`  NOTE (${f}): the win rate at $1.00 is higher on ${winSays}, the verdict names the other chart`);
    }
  }
  console.log(`\nVERDICT: ${verdicts.twelve} (fill twelve); fill none: ${verdicts.none}${verdicts.twelve !== verdicts.none ? " — they differ: the result depends on how the break and pre-open bars are cut, which is not known on the 30-minute chart" : ""}`);
};

// ---- the modes ----------------------------------------------------------------------------------------------------------

const say = (s: string) => console.log(s);

const runSynthetic = async () => {
  checkPeriod(PERIOD);
  checkShipped();
  say("check 4: FADE_SHARE 1, LEVEL_WINDOW 600, ZONE_BARS 120, freshFor 20 and 30 minutes, reads 1-19 and 1-29: ok");
  say(`check 1a (bars by hand): ${await handBars()} cases ok`);
  say(`check 1b (the follow by hand, and the index): ${handFollow()} cases ok`);
  say(`check 1c (the planted signal): ${handPlanted()} series ok`);
  say(`check 1d (the reads): ${handReads()} closes ok`);
  for (const seed of SEEDS) {
    const raw = walkRaw(seed, PERIOD);
    const mem = studyOf(raw, PERIOD, true);
    const dir = `${OUT}/walk${seed}`;
    await writeRaw(`${dir}/duka`, raw);
    const back = studyOf(await readRaw(`${dir}/duka`, PERIOD), PERIOD, true);
    for (const f of FILLS) {
      if (mem.fills[f].csv !== back.fills[f].csv) stop(`check 3 (walk ${seed} ${f}): rows.csv read back differs`);
      if (mem.fills[f].json !== back.fills[f].json) stop(`check 3 (walk ${seed} ${f}): summary.json read back differs`);
    }
    await writeStudy(dir, back);
    let follows = 0, looks = 0, levels = 0;
    for (const f of FILLS) {
      checkCounts(back.fills[f]);
      follows += checkFollow(back.book, back.fills[f], PERIOD);
      looks += checkLookAhead(back.book, back.fills[f], PERIOD);
      levels += checkNoLevel(back.fills[f]);
    }
    const zh = FILLS.reduce((s, f) => s + CHARTS.reduce((t, C) => t + back.fills[f].runs[C].sig.zonesHeld, 0), 0);
    const d = back.data;
    say(`walk ${seed}: files ${d.files} (empty ${d.emptyFiles}), one side ${d.oneSide}, crossed ${d.crossed}, minutes ${d.minutes}, short days ${d.shortDays.length}; ` +
      FILLS.map((f) => CHARTS.map((C) => {
        const r = back.fills[f].runs[C];
        return `${f} ${C}: bars ${r.b.n} judged ${r.sig.judged} entries ${r.sig.entries.length} base ${r.sig.baseBars.length}`;
      }).join("; ")).join("; "));
    say(`walk ${seed}: check 2 ${looks} cases, check 3 read back byte for byte (both fills), check 4 ${zh} bars, check 5 ${follows} trades, check 6, check 8 ${levels} numbers: ok`);
  }
};

const runReal = async () => {
  checkPeriod(PERIOD);
  checkShipped();
  say("check 4: FADE_SHARE 1, LEVEL_WINDOW 600, ZONE_BARS 120, freshFor 20 and 30 minutes, reads 1-19 and 1-29: ok");
  const raw = await readRaw(DUKA, PERIOD);
  const s = studyOf(raw, PERIOD, true);
  const d = s.data;
  say(`data: files ${d.files} (empty ${d.emptyFiles}), rows on one side ${d.oneSide}, crossed ${d.crossed}, minutes kept ${d.minutes} (${dateOf(s.book.m.u[0])} .. ${dateOf(s.book.m.u[s.book.m.n - 1])})`);
  say(`data: short days (not Sunday, under 1,000 minutes) ${d.shortDays.length}: ${d.shortDays.map(([dt, k]) => `${dt} ${k}`).join(", ") || "-"}`);
  for (const f of FILLS) {
    for (const C of CHARTS) {
      const r = s.fills[f].runs[C];
      say(`bars ${f} ${C}: ${r.b.n} (cut ${r.b.cut}, flat friday ${r.b.friday} sunday ${r.b.sunday} weekday ${r.b.weekday}, removed ${r.b.removedWeekend}); in range ${r.sig.inRange}, judged ${r.sig.judged}, flat in range ${r.sig.flatInRange}`);
    }
  }
  let follows = 0, looks = 0;
  for (const f of FILLS) {
    checkCounts(s.fills[f]);
    follows += checkFollow(s.book, s.fills[f], PERIOD);
    looks += checkLookAhead(s.book, s.fills[f], PERIOD);
  }
  const zh = FILLS.reduce((t, f) => t + CHARTS.reduce((u, C) => u + s.fills[f].runs[C].sig.zonesHeld, 0), 0);
  say(`check 2 ${looks} cases, check 4 ${zh} bars, check 5 ${follows} trades, check 6: ok`);
  await writeStudy(OUT, s);
  say(`written: ${OUT}/{twelve,none}/{rows.csv,summary.json} (no result printed here)`);
};

const runNull = async () => {
  checkPeriod(PERIOD);
  checkShipped();
  const walks: unknown[] = [];
  for (const seed of NULL_SEEDS) {
    const s = studyOf(walkRaw(seed, PERIOD), PERIOD, false);
    const w: Record<string, unknown> = { seed };
    for (const f of FILLS) {
      checkCounts(s.fills[f]);
      checkFollow(s.book, s.fills[f], PERIOD);
      const fr = s.fills[f];
      const nw: Record<string, unknown> = {};
      for (const C of CHARTS) {
        const ch = (fr.summary as J).charts[C];
        nw[C] = { entries: ch.entries, winPct: ch.fade.all.winPct, edge: { all: fr.ed[C].fade.all, half1: fr.ed[C].fade.half1, half2: fr.ed[C].fade.half2 } };
      }
      nw.compare = fr.compare;
      w[f] = nw;
    }
    walks.push(w);
    say(`null walk ${seed}: done (minutes ${s.data.minutes})`);
  }
  const { fill: _f, ...meta } = metaOf(PERIOD);
  await Deno.mkdir(OUT, { recursive: true });
  await Deno.writeTextFile(`${OUT}/null.json`, JSON.stringify({ meta: { ...meta, seeds: NULL_SEEDS }, walks }, null, 1));
  say(`written: ${OUT}/null.json (${NULL_SEEDS.length} walks)`);
};

try {
  if (MODE === "synthetic") await runSynthetic();
  else if (MODE === "real") await runReal();
  else if (MODE === "null") await runNull();
  else if (MODE === "print") await printAll();
  else stop(`MODE "${MODE}": synthetic, real, null or print`);
} catch (e) {
  if (e instanceof Stop) {
    console.log(`STOP: ${e.message}`);
    Deno.exit(1);
  }
  throw e;
}
