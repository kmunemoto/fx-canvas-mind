// #394: the owner's ① ② ④ drawn by themselves (src/lib/trendGuide.ts)
//
//   1. a down move: ① from the highest high through the swing high with the
//      shallowest fall (every swing high to the low under it), its break by a close
//   2. ② the steeper line of the last leg, and its break
//   3. ④ the lowest low; its rising line only once a confirmed higher low follows,
//      and until then a provisional line through a dip (2026-12-02)
//   4. an up move mirrored: ① through the lows, broken by a close below, ④ the top
//   5. closed bars on screen only: the window's start, the forming bar, too few bars
import { describe, expect, it } from "vitest";
import { guideAt, trendGuide } from "@/lib/trendGuide";

// closes in straight steps between the turning points (5 bars a leg); every bar
// ±0.0004 around its close, so turning point k is bar 5k, a swing at the point ± 0.0004
const zig = (points: number[], legBars = 5) => {
  const c: number[] = [];
  for (let k = 0; k + 1 < points.length; k++) for (let j = 0; j < legBars; j++) c.push(points[k] + ((points[k + 1] - points[k]) * j) / legBars);
  c.push(points[points.length - 1]);
  return c.map((x) => ({ open: x, high: x + 0.0004, low: x - 0.0004, close: x }));
};
// highs at bars 5 (1.0204), 15, 25, 35 (1.0094), 45 (1.0054), 55 (1.0009); the low at bar 60 (0.9846); a rally to bar 65
const DOWN = [1.0, 1.02, 1.01, 1.016, 1.006, 1.012, 1.002, 1.009, 0.997, 1.005, 0.994, 1.0005, 0.985, 1.008];

