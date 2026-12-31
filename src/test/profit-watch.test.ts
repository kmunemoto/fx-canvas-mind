import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { levelOf, moveOf, parseSwissquote, pnlYen, positionKey, renderProfitMail, STEP_YEN, stepOf } from "../../supabase/functions/profit-watch/logic.ts";
import { b64u, generateVapidKeys, type VapidKeys } from "../../supabase/functions/_shared/web-push.ts";

// The mails of the open positions' profit in steps of 5,000 yen (the owner, 2026-12-24: 「利益をやっぱり5000円刻みで
// メールで報告するようにして。」; docs/OPERATIONS.md 8.170). The first part tries the rule alone, the second runs the
// REAL supabase/functions/profit-watch/index.ts, minute by minute, over a fake database, fake prices and a fake mail
// service. Every price, position and address here is made up.
// v4 (the owner, 2026-12-31: 「duetからmuseみたいな感じでプッシュ通知ほしい、利益の通知」→「作って」): the same steps also go
// as a push notification to the devices turned on in Settings, before the mail; a push that fails never stops the mail.

type Row = Record<string, unknown>;
type Handler = (req: Request) => Promise<Response>;

const SB = "https://db.example.test";
const INDEX = "../../supabase/functions/profit-watch/index.ts";
const T0 = Date.parse("2026-12-24T03:00:00Z");
const MIN = 60_000;
const OWNER = "user-owner";

describe("the rule: a mail for every 5,000 yen", () => {
  it("counts the steps in whole yen, as the mail shows them", () => {
    expect(STEP_YEN).toBe(5000);
    for (const [pnl, step] of [[-1, -1], [-0.4, 0], [0, 0], [4999, 0], [4999.4, 0], [4999.9999999997, 1], [5000, 1], [9999, 1], [10000, 2], [14999, 2], [15000, 3], [103_000, 20]] as const) {
      expect(stepOf(pnl), String(pnl)).toBe(step);
    }
  });
  it("mails a step reached, the highest one alone when several are passed at once", () => {
    expect(moveOf(0, 4999, 4999)).toEqual({ kind: "stay" });
    expect(moveOf(0, 5000, 5000)).toEqual({ kind: "mail", level: 1 });
    expect(moveOf(1, 9999, 9999)).toEqual({ kind: "stay" });
    expect(moveOf(1, 10000, 10000)).toEqual({ kind: "mail", level: 2 });
    expect(moveOf(0, 23_400, 23_400)).toEqual({ kind: "mail", level: 4 });
    expect(moveOf(4, 24_999, 24_999)).toEqual({ kind: "stay" });
  });
  it("lowers the level, without a mail, only when the profit is more than 5,000 yen under it, by the mid price too", () => {
    expect(moveOf(2, 5000, 5000)).toEqual({ kind: "stay" });
    expect(moveOf(2, 4999, 4999)).toEqual({ kind: "lower", level: 1 });
    expect(moveOf(2, 4999, 5200)).toEqual({ kind: "stay" });
    expect(moveOf(5, 6000, 6000)).toEqual({ kind: "lower", level: 2 });
    expect(moveOf(2, -30_000, -30_000)).toEqual({ kind: "lower", level: 0 });
    expect(moveOf(1, 0, 0)).toEqual({ kind: "stay" });
    expect(moveOf(1, -1, -1)).toEqual({ kind: "lower", level: 0 });
    expect(moveOf(0, -30_000, -30_000)).toEqual({ kind: "stay" });
  });
  it("reads the level from the amount of the open row, v1's 5,000 as the first step", () => {
    for (const [yen, level] of [[5000, 1], ["5000", 1], [10000, 2], [7000, 1], [3000, 0], [0, 0], [null, 0], ["x", 0]] as const) expect(levelOf(yen), String(yen)).toBe(level);
  });
  it("prices a BUY at the bid and a SELL at the ask", () => {
    const q = { bid: 150.0, ask: 150.02, mid: 150.01, ts: 0, source: "swissquote" };
    const b = pnlYen("BUY", 149.5, q, 10_000, 1, 1);
    expect([b.price, Math.round(b.pnl), Math.round(b.pnlMid)]).toEqual([150.0, 5000, 5100]);
    const s = pnlYen("SELL", 150.52, q, 10_000, 1, 1);
    expect([s.price, Math.round(s.pnl), Math.round(s.pnlMid)]).toEqual([150.02, 5000, 5100]);
    // a gold position of 2 lots, a dollar an ounce a lot, in yen
    const g = pnlYen("BUY", 4000, { bid: 4010, ask: 4010.6, mid: 4010.3, ts: 0, source: "swissquote" }, 2, 1, 150);
    expect(Math.round(g.pnl)).toBe(3000);
  });
  it("takes Swissquote's standard profile, else the first, and no broken price", () => {
    const body = (profiles: Row[]) => [{ topo: {}, spreadProfilePrices: profiles, ts: 5 }];
    expect(parseSwissquote(body([{ spreadProfile: "prime", bid: 1, ask: 2 }, { spreadProfile: "standard", bid: 3, ask: 4 }]))).toEqual({ bid: 3, ask: 4, mid: 3.5, ts: 5, source: "swissquote" });
    expect(parseSwissquote(body([{ spreadProfile: "prime", bid: 1, ask: 2 }]))?.bid).toBe(1);
    for (const bad of [null, {}, [], body([]), body([{ spreadProfile: "standard", bid: 0, ask: 4 }]), body([{ spreadProfile: "standard", bid: 5, ask: 4 }]), body([{ spreadProfile: "standard", bid: null, ask: 4 }])]) expect(parseSwissquote(bad)).toBeNull();
  });
  it("keeps v1's key of a position", () => {
    expect(positionKey({ broker: "rakuten_fx", pair: "EUR/JPY", direction: "SELL", entry_price: "160.500", opened_at: "2026-12-24T09:00:00+09:00", quantity: 10000 })).toBe("rakuten_fx|EUR/JPY|SELL|160.5|2026-12-24T00:00:00.000Z|10000");
  });
});

