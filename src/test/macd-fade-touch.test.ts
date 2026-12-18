// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。」, not
// measured first): the MACD fade judged while the bar forms — the touch rule (supabase/functions/_shared/macd-fade-touch.ts).
//
//   1. touchEntryFromState(fadeStateOf(C), H, L) is touchEntryAt(C, H, L) bit for bit, on seeded walks of JPY pairs
//      (3 decimals), the others (5), gold (2) and a share (1), with the bars' own highs and lows and prices near and far
//   2. with H = L = the bar's close the touch rule is the close rule (closeEntryAt / fadeCloseEntryAt) bit for bit
//   3. both sides at once (a very wide bar): no entry, both = true, never thrown
//   4. fewer than 599 closes, a close, a high or a low that is no number: no entry
//   5. the decision is monotone in the price: once the line is at the top with some x, it is with any higher x (the
//      bottom with any lower x); a touch by the high so far stays a touch as the high rises
//   6. the state's row (public.macd_fade_state's columns) read back
// Nothing here measures whether the rule wins: it is not measured (CLAUDE.md).
import { describe, expect, it } from "vitest";
import { macd } from "../../supabase/functions/_shared/macd";
import { LEVEL_WINDOW, zoneAt } from "../../supabase/functions/_shared/macd-level";
import { closeEntryAt, closeZonesAt, FADE_SHARE, fadeCloseEntryAt, type FadeEntry } from "../../supabase/functions/_shared/macd-fade";
import { atShare, rideLineAt, rideStateOf } from "../../supabase/functions/_shared/macd-ride";
import { isPossiblyClosed, isPossiblyClosedFor, lastCloseFor, nextOpenFor } from "../../supabase/functions/_shared/market-hours";
import { parseTwelveData } from "../../supabase/functions/live-chart/logic";
import { freshFor, twelveCloseDue } from "../../supabase/functions/signal-alerts/indicators";
import {
  FADE_TOUCH_FROM_MS,
  type FadeState,
  fadeStateFrom,
  fadeStateOf,
  fadeStateRow,
  TOUCH_CLOSES,
  type TouchResult,
  touchEntryAt,
  touchEntryFromState,
} from "../../supabase/functions/_shared/macd-fade-touch";

const W = LEVEL_WINDOW;
const C = TOUCH_CLOSES;
const MIN = 60_000;
const H = 3_600_000;
// the loops over the walks take a few seconds each: room for a slower machine
const SLOW = 120_000;

// ---- seeded walks (as src/test/macd-ride.test.ts makes them) ---------------------------------

const rndOf = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

interface Bar {
  high: number;
  low: number;
  close: number;
}

// bars of a seeded walk, rounded to `d` decimals as a chart draws them (the high at or above the open and the close,
// the low at or below them; `wick` how far past them they can go, as a share of the price; `drift` a trend per bar,
// so the line rides the pane's edge for a while)
const walk = (n: number, seed: number, start: number, d: number, wick = 0.0015, drift = 0): Bar[] => {
  const rnd = rndOf(seed);
  const out: Bar[] = [];
  let v = start;
  for (let i = 0; i < n; i++) {
    const open = v;
    const trend = drift * Math.sin(i / 90);
    v *= 1 + (rnd() - 0.5) * 0.004 + trend;
    const high = Math.max(open, v) * (1 + rnd() * wick);
    const low = Math.min(open, v) * (1 - rnd() * wick);
    out.push({ high: Number(high.toFixed(d)), low: Number(low.toFixed(d)), close: Number(v.toFixed(d)) });
  }
  return out;
};

interface Walk {
  name: string;
  bars: Bar[];
  closes: number[];
}
const walkOf = (name: string, n: number, seed: number, start: number, d: number, wick?: number, drift?: number): Walk => {
  const bars = walk(n, seed, start, d, wick, drift);
  return { name, bars, closes: bars.map((b) => b.close) };
};

// JPY pairs (3 decimals), the others (5), gold (2), a Tokyo share (1); some with a slow trend
const WALKS: Walk[] = [
  walkOf("150.123 seed 11", 1400, 11, 150.123, 3),
  walkOf("150.123 seed 12 trend", 1400, 12, 150.123, 3, 0.002, 0.0006),
  walkOf("97.531 seed 13", 1400, 13, 97.531, 3),
  walkOf("1.08765 seed 14", 1400, 14, 1.08765, 5),
  walkOf("1.08765 seed 15 trend", 1400, 15, 1.08765, 5, 0.002, 0.0006),
  walkOf("0.65432 seed 16", 1400, 16, 0.65432, 5),
  walkOf("3600.12 seed 17", 1400, 17, 3600.12, 2),
  walkOf("3600.12 seed 18 trend", 1400, 18, 3600.12, 2, 0.003, 0.0008),
  walkOf("1234.5 seed 19", 1400, 19, 1234.5, 1),
  walkOf("1234.5 seed 20 trend", 1400, 20, 1234.5, 1, 0.003, 0.0008),
];

