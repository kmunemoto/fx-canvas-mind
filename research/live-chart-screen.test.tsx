// docs §8.176: shares' live charts, as a visitor has them open for some hours, on the real prices: the chart's own code
// (src/components/LiveChart.tsx; only the drawing itself is left out) and the function it asks (supabase/functions/live-chart) in
// one process, with Yahoo behind it. What every chart shows is looked at each second; at the end each bar it called over is held
// against Yahoo's row of the same bar.
//
//   SHARES=6 UNTIL=2026-12-30T16:50 npx vitest run --config research/live-chart-screen.config.ts
//
// Run from the tree to look at (the released one's: this file and its config copied there). MARKET=us: shares of New York.
// WORLD=file (its `answer(url, now)`): a made-up Yahoo, FROM a time on by a clock that jumps; ONLY=1h,5min: these timeframes alone.
// Counts over all the shares only, never fewer than five: no price, and no share's own result.
import { act, type Context } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { it, vi } from "vitest";
import type { NumericCandle } from "@/lib/types";

// (`sar`, `rsi`: how many bars before the newest it ends; all of them: nothing of it is drawn)
interface Shown { candles: NumericCandle[]; unjudged: number; sar?: number; rsi?: number }
const here = vi.hoisted(() => ({ shown: new Map<string, unknown>(), opening: "", chart: null as unknown }));
vi.mock("@/components/PriceChart", async () => {
  const { createContext, useContext } = await import("react");
  here.chart ??= createContext("");
  // PriceChart draws nothing of a list that is not as long as the candles'; of one that is, only its numbers
  const ends = (v: unknown[] | undefined, n: number) => v && (v.length === n ? n - 1 - v.reduce<number>((last, x, i) => (Number.isFinite(x) ? i : last), -1) : n);
  const PriceChart = (p: { candles: NumericCandle[]; unjudged?: number; sar?: unknown[]; rsi?: unknown[] }) => {
    here.shown.set(useContext(here.chart as Context<string>), { candles: p.candles, unjudged: p.unjudged ?? 0, sar: ends(p.sar, p.candles.length), rsi: ends(p.rsi, p.candles.length) });
    return null;
  };
  return { default: PriceChart };
});
// (many charts on one page: each has its own share and timeframe, where the app keeps one)
vi.mock("@/lib/chartPrefs", async (original) => {
  const { createContext, useContext } = await import("react");
  here.chart ??= createContext("");
  const real = await original<typeof import("@/lib/chartPrefs")>();
  const kept = new Map<string, unknown>();
  const of = (key: string) => {
    const [pair, interval] = key.split(" ");
    if (!kept.has(key)) kept.set(key, { ...real.CHART_PREFS_DEFAULTS, live: { pair, interval, view: "both" }, overlays: { ...real.CHART_PREFS_DEFAULTS.overlays, dev25: false } });
    return kept.get(key);
  };
  const useChartPrefs = () => of(useContext(here.chart as Context<string>));
  return { ...real, getChartPrefs: () => of(here.opening), setChartPrefs: () => undefined, useChartPrefs };
});
vi.mock("@/lib/supabase", () => ({ supabase: { auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) } } }));

import LiveChart from "@/components/LiveChart";
import { LocaleProvider } from "@/lib/i18n";

const { WORLD, FROM, UNTIL = "", MARKET = "jp", SHARES = "6", STEP: EACH = "1", ONLY } = process.env;
const [MIN, HOUR, DAY] = [60_000, 3_600_000, 86_400_000];
const jp = MARKET === "jp";
const time = (s: string) => Date.parse(`${s.length < 19 ? `${s}:00` : s}+09:00`);
const until = time(UNTIL);
if (Number.isNaN(until)) throw new Error("until when?");
const IVS: Record<string, [number, string] | null> = { "1min": [1, "1m&range=5d"], "2min": [2, "2m&range=5d"], "5min": [5, "5m&range=5d"], "15min": [15, "15m&range=5d"], "30min": [30, "30m&range=5d"], "1h": [60, "60m&range=5d"], "1day": null, "1week": null };
if (ONLY) for (const iv of Object.keys(IVS)) if (!ONLY.split(",").includes(iv)) delete IVS[iv];
const [OPEN, CLOSE] = jp ? [540, 930] : [570, 960];
// the market's own clock (New York's: winter time only)
const OFF = jp ? 9 * HOUR : -5 * HOUR;
const local = (ms: number) => ({ day: new Date(ms + OFF).toISOString().slice(0, 10), min: ((ms + OFF) % DAY) / MIN });
// when a bar's last trade may be, in minutes of its day
const lastMinute = (start: number, step: number) => (!jp ? Math.min(CLOSE, start + step) : start + step > 690 && start + step <= 750 ? 690 : start + step >= 925 ? 930 : start + step);