describe("the mail", () => {
  const fx = { broker: "rakuten_fx", symbol: "豪ドル/ドル", pair: "AUD/USD", direction: "SELL", quantity: 20000, entry_price: 0.66, opened_at: "2026-12-23T01:15:00Z" };
  it("says the step, the profit, the prices, what is told next and what is not", () => {
    const m = renderProfitMail({ position: fx, level: 2, pnl: 10_250.4, price: 0.6566, toYen: 150.1234, nowMs: T0, total: { pnl: -1200, without: 0 } });
    expect(m.subject).toBe("【含み益10,000円以上】豪ドル/ドル 売り20,000通貨 +10,250円");
    expect(m.text).toBe([
      "豪ドル/ドル 売り20,000通貨 の含み益が 10,000円 以上になりました（5,000円ごとのお知らせ）。",
      "",
      "含み益: +10,250円",
      "建値: 0.66（2026/12/23 10:15）",
      "今の値段: 0.6566（買いの値段 ask）",
      "円換算: USD/JPY 150.123",
      "時刻: 2026/12/24 12:00",
      "見張り中のポジション全体の含み損益: −1,200円",
      "",
      "さらに増えて 15,000円 に届いたら、またお知らせします。減ったときはお知らせしません。",
      "同じ金額をもう一度お知らせするのは、含み益がその金額から 5,000円 より多く減って、また届いたときだけです。",
      "",
      "ポジションの一覧は、1時間ごとに読み直しています。決済してから1時間ほどは、もう決済したポジションのお知らせが届くことがあります。",
      "値段は Swissquote の公開価格で計算しています。楽天証券の画面の評価損益とは少しずれることがあります。手数料・スワップは入っていません。",
      "",
      "FX Tactical Analyzer（含み益の見張り）",
    ].join("\n"));
  });
  it("leaves out what there is not (one position, a yen pair)", () => {
    const m = renderProfitMail({ position: { broker: "rakuten_cfd", symbol: "金", pair: "XAU/JPY", direction: "BUY", quantity: 2, entry_price: 1, opened_at: "2026-12-23T01:15:00Z" }, level: 1, pnl: 5000, price: 2, toYen: null, nowMs: T0, total: null });
    expect(m.subject).toBe("【含み益5,000円以上】金 買い2枚 +5,000円");
    expect(m.text).toContain("今の値段: 2（売りの値段 bid）");
    expect(m.text).toContain("さらに増えて 10,000円 に届いたら、またお知らせします。");
    expect(m.text).not.toContain("円換算");
    expect(m.text).not.toContain("全体");
  });
  it("says how many positions the total lacks", () => {
    const m = renderProfitMail({ position: fx, level: 1, pnl: 5000, price: 1, toYen: null, nowMs: T0, total: { pnl: 7000, without: 1 } });
    expect(m.text).toContain("見張り中のポジション全体の含み損益: +7,000円（値段が取れなかった 1件は入っていません）");
  });
});

// ---- the real function over a fake world

interface World {
  positions: Row[];
  alerts: Row[];
  quotes: Record<string, { bid: number; ask: number } | null>;
  goldMinute: Row | null;
  emails: Record<string, string | null>;
  mails: { to: string; from: string; subject: string; text: string }[];
  // the mail service's next answers (empty: 200)
  sendAnswers: number[];
  // "GET alerts", "POST alerts", "PATCH alerts", "auth", "positions": answer 500 when in here
  fail: Set<string>;
  // the next request of the alerts table that goes wrong once: "POST before" (500, nothing done), "POST after" (done, but
  // the answer is a 500), "POST throw" (no connection), "PATCH ..." the same
  once: string[];
  resendKey: string;
  calls: string[];
  // push_subscriptions, the push service's answer by endpoint (none: 201; "throw": no connection) and the pushes it got
  // (the devices are pushed at the same time, so in no set order)
  subs: Row[];
  pushAnswers: Record<string, number | "throw">;
  pushes: { endpoint: string; headers: Headers; bytes: number }[];
}
let world: World;
let clock = T0;