// the touch rule written again straight from the design's sentences (zoneAt at 599 of [...C, H] and [...C, L], Zp
// at 598 of either), for the walks below
const byTheSentences = (c599: number[], h: number, l: number, s: number): TouchResult => {
  const rh = macd([...c599, h]);
  const rl = macd([...c599, l]);
  const zh = zoneAt(rh, W - 1);
  const zl = zoneAt(rl, W - 1);
  const zp = zoneAt(rh, W - 2);
  if (zh === null || zl === null || zp === null) return { entry: null, both: false };
  const top = zh.top > 0 && zh.m >= s * zh.top && !(zp.top > 0 && zp.m >= s * zp.top);
  const bottom = zl.bottom < 0 && zl.m <= s * zl.bottom && !(zp.bottom < 0 && zp.m <= s * zp.bottom);
  if (top && bottom) return { entry: null, both: true };
  if (top) return { entry: { zside: "top", side: "SELL", z: { m: zh.m, top: zh.top, bottom: zh.bottom }, share0: zh.m / zh.top }, both: false };
  if (bottom) return { entry: { zside: "bottom", side: "BUY", z: { m: zl.m, top: zl.top, bottom: zl.bottom }, share0: zl.m / zl.bottom }, both: false };
  return { entry: null, both: false };
};

const withoutZp = (e: FadeEntry | null) => (e === null ? null : { zside: e.zside, side: e.side, z: e.z, share0: e.share0 });

// ---- 0. the numbers ---------------------------------------------------------------------------

