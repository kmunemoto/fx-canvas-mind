// web-push: この端末でプッシュ通知を受け取る・やめる・試す（設定画面から呼ぶ）。
//
// 2026-12-31 のオーナーの依頼: 「duetからmuseみたいな感じでプッシュ通知ほしい、利益の通知」→「作って」。
// 通知そのものは profit-watch が、メールと同じ段で送る（_shared/web-push.ts）。ここは購読の出し入れだけ。
//
// action:
//   "public-key"  — VAPID の公開鍵（無ければ、ここで鍵の組を作って Vault に入れる）
//   "status"      — この人の購読の数と、渡された endpoint が登録済みか
//   "subscribe"   — {subscription: {endpoint, keys: {p256dh, auth}}} を登録（同じ endpoint は上書き）
//   "unsubscribe" — {endpoint} を消す（本人の行だけ）
//   "test"        — この人の購読すべてに、試しの通知を1通
// どれもログインした本人だけ（Supabase の JWT を auth/v1/user で確かめる）。
import { generateVapidKeys, isAllowedPushEndpoint, sendWebPush, type VapidKeys } from "../_shared/web-push.ts";

const FUNCTION_VERSION = "web-push v1 (2026-12-31)";
const SUBJECT = "mailto:alerts@fx-tactical.jp";
const MAX_SUBSCRIPTIONS_PER_USER = 10;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ ok: false, error: "サーバー設定エラー" }, 500);
  const headers = { Authorization: `Bearer ${serviceRoleKey}`, apikey: serviceRoleKey, "Content-Type": "application/json" };
  const rest = (path: string, init: RequestInit = {}) =>
    fetch(`${supabaseUrl}/rest/v1/${path}`, { ...init, headers: { ...headers, ...((init.headers ?? {}) as Record<string, string>) } });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ ok: false, error: "login_required" }, 401);
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { Authorization: authHeader, apikey: anonKey } });
  const user = userRes.ok ? await userRes.json().catch(() => null) : null;
  if (!isRecord(user) || typeof user.id !== "string") return json({ ok: false, error: "login_required" }, 401);
  const userId = user.id;

  const body = await req.json().catch(() => null);
  const action = isRecord(body) ? body.action : null;

  const vapidKeys = async (create: boolean): Promise<VapidKeys | null> => {
    const r = await rest("rpc/get_web_push_vapid_keys", { method: "POST", body: "{}" });
    const rows = r.ok ? await r.json().catch(() => null) : null;
    const row = Array.isArray(rows) && isRecord(rows[0]) ? rows[0] : null;
    if (row && typeof row.public_key === "string" && typeof row.private_key === "string") {
      return { publicKey: row.public_key, privateKey: row.private_key };
    }
    if (!create) return null;
    const made = await generateVapidKeys();
    const init = await rest("rpc/init_web_push_vapid_keys", { method: "POST", body: JSON.stringify({ p_public: made.publicKey, p_private: made.privateKey }) });
    await init.body?.cancel();
    if (!init.ok) return null;
    return vapidKeys(false); // 同時に作られた時も、Vault に残った方を使う
  };

  if (action === "public-key") {
    const keys = await vapidKeys(true);
    return keys ? json({ ok: true, publicKey: keys.publicKey }) : json({ ok: false, error: "keys_unavailable" }, 500);
  }

  if (action === "status") {
    const endpoint = isRecord(body) && typeof body.endpoint === "string" ? body.endpoint : null;
    const r = await rest(`push_subscriptions?select=endpoint&user_id=eq.${userId}`);
    const rows = r.ok ? await r.json().catch(() => []) : [];
    const list = Array.isArray(rows) ? rows.filter(isRecord) : [];
    return json({ ok: true, version: FUNCTION_VERSION, count: list.length, thisDevice: endpoint ? list.some((x) => x.endpoint === endpoint) : false });
  }

  if (action === "subscribe") {
    const sub = isRecord(body) && isRecord(body.subscription) ? body.subscription : null;
    const keys = sub && isRecord(sub.keys) ? sub.keys : null;
    const endpoint = sub && typeof sub.endpoint === "string" ? sub.endpoint : "";
    const p256dh = keys && typeof keys.p256dh === "string" ? keys.p256dh : "";
    const auth = keys && typeof keys.auth === "string" ? keys.auth : "";
    if (!isAllowedPushEndpoint(endpoint) || endpoint.length > 1000 || !/^[A-Za-z0-9_-]{80,100}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,32}$/.test(auth)) {
      return json({ ok: false, error: "bad_subscription" }, 400);
    }
    const count = await rest(`push_subscriptions?select=id&user_id=eq.${userId}`);
    const existing = count.ok ? await count.json().catch(() => []) : [];
    if (Array.isArray(existing) && existing.length >= MAX_SUBSCRIPTIONS_PER_USER) {
      // いちばん古い購読を消して入れ替える
      const old = await rest(`push_subscriptions?select=id&user_id=eq.${userId}&order=created_at.asc&limit=1`);
      const o = old.ok ? await old.json().catch(() => []) : [];
      if (Array.isArray(o) && isRecord(o[0])) await (await rest(`push_subscriptions?id=eq.${o[0].id}`, { method: "DELETE" })).body?.cancel();
    }
    const ua = (req.headers.get("user-agent") ?? "").slice(0, 300);
    const up = await rest("push_subscriptions?on_conflict=endpoint", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ user_id: userId, endpoint, p256dh, auth, user_agent: ua, fail_count: 0, last_error: null }),
    });
    await up.body?.cancel();
    if (!up.ok) return json({ ok: false, error: "save_failed" }, 500);
    return json({ ok: true });
  }

  if (action === "unsubscribe") {
    const endpoint = isRecord(body) && typeof body.endpoint === "string" ? body.endpoint : "";
    if (!endpoint) return json({ ok: false, error: "no_endpoint" }, 400);
    const del = await rest(`push_subscriptions?user_id=eq.${userId}&endpoint=eq.${encodeURIComponent(endpoint)}`, { method: "DELETE" });
    await del.body?.cancel();
    return json({ ok: del.ok });
  }

  if (action === "test") {
    const keys = await vapidKeys(false);
    if (!keys) return json({ ok: false, error: "keys_unavailable" }, 500);
    const r = await rest(`push_subscriptions?select=id,endpoint,p256dh,auth&user_id=eq.${userId}`);
    const rows = r.ok ? await r.json().catch(() => []) : [];
    const subs = Array.isArray(rows) ? rows.filter(isRecord) : [];
    let sent = 0;
    for (const s of subs) {
      const res = await sendWebPush(
        { endpoint: String(s.endpoint), p256dh: String(s.p256dh), auth: String(s.auth) },
        { title: "Sextant のテスト通知", body: "この端末に、含み益のお知らせが届きます。", url: "/", tag: "web-push-test" },
        keys,
        { subject: SUBJECT, ttlSec: 600 },
      );
      if (res.ok) {
        sent++;
        await (await rest(`push_subscriptions?id=eq.${s.id}`, { method: "PATCH", body: JSON.stringify({ last_success_at: new Date().toISOString(), fail_count: 0 }) })).body?.cancel();
      } else if (res.gone) {
        await (await rest(`push_subscriptions?id=eq.${s.id}`, { method: "DELETE" })).body?.cancel();
      } else {
        await (await rest(`push_subscriptions?id=eq.${s.id}`, { method: "PATCH", body: JSON.stringify({ last_error: res.error, last_error_at: new Date().toISOString() }) })).body?.cancel();
      }
    }
    return json({ ok: true, subscriptions: subs.length, sent });
  }

  return json({ ok: false, error: "unknown_action" }, 400);
});
