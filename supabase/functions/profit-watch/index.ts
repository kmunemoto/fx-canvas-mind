// profit-watch: 証券会社で保有中のポジション（public.watched_positions）を
// 1分おきに今の値段で評価し、含み益が 5,000円 増えるごとにメールで知らせる。
//
// 2026-12-16 のオーナーの依頼: 「利益が5000以上になったら、教えて、通知ちょうだい」。v1 は別の Claude が作り、
// 2026-12-19 に本番へ入れた（5,000円以上で 1 通）。2026-12-24 のオーナーの依頼: 「利益をやっぱり5000円刻みで
// メールで報告するようにして。」 → v3（5,000円・10,000円・15,000円…に届くたびに 1 通。決まりは logic.ts の moveOf）。
// v2 は、出していない別の案（1 つのポジションに 1 通だけ）の名前なので、飛ばした。
// v3 から、コードはこの repo に置く（docs/OPERATIONS.md §6.1.0・§8.170）。
//
// - ポジション: この repo の外の予定が、1時間ごとに表を丸ごと書き直す。
// - 値段: Swissquote の公開価格（キー不要。live-chart・signal-alerts と同じ出どころ）。
//   買いは bid、売りは ask で評価（決済するときの値段）。金は取れなければ gold_tick_bars の最新。
// - 円換算: 決済通貨が JPY ならそのまま、USD などは その通貨/JPY の仲値。
// - 段の記録: profit_watch_alerts の、rearmed_at が null の行（1 ポジションに 1 行だけ。一意索引）。その threshold_yen が
//   いまの段の金額。段を下げたときは、その行の threshold_yen を下げる（メールで知らせた金額は pnl_yen から分かる）。
//   v1 の行（threshold_yen 5,000）は、そのまま「5,000円は知らせた」と読む。
// - 手数料・スワップは入れない。楽天証券の画面の評価損益とは少しずれることがある。
//
// 呼び方: pg_cron が毎分 {"mode":"watch"} で、x-sweep-token 付きで呼ぶ。
// {"mode":"check"} は計算だけしてメールも記録もしない（確かめ用）。
//
// v4（2026-12-31 のオーナーの依頼: 「duetからmuseみたいな感じでプッシュ通知ほしい、利益の通知」→「作って」）:
// メールと同じ段で、アプリでプッシュ通知を「受け取る」にした端末（public.push_subscriptions）にも送る。
// 段を取れたらプッシュを先に送り、そのあとメール。プッシュの失敗はメールを止めない（結果は push_result に書くだけ）。
// もう使えない購読（404・410）は消す。メールが送れず次の回にやり直すときは、プッシュももう一度届くことがある。
import { type PushResult, type PushSubscriptionKeys, sendWebPush, type VapidKeys } from "../_shared/web-push.ts";
import {
  isRecord,
  type Json,
  levelOf,
  moveOf,
  num,
  parseSwissquote,
  pnlYen,
  positionKey,
  type Quote,
  renderProfitMail,
  STEP_YEN,
  stepOf,
  yen,
} from "./logic.ts";

const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "Sextant <alerts@fx-tactical.jp>";
const FUNCTION_VERSION = "profit-watch v4 (2026-12-31)";
const PUSH_SUBJECT = "mailto:alerts@fx-tactical.jp";
// Resend は 1 秒に 2 回まで
const SEND_GAP_MS = 600;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const constantTimeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const redact = (s: string) => s.replace(/[^\s()<>"',;:]+@[^\s()<>"',;:]+/g, "[email]").slice(0, 300);

const fetchSwissquote = async (pair: string): Promise<Quote | null> => {
  try {
    const res = await fetch(
      `https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/${pair.toUpperCase()}`,
      { signal: AbortSignal.timeout(8_000) },
    );
    if (!res.ok) {
      await res.body?.cancel();
      return null;
    }
    return parseSwissquote(await res.json().catch(() => null));
  } catch {
    return null;
  }
};

type Sent = { ok: true; id: string } | { ok: false; error: string };

// 429（速さの上限）は、1.5 秒待って 1 回だけ送り直す
const sendMail = async (key: string, from: string, to: string, mail: { subject: string; text: string }): Promise<Sent> => {
  for (let attempt = 0;; attempt++) {
    try {
      const res = await fetch(RESEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject: mail.subject, text: mail.text }),
        signal: AbortSignal.timeout(15_000),
      });
      const b = await res.json().catch(() => null);
      if (res.ok && isRecord(b) && typeof b.id === "string") return { ok: true, id: b.id };
      if (res.status === 429 && attempt === 0) {
        await sleep(1_500);
        continue;
      }
      return { ok: false, error: redact(`${res.status} ${isRecord(b) && typeof b.message === "string" ? b.message : ""}`) };
    } catch (err) {
      return { ok: false, error: redact(err instanceof Error ? err.message : String(err)) };
    }
  }
};

