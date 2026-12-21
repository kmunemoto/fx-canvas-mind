// Local test bench of morning-check v21 (README.md v21.3): plays signal-alerts v55's MACD fade judged WHILE the bar forms (the touch rule) over the synthetic data
// of gen21.py (the five pairs: GMO's 1-hour files made of minutes) and gen_gold21.py (gold: Twelve Data's 1-hour bars and the recorded minutes), with the
// function's OWN code: touchEntryAt, touchEntryFromState, fadeStateOf and FADE_TOUCH_FROM_MS (_shared/macd-fade-touch.ts), rideLineAt and atShare
// (_shared/macd-ride.ts), FADE_SHARE (_shared/macd-fade.ts), ridePaidAt (signal-alerts/indicators.ts) and isPossiblyClosed (_shared/market-hours.ts). It writes
//   rows.sql     the rows production would have left: public.signal_alerts under the v16 id, one per follower (closed_at = the moment the touch was seen, entry =
//                the price then, stop and target null) and the subscriptions;
//   expect.json  the lines pairs1h-v21 / gold1h-v21 must answer, worked out here on its own from README.md v21.2's rules (the acceptable sides A, the touch
//                production had to mail, both, not_mailable and its reasons) on the final values, and
// asserts the model: every row production wrote is on a side the rules accept, every touch the rules say production had to mail has a row, one side a bar. A
// violation stops it ("MODEL VIOLATION"): it would mean the rules of README.md v21.2 misread production.
// The timing (not measured on production; a model): the pairs' in-bar reads at minute k, from the minute the bar's state is there (0 mostly; 3, 5 or 6 now and
// then, or none: a read of GMO that failed all hour), see minutes 0..k-1 whole and of minute k its first price (or, one read in five, all of it: a run late in its
// minute, its clock 50 s in); the catch-up reads at minutes 0, 3 or 5 after the close (the first that worked) the final bar. Gold's state comes with Twelve Data's
// read at minute 1, its in-bar reads see the recorded minutes the same way (none while gold is shut: gen_gold21.py writes no minute in its daily hour off, Sunday
// 22:00 UTC included, nor before Sunday's open), and its catch-up is at minute 1 after the close (from v55's first minute) on Twelve Data's bar; gold's minute
// check first judges at GOLD_STATE_FIRST (the bar it falls in from that minute, the bars that end before it never; by default the plan's minute worked out from
// V55_FIRST as src/mk21.py's gold_state_planned does: from the later of v55's first minute and gold's first bar of trading after the switch, 2026-12-20 23:00 UTC,
// that minute when it is minute 1 to 29 of the hour, minute 1 when it is minute 0, else minute 1 of the next hour; where mk21.py has no plan, minute 30 to 51,
// since production can make the state there at the next of minutes 31, 41, 51 from a stored '1h' row fetched after the hour opened, minute 1 of the next hour
// stands for a read value: the row not refreshed). V55_FIRST is planned before the switch
// (Saturday 2026-12-19 01:30 UTC; nothing is judged before the switch either way); on a release that slipped past it (the bar running when v55 first answers)
// the pairs' state comes at minute 0, 3 or 5 (the reads after the close) or the retry minutes 6, 16, ..., 56 (signal-alerts index.ts fadeStateMade), and a bar
// whose catch-up was over before v55 began is not judged.
//   deno run -A sim21.ts OUTDIR [V55_FIRST_MS [GOLD_STATE_FIRST_MS]]      (MC_SEED: the timing's random numbers, default 5)
import { FADE_TOUCH_FROM_MS, fadeStateOf, type FadeState, touchEntryAt, touchEntryFromState } from "../../../supabase/functions/_shared/macd-fade-touch.ts";
import { atShare, rideLineAt } from "../../../supabase/functions/_shared/macd-ride.ts";
import { FADE_SHARE } from "../../../supabase/functions/_shared/macd-fade.ts";
import { isPossiblyClosed } from "../../../supabase/functions/_shared/market-hours.ts";
import { ridePaidAt } from "../../../supabase/functions/signal-alerts/indicators.ts";
import type { QuoteCandle } from "../../../supabase/functions/track-outcomes/quotes.ts";