describe("v55 the touch rule's numbers", () => {
  it("599 closes before the bar, the share the emails' (100%), and the switch at 2026-12-20 21:00 UTC (the start of the week; the release missed 2026-12-17 21:00 UTC)", () => {
    expect(C).toBe(599);
    expect(FADE_SHARE).toBe(1);
    expect(FADE_TOUCH_FROM_MS).toBe(Date.UTC(2026, 11, 20, 21, 0, 0));
    expect(FADE_TOUCH_FROM_MS).toBe(1797800400000);
    expect(new Date(FADE_TOUCH_FROM_MS).toISOString()).toBe("2026-12-20T21:00:00.000Z");
    // a Sunday in UTC, 6:00 on Monday 21 December in Japan
    expect(new Date(FADE_TOUCH_FROM_MS).getUTCDay()).toBe(0);
    expect(new Date(FADE_TOUCH_FROM_MS + 9 * 3_600_000).toISOString()).toBe("2026-12-21T06:00:00.000Z");
  });

  it("the switch is inside the weekend's closure (v55 released while the markets are shut, the owner's choice of 2026-12-18): the pairs and gold possibly shut at it, their last close Friday 18 December, their next open the pairs' Sunday 22:00 UTC and gold's Sunday 23:00 UTC (US winter time); the pairs' first bar judged is the week's first (Sunday 22:00 UTC). Gold's Twelve Data 1-hour bars are kept from Sunday 17:00 UTC: those of 17:00 to 20:00 open before the switch and are never judged (the sweep is shut at their close and the 30 minutes after it); those of 21:00 and 22:00 open at and after it and are the first gold bars v55 judges, at their close (22:01 to 22:30 and 23:01 to 23:30 UTC), though gold is shut for both", () => {
    const fri = Date.UTC(2026, 11, 18, 21, 0, 0);
    for (const pair of ["USD/JPY", "EUR/USD", "XAU/USD"]) {
      expect(isPossiblyClosedFor(pair, FADE_TOUCH_FROM_MS), pair).toBe(true);
      // (lastClose: the earliest possible Friday close; a bar of the week before opened before it)
      expect(lastCloseFor(pair, FADE_TOUCH_FROM_MS), pair).toBe(fri);
      expect(fri).toBeLessThan(FADE_TOUCH_FROM_MS);
    }
    const pairsOpen = nextOpenFor("USD/JPY", FADE_TOUCH_FROM_MS);
    const goldOpen = nextOpenFor("XAU/USD", FADE_TOUCH_FROM_MS);
    expect(pairsOpen).toBe(Date.UTC(2026, 11, 20, 22, 0, 0));
    expect(goldOpen).toBe(Date.UTC(2026, 11, 20, 23, 0, 0));
    // the pairs' week's first 1-hour bar (GMO's, from 22:00 UTC) opens after the switch, within the same Sunday
    expect(pairsOpen).toBeGreaterThan(FADE_TOUCH_FROM_MS);
    expect(pairsOpen - FADE_TOUCH_FROM_MS).toBe(H);

    // Gold's Twelve Data 1-hour bars of the weekend (made-up prices; only the times matter), as parseTwelveData keeps
    // them: none of Saturday or Sunday before 17:00 UTC, every hour from Sunday 17:00 UTC (SUNDAY_PREOPEN_UTC_HOUR),
    // the hours before gold's open (23:00 UTC) included
    const sun = (h: number) => Date.UTC(2026, 11, 20, h, 0, 0);
    const stamp = (t: number) => new Date(t).toISOString().slice(0, 19).replace("T", " ");
    const values: { datetime: string; open: string; high: string; low: string; close: string }[] = [];
    for (let t = Date.UTC(2026, 11, 18, 20, 0, 0); t <= Date.UTC(2026, 11, 21, 0, 0, 0); t += H) {
      values.unshift({ datetime: stamp(t), open: "2000.00", high: "2001.00", low: "1999.00", close: "2000.50" });
    }
    const kept = parseTwelveData({ status: "ok", values }, "1h")!.map((c) => Date.parse(`${c.datetime.replace(" ", "T")}Z`));
    const sundayKept = kept.filter((t) => t >= Date.UTC(2026, 11, 19, 0, 0, 0) && t < Date.UTC(2026, 11, 21, 0, 0, 0));
    expect(sundayKept.map((t) => new Date(t).toISOString().slice(11, 16))).toEqual(["17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00"]);

    // the minutes the Twelve Data loop looks at a bar's close (twelveCloseDue: a minute to freshFor("1h") after it)
    const dueMinutes = (open: number) => {
      const out: number[] = [];
      for (let t = open + H; t <= open + H + 40 * MIN; t += MIN) if (twelveCloseDue("1h", t) === open + H) out.push(t);
      return out;
    };
    expect(freshFor("1h")).toBe(30 * MIN);
    // 17:00 to 20:00: opened before the switch (v55 never judges them: before_touch_rule) and the sweep shut at every
    // minute their close is due (isPossiblyClosed: until Sunday 22:00 UTC), so no version judges them
    for (const h of [17, 18, 19, 20]) {
      expect(sun(h), `${h}:00`).toBeLessThan(FADE_TOUCH_FROM_MS);
      const due = dueMinutes(sun(h));
      expect(due.length, `${h}:00`).toBe(30);
      for (const t of due) expect(isPossiblyClosed(t), stamp(t)).toBe(true);
    }
    // 21:00 (opened at the switch: `newest < FADE_TOUCH_FROM_MS` does not hold) and 22:00 (gold's daily break): gold shut
    // through both, the sweep open at every minute their close is due (22:01 to 22:30, 23:01 to 23:30 UTC), so the
    // close's catch-up (index.ts fadeAtClose) judges each on its final high and low; no minute's check sees them while
    // they form (the sweep shut before 22:00; no gold minute recorded while gold is shut, isPossiblyClosedFor)
    for (const h of [21, 22]) {
      expect(sun(h), `${h}:00`).toBeGreaterThanOrEqual(FADE_TOUCH_FROM_MS);
      for (let t = sun(h); t < sun(h) + H; t += MIN) expect(isPossiblyClosedFor("XAU/USD", t), stamp(t)).toBe(true);
      const due = dueMinutes(sun(h));
      expect(stamp(due[0])).toBe(stamp(sun(h) + H + MIN));
      expect(stamp(due[due.length - 1])).toBe(stamp(sun(h) + H + 30 * MIN));
      for (const t of due) expect(isPossiblyClosed(t), stamp(t)).toBe(false);
    }
    expect(sun(21)).toBe(FADE_TOUCH_FROM_MS);
    // gold's first bar of trading (Sunday 23:00 UTC), the first judged while it forms
    expect(sun(23)).toBe(goldOpen);
    expect(isPossiblyClosedFor("XAU/USD", goldOpen)).toBe(false);
  });
});

