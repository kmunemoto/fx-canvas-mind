// docs/OPERATIONS.md §8.176, §8.177: the chart's function whole (live-chart/index.ts), the released one and the draft side by
// side, on Yahoo's real answers. Both are called as the app calls them, at the same moment and with the very same answers, so that
// what differs between theirs is the code's doing alone. What has the draft's answer that the released one's has not, or the other
// way round? Is each of its bars on the timeframe's own times, within the trading hours, once only? Does the newest one close at
// Yahoo's last price? Is a Tokyo bar called over before its prices are in? Are the days, the weeks and the months what Yahoo's
// days make, counted here another way? And are two pairs' charts, on GMO's answers, the very same? Till now the draft had been
// run whole on made-up answers only.
// Prints counts, clock times and the names of fields over all the shares only: no price, and no share's own result (this
// repository and its logs are public).
// usage: deno run --allow-env --allow-read --allow-net=query1.finance.yahoo.com,forex-api.coin.z.com
//          research/live-chart-real.ts RELEASED SHARES TIMES [MINUTES]
//   RELEASED  a checkout of what is released (its supabase/functions)
//   SHARES    how many of each market: the known ones, and for Tokyo as many again drawn at random
//   TIMES     when to look, in Japan, parted by commas (2026-12-30T10:16:04); one gone by is left out
//   MINUTES   how long this run may take: the times after that are left to the next one
import { AsyncLocalStorage } from "node:async_hooks";

type Rec = Record<string, unknown>;
type Market = "jp" | "us";
type Which = "released" | "draft";
interface Bar { datetime: string; open: number; high: number; low: number; close: number; volume?: number }
interface Read extends Rec { candles: Bar[]; decimals: number; forming_open: string | null; ask_at?: string }

const [RELEASED, SHARES, TIMES, MINUTES] = Deno.args;
const most = Number(SHARES ?? 10);
const times = (TIMES ?? "").split(",").filter(Boolean).map((t) => Date.parse(`${t.length < 19 ? `${t}:00` : t}+09:00`)).sort((a, b) => a - b);
if (!times.length || times.some(Number.isNaN)) throw new Error("no times, or one that is none");
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// ---- where the functions run: one clock and one set of answers for all that is asked about one share at one time ----------------
interface Answer { status: number; text: string }
interface Case { now: number; got: Map<string, Promise<Answer>>; told?: boolean }
const here = new AsyncLocalStorage<Case>();
const now = Date.now.bind(Date);
const net = globalThis.fetch.bind(globalThis);
// (a call looks at the clock once for its answer: the same time for both functions. What it looks at again is how long it may take)
Date.now = () => {
  const c = here.getStore();
  if (!c || c.told) return now();
  c.told = true;
  return c.now;
};
const until = now() + Number(MINUTES ?? 335) * MIN;
const DB = "https://db.invalid";
const FEEDS = ["https://query1.finance.yahoo.com/", "https://forex-api.coin.z.com/"];
for (const [k, v] of Object.entries({ SUPABASE_URL: DB, SUPABASE_ANON_KEY: "x", SUPABASE_SERVICE_ROLE_KEY: "x" })) Deno.env.set(k, v);
let [asked, refused] = [0, 0];
const complaints = new Map<string, number>();
const cost = new Map<string, { ms: number[]; kb: number[] }>();
const kindOf = (url: string) => (url.includes("period1=") ? "1d from 2000" : /interval=(\w+)&range=(\w+)/.exec(url)?.slice(1).join(" ") ?? "a pair's (GMO)");
const read = async (url: string, init?: RequestInit): Promise<Answer> => {
  const t = performance.now();
  asked++;
  try {
    const r = await net(url, init);
    const text = await r.text();
    if (r.ok) {
      const k = cost.get(kindOf(url)) ?? { ms: [], kb: [] };
      k.ms.push(performance.now() - t);
      k.kb.push(text.length / 1024);
      cost.set(kindOf(url), k);
    } else refused++;
    return { status: r.status, text };
  } catch (err) {
    refused++;
    throw err;
  }
};
globalThis.fetch = (async (input: Request | URL | string, init?: RequestInit) => {
  const url = input instanceof Request ? input.url : String(input);
  // (nobody's login and no table: nothing of the app's is read, and nothing is written)
  if (url.startsWith(DB)) return Response.json(url.includes("/auth/") ? { id: "x" } : url.includes("/rpc/") ? true : []);
  const c = here.getStore();
  if (!c || !FEEDS.some((f) => url.startsWith(f))) return new Response("", { status: 503 }); // (gold's and the others' prices: not asked for)
  if (!c.got.has(url)) c.got.set(url, read(url, init));
  const a = await c.got.get(url)!;
  return new Response(a.text, { status: a.status });
}) as typeof fetch;
// (what the functions say in their logs: how often, by its first words, which are the code's own; the rest names the share)
console.error = (first: unknown) => {
  const k = typeof first === "string" && /^[a-z0-9 -]+:$/.test(first) ? first.slice(0, -1) : "something else";
  complaints.set(k, (complaints.get(k) ?? 0) + 1);
};