const EUR = { user_id: OWNER, broker: "rakuten_fx", symbol: "ユーロ/円", pair: "EUR/JPY", direction: "BUY", quantity: 10000, multiplier: 1, entry_price: 160, opened_at: "2026-12-23T01:00:00Z", source_ref: null };
const KEY = "rakuten_fx|EUR/JPY|BUY|160|2026-12-23T01:00:00.000Z|10000";
const freshWorld = (): World => ({
  positions: [{ id: "p1", ...EUR }],
  alerts: [],
  quotes: {},
  goldMinute: null,
  emails: { [OWNER]: "owner@example.test" },
  mails: [],
  sendAnswers: [],
  fail: new Set(),
  once: [],
  resendKey: "re_test",
  calls: [],
  subs: [],
  pushAnswers: {},
  pushes: [],
});
// EUR's profit in yen: 10,000 units, 1 yen of price = 10,000 yen; the ask 0.4 sen above
const profit = (yen: number, spread = 0.004) => {
  const bid = 160 + yen / 10_000;
  world.quotes["EUR/JPY"] = { bid, ask: bid + spread };
};

let vapid: VapidKeys;
const json = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const boom = () => json({ code: "XX000", message: "made up" }, 500);

// PostgREST of the two tables, as strict as the real ones where the function leans on them: one open row a position
// (the partial unique index), the statuses the check allows, no filter it does not know
const ALERT_COLUMNS = ["id", "user_id", "position_key", "pair", "direction", "quantity", "entry_price", "price", "usdjpy", "pnl_yen", "threshold_yen", "status", "mail_id", "error", "created_at", "rearmed_at", "push_result"];
const alertsTable = (q: URLSearchParams, init: RequestInit): Response => {
  const method = init.method ?? "GET";
  if (world.once[0]?.startsWith(`${method} `)) {
    const how = (world.once.shift() as string).split(" ")[1];
    if (how === "throw") throw new TypeError("connection reset");
    if (how === "after") alertsTable(q, init);
    return boom();
  }
  const prefer = new Headers(init.headers).get("Prefer");
  if (world.fail.has(`${method} alerts`)) return boom();
  const tests: ((r: Row) => boolean)[] = [];
  for (const [k, v] of q.entries()) {
    if (k === "select" || k === "limit") continue;
    if ((k === "id" || k === "position_key") && v.startsWith("eq.")) tests.push((r) => r[k] === v.slice(3));
    else if (k === "threshold_yen" && v.startsWith("eq.")) tests.push((r) => Number(r.threshold_yen) === Number(v.slice(3)));
    else if (k === "rearmed_at" && v === "is.null") tests.push((r) => r.rearmed_at === null);
    else throw new Error(`unknown filter ${k}=${v}`);
  }
  const hit = world.alerts.filter((r) => tests.every((t) => t(r)));
  const pick = (r: Row) => Object.fromEntries((q.get("select") ?? "").split(",").map((c) => [c, r[c]]));
  const openTwice = (key: unknown, but: Row | null) => world.alerts.some((r) => r !== but && r.position_key === key && r.rearmed_at === null);
  if (method === "GET") return json(hit.slice(0, Number(q.get("limit") ?? 1000)).map(pick));
  const body = JSON.parse(String(init.body)) as Row;
  if ("status" in body && !["pending", "sent", "failed", "skipped"].includes(String(body.status))) return json({ code: "23514" }, 400);
  if (method === "POST") {
    for (const c of ["user_id", "position_key", "pair", "direction", "quantity", "entry_price", "price", "pnl_yen", "threshold_yen"]) if (body[c] === null || body[c] === undefined) return json({ code: "23502", message: c }, 400);
    if (openTwice(body.position_key, null)) return json({ code: "23505" }, 409);
    for (const c of Object.keys(body)) if (!ALERT_COLUMNS.includes(c)) return json({ code: "PGRST204", message: c }, 400);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(String(body.id))) return json({ code: "22P02" }, 400);
    const row: Row = { status: "pending", mail_id: null, error: null, created_at: new Date(clock).toISOString(), rearmed_at: null, ...body };
    world.alerts.push(row);
    return prefer === "return=representation" ? json([pick(row)], 201) : json(null, 201);
  }
  if (method === "PATCH") {
    if (tests.length === 0) throw new Error("a PATCH of every row");
    if ("rearmed_at" in body && body.rearmed_at === null && hit.some((r) => openTwice(r.position_key, r))) return json({ code: "23505" }, 409);
    for (const r of hit) Object.assign(r, body);
    return prefer === "return=representation" ? json(hit.map(pick)) : json(null, 204);
  }
  throw new Error(`unknown method ${method}`);
};