const LISTED = jp ? ["7203.T", "6758.T", "8306.T", "9984.T", "9432.T"] : ["AAPL", "MSFT", "NVDA", "TSLA", "AMZN", "KO"];
const dice = (seed: number) => () => { // mulberry32
  seed = (seed + 0x6d2b79f5) >>> 0;
  let x = seed;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(2612);

// ---- counts ----
type Counts = Map<string, number>;
const tables = new Map<string, Counts>();
const spans = new Map<string, number[]>();
const note = (table: string, what: string, n = 1) => {
  const t = tables.get(table) ?? new Map<string, number>();
  t.set(what, (t.get(what) ?? 0) + n);
  tables.set(table, t);
};
const span = (what: string, v: number) => spans.set(what, [...(spans.get(what) ?? []), v]);
// (what befell one bar, told by its times alone: no share, no price)
const told: string[] = [];
const clock = (ms: number) => new Date(ms + 9 * HOUR).toISOString().slice(5, 19).replace("T", " ");
const list = (table: string) => [...(tables.get(table) ?? [])].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v)}`).join(", ") || "none";
const part = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(q * v.length))];

// ---- Yahoo, the function and the time ----
interface Meta { regularMarketPrice?: number; regularMarketTime?: number }
interface Raw { meta: Meta; rows: { at: number; v: (number | null)[] }[] }
const answers = new Map<string, Raw>(); // ... and its last answer on a share's timeframe
const prices = new Map<string, { t: number; price: number; at: number }[]>(); // Yahoo's last prices of a share, as its answers came
const gave = new Map<string, { sar: boolean; rsi: boolean }>(); // has the function's newest answer a SAR, and an RSI, of any bar (none where the bars are too few)
const net = globalThis.fetch;
let world: ((u: URL, now: number) => Response) | null = null;
const yahoo = async (url: string, headers: HeadersInit = { "User-Agent": "Mozilla/5.0" }): Promise<Response> => {
  if (world) return world(new URL(url), Date.now());
  // (ten seconds for the whole answer, its body too, and the connection cut then: left alone it stays for five minutes)
  const cut = new AbortController();
  const id = setTimeout(() => cut.abort(), 10_000);
  try {
    const r = await net(url, { headers, signal: cut.signal });
    return new Response(await r.text(), { status: r.status });
  } finally {
    clearTimeout(id);
  }
};
const rawOf = (text: string): Raw | null => {
  try {
    const r = JSON.parse(text)?.chart?.result?.[0];
    const q = r?.indicators?.quote?.[0];
    return r?.meta ? { meta: r.meta, rows: ((r.timestamp ?? []) as number[]).map((t, i) => ({ at: t * 1000, v: ["open", "high", "low", "close", "volume"].map((k) => q?.[k]?.[i] ?? null) })) } : null;
  } catch {
    return null;
  }
};
// what this program itself asks Yahoo for; refused, or without an answer, asked again each half minute till `by`
const sure = async (url: string, by: number): Promise<Raw | null> => {
  for (;;) {
    const r = await yahoo(url).catch(() => null);
    const raw = r?.ok ? rawOf(await r.text().catch(() => "")) : null;
    // (400, 404, 422: Yahoo's word on this share; anything else may pass)
    if (raw || (r && [400, 404, 422].includes(r.status))) return raw;
    note("Yahoo", `asked again after ${r ? r.status : "no answer"}`);
    if (Date.now() + 30_000 >= by) return null;
    await wait(30_000);
  }
};
const DB = "https://db.invalid";
const INDEX = "../supabase/functions/live-chart/index.ts";
type Handler = (req: Request) => Promise<Response>;
const start = async () => {
  let handler: Handler | null = null;
  vi.stubGlobal("Deno", { env: { get: (k: string) => (k === "SUPABASE_URL" ? DB : "x") }, serve: (h: Handler) => { handler = h; } });
  (AbortSignal as unknown as { timeout: (ms: number) => AbortSignal }).timeout = () => new AbortController().signal;
  vi.stubGlobal("fetch", async (input: Request | URL | string, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.endsWith("/functions/v1/live-chart")) {
      const body = JSON.parse(String(init!.body));
      const r = await handler!(new Request("https://x.invalid/live-chart", { method: "POST", headers: { Authorization: "Bearer t" }, body: JSON.stringify(body) }));
      note("asked", `${body.action} ${r.status}`);
      const read = body.action === "bars" && r.ok ? (await r.clone().json()).read : null;
      if (read) gave.set(`${body.pair} ${body.interval}`, { sar: (read.sar ?? []).some(Number.isFinite), rsi: (read.rsi ?? []).some(Number.isFinite) });
      return r;
    }
    // (nobody's login and no table: nothing of the app's is read, and nothing is written)
    if (url.startsWith(DB)) return new Response(JSON.stringify(url.includes("/auth/") ? { id: "x" } : url.includes("/rpc/") ? true : []));
    // (the pairs' prices, one made up for all of them: so while Yahoo gives no price of the share the app's answer is one without it, as it is for a user)
    if (url.endsWith("/ticker")) return new Response(JSON.stringify({ status: 0, data: [{ symbol: "USD_JPY", bid: "150", ask: "150.01", timestamp: new Date().toISOString(), status: "OPEN" }] }));
    if (!url.startsWith("https://query1.finance.yahoo.com/")) return new Response("no", { status: 503 });
    const r = await yahoo(url, init?.headers).catch((e) => { note("Yahoo", "no answer"); throw e; });
    const text = await r.text();
    const raw = r.ok ? rawOf(text) : null;
    note("Yahoo", `${r.status}${r.ok && !raw?.meta.regularMarketPrice ? " without a price" : ""}`);
    const symbol = decodeURIComponent(new URL(url).pathname.split("/").pop()!);
    if (raw) answers.set(`${symbol} ${new URL(url).searchParams.get("interval")}`, raw);
    if (raw?.meta.regularMarketPrice && raw.meta.regularMarketTime) prices.set(symbol, [...(prices.get(symbol) ?? []).slice(-200), { t: Date.now(), price: raw.meta.regularMarketPrice, at: raw.meta.regularMarketTime * 1000 }]);
    return new Response(text, { status: r.status });
  });
  await import(/* @vite-ignore */ INDEX);
};
const wait = async (ms: number) => {
  if (FROM) await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  else await new Promise((f) => setTimeout(f, ms));
};

// ---- what a chart shows ----
// (`given`: over at the prices Yahoo's own answer had for it then; `loaded`: when a chart's bars were first seen; `named`: the
// time the screen gave for each bar's end)
interface State { t: number; v: number[]; over: boolean; gone?: boolean; given?: boolean }
interface Track { key: string; symbol: string; iv: string; box: HTMLElement; opened: number; loaded: number; last: Shown | null; bars: Map<number, State[]>; named: Map<number, number> }
const msOf = (d: string) => Date.parse(`${d.slice(0, 10)}T${d.slice(11) || "00:00:00"}Z`);
const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.006, 1e-5 * b);
// (a bar goes by the time of its timeframe it falls in, wherever the chart lets it begin)
const slotOf = (ms: number, step: number) => { const l = local(ms); return msOf(l.day) - OFF + (OPEN + Math.floor((l.min - OPEN) / step) * step) * MIN; };
const like = (v: number[], row: number[] | undefined) => row !== undefined && row.every((x, j) => near(v[j], x));
// an answer's bars by their start; `bare`: a day's last one before the closing price, a row of its own, went into it
// (`read`: as the function reads one, whose newest row may be behind the answer's last price: that goes into its bar as well)
const rowsOf = (raw: Raw, step: number, read = false) => {
  const [rows, bare] = [new Map<number, number[]>(), new Map<number, number[]>()];
  for (const x of raw.rows) {
    const l = local(x.at);
    const v = x.v.slice(0, 4) as number[];
    if (v.some((y) => y === null)) continue;
    const at = l.min >= CLOSE ? [...rows.keys()].pop() : slotOf(x.at, step);
    if (at === undefined || local(at).day !== l.day) continue;
    const b = rows.get(at);
    if (!b) rows.set(at, v);
    else if (l.min >= CLOSE || (read && x === raw.rows[raw.rows.length - 1])) { // (else only the point at the last price is of its time)
      bare.set(at, b);
      rows.set(at, [b[0], Math.max(b[1], v[1]), Math.min(b[2], v[2]), v[3]]);
    }
  }
  return { rows, bare };
};
const nameOf = (i: number, n: number) => (i === n - 1 ? "the newest" : i === n - 2 ? "the one before" : "an older one");
const look = (c: Track, secs: number) => {
  const now = Date.now();
  const s = here.shown.get(c.key) as Shown | undefined;
  const text = (id: string) => c.box.querySelector(`[data-testid="${id}"]`)?.textContent ?? null;
  for (const id of ["live-error", "live-loading", "live-maintenance", "live-fallback"]) if (text(id) !== null) note("screen", `${id.slice(5)} (${c.iv})`, secs);
  const next = text("live-next-close");
  const said = /(\d\d):(\d\d)/.exec(next ?? "");
  if (next !== null && !said && !/\d/.test(next)) note("next", `${c.iv}: waiting for prices`, secs);
  if (next !== null && /\d/.test(next)) note("next", `${c.iv}: a time`, secs); // (on a holiday there should be none)
  // (while it trades there should be one, but for the seconds between a bar's end and the next price asked for)
  if (!jp && next === null && s && local(now).min >= OPEN && local(now).min < CLOSE) note("next", `${c.iv}: none in the market's hours`, secs);
  // (and after them that the day's last bar waits, as long as it does: from four seconds after its time is up on, when the chart's bars are read again)
  const waits = !jp && IVS[c.iv] && next === null && s && s.unjudged > 0 && local(now).min >= CLOSE ? IVS[c.iv]![0] : null;
  if (waits !== null && now >= slotOf(msOf(s!.candles[s!.candles.length - 1].datetime), waits) + waits * MIN + 6_000) note("next", `${c.iv}: none while the day's last bar waits`, secs);
  if (said && c.iv !== "1week" && c.iv !== "1day") {
    let at = Math.floor((now + 9 * HOUR) / DAY) * DAY - 9 * HOUR + Number(said[1]) * HOUR + Number(said[2]) * MIN;
    if (at < now - 12 * HOUR) at += DAY;
    // (Tokyo's is the end of the first bar not over yet, New York's of the newest one while its time lasts: after that
    // of the bar of now, which is not on the chart till it has traded)
    const own = s && s.unjudged > 0 ? s.candles[s.candles.length - (jp ? s.unjudged : 1)] : undefined;
    const slot = own && slotOf(msOf(own.datetime), IVS[c.iv]![0]);
    if (slot !== undefined && (jp || now < slot + IVS[c.iv]![0] * MIN)) c.named.set(slot, at);
    if (at < now - 2_000) note("next", `${c.iv}: a time gone by`, secs);
  }
  if (!s || s.candles.length === 0) { if (now - c.opened > 20_000) note("screen", `no candles (${c.iv})`, secs); return; }
  c.loaded ||= now;
  const n = s.candles.length;
  const step = IVS[c.iv]?.[0];
  // the newest price: the last bar's close is one that Yahoo named within the last seconds
  const known = prices.get(c.symbol) ?? [];
  const latest = known[known.length - 1];
  if (latest && now - c.loaded > 20_000) {
    const lately = known.filter((x, i) => x.t >= now - 12_000 || known[i + 1] === undefined || known[i + 1].t >= now - 12_000);
    if (!lately.some((x) => near(x.price, s.candles[n - 1].close))) note("price", `${c.iv}: the newest bar at another price than Yahoo's last ones`, secs);
  }
  s.candles.forEach((k, i) => {
    if (i > 0 && k.datetime <= s.candles[i - 1].datetime) note("bars", `${c.iv}: not in order`, secs);
    if (k.high < Math.max(k.open, k.close) * (1 - 1e-6) || k.low > Math.min(k.open, k.close) * (1 + 1e-6)) note("bars", `${c.iv}: open or close beyond its own high or low, ${nameOf(i, n)}`, secs);
    if (!step) return;
    const l = local(msOf(k.datetime));
    if ((l.min - OPEN) % step !== 0) note("bars", `${c.iv}: off its times, ${nameOf(i, n)}`, secs);
    if (l.min < OPEN || l.min >= CLOSE) note("bars", `${c.iv}: outside the hours, ${nameOf(i, n)}`, secs);
  });
  if (step && new Set(s.candles.map((k) => slotOf(msOf(k.datetime), step))).size < n) note("bars", `${c.iv}: two bars of one time`, secs);
  const got = gave.get(c.key);
  if (s.sar === n) note(got?.sar ? "bars" : "seconds", `${c.iv}: no SAR ${got?.sar ? "drawn" : "given"}`, secs);
  if (s.rsi === n) note(got?.rsi ? "bars" : "seconds", `${c.iv}: no RSI ${got?.rsi ? "drawn" : "given"}`, secs);
  // (the RSI ends at the last bar over; the SAR at the newest, but for one the prices began since the bars were read)
  if (s.rsi !== undefined && s.rsi !== n && s.rsi !== s.unjudged) note("bars", `${c.iv}: the RSI ends ${s.rsi > s.unjudged ? "before" : "after"} the last bar over`, secs);
  if (s.sar !== undefined && s.sar !== n && s.sar > 0) note("seconds", `${c.iv}: no SAR on the newest bar yet`, secs);
  if (s === c.last) return;
  c.last = s;
  const there = new Set<number>();
  let had: Map<number, number[]> | null = null;
  const name = (k: NumericCandle) => (step ? slotOf(msOf(k.datetime), step) : msOf(k.datetime));
  s.candles.forEach((k, i) => {
    const d = name(k);
    if (there.has(d)) return; // (counted above)
    there.add(d);
    const [v, over] = [[k.open, k.high, k.low, k.close], i < n - s.unjudged];
    const states = c.bars.get(d) ?? [];
    const was = states[states.length - 1];
    if (was && !was.gone && was.over === over && was.v.every((x, j) => x === v[j])) return;
    if (step && was?.over && !over) {
      // (over, and forming again: what had Yahoo's answer of it then?)
      const [a, l] = [answers.get(`${c.symbol} ${IVS[c.iv]![1].split("&")[0]}`), local(d)];
      const own = a?.rows.filter((x) => local(x.at).day === l.day && slotOf(x.at, step) === d && x.v.slice(0, 4).every((y) => y !== null)) ?? [];
      const row = own.length === 0 ? "no row of it" : own.every((x) => (x.v[4] ?? 0) === 0 && x.v[1] === x.v[2]) ? "a mere point of it" : "a row of it";
      const late = (a?.meta.regularMarketTime ?? 0) * 1000 >= msOf(l.day) - OFF + lastMinute(l.min, step) * MIN;
      told.push(`${c.iv}: the bar of ${clock(d)}, over at ${clock(was.t)}, forming again at ${clock(now)}: Yahoo's answer had ${row}, and its last price was from ${late ? "its end or after" : "before its end"}`);
    }
    const answer = step && over && !was?.over && now > c.loaded ? answers.get(`${c.symbol} ${IVS[c.iv]![1].split("&")[0]}`) : undefined;
    if (answer) had ??= rowsOf(answer, step!, true).rows;
    c.bars.set(d, [...states, { t: now, v, over, ...(answer && { given: like(v, had!.get(d)) }) }]);
  });
  for (const [d, states] of c.bars) if (d > name(s.candles[0]) && !there.has(d) && !states[states.length - 1].gone) states.push({ ...states[states.length - 1], t: now, gone: true });
};

