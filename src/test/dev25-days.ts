// Made-up days for the tests of the owner's 25-day-average method (docs §8.172):
// no real price is in them, and 9999.T is no real share.
import { dev25Read, type Dev25Day, type Dev25Read } from "../lib/dev25";

// weekdays from 2020-01-06 on
export const dayName = (i: number) => new Date(Date.UTC(2020, 0, 6 + Math.floor(i / 5) * 7 + (i % 5))).toISOString().slice(0, 10);
// each day opens at the close before it, unless its open is given
export type Spec = number | { o?: number; l?: number; h?: number; c: number };
export const made = (specs: Spec[]): Dev25Day[] => {
  const out: Dev25Day[] = [];
  specs.forEach((s, i) => {
    const x = typeof s === "number" ? { c: s } : s;
    const open = x.o ?? out[i - 1]?.close ?? x.c;
    out.push({ day: dayName(i), open, high: Math.max(open, x.c, x.h ?? 0), low: Math.min(open, x.c, x.l ?? Infinity), close: x.c, volume: 1000 });
  });
  return out;
};
export const flat = (n: number, c = 100): Spec[] => Array(n).fill(c);

// numbers from 0 to 1 from a seed (mulberry32)
export const dice = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
// a walk of made-up prices from a seed, with a fall now and then so that signals come
export const walk = (seed: number, n: number): Dev25Day[] => {
  const rnd = dice(seed);
  const specs: Spec[] = [];
  let c = 500 + rnd() * 3000;
  for (let i = 0; i < n; i++) {
    const o = c * (1 + (rnd() - 0.5) * 0.03);
    const move = (rnd() - 0.5) * 0.08 + (rnd() < 0.02 ? -0.25 * rnd() : 0) + (rnd() < 0.02 ? 0.25 * rnd() : 0);
    c = Math.max(1, Math.round(o * (1 + move) * 10) / 10);
    specs.push({ o, c, h: Math.max(o, c) * (1 + rnd() * 0.02), l: Math.min(o, c) * (1 - rnd() * 0.02) });
  }
  return made(specs);
};

// the answer for these days: the newest is `days`' last; read at `h` in Japan on that day (or `on`), Yahoo's last price from `priced`
export const answer = (days: Dev25Day[], h = "20:00", priced: string | null = "15:30", o: { chart?: number; on?: string; pricedOn?: string; cut?: boolean } = {}): Dev25Read => {
  const last = days[days.length - 1];
  const at = (x: string, d: string) => Date.parse(`${d}T${x}:00+09:00`);
  return dev25Read(days, at(h, o.on ?? last.day), { price: last.close, at: priced === null ? null : at(priced, o.pricedOn ?? last.day) }, o.cut ?? false, o.chart ?? 121)!;
};
export const candles = (days: { day: string; low?: number; close: number }[]) => days.map((d) => ({ datetime: d.day, low: d.low ?? d.close, close: d.close }));