const fakeFetch = async (input: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
  const url = new URL(String(input));
  const method = init.method ?? "GET";
  world.calls.push(`${method} ${url.host}${url.pathname}`);
  await Promise.resolve();
  if (url.href.startsWith("https://forex-data-feed.swissquote.com/")) {
    const q = world.quotes[url.pathname.split("/instrument/")[1]];
    return q ? json([{ topo: {}, spreadProfilePrices: [{ spreadProfile: "standard", ...q }], ts: clock - 2000 }]) : json({ error: "none" }, 404);
  }
  if (url.href === "https://api.resend.com/emails") {
    const status = world.sendAnswers.shift() ?? 200;
    if (status !== 200) return json({ message: `no: owner@example.test (${status})` }, status);
    const b = JSON.parse(String(init.body)) as { to: string[]; from: string; subject: string; text: string };
    world.mails.push({ to: b.to.join(), from: b.from, subject: b.subject, text: b.text });
    return json({ id: `mail-${world.mails.length}` });
  }
  if (url.origin === "https://web.push.apple.com" && method === "POST") {
    const status = world.pushAnswers[url.href] ?? 201;
    if (status === "throw") throw new TypeError("connection reset");
    world.pushes.push({ endpoint: url.href, headers: new Headers(init.headers), bytes: (init.body as Uint8Array).length });
    return new Response(null, { status });
  }
  if (url.origin !== SB) throw new Error(`unknown address ${url.href}`);
  expect(new Headers(init.headers).get("Authorization")).toBe("Bearer svc");
  if (url.pathname === "/rest/v1/rpc/track_outcomes_sweep_token") return json("tok");
  if (url.pathname.startsWith("/auth/v1/admin/users/")) {
    if (world.fail.has("auth")) return boom();
    const id = decodeURIComponent(url.pathname.split("/").pop() as string);
    return json({ id, email: world.emails[id] });
  }
  if (url.pathname === "/rest/v1/watched_positions") return world.fail.has("positions") ? boom() : json(world.positions);
  if (url.pathname === "/rest/v1/gold_tick_bars") return json(world.goldMinute ? [world.goldMinute] : []);
  if (url.pathname === "/rest/v1/profit_watch_alerts") return alertsTable(url.searchParams, init);
  if (url.pathname === "/rest/v1/rpc/get_web_push_vapid_keys") return json([{ public_key: vapid.publicKey, private_key: vapid.privateKey }]);
  if (url.pathname === "/rest/v1/push_subscriptions") {
    const q = url.searchParams;
    const [col, v] = q.has("user_id") ? ["user_id", q.get("user_id")] : ["id", q.get("id")];
    if (!v?.startsWith("eq.")) throw new Error(`unknown filter ${url.search}`);
    const hit = world.subs.filter((r) => r[col] === v.slice(3));
    if (method === "GET") return json(hit.map((r) => Object.fromEntries((q.get("select") ?? "").split(",").map((c) => [c, r[c]]))));
    if (method === "PATCH") for (const r of hit) Object.assign(r, JSON.parse(String(init.body)));
    else if (method === "DELETE") world.subs = world.subs.filter((r) => !hit.includes(r));
    else throw new Error(`unknown method ${method}`);
    return json(null, 204);
  }
  throw new Error(`unknown path ${url.pathname}`);
};