// ---- at the end: each bar of the time it was open, against Yahoo's row of it ----
const NAMES = ["open", "high", "low", "close"];
const moved = (a: { v: number[] }, b: { t: number; v: number[] }, row?: number[]) => {
  const by = Math.max(...b.v.map((x, j) => Math.abs(x / a.v[j] - 1)));
  const much = by < 0.0005 ? "less than 0.05%" : by < 0.002 ? "0.05 to 0.2%" : "more than 0.2%";
  return `at ${clock(b.t)} by ${much}, in ${NAMES.filter((_, j) => b.v[j] !== a.v[j]).join("+")}: ${like(b.v, row) ? "then" : "then not yet"} as Yahoo's row at the end`;
};
// a New York share's last bar of the day (or its day or week): from when on it is at its final close, in minutes after the
// market's close (nought: before it), and when it is called over
const closing = (c: Track, day: string, states: State[], price: number, over: number) => {
  const shut = msOf(day) - OFF + CLOSE * MIN;
  if (jp || Date.now() <= shut || states[0].t > shut) return; // (the run ended before it, or the bar was not on the chart then)
  let i = states.length;
  while (i > 0 && !states[i - 1].gone && near(states[i - 1].v[3], price)) i--;
  if (i === states.length) note("over", `${c.iv}: the day's last bar at another close than the final one at the end`);
  else span(`${c.iv}: the day's last bar at its final close so many minutes after the market's`, Math.max(0, states[i].t - shut) / MIN);
  if (over >= 0) span(`${c.iv}: the day's last bar called over so many minutes after the market's close`, (states[over].t - shut) / MIN);
};
const judge = async (c: Track, end: number) => {
  const step = IVS[c.iv]?.[0];
  if (!c.loaded) return note("over", `${c.iv}: a chart that never had its bars`);
  if (!step) {
    // a day's and a week's bars: none is over while its day trades; those before stay as they are
    for (const states of c.bars.values()) for (let i = 1; i < states.length; i++) {
      const [a, b] = [states[i - 1], states[i]];
      if (a.over && b.over && a.v.some((x, j) => x !== b.v[j])) note("over", `${c.iv}: a bar that was over has changed`);
      if (a.over !== b.over) note("over", `${c.iv}: a bar has ${b.over ? "" : "un"}done forming`);
      if (b.gone) note("over", `${c.iv}: a bar has gone`);
    }
    // the newest one at the end, against Yahoo's days: today's, or those of its week from Monday on (once the chart has read them
    // again after the close, which it does each hour: before that its high and low may lack prices that came at once)
    if (local(end).min < CLOSE + 75) return note("over", `${c.iv}: a newest bar not held against Yahoo's days, the run having ended too soon`);
    const daily = await sure(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(c.symbol)}?interval=1d&range=5d`, end + 15 * MIN);
    if (!daily?.rows.length || daily.rows[daily.rows.length - 1].v.slice(0, 4).some((y) => y === null)) return note("over", `${c.iv}: a chart not to be told, Yahoo's newest day not being whole`);
    const days = daily.rows.filter((x) => x.v.slice(0, 4).every((y) => y !== null)).map((x) => ({ d: local(x.at).day, v: x.v as number[] }));
    const newest = Math.max(...c.bars.keys());
    const own = days.filter((x) => msOf(x.d) >= newest);
    if (!own.length) return note("over", `${c.iv}: a newest bar Yahoo has no day of`);
    const v = c.bars.get(newest)!.slice(-1)[0].v;
    const row = [own[0].v[0], Math.max(...own.map((x) => x.v[1])), Math.min(...own.map((x) => x.v[2])), daily.meta.regularMarketPrice ?? own[own.length - 1].v[3]];
    closing(c, own[own.length - 1].d, c.bars.get(newest)!, row[3], -1);
    const bad = NAMES.filter((_, j) => !near(v[j], row[j]));
    note("over", `${c.iv}: the newest bar at the end ${bad.length ? `with another ${bad.join("+")} than Yahoo's days` : "as Yahoo's days"}`);
    return;
  }
  const raw = await sure(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(c.symbol)}?interval=${IVS[c.iv]![1]}`, end + 15 * MIN);
  if (!raw) return note("over", `${c.iv}: a chart not to be told, Yahoo having refused`);
  const day = local(c.opened).day;
  const { rows, bare } = rowsOf(raw, step);
  const since = Math.min(...rows.keys());
  for (const [at, states] of c.bars) {
    const [row, l] = [rows.get(at), local(at)];
    const over = states.findIndex((s) => s.over && !s.gone);
    if (states[0].over && states[0].t === c.loaded) {
      // over when the chart was opened: is it as Yahoo's row, and does it stay as it was?
      const which = `over when the chart was opened, ${l.day < day ? "of the days before" : "of today"}`;
      if (at >= since) note("over", `${c.iv}: ${which}`);
      if (!row && at >= since) note("over", `${c.iv}: ${which}, and no row of Yahoo's`);
      if (row && !like(states[0].v, row)) note("over", `${c.iv}: ${which}, ${like(states[0].v, bare.get(at)) ? "the closing price not in it yet" : "with another price than Yahoo's row"}`);
      for (let i = 1; i < states.length; i++) if (!states[i].gone && states[i].v.some((x, j) => x !== states[i - 1].v[j])) {
        note("over", `${c.iv}: over when the chart was opened, and changed since${like(states[i - 1].v, bare.get(at)) && like(states[i].v, row) ? " by the closing price" : ""}`);
        told.push(`${c.iv}: the bar of ${clock(at)}, over when the chart was opened, changed ${moved(states[i - 1], states[i], row)}`);
      }
      if (states.some((s) => s.gone)) note("over", `${c.iv}: over when the chart was opened, and gone since`);
      continue;
    }
    if (!row) { note("over", `${c.iv}: a bar Yahoo has no row of at the end${over < 0 ? "" : ", called over"}`); note("seconds", `${c.iv}: a bar Yahoo has no row of at the end`, (((states.find((s) => s.gone)?.t ?? end) - states[0].t) / 1000)); continue; }
    // forming: how long with another open, or beyond the bar's own high or low
    states.forEach((s, i) => {
      const secs = ((states[i + 1]?.t ?? end) - s.t) / 1000;
      if (s.gone && !s.over) { note("over", `${c.iv}: gone while it was forming`); note("seconds", `${c.iv}: gone while it was forming`, secs); }
      if (s.over || s.gone) return;
      note("seconds", `${c.iv}: forming`, secs);
      if (!near(s.v[0], row[0])) note("seconds", `${c.iv}: forming with another open`, secs);
      if ((s.v[1] > row[1] && !near(s.v[1], row[1])) || (s.v[2] < row[2] && !near(s.v[2], row[2]))) note("seconds", `${c.iv}: forming beyond its own high or low`, secs);
    });
    if (l.min + step >= CLOSE) closing(c, l.day, states, row[3], over);
    if (over < 0) { if (!states[states.length - 1].gone) note("over", `${c.iv}: not over by the end`); continue; }
    note("over", `${c.iv}: called over`);
    const bad = NAMES.filter((_, j) => !near(states[over].v[j], row[j]));
    const early = bad.length > 0 && like(states[over].v, bare.get(at));
    if (early) note("over", `${c.iv}: called over whole, the closing price not in it yet`);
    else if (bad.length) note("over", `${c.iv}: called over with another ${bad.join("+")}, ${states[over].given ? "as Yahoo's answer had it then" : "and not as Yahoo's answer had it"}`);
    // as it stood just before, its last prices in: had it lacked a part of its high or low?
    const till = states[over - 1];
    if (till && !till.gone && ((till.v[1] < states[over].v[1] && !near(till.v[1], states[over].v[1])) || (till.v[2] > states[over].v[2] && !near(till.v[2], states[over].v[2])))) note("over", `${c.iv}: till then short of its own high or low`);
    for (let i = over + 1; i < states.length; i++) {
      const [a, b] = [states[i - 1], states[i]];
      if (b.gone) note("over", `${c.iv}: gone after it was over`);
      else if (!b.over && a.over) note("over", `${c.iv}: forming again after it was over`);
      else if (early && like(a.v, bare.get(at)) && like(b.v, row)) {
        note("over", `${c.iv}: the closing price come into it after it was over`);
        told.unshift(`${c.iv}: the bar of ${clock(at)}, called over at ${clock(states[over].t)}, the closing price come into it at ${clock(b.t)}`);
      }
      else if (a.v.some((x, j) => x !== b.v[j])) {
        note("over", `${c.iv}: changed after it was over`);
        span(`${c.iv}: changed so many minutes after it was called over`, (b.t - states[over].t) / MIN);
        told.push(`${c.iv}: the bar of ${clock(at)}, called over at ${clock(states[over].t)}, changed ${moved(a, b, row)}`);
      }
    }
    const last = states[states.length - 1];
    if (NAMES.some((_, j) => !near(last.v[j], row[j]))) note("over", `${c.iv}: at the end still another than Yahoo's row`);
    const named = c.named.get(at);
    if (named !== undefined) span(`${c.iv}: called over so many minutes after the time the screen had named for it`, (states[over].t - named) / MIN);
    span(`${c.iv}: called over so many minutes after its last trades could be`, (states[over].t - (msOf(l.day) - OFF + lastMinute(l.min, step) * MIN)) / MIN);
  }
  // the bars the chart never had, of those Yahoo has a row of from its newest at the opening on
  const first = [...c.bars].filter(([, s]) => s[0].t === c.loaded).map(([d]) => d).sort((a, b) => b - a)[0] ?? 0;
  for (const at of rows.keys()) if (at > first && !c.bars.has(at)) note("over", `${c.iv}: never shown, though Yahoo has a row of it`);
};

