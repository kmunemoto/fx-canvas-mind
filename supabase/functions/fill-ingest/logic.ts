// fill-ingest の読み取り（外への通信は index.ts）。
//
// 楽天証券の約定メール（tradesys@rakuten-sec.co.jp）の本文から、1件の約定を読む。
// 2026-12-29 のオーナーの依頼: 「常に、楽天証券の Gmail、把握しておいて、僕のポジションが、プラス5000円ごとに通知ちょうだい。」
// 1時間ごとの読み直しだけでは、短い取引（18分で決済など）が見張りに入らなかったので、
// メールが届いて数分で見張りの表（watched_positions）に入れるために作った。
//
// 読む形（2026-12-16・12-18 のメールで確かめた）:
//   楽天CFD: [約定内容] 口座区分：商品CFD / 新規決済区分：新規 / 売買区分：買 / 銘柄：金 / 約定数量：9 / 約定価格：3688.3 / 約定日時：2026/12/16 14:36
//   楽天FX : [約定内容] 新規決済区分： 新規 / 通貨ペア： 豪ドル/ドル / 売買区分： 売 / 約定数量： 10,000 / 約定レート： 0.64519 / 約定日時： 2026/12/18 10:02
//   どちらも [注文内容] に 注文番号。

export type Fill = {
  broker: "rakuten_cfd" | "rakuten_fx";
  symbol: string;
  /** 値段を取る名前。分からない銘柄は null（記録だけして、表は変えない） */
  pair: string | null;
  action: "open" | "close";
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  /** 約定日時（日本時間、分まで）を ISO で */
  executedAt: string;
  orderNo: string | null;
};

export type ParseResult = { ok: true; fill: Fill } | { ok: false; reason: string };

/** 楽天CFD の銘柄名 → 値段の名前。足すときはここに */
export const CFD_PAIRS: Record<string, string> = { "金": "XAU/USD" };

/** 楽天FX の通貨名 → 通貨コード（長い名前から先に当てる） */
export const FX_CURRENCIES: [string, string][] = [
  ["米ドル", "USD"], ["ユーロ", "EUR"], ["英ポンド", "GBP"], ["ポンド", "GBP"], ["豪ドル", "AUD"], ["NZドル", "NZD"],
  ["ニュージーランドドル", "NZD"], ["カナダドル", "CAD"], ["スイスフラン", "CHF"], ["南アフリカランド", "ZAR"], ["南アランド", "ZAR"],
  ["トルコリラ", "TRY"], ["メキシコペソ", "MXN"], ["人民元", "CNH"], ["香港ドル", "HKD"], ["シンガポールドル", "SGD"],
  ["ノルウェークローネ", "NOK"], ["スウェーデンクローナ", "SEK"], ["ポーランドズロチ", "PLN"], ["ズロチ", "PLN"],
  ["チェココルナ", "CZK"], ["ハンガリーフォリント", "HUF"], ["ロシアルーブル", "RUB"], ["円", "JPY"], ["ドル", "USD"],
];

const currencyCode = (name: string): string | null => {
  const n = name.trim();
  for (const [ja, code] of FX_CURRENCIES) if (n === ja) return code;
  return /^[A-Z]{3}$/.test(n) ? n : null;
};

export const fxPair = (name: string): string | null => {
  const parts = name.split("/");
  if (parts.length !== 2) return null;
  const a = currencyCode(parts[0]), b = currencyCode(parts[1]);
  return a && b && a !== b ? `${a}/${b}` : null;
};

const section = (text: string, start: string, end: string): string => {
  const i = text.indexOf(start);
  if (i < 0) return "";
  const j = text.indexOf(end, i + start.length);
  return text.slice(i + start.length, j < 0 ? undefined : j);
};

/** 「ラベル：値」（全角・半角のコロン、前後の空白を許す）の最初の値 */
export const field = (text: string, label: string): string | null => {
  const m = text.match(new RegExp(`(?:^|\\n)\\s*${label}\\s*[：:]\\s*([^\\n]+)`));
  return m ? m[1].trim() : null;
};

const number = (s: string | null): number | null => {
  if (s === null) return null;
  const n = Number(s.replace(/[,，\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** 「2026/12/16 14:36」→「2026-12-16T14:36:00+09:00」 */
export const jstIso = (s: string | null): string | null => {
  const m = s?.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return null;
  const p = (x: string) => x.padStart(2, "0");
  return `${m[1]}-${p(m[2])}-${p(m[3])}T${p(m[4])}:${m[5]}:${m[6] ?? "00"}+09:00`;
};

export const parseFillMail = (subject: string, body: string): ParseResult => {
  const text = body.replace(/\r\n?/g, "\n");
  const broker = /楽天CFD/.test(subject) || /楽天CFDの注文が約定/.test(text)
    ? "rakuten_cfd"
    : /楽天FX/.test(subject) || /楽天FXの注文が約定/.test(text)
    ? "rakuten_fx"
    : null;
  if (!broker) return { ok: false, reason: "not_a_fill_mail" };
  if (!/注文が約定しました/.test(text)) return { ok: false, reason: "not_a_fill_mail" };
  const done = section(text, "[約定内容]", "[注文内容]");
  if (!done) return { ok: false, reason: "no_fill_section" };
  const order = section(text, "[注文内容]", "\n\n");

  const kind = field(done, "新規決済区分");
  const action = kind === "新規" ? "open" : kind === "決済" ? "close" : null;
  const sideJa = field(done, "売買区分");
  const side = sideJa === "買" ? "BUY" : sideJa === "売" ? "SELL" : null;
  const symbol = broker === "rakuten_cfd" ? field(done, "銘柄") : field(done, "通貨ペア");
  const quantity = number(field(done, "約定数量"));
  const price = number(field(done, broker === "rakuten_cfd" ? "約定価格" : "約定レート"));
  const executedAt = jstIso(field(done, "約定日時"));
  const orderNo = field(order, "注文番号")?.match(/\d+/)?.[0] ?? null;
  if (!action || !side || !symbol || quantity === null || price === null || !executedAt) {
    return { ok: false, reason: "missing_field" };
  }
  const pair = broker === "rakuten_cfd" ? CFD_PAIRS[symbol] ?? null : fxPair(symbol);
  return { ok: true, fill: { broker, symbol, pair, action, side, quantity, price, executedAt, orderNo } };
};