describe("the function, minute by minute (the real index.ts over fake tables, prices and mails)", () => {
  let handler: Handler;
  const realSetTimeout = globalThis.setTimeout;
  beforeAll(async () => {
    let captured: Handler | null = null;
    vi.stubGlobal("Deno", {
      env: { get: (k: string) => ({ SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: "svc", RESEND_API_KEY: world.resendKey } as Record<string, string>)[k] },
      serve: (h: Handler) => {
        captured = h;
      },
    });
    vi.stubGlobal("fetch", fakeFetch);
    vi.stubGlobal("setTimeout", (fn: () => void, ms?: number) => {
      clock += Math.max(0, ms ?? 0);
      return realSetTimeout(fn, 0);
    });
    vi.spyOn(Date, "now").mockImplementation(() => clock);
    const signal = AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal };
    if (typeof signal.timeout !== "function") signal.timeout = () => new AbortController().signal;
    world = freshWorld();
    vapid = await generateVapidKeys();
    await import(/* @vite-ignore */ INDEX);
    if (!captured) throw new Error("the function did not start");
    handler = captured;
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  beforeEach(() => {
    world = freshWorld();
    clock = T0;
  });

  type Answer = { ok: boolean; version: string; mode: string; step_yen: number; positions: number; results: Row[]; error?: string };
  const call = async (mode = "watch", token = "tok") => handler(new Request("https://fn.example.test/profit-watch", { method: "POST", headers: { "x-sweep-token": token }, body: JSON.stringify({ mode }) }));
  // one minute's run
  const run = async (mode = "watch"): Promise<Answer> => {
    clock = T0 + Math.ceil((clock - T0 + 1) / MIN) * MIN;
    const res = await call(mode);
    expect(res.status).toBe(200);
    const text = await res.text();
    // the answer (kept some hours in the database) has no address, no follower and no row id
    for (const no of ["example.test", OWNER, "mail-", ...world.alerts.map((r) => String(r.id))]) expect(text, no).not.toContain(no);
    // one open row a position at most
    const open = world.alerts.filter((r) => r.rearmed_at === null).map((r) => r.position_key);
    expect(new Set(open).size).toBe(open.length);
    return JSON.parse(text) as Answer;
  };
  // the subjects' amounts of the mails since the last look
  let seen = 0;
  const told = () => {
    const news = world.mails.slice(seen).map((m) => m.subject.match(/^【含み益([\d,]+)円以上】/)?.[1]);
    seen = world.mails.length;
    return news;
  };
  beforeEach(() => {
    seen = 0;
  });
  const walk = async (...yens: number[]) => {
    const out: (string | undefined)[][] = [];
    for (const y of yens) {
      profit(y);
      await run();
      out.push(told());
    }
    return out;
  };

  it("mails 5,000, 10,000, 15,000 as they are reached, each once", async () => {
    expect(await walk(1000, 4999, 5000, 5100, 9999, 10_000, 10_000, 14_999, 15_300, 19_999, 20_000)).toEqual([[], [], ["5,000"], [], [], ["10,000"], [], [], ["15,000"], [], ["20,000"]]);
    expect(world.mails.map((m) => m.to)).toEqual(Array(4).fill("owner@example.test"));
    expect(world.mails[1].subject).toBe("【含み益10,000円以上】ユーロ/円 買い10,000通貨 +10,000円");
    // one row a mail; the last one open, the others closed when the next step was told
    expect(world.alerts.map((r) => [r.threshold_yen, r.status, r.mail_id, r.rearmed_at === null])).toEqual([[5000, "sent", "mail-1", false], [10000, "sent", "mail-2", false], [15000, "sent", "mail-3", false], [20000, "sent", "mail-4", true]]);
  });

  it("mails the highest step alone when several are passed within a minute", async () => {
    expect(await walk(2000, 23_400, 24_000, 25_000)).toEqual([[], ["20,000"], [], ["25,000"]]);
    expect(world.mails[0].text).toContain("さらに増えて 25,000円 に届いたら、またお知らせします。");
  });

  it("does not mail a step again for ups and downs around it", async () => {
    await walk(5000, 10_000);
    const ups = await walk(...Array.from({ length: 60 }, (_, i) => (i % 2 ? 10_050 : 9_950)));
    expect(ups.flat()).toEqual([]);
    expect(await walk(5000, 10_000, 14_000, 5001, 10_500)).toEqual([[], [], [], [], []]);
  });

  it("mails a step again after a fall of more than 5,000 yen under it, and never on the way down", async () => {
    // told 15,000; down to 9,900: 15,000 may be told again, 10,000 not (it is not 5,000 under it)
    expect(await walk(15_000, 9_900, 10_500, 15_000)).toEqual([["15,000"], [], [], ["15,000"]]);
    expect(await walk(9_900, 4_900, 5_500, 10_000, 15_000)).toEqual([[], [], [], ["10,000"], ["15,000"]]);
    // down to a loss: everything may be told again
    expect(await walk(-100, 5000, 10_000)).toEqual([[], ["5,000"], ["10,000"]]);
    // (the mid price, 20 yen above, has to be under it too)
    expect(await walk(4_990, 10_000, 4_970, 10_000)).toEqual([[], [], [], ["10,000"]]);
  });

  it("goes on from v1's row (told 5,000 yen, open): no second 5,000, the step reached now at once", async () => {
    const v1 = { id: "v1-1", user_id: OWNER, position_key: KEY, pair: "EUR/JPY", direction: "BUY", quantity: 10000, entry_price: 160, price: 160.5, usdjpy: null, pnl_yen: 5012, threshold_yen: 5000, status: "sent", mail_id: "old", error: null, created_at: "2026-12-22T00:00:00Z", rearmed_at: null };
    world.alerts = [{ ...v1 }];
    expect(await walk(6000, 9_999)).toEqual([[], []]);
    expect(world.alerts).toEqual([v1]);
    expect(await walk(23_000)).toEqual([["20,000"]]);
    world.alerts = [{ ...v1 }];
    expect(await walk(-100, 5000)).toEqual([[], ["5,000"]]);
  });

  it("tries again the next minute when the mail is refused, from the step it was at", async () => {
    await walk(5000);
    world.sendAnswers = [500];
    expect(await walk(10_000)).toEqual([[]]);
    expect(world.alerts.map((r) => [r.threshold_yen, r.status, r.rearmed_at === null])).toEqual([[5000, "sent", true], [10000, "failed", false]]);
    expect(world.alerts[1].error).toBe("500 no: [email] (500)");
    // still at the first step: no second mail of 5,000 when it falls back meanwhile
    expect(await walk(9_000)).toEqual([[]]);
    expect(await walk(10_100)).toEqual([["10,000"]]);
    // the first mail of a position refused: the same
    world = freshWorld();
    seen = 0;
    world.sendAnswers = [422];
    expect(await walk(5000, 5000, 5000)).toEqual([[], ["5,000"], []]);
  });

  it("waits and sends once more within the run when the mail service says too fast (429)", async () => {
    world.sendAnswers = [429];
    expect(await walk(5000)).toEqual([["5,000"]]);
    world.sendAnswers = [429, 429];
    expect(await walk(10_000, 10_000)).toEqual([[], ["10,000"]]);
  });

  it("mails once when two runs overlap", async () => {
    for (const before of [0, 5000]) {
      world = freshWorld();
      seen = 0;
      if (before) await walk(before);
      told();
      profit(before + 5000);
      clock += MIN;
      const answers = await Promise.all([call(), call(), call()].map(async (r) => (await (await r).json()) as Answer));
      expect(told()).toHaveLength(1);
      expect(answers.map((a) => a.results[0].mail ?? a.results[0].skipped).sort()).toEqual(["claim_failed", "claim_failed", "sent"]);
      expect(world.alerts.filter((r) => r.rearmed_at === null).map((r) => r.threshold_yen)).toEqual([before + 5000]);
      expect(await walk(before + 5000)).toEqual([[]]);
    }
  });

  it("does not lower the step when only the spread widens (the mid price has not fallen)", async () => {
    await walk(10_000);
    const mid = world.quotes["EUR/JPY"]!.bid + 0.002;
    // the bid 0.6 yen lower (a profit of 4,000), the ask as much higher
    world.quotes["EUR/JPY"] = { bid: mid - 0.6, ask: mid + 0.6 };
    const a = await run();
    expect([a.results[0].pnl_yen, a.results[0].level, a.results[0].lowered_to]).toEqual([4020, 2, undefined]);
    expect(await walk(10_000)).toEqual([[]]);
  });

  it("prices a SELL at the ask, a dollar pair and gold in yen at the mid of USD/JPY, each position by itself", async () => {
    world.positions = [
      { id: "p1", ...EUR },
      { id: "p2", ...EUR, symbol: "豪ドル/ドル", pair: "AUD/USD", direction: "SELL", entry_price: 0.66, quantity: 20000, opened_at: "2026-12-23T02:00:00Z" },
      { id: "p3", ...EUR, broker: "rakuten_cfd", symbol: "金", pair: "XAU/USD", direction: "BUY", entry_price: 4000, quantity: 3, opened_at: "2026-12-23T03:00:00Z" },
    ];
    profit(-3000);
    world.quotes["USD/JPY"] = { bid: 149.99, ask: 150.01 };
    world.quotes["AUD/USD"] = { bid: 0.6562, ask: 0.6563 }; // 0.0037 x 20,000 x 150 = 11,100
    world.quotes["XAU/USD"] = { bid: 4012, ask: 4012.5 }; // 12 x 3 x 150 = 5,400
    const a = await run();
    expect(a.results.map((r) => [r.symbol, r.pnl_yen, r.price, r.to_yen, r.step, r.mail])).toEqual([["ユーロ/円", -3000, 159.7, null, -1, undefined], ["豪ドル/ドル", 11_100, 0.6563, 150, 2, "sent"], ["金", 5400, 4012, 150, 1, "sent"]]);
    expect(world.mails.map((m) => m.subject)).toEqual(["【含み益10,000円以上】豪ドル/ドル 売り20,000通貨 +11,100円", "【含み益5,000円以上】金 買い3枚 +5,400円"]);
    expect(world.mails[1].text).toContain("見張り中のポジション全体の含み損益: +13,500円\n");
    expect(world.mails.map((m) => m.text.match(/今の値段: .*/)?.[0])).toEqual(["今の値段: 0.6563（買いの値段 ask）", "今の値段: 4012（売りの値段 bid）"]);
    expect(world.mails[1].text).toContain("円換算: USD/JPY 150.000");
    // the prices asked for: each pair and the yen of its currency, once
    expect(world.calls.filter((c) => c.includes("swissquote")).map((c) => c.split("/instrument/")[1]).sort()).toEqual(["AUD/USD", "EUR/JPY", "USD/JPY", "XAU/USD"]);
  });

  it("takes gold's last recorded minute when Swissquote has no price, and says which position has none", async () => {
    world.positions = [{ id: "p1", ...EUR }, { id: "p3", ...EUR, broker: "rakuten_cfd", symbol: "金", pair: "XAU/USD", entry_price: 4000, quantity: 3 }];
    world.quotes["USD/JPY"] = { bid: 150, ask: 150 };
    world.goldMinute = { minute: "2026-12-24T02:59:00Z", close: "4020" };
    const a = await run();
    expect(a.results).toEqual([
      { key: KEY, pair: "EUR/JPY", error: "no_price" },
      expect.objectContaining({ pair: "XAU/USD", price: 4020, price_source: "gold_tick_bars", pnl_yen: 9000, step: 1, mail: "sent", told_yen: 5000 }),
    ]);
    expect(world.mails[0].text).toContain("見張り中のポジション全体の含み損益: +9,000円（値段が取れなかった 1件は入っていません）");
    expect(world.mails[0].text).toContain("今の値段: 4020（売りと買いの真ん中の値段）");
  });

  it("only looks in the mode check: no mail, nothing written, what it would do", async () => {
    await walk(5000);
    const before = JSON.stringify(world.alerts);
    profit(15_200);
    expect((await run("check")).results[0]).toMatchObject({ level: 1, step: 3, would: "mail 3" });
    profit(-200);
    expect((await run("check")).results[0]).toMatchObject({ level: 1, step: -1, would: "lower 0" });
    expect(told()).toEqual([]);
    expect(JSON.stringify(world.alerts)).toBe(before);
  });

  it("does nothing for a caller without the token", async () => {
    profit(5000);
    for (const t of ["", "tik", "token"]) expect((await call("watch", t)).status).toBe(401);
    expect(world.calls.filter((c) => !c.includes("sweep_token"))).toEqual([]);
    expect((await handler(new Request("https://fn.example.test/", { method: "GET" }))).status).toBe(405);
  });

  it("does nothing it cannot be sure of: the rows, the address or the positions not read", async () => {
    await walk(5000);
    told();
    profit(10_000);
    world.fail.add("GET alerts");
    expect((await run()).results[0].skipped).toBe("read_alerts_failed");
    world.fail = new Set(["auth"]);
    expect((await run()).results[0].skipped).toBe("email_lookup_failed");
    world.fail = new Set(["PATCH alerts"]);
    expect((await run()).results[0].skipped).toBe("claim_failed");
    world.fail = new Set(["POST alerts"]);
    expect((await run()).results[0].skipped).toBe("claim_failed");
    expect(told()).toEqual([]);
    expect(world.alerts.map((r) => [r.threshold_yen, r.rearmed_at])).toEqual([[5000, null]]);
    world.fail = new Set(["positions"]);
    expect((await call()).status).toBe(500);
    // and mails when they are read again
    world.fail = new Set();
    expect(await walk(10_000)).toEqual([["10,000"]]);
  });

  it("neither loses a step nor tells one twice when a request of the claim goes wrong once, whether it was done or not", async () => {
    for (const how of ["PATCH before", "PATCH after", "PATCH throw", "POST before", "POST after", "POST throw"]) {
      for (const next of [10_100, 9_800]) {
        world = freshWorld();
        seen = 0;
        await walk(5000);
        world.once = [how];
        expect(await walk(10_050), how).toEqual([[]]);
        expect(world.once, how).toEqual([]);
        // the next minute: the step still reached is told; slipped back under it, nothing (5,000 is not told again)
        expect(await walk(next), `${how}, then ${next}`).toEqual([next >= 10_000 ? ["10,000"] : []]);
        expect(await walk(10_200, 15_000), how).toEqual([next >= 10_000 ? [] : ["10,000"], ["15,000"]]);
      }
      // the first step of a position, no row before it
      if (how.startsWith("PATCH")) continue;
      world = freshWorld();
      seen = 0;
      world.once = [how];
      expect(await walk(5000, 5000, 10_000), how).toEqual([[], ["5,000"], ["10,000"]]);
    }
  });

  it("notes a step without an address or without the mail key, and does not try it every minute", async () => {
    world.emails[OWNER] = null;
    expect(await walk(5000, 5000)).toEqual([[], []]);
    expect(world.alerts.map((r) => [r.threshold_yen, r.status, r.error])).toEqual([[5000, "skipped", "no_email"]]);
    world = freshWorld();
    world.resendKey = "";
    expect(await walk(5000)).toEqual([[]]);
    expect(world.alerts.map((r) => [r.status, r.error])).toEqual([["skipped", "no_resend_key"]]);
  });

  it("answers for no positions, and sends at most two mails a second", async () => {
    world.positions = [];
    expect(await run()).toEqual({ ok: true, version: "profit-watch v4 (2026-12-31)", step_yen: 5000, positions: 0 });
    world.positions = [0, 1, 2].map((i) => ({ id: `p${i}`, ...EUR, opened_at: `2026-12-23T0${i + 1}:00:00Z` }));
    profit(5000);
    const at = clock = T0 + 5 * MIN;
    await call();
    expect(world.mails).toHaveLength(3);
    expect(clock - at).toBeGreaterThanOrEqual(1200);
  });

  // a device that turned push on: a real P-256 key, as a browser gives it
  const device = async (id: string, user = OWNER): Promise<Row> => {
    const pair = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
    const p256dh = b64u(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
    return { id, user_id: user, endpoint: `https://web.push.apple.com/QA${id}`, p256dh, auth: b64u(crypto.getRandomValues(new Uint8Array(16))), fail_count: 0 };
  };

  it("pushes each step to the owner's devices before the mail, and notes how it went", async () => {
    world.subs = [await device("d1"), await device("d2"), await device("other", "user-other")];
    expect(await walk(4000, 5000, 6000, 10_000)).toEqual([[], ["5,000"], [], ["10,000"]]);
    // two steps, two devices each; nobody else's device
    expect(world.pushes.map((p) => p.endpoint).sort()).toEqual(["https://web.push.apple.com/QAd1", "https://web.push.apple.com/QAd1", "https://web.push.apple.com/QAd2", "https://web.push.apple.com/QAd2"]);
    for (const p of world.pushes) {
      expect(p.headers.get("Content-Encoding")).toBe("aes128gcm");
      expect(p.headers.get("Urgency")).toBe("high");
      expect(p.headers.get("Authorization")?.startsWith("vapid t=")).toBe(true);
      expect(p.bytes).toBeGreaterThan(86 + 16);
    }
    // before the mail of the same step
    const order = world.calls.filter((c) => c.includes("web.push.apple.com") || c.includes("resend"));
    expect(order.slice(0, 3).map((c) => c.includes("resend"))).toEqual([false, false, true]);
    expect(world.alerts.map((r) => [r.threshold_yen, r.status, r.push_result])).toEqual([[5000, "sent", "sent 2/2"], [10000, "sent", "sent 2/2"]]);
    expect(world.subs.filter((r) => r.user_id === OWNER).every((r) => typeof r.last_success_at === "string")).toBe(true);
  });

  it("still mails when a push fails, drops a device that is gone, and leaves push_result empty with no device", async () => {
    world.subs = [await device("gone"), await device("down"), await device("dead")];
    world.pushAnswers = { "https://web.push.apple.com/QAgone": 410, "https://web.push.apple.com/QAdown": "throw", "https://web.push.apple.com/QAdead": 500 };
    expect(await walk(5000)).toEqual([["5,000"]]);
    expect(world.subs.map((r) => r.id)).toEqual(["down", "dead"]);
    expect(world.subs.map((r) => typeof r.last_error)).toEqual(["string", "string"]);
    expect(world.alerts.map((r) => [r.status, r.push_result])).toEqual([["sent", "sent 0/3, removed 1, failed 2"]]);
    // the next step goes to the two left (still failing), and the mail still comes
    expect(await walk(10_000)).toEqual([["10,000"]]);
    expect(world.alerts[1].push_result).toBe("sent 0/2, failed 2");
    world.pushAnswers = {};
    expect(await walk(15_000)).toEqual([["15,000"]]);
    expect(world.alerts[2].push_result).toBe("sent 2/2");
    world = freshWorld();
    seen = 0;
    expect(await walk(5000)).toEqual([["5,000"]]);
    expect(world.alerts[0].push_result).toBeUndefined();
    expect(world.calls.some((c) => c.includes("vapid"))).toBe(false);
  });

  it("on paths at random: the mails are those of the rule written another way", async () => {
    // the rule by the amounts: `told` = the steps told since the profit was last more than 5,000 under them
    let seed = 20261224;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    let count = 0;
    for (let path = 0; path < 12; path++) {
      world = freshWorld();
      seen = 0;
      let y = Math.round((rnd() - 0.5) * 20_000), top = 0, rise = 0;
      for (let i = 0; i < 80; i++) {
        y += Math.round((rnd() - 0.48) * (path % 3 === 0 ? 2_000 : path % 3 === 1 ? 9_000 : 40_000));
        const [got] = await walk(y);
        // the amount told last, lowered a step at a time while the profit (at the mid price: 20 yen more) is more than
        // 5,000 under it
        const reached = Math.floor(y / 5000) * 5000;
        const want = reached >= 5000 && reached > top ? [reached.toLocaleString("en-US")] : [];
        if (want.length) {
          // never more mails than the rises pay for
          rise += reached - top;
          top = reached;
        } else while (top > 0 && y + 20 < top - 5000) top -= 5000;
        expect(got, `path ${path} minute ${i}: ${y}`).toEqual(want);
        count += got.length;
      }
      expect(world.mails.length * 5000).toBeLessThanOrEqual(rise);
    }
    expect(count).toBeGreaterThan(60);
  });
});