type Rest = (path: string, init?: RequestInit) => Promise<Response>;

/** いまの段の行。null = 無い（まだ知らせていない）、"failed" = 読めなかった（この回は何もしない） */
type Open = { id: string; threshold: string; level: number } | null | "failed";

const readOpen = async (rest: Rest, key: string): Promise<Open> => {
  const res = await rest(`profit_watch_alerts?select=id,threshold_yen&position_key=eq.${encodeURIComponent(key)}&rearmed_at=is.null&limit=1`);
  const rows = res.ok ? await res.json().catch(() => null) : null;
  if (!Array.isArray(rows)) return "failed";
  const r = rows[0];
  return isRecord(r) ? { id: String(r.id), threshold: String(r.threshold_yen), level: levelOf(r.threshold_yen) } : null;
};

const watch = async (supabaseUrl: string, serviceRoleKey: string, dryRun: boolean): Promise<Response> => {
  const serviceHeaders = { Authorization: `Bearer ${serviceRoleKey}`, apikey: serviceRoleKey, "Content-Type": "application/json" };
  const rest: Rest = (path, init = {}) =>
    fetch(`${supabaseUrl}/rest/v1/${path}`, { ...init, headers: { ...serviceHeaders, ...((init.headers ?? {}) as Record<string, string>) } });
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const posRes = await rest("watched_positions?select=*&order=opened_at.asc");
  if (!posRes.ok) return json({ ok: false, error: "read_positions_failed", status: posRes.status }, 500);
  const positions = ((await posRes.json().catch(() => [])) as unknown[]).filter(isRecord);
  if (positions.length === 0) return json({ ok: true, version: FUNCTION_VERSION, step_yen: STEP_YEN, positions: 0 });

  // 要る値段: 各ペア + 決済通貨/JPY（JPY 以外）
  const pairs = new Set<string>();
  for (const p of positions) {
    const pair = String(p.pair).toUpperCase();
    pairs.add(pair);
    const quoteCcy = pair.split("/")[1];
    if (quoteCcy !== "JPY") pairs.add(`${quoteCcy}/JPY`);
  }
  const quotes = new Map<string, Quote>();
  await Promise.all([...pairs].map(async (pair) => {
    const q = await fetchSwissquote(pair);
    if (q) quotes.set(pair, q);
  }));
  // 金は取れなければ、毎分記録している gold_tick_bars の最新（仲値のみ）
  if (pairs.has("XAU/USD") && !quotes.has("XAU/USD")) {
    const r = await rest("gold_tick_bars?select=minute,close&order=minute.desc&limit=1");
    const rows = r.ok ? await r.json().catch(() => []) : [];
    const close = Array.isArray(rows) && isRecord(rows[0]) ? num(rows[0].close) : null;
    if (close !== null && isRecord(rows[0])) {
      quotes.set("XAU/USD", { bid: close, ask: close, mid: close, ts: Date.parse(String(rows[0].minute)), source: "gold_tick_bars" });
    }
  }

  const results: Json[] = [];
  const totals = new Map<string, { pnl: number; n: number; without: number }>();
  const totalOf = (uid: string) => {
    const t = totals.get(uid) ?? { pnl: 0, n: 0, without: 0 };
    totals.set(uid, t);
    return t;
  };
  const evaluated: { p: Json; key: string; price: number; pnl: number; pnlMid: number; toYen: number | null; quote: Quote; open: Open }[] = [];
  for (const p of positions) {
    const pair = String(p.pair).toUpperCase();
    const quoteCcy = pair.split("/")[1];
    const q = quotes.get(pair);
    const conv = quoteCcy === "JPY" ? null : quotes.get(`${quoteCcy}/JPY`) ?? null;
    const entry = num(p.entry_price), qty = num(p.quantity), mult = num(p.multiplier) ?? 1;
    const key = positionKey(p);
    const total = totalOf(String(p.user_id));
    total.n++;
    if (!q || entry === null || qty === null || (quoteCcy !== "JPY" && !conv)) {
      total.without++;
      results.push({ key, pair, error: "no_price" });
      continue;
    }
    const toYen = conv ? conv.mid : null;
    const { price, pnl, pnlMid } = pnlYen(String(p.direction), entry, q, qty, mult, toYen ?? 1);
    evaluated.push({ p, key, price, pnl, pnlMid, toYen, quote: q, open: null });
    total.pnl += pnl;
  }
  await Promise.all(evaluated.map(async (e) => {
    e.open = await readOpen(rest, e.key).catch((): Open => "failed");
  }));

  const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";
  const from = Deno.env.get("ALERT_FROM") || DEFAULT_FROM;
  // 宛先。null = アドレスが無い、"failed" = 読めなかった（次の回にもう一度）
  const emailCache = new Map<string, string | null | "failed">();
  const userEmail = async (userId: string): Promise<string | null | "failed"> => {
    const had = emailCache.get(userId);
    if (had !== undefined) return had;
    const b = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { headers: serviceHeaders })
      .then((r) => r.ok ? r.json() : null).catch(() => null);
    const email = !isRecord(b) ? "failed" : typeof b.email === "string" && b.email.length > 0 ? b.email : null;
    emailCache.set(userId, email);
    return email;
  };

  // プッシュ。鍵と購読は、この回のうちは 1 度だけ読む
  let vapid: VapidKeys | null | undefined;
  const vapidKeys = async (): Promise<VapidKeys | null> => {
    if (vapid !== undefined) return vapid;
    const r = await rest("rpc/get_web_push_vapid_keys", { method: "POST", body: "{}" }).catch(() => null);
    const rows = r?.ok ? await r.json().catch(() => null) : null;
    const k = Array.isArray(rows) && isRecord(rows[0]) ? rows[0] : null;
    vapid = k && typeof k.public_key === "string" && typeof k.private_key === "string"
      ? { publicKey: k.public_key, privateKey: k.private_key }
      : null;
    return vapid;
  };
  type Sub = PushSubscriptionKeys & { id: string };
  const subsCache = new Map<string, Sub[] | "failed">();
  const subsOf = async (userId: string): Promise<Sub[] | "failed"> => {
    const had = subsCache.get(userId);
    if (had !== undefined) return had;
    const r = await rest(`push_subscriptions?select=id,endpoint,p256dh,auth&user_id=eq.${encodeURIComponent(userId)}`).catch(() => null);
    const rows = r?.ok ? await r.json().catch(() => null) : null;
    const subs: Sub[] | "failed" = Array.isArray(rows)
      ? rows.filter(isRecord).map((x) => ({ id: String(x.id), endpoint: String(x.endpoint), p256dh: String(x.p256dh), auth: String(x.auth) }))
      : "failed";
    subsCache.set(userId, subs);
    return subs;
  };
  /** この人の端末すべてに送る。答えは push_result に書く短い文（購読が無ければ null） */
  const pushToUser = async (userId: string, payload: Json): Promise<string | null> => {
    const subs = await subsOf(userId);
    if (subs === "failed") return "read_failed";
    if (subs.length === 0) return null;
    const keys = await vapidKeys();
    if (!keys) return "no_keys";
    const results: PushResult[] = await Promise.all(subs.map((s) =>
      sendWebPush(s, payload, keys, { subject: PUSH_SUBJECT, ttlSec: 3600, urgency: "high" })
        .catch((err): PushResult => ({ ok: false, status: 0, gone: false, error: String(err).slice(0, 200) }))
    ));
    let ok = 0, gone = 0, failed = 0;
    await Promise.all(results.map(async (res, i) => {
      const s = subs[i];
      const at = new Date().toISOString();
      let r: Response | null;
      if (res.ok) {
        ok++;
        r = await rest(`push_subscriptions?id=eq.${s.id}`, { method: "PATCH", body: JSON.stringify({ last_success_at: at, fail_count: 0 }) }).catch(() => null);
      } else if (res.gone) {
        gone++;
        r = await rest(`push_subscriptions?id=eq.${s.id}`, { method: "DELETE" }).catch(() => null);
      } else {
        failed++;
        r = await rest(`push_subscriptions?id=eq.${s.id}`, {
          method: "PATCH",
          body: JSON.stringify({ last_error: res.error ?? String(res.status), last_error_at: at }),
        }).catch(() => null);
      }
      await r?.body?.cancel();
    }));
    // 消した購読は、この回のうちは使わない
    if (gone > 0) subsCache.set(userId, subs.filter((_, i) => !(results[i] as { gone?: boolean }).gone));
    return `sent ${ok}/${subs.length}${gone ? `, removed ${gone}` : ""}${failed ? `, failed ${failed}` : ""}`;
  };

  let lastSend = 0;
  // 1 つのポジションの、この回の仕事。結果は row に書く
  const step = async (e: (typeof evaluated)[number], row: Json): Promise<void> => {
    const { p, key, price, pnl, pnlMid, open } = e;
    if (open === "failed") {
      row.skipped = "read_alerts_failed";
      return;
    }
    row.level = open?.level ?? 0;
    const move = moveOf(open?.level ?? 0, pnl, pnlMid);
    if (move.kind === "stay") return;
    if (dryRun) {
      row.would = `${move.kind} ${move.level}`;
      return;
    }

    if (move.kind === "lower") {
      // 段があるときだけ来る（open は null ではない）
      if (!open) return;
      const res = await rest(`profit_watch_alerts?id=eq.${open.id}&rearmed_at=is.null&threshold_yen=eq.${open.threshold}`, {
        method: "PATCH",
        body: JSON.stringify(move.level >= 1 ? { threshold_yen: move.level * STEP_YEN } : { rearmed_at: nowIso }),
      });
      await res.body?.cancel();
      if (res.ok) row.lowered_to = move.level;
      else row.skipped = "lower_failed";
      return;
    }

    const to = await userEmail(String(p.user_id));
    if (to === "failed") {
      row.skipped = "email_lookup_failed";
      return;
    }
    const total = totalOf(String(p.user_id));
    const mail = renderProfitMail({
      position: p, level: move.level, pnl, price, midPrice: e.quote.source === "gold_tick_bars", toYen: e.toYen, nowMs,
      total: total.n > 1 ? { pnl: total.pnl, without: total.without } : null,
    });
    const patchRow = async (id: string, b: Json) => {
      const res = await rest(`profit_watch_alerts?id=eq.${id}`, { method: "PATCH", body: JSON.stringify(b) });
      await res.body?.cancel();
    };
    // 送れなかったときは、前の段に戻す（次の回にもう一度試す）。ほかの回がもう次の行を開いていれば、一意索引が断る
    const reopen = async () => {
      if (open) await patchRow(open.id, { rearmed_at: null });
    };
    // 記録を先に取る。前の段の行を閉じられた回だけが進む（同時に動いた回との二重送信を防ぐ）。
    // 前の段が無いときは、下の追加が一意索引で 1 回だけ通る
    if (open) {
      const res = await rest(`profit_watch_alerts?id=eq.${open.id}&rearmed_at=is.null&threshold_yen=eq.${open.threshold}&select=id`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ rearmed_at: nowIso }),
      }).catch(() => null);
      const got = res?.ok ? await res.json().catch(() => null) : null;
      if (!Array.isArray(got) || got.length === 0) {
        row.skipped = "claim_failed";
        // 答えが届かなかった（閉じたかどうか分からない）ときだけ、開き直す。0 行なら、ほかの回が閉じた
        if (!Array.isArray(got)) await reopen();
        return;
      }
    }
    // id はこちらで決める（追加できたのに答えだけ届かなかった行を、下で閉じられるように）
    const alertId = crypto.randomUUID();
    const patch = (b: Json) => patchRow(alertId, b);
    const claimRes = await rest("profit_watch_alerts?select=id", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id: alertId, user_id: p.user_id, position_key: key, pair: p.pair, direction: p.direction, quantity: num(p.quantity),
        entry_price: num(p.entry_price), price, usdjpy: e.toYen, pnl_yen: Math.round(pnl), threshold_yen: move.level * STEP_YEN,
      }),
    }).catch(() => null);
    const claimed = claimRes?.ok ? await claimRes.json().catch(() => null) : null;
    if (!Array.isArray(claimed) || claimed.length !== 1) {
      row.skipped = "claim_failed";
      if (claimRes && !claimRes.bodyUsed) await claimRes.body?.cancel();
      await patch({ status: "failed", rearmed_at: nowIso, error: "claim_failed" }).catch(() => {});
      await reopen();
      return;
    }
    // プッシュはメールより先。つまずいても、メールは続ける
    try {
      const pushed = await pushToUser(String(p.user_id), {
        title: mail.subject.replace(/^【(.+?)】/, "$1: "),
        body: `含み益 ${yen(pnl)}・今の値段 ${price}`,
        url: "/",
        tag: `profit-${key}`,
      });
      if (pushed !== null) {
        row.push = pushed;
        await patch({ push_result: pushed.slice(0, 200) }).catch(() => {});
      }
    } catch (err) {
      row.push = "error";
      await patch({ push_result: `error ${String(err).slice(0, 180)}` }).catch(() => {});
    }
    if (!resendKey || !to) {
      await patch({ status: "skipped", error: !resendKey ? "no_resend_key" : "no_email" });
      row.mail = "skipped";
      return;
    }
    const wait = lastSend + SEND_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    const sent = await sendMail(resendKey, from, to, mail);
    lastSend = Date.now();
    if (sent.ok) {
      await patch({ status: "sent", mail_id: sent.id });
      row.mail = "sent";
      row.told_yen = move.level * STEP_YEN;
    } else {
      await patch({ status: "failed", rearmed_at: new Date().toISOString(), error: sent.error });
      await reopen();
      row.mail = "failed";
    }
  };
  for (const e of evaluated) {
    const { p, key, price, pnl } = e;
    const row: Json = {
      key, symbol: p.symbol, pair: p.pair, direction: p.direction, quantity: num(p.quantity), entry_price: num(p.entry_price),
      price, to_yen: e.toYen, pnl_yen: Math.round(pnl), quote_age_s: Math.round((nowMs - e.quote.ts) / 1000), price_source: e.quote.source,
      step: stepOf(pnl),
    };
    results.push(row);
    // 1 つでつまずいても、ほかのポジションは続ける
    try {
      await step(e, row);
    } catch (err) {
      row.error = redact(err instanceof Error ? err.message : String(err));
    }
  }

  return json({ ok: true, version: FUNCTION_VERSION, mode: dryRun ? "check" : "watch", step_yen: STEP_YEN, positions: positions.length, results });
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ ok: false, error: "サーバー設定エラー" }, 500);

  // 認証: 他の見張りと同じ sweep token
  const sweepToken = req.headers.get("x-sweep-token") ?? "";
  const tokenRes = await fetch(`${supabaseUrl}/rest/v1/rpc/track_outcomes_sweep_token`, {
    method: "POST",
    headers: { Authorization: `Bearer ${serviceRoleKey}`, apikey: serviceRoleKey, "Content-Type": "application/json" },
    body: "{}",
  });
  const expected = tokenRes.ok ? await tokenRes.json().catch(() => null) : null;
  if (!sweepToken || typeof expected !== "string" || expected.length === 0 || !constantTimeEqual(sweepToken, expected)) {
    return json({ ok: false, error: "認証に失敗しました" }, 401);
  }

  const body = await req.json().catch(() => null);
  const work = watch(supabaseUrl, serviceRoleKey, isRecord(body) && body.mode === "check");
  // 呼び出し側が待ち切れずに切っても、記録と送信を最後まで終わらせる
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
  runtime?.waitUntil?.(work.catch(() => {}));
  return await work;
});