const dir = Deno.args[0];
const MIN = 60_000;
const HOUR = 60 * MIN;
if (FADE_TOUCH_FROM_MS !== Date.UTC(2026, 11, 20, 21)) throw new Error(`FADE_TOUCH_FROM_MS ${FADE_TOUCH_FROM_MS}: the bench is made for 2026-12-20 21:00 UTC`);
const V55 = Number(Deno.args[1] ?? Date.UTC(2026, 11, 19, 1, 30));
// (src/mk21.py's bounds: from 2026-12-18 21:00 UTC, the markets shut after v54's last trading day, to the end of key 20261221)
if (!(V55 % MIN === 0 && V55 >= Date.UTC(2026, 11, 18, 21) && V55 < Date.UTC(2026, 11, 21, 21))) throw new Error(`V55_FIRST ${V55}: not a whole minute of the bench's range`);
// gold's first bar of trading after the switch (src/mk21.py GOLD_OPEN_MS) and the plan's minute of gold's first in-bar judgment (src/mk21.py gold_state_planned;
// minute 1 of the next hour where it has no plan, minute 30 to 51: a read value, the stored row not refreshed after the hour opened)
const GOLD_OPEN = Date.UTC(2026, 11, 20, 23);
const goldStatePlanned = (v: number) => {
  const t = Math.max(v, GOLD_OPEN);
  const h0 = Math.floor(t / HOUR) * HOUR;
  const m = (t - h0) / MIN;
  return m === 0 ? t + MIN : m <= 29 ? t : h0 + HOUR + MIN;
};
const GST = Number(Deno.args[2] ?? goldStatePlanned(V55));
if (!(GST % MIN === 0 && GST >= Math.max(V55, GOLD_OPEN))) throw new Error(`GOLD_STATE_FIRST ${GST}: a whole minute at or after V55_FIRST and gold's first bar of trading`);
const SEED = Number(Deno.env.get("MC_SEED") ?? "5");
const RULE = "macdx_12_26_9_w600_1h_fade100of120_in_v16";
const FOLLOWERS: Record<string, string[]> = { "USD/JPY": ["u1", "u2"], "EUR/JPY": ["u1"], "AUD/JPY": ["u1"], "EUR/USD": ["u1"], "AUD/USD": ["u1"], "XAU/USD": ["u1"] };
type Raw = { pair: string; d: number; gold?: boolean; bars: (string | number)[][]; minutes?: Record<string, number[][]> };
const src = JSON.parse(Deno.readTextFileSync(`${dir}/bars.json`)) as Record<string, Raw>;