it("shares' charts for some hours", async () => {
  if (WORLD) {
    if (FROM) vi.useFakeTimers({ now: time(FROM) });
    world = (await import(/* @vite-ignore */ WORLD)).answer;
  }
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = Boolean(FROM);
  for (const k of ["error", "warn", "log", "info"] as const) {
    const say = console[k].bind(console);
    // (counted by their first words: the rest may hold a price)
    console[k] = (...a: unknown[]) => (typeof a[0] === "string" && a[0].startsWith("== ") ? say(a[0].slice(3)) : note("console", `${k}: ${String(a[0]).replace(/[^A-Za-z ]/g, "").slice(0, 40)}`));
  }
  const print = (s: string) => console.log(`== ${s}`);
  // (vitest prints such an error whole, its words too, unless another listener is there: counted here)
  for (const k of ["unhandledRejection", "uncaughtException"]) process.on(k, (e: unknown) => note("console", `${k}: ${e instanceof Error ? e.name : typeof e}`));
  await start();
  // the shares: the known ones, and for Tokyo as many drawn that Yahoo has
  const symbols = LISTED.slice(0, jp ? Math.ceil(Number(SHARES) / 2) : Number(SHARES));
  for (let i = 0; jp && symbols.length < Number(SHARES) && i < 60; i++) {
    const s = `${1700 + Math.floor(roll() * 8300)}.T`;
    // (the same shares in both trees, whatever Yahoo refuses meanwhile)
    const raw = await sure(`https://query1.finance.yahoo.com/v8/finance/chart/${s}?interval=1d&range=1d`, Math.min(until, Date.now() + 5 * MIN));
    if (raw?.meta.regularMarketPrice && !symbols.includes(s)) symbols.push(s);
  }
  if (symbols.length < 5) throw new Error("too few shares: nothing to tell");
  const charts: Track[] = [];
  const roots: ReturnType<typeof createRoot>[] = [];
  const Chart = (here.chart as Context<string>).Provider;
  const [history, deep, dow] = [async () => [], async () => ({ bars: [], complete: true }), async () => []];
  for (const symbol of symbols) {
    for (const iv of Object.keys(IVS)) {
      const box = document.body.appendChild(document.createElement("div"));
      const c: Track = { key: `${symbol} ${iv}`, symbol, iv, box, opened: Date.now(), loaded: 0, last: null, bars: new Map(), named: new Map() };
      here.opening = c.key;
      const page = (
        <Chart value={c.key}>
          <LocaleProvider initial="ja">
            <LiveChart loadHistory={history} loadDeepHistory={deep} loadDow={dow} />
          </LocaleProvider>
        </Chart>
      );
      const root = createRoot(box);
      roots.push(root);
      if (FROM) act(() => root.render(page));
      else flushSync(() => root.render(page));
      charts.push(c);
    }
    await wait(700);
  }
  const from = Date.now();
  let [before, slow] = [from, 0];
  while (Date.now() < until) {
    await wait(Number(EACH) * 1000);
    const secs = (Date.now() - before) / 1000;
    before = Date.now();
    slow = Math.max(slow, secs);
    for (const c of charts) look(c, secs);
  }
  const jst = (ms: number) => new Date(ms + 9 * HOUR).toISOString().slice(0, 19).replace("T", " ");
  print(`${symbols.length} shares of ${jp ? "Tokyo" : "New York"}, ${charts.length} charts, from ${jst(from)} to ${jst(Date.now())} in Japan; looked at each ${EACH} s (the longest gap ${slow.toFixed(1)} s)`);
  const end = Date.now();
  // (the charts ask for nothing more meanwhile)
  for (const r of roots) if (FROM) act(() => r.unmount()); else r.unmount();
  for (const c of charts) await judge(c, end).catch((e) => note("over", `${c.iv}: an error (${e instanceof Error ? e.name : "?"})`));
  print("bars, by timeframe:");
  for (const iv of Object.keys(IVS)) {
    const of = (t: string) => [...(tables.get(t) ?? [])].filter(([k]) => k.startsWith(`${iv}: `)).map(([k, v]) => `${k.slice(iv.length + 2)} ${Math.round(v)}`).join(", ") || "none";
    print(`  ${iv.padEnd(6)} ${of("over")}`);
    print(`         seconds: ${of("seconds")}`);
    print(`         seconds with a fault: ${[of("bars"), of("price")].filter((x) => x !== "none").join(", ") || "none"}; of the next close: ${of("next")}`);
    for (const [k, v] of spans) if (k.startsWith(`${iv}: `)) print(`         ${k.slice(iv.length + 2)} (${v.length}: least, middle, 90th of 100, most): ${[0, 0.5, 0.9, 1].map((q) => part(v, q).toFixed(1)).join(" ")}`);
  }
  for (const x of told.slice(0, 40)) print(`one bar: ${x}`);
  if (told.length > 40) print(`... and ${told.length - 40} more like these`);
  for (const t of ["screen", "asked", "Yahoo", "console"]) print(`${t}: ${list(t)}`);
  await wait(1_000);
});