// ---- 1. the state against the closes, bit for bit ----------------------------------------------

describe("v55 touchEntryFromState(fadeStateOf(C), H, L) is touchEntryAt(C, H, L) bit for bit", () => {
  it("on every walk, the bars' own highs and lows, and prices near and far", () => {
    let compared = 0;
    let entries = 0;
    let tops = 0;
    let bottoms = 0;
    for (const [wi, w] of WALKS.entries()) {
      const rnd = rndOf(500 + wi);
      for (let j = C; j < w.bars.length; j += 2) {
        const c599 = w.closes.slice(j - C, j);
        const st = fadeStateOf(c599);
        expect(st, `${w.name} bar ${j}`).not.toBeNull();
        const b = w.bars[j];
        const last = c599[C - 1];
        const pairs: Array<[number, number]> = [
          [b.high, b.low],
          [b.close, b.close],
          [b.high, b.close],
          [b.close, b.low],
          [last, last],
          [last * (1 + rnd() * 0.004), last * (1 - rnd() * 0.004)],
          [last * (1 + rnd() * 0.02), last * (1 - rnd() * 0.02)],
        ];
        for (const [h, l] of pairs) {
          const direct = touchEntryAt(c599, h, l);
          const fromState = touchEntryFromState(st as FadeState, h, l);
          expect(fromState, `${w.name} bar ${j} H ${h} L ${l}`).toEqual(direct);
          // and both as the design's sentences say it
          expect(direct).toEqual(byTheSentences(c599, h, l, FADE_SHARE));
          // toEqual holds numbers with Object.is: the same doubles, bit for bit; said once more for the line
          if (direct.entry !== null) {
            expect(Object.is(fromState.entry?.z.m, direct.entry.z.m)).toBe(true);
            expect(Object.is(fromState.entry?.share0, direct.entry.share0)).toBe(true);
            entries++;
            if (direct.entry.zside === "top") tops++;
            else bottoms++;
          }
          compared++;
        }
      }
    }
    expect(compared).toBeGreaterThan(20000);
    // the walks do reach the pane's edges, on both sides
    expect(entries).toBeGreaterThan(200);
    expect(tops).toBeGreaterThan(50);
    expect(bottoms).toBeGreaterThan(50);
  }, SLOW);

  it("the state is the ride's state of the same 599 closes and Zp's flags at 100% (zoneAt at 598)", () => {
    for (const w of WALKS) {
      for (let j = C; j < w.bars.length; j += 37) {
        const c599 = w.closes.slice(j - C, j);
        const st = fadeStateOf(c599) as FadeState;
        const ride = rideStateOf(c599);
        expect({ e12: st.e12, e26: st.e26, sig: st.sig, top119: st.top119, bottom119: st.bottom119 }).toEqual(ride);
        // Zp does not depend on the newest close: any x in the forming slot gives the same
        for (const x of [c599[C - 1], 0, 1e6]) {
          const zp = closeZonesAt([...c599, x])?.zp;
          expect(zp).toBeDefined();
          expect(st.zpTop).toBe(atShare(zp!, "top", FADE_SHARE));
          expect(st.zpBottom).toBe(atShare(zp!, "bottom", FADE_SHARE));
        }
      }
    }
  });

  it("of more closes the newest 599 are taken (both ways)", () => {
    const w = WALKS[1];
    for (const j of [700, 900, 1200]) {
      const b = w.bars[j];
      const all = w.closes.slice(0, j);
      const c599 = w.closes.slice(j - C, j);
      expect(touchEntryAt(all, b.high, b.low)).toEqual(touchEntryAt(c599, b.high, b.low));
      expect(fadeStateOf(all)).toEqual(fadeStateOf(c599));
      // a close older than the newest 599 is not read at all
      expect(touchEntryAt([NaN, ...all.slice(1)], b.high, b.low)).toEqual(touchEntryAt(c599, b.high, b.low));
      expect(fadeStateOf([NaN, ...all.slice(1)])).toEqual(fadeStateOf(c599));
    }
  });
});

// ---- 2. H = L = the close is the close rule ---------------------------------------------------

