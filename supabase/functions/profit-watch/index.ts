// profit-watch: 楽天証券で保有中のポジション（public.watched_positions）を
// 1分おきに今の値段で評価し、含み益が閾値（既定 5000 円）以上になったら
// メールで知らせる。
//
// 2026-12-16 のオーナーの依頼: 「僕の今の FX とか…ポジションを常に把握しておいて、
// 利益が5000以上になったら、教えて、通知ちょうだい」「2分に1回ぐらい確認できない？」。
// 2026-12-19 に本番へ入れる OK（「入れる」）。
//
// - ポジション: 約定メールを読む1時間ごとの見張りが replace_watched_positions で丸ごと書き直す。
// - 値段: Swissquote の公開価格（キー不要。live-chart・signal-alerts と同じ出どころ）。
//   買いは bid、売りは ask で評価（決済するときの値段）。金は取れなければ gold_tick_bars の最新。
// - 円換算: 決済通貨が JPY ならそのまま、USD などは その通貨/JPY の仲値。
// - 通知: 同じポジションには、含み益が閾値を下回るまで 1 通だけ（profit_watch_alerts）。
// - 手数料・スワップは入れない。楽天証券の画面の評価損益とは少しずれることがある。
//
// 呼び方: pg_cron が毎分 {"mode":"watch"} で、x-sweep-token 付きで呼ぶ。
// {"mode":"check"} は計算だけしてメールも記録もしない（確かめ用）。

type Json = Record<string, unknown>;
type Quote = { bid: number; ask: number; mid: number; ts: number; source: string };

const THRESHOLD_DEFAULT = 5000;
const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "Sextant <alerts@fx-tactical.jp>";
const FUNCTION_VERSION = "profit-watch v1 (2026-12-19)";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

const constantTimeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

// Swissquote: [{topo, spreadProfilePrices: [{spreadProfile, bid, ask}], ts}]。
// "standard" のプロファイルがあればそれ、なければ最初の一つ（live-chart/logic.ts parseSwissquote と同じ）。
export const parseSwissquote = (body: unknown): Quote | null => {
  if (!Array.isArray(body)) return null;
  let first: Quote | null = null;
  for (const platform of body) {
    if (!isRecord(platform) || !Array.isArray(platform.spreadProfilePrices)) continue;
    const profiles = platform.spreadProfilePrices.filter(isRecord);
    const make = (p: Json | undefined): Quote | null => {
      const bid = num(p?.bid), ask = num(p?.ask), ts = num(platform.ts);
      if (bid === null || ask === null || ts === null || bid <= 0 || ask < bid) return null;
      return { bid, ask, mid: (bid + ask) / 2, ts, source: "swissquote" };
    };
    const std = make(profiles.find((x) => x.spreadProfile === "standard"));
    if (std) return std;
    first ??= make(profiles[0]);
  }
  return first;
};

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

export const positionKey = (p: Json): string =>
  [p.broker, p.pair, p.direction, String(num(p.entry_price)), new Date(String(p.opened_at)).toISOString(), String(num(p.quantity))].join("|");

// 含み益（円）。買いは bid、売りは ask で決済した場合。
export const pnlYen = (
  direction: string,
  entry: number,
  quote: Quote,
  quantity: number,
  multiplier: number,
  toYen: number,
): { price: number; pnl: number } => {
  const price = direction === "BUY" ? quote.bid : quote.ask;
  const sign = direction === "BUY" ? 1 : -1;
  return { price, pnl: sign * (price - entry) * quantity * multiplier * toYen };
};

const yen = (n: number) => `${n >= 0 ? "+" : "−"}${Math.round(Math.abs(n)).toLocaleString("ja-JP")}円`;
const jst = (ms: number) =>
  new Date(ms).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

