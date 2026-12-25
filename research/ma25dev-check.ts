// The same count as ma25dev.py, written apart from it (its header has the rule): from each signal it looks ahead for the
// way out, where the Python walks day by day with a position. Reads the same files and the Python's trades, and says only
// whether every trade is the same.
// usage: deno run --allow-read research/ma25dev-check.ts DIR OUT.json [DROP]
type Bar = { d: string; o: number; h: number; l: number; c: number; v: number };
type Trade = { b: number; s: number; paid: number; sold: number; low: number; open: boolean };
const END = "2026-12-24";
const A_BIT = 1e-9;

const read = (path: string): Bar[] => {
  const r = JSON.parse(Deno.readTextFileSync(path)).chart.result[0];
  const { open, high, low, close, volume } = r.indicators.quote[0];
  const byDay = new Map<string, Bar>();
  (r.timestamp ?? []).forEach((t: number, i: number) => {
    const four = [open[i], high[i], low[i], close[i]];
    if (!four.every((x) => typeof x === "number" && x > 0)) return;
    // Yahoo's offset is today's: an hour more keeps a midnight of the other half of the year on its own day
    const d = new Date((t + (r.meta.gmtoffset ?? 0) + 3600) * 1000).toISOString().slice(0, 10);
    if (d > END) return;
    byDay.set(d, { d, o: four[0], h: Math.max(...four), l: Math.min(...four), c: four[3], v: volume?.[i] ?? 0 });
  });
  return [...byDay.values()].sort((a, b) => (a.d < b.d ? -1 : 1));
};

const sum = (bars: Bar[], from: number, to: number) => {
  let s = 0;
  for (let i = from; i <= to; i++) s += bars[i].c;
  return s;
};

type Mode = "close" | "touch" | "late" | "wait";

export const count = (bars: Bar[], mode: Mode, stop: number, drop = 20): Trade[] => {
  const line = (100 - drop) / 100; // the close against the average at which a buy is due
  const touch = mode === "touch", late = mode === "late";
  const n = bars.length;
  const mean25 = Array.from({ length: n }, (_, t) => (t < 24 ? NaN : sum(bars, t - 24, t) / 25));
  const before24 = Array.from({ length: n }, (_, t) => (t < 24 ? NaN : sum(bars, t - 24, t - 1)));
  const under = (t: number) => bars[t].c <= line * mean25[t] * (1 + A_BIT);
  const list: Trade[] = [];
  for (let t = 25; t < n;) {
    if (under(t - 1)) {
      t++;
      continue;
    }
    let from: number, paid: number;
    if (touch) {
      const x = (line * before24[t]) / (25 - line);
      if (bars[t].l > x * (1 + A_BIT)) {
        t++;
        continue;
      }
      from = t;
      paid = Math.min(bars[t].o, x);
    } else {
      if (!under(t)) {
        t++;
        continue;
      }
      from = t + 1;
      if (from >= n) break;
      paid = late ? bars[from].c : bars[from].o;
    }
    const cut = stop > 0 ? (paid * (100 - stop)) / 100 : -1;
    const least = mode === "wait" ? paid * (1 - A_BIT) : 0; // what a close and the next open must both give before it is sold
    // the way out: the day and the price, looked for from the day bought on
    let out = n, sold = bars[n - 1].c, last = n - 1;
    for (let u = from; u < n; u++) {
      if (cut > 0 && bars[u].l <= cut * (1 + A_BIT)) {
        out = u;
        sold = touch && u === from ? cut : Math.min(bars[u].o, cut);
        last = u - 1;
        break;
      }
      if (touch) {
        const y = before24[u] / 24;
        if (u > from && bars[u].h >= y * (1 - A_BIT)) {
          out = u;
          sold = Math.max(bars[u].o, y);
          last = u - 1;
          break;
        }
      } else if (!(late && u === from) && bars[u].c >= mean25[u] * (1 - A_BIT) && u + 1 < n && Math.min(bars[u].c, bars[u + 1].o) >= least) {
        out = u + 1;
        sold = late ? bars[out].c : bars[out].o;
        last = late ? out : u;
        break;
      }
    }
    const isOpen = out === n;
    let low = paid;
    for (let u = late ? from + 1 : from; u <= last; u++) low = Math.min(low, bars[u].l);
    if (!isOpen) low = Math.min(low, sold);
    list.push({ b: from, s: isOpen ? n - 1 : out, paid, sold, low: low / paid - 1, open: isOpen });
    // the day sold may give the next signal, at its close; a buy at the price itself waits for the next day
    t = isOpen ? n : touch ? out + 1 : out;
  }
  return list;
};

