// fill-ingest: 楽天証券の約定メールを、届いて数分で見張りの表（public.watched_positions）に入れる受け口。
//
// 2026-12-29 のオーナーの依頼: 「常に、楽天証券の Gmail、把握しておいて、僕のポジションが、プラス5000円ごとに通知ちょうだい。」
// それまでは、約定メールを1時間ごとに読み直す予定（この repo の外）だけが表を書いていたので、1時間より短い取引は
// 表に一度も入らず、含み益のお知らせ（profit-watch）が出なかった（2026-12-28・29）。
//
// - 送り手: オーナーの Google アカウントで動く Apps Script（scripts/gmail-fill-push/）。1分おきに Gmail を見て、
//   新しい約定メールの本文をここへ送る。
// - 認証: Apps Script の ScriptApp.getIdentityToken()（Google の ID トークン）。Google の公開鍵で確かめ、
//   メールアドレスが public.fill_ingest_clients にある人だけ受ける。そのアドレスで最初に来たトークンの aud
//   （その Apps Script の印）を覚え、以後は同じ aud だけを受ける（別のアプリのトークンを使い回させない）。
//   共有の秘密の文字列は使わない。
// - 書き込み: rpc ingest_broker_fill（1通 = 1行。同じメールは二度入らない。1時間ごとの読み直しがもう表に入れた
//   約定は、二度は数えない）。
// - 送り手の from は信じない（トークンで人を確かめる）。本文は読むだけのデータ。
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";
import { parseFillMail } from "./logic.ts";

const FUNCTION_VERSION = "fill-ingest v1 (2026-12-29)";
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const MAX_MESSAGES = 60;
const MAX_BODY = 20_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ ok: false, error: "サーバー設定エラー" }, 500);
  const headers = { Authorization: `Bearer ${serviceRoleKey}`, apikey: serviceRoleKey, "Content-Type": "application/json" };
  const rest = (path: string, init: RequestInit = {}) =>
    fetch(`${supabaseUrl}/rest/v1/${path}`, { ...init, headers: { ...headers, ...((init.headers ?? {}) as Record<string, string>) } });

  // 1. 人を確かめる
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ ok: false, error: "no_token" }, 401);
  let email = "", aud = "";
  try {
    const { payload } = await jwtVerify(token, GOOGLE_JWKS, { issuer: ["https://accounts.google.com", "accounts.google.com"] });
    if (payload.email_verified !== true || typeof payload.email !== "string") return json({ ok: false, error: "email_not_verified" }, 401);
    email = payload.email.toLowerCase();
    aud = Array.isArray(payload.aud) ? String(payload.aud[0]) : String(payload.aud ?? "");
  } catch {
    return json({ ok: false, error: "bad_token" }, 401);
  }
  const cRes = await rest(`fill_ingest_clients?select=email,user_id,aud&email=eq.${encodeURIComponent(email)}`);
  const clients = cRes.ok ? await cRes.json().catch(() => null) : null;
  const client = Array.isArray(clients) && isRecord(clients[0]) ? clients[0] : null;
  if (!client) return json({ ok: false, error: "not_allowed" }, 403);
  if (client.aud === null || client.aud === undefined || client.aud === "") {
    // 最初の1回: この Apps Script の印を覚える（まだ空のときだけ）
    const pin = await rest(`fill_ingest_clients?email=eq.${encodeURIComponent(email)}&aud=is.null`, {
      method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ aud, last_seen_at: new Date().toISOString() }),
    });
    const pinned = pin.ok ? await pin.json().catch(() => null) : null;
    if (!Array.isArray(pinned) || pinned.length !== 1) return json({ ok: false, error: "pin_failed" }, 409);
  } else if (client.aud !== aud) {
    return json({ ok: false, error: "other_app" }, 403);
  } else {
    const seen = await rest(`fill_ingest_clients?email=eq.${encodeURIComponent(email)}`, {
      method: "PATCH", body: JSON.stringify({ last_seen_at: new Date().toISOString() }),
    });
    await seen.body?.cancel();
  }
  const userId = String(client.user_id);

  // 2. メールを読む（古い約定から順に）
  const body = await req.json().catch(() => null);
  const messages = isRecord(body) && Array.isArray(body.messages) ? body.messages.filter(isRecord).slice(0, MAX_MESSAGES) : [];
  const parsed = messages.map((m) => {
    const id = typeof m.id === "string" ? m.id.slice(0, 100) : "";
    const res = parseFillMail(String(m.subject ?? "").slice(0, 300), String(m.body ?? "").slice(0, MAX_BODY));
    return { id, res };
  });
  parsed.sort((a, b) => (a.res.ok ? a.res.fill.executedAt : "").localeCompare(b.res.ok ? b.res.fill.executedAt : ""));

  // 3. 表に入れる
  const results: Record<string, unknown>[] = [];
  for (const { id, res } of parsed) {
    if (!id) {
      results.push({ id, result: "no_id" });
      continue;
    }
    if (!res.ok) {
      results.push({ id, result: res.reason });
      continue;
    }
    const f = res.fill;
    const r = await rest("rpc/ingest_broker_fill", {
      method: "POST",
      body: JSON.stringify({
        p_user: userId, p_message_id: id, p_broker: f.broker, p_symbol: f.symbol, p_pair: f.pair, p_action: f.action,
        p_side: f.side, p_quantity: f.quantity, p_price: f.price, p_executed_at: f.executedAt, p_order_no: f.orderNo,
      }),
    });
    const out = r.ok ? await r.json().catch(() => null) : null;
    if (!r.ok) await r.body?.cancel();
    results.push({ id, result: r.ok ? out : `rpc_failed_${r.status}`, symbol: f.symbol, action: f.action, side: f.side, quantity: f.quantity, executed_at: f.executedAt });
  }
  const failed = results.some((x) => typeof x.result === "string" && x.result.startsWith("rpc_failed"));
  // 失敗が1つでもあれば 500 を返し、送り手（Apps Script）は次の回にもう一度送る（同じメールは二度入らない）
  return json({ ok: !failed, version: FUNCTION_VERSION, received: messages.length, results }, failed ? 500 : 200);
});