describe("v55 with H = L = the bar's close the touch rule is the close rule (closeEntryAt) bit for bit", () => {
  it("on every bar of every walk, at 100% and at other shares", () => {
    let entries = 0;
    for (const w of WALKS) {
      for (let j = C; j < w.bars.length; j++) {
        const c599 = w.closes.slice(j - C, j);
        const close = w.closes[j];
        const c600 = [...c599, close];
        const t = touchEntryAt(c599, close, close);
        expect(t.both).toBe(false);
        expect(t.entry, `${w.name} bar ${j}`).toEqual(withoutZp(fadeCloseEntryAt(c600)));
        if (t.entry !== null) entries++;
        if (j % 7 === 0) {
          for (const s of [0.9, 0.95, 0.96]) expect(touchEntryAt(c599, close, close, s)).toEqual({ entry: withoutZp(closeEntryAt(c600, s)), both: false });
        }
        if (j % 3 === 0) {
          const st = fadeStateOf(c599) as FadeState;
          expect(touchEntryFromState(st, close, close).entry).toEqual(withoutZp(fadeCloseEntryAt(c600)));
        }
      }
    }
    expect(entries).toBeGreaterThan(50);
  }, SLOW);

  it("every close-rule entry is a touch entry with the bar's high and low (the close lies between them)", () => {
    let seen = 0;
    for (const w of WALKS) {
      for (let j = C; j < w.bars.length; j++) {
        const c600 = w.closes.slice(j - C, j + 1);
        const e = fadeCloseEntryAt(c600);
        if (e === null) continue;
        const b = w.bars[j];
        const t = touchEntryAt(c600.slice(0, C), b.high, b.low);
        // the touch by the high (low) reaches at least as far as the close's
        expect(t.both || t.entry?.side === e.side, `${w.name} bar ${j}`).toBe(true);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(50);
  }, SLOW);
});

// ---- 3. both sides ----------------------------------------------------------------------------

describe("v55 both sides at once: no entry, both = true, never thrown", () => {
  it("a very wide bar (the high far above, the low far below) after a close at neither edge", () => {
    let both = 0;
    for (const w of WALKS) {
      for (let j = C; j < w.bars.length; j += 11) {
        const c599 = w.closes.slice(j - C, j);
        const st = fadeStateOf(c599) as FadeState;
        if (st.zpTop || st.zpBottom) continue;
        const last = c599[C - 1];
        const h = last * 1.5;
        const l = last * 0.5;
        const t = touchEntryAt(c599, h, l);
        expect(t).toEqual({ entry: null, both: true });
        expect(touchEntryFromState(st, h, l)).toEqual({ entry: null, both: true });
        // each side alone is an entry (a bar that went only up, or only down, as far)
        expect(touchEntryAt(c599, h, h).entry?.side).toBe("SELL");
        expect(touchEntryAt(c599, l, l).entry?.side).toBe("BUY");
        both++;
      }
    }
    expect(both).toBeGreaterThan(100);
  });

  it("the bar before at the top edge: a wide bar is a BUY only (the top is not re-armed)", () => {
    let seen = 0;
    for (const w of WALKS) {
      for (let j = C; j < w.bars.length; j++) {
        const c599 = w.closes.slice(j - C, j);
        const st = fadeStateOf(c599) as FadeState;
        if (!st.zpTop) continue;
        const last = c599[C - 1];
        expect(touchEntryAt(c599, last * 1.5, last * 0.5)).toMatchObject({ both: false, entry: { side: "BUY", zside: "bottom" } });
        expect(touchEntryAt(c599, last * 1.5, last).entry).toBeNull();
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(5);
  });
});

// ---- 4. nothing to judge -----------------------------------------------------------------------

describe("v55 fewer than 599 closes, or a value that is no number: no entry", () => {
  it("598 closes, none, or a gap", () => {
    const w = WALKS[0];
    const c599 = w.closes.slice(300, 300 + C);
    const last = c599[C - 1];
    const none = { entry: null, both: false };
    expect(touchEntryAt(c599.slice(1), last * 1.5, last * 0.5)).toEqual(none);
    expect(touchEntryAt([], 1, 1)).toEqual(none);
    expect(fadeStateOf(c599.slice(1))).toBeNull();
    expect(fadeStateOf([])).toBeNull();
    for (const bad of [NaN, Infinity, -Infinity, null as unknown as number, undefined as unknown as number]) {
      for (const at of [0, 300, C - 1]) {
        const c = [...c599];
        c[at] = bad;
        expect(touchEntryAt(c, last * 1.5, last * 0.5)).toEqual(none);
        expect(fadeStateOf(c)).toBeNull();
      }
      expect(touchEntryAt(c599, bad, last)).toEqual(none);
      expect(touchEntryAt(c599, last, bad)).toEqual(none);
      const st = fadeStateOf(c599) as FadeState;
      expect(touchEntryFromState(st, bad, last)).toEqual(none);
      expect(touchEntryFromState(st, last, bad)).toEqual(none);
    }
  });

  it("a share outside (0, 1] throws, as closeEntryAt does", () => {
    const c599 = WALKS[0].closes.slice(0, C);
    expect(() => touchEntryAt(c599, 1, 1, 0)).toThrow(RangeError);
    expect(() => touchEntryAt(c599, 1, 1, 1.01)).toThrow(RangeError);
  });
});

// ---- 5. monotone in the price -------------------------------------------------------------------

describe("v55 the decision is monotone in the price", () => {
  it("the line at the top for x stays at it for any higher x; at the bottom for x, for any lower x", () => {
    let flips = 0;
    for (const w of WALKS) {
      for (let j = C; j < w.bars.length; j += 23) {
        const c599 = w.closes.slice(j - C, j);
        const st = fadeStateOf(c599) as FadeState;
        const last = c599[C - 1];
        const xs: number[] = [];
        for (let k = -60; k <= 60; k++) xs.push(last * (1 + k * 0.0005));
        let wasTop = false;
        let wasBottom = true;
        for (const x of xs) {
          const z = rideLineAt(st, x);
          const top = atShare(z, "top", FADE_SHARE);
          const bottom = atShare(z, "bottom", FADE_SHARE);
          // once at the top, at the top from there up; once off the bottom, off it from there up
          if (wasTop) expect(top, `${w.name} bar ${j} x ${x}`).toBe(true);
          if (!wasBottom) expect(bottom, `${w.name} bar ${j} x ${x}`).toBe(false);
          if (top && !wasTop) flips++;
          wasTop = top;
          wasBottom = bottom;
        }
      }
    }
    expect(flips).toBeGreaterThan(50);
  }, SLOW);

  it("a touch by the high so far stays a touch as the high rises (the low alike as it falls)", () => {
    let seen = 0;
    for (const w of WALKS) {
      for (let j = C; j < w.bars.length; j++) {
        const c599 = w.closes.slice(j - C, j);
        const b = w.bars[j];
        const t = touchEntryAt(c599, b.high, b.low);
        if (t.entry === null) continue;
        const st = fadeStateOf(c599) as FadeState;
        for (const k of [1.0001, 1.001, 1.01]) {
          const h = t.entry.zside === "top" ? b.high * k : b.high;
          const l = t.entry.zside === "bottom" ? b.low / k : b.low;
          const later = touchEntryFromState(st, h, l);
          expect(later.both || later.entry?.side === t.entry.side, `${w.name} bar ${j}`).toBe(true);
        }
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(100);
  }, SLOW);
});

// ---- 6. the state's row -------------------------------------------------------------------------

describe("v55 the state's row (public.macd_fade_state) read back", () => {
  it("fadeStateRow then fadeStateFrom gives the state back; a JSON round trip too (the doubles as text)", () => {
    for (const w of WALKS) {
      const st = fadeStateOf(w.closes.slice(100, 100 + C)) as FadeState;
      const row = fadeStateRow(st);
      expect(Object.keys(row).sort()).toEqual(["bottom119", "e12", "e26", "sig", "top119", "zp_bottom", "zp_top"]);
      expect(fadeStateFrom(row)).toEqual(st);
      expect(fadeStateFrom(JSON.parse(JSON.stringify({ pair: "USD/JPY", interval: "1h", bar_time: "2026-12-22T00:00:00+00:00", ...row })))).toEqual(st);
    }
  });

  it("a row that is not one gives null", () => {
    const st = fadeStateOf(WALKS[0].closes.slice(0, C)) as FadeState;
    const row = fadeStateRow(st);
    expect(fadeStateFrom(null)).toBeNull();
    expect(fadeStateFrom("x")).toBeNull();
    expect(fadeStateFrom({ ...row, e12: "1.5" })).toBeNull();
    expect(fadeStateFrom({ ...row, sig: NaN })).toBeNull();
    expect(fadeStateFrom({ ...row, top119: -0.1 })).toBeNull();
    expect(fadeStateFrom({ ...row, bottom119: 0.1 })).toBeNull();
    expect(fadeStateFrom({ ...row, zp_top: "false" })).toBeNull();
    const { zp_bottom: _gone, ...noFlag } = row;
    expect(fadeStateFrom(noFlag)).toBeNull();
  });
});
