// Web Push（ブラウザ・iPhone のホーム画面のアプリへのプッシュ通知）を、Web Crypto だけで送る。
//
// 2026-12-31 のオーナーの依頼: 「duetからmuseみたいな感じでプッシュ通知ほしい、利益の通知」→「作って」。
// 含み益のお知らせ（profit-watch）を、メールと同じ段で、ロック画面にも出すために作った。
//
// - 暗号化: RFC 8291（Message Encryption for Web Push）、RFC 8188 の aes128gcm。1 レコードだけ。
// - 送り手の証明: RFC 8292（VAPID）。ES256 の JWT。
// - 鍵: VAPID の鍵の組は、DB の Vault にだけ置く（get_web_push_vapid_keys / init_web_push_vapid_keys）。
//   repo にも、環境変数にも置かない。初めて要るときに web-push 関数がここで作って Vault に入れる。
//
// Deno-free（Web Crypto だけ）。暗号化は、作った時（2026-12-31）に別の実装（http_ece）で復号して確かめた（この repo の外）。
// 送り方とメールとの順番は src/test/profit-watch.test.ts が確かめる。

export type PushSubscriptionKeys = { endpoint: string; p256dh: string; auth: string };
export type VapidKeys = { publicKey: string; privateKey: string }; // どちらも base64url（公開鍵は 65 バイトの非圧縮点、秘密鍵は 32 バイトの d）

const enc = new TextEncoder();

type Bytes = Uint8Array<ArrayBuffer>;

export const b64u = (bytes: Uint8Array): string => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export const unb64u = (s: string): Bytes => {
  const t = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const concat = (...parts: Uint8Array[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};

const hmac = async (key: Bytes, data: Bytes): Promise<Bytes> => {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
};

/** VAPID の鍵の組を作る（初めの 1 回だけ使う） */
export const generateVapidKeys = async (): Promise<VapidKeys> => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]) as CryptoKeyPair;
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  if (!jwk.d) throw new Error("no private key");
  return { publicKey: b64u(raw), privateKey: jwk.d };
};

const vapidSigningKey = async (keys: VapidKeys): Promise<CryptoKey> => {
  const pub = unb64u(keys.publicKey);
  if (pub.length !== 65 || pub[0] !== 4) throw new Error("bad vapid public key");
  return crypto.subtle.importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: keys.privateKey, ext: false },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
};

/** VAPID の Authorization の値（vapid t=<JWT>, k=<公開鍵>）。aud は送り先の origin */
export const vapidAuthorization = async (endpoint: string, keys: VapidKeys, subject: string, nowSec = Math.floor(Date.now() / 1000)): Promise<string> => {
  const header = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSec + 12 * 3600, sub: subject })));
  const unsigned = `${header}.${claims}`;
  // Web Crypto の ECDSA は r||s（64 バイト）で返す。JWT の ES256 も同じ形
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await vapidSigningKey(keys), enc.encode(unsigned)));
  return `vapid t=${unsigned}.${b64u(sig)}, k=${keys.publicKey}`;
};

/**
 * RFC 8291 の aes128gcm で 1 通を暗号化する。salt と送り手の鍵は、試すときだけ外から渡す。
 * 返すのは本文（salt 16 | rs 4 | idlen 1 | keyid 65 | 暗号文）。
 */
export const encryptPayload = async (
  sub: { p256dh: string; auth: string },
  plaintext: Bytes,
  fixed?: { salt: Bytes; senderKeys: CryptoKeyPair },
): Promise<Bytes> => {
  const uaPublic = unb64u(sub.p256dh);
  const authSecret = unb64u(sub.auth);
  if (uaPublic.length !== 65 || authSecret.length < 16) throw new Error("bad subscription keys");
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const sender = fixed?.senderKeys ?? await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", sender.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, sender.privateKey, 256));

  // 鍵の組み合わせ（RFC 8291 3.3、3.4）
  const prkKey = await hmac(authSecret, ecdhSecret);
  const keyInfo = concat(enc.encode("WebPush: info\0"), uaPublic, asPublic, new Uint8Array([1]));
  const ikm = await hmac(prkKey, keyInfo);
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, concat(enc.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, concat(enc.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);

  // 1 レコードだけ: 本文 + 区切り 0x02（詰め物なし）
  const record = concat(plaintext, new Uint8Array([2]));
  const aes = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, aes, record));

  const rs = 4096;
  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, rs);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concat(header, cipher);
};

export type PushResult = { ok: true; status: number } | { ok: false; status: number | null; gone: boolean; error: string };

/** 1 つの購読に 1 通送る。404・410 は「もう無い購読」（gone）。それ以外の失敗は、次の回にまた送る */
export const sendWebPush = async (
  sub: PushSubscriptionKeys,
  payload: Record<string, unknown>,
  keys: VapidKeys,
  opts: { subject: string; ttlSec?: number; urgency?: "very-low" | "low" | "normal" | "high"; topic?: string; fetchImpl?: typeof fetch } = { subject: "mailto:alerts@fx-tactical.jp" },
): Promise<PushResult> => {
  try {
    const body = await encryptPayload(sub, enc.encode(JSON.stringify(payload)));
    const headers: Record<string, string> = {
      Authorization: await vapidAuthorization(sub.endpoint, keys, opts.subject),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(opts.ttlSec ?? 3600),
      Urgency: opts.urgency ?? "high",
    };
    // Topic は base64url で 32 文字まで。同じ Topic の届いていない通知は、新しい方に置き換わる
    if (opts.topic && /^[A-Za-z0-9_-]{1,32}$/.test(opts.topic)) headers.Topic = opts.topic;
    const res = await (opts.fetchImpl ?? fetch)(sub.endpoint, {
      method: "POST",
      headers,
      body,
      signal: typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(10_000) : undefined,
    });
    const text = await res.text().catch(() => "");
    if (res.status >= 200 && res.status < 300) return { ok: true, status: res.status };
    return { ok: false, status: res.status, gone: res.status === 404 || res.status === 410, error: `${res.status} ${text}`.slice(0, 300) };
  } catch (err) {
    return { ok: false, status: null, gone: false, error: (err instanceof Error ? err.message : String(err)).slice(0, 300) };
  }
};

/** 送り先として受けてよい endpoint か（https で、名の知れたプッシュの送り先だけ。ほかへは送らない） */
export const isAllowedPushEndpoint = (endpoint: string): boolean => {
  let u: URL;
  try {
    u = new URL(endpoint);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  const h = u.hostname.toLowerCase();
  return h === "web.push.apple.com" || h === "fcm.googleapis.com" || h.endsWith(".push.services.mozilla.com") ||
    h.endsWith(".notify.windows.com") || h === "android.googleapis.com";
};