if (import.meta.main) {
  const [dir, out, only] = Deno.args;
  const theirs = JSON.parse(Deno.readTextFileSync(out)) as { shares: { id: string; bars: number; rows: (string | number | boolean | null)[][] }[] };
  const same = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
  let trades = 0, wrong = 0, shares = 0;
  const ids = [...Deno.readDirSync(dir)].map((f) => f.name.replace(/\.json$/, "")).sort();
  const known = new Map(theirs.shares.map((s) => [s.id, s]));
  for (const id of ids) {
    const bars = read(`${dir}/${id}.json`);
    const t = known.get(id);
    if (bars.length < 250) {
      if (t) wrong++;
      continue;
    }
    if (!t || t.bars !== bars.length) {
      wrong++;
      continue;
    }
    shares++;
    const odd: number[] = [];
    for (let i = 1; i < bars.length; i++) {
      const q = bars[i].c / bars[i - 1].c;
      if (q < 0.55 || q > 1.8) odd.push(i);
    }
    // the mean change over so many days, of all stretches without an odd day
    const usual = new Map<number, number>();
    const anyTime = (days: number) => {
      let base = usual.get(days);
      if (base === undefined) {
        const v: number[] = [];
        for (let i = 0; days > 0 && i + days < bars.length; i++) if (!odd.some((x) => x >= i && x <= i + days)) v.push(bars[i + days].o / bars[i].o - 1);
        base = v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0;
        usual.set(days, base);
      }
      return base;
    };
    const oddOpen = (i: number) => {
      const q = bars[i].o / bars[i - 1].c; // a quotient as for the closes: at 0.55 or 1.8 exactly a product may round to the other side
      return q < 0.55 || q > 1.8;
    };
    const onePrice = (i: number) => bars[i].h === bars[i].l;
    let k = 0;
    const all: [Mode, number][] = only
      ? [["close", 0], ["wait", 0]]
      : [["close", 0], ["close", 5], ["close", 10], ["close", 20], ["touch", 0], ["touch", 5], ["touch", 10], ["touch", 20], ["late", 0], ["wait", 0]];
    for (const [mode, stop] of all) {
      for (const m of count(bars, mode, stop, only ? Number(only) : 20)) {
        const r = t.rows[k++];
        trades++;
        const days = m.s - m.b;
        const first = odd.find((i) => i >= m.b - 25 && i <= m.s);
        const why = first === undefined ? "" : `${bars[first].c > bars[first - 1].c ? "rise" : "fall"} ${first >= m.b ? "held" : "before"}`;
        // what it stood at before the first odd day, when that came while it was held
        const unsold = first === undefined || first < m.b ? null : first === m.b ? 0 : bars[first - 1].c / m.paid - 1;
        const turn = bars.slice(m.b - 25, m.b).map((x) => x.c * x.v).sort((x, y) => x - y)[12];
        // the closes while it was held: a buy at the close (late) has none on its first day, and on the day sold only the sale's own price counts
        let lowClose = Math.min(m.paid, m.open ? bars[m.s].c : m.sold);
        for (let i = mode === "late" ? m.b + 1 : m.b; i < m.s; i++) lowClose = Math.min(lowClose, bars[i].c);
        let marks = "";
        if (bars[m.b].v === 0 || (!m.open && bars[m.s].v === 0)) marks += "q";
        if ((onePrice(m.b) && bars[m.b].o > bars[m.b - 1].c) || (!m.open && onePrice(m.s) && bars[m.s].o < bars[m.s - 1].c)) marks += "s";
        if (oddOpen(m.b) || (!m.open && oddOpen(m.s))) marks += "w";
        const ok = r !== undefined && r.length === 16 && r[0] === mode && r[1] === stop && r[2] === bars[m.b].d && r[3] === bars[m.s].d && same(r[4] as number, m.paid) &&
          same(r[5] as number, m.sold) && same(r[6] as number, m.sold / m.paid - 1) && r[7] === days && same(r[8] as number, m.low) && r[9] === m.open && r[10] === why &&
          same(r[11] as number, anyTime(days)) && same(r[12] as number, turn) && same(r[13] as number, lowClose / m.paid - 1) && r[14] === marks &&
          (unsold === null ? r[15] === null : typeof r[15] === "number" && same(r[15], unsold));
        if (!ok) wrong++;
      }
    }
    if (k !== t.rows.length) wrong++;
  }
  if (known.size !== shares) wrong++;
  console.log(`${shares} shares, ${trades} trades compared, ${wrong} differ`);
  Deno.exit(wrong === 0 && shares > 0 ? 0 : 1);
}
