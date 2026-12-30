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

interface Shown { candles: NumericCandle[]; unjudged: number }
const here = vi.hoisted(() => ({ shown: new Map<string, unknown>(), opening: "", chart: null as unknown }));
vi.mock("@/components/PriceChart", async () => {
  const { createContext, useContext } = await import("react");
  here.chart ??= createContext("");
  const PriceChart = (p: { candles: NumericCandle[]; unjudged?: number }) => {
    here.shown.set(useContext(here.chart as Context<string>), { candles: p.candles, unjudged: p.unjudged ?? 0 });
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
    if (!kept.has(key)) kept.set(key, { ...real.CHART_PREFS_DEFAULTS, live: { pair, interval, view: "gainz" }, overlays: { ...real.CHART_PREFS_DEFAULTS.overlays, dev25: false } });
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
const IVS: Record<string, [number, string] | null> = { "1min": [1, "1m&range=1d"], "2min": [2, "2m&range=1d"], "5min": [5, "5m&range=1d"], "15min": [15, "15m&range=1d"], "30min": [30, "30m&range=1d"], "1h": [60, "60m&range=1d"], "1day": null, "1week": null };
if (ONLY) for (const iv of Object.keys(IVS)) if (!ONLY.split(",").includes(iv)) delete IVS[iv];
const [OPEN, CLOSE] = jp ? [540, 930] : [570, 960];
// the market's own clock (New York's: winter time only)
const OFF = jp ? 9 * HOUR : -5 * HOUR;
const local = (ms: number) => ({ day: new Date(ms + OFF).toISOString().slice(0, 10), min: ((ms + OFF) % DAY) / MIN });
// when a bar's last trade may be, in minutes of its day
const lastMinute = (start: number, step: number) => (!jp ? Math.min(CLOSE, start + step) : start + step > 690 && start + step <= 750 ? 690 : start + step > 925 ? 930 : start + step);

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
const list = (table: string) => [...(tables.get(table) ?? [])].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v)}`).join(", ") || "none";
const part = (v: number[], q: number) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(q * v.length))];

// ---- Yahoo, the function and the time ----
interface Meta { regularMarketPrice?: number; regularMarketTime?: number }
interface Raw { meta: Meta; rows: { at: number; v: (number | null)[] }[] }
const prices = new Map<string, { t: number; price: number; at: number }[]>(); // Yahoo's last prices of a share, as its answers came
const net = globalThis.fetch;
let world: ((u: URL, now: number) => Response) | null = null;
const yahoo = async (url: string, headers?: HeadersInit): Promise<Response> => {
  if (world) return world(new URL(url), Date.now());
  // (the page's AbortSignal is not one Node's own fetch takes)
  return await Promise.race([net(url, { headers }), new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), 10_000))]);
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
      return r;
    }
    // (nobody's login and no table: nothing of the app's is read, and nothing is written)
    if (url.startsWith(DB)) return new Response(JSON.stringify(url.includes("/auth/") ? { id: "x" } : url.includes("/rpc/") ? true : []));
    if (!url.startsWith("https://query1.finance.yahoo.com/")) return new Response("no", { status: 503 });
    const r = await yahoo(url, init?.headers).catch((e) => { note("Yahoo", "no answer"); throw e; });
    const text = await r.text();
    note("Yahoo", `${r.status}`);
    const raw = r.ok ? rawOf(text) : null;
    const symbol = decodeURIComponent(new URL(url).pathname.split("/").pop()!);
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
interface State { t: number; v: number[]; over: boolean; gone?: boolean }
interface Track { key: string; symbol: string; iv: string; box: HTMLElement; opened: number; last: Shown | null; bars: Map<string, State[]>; said: number | null }
const msOf = (d: string) => Date.parse(`${d.slice(0, 10)}T${d.slice(11) || "00:00:00"}Z`);
const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.006, 1e-5 * b);
const nameOf = (i: number, n: number) => (i === n - 1 ? "the newest" : i === n - 2 ? "the one before" : "an older one");
const look = (c: Track, secs: number) => {
  const now = Date.now();
  const s = here.shown.get(c.key) as Shown | undefined;
  const text = (id: string) => c.box.querySelector(`[data-testid="${id}"]`)?.textContent ?? null;
  for (const id of ["live-error", "live-loading", "live-maintenance", "live-fallback"]) if (text(id) !== null) note("screen", `${id.slice(5)} (${c.iv})`, secs);
  const next = text("live-next-close");
  const said = /(\d\d):(\d\d)/.exec(next ?? "");
  if (next !== null && !said && !/\d/.test(next)) note("next", `${c.iv}: waiting for prices`, secs);
  if (said && c.iv !== "1week" && c.iv !== "1day") {
    let at = Math.floor((now + 9 * HOUR) / DAY) * DAY - 9 * HOUR + Number(said[1]) * HOUR + Number(said[2]) * MIN;
    if (at < now - 12 * HOUR) at += DAY;
    c.said = at;
    if (at < now - 2_000) note("next", `${c.iv}: a time gone by`, secs);
  }
  if (!s || s.candles.length === 0) { if (now - c.opened > 20_000) note("screen", `no candles (${c.iv})`, secs); return; }
  const n = s.candles.length;
  const step = IVS[c.iv]?.[0];
  // the newest price: the last bar's close is one that Yahoo named within the last seconds
  const known = prices.get(c.symbol) ?? [];
  const latest = known[known.length - 1];
  if (latest && now - c.opened > 20_000) {
    const lately = known.filter((x, i) => x.t >= now - 12_000 || known[i + 1] === undefined || known[i + 1].t >= now - 12_000);
    if (!lately.some((x) => near(x.price, s.candles[n - 1].close))) note("price", `${c.iv}: the newest bar at another price than Yahoo's last ones`, secs);
  }
  s.candles.forEach((k, i) => {
    if (i > 0 && k.datetime <= s.candles[i - 1].datetime) note("bars", `${c.iv}: not in order`, secs);
    if (!step) return;
    const l = local(msOf(k.datetime));
    if ((l.min - OPEN) % step !== 0) note("bars", `${c.iv}: off its times, ${nameOf(i, n)}`, secs);
    if (l.min < OPEN || l.min >= CLOSE) note("bars", `${c.iv}: outside the hours, ${nameOf(i, n)}`, secs);
  });
  if (s === c.last) return;
  c.last = s;
  const there = new Set<string>();
  s.candles.forEach((k, i) => {
    there.add(k.datetime);
    const [v, over] = [[k.open, k.high, k.low, k.close], i < n - s.unjudged];
    const states = c.bars.get(k.datetime) ?? [];
    const was = states[states.length - 1];
    if (!was || was.gone || was.over !== over || was.v.some((x, j) => x !== v[j])) c.bars.set(k.datetime, [...states, { t: now, v, over }]);
  });
  for (const [d, states] of c.bars) if (d > s.candles[0].datetime && !there.has(d) && !states[states.length - 1].gone) states.push({ ...states[states.length - 1], t: now, gone: true });
};

