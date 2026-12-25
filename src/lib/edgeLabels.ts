// #145: where labels by a candle go (Q-Trend's BUY / SELL / STRONG and the
// 3✓ badges): under the candle for a buy and over it for a sell, `off` px
// from it. One that does not fit there (a sell on a bar at the top of the
// plot was cut off) goes to the other side; one that would land on a label
// already placed (two a few bars apart printed one over the other) is moved
// a row further out, or to the other side of the candle when its own side
// is full — never onto the candle. All stay inside the plot. Placed in the
// order given; one with nowhere free keeps its first place.

export interface EdgeLabel {
  key: string;
  // the label's middle, and its candle's high and low, in px
  x: number;
  highY: number;
  lowY: number;
  w: number;
  h: number;
  off: number;
  buy: boolean;
}

export const placeEdgeLabels = (
  labels: ReadonlyArray<EdgeLabel>,
  plotTop: number,
  plotBottom: number,
): Map<string, { top: number; under: boolean }> => {
  const out = new Map<string, { top: number; under: boolean }>();
  const boxes: Array<{ left: number; top: number; w: number; h: number }> = [];
  for (const l of labels) {
    const left = l.x - l.w / 2;
    const below = l.lowY + l.off;
    const above = l.highY - l.off - l.h;
    const first = l.buy ? below + l.h <= plotBottom || above < plotTop : above < plotTop;
    const clampTop = (v: number) => Math.min(Math.max(v, plotTop), plotBottom - l.h);
    const side = (under: boolean) =>
      [0, 1, 2, 3].map((k) => ({ top: clampTop((under ? below : above) + k * (under ? 1 : -1) * (l.h + 2)), under }));
    const free = ({ top }: { top: number }) =>
      !boxes.some((o) => left < o.left + o.w + 1 && o.left < left + l.w + 1 && top < o.top + o.h + 1 && o.top < top + l.h + 1);
    const tries = [...side(first), ...side(!first)];
    const spot = tries.find(free) ?? tries[0];
    boxes.push({ left, top: spot.top, w: l.w, h: l.h });
    out.set(l.key, spot);
  }
  return out;
};

// docs §8.172: of some places for a label, the first that covers none of the
// boxes there, else the one that covers the least of them (a pixel kept
// clear). `weight`: how much worse than another it is to cover this one;
// `extra`: how much a place counts as covering of itself; `may`: only of the
// places it allows (none where it allows none)
export interface LabelBox { left: number; top: number; w: number; h: number; weight?: number }
export const covered = (a: LabelBox, boxes: ReadonlyArray<LabelBox>): number =>
  boxes.reduce((sum, b) => sum + (b.weight ?? 1) *
    Math.max(0, Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left) + 1) *
    Math.max(0, Math.min(a.top + a.h, b.top + b.h) - Math.max(a.top, b.top) + 1), 0);
export const clearest = <T extends LabelBox & { extra?: number }>(places: ReadonlyArray<T>, boxes: ReadonlyArray<LabelBox>, may?: (place: T) => boolean): T | null => {
  let best = may ? null : places[0] ?? null;
  let least = Infinity;
  for (const p of places) {
    const c = covered(p, boxes) + (p.extra ?? 0);
    if (!(c < least) || (may && !may(p))) continue;
    [best, least] = [p, c];
    if (least === 0) break;
  }
  return best;
};

// how far apart two boxes are (0 where they touch or lie over one another)
export const apart = (a: LabelBox, b: LabelBox): number =>
  Math.hypot(Math.max(0, b.left - a.left - a.w, a.left - b.left - b.w), Math.max(0, b.top - a.top - a.h, a.top - b.top - b.h));

// The beak of a mark, from its candle to its box; and whether two of them
// cross (two from one candle, that only start together, do not)
export interface Beak { tip: [number, number]; foot: [number, number] }
export const beaksCross = (a: Beak, b: Beak): boolean => {
  const side = (o: Beak, [x, y]: [number, number]) => Math.sign((o.foot[0] - o.tip[0]) * (y - o.tip[1]) - (o.foot[1] - o.tip[1]) * (x - o.tip[0]));
  return side(a, b.tip) * side(a, b.foot) < 0 && side(b, a.tip) * side(b, a.foot) < 0;
};