type Handler = (r: Request) => Promise<Response>;
const load = async (dir: string): Promise<Handler> => {
  let handler: Handler | null = null;
  Object.defineProperty(Deno, "serve", { configurable: true, writable: true, value: (h: Handler) => { handler = h; return {}; } });
  await import(new URL("supabase/functions/live-chart/index.ts", dir).href);
  if (!handler) throw new Error("the function did not start");
  return handler;
};
const functions: Record<Which, Handler> = {
  released: await load(`file://${Deno.realPathSync(RELEASED)}/`),
  draft: await load(new URL("../", import.meta.url).href),
};
const post = async (which: Which, body: Rec): Promise<{ status: number; out: Rec }> => {
  const { now: at, got } = here.getStore()!;
  return await here.run({ now: at, got }, async () => {
    const r = await functions[which](new Request("https://function.invalid/", { method: "POST", headers: { Authorization: "Bearer x", "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    return { status: r.status, out: await r.json() };
  });
};

// ---- the exchange's own clock, and Yahoo's answer as it came ----------------------------------------------------------------------
const STEP: Record<string, number> = { "1min": 1, "2min": 2, "5min": 5, "15min": 15, "30min": 30, "1h": 60 }; // minutes
const IVS = [...Object.keys(STEP), "1day", "1week", "1month"];
const HOURS = { jp: [540, 930], us: [570, 960] }; // the open and the close, in minutes of the exchange's day
const msOf = (s: string) => Date.parse(s.length === 10 ? `${s}T00:00:00Z` : `${s.replace(" ", "T")}Z`);
const nyParts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit" });
const nyOffsets = new Map<number, number>();
const offsetAt = (market: Market, ms: number): number => {
  if (market === "jp") return 9 * HOUR;
  const h = Math.floor(ms / HOUR);
  if (!nyOffsets.has(h)) {
    const p = Object.fromEntries(nyParts.formatToParts(h * HOUR).map((x) => [x.type, Number(x.value)]));
    nyOffsets.set(h, Date.UTC(p.year, p.month - 1, p.day, p.hour) - h * HOUR);
  }
  return nyOffsets.get(h)!;
};
const local = (market: Market, ms: number) => {
  const t = ms + offsetAt(market, ms);
  return { day: new Date(t).toISOString().slice(0, 10), min: (t % DAY) / MIN };
};
const clock = (ms: number, n = 8) => new Date(ms + 9 * HOUR).toISOString().slice(11, 11 + n);
const mondayOf = (day: string): string => {
  let ms = Date.parse(`${day}T00:00:00Z`);
  while (new Date(ms).getUTCDay() !== 1) ms -= DAY;
  return new Date(ms).toISOString().slice(0, 10);
};
const nameOf = (day: string, iv: string) => (iv === "1week" ? mondayOf(day) : iv === "1month" ? `${day.slice(0, 8)}01` : day);

interface Raw { price: number; at: number; rows: { day: string; min: number; v: (number | null)[] }[] }
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
// (which of Yahoo's answers a chart is made of: a Tokyo share's days, and any share's weeks and months, of all its days)
const urlOf = (market: Market, iv: string): RegExp =>
  STEP[iv] ? new RegExp(`interval=${iv === "1h" ? "60m" : iv.replace("in", "")}&range=`) : iv === "1day" && market === "us" ? /interval=1d&range=10y/ : /interval=1d&period1=/;
const rawOf = async (market: Market, url: RegExp): Promise<Raw | null> => {
  for (const [u, p] of here.getStore()!.got) {
    if (!url.test(u)) continue;
    const a = await p.catch(() => null);
    if (a?.status !== 200) continue;
    let body: { chart?: { result?: Rec[] } } | null = null;
    try { body = JSON.parse(a.text); } catch { continue; } // (a page instead of an answer)
    const r = body?.chart?.result?.[0];
    const meta = r?.meta as Rec | undefined;
    const q = (r?.indicators as { quote?: Rec[] } | undefined)?.quote?.[0];
    const [price, at] = [num(meta?.regularMarketPrice), num(meta?.regularMarketTime)];
    if (!q || price === null || at === null) continue;
    const rows = ((r?.timestamp as unknown[] | undefined) ?? []).flatMap((t, i) => {
      const s = num(t);
      return s === null ? [] : [{ ...local(market, s * 1000), v: ["open", "high", "low", "close", "volume"].map((k) => num((q[k] as unknown[] | undefined)?.[i])) }];
    });
    return { price, at: at * 1000, rows };
  }
  return null;
};

// (Yahoo's rows that are bars: all but a point at the last price, which is no row of a bar's own)
const rowsOf = (raw: Raw, market: Market) => {
  const [p, at] = [raw.rows[raw.rows.length - 1], local(market, raw.at)];
  const point = p && p.v[4] === 0 && p.v[1] === p.v[2] && p.day === at.day && p.min === at.min;
  return (point ? raw.rows.slice(0, -1) : raw.rows).filter((x) => x.v.slice(0, 4).every((y) => y !== null));
};

// ---- what is looked for in an answer ----------------------------------------------------------------------------------------------
const placeOf = (i: number, n: number) => (i === n - 1 ? "the newest" : i === n - 2 ? "the one before" : i < 2 ? "the oldest" : "one between");
// how the draft's bars differ from the released ones'
const between = (a: Read, b: Read): string[] => {
  const [x, y] = [a, b].map(({ ask_at: _, ...r }) => r as Rec);
  const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k]));
  if (keys.length === 0) return [];
  const [A, B] = [a, b].map((r) => new Map(r.candles.map((c) => [c.datetime, c])));
  const from = [a.candles[0]?.datetime ?? "", b.candles[0]?.datetime ?? ""].sort()[1];
  const out = new Set<string>();
  a.candles.forEach((c, i) => { if (c.datetime >= from && !B.has(c.datetime)) out.add(`gone: ${placeOf(i, a.candles.length)}`); });
  b.candles.forEach((c, i) => {
    if (c.datetime < from) return;
    const was = A.get(c.datetime);
    const where = placeOf(i, b.candles.length);
    if (!was) out.add(`come: ${where}`);
    else {
      const f = (["open", "high", "low", "close", "volume"] as const).filter((k) => was[k] !== c[k]);
      if (f.length) out.add(`${f.join("+")} of ${where}`);
    }
  });
  const over = (r: Read) => r.candles.length - (r.forming_open === null ? 0 : 1);
  if (Math.abs(over(a) - over(b)) > 1) out.add("another number of bars over");
  if (a.forming_open !== b.forming_open) out.add("the newest over in one, forming in the other");
  else if (out.size === 0) out.add(`the same bars, but ${keys.join("+")}`);
  return [...out];
};
// a New York read with its newest bar on its own time: the released one gives one without a row of its own its price's second. What
// differs besides is told of
const named = (r: Read, iv: string): Read => {
  const at = (ms: number) => ms - ((ms - HOUR / 2) % (STEP[iv] * MIN));
  const candles = r.candles.map((c, i) => (i < r.candles.length - 1 ? c : { ...c, datetime: new Date(at(msOf(c.datetime))).toISOString().slice(0, 19).replace("T", " ") }));
  return { ...r, candles, forming_open: r.forming_open === null ? null : new Date(at(Date.parse(r.forming_open))).toISOString() };
};
// the minute of the day a Tokyo bar's last price is made in (from 15:25 on only the closing auction's is)
const lastMinute = (min: number, step: number) => (min + step <= 690 ? min + step : min + step <= 750 ? 690 : min + step >= 925 ? 930 : min + step);
// New York's closing price: waited for so many minutes, and asked for so many after the close by a bar that goes on till later
const [CLOSING, LOOKS] = [21, [1, 5, 16, 21]];
const outside = (c: Bar) => !(c.low > 0 && c.low <= Math.min(c.open, c.close) && c.high >= Math.max(c.open, c.close));
// (`want`: the days, weeks or months counted here)
const faults = (r: Read, market: Market, iv: string, raw: Raw | null, nowMs: number, want: Bar[] | null): string[] => {
  const out = new Set<string>();
  const step = STEP[iv];
  const us = market === "us";
  const [open, close] = HOURS[market];
  const forming = r.forming_open === null ? NaN : Date.parse(r.forming_open);
  const rows = raw && step ? rowsOf(raw, market) : [];
  // (an answer of New York's may name its last price before its rows have it: a bar over by the clock is held then)
  const ahead = us && raw !== null && Math.abs((raw.rows.filter((x) => x.v[3] !== null).pop()?.v[3] ?? raw.price) - raw.price) > 0.6 * 10 ** -r.decimals;
  let due = 0; // when the newest bar's last price is due, if it is forming
  r.candles.forEach((c, i) => {
    if (i > 0 && c.datetime <= r.candles[i - 1].datetime) out.add("not in order");
    if (outside(c)) out.add(`a price outside its high and low${want?.some((w) => w.datetime === c.datetime && outside(w)) ? ", as Yahoo's days have it" : ""}`);
    const l = local(market, msOf(c.datetime));
    if (!step) {
      if (nameOf(c.datetime, iv) !== c.datetime || (iv === "1day" && new Date(msOf(c.datetime)).getUTCDay() % 6 === 0)) out.add(`not named as a ${iv.slice(1)}`);
      return;
    }
    if ((l.min - open) % step !== 0) out.add(`off its times: ${placeOf(i, r.candles.length)}`);
    const lunch = market === "jp" && l.min >= 690 && l.min < 750 && !(l.min === (step === 60 ? 720 : 690));
    if (l.min < open || l.min >= close || lunch) out.add(`outside the hours: ${placeOf(i, r.candles.length)}`);
    if (!raw || i < r.candles.length - 3) return;
    const start = open + Math.floor((l.min - open) / step) * step;
    // (New York's prices come at once: a minute is waited for one from after the bar, twenty-one for the closing price)
    const last = us ? Math.min(start + step, close) : lastMinute(start, step);
    const day = msOf(l.day) - offsetAt(market, msOf(c.datetime));
    // (New York's own row of one price, without a volume yet, is taken for a point: but the bar has what a row has once the last price is another one)
    const row = rows.some((x) => x.day === l.day && x.min === start && !(x.v[4] === 0 && x.v[1] === x.v[2] && c.high === c.low));
    let wait = last + (us ? (last === close ? CLOSING : 1) : row ? 35 : 60);
    if (!us && ((wait >= 690 && wait < 710) || (wait >= 930 && wait < 950))) wait = wait < 750 ? 710 : 950;
    const over = msOf(c.datetime) !== forming;
    if (over && raw.at < day + last * MIN && nowMs < day + wait * MIN) out.add("called over before its prices were in");
    // (at New York's close an answer can name the closing price before its rows have it)
    const short = us && last === close && raw.at >= day + close * MIN && Math.abs(c.close - raw.price) > 0.6 * 10 ** -r.decimals;
    if (short && over && nowMs < day + wait * MIN) out.add("called over without the closing price");
    if (us && over && nowMs < day + (start + step) * MIN) out.add("called over before its own end"); // (an hour's last one at half past four)
    // (and a price of the first minute after it may be another one than the closing auction's)
    if (us && last === close && over && nowMs < day + (close + 1) * MIN) out.add("called over in the first minute after the close");
    if (!short && !ahead && !over && raw.at >= day + last * MIN && nowMs >= day + Math.max(start + step, us && last === close ? close + 1 : 0) * MIN && row) out.add("not over though its prices are in");
    if (!over && nowMs >= day + Math.max(wait, start + step) * MIN) out.add("forming still, its wait being over");
    // (New York's: a price alone has neither its bar's open nor its high and low, and serves for the first seconds, or where no row comes)
    if (us && !over && !row && nowMs >= day + start * MIN + 15_000 && nowMs < Math.min(raw.at + 3 * MIN, day + (start + step + 1) * MIN)) out.add("a price alone given for its newest bar");
    if (!over) due = day + (us ? start + (row ? step : 0) : Math.max(last + 16, start + step)) * MIN;
  });
  // (a New York bar held, made of a point alone or left out is asked for within the minute, and for the closing price's minutes
  // the day's last one, over or not)
  const [made, clockNow] = [raw && local(market, raw.at), local(market, nowMs)];
  if (us && step && !due && made?.day === clockNow.day && clockNow.min < close + CLOSING) due = nowMs;
  if (due > 0 && Date.parse(r.ask_at ?? (us ? r.next_close as string : "")) > Math.max(nowMs, due) + (us ? 1 : 2) * MIN) out.add("asks again late for its newest bar");
  // (an hour's last bar goes on till half past four, a day's till midnight; read before the close it says when to ask as well)
  const look = LOOKS.find((m) => close + m > clockNow.min);
  if (us && made?.day === clockNow.day && look !== undefined && !(step && step < 60)) {
    if (!(Date.parse(r.ask_at ?? (r.next_close as string)) <= nowMs + (close + look - clockNow.min) * MIN)) out.add("asks late for the closing price");
  }
  // (over a weekend not till Monday; a week or a month is over with its last day)
  const most = nowMs + (us ? (step ? 31 / 1440 : 5) : iv === "1week" ? 9 : iv === "1month" ? 33 : 5) * DAY;
  if (r.ask_at !== undefined && !(Date.parse(r.ask_at) > nowMs && Date.parse(r.ask_at) <= most)) out.add("asks again at no good time");
  return [...out];
};
// is the newest bar the one Yahoo's last price is in, and is that its close?
const newest = (r: Read, market: Market, iv: string, raw: Raw): string => {
  const c = r.candles[r.candles.length - 1];
  if (!c) return "is not there: no bar at all";
  const step = STEP[iv];
  const [open, close] = HOURS[market];
  const made = local(market, raw.at);
  const own = step ? local(market, msOf(c.datetime)) : { day: c.datetime, min: 0 };
  const slot = (m: number) => open + Math.floor((m - open) / step) * step;
  // (a closing price is the day's last bar's. New York's may come before that bar has a row, and goes into none till a minute later)
  const at = market === "us" ? Math.min(made.min, close - 1) : made.min;
  let side = 0;
  if (!step) side = Math.sign(msOf(own.day) - msOf(nameOf(made.day, iv)));
  else if (own.day !== made.day) side = own.day < made.day ? -1 : 1;
  else side = at >= close ? (own.min >= close ? 1 : 0) : Math.sign(slot(own.min) - slot(at));
  // (the first minute or so of a bar: Yahoo has no row of it yet, only a point at the last price. The screen makes the bar from the
  // prices till then; the bar before it closes as Yahoo's row of it does)
  const row = (day: string, m: number) => rowsOf(raw, market).filter((x) => x.day === day && slot(x.min) === slot(m)).pop();
  if (side < 0 && step && !row(made.day, at)) {
    const mine = row(own.day, own.min);
    return `is of before it, Yahoo having no row there yet${mine && Math.abs(mine.v[3]! - c.close) > 0.6 * 10 ** -r.decimals ? ", and closes at another price than its own row" : ""}`;
  }
  if (side !== 0) return side < 0 ? "is of before it" : "is of after it";
  return Math.abs(c.close - raw.price) <= 0.6 * 10 ** -r.decimals ? "closes at it" : "closes at another price";
};
// has it a bar for each of Yahoo's rows, from its first one on?
const lacks = (r: Read, market: Market, iv: string, raw: Raw): string[] => {
  const [open, close] = HOURS[market];
  const name = (x: { day: string; min: number }) => `${x.day} ${open + Math.floor((x.min - open) / STEP[iv]) * STEP[iv]}`;
  const has = r.candles.map((c) => name(local(market, msOf(c.datetime))));
  // (New York's newest of one price and without a volume is a point to the function)
  const rows = rowsOf(raw, market).filter((x) => x.min >= open && x.min < close);
  const tail = rows[rows.length - 1];
  const all = [...new Set((market === "us" && tail?.v[4] === 0 && tail.v[1] === tail.v[2] ? rows.slice(0, -1) : rows).map(name))];
  const first = Math.max(0, all.indexOf(has[0] ?? ""));
  return [...new Set(all.flatMap((n, i) => (i >= first && !has.includes(n) ? [`lacks a bar Yahoo has a row of: ${placeOf(i, all.length)}`] : [])))];
};
// Yahoo's days made into days, weeks or months, counted another way than the function does: null where the newest day has no row
// with its first three prices
const made = (raw: Raw, market: Market, iv: string, nowMs: number): Bar[] | null => {
  const last = local(market, raw.at).day;
  const days = new Map<string, (number | null)[]>();
  for (const { day, v } of raw.rows) {
    const had = days.get(day);
    if (day !== last || !had) days.set(day, v);
    else days.set(day, [had[0] ?? v[0], ...[1, 2].map((k) => { const p = [had[k], v[k]].filter((x): x is number => x !== null); return p.length ? (k === 1 ? Math.max(...p) : Math.min(...p)) : null; }), v[3] ?? had[3], had[4] === null ? v[4] : Math.max(had[4], v[4] ?? 0)]);
  }
  const n = days.get(last);
  if (!n || n.slice(0, 3).some((x) => x === null)) return null;
  // (as the function does: on the day itself a Tokyo share's row may be behind the last price, and closes at it; New York's stands as
  // it came. A row without its close closes at the last price, where that is of the row's own size: a day left without is passed over)
  const fits = raw.price >= 0.99 * n[2]! && raw.price <= 1.01 * n[1]!;
  const c = market === "jp" && local(market, nowMs).day === last ? raw.price : n[3] ?? (fits ? raw.price : null);
  if (c !== null && (market === "jp" || n[3] === null)) days.set(last, [n[0], Math.max(n[1]!, c), Math.min(n[2]!, c), c, n[4]]);
  const names = new Map<string, (number | null)[][]>();
  for (const day of [...days.keys()].sort()) {
    const v = days.get(day)!;
    if (v.slice(0, 4).some((x) => x === null) || v[3]! <= 0 || v[2]! <= 0 || v[1]! < v[2]!) continue; // (as the function's reader does)
    const k = nameOf(day, iv);
    names.set(k, [...(names.get(k) ?? []), v]);
  }
  return [...names].map(([datetime, v]) => {
    const sum = v.some((x) => x[4] === null) ? undefined : v.reduce((s, x) => s + x[4]!, 0);
    return { datetime, open: v[0][0]!, high: Math.max(...v.map((x) => x[1]!)), low: Math.min(...v.map((x) => x[2]!)), close: v[v.length - 1][3]!, ...(sum === undefined ? {} : { volume: sum }) };
  });
};
const unlike = (r: Read, want: Bar[]): string[] => {
  const out = new Set<string>();
  const n = r.candles.length;
  if (n !== Math.min(want.length, 120 + (r.forming_open === null ? 0 : 1))) out.add("how many bars");
  r.candles.forEach((c, i) => {
    const w = want[want.length - n + i];
    if (!w || w.datetime !== c.datetime) return out.add(`the date of ${placeOf(i, n)}`);
    const f = (["open", "high", "low", "close"] as const).filter((k) => Math.abs(w[k] - c[k]) > 0.6 * 10 ** -r.decimals) as string[];
    if (w.volume !== c.volume) f.push("volume");
    if (f.length) out.add(`${f.join("+")} of ${placeOf(i, n)}`);
  });
  return [...out];
};
// the bars before the chart's own come in another answer: do they end as the chart's do?
const joins = (r: Read, history: Bar[]): boolean => {
  const over = r.candles.filter((c) => msOf(c.datetime) !== (r.forming_open === null ? NaN : Date.parse(r.forming_open))).slice(-60);
  const tail = history.slice(-over.length);
  return over.length === 0 ? history.length === 0 : over.every((c, i) => tail[i] && (["datetime", "open", "high", "low", "close"] as const).every((k) => tail[i][k] === c[k]));
};

// ---- the count --------------------------------------------------------------------------------------------------------------------
type Counts = Map<string, Map<string, number>>;
const note = (into: Counts[], group: string, what: string, n = 1) => {
  for (const c of into) {
    const g = c.get(group) ?? new Map<string, number>();
    g.set(what, (g.get(what) ?? 0) + n);
    c.set(group, g);
  }
};
const list = (g: Map<string, number> | undefined, start: string) =>
  [...(g ?? [])].filter(([k]) => k.startsWith(start)).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k.slice(start.length)} ${n}`).join(", ");
const middle = (v: number[], q = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(q * v.length))];
const waits = new Map<string, number[]>(); // when the draft says to ask again, in seconds from then
const ages = new Map<Market, number[]>(); // how old Yahoo's last prices are, in minutes: this look's
const took = new Map<string, number[]>(); // how long a chart's bars took the function that asked Yahoo for them
const table = (c: Counts) => {
  for (const market of ["jp", "us"]) for (const iv of IVS) {
    const g = c.get(`${market} ${iv}`);
    if (!g) continue;
    const bad = (["released", "draft"] as const).map((w) => list(g, `${w}! `) || "none");
    console.log(`  ${market === "jp" ? "Tokyo   " : "New York"} ${iv.padEnd(6)} ${String(g.get("read") ?? 0).padStart(4)}: the very same ${g.get("same") ?? 0}${list(g, "~ ") ? `; else ${list(g, "~ ")}` : ""}`);
    console.log(`      the newest bar, of Yahoo's last price: draft ${list(g, "draft> ") || "-"}; released ${list(g, "released> ") || "-"}`);
    if (g.get("draft= ") || g.get("released= ")) console.log(`      bars over at the look before, and the same since: draft ${g.get("draft= ") ?? 0}; released ${g.get("released= ") ?? 0}`);
    if (bad[0] !== "none" || bad[1] !== "none") console.log(`      amiss: draft ${bad[1]}; released ${bad[0]}`);
    if (!STEP[iv]) console.log(`      against Yahoo's days counted here: the same in ${g.get("days") ?? 0}${list(g, "days~ ") ? `; else ${list(g, "days~ ")}` : ""}${g.get("days?") ? `; not to be told in ${g.get("days?")}` : ""}`);
  }
  for (const k of ["others", "pairs"]) {
    const g = c.get(k);
    if (g) console.log(`  ${k === "others" ? "histories, Dow readings, prices" : "two pairs' charts, histories, Dow readings, prices"}: ${list(g, "")}`);
  }
};