describe("#394 the owner's ① ② ④ drawn by themselves", () => {
  it("draws ① from the highest high through the swing high with the shallowest fall, broken by a close", () => {
    const b = zig(DOWN);
    const g = trendGuide(b, 0, b.length - 1)!;
    expect(g.dir).toBe("down");
    expect([g.main!.a, g.main!.b]).toEqual([5, 35]);
    expect(g.main!.pa).toBeCloseTo(1.0204, 10);
    expect(g.main!.pb).toBeCloseTo(1.0094, 10);
    // every swing high from the top to the low is on or under it
    for (const k of [15, 25, 45, 55]) expect(b[k].high).toBeLessThanOrEqual(guideAt(g.main!, k) + 1e-12);
    // the first close above it: bar 64 (bar 63's close 0.9988 is under the line's 0.99913)
    expect(g.main!.brokenAt).toBe(64);
  });

  it("draws ② through the last leg's two swing highs when it falls more steeply, and its break", () => {
    const b = zig(DOWN);
    const g = trendGuide(b, 0, b.length - 1)!;
    expect([g.steep!.a, g.steep!.b]).toEqual([45, 55]);
    const s1 = (g.main!.pb - g.main!.pa) / (g.main!.b - g.main!.a);
    const s2 = (g.steep!.pb - g.steep!.pa) / (g.steep!.b - g.steep!.a);
    expect(s2).toBeLessThan(s1);
    expect(g.steep!.brokenAt).toBe(63);
  });

  it("marks ④ at the lowest low; its rising line waits for a confirmed higher low", () => {
    const b = zig(DOWN);
    const g = trendGuide(b, 0, b.length - 1)!;
    expect(g.extreme.i).toBe(60);
    expect(g.extreme.price).toBeCloseTo(0.9846, 10);
    expect(g.counter).toBeNull();
    // a pullback to a higher low at bar 70 (0.9946), confirmed 4 bars later
    const b2 = zig([...DOWN, 0.995, 1.004]);
    const g2 = trendGuide(b2, 0, b2.length - 1)!;
    expect([g2.counter!.a, g2.counter!.b]).toEqual([60, 70]);
    expect(g2.counter!.pb).toBeCloseTo(0.9946, 10);
    // not yet known 3 bars after it
    expect(trendGuide(b2, 0, 73)!.counter).toBeNull();
  });

  it("mirrors an up move: ① through the lows, broken by a close below, ④ the top", () => {
    const up = DOWN.map((v) => 2 - v);
    const b = zig(up);
    const g = trendGuide(b, 0, b.length - 1)!;
    expect(g.dir).toBe("up");
    expect([g.main!.a, g.main!.b]).toEqual([5, 35]);
    expect(g.main!.pa).toBeCloseTo(0.9796, 10);
    expect(g.main!.brokenAt).toBe(64);
    expect([g.steep!.a, g.steep!.b]).toEqual([45, 55]);
    expect(g.extreme.i).toBe(60);
    expect(g.extreme.price).toBeCloseTo(1.0154, 10);
  });

  it("starts from the later of two equal tops, so no swing high is above ①", () => {
    // highs of 1.0204 at bars 5 and 15 (a double top)
    const b = zig([1.0, 1.02, 1.01, 1.02, 1.006, 1.012, 1.002, 1.009, 0.997, 1.005, 0.994, 1.0005, 0.985, 1.008]);
    const g = trendGuide(b, 0, b.length - 1)!;
    expect(g.main!.a).toBe(15);
    for (const k of [5, 25, 35, 45, 55]) expect(b[k].high).toBeLessThanOrEqual(guideAt(g.main!, k) + 1e-12);
  });

  it("does not count a close above the line before the lowest low's bar", () => {
    // bar 37 closes just above ① (its high stays under bar 35's), then the price falls on to the low at bar 60
    const b = zig(DOWN);
    const g0 = trendGuide(b, 0, b.length - 1)!;
    const v = guideAt(g0.main!, 37);
    b[37] = { open: v, high: Math.min(b[35].high - 1e-6, v + 0.0004), low: v - 0.0008, close: v + 0.00005 };
    const g = trendGuide(b, 0, b.length - 1)!;
    expect(g.extreme.i).toBe(60);
    expect(g.main!.brokenAt).toBe(64);
  });

  it("counts a break on the bar that makes the low (a reversal bar closing above ① and ②)", () => {
    // bar 60 makes the lowest low and closes above ① and ②, then bar 61 closes back under them
    const b = zig(DOWN);
    const g0 = trendGuide(b, 0, b.length - 1)!;
    const top = Math.max(guideAt(g0.main!, 60), guideAt(g0.steep!, 60)) + 0.0001;
    b[60] = { open: b[60].low, high: top + 0.0002, low: b[60].low, close: top };
    const g = trendGuide(b, 0, b.length - 1)!;
    expect(g.extreme.i).toBe(60);
    expect(g.main!.brokenAt).toBe(60);
    expect(g.steep!.brokenAt).toBe(60);
    // with only bars 0..60 closed, the newest bar is the low and the break
    const g1 = trendGuide(b, 0, 60)!;
    expect(g1.extreme.i).toBe(60);
    expect(g1.main!.brokenAt).toBe(60);
  });

  it("draws no ② when the last leg's highest swing high is within `pivot` bars of the low (no room for a touch)", () => {
    // after ①'s touch (bar 35): swing highs at 45 (0.9994) and 52 (0.9965), the
    // line through them falling more steeply than ①; then a spike at bar 58
    // (1.0005, under ①), two bars before the low at 60
    const pts = [1.0, 1.02, 1.01, 1.016, 1.006, 1.012, 1.002, 1.009, 0.993, 0.999, 0.99, 0.994, 0.985, 1.008];
    const without = zig(pts);
    without[52] = { ...without[52], high: 0.9965 };
    const g0 = trendGuide(without, 0, without.length - 1)!;
    expect([g0.main!.a, g0.main!.b]).toEqual([5, 35]);
    expect([g0.steep!.a, g0.steep!.b]).toEqual([45, 52]);
    const b = without.map((x) => ({ ...x }));
    b[58] = { ...b[58], high: 1.0005 };
    const g = trendGuide(b, 0, b.length - 1)!;
    expect([g.main!.a, g.main!.b]).toEqual([5, 35]);
    expect(b[58].high).toBeLessThan(guideAt(g.main!, 58));
    expect(g.extreme.i).toBe(60);
    // the line from 45 through 52 would have the spike above it
    expect(b[58].high).toBeGreaterThan(guideAt(g0.steep!, 58));
    expect(g.steep).toBeNull();
  });

  it("reads a window whose highest high and lowest low are on one bar as a down move", () => {
    const b = zig(DOWN).slice(0, 41);
    b[40] = { open: 1.0, high: 1.03, low: 0.98, close: 1.0 };
    expect(trendGuide(b, 0, 40)!.dir).toBe("down");
    expect(trendGuide(b, 0, 40)!.extreme.i).toBe(40);
  });

  it("keeps ④'s line through the first higher low, so a later higher low does not move it or its break", () => {
    // the first higher low at bar 70 (0.9946), a close under the line, then another higher low at bar 80
    const b = zig([...DOWN, 0.995, 1.004, 0.99, 1.0]);
    const g = trendGuide(b, 0, b.length - 1)!;
    expect([g.counter!.a, g.counter!.b]).toEqual([60, 70]);
    expect(g.counter!.brokenAt).not.toBeNull();
    expect(g.counter!.brokenAt!).toBeGreaterThan(70);
    expect(g.counter!.brokenAt!).toBeLessThanOrEqual(80);
  });

  // 2026-12-02: ④'s provisional line (the owner's 「④の上昇の線、もう引いてくれる？」「仮の線を点線で」)
  describe("④'s provisional line, drawn before the next higher low is confirmed", () => {
    // DOWN to the low at bar 60, then bars of the given lows (high +0.0008, close +0.0004)
    const after = (lows: number[]) => [...zig(DOWN).slice(0, 61), ...lows.map((l) => ({ open: l + 0.0004, high: l + 0.0008, low: l, close: l + 0.0004 }))];

    it("is drawn through a dip once a later bar's low rises from it, and gives way to the confirmed line", () => {
      // a straight rally from the low: no dip, no line
      const b0 = zig(DOWN);
      expect(trendGuide(b0, 0, b0.length - 1)!.provisional).toBeNull();
      // the pullback to bar 70 (0.9946), then the rally: no bar after the dip yet at bar 70
      const b = zig([...DOWN, 0.995, 1.004]);
      expect(trendGuide(b, 0, 70)!.provisional).toBeNull();
      for (const last of [71, 72, 73]) {
        const g = trendGuide(b, 0, last)!;
        expect(g.counter).toBeNull();
        expect([g.provisional!.a, g.provisional!.b]).toEqual([60, 70]);
        expect(g.provisional!.pa).toBeCloseTo(0.9846, 10);
        expect(g.provisional!.pb).toBeCloseTo(0.9946, 10);
        expect(g.provisional!.brokenAt).toBeNull();
      }
      // confirmed 4 bars after the dip: the solid line, no provisional one
      const g = trendGuide(b, 0, 74)!;
      expect([g.counter!.a, g.counter!.b]).toEqual([60, 70]);
      expect(g.provisional).toBeNull();
    });

    it("goes through the dip with the shallowest rise from ④, so no dip is under it (not the newest dip)", () => {
      // dips at 62 (0.986), 65 (0.988) and 67 (0.993); none of them a confirmed swing
      const b = after([0.987, 0.986, 0.99, 0.993, 0.988, 0.995, 0.993, 0.996]);
      const g = trendGuide(b, 0, b.length - 1)!;
      expect(g.extreme.i).toBe(60);
      expect(g.counter).toBeNull();
      expect([g.provisional!.a, g.provisional!.b]).toEqual([60, 65]);
      for (const k of [62, 65, 67]) expect(b[k].low).toBeGreaterThanOrEqual(guideAt(g.provisional!, k) - 1e-12);
      expect(g.provisional!.brokenAt).toBeNull();
    });

    it("marks the first close under it after the dip", () => {
      // as above, then bar 69 closes at 0.9884, under the line's 0.99072
      const b = after([0.987, 0.986, 0.99, 0.993, 0.988, 0.995, 0.993, 0.996, 0.988]);
      const g = trendGuide(b, 0, b.length - 1)!;
      expect(g.provisional!.b).toBe(65);
      expect(b[69].close).toBeLessThan(guideAt(g.provisional!, 69));
      expect(g.provisional!.brokenAt).toBe(69);
    });

    it("reads a flat bottom at its first bar, once a later low is higher", () => {
      const flat = after([0.987, 0.986, 0.986]);
      expect(trendGuide(flat, 0, flat.length - 1)!.provisional).toBeNull();
      const b = after([0.987, 0.986, 0.986, 0.989]);
      expect(trendGuide(b, 0, b.length - 1)!.provisional!.b).toBe(62);
    });

    it("mirrors an up move: from the top through a lower high", () => {
      const b = zig([...DOWN, 0.995, 1.004].map((v) => 2 - v));
      const g = trendGuide(b, 0, 72)!;
      expect(g.dir).toBe("up");
      expect(g.counter).toBeNull();
      expect([g.provisional!.a, g.provisional!.b]).toEqual([60, 70]);
      expect(g.provisional!.pa).toBeCloseTo(1.0154, 10);
      expect(g.provisional!.pb).toBeCloseTo(1.0054, 10);
      expect(trendGuide(b, 0, 74)!.provisional).toBeNull();
    });
  });

  it("reads the closed bars of the window only", () => {
    const b = zig(DOWN);
    // a window from bar 20: its highest high is bar 25's (1.0124)
    expect(trendGuide(b, 20, b.length - 1)!.main!.a).toBe(25);
    // too few bars
    expect(trendGuide(b, 40, 60)).toBeNull();
    // the last closed bar 63: ① not broken yet, ② broken at 63
    const g = trendGuide(b, 0, 63)!;
    expect(g.main!.brokenAt).toBeNull();
    expect(g.steep!.brokenAt).toBe(63);
  });
});