const unitLabel = (broker: string, quantity: number) =>
  broker === "rakuten_cfd" ? `${quantity}枚` : `${quantity.toLocaleString("ja-JP")}通貨`;

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ ok: false, error: "サーバー設定エラー" }, 500);
  const serviceHeaders = { Authorization: `Bearer ${serviceRoleKey}`, apikey: serviceRoleKey, "Content-Type": "application/json" };
  const rest = (path: string, init: RequestInit = {}) =>
    fetch(`${supabaseUrl}/rest/v1/${path}`, { ...init, headers: { ...serviceHeaders, ...(init.headers ?? {}) } });

  // 認証: 他の見張りと同じ sweep token
  const sweepToken = req.headers.get("x-sweep-token") ?? "";
  const tokenRes = await rest("rpc/track_outcomes_sweep_token", { method: "POST", body: "{}" });
  const expected = tokenRes.ok ? await tokenRes.json().catch(() => null) : null;
  if (!sweepToken || typeof expected !== "string" || expected.length === 0 || !constantTimeEqual(sweepToken, expected)) {
    return json({ ok: false, error: "認証に失敗しました" }, 401);
  }

  const body = await req.json().catch(() => ({})) as Json;
  const dryRun = body.mode === "check";
  const threshold = num(Deno.env.get("PROFIT_WATCH_THRESHOLD_YEN")) ?? THRESHOLD_DEFAULT;
  const nowMs = Date.now();

  const posRes = await rest("watched_positions?select=*&order=opened_at.asc");
  if (!posRes.ok) return json({ ok: false, error: "read_positions_failed", status: posRes.status }, 500);
  const positions = ((await posRes.json().catch(() => [])) as unknown[]).filter(isRecord);
  if (positions.length === 0) return json({ ok: true, version: FUNCTION_VERSION, positions: 0 });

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

  const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";
  const from = Deno.env.get("ALERT_FROM") || DEFAULT_FROM;
  const emailCache = new Map<string, string | null>();
  const userEmail = async (userId: string): Promise<string | null> => {
    if (emailCache.has(userId)) return emailCache.get(userId) ?? null;
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { headers: serviceHeaders });
    const b = res.ok ? await res.json().catch(() => null) : null;
    const email = isRecord(b) && typeof b.email === "string" && b.email.length > 0 ? b.email : null;
    emailCache.set(userId, email);
    return email;
  };

  const results: Json[] = [];
  const totals = new Map<string, number>();
  const evaluated: { p: Json; key: string; price: number; pnl: number; toYen: number | null; quote: Quote }[] = [];

  for (const p of positions) {
    const pair = String(p.pair).toUpperCase();
    const quoteCcy = pair.split("/")[1];
    const q = quotes.get(pair);
    const conv = quoteCcy === "JPY" ? null : quotes.get(`${quoteCcy}/JPY`);
    const entry = num(p.entry_price), qty = num(p.quantity), mult = num(p.multiplier) ?? 1;
    const key = positionKey(p);
    if (!q || entry === null || qty === null || (quoteCcy !== "JPY" && !conv)) {
      results.push({ key, pair, error: "no_price" });
      continue;
    }
    const toYen = quoteCcy === "JPY" ? 1 : conv!.mid;
    const { price, pnl } = pnlYen(String(p.direction), entry, q, qty, mult, toYen);
    evaluated.push({ p, key, price, pnl, toYen: quoteCcy === "JPY" ? null : toYen, quote: q });
    const uid = String(p.user_id);
    totals.set(uid, (totals.get(uid) ?? 0) + pnl);
  }

  for (const e of evaluated) {
    const { p, key, price, pnl } = e;
    const row: Json = {
      key, symbol: p.symbol, pair: p.pair, direction: p.direction, quantity: num(p.quantity), entry_price: num(p.entry_price),
      price, to_yen: e.toYen, pnl_yen: Math.round(pnl), quote_age_s: Math.round((nowMs - e.quote.ts) / 1000), price_source: e.quote.source,
    };
    if (dryRun) {
      results.push(row);
      continue;
    }
    // 今「通知済みで下回るのを待っている」記録
    const armedRes = await rest(`profit_watch_alerts?select=id&position_key=eq.${encodeURIComponent(key)}&rearmed_at=is.null&limit=1`);
    const armed = armedRes.ok ? ((await armedRes.json().catch(() => [])) as unknown[]) : [];
    const alreadyNotified = Array.isArray(armed) && armed.length > 0;

    if (pnl < threshold) {
      if (alreadyNotified) {
        await rest(`profit_watch_alerts?position_key=eq.${encodeURIComponent(key)}&rearmed_at=is.null`, {
          method: "PATCH", body: JSON.stringify({ rearmed_at: new Date(nowMs).toISOString() }),
        });
        row.rearmed = true;
      }
      results.push(row);
      continue;
    }
    if (alreadyNotified) {
      row.skipped = "already_notified";
      results.push(row);
      continue;
    }
    // 記録を先に取る（同じ key の未解除は一意索引で 1 行だけ。二重送信を防ぐ）
    const claimRes = await rest("profit_watch_alerts", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_id: p.user_id, position_key: key, pair: p.pair, direction: p.direction, quantity: num(p.quantity),
        entry_price: num(p.entry_price), price, usdjpy: e.toYen, pnl_yen: Math.round(pnl), threshold_yen: threshold,
      }),
    });
    const claimed = claimRes.ok ? await claimRes.json().catch(() => null) : null;
    const alertId = Array.isArray(claimed) && isRecord(claimed[0]) ? String(claimed[0].id) : null;
    if (!alertId) {
      await claimRes.body?.cancel().catch(() => {});
      row.skipped = "claim_failed";
      results.push(row);
      continue;
    }
    const patch = (b: Json) => rest(`profit_watch_alerts?id=eq.${alertId}`, { method: "PATCH", body: JSON.stringify(b) });
    const to = await userEmail(String(p.user_id));
    if (!resendKey || !to) {
      await patch({ status: "skipped", error: !resendKey ? "no_resend_key" : "no_email" });
      row.mail = "skipped";
      results.push(row);
      continue;
    }
    const dir = p.direction === "BUY" ? "買い" : "売り";
    const qty = num(p.quantity) ?? 0;
    const label = `${p.symbol} ${dir}${unitLabel(String(p.broker), qty)}`;
    const total = totals.get(String(p.user_id)) ?? pnl;
    const subject = `【含み益${threshold.toLocaleString("ja-JP")}円以上】${label} ${yen(pnl)}`;
    const lines = [
      `${label} の含み益が ${threshold.toLocaleString("ja-JP")}円 以上になりました。`,
      "",
      `含み益: ${yen(pnl)}`,
      `建値: ${num(p.entry_price)}（${jst(Date.parse(String(p.opened_at)))}）`,
      `今の値段: ${price}（${p.direction === "BUY" ? "売りの値段 bid" : "買いの値段 ask"}）`,
      ...(e.toYen ? [`円換算: ${String(p.pair).split("/")[1]}/JPY ${e.toYen.toFixed(3)}`] : []),
      `時刻: ${jst(nowMs)}`,
      evaluated.length > 1 ? `見張り中のポジション全体の含み益: ${yen(total)}` : "",
      "",
      "値段は Swissquote の公開価格で計算しています。楽天証券の画面の評価損益とは少しずれることがあります。手数料・スワップは入っていません。",
      "同じポジションについては、含み益がいったん下回ってからまた超えたときに、もう一度お知らせします。",
      "",
      "FX Tactical Analyzer（含み益の見張り）",
    ].filter((l, i, a) => !(l === "" && a[i - 1] === ""));
    try {
      const res = await fetch(RESEND_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject, text: lines.join("\n") }),
        signal: AbortSignal.timeout(15_000),
      });
      const b = await res.json().catch(() => null) as Json | null;
      if (res.ok && b && typeof b.id === "string") {
        await patch({ status: "sent", mail_id: b.id });
        row.mail = "sent";
      } else {
        const msg = b && typeof b.message === "string" ? b.message : "";
        // 送れなかったら、次の回にもう一度試す（rearmed_at を入れて、この記録を解除）
        await patch({ status: "failed", rearmed_at: new Date().toISOString(), error: `${res.status} ${msg}`.replace(/[^\s()<>"',;:]+@[^\s()<>"',;:]+/g, "[email]").slice(0, 300) });
        row.mail = "failed";
      }
    } catch (err) {
      await patch({ status: "failed", rearmed_at: new Date().toISOString(), error: String(err instanceof Error ? err.message : err).slice(0, 300) });
      row.mail = "failed";
    }
    results.push(row);
  }

  return json({ ok: true, version: FUNCTION_VERSION, mode: dryRun ? "check" : "watch", threshold_yen: threshold, positions: positions.length, results });
});