// ---- at the end: each bar of the time it was open, against Yahoo's row of it ----
const NAMES = ["open", "high", "low", "close"];
const judge = async (c: Track, end: number) => {
  const step = IVS[c.iv]?.[0];
  if (!step) {
    // a day's and a week's bars: none is over while its day trades; those before stay as they are
    for (const states of c.bars.values()) for (let i = 1; i < states.length; i++) {
      const [a, b] = [states[i - 1], states[i]];
      if (a.over && b.over && a.v.some((x, j) => x !== b.v[j])) note("over", `${c.iv}: a bar that was over has changed`);
      if (a.over !== b.over) note("over", `${c.iv}: a bar has ${b.over ? "" : "un"}done forming`);
      if (b.gone) note("over", `${c.iv}: a bar has gone`);
    }
    return;
  }
  const r = await yahoo(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(c.symbol)}?interval=${IVS[c.iv]![1]}`);
  const raw = r.ok ? rawOf(await r.text()) : null;
  if (!raw) return note("over", `${c.iv}: a chart not to be told, Yahoo having refused`);
  const day = local(c.opened).day;
  const rows = new Map<number, number[]>();
  for (const x of raw.rows) {
    const l = local(x.at);
    const v = x.v.slice(0, 4) as number[];
    if (l.day < day || v.some((y) => y === null)) continue;
    // (the closing price's own row goes into the bar before it)
    if (l.min >= CLOSE) { const k = [...rows.keys()].pop(); if (k !== undefined) { const b = rows.get(k)!; rows.set(k, [b[0], Math.max(b[1], v[1]), Math.min(b[2], v[2]), v[3]]); } continue; }
    const at = msOf(l.day) - OFF + (OPEN + Math.floor((l.min - OPEN) / step) * step) * MIN;
    if (!rows.has(at)) rows.set(at, v); // (after a bar's own row only the point at the last price is of its time)
  }
  for (const [d, states] of c.bars) {
    const at = msOf(d);
    const [row, l] = [rows.get(at), local(at)];
    const over = states.findIndex((s) => s.over && !s.gone);
    if (states[0].over && states[0].t - c.opened < 30_000) {
      // over when the chart was opened: does it stay as it was?
      for (let i = 1; i < states.length; i++) if (!states[i].gone && states[i].v.some((x, j) => x !== states[i - 1].v[j])) note("over", `${c.iv}: over when the chart was opened, and changed since`);
      if (states.some((s) => s.gone)) note("over", `${c.iv}: over when the chart was opened, and gone since`);
      continue;
    }
    if (!row) { note("over", `${c.iv}: a bar Yahoo has no row of at the end`); note("seconds", `${c.iv}: a bar Yahoo has no row of at the end`, (((states.find((s) => s.gone)?.t ?? end) - states[0].t) / 1000)); continue; }
    // forming: how long with another open, or beyond the bar's own high or low
    states.forEach((s, i) => {
      if (s.over || s.gone) return;
      const secs = ((states[i + 1]?.t ?? end) - s.t) / 1000;
      note("seconds", `${c.iv}: forming`, secs);
      if (!near(s.v[0], row[0])) note("seconds", `${c.iv}: forming with another open`, secs);
      if ((s.v[1] > row[1] && !near(s.v[1], row[1])) || (s.v[2] < row[2] && !near(s.v[2], row[2]))) note("seconds", `${c.iv}: forming beyond its own high or low`, secs);
    });
    if (over < 0) { note("over", `${c.iv}: not over by the end`); continue; }
    note("over", `${c.iv}: called over`);
    const bad = NAMES.filter((_, j) => !near(states[over].v[j], row[j]));
    if (bad.length) note("over", `${c.iv}: called over with another ${bad.join("+")}`);
    for (let i = over + 1; i < states.length; i++) {
      const [a, b] = [states[i - 1], states[i]];
      if (b.gone) note("over", `${c.iv}: gone after it was over`);
      else if (!b.over && a.over) note("over", `${c.iv}: forming again after it was over`);
      else if (a.v.some((x, j) => x !== b.v[j])) { note("over", `${c.iv}: changed after it was over`); span(`${c.iv}: changed so many minutes after it was called over`, (b.t - states[over].t) / MIN); }
    }
    const last = states[states.length - 1];
    if (NAMES.some((_, j) => !near(last.v[j], row[j]))) note("over", `${c.iv}: at the end still another than Yahoo's row`);
    span(`${c.iv}: called over so many minutes after its last trades could be`, (states[over].t - (msOf(l.day) - OFF + lastMinute(l.min, step) * MIN)) / MIN);
  }
  // the bars the chart never had, of those Yahoo has a row of from its newest at the opening on
  const first = [...c.bars].filter(([, s]) => s[0].t - c.opened < 30_000).map(([d]) => msOf(d)).sort((a, b) => b - a)[0] ?? 0;
  for (const at of rows.keys()) if (at > first && !c.bars.has(new Date(at).toISOString().slice(0, 19).replace("T", " "))) note("over", `${c.iv}: never shown, though Yahoo has a row of it`);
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
  await start();
  // the shares: the known ones, and for Tokyo as many drawn that Yahoo has
  const symbols = LISTED.slice(0, jp ? Math.ceil(Number(SHARES) / 2) : Number(SHARES));
  for (let i = 0; jp && symbols.length < Number(SHARES) && i < 60; i++) {
    const s = `${1700 + Math.floor(roll() * 8300)}.T`;
    const r = await yahoo(`https://query1.finance.yahoo.com/v8/finance/chart/${s}?interval=1d&range=1d`).catch(() => null);
    if (r?.ok && rawOf(await r.text())?.meta.regularMarketPrice && !symbols.includes(s)) symbols.push(s);
  }
  if (symbols.length < 5) throw new Error("too few shares: nothing to tell");
  const charts: Track[] = [];
  const roots: ReturnType<typeof createRoot>[] = [];
  const Chart = (here.chart as Context<string>).Provider;
  const [history, deep, dow] = [async () => [], async () => ({ bars: [], complete: true }), async () => []];
  for (const symbol of symbols) {
    for (const iv of Object.keys(IVS)) {
      const box = document.body.appendChild(document.createElement("div"));
      const c: Track = { key: `${symbol} ${iv}`, symbol, iv, box, opened: Date.now(), last: null, bars: new Map(), said: null };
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
  for (const c of charts) await judge(c, end).catch((e) => note("over", `${c.iv}: an error (${e instanceof Error ? e.name : "?"})`));
  print("bars, by timeframe:");
  for (const iv of Object.keys(IVS)) {
    const of = (t: string) => [...(tables.get(t) ?? [])].filter(([k]) => k.startsWith(`${iv}: `)).map(([k, v]) => `${k.slice(iv.length + 2)} ${Math.round(v)}`).join(", ") || "none";
    print(`  ${iv.padEnd(6)} ${of("over")}`);
    print(`         seconds: ${of("seconds")}`);
    print(`         seconds with a fault: ${[of("bars"), of("price")].filter((x) => x !== "none").join(", ") || "none"}; of the next close: ${of("next")}`);
    for (const [k, v] of spans) if (k.startsWith(`${iv}: `)) print(`         ${k.slice(iv.length + 2)} (least, middle, 90th of 100, most): ${[0, 0.5, 0.9, 1].map((q) => part(v, q).toFixed(1)).join(" ")}`);
  }
  for (const t of ["screen", "asked", "Yahoo", "console"]) print(`${t}: ${list(t)}`);
  for (const r of roots) r.unmount();
  await wait(1_000);
});