// a deterministic random number in [0, 1) for (pair, bar, what)
const rand = (pair: string, t: number, what: number): number => {
  let h = (SEED * 2654435761) ^ (t / MIN) ^ (what * 40503);
  for (const c of pair) h = Math.imul(h ^ c.charCodeAt(0), 2246822519);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const iso = (ms: number) => new Date(ms).toISOString();
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const num = (v: number) => `'${JSON.stringify(v)}'::float8`;
// a price in ticks (an integer) as GMO's file writes it and production parses it
const px = (v: number, d: number) => Number(`${Math.trunc(v / 10 ** d)}.${String(Math.abs(v) % 10 ** d).padStart(d, "0")}`);
const wk = (ms: number) => isPossiblyClosed(ms);
// one side of the touch rule on a state (production's rideLineAt and atShare at FADE_SHARE), the bar before's flag apart
const raw = (state: FadeState, zside: "top" | "bottom", x: number) => atShare(rideLineAt(state, x), zside, FADE_SHARE);
const sideTouch = (state: FadeState, zside: "top" | "bottom", x: number) => raw(state, zside, x) && !(zside === "top" ? state.zpTop : state.zpBottom);

const sql: string[] = [];
const expect: Record<string, unknown>[] = [];
const stats: Record<string, number> = {};
const bump = (k: string, n = 1) => (stats[k] = (stats[k] ?? 0) + n);
const violation = (...m: unknown[]) => {
  console.error("MODEL VIOLATION:", ...m);
  Deno.exit(3);
};

for (const [, inst] of Object.entries(src)) {
  const { pair, d, gold } = inst;
  for (const w of FOLLOWERS[pair]) sql.push(`insert into public.signal_alert_subscriptions (who, pair, interval, rule) values (${q(w)}, ${q(pair)}, '1h', 'macdx');`);
  const r = (v: number) => Number(v.toFixed(d));
  const tick = 10 ** -d;
  type Bar = { t: number; close: number; H: number; L: number; quote: QuoteCandle | null; mins: number[][] | null };
  const bars: Bar[] = inst.bars.map((b) => {
    const t = Number(b[0]);
    if (gold) {
      const [, , h, l, c] = b.map(Number);
      return { t, close: r(c), H: r(h), L: r(l), quote: null, mins: inst.minutes?.[String(t)] ?? null };
    }
    const [, bo, bh, bl, bc, ao, ah, al, ac] = b.map(Number);
    const dt = iso(t);
    const quote = { datetime: dt, bid: { datetime: dt, open: bo, high: bh, low: bl, close: bc }, ask: { datetime: dt, open: ao, high: ah, low: al, close: ac } } as QuoteCandle;
    return { t, close: r((bc + ac) / 2), H: r((bh + ah) / 2), L: r((bl + al) / 2), quote, mins: inst.minutes?.[String(t)] ?? null };
  });
  const closes = bars.map((b) => b.close);
  const at = new Map(bars.map((b, i) => [b.t, i]));
  for (let j = 599; j < bars.length; j++) {
    const b = bars[j];
    const t = b.t;
    if (t < FADE_TOUCH_FROM_MS) continue;
    const C = closes.slice(j - 599, j);
    const state = fadeStateOf(C);
    if (state === null) violation(pair, iso(t), "no state");
    const st = state as FadeState;
    const end = t + HOUR;
    const ib = !wk(t);
    const cu = !wk(end);
    // rows of the bar: side -> { at, entry }
    const rows = new Map<string, { at: number; entry: number; how: string }>();
    const mail = (side: string, atMs: number, entry: number, how: string) => {
      if (rows.size > 0) return; // one side a bar (a row of the other side holds it back; of the same side, done)
      rows.set(side, { at: atMs, entry, how });
    };
    // ---- production, minute by minute ----
    // the minute the bar's state is there (null: never)
    let s: number | null;
    if (gold) {
      // gold: from GOLD_STATE_FIRST in the bar it falls in, minute 1 in every later bar (the Twelve Data loop), never in a bar that ends before it
      if (end <= GST || at.get(t - HOUR) === undefined) s = null;
      else s = GST >= t ? (GST - t) / MIN : 1;
    } else if (V55 >= end) s = null;
    else if (V55 > t) {
      const m = (V55 - t) / MIN;
      s = [0, 3, 5].find((x) => x >= m) ?? [6, 16, 26, 36, 46, 56].find((x) => x >= m) ?? null;
    } else {
      const u = rand(pair, t, 1);
      s = u < 0.75 ? 0 : u < 0.85 ? 3 : u < 0.9 ? 5 : u < 0.95 ? 6 : null;
    }
    if (ib && s !== null) {
      for (let k = s; k <= 59; k++) {
        const whole = rand(pair, t, 100 + k) < 0.2;
        const readAt = t + k * MIN + (whole ? 50_000 : 1_500);
        if (wk(readAt)) continue;
        let H: number;
        let L: number;
        let price: (side: "BUY" | "SELL") => number;
        if (gold) {
          const seen = (b.mins ?? []).filter((m) => m[0] < k || (m[0] === k)).map((m) => (m[0] < k || whole ? m : [m[0], m[1], m[1], m[1], m[1]]));
          if (seen.length === 0) continue;
          const r2 = (v: number) => Number(v.toFixed(2));
          H = r2(Math.max(...seen.map((m) => m[2])));
          L = r2(Math.min(...seen.map((m) => m[3])));
          const last = seen[seen.length - 1];
          price = () => r2(last[4]);
        } else {
          const mins = b.mins;
          if (mins === null) violation(pair, iso(t), "no minutes for a bar the in-bar path reads");
          const seen = (mins as number[][]).filter((m) => m[0] <= k).map((m) => (m[0] < k || whole ? m : [m[0], m[1], m[1], m[1], m[1], m[5], m[5], m[5], m[5]]));
          const bidH = px(Math.max(...seen.map((m) => m[2])), d);
          const bidL = px(Math.min(...seen.map((m) => m[3])), d);
          const askH = px(Math.max(...seen.map((m) => m[6])), d);
          const askL = px(Math.min(...seen.map((m) => m[7])), d);
          H = r((bidH + askH) / 2);
          L = r((bidL + askL) / 2);
          const last = seen[seen.length - 1];
          const dt = iso(t);
          const qn = { datetime: dt, bid: { datetime: dt, open: 0, high: bidH, low: bidL, close: px(last[4], d) }, ask: { datetime: dt, open: 0, high: askH, low: askL, close: px(last[8], d) } } as QuoteCandle;
          price = (side) => ridePaidAt(side, qn);
        }
        const res = touchEntryFromState(st, H, L);
        const top = sideTouch(st, "top", H);
        const bot = sideTouch(st, "bottom", L);
        if (res.both !== (top && bot) || (res.entry?.side ?? null) !== (top && !bot ? "SELL" : bot && !top ? "BUY" : null)) violation(pair, iso(t), k, "per-side touch differs from touchEntryFromState");
        if (res.entry) mail(res.entry.side, readAt, price(res.entry.side), "in_bar");
      }
    }
    // the catch-up
    const finalRes = touchEntryAt(C, b.H, b.L);
    if (cu) {
      let readAt: number | null = null;
      if (gold) {
        const m0 = Math.max(end + MIN, V55);
        if (m0 <= end + 29 * MIN) readAt = m0 + 1_500 + Math.floor(rand(pair, t, 2) * 20_000);
      } else {
        const u = rand(pair, t, 3);
        const first = u < 0.8 ? 0 : u < 0.92 ? 3 : 5;
        const m = [0, 3, 5].find((x) => x >= first && end + x * MIN >= V55);
        if (m !== undefined) readAt = end + m * MIN + 1_000 + Math.floor(rand(pair, t, 4) * 20_000);
      }
      if (readAt !== null && !wk(readAt) && finalRes.entry) {
        const side = finalRes.entry.side;
        mail(side, readAt, gold ? b.close : ridePaidAt(side, b.quote as QuoteCandle), "after_close");
      }
    }
    // ---- the rules (README.md v21.2), on their own, from the final values ----
    const tw = { top: sideTouch(st, "top", b.H), bottom: sideTouch(st, "bottom", b.L) };
    const both = tw.top && tw.bottom;
    if (finalRes.both !== both || (finalRes.entry?.side ?? null) !== (tw.top && !tw.bottom ? "SELL" : tw.bottom && !tw.top ? "BUY" : null)) violation(pair, iso(t), "final touch differs");
    const near2 = (zside: "top" | "bottom", x: number) => raw(st, zside, r(x - 2 * tick)) !== raw(st, zside, r(x + 2 * tick));
    const v55b = t < V55 && V55 < end;
    let A = { top: false, bottom: false };
    let all = { top: false, bottom: false };
    let need = false;
    let unmailed = "";
    let why0 = "";
    const whySide = { top: "", bottom: "" };
    let near = { top: false, bottom: false };
    let srcOf = { top: "", bottom: "" };
    let kTop: number | null = null;
    let kBot: number | null = null;
    if (!gold) {
      const countedIb = ib && V55 < end;
      const countedCu = cu && V55 < end + 360_000;
      all = { ...tw };
      if (countedIb || countedCu) A = { ...tw };
      near = { top: near2("top", b.H), bottom: near2("bottom", b.L) };
      srcOf = { top: tw.top ? "gmo" : "", bottom: tw.bottom ? "gmo" : "" };
      const single = tw.top !== tw.bottom;
      if (!(countedIb || countedCu)) {
        unmailed = "not_mailable";
        why0 = !ib && !cu ? "weekend_window" : "before_v55";
        whySide.top = whySide.bottom = why0;
      } else if (both) unmailed = "both";
      else if (single && countedCu) {
        unmailed = "missing";
        need = true;
      } else if (single) {
        unmailed = "unchecked";
        why0 = "weekend_last_bar";
      }
    } else {
      const inRow = true; // the bench's stored row holds every bar (E3 cuts it for the statement only)
      const twC = cu && inRow && V55 < end + 30 * MIN;
      const pred = at.get(t - HOUR) !== undefined;
      const mins = b.mins ?? [];
      const tkC = ib && mins.length > 0 && pred && GST < end;
      const sNeed = t <= GST ? (GST - t) / MIN : 1;
      // the first recorded minute whose running high (low) puts the line at the edge, the bar before not there
      let hx = -Infinity;
      let lx = Infinity;
      let kLast: number | null = null;
      const r2 = (v: number) => Number(v.toFixed(2));
      for (const m of mins) {
        hx = Math.max(hx, m[2]);
        lx = Math.min(lx, m[3]);
        kLast = m[0];
        if (kTop === null && sideTouch(st, "top", r2(hx))) kTop = m[0];
        if (kBot === null && sideTouch(st, "bottom", r2(lx))) kBot = m[0];
      }
      const tkNear = { top: mins.length > 0 && near2("top", r2(hx)), bottom: mins.length > 0 && near2("bottom", r2(lx)) };
      near = { top: near2("top", b.H) || tkNear.top, bottom: near2("bottom", b.L) || tkNear.bottom };
      const tk = { top: kTop !== null, bottom: kBot !== null };
      srcOf = {
        top: [tw.top ? "twelve" : "", tk.top ? "ticks" : ""].filter(Boolean).join(","),
        bottom: [tw.bottom ? "twelve" : "", tk.bottom ? "ticks" : ""].filter(Boolean).join(","),
      };
      const St = { top: twC && tw.top, bottom: twC && tw.bottom };
      const Sk = { top: tkC && tk.top, bottom: tkC && tk.bottom };
      A = { top: St.top || Sk.top, bottom: St.bottom || Sk.bottom };
      all = { top: tw.top || tk.top, bottom: tw.bottom || tk.bottom };
      const vOf = (k: number) => Math.max(k + 1, sNeed);
      const ruleK = (kS: number | null, kO: number | null) => kS !== null && vOf(kS) <= 59 && (kO === null || vOf(kS) < Math.max(kO, sNeed));
      need = (St.top !== St.bottom) || (Sk.top && ruleK(kTop, kBot)) || (Sk.bottom && ruleK(kBot, kTop));
      const nA = Number(A.top) + Number(A.bottom);
      const twWhy = !ib && !cu ? "weekend_window" : !cu ? "weekend_no_catch_up" : "before_v55";
      const tkWhy = !ib ? "weekend_window" : !pred ? "no_state" : "before_v55";
      for (const zs of ["top", "bottom"] as const) {
        const ws = [];
        if (tw[zs] && !twC) ws.push(twWhy);
        if (tk[zs] && !tkC) ws.push(tkWhy);
        whySide[zs] = [...new Set(ws)].join(";");
      }
      if (need) unmailed = "missing";
      else if (nA === 2) unmailed = "both";
      else if (nA === 1) {
        unmailed = "not_mailable";
        why0 = "last_minute";
      } else if (all.top || all.bottom) {
        unmailed = "not_mailable";
        why0 = [...new Set([...(whySide.top ? whySide.top.split(";") : []), ...(whySide.bottom ? whySide.bottom.split(";") : [])])].join(";");
      }
      if (unmailed === "not_mailable" && why0 === "last_minute") bump("gold last_minute");
    }
    // ---- the model's assertions and the lines ----
    const sideOf = (zs: "top" | "bottom") => (zs === "top" ? "SELL" : "BUY");
    const zsOf = (side: string) => (side === "SELL" ? "top" : "bottom") as "top" | "bottom";
    for (const [side, row] of rows) {
      if (!all[zsOf(side)]) violation(pair, iso(t), side, row.how, "a row on a side the rules do not accept");
    }
    if (need && rows.size === 0) violation(pair, iso(t), "a touch production had to mail has no row", JSON.stringify({ A, all, kTop, kBot }));
    for (const [side, row] of rows) {
      for (const w of FOLLOWERS[pair]) {
        sql.push(
          `insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who) values ('signal', ${q(pair)}, '1h', ` +
            `'${iso(t)}', '${iso(row.at)}', '${side}', ${num(row.entry)}, null, null, '${RULE}', 'sent', '${iso(row.at + 900)}', '${iso(row.at + 1800 + Math.floor(rand(pair, t, 7) * 3000))}', ${q(w)});`,
        );
      }
      bump(`rows ${row.how}`);
    }
    if (!(all.top || all.bottom)) continue;
    const sd = A.top && A.bottom ? "BOTH" : A.top ? "SELL" : A.bottom ? "BUY" : all.top && all.bottom ? "BOTH" : all.top ? "SELL" : "BUY";
    const base = {
      pair,
      bar: t,
      close: b.close,
      both: sd === "BOTH",
      v55b,
      kTop,
      kBot,
    };
    const lineOf = (side: string) => {
      const zs = side === "BOTH" ? null : zsOf(side);
      return {
        ...base,
        side,
        paid: side === "BOTH" ? null : gold ? b.close : ridePaidAt(side as "BUY" | "SELL", b.quote as QuoteCandle),
        near: zs ? near[zs] : near.top || near.bottom,
        src: gold ? (zs ? srcOf[zs] : [...new Set([...srcOf.top.split(","), ...srcOf.bottom.split(",")].filter(Boolean))].sort((a, c) => (a === "twelve" ? -1 : c === "twelve" ? 1 : 0)).join(",")) : "gmo",
        kFirst: gold ? (zs === "bottom" ? kBot : kTop) : null,
        kOther: gold ? (zs === "bottom" ? kTop : kBot) : null,
      };
    };
    if (rows.size > 0) {
      for (const [side, row] of rows) {
        const zs = zsOf(side);
        expect.push({ ...lineOf(side), verdict: "ok", why: A[zs] ? "" : whySide[zs], seen: row.how, rows: FOLLOWERS[pair].length });
        bump(`line ok${sd === "BOTH" ? " (both)" : ""}`);
      }
    } else {
      expect.push({ ...lineOf(sd), verdict: unmailed, why: unmailed === "not_mailable" || unmailed === "unchecked" ? why0 : "", seen: null, rows: 0 });
      bump(`line ${unmailed}${why0 ? " " + why0 : ""}`);
    }
    if (sd === "BOTH") bump("both bars");
  }
}

Deno.writeTextFileSync(`${dir}/rows.sql`, sql.join("\n") + "\n");
Deno.writeTextFileSync(`${dir}/expect.json`, JSON.stringify(expect));
console.log(`sim21 (V55_FIRST ${iso(V55)}, GOLD_STATE_FIRST ${iso(GST)}, seed ${SEED}): lines ${expect.length}; ` + Object.entries(stats).sort().map(([k, v]) => `${k} ${v}`).join(", "));
