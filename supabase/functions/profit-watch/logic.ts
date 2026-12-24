// profit-watch の決まりと文（外への通信は index.ts）。
//
// v1（2026-12-19、別の Claude が作って本番に入れたもの）は「含み益が 5,000円 以上になったら 1 通。下回ってまた
// 超えたら、もう 1 通」で、2026-12-21 には 5,000円 のまわりの上下で、同じポジションに 3 時間で 14 通出た。
// v3 は 5,000円刻み（2026-12-24 のオーナーの依頼: 「利益をやっぱり5000円刻みでメールで報告するようにして。」）:
// - ポジションごとに、含み益が 5,000円・10,000円・15,000円…に届くたびに 1 通。
//   1 回の計算で何段も上がったら、いちばん上の段の 1 通だけ。
// - 同じ金額をもう一度知らせるのは、含み益がそこから 5,000円 より多く減って、また届いたときだけ
//   （段の境目で上下して、同じメールが何通も出るのを防ぐ）。減ったときはメールしない。

export type Json = Record<string, unknown>;
export type Quote = { bid: number; ask: number; mid: number; ts: number; source: string };

/** お知らせの刻み（円） */
export const STEP_YEN = 5000;

export const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

export const num = (v: unknown): number | null => {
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

/** 表の書き直しで id が変わっても、同じ建玉は同じ key */
export const positionKey = (p: Json): string =>
  [p.broker, p.pair, p.direction, String(num(p.entry_price)), new Date(String(p.opened_at)).toISOString(), String(num(p.quantity))].join("|");

/** 含み益（円）。pnl は決済するときの値段（買いは bid、売りは ask）、pnlMid は仲値で */
export const pnlYen = (
  direction: string,
  entry: number,
  quote: Quote,
  quantity: number,
  multiplier: number,
  toYen: number,
): { price: number; pnl: number; pnlMid: number } => {
  const price = direction === "BUY" ? quote.bid : quote.ask;
  const sign = direction === "BUY" ? 1 : -1;
  const at = (x: number) => sign * (x - entry) * quantity * multiplier * toYen;
  return { price, pnl: at(price), pnlMid: at(quote.mid) };
};

/** 含み益が何段目か: 5,000円で 1、10,000円で 2。5,000円未満は 0、マイナスは -1 以下。円の単位に丸めてから数える（メールに出す数字と同じ） */
export const stepOf = (pnl: number): number => Math.floor(Math.round(pnl) / STEP_YEN) + 0; // (+ 0: -0 を 0 に)

export type Move = { kind: "mail"; level: number } | { kind: "lower"; level: number } | { kind: "stay" };

/**
 * いまの段 level（前に知らせた段。0 = まだ無い）から、この回にすること。
 * - 上の段に届いた → その段のメール。
 * - 段の金額から 5,000円 より多く減った → メールせずに段を下げる（下げた段より上に、また届いたら知らせる）。
 *   売値と買値の差が広がっただけで下げないように、仲値で見ても減っているときだけ。
 */
export const moveOf = (level: number, pnl: number, pnlMid: number): Move => {
  const up = stepOf(pnl);
  if (up >= 1 && up > level) return { kind: "mail", level: up };
  const down = stepOf(Math.max(pnl, pnlMid));
  if (level >= 1 && down < level - 1) return { kind: "lower", level: Math.max(down + 1, 0) };
  return { kind: "stay" };
};

/** profit_watch_alerts の解除されていない行の threshold_yen（いまの段の金額）から、段を読む */
export const levelOf = (thresholdYen: unknown): number => Math.max(0, Math.floor((num(thresholdYen) ?? 0) / STEP_YEN));

const yenPlain = (n: number) => `${Math.round(n).toLocaleString("ja-JP")}円`;
export const yen = (n: number) => `${Math.round(n) >= 0 ? "+" : "−"}${Math.round(Math.abs(n)).toLocaleString("ja-JP")}円`;
export const jst = (ms: number) =>
  new Date(ms).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

const unitLabel = (broker: string, quantity: number) =>
  broker === "rakuten_cfd" ? `${quantity}枚` : `${quantity.toLocaleString("ja-JP")}通貨`;

export const positionLabel = (p: Json): string =>
  `${p.symbol} ${p.direction === "BUY" ? "買い" : "売り"}${unitLabel(String(p.broker), num(p.quantity) ?? 0)}`;

/** 段 level のお知らせのメール */
export const renderProfitMail = (o: {
  position: Json;
  level: number;
  pnl: number;
  price: number;
  /** price が仲値（金の、毎分の記録の値）のとき true。ふだんは決済するときの値段 */
  midPrice?: boolean;
  /** 円換算に使った 決済通貨/JPY の仲値（決済通貨が JPY なら null） */
  toYen: number | null;
  nowMs: number;
  /** 見張り中のポジション全体（この人の分）。1 つだけなら null */
  total: { pnl: number; without: number } | null;
}): { subject: string; text: string } => {
  const { position: p, level, pnl, price, midPrice, toYen, nowMs, total } = o;
  const label = positionLabel(p);
  const amount = yenPlain(level * STEP_YEN);
  const lines = [
    `${label} の含み益が ${amount} 以上になりました（${yenPlain(STEP_YEN)}ごとのお知らせ）。`,
    "",
    `含み益: ${yen(pnl)}`,
    `建値: ${num(p.entry_price)}（${jst(Date.parse(String(p.opened_at)))}）`,
    `今の値段: ${price}（${midPrice ? "売りと買いの真ん中の値段" : p.direction === "BUY" ? "売りの値段 bid" : "買いの値段 ask"}）`,
    ...(toYen === null ? [] : [`円換算: ${String(p.pair).toUpperCase().split("/")[1]}/JPY ${toYen.toFixed(3)}`]),
    `時刻: ${jst(nowMs)}`,
    ...(total ? [`見張り中のポジション全体の含み損益: ${yen(total.pnl)}${total.without > 0 ? `（値段が取れなかった ${total.without}件は入っていません）` : ""}`] : []),
    "",
    `さらに増えて ${yenPlain((level + 1) * STEP_YEN)} に届いたら、またお知らせします。減ったときはお知らせしません。`,
    `同じ金額をもう一度お知らせするのは、含み益がその金額から ${yenPlain(STEP_YEN)} より多く減って、また届いたときだけです。`,
    "",
    "ポジションの一覧は、1時間ごとに読み直しています。決済してから1時間ほどは、もう決済したポジションのお知らせが届くことがあります。",
    "値段は Swissquote の公開価格で計算しています。楽天証券の画面の評価損益とは少しずれることがあります。手数料・スワップは入っていません。",
    "",
    "FX Tactical Analyzer（含み益の見張り）",
  ];
  return { subject: `【含み益${amount}以上】${label} ${yen(pnl)}`, text: lines.join("\n") };
};