const LISTED: Record<Market, string[]> = {
  jp: ["7203.T", "6758.T", "7974.T", "9984.T", "8306.T", "7267.T", "4063.T", "9432.T", "6861.T", "8035.T"],
  us: ["AAPL", "MSFT", "NVDA", "TSLA", "META", "KO", "PFE", "KSS", "WEN", "BJRI", "JPM", "XOM", "CAKE", "SNAP", "AMZN"],
};
const dice = (seed: number) => () => { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(1230);
const drawn = [...new Set(Array.from({ length: most * 6 }, () => `${1700 + Math.floor(roll() * 8300)}.T`))].filter((s) => !LISTED.jp.includes(s));
let shares: { symbol: string; market: Market }[] | null = null;

const total: Counts = new Map();
const told = new Map<string, Map<string, number[]>>(); // each chart's newest bars called over, as they were at the look before (of the same day of trading: the closing price goes out of a day's last bar with the next day's first price)
const days = new Map<string, Map<string, (number | null)[]>>(); // and each share's newest days, as Yahoo's own rows were then
const rowsOfDay = (raw: Raw) => new Map(raw.rows.slice(-5).map((x) => [x.day, x.v] as const));
const one = async (symbol: string, market: Market, order: Which[], into: Counts[]): Promise<"told" | "none" | "refused"> =>
  await here.run({ now: now(), got: new Map() }, async () => {
    const nowMs = here.getStore()!.now;
    const reads = new Map<string, Read>();
    for (const iv of IVS) {
      const group = `${market} ${iv}`;
      const got = {} as Record<Which, Read | null>;
      for (const which of order) {
        const t = performance.now();
        const { status, out } = await post(which, { action: "bars", pair: symbol, interval: iv });
        if (which === order[0]) took.set(`${iv} ${which}`, [...(took.get(`${iv} ${which}`) ?? []), performance.now() - t]);
        got[which] = status === 200 && out.ok === true ? (out.read as Read) : null;
      }
      if (!got.released || !got.draft) {
        // (in the first look: a share Yahoo has nothing of, another is drawn; or one refused, asked for again)
        if (iv === IVS[0] && !got.released && !got.draft && shares === null) {
          const answers = await Promise.all([...here.getStore()!.got.values()].map((p) => p.catch(() => null)));
          return answers.some((x) => x?.status === 404 || x?.status === 200) ? "none" : "refused";
        }
        note(into, group, !got.released && !got.draft ? "~ no answer from either" : `~ no answer from the ${got.draft ? "released one" : "draft"}`);
        continue;
      }
      note(into, group, "read");
      const raw = await rawOf(market, urlOf(market, iv));
      if (raw && iv === IVS[0]) ages.set(market, [...(ages.get(market) ?? []), (nowMs - raw.at) / MIN]);
      const d = between(market === "us" && STEP[iv] ? named(got.released, iv) : got.released, got.draft);
      if (d.length === 0) note(into, group, "same");
      else note(into, group, `~ ${d.sort().join(" & ")}:`);
      const want = !STEP[iv] && raw ? made(raw, market, iv, nowMs) : null;
      if (iv === "1day" && raw) {
        const bad = raw.rows.filter(({ v: [open, high, low, close] }) => open !== null && high !== null && low !== null && close !== null && outside({ datetime: "", open, high, low, close })).length;
        if (bad) { note(into, "others", "shares with such days in Yahoo's answer (a price outside the day's high and low):"); note(into, "others", "such days:", bad); }
      }
      for (const which of order) {
        const r = got[which]!;
        reads.set(`${which} ${iv}`, r);
        const end = raw ? newest(r, market, iv, raw) : "not to be told, Yahoo's answer being another";
        note(into, group, `${which}> ${end}`);
        if (end.endsWith("than its own row")) note(into, group, `${which}! the newest bar closes at another price than its own row:`);
        if (raw && STEP[iv]) for (const f of lacks(r, market, iv, raw)) note(into, group, `${which}! ${f}:`);
        if (raw && (STEP[iv] || iv === "1day")) {
          const over = r.candles.filter((c) => r.forming_open === null || msOf(c.datetime) !== Date.parse(r.forming_open)).map((c): [string, number[]] => [c.datetime, [c.open, c.high, c.low, c.close]]);
          const { day, min } = local(market, raw.at);
          const key = `${which} ${symbol} ${iv} ${STEP[iv] ? day : ""}`;
          const was = told.get(key);
          if (r.candles.some((c) => was?.has(c.datetime) && !over.some(([k]) => k === c.datetime))) note(into, group, `${which}! over at the look before, and forming again:`);
          for (const [k, v] of over) {
            const old = was?.get(k);
            if (!old) continue;
            const f = ["open", "high", "low", "close"].filter((_, j) => old[j] !== v[j]);
            const shut = STEP[iv] && old[3] !== v[3] && min >= HOURS[market][1] && k === over[over.length - 1][0] && Math.abs(v[3] - raw.price) <= 0.6 * 10 ** -r.decimals;
            // (a day: which price, by how much, and is it another in Yahoo's own row of it too?)
            const most = Math.max(...[0, 1, 2, 3].map((j) => Math.abs(v[j] / old[j] - 1)));
            const [a, b] = [days.get(symbol)?.get(k), rowsOfDay(raw).get(k)];
            const yahoo = f.map((x) => ["open", "high", "low", "close"].indexOf(x)).map((j) => (a?.[j] == null ? "had none" : b?.[j] == null ? "has none now" : a[j] === b[j] ? "the same" : "another too"));
            const what = STEP[iv] ? f.join("+") : `${f.join("+")} (by ${most < 0.0005 ? "less than 0.05%" : most < 0.002 ? "0.05 to 0.2%" : "more than 0.2%"}; Yahoo's own row ${[...new Set(yahoo)].join(" and ")})`;
            note(into, group, f.length ? `${which}! over at the look before, and since then ${shut ? "the closing price in it" : `another ${what}`}:` : `${which}= `);
          }
          told.set(key, new Map(over.slice(-3)));
        }
        for (const f of faults(r, market, iv, raw, nowMs, want)) note(into, group, `${which}! ${f}:`);
      }
      if (raw && iv === "1day") days.set(symbol, rowsOfDay(raw));
      if (!STEP[iv]) {
        if (!want) note(into, group, "days?");
        else {
          const u = unlike(got.draft, want);
          if (u.length === 0) note(into, group, "days");
          else note(into, group, `days~ ${u.sort().join(" & ")}:`);
        }
      }
      if (market === "jp" && got.draft.ask_at === undefined) note(into, group, "draft! does not say when to ask again:");
      if (got.draft.ask_at) waits.set(`${market} ${iv}`, [...(waits.get(`${market} ${iv}`) ?? []), (Date.parse(got.draft.ask_at) - nowMs) / 1000]);
    }
    // the rest of what the app asks of a share
    const same = (a: Rec, b: Rec) => JSON.stringify({ ...a, version: 0 }) === JSON.stringify({ ...b, version: 0 });
    for (const iv of IVS) for (const deep of [false, true]) {
      const h = {} as Record<Which, Rec>;
      for (const which of order) h[which] = (await post(which, { action: "history", pair: symbol, interval: iv, deep })).out;
      const bars = (x: Rec) => (x.history as { candles?: Bar[] } | undefined)?.candles;
      if (!bars(h.draft) || !bars(h.released)) { note(into, "others", `no history from ${bars(h.draft) ? "the released one" : bars(h.released) ? "the draft" : "either"} (${market} ${iv}):`); continue; }
      const r = reads.get(`draft ${iv}`);
      if (r && !joins(r, bars(h.draft)!)) note(into, "others", `a history of the draft's that does not end as its chart does (${market} ${iv}):`);
      const ny = market === "us" && STEP[iv] > 0;
      if (ny && same(h.released, h.draft)) { note(into, "others", "New York's histories to an hour, the very same:"); continue; }
      // Tokyo's, New York's to an hour, and both markets' days, weeks and months: but for its newest three bars, the draft's is the released one's, and one
      // of weeks or months what Yahoo's days make
      const span = iv === "1week" || iv === "1month";
      const raw = span ? await rawOf(market, urlOf(market, iv)) : null;
      const all = span ? raw && made(raw, market, iv, nowMs) : bars(h.released)!;
      const mine = bars(h.draft)!;
      const near = 0.6 * 10 ** -Number((h.draft.history as Rec).decimals);
      const end = all ? all.findIndex((c) => c.datetime === mine[mine.length - 4]?.datetime) + 1 : 0;
      const old = mine.slice(0, -3);
      const as = (all ?? []).slice(Math.max(0, end - old.length), end);
      const alike = (c: Bar, w?: Bar) => w !== undefined && c.datetime === w.datetime && (["open", "high", "low", "close"] as const).every((k) => Math.abs(c[k] - w[k]) <= near);
      const least = Math.min((all ?? []).length, deep ? 1400 : 800) - 3;
      note(into, "others", !all ? "a history not to be told:" : mine.length >= least && as.length >= old.length - 2 && old.slice(-as.length || undefined).every((c, i) => alike(c, as[i])) ? ny ? "New York's histories to an hour, the same but for the newest bars:" : "Tokyo's histories, and the days', weeks' and months', as they should be:" : `the draft's history not as it should be (${market} ${iv}):`);
    }
    const [dows, ticks] = [{}, {}] as Record<Which, Rec>[];
    for (const which of order) {
      dows[which] = (await post(which, { action: "dow", pair: symbol })).out;
      ticks[which] = (await post(which, { action: "ticker", pair: symbol })).out;
    }
    const tfs = dows.draft.dow as Rec[] | undefined;
    note(into, "others", !Array.isArray(tfs) || tfs.length === 0 || tfs.some((x) => x.error) ? `a Dow reading without an answer (${market}):` : `Dow readings (${market}), ${same(dows.released, dows.draft) ? "the very same" : "other"}:`);
    // (each function gives the price of the answer it read last, the released one's of its months: both must be of some answer)
    const tick = (which: Which) => (ticks[which].ticks as Record<string, { mid?: number; time?: string }> | undefined)?.[symbol];
    const [a, b] = [tick("released"), tick("draft")];
    // ... and five seconds on, when each has to ask for it
    await here.run({ now: nowMs + 5_000, got: new Map() }, async () => {
      const later = {} as Record<Which, string | undefined>;
      for (const which of order) later[which] = JSON.stringify(((await post(which, { action: "ticker", pair: symbol })).out.ticks as Rec | undefined)?.[symbol]);
      note(into, "others", !later.released || !later.draft ? "a price asked for alone without an answer:" : later.released === later.draft ? "prices asked for alone, the same:" : "prices asked for alone, not the same:");
    });
    const prices = await Promise.all([...here.getStore()!.got.keys()].map((u) => rawOf(market, new RegExp(u.replace(/[^\w]/g, "\\$&")))));
    const known = (x: typeof a) => prices.some((r) => r && r.price === x?.mid && new Date(r.at).toISOString() === x?.time);
    note(into, "others", !a || !b ? "a price without an answer:" : !known(a) || !known(b) ? "a price that is none of Yahoo's:" : JSON.stringify(a) === JSON.stringify(b) ? "prices, the same:" : "prices, each of another answer:");
    return "told";
  });

// two pairs, on GMO's answers: what the draft has nothing to do with
const pairs = async (order: Which[], into: Counts[]) => {
  await new Promise((f) => setTimeout(f, 3_000)); // (each function keeps the pairs' prices two seconds)
  for (const pair of ["USD/JPY", "EUR/JPY"]) {
    const asks: Rec[] = [
      ...["1min", "2min", "3min", "4min", "5min", "10min", "15min", "30min", "1h", "2h", "4h", "8h", "1day", "1week", "1month"].flatMap((interval) => [{ action: "bars", pair, interval }, { action: "history", pair, interval }]),
      { action: "dow", pair }, { action: "ticker", pair },
    ];
    for (const body of asks) await here.run({ now: now(), got: new Map() }, async () => {
      const got = {} as Record<Which, { status: number; out: Rec }>;
      // (the first one asked has to wait for GMO, the other finds its answers here: again, should its time run out)
      for (let k = 0; k < 3 && !(got.released?.status === 200 && got.draft?.status === 200); k++) for (const which of order) got[which] = await post(which, body);
      const [a, b] = [got.released, got.draft].map((g) => JSON.stringify({ ...g.out, version: 0, status: g.status }));
      note(into, "pairs", a !== b ? `not the same (${body.action}${body.interval ? ` ${body.interval}` : ""}):` : got.draft.status === 200 ? "the very same:" : "no answer from either:");
    });
  }
};

let looks = 0;
for (const [n, when] of times.entries()) {
  if (when < now() - 30_000) { console.log(`==== ${clock(when)} in Japan: left out, it was ${clock(now())} already`); continue; }
  if (when > until) { console.log(`==== from ${clock(when)} in Japan on: left to the next run`); break; }
  await new Promise((f) => setTimeout(f, Math.max(0, when - now())));
  const began = now();
  [asked, refused] = [0, 0];
  complaints.clear();
  ages.clear();
  const look: Counts = new Map();
  const into = [look];
  const found: { symbol: string; market: Market }[] = [];
  const queue: { symbol: string; market: Market }[] = shares ?? [
    // (New York's first: how many seconds after a bar's end they are asked for matters)
    ...LISTED.us.slice(0, most).map((symbol) => ({ symbol, market: "us" as const })), ...LISTED.jp.slice(0, most).map((symbol) => ({ symbol, market: "jp" as const })),
    ...drawn.map((symbol) => ({ symbol, market: "jp" as const })),
  ];
  const wanted = shares?.length ?? 3 * Math.min(most, 10);
  const left = queue.map((s, i) => ({ s, i, tries: 0 }));
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let x = left.shift(); x !== undefined && found.length < wanted; x = left.shift()) {
      const { s, i, tries } = x;
      const order: Which[] = (i + looks) % 2 ? ["released", "draft"] : ["draft", "released"];
      const said = await one(s.symbol, s.market, order, into).catch((e) => { note(into, "others", `an error (${e instanceof Error ? e.name : "?"}):`); return "told"; });
      if (said === "told") found.push(s);
      else if (said === "refused" && tries < 3) {
        left.splice(Math.min(left.length, 5), 0, { s, i, tries: tries + 1 });
        await new Promise((f) => setTimeout(f, 3_000));
      }
    }
  }));
  const count = (m: Market) => found.filter((s) => s.market === m).length;
  // (with a few shares only a count would be a share's own result: not told, and drawn again at the next look)
  const few = (["jp", "us"] as const).some((m) => count(m) < Math.min(5, most));
  if (!few) shares ??= found;
  looks++;
  const ny = local("us", began);
  console.log(`==== ${clock(began)} in Japan, ${String(Math.floor(ny.min / 60)).padStart(2, "0")}:${String(Math.floor(ny.min % 60)).padStart(2, "0")} in New York (look ${n + 1} of ${times.length}): ${count("jp")} shares of Tokyo, ${count("us")} of New York; ${asked} answers asked for, ${refused} refused; done by ${clock(now())}`);
  if (few) { console.log("  too few shares of a market answered: nothing told of this look"); continue; }
  console.log(`  Yahoo's last prices, in minutes before that (least, middle, most): ${[...ages].map(([m, v]) => `${m === "jp" ? "Tokyo" : "New York"} ${[0, 0.5, 1].map((q) => middle(v, q).toFixed(1)).join(" ")}`).join("; ")}${complaints.size ? `; in the functions' logs: ${[...complaints].map(([k, v]) => `${k} ${v}`).join(", ")}` : ""}`);
  table(look);
  for (const [g, m] of look) for (const [k, v] of m) note([total], g, k, v);
}
// (some minutes long: at the end, not between the looks)
if (shares) await pairs(["draft", "released"], [total]).catch((e) => note([total], "pairs", `an error (${e instanceof Error ? e.name : "?"}):`));
console.log(`==== all ${looks} looks together`);
table(total);
for (const m of ["jp", "us"]) if ([...waits.keys()].some((k) => k.startsWith(m))) console.log(`  the draft asks again for a ${m === "jp" ? "Tokyo" : "New York"} share's bars, in seconds (least, middle, most): ${IVS.filter((iv) => waits.has(`${m} ${iv}`)).map((iv) => `${iv} ${[0, 0.5, 1].map((q) => Math.round(middle(waits.get(`${m} ${iv}`)!, q))).join(" ")}`).join("; ")}`);
console.log(`  a chart's bars took the function that asked Yahoo for them, in milliseconds (middle, 90th of 100): ${IVS.map((iv) => `${iv} ${(["released", "draft"] as const).map((w) => { const v = took.get(`${iv} ${w}`) ?? []; return `${w} ${v.length ? `${Math.round(middle(v))} ${Math.round(middle(v, 0.9))}` : "-"}`; }).join(", ")}`).join("; ")}`);
console.log(`  Yahoo's and GMO's answers, in milliseconds (middle, 90th of 100) and kilobytes (middle): ${[...cost].map(([k, v]) => `${k} ${Math.round(middle(v.ms))} ${Math.round(middle(v.ms, 0.9))} ${Math.round(middle(v.kb))}`).join("; ")}`);
