// #391 (docs §8.134): the MACD email on shares — the 1-hour MACD email's rule (v8: _shared/macd-level.ts
// decideZoneOnWindow, the 600 closed bars ending at the bar, the newest 120 bars' pane, 95%) on the hourly bars of
// the 22 US and Japanese shares measured in docs §8.133, read from Yahoo as the live chart reads them
// (live-chart/stocks.ts parseYahooChart, rounded as its history is). The owner (2026-10-31), shown §8.133's numbers:
// 「出す、利確幅はいらない、自分で決める」 — so the email names no stop and no target.
//
// #397 (docs §8.150): from signal-alerts v39 to v40 the email was the ride of the pairs' MACD email
// (_shared/macd-ride.ts; research/macdride-spec.md section 6), the owner's 「5ペア・金・株を全部変える」 and, for the
// shares, 「1時間足の確定ごとに見る」 (2026-11-12): email 1 at the close of the 1-hour bar at which the MACD line came
// into the 90% band of the pane's top (a BUY) or bottom (a SELL), a notice where it was already at 96%, email 2 at the
// first later close at 96%, its rides kept in public.macd_rides.
//
// v40 (docs §8.155; research/macdfade1h-prod-spec.md 2, 3.3, 3.4 and 4.4): the email is the fade, the pairs' MACD
// email on the share's 1-hour bars, in place of the ride, which is stopped (the owner, 2026-11-17:
// 「もうシンプル96%の足できたら逆張りのメールちょうだい」, then 「やっぱりメールの判断1時間足で」; the shares fade too, a
// SELL being a short sale). One email at the close of the bar at which the MACD line (blue) is at 96% or more of the
// top (a SELL) or bottom (a BUY) of the pane of the newest 120 bars, the bar before not at 96%
// (_shared/macd-fade.ts fadeCloseEntryAt, on the 600 closed bars ending at the bar: the one function of the pairs,
// gold and the shares), with the bar's close as the price in; no take-profit and no stop price, nothing sent after it,
// and nothing kept: the decision is the closed bars', worked out again at each read (index.ts stockSweep, stockFade;
// public.macd_rides is neither read nor written). What is here is pure: whether the newest closed bar is fresh and
// its entry (stockFadeClose), and the mail's text. Nothing of the fade is measured on shares, and the mail says so
// with no number (the study's numbers are the five pairs'; docs §8.133's are the 95% rule's and are written nowhere
// here).
//
// v41 (research/macdfade15min-prod-spec.md 2.4 and 3.3): the same fade on the shares' 15-minute bars (Yahoo's `15m`
// over `60d`, STOCKMACD_INTERVALS), the owner's 「メールの判断15分に変更して」 (2026-11-19; the shares too, knowing
// that Yahoo's Tokyo prices come late), kept so by the owner's per-pair decision of the same day (the shares:
// 「15分足のまま（おすすめ）」; the pairs each on their own chart, indicators.ts MACDH_INTERVAL_OF). The regular session's bars open every 15 minutes: in Tokyo 9:00 … 11:15 JST
// (the one opening 11:15 ends at the lunch break, 11:30) and 12:30 … 15:15 (the last ends at the closing auction,
// 15:30); in New York 9:30 … 15:45 local (the last ends at 16:00). Seen in Yahoo's answer of 2026-11-19 (the
// yahoo-probe15 run 44535921376): New York's rows 9:30 to 15:45 and, on the latest finished session, a 16:00 point of
// volume 0; Tokyo's rows 9:00 to 11:15, then an 11:30 row of one price with volume (the morning's closing auction),
// null rows 11:45 to 12:15, and rows 12:30 to 15:15. A bar is closed once Yahoo has priced the share at or after its
// end (meta.regularMarketTime) or a later bar is in its answer, so a feed that lags is waited for. Yahoo is read for a
// share only in the half hour after one of those closes (stockCloseDue), at most once in 50 seconds, until the bar
// is in. How the closing points join the bar before them is parseYahooChart's (live-chart/stocks.ts), unchanged here;
// it is not yet fitted to 15-minute bars (the spec's 3.3 item 6), so no text here says that a session's last bar is
// judged on its closing price.
//
// v42 (research/allstocks-prod-spec.md 2, 3, 4.1 and 7): any share the app's chart search would offer may be followed,
// not only the 22 (the owner, 2026-11-21: 「1で」, 「50銘柄まで（おすすめ）」). The rule's chart is told by the symbol's
// shape (isStockmacdChart: live-chart/stocks.ts isStockSymbol, on the 15-minute chart); which shares may be added, and
// the cap of 50 distinct shares for all users together (STOCKMACD_CAP), are index.ts's `set` (Yahoo's search at the
// time a share is first added) and the database's public.stockmacd_follow. A share outside the 22 is named in its mail
// by the name Yahoo's search gave when it was added (stored in public.signal_alert_stocks, cleaned by stockNameClean),
// or by its code alone; the judgment is unchanged.
//
// v43: one share on another chart. The owner (2026-11-27): 「信越化学工業 のメールは1時間足で判断して」. Shin-Etsu
// Chemical (4063.T) is judged on its 1-hour bars; every other share stays on its 15-minute bars, as in v42. One map
// says it (STOCKMACD_CHART_OF; stockmacdChartOf gives a share's chart, "15min" for a share not in it), and it drives
// what is read (Yahoo's `60m` over `1y` for a 1-hour share, v40's read and the live chart's own of that chart: a
// year of Tokyo's seven 1-hour bars a day, counted, not read here, is well past the 600 closed bars a judgment needs;
// `15m` over `60d` for the others, unchanged), the closes and when a share is due
// (stockCloseDue: a 1-hour share only in the half hour after one of its own 1-hour closes), the bars' ends and breaks
// (stockBarEnd, stockBarBreak), the signal's interval and its rule id (one version a chart: v5 on '15min', unchanged;
// v6 on '1h', stockmacd_12_26_9_w600_1h_fade96of120_in_v6, since v40 wrote v4 on '1h' for every share from 2026-11-18
// to 11-20 and each change of the chart raises the number), and the mail's words. The 1-hour bars, closes, ends and
// breaks are v40's (Tokyo's bars stamped 9:00 … 15:00, the 11:00 bar ending at the lunch break, 11:30, the bar
// stamped 12:00 running 12:30-13:00 and the 15:00 bar ending at the closing auction, 15:30), and on them Yahoo's
// Tokyo prices were measured some 15 minutes late (docs §8.141: the 1-hour reads of 2026-11-06, each bar judged 901 to
// 904 seconds after its close). The subscriptions do not change: a share is followed by its 'stockmacd' '15min' row
// as before (isStockmacdChart, STOCKMACD_INTERVALS: public.stockmacd_follow inserts '15min' rows,
// stockmacd_followed_count and the cap of 50 count them, the screen ticks and unticks them). That row is the follow;
// the chart the share is judged on comes from the map, so the run hands 4063.T's '15min' followers its '1h' signal,
// and their rows of public.signal_alerts carry '1h' and the v6 id. The rule itself is unchanged (the 600 closed bars
// ending at the bar, 96%, the bar before not at 96%, the pane of the newest 120 bars of the chart, the bar's close as
// the price in, no take-profit, no stop, one email). Nothing of the fade is measured on shares, on either chart.
// stockBarsOf takes the chart of the answer it parses (the run passes the share's own, the chart it read); its default
// is the `15m` answer, so a caller that reads every share's `15m` bars (research/allstocks-scan/scan.ts) still gets
// 15-minute bars for 4063.T, not its 15-minute bars ended on the 1-hour grid.
//
// v44: more shares on their own charts. The owner (2026-11-29): 「ホンダは5分足で判断してメール。」, then Mitsubishi
// Corporation (8058.T) on 5-minute bars and Nintendo (7974.T) on 1-hour bars (Nintendo read and judged as 4063.T: v43's
// 1-hour chart, its closes, ends, breaks and v6 id; Lasertec, 6920.T, and Hitachi, 6501.T, stay on 15-minute bars).
// Honda Motor (7267.T) and Mitsubishi Corporation are judged on their 5-minute bars (STOCKMACD_CHART_OF), read as the live chart reads that chart (Yahoo's `5m`
// over `1mo`: some 20 sessions of about 65 bars, counted, not read here, well past the 600 closed bars a judgment
// needs). Its signal's interval is '5min' and its id stockmacd_12_26_9_w600_5min_fade96of120_in_v7 (7: each new chart
// raises the number). Their follows stay their '15min' rows, as 4063.T's. Yahoo's 5-minute answers for 7267.T and
// 8058.T, as read on 2026-11-29 (the rows' times and whether a row has a price or volume only, no price kept; the same
// for both): Tokyo's rows 9:00 to
// 15:30 every 5 minutes, the 9:00 row empty on both sessions read, an 11:30 row with a price and volume (the morning's
// closing auction, a bar of its own, as on the 15-minute chart), empty rows 11:35 to 12:25, rows 12:30 to 15:20, an
// empty 15:25 row, and on the latest session a 15:30 point of volume 0 (the closing auction), which parseYahooChart
// joins to the 15:20 bar (a point at or after the session's end), so that bar closes on the closing price on the
// session's own day only. So Tokyo's 5-minute bars open 9:05 … 11:30 and 12:30 … 15:20, each ending 5 minutes after it
// opens but the 15:20 bar, which ends at the closing auction, 15:30 (stockBarEnd: its close is the auction's on the
// session's own day, and the 15:25 row is empty), as the 1-hour chart's 15:00 bar does; the one before the lunch break is the 11:25 bar's (the 11:30 auction bar is closed only once the afternoon's
// first bar is in, past STOCK_FRESH_MS, so long as Yahoo's last trade time stays at the auction through the lunch
// break: counted from the code, Yahoo's answer during the break not seen), and the session's last the 15:20 bar's. On the 5-minute chart Yahoo's Tokyo
// delay (some 15 minutes, measured on the 1-hour reads) is some three bars; how many minutes it is on 5-minute reads is
// not measured.
//
// v53: every share on its 1-hour bars. The owner (2026-12-11): 「金の15分足取り消して、あとすべての判断1時間足にして。」,
// not measured first (CLAUDE.md: a change of the emails' timeframe is made at once, and what is not measured is said
// so). Every share's email, the 22's and any share of the search's (up to STOCKMACD_CAP), is judged on its 1-hour bars:
// STOCKMACD_DEFAULT_CHART ("1h", v41 to v52 the 15-minute chart) is the chart of every share STOCKMACD_CHART_OF does
// not name, and that map is empty (until v52 it named twelve shares: 4063.T, 6861.T, 7974.T, 8035.T, META and TSLA on
// "1h", 7203.T, 8306.T and MSFT on "30min", 7267.T, 8058.T and 9983.T on "5min"). A share is read, ended and judged as
// v43 to v52 read the shares then on 1-hour bars: Yahoo's `60m` over `1y` (the shares' read from #391 to v40, when
// every followed share was on its 1-hour bars; a share with under some 86 sessions of history in that year, 600 closed
// bars at seven a day, counted from the code, has too few bars and is not judged, as on any chart; on the 15-minute
// chart some 28 Tokyo or 24 New York sessions were enough), due in the half hour after each of its 1-hour closes
// (CLOSES_1H), Tokyo's lunch break and closing auction and New York's close as v40's (stockBarEnd, BREAKS), and on the
// US early closes (US_EARLY_CLOSES) every New York share is due at 13:00 too (v47's, until v52 TSLA's and META's
// only). The signal is on '1h' and recorded under stockmacd_12_26_9_w600_1h_fade100of120_in_v9, the id the six
// 1-hour shares' rows held from v49; the 5-, 15- and 30-minute ids still build (stockmacdRuleId), for the rows written
// under them. The follows do not change: every share is followed by its 'stockmacd' '15min' row (STOCKMACD_INTERVALS,
// isStockmacdChart, public.stockmacd_follow and the cap's count; no row is added or changed), and the run hands those
// followers the share's '1h' signal, as it did for 4063.T from v43. The mail's item 10 says that judging every share
// on 1-hour bars is the owner's choice (STOCKMACD_DEFAULT_CHOSEN, 2026-12-11) and not measured. Nothing of the fade
// is measured on shares, on any chart.

import type { Candle } from "../analyze/indicators.ts";
import { barOpenMs } from "../analyze/state.ts";
import { ZONE_BARS } from "../_shared/macd-level.ts";
import { FADE_PCT, FADE_SHARE, fadeCloseEntryAt, fadeRuleId, type FadeEntry } from "../_shared/macd-fade.ts";
// v55: the touch rule (the fade judged while the bar forms) and the moment it starts
import { FADE_TOUCH_FROM_MS, touchEntryAt, type TouchResult } from "../_shared/macd-fade-touch.ts";
import { isStockSymbol, parseYahooChart, stockDecimals, stockMarketOf } from "../live-chart/stocks.ts";
// (indicators.ts imports this file too: nothing of it is used here while the module is loaded, only inside the mails)
import type { IndicatorSignal } from "./indicators.ts";
import { APP_URL, assemble, clock, tfLabel, type Lang, type Mail } from "./logic.ts";

// The 22 listed from the start: the screen's rows before any search (the shares docs §8.133 measured); v42: any share
// of the search may be followed too (the live chart's list, src/lib/stocks.ts, in its order)
export const STOCKMACD_PAIRS: readonly string[] = [
  "NVDA", "INTC", "AAPL", "MSFT", "GOOGL", "AMZN", "META", "TSLA",
  "7203.T", "6758.T", "9984.T", "8306.T", "6861.T", "9983.T", "8035.T", "7974.T", "9432.T", "6501.T", "7267.T",
  "6920.T", "4063.T", "8058.T",
];
// v42 (research/allstocks-prod-spec.md 3.1): at most this many distinct shares are followed on the 15-minute chart,
// all users together (enforced by public.stockmacd_follow, not here)
export const STOCKMACD_CAP = 50;
export const isListedStock = (p: string) => STOCKMACD_PAIRS.includes(p);
// v41 (research/macdfade15min-prod-spec.md 3.3 item 1): the shares' 15-minute chart (v40's was the 1-hour one). This
// one constant drives isStockmacdChart, the run's subscriptions, the bars read (Yahoo's `15m`), the status call, set /
// set_many and the rule id. v43: it is the follow's chart only — the interval of every share's 'stockmacd' row (the
// run's subscriptions, the status call's column, set / set_many, public.stockmacd_follow and the cap's count) — and the
// chart of every share STOCKMACD_CHART_OF does not name; the chart a share is judged on is stockmacdChartOf's. v53: the
// follow's chart only; no share is judged on it (STOCKMACD_DEFAULT_CHART, the 1-hour one, is the chart of every share
// STOCKMACD_CHART_OF does not name)
export const STOCKMACD_INTERVALS = ["15min"] as const;
// v42 (research/allstocks-prod-spec.md 4.1): the symbol's shape (a US ticker or a Tokyo code on ".T"), not the list;
// the cap is the database call's. v43: whether a row is a share's follow (its '15min' row, whatever chart the share is
// judged on); not whether a signal's chart is the share's (isStockmacdJudged)
export const isStockmacdChart = (pair: unknown, interval: unknown): boolean =>
  isStockSymbol(pair) && typeof interval === "string" && (STOCKMACD_INTERVALS as readonly string[]).includes(interval);
// v43: the charts a share's email may be judged on (v44: and the 5-minute one, 7267.T's; v45: and the 30-minute one,
// 8306.T's; v53: the 1-hour one only in force, the others kept for their ids and a chart of a share's own again)
export type StockmacdChart = "5min" | "15min" | "30min" | "1h";
// v43 (the owner, 2026-11-27: 「信越化学工業 のメールは1時間足で判断して」): the shares judged on a chart other than the
// 15-minute one. The one place that says it: stockmacdChartOf reads it for the run (the bars read, the closes, the
// signal's interval and its id), the mail and the status call (stockmacd.charts, which the screen shows beside the share)
// v44 (the owner, 2026-11-29: 「ホンダは5分足で判断してメール。」, then 「レーザーテックは15分足で判断して。」,
// 「三菱商事は5分足で判断して。」, 「日立製作所 は15分足で判断して」, 「任天堂は一時間足で判断して」): Honda Motor (7267.T) and
// Mitsubishi Corporation (8058.T) on their 5-minute bars, Nintendo (7974.T) on its 1-hour bars as 4063.T; Lasertec
// (6920.T) and Hitachi (6501.T) stay on their 15-minute bars, as every share the map does not name
// v45 (the owner, 2026-11-29: 「東京エレクトロンは1時間足で判断して」「ファーストリテイク君は5分足」「キーエンスは1時間足。」
// 「三菱 UFJ フィナンシャルグループは30分足で」「ソフトバンクグループは15分足で」「ソニーグループは15分足で」「トヨタ自動車は30分足で」
// 「テスラは1時間足で。」「量らなくていい、すぐ実装して これからも」, and 「マイクロソフトは30分足。」「Amazon は15分足で。」「Google は15分足で」
// 「アップルは15分足で」「インテルは15分足で」, then 「メタは1時間足で」): Tokyo Electron (8035.T), Keyence (6861.T), Tesla (TSLA) and
// Meta (META) on their 1-hour bars; Fast Retailing (9983.T) on its 5-minute bars; Mitsubishi UFJ Financial Group (8306.T), Toyota Motor (7203.T)
// and Microsoft (MSFT) on their 30-minute bars (Yahoo's `30m` over `60d`, sixty trading days: 721 rows with a close
// for 8306.T and 7203.T, 775 for MSFT on 2026-11-29, so 600 closed bars are there); SoftBank Group (9984.T), Sony Group
// (6758.T), Amazon (AMZN), Alphabet (GOOGL), Apple (AAPL) and Intel (INTC) stay on their 15-minute bars. Not measured
// on any chart (the owner: no measuring)
// v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first): empty. Every
// share is on STOCKMACD_DEFAULT_CHART, the 1-hour one; until v52 this map held 4063.T, 6861.T, 7974.T, 8035.T, META
// and TSLA on "1h", 7203.T, 8306.T and MSFT on "30min", 7267.T, 8058.T and 9983.T on "5min" (chosen 2026-11-27 for
// 4063.T, 2026-11-29 for the others, STOCKMACD_CHART_CHOSEN). Kept, with stockmacdChartOf, for a share given a chart of
// its own again
export const STOCKMACD_CHART_OF: Readonly<Record<string, StockmacdChart>> = {};
// v44: the day the owner chose each share's own chart (the mail's item 10 says it). v53: empty, as STOCKMACD_CHART_OF
export const STOCKMACD_CHART_CHOSEN: Readonly<Record<string, string>> = {};
// v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first): the chart a
// share's email is judged on when STOCKMACD_CHART_OF names none, every share's in v53 (v41 to v52: the 15-minute one,
// STOCKMACD_INTERVALS[0], which stays the follow's chart). It is the 1-hour chart as the six shares on it until v52
// were read (Yahoo's `60m` over `1y`, CLOSES_1H, v40's ends and breaks, v47's 13:00 on the US early closes)
export const STOCKMACD_DEFAULT_CHART: StockmacdChart = "1h";
// v53: the day the owner chose it for every share (the mail's item 10 says it), UTC
export const STOCKMACD_DEFAULT_CHOSEN = "2026-12-11";
// v53 (the review of 2026-12-11): the UTC day v53 starts. A share's daily note (signal_alert_stocks: the newest bar's
// open and the count of its closed bars, which the screen compares with 600 and labels with the share's chart) is
// written once a UTC day (stockNoteDue); on this day v52 had already noted the Tokyo shares on their v52 charts (5-,
// 15- or 30-minute bars for every share but the six on 1-hour bars) before v53 started, and nothing in a note says
// which chart it counted. So on this one day every read writes the share's note again, on its 1-hour bars; from the
// next UTC day on, once a day as before. It must be the deploy's UTC day: if the deploy moves to another day, this
// moves with it (and so do STOCKMACD_DEFAULT_CHOSEN and the screen's dates)
export const STOCKMACD_NOTES_REDONE_ON = "2026-12-11";
// v42 (spec 2.3, 4.2): whether a read at `nowMs` writes the share's daily note, given the stored note's noted_at
// (epoch ms as the run keeps it, or its ISO text; null: none): when there is none or it is of another UTC day than
// `nowMs`'s. v53: and at every read on STOCKMACD_NOTES_REDONE_ON
export const stockNoteDue = (notedAt: number | string | null, nowMs: number): boolean => {
  const day = new Date(nowMs).toISOString().slice(0, 10);
  return notedAt === null || new Date(notedAt).toISOString().slice(0, 10) !== day || day === STOCKMACD_NOTES_REDONE_ON;
};
// A share's chart: its entry in STOCKMACD_CHART_OF, else the 15-minute one (the map's own entries only, so no name
// of Object.prototype reads as a share's). v53: else STOCKMACD_DEFAULT_CHART, the 1-hour one, so every share's, the
// 22's and any share of the search's
export const stockmacdChartOf = (sym: string): StockmacdChart =>
  Object.prototype.hasOwnProperty.call(STOCKMACD_CHART_OF, sym) ? STOCKMACD_CHART_OF[sym] : STOCKMACD_DEFAULT_CHART;
// v43: whether `chart` is the chart the share's email is judged on (a share's shape, and its chart)
export const isStockmacdJudged = (pair: unknown, chart: unknown): boolean => isStockSymbol(pair) && chart === stockmacdChartOf(pair);
// The rule's id (its own, so the FX record and the morning check's never take it in; it starts with "stockmacd", as
// the app reads the rule back from it). #391: the 95% email's was stockmacd_12_26_9_w600_1h_z95of120_v1, never written
// again; #397: the ride's three, stockmacd_12_26_9_w600_1h_ride90to96of120_{in,at,out}_v2, written no more from v40.
// v40 (research/macdfade1h-prod-spec.md 3.7): the fade's one id, every part from a constant (fadeRuleId):
// stockmacd_12_26_9_w600_1h_fade96of120_in_v4, written from 2026-11-18. v41 (research/macdfade15min-prod-spec.md 3.7):
// on the 15-minute bars, stockmacd_12_26_9_w600_15min_fade96of120_in_v5 (what indicatorRuleId gives for 'stockmacd'):
// 5, not 4, since v40 writes 4 (each change of the chart raises the number; the never-built
// stockmacd_..._15min_fade96of120_in_v4 of research/macdfade15-prod-spec.md stays that spec's record). The
// subscriptions keep rule = 'stockmacd'.
// v43: one version a chart, as the pairs' MACD fade has (indicators.ts MACDH_FADE_VERSION_OF): 5 on the 15-minute
// chart, unchanged; 6 on the 1-hour chart (4063.T's), stockmacd_12_26_9_w600_1h_fade96of120_in_v6 — 6, not v40's 4,
// which v40 wrote on '1h' for every share from 2026-11-18 to 11-20 and which is not used again. No single id stands
// beside them (v41's STOCKMACD_FADE_VERSION and STOCKMACD_RULE_ID are gone): one would read as the one in force, so
// indicatorRuleId has no 'stockmacd' answer and signalRuleId takes the signal's chart's (stockmacdRuleId)
// v44: 7 on the 5-minute chart (7267.T's), stockmacd_12_26_9_w600_5min_fade96of120_in_v7. v45: 8 on the 30-minute
// chart (8306.T's), stockmacd_12_26_9_w600_30min_fade96of120_in_v8
// v49 (the owner, 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに変更して」; _shared/macd-fade.ts
// FADE_PCT 100): 9 on every chart, with the tag fade100of120 (no 'stockmacd' id ever held 9), e.g.
// stockmacd_12_26_9_w600_15min_fade100of120_in_v9. The 96% ids (v5 to v8) are no longer built here; their rows stay
// in signal_alerts as written
// v53 (every share on '1h'): stockmacd_12_26_9_w600_1h_fade100of120_in_v9 is every share's, the id unchanged (the six
// 1-hour shares' from v49; a row's pair tells the shares apart). The 5-, 15- and 30-minute ids still build, for the
// rows written under them
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに
// 変えて。」, not measured first, as CLAUDE.md says): 10 on the 1-hour chart, every share's, for the touch rule
// (_shared/macd-fade-touch.ts: mailed the moment the line reaches 100% during the bar, not at its close):
// stockmacd_12_26_9_w600_1h_fade100of120_in_v10 (no 'stockmacd' id ever held 10), so a touch row is never a close row.
// v9's '1h' id is no chart's in force from v55; it and the 5-, 15- and 30-minute ids (v9, no chart in force) are kept
// at 9 as they were
export const STOCKMACD_FADE_VERSION_OF: Readonly<Record<StockmacdChart, number>> = { "5min": 9, "15min": 9, "30min": 9, "1h": 10 };
export const stockmacdRuleId = (chart: string): string => {
  if (!Object.prototype.hasOwnProperty.call(STOCKMACD_FADE_VERSION_OF, chart)) {
    throw new Error(`stockmacdRuleId: the stock MACD fade has no version on the chart "${chart}"`);
  }
  return fadeRuleId("stockmacd", chart, STOCKMACD_FADE_VERSION_OF[chart as StockmacdChart]);
};

// The shares' names in the emails (the live chart's, src/lib/stocks.ts)
const NAMES: Record<string, { ja: string; en: string }> = {
  NVDA: { ja: "エヌビディア", en: "NVIDIA" },
  INTC: { ja: "インテル", en: "Intel" },
  AAPL: { ja: "アップル", en: "Apple" },
  MSFT: { ja: "マイクロソフト", en: "Microsoft" },
  GOOGL: { ja: "アルファベット（グーグル）", en: "Alphabet (Google)" },
  AMZN: { ja: "アマゾン", en: "Amazon" },
  META: { ja: "メタ", en: "Meta" },
  TSLA: { ja: "テスラ", en: "Tesla" },
  "7203.T": { ja: "トヨタ自動車", en: "Toyota Motor" },
  "6758.T": { ja: "ソニーグループ", en: "Sony Group" },
  "9984.T": { ja: "ソフトバンクグループ", en: "SoftBank Group" },
  "8306.T": { ja: "三菱UFJフィナンシャル・グループ", en: "Mitsubishi UFJ Financial Group" },
  "6861.T": { ja: "キーエンス", en: "Keyence" },
  "9983.T": { ja: "ファーストリテイリング", en: "Fast Retailing" },
  "8035.T": { ja: "東京エレクトロン", en: "Tokyo Electron" },
  "7974.T": { ja: "任天堂", en: "Nintendo" },
  "9432.T": { ja: "NTT", en: "NTT" },
  "6501.T": { ja: "日立製作所", en: "Hitachi" },
  "7267.T": { ja: "ホンダ", en: "Honda Motor" },
  "6920.T": { ja: "レーザーテック", en: "Lasertec" },
  "4063.T": { ja: "信越化学工業", en: "Shin-Etsu Chemical" },
  "8058.T": { ja: "三菱商事", en: "Mitsubishi Corporation" },
};
// v42 (research/allstocks-prod-spec.md 4.1 and 7): the 22's own names; another share's stored one (Yahoo's search's,
// cleaned by stockNameClean); else null (the mail writes the code alone, not "XYZ（XYZ）")
export const stockNameOf = (sym: string, lang: Lang, stored: string | null = null): string | null =>
  NAMES[sym]?.[lang] ?? (stored === sym ? null : stored);
// v42: a name as it is stored or mailed: the control characters (U+0000-U+001F, U+007F) made spaces, runs of spaces
// made one, trimmed, cut to 100 code points (so no half of a surrogate pair is left); null when empty, not a string,
// or the symbol itself (a Yahoo hit with no longname or shortname has its symbol as its name)
export const stockNameClean = (v: unknown, sym: string): string | null => {
  if (typeof v !== "string") return null;
  // eslint-disable-next-line no-control-regex
  const s = [...v.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/ {2,}/g, " ").trim()].slice(0, 100).join("");
  return s === "" || s === sym ? null : s;
};

const MIN = 60_000;
const HOUR = 60 * MIN;
// v41: a bar's length (the 15-minute chart's; spec 3.3 items 3-5). v43: and the 1-hour chart's (4063.T's). v44: and
// the 5-minute chart's (7267.T's). v45: and the 30-minute chart's (8306.T's)
const BAR_MS: Readonly<Record<StockmacdChart, number>> = { "5min": 5 * MIN, "15min": 15 * MIN, "30min": 30 * MIN, "1h": HOUR };

// The weekday and the time of day (minutes) at `ms` in the share's market: Tokyo's is UTC+9 all year, New York's
// moves with daylight saving (the runtime's time zones)
const NY = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", weekday: "short", hour: "2-digit", minute: "2-digit" });
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const localOf = (sym: string, ms: number): { wd: number; min: number } => {
  if (stockMarketOf(sym) === "jp") {
    const d = new Date(ms + 9 * HOUR);
    return { wd: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  const parts = Object.fromEntries(NY.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return { wd: WEEKDAYS.indexOf(parts.weekday), min: Number(parts.hour) * 60 + Number(parts.minute) };
};

// The regular session's bar closes, in the market's time of day (minutes). v41 (spec 3.3 item 3): every 15 minutes,
// New York 9:45 to 16:00 (26 closes: the bars 9:30 to 15:45), Tokyo 9:15 to 11:30 (10) and 12:45 to 15:30 (12), 22
// closes (the bars 9:00 to 11:15 and 12:30 to 15:15; Yahoo's answer of 2026-11-19 stamps the afternoon's first bar
// 12:30). (v40's were the hourly bars' closes: New York 10:30 … 15:30 and 16:00; Tokyo 10:00, 11:00, 11:30, 13:00 …
// 15:00 and 15:30.)
const hm = (h: number, m: number) => h * 60 + m;
const every15 = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let t = from; t <= to; t += 15) out.push(t);
  return out;
};
export const CLOSES: Record<"us" | "jp", readonly number[]> = {
  us: every15(hm(9, 45), hm(16, 0)),
  jp: [...every15(hm(9, 15), hm(11, 30)), ...every15(hm(12, 45), hm(15, 30))],
};
// v43: the 1-hour bars' closes, v40's (a share on the 1-hour chart: 4063.T): New York 10:30 … 15:30 and 16:00 (7: the
// bars 9:30 … 14:30 and the 15:30 bar ending at the close), Tokyo 10:00, 11:00, 11:30 (the 11:00 bar ending at the lunch
// break), 13:00 (the bar stamped 12:00, 12:30-13:00), 14:00, 15:00 and 15:30 (the 15:00 bar ending at the closing
// auction): 7 a day (docs §8.141: Yahoo's 1-hour answer of 2026-11-06 stamps the afternoon's first bar 12:00, and
// every one of them was judged some 15 minutes after its close)
export const CLOSES_1H: Record<"us" | "jp", readonly number[]> = {
  us: [hm(10, 30), hm(11, 30), hm(12, 30), hm(13, 30), hm(14, 30), hm(15, 30), hm(16, 0)],
  jp: [hm(10, 0), hm(11, 0), hm(11, 30), hm(13, 0), hm(14, 0), hm(15, 0), hm(15, 30)],
};
// v44: the 5-minute closes (a share on the 5-minute chart: 7267.T, 8058.T): every 5 minutes, New York 9:35 to 16:00,
// Tokyo 9:05 to 11:30 and 12:35 to 15:30, the regular grid from the session's open to the lunch break and from the
// afternoon's open to the closing auction, as the 15-minute closes run. They say only when Yahoo is read (stockCloseDue)
// and when a close's read is done (stockSweepOf: a bar ending at or after it is in), not when Yahoo's bars close: in
// Tokyo no bar ends at 9:05 (Yahoo's 9:00 row is empty), the 11:30 auction bar ends at 11:35, and the session's last
// bar (15:20) at 15:30 (stockBarEnd)
const every5 = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let t = from; t <= to; t += 5) out.push(t);
  return out;
};
export const CLOSES_5M: Record<"us" | "jp", readonly number[]> = {
  us: every5(hm(9, 35), hm(16, 0)),
  jp: [...every5(hm(9, 5), hm(11, 30)), ...every5(hm(12, 35), hm(15, 30))],
};
// v45: the 30-minute closes (a share on the 30-minute chart: 8306.T, 7203.T, MSFT): every 30 minutes, New York 10:00 to
// 16:00 (13: the bars 9:30 … 15:30), Tokyo 9:30 to 11:30 (5) and 13:00 to 15:30 (6). Yahoo's 30-minute answer of
// 2026-11-29 (its rows' times only, 8306.T and MSFT) stamps Tokyo's bars 9:00 … 11:00, 11:30 (the morning's closing
// auction, a bar of its own, 11:30 to 12:00), an empty 12:00 row, then 12:30 … 15:00, and New York's 9:30 … 15:30; the
// 15:30 closing point of the session's own day joins the 15:00 bar (parseYahooChart). As the 15-minute closes, they say
// only when Yahoo is read and when a close's read is done: no close is due at 12:00, the auction bar's end
const every30 = (from: number, to: number): number[] => {
  const out: number[] = [];
  for (let t = from; t <= to; t += 30) out.push(t);
  return out;
};
export const CLOSES_30M: Record<"us" | "jp", readonly number[]> = {
  us: every30(hm(10, 0), hm(16, 0)),
  jp: [...every30(hm(9, 30), hm(11, 30)), ...every30(hm(13, 0), hm(15, 30))],
};
// a share's closes, by the chart it is judged on
const CLOSES_OF: Readonly<Record<StockmacdChart, Record<"us" | "jp", readonly number[]>>> = {
  "5min": CLOSES_5M, "15min": CLOSES, "30min": CLOSES_30M, "1h": CLOSES_1H,
};
const closesOf = (sym: string): readonly number[] => CLOSES_OF[stockmacdChartOf(sym)][stockMarketOf(sym)];
// the bars before a break, by the chart (stockBarBreak reads it): the session's last bar's open and, in Tokyo, the
// lunch break's
const BREAKS: Readonly<Record<StockmacdChart, { jp: { close: number; lunch: number }; us: { close: number } }>> = {
  "5min": { jp: { close: hm(15, 20), lunch: hm(11, 25) }, us: { close: hm(15, 55) } },
  "15min": { jp: { close: hm(15, 15), lunch: hm(11, 15) }, us: { close: hm(15, 45) } },
  // v45: Tokyo's 15:00 bar ends at the closing auction (15:30), its 11:00 bar at the lunch break (11:30); New York's 15:30
  // bar at its close
  "30min": { jp: { close: hm(15, 0), lunch: hm(11, 0) }, us: { close: hm(15, 30) } },
  "1h": { jp: { close: hm(15, 0), lunch: hm(11, 0) }, us: { close: hm(15, 30) } },
};
// how long after a close Yahoo is read for its bar
export const STOCK_POLL_MS = 30 * MIN;
// how long after its close a bar is still mailed (a lagging feed, a missed run). v41: kept at 45 minutes, which holds
// a Tokyo bar judged some 16 minutes after its close (Yahoo's Tokyo prices about 15 minutes late, docs §8.141; counted
// from the code, not measured on 15-minute reads) inside it. v43: the same on the 1-hour chart (v40's, where the Tokyo
// bars were judged 901 to 904 seconds after their close, docs §8.141)
export const STOCK_FRESH_MS = 45 * MIN;
// v41 (spec 3.3 item 10): how long a "stocks" run may go on starting Yahoo reads. The stocks run and the pairs' and
// gold's run share pg_net's one queue (docs §8.112), and on 15-minute bars a Tokyo share is read about once a minute
// through the session; so once a run has spent this long, no more reads are started, and the shares left are read
// first by the next run (index.ts stockSweep). v43: unchanged; a share on the 1-hour chart is due only in the half hour
// after one of its own 1-hour closes (stockCloseDue), so it adds no read outside those. v53: unchanged, every share on
// the 1-hour chart: a share is read only in those half hours (seven a session), not through the whole session as on
// the 5-, 15- and 30-minute charts, so fewer reads are started (counted from the code, not measured); each read is of
// a year of 1-hour bars. v55 (the touch rule, stockTouchDue): unchanged, but a share is read every minute of its session
// (at most once in 50 seconds an instance) and 30 minutes after each segment (STOCK_TOUCH_TAIL_MS), each
// read a year of 1-hour bars (how long the reads take on these answers every minute is not measured)
export const STOCK_RUN_BUDGET_MS = 30_000;

// v47 (task #23, the review of 2026-11-29): the days the US exchanges close early, at 13:00 New York time, by NYSE Group's
// holiday and early closings calendar for 2026, 2027 and 2028 (announced 2025-12-23), as a web search quoted its
// footnote on 2026-11-30: Friday 2026-11-27 and Friday 2027-11-26 and Friday 2028-11-24 (the day after Thanksgiving),
// and Thursday 2026-12-24 (Christmas Eve). The release itself could not be opened from the session (its hosts are not
// in the session's network), so no other early close of those years is listed here (none was in the quoted footnote).
// New York dates (YYYY-MM-DD). On them a share on the 1-hour chart in New York (TSLA, META) is due at 13:00 too
// (stockCloseDue): its last bar, 12:30 to 13:00, ends at the session's end (stockBarEnd, Yahoo's currentTradingPeriod)
// and is judged at the 13:00 read, not some 30 minutes later at the 13:30 one. On an early close not listed, it is
// judged at the 13:30 read as before v47, still within STOCK_FRESH_MS, so a missing date delays the mail, it does not
// lose it. The 15-minute and 30-minute closes have 13:00 already, and no New York share is on the 5-minute chart.
// v53: every New York share is on the 1-hour chart (STOCKMACD_DEFAULT_CHART), so on these days every one of them is
// due at 13:00 too, not TSLA and META only
export const US_EARLY_CLOSES: ReadonlySet<string> = new Set(["2026-11-27", "2026-12-24", "2027-11-26", "2028-11-24"]);
const NY_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
// whether `ms` falls on one of US_EARLY_CLOSES, New York's date
export const usEarlyCloseOn = (ms: number): boolean => US_EARLY_CLOSES.has(NY_DATE.format(new Date(ms)));

// The newest regular close (ms, on the minute) at or before `nowMs` and within STOCK_POLL_MS of it, on a weekday;
// null when there is none (outside the session, the weekend). A holiday is told by the bars (stockSweepOf). v43: the
// closes of the share's own chart (CLOSES, or CLOSES_1H for a share on the 1-hour chart)
export const stockCloseDue = (sym: string, nowMs: number): number | null => {
  const closes = closesOf(sym);
  // v47: a New York share on the 1-hour chart is due at 13:00 too on the days of US_EARLY_CLOSES (v53: every New York
  // share)
  const early1h = stockmacdChartOf(sym) === "1h" && stockMarketOf(sym) === "us";
  const minute = Math.floor(nowMs / MIN) * MIN;
  for (let k = 0; k * MIN <= STOCK_POLL_MS; k++) {
    const t = minute - k * MIN;
    const l = localOf(sym, t);
    if (l.wd >= 1 && l.wd <= 5 && (closes.includes(l.min) || (early1h && l.min === hm(13, 0) && usEarlyCloseOn(t)))) return t;
  }
  return null;
};

// When a bar that opens at `openMs` ends: 15 minutes after it opens (v41, spec 3.3 item 4: no 15-minute bar is a half
// bar; Tokyo's 11:15 bar ends at the lunch break, its 15:15 bar at the closing auction, New York's 15:45 bar at its
// close, each 15 minutes after it opens). On a day that ends early, at the session's end when Yahoo gives it and it is
// earlier (`sessionEndMs`, the session the bar is in). (v40's hourly bars had two half bars in Tokyo and one in New
// York.) v43: by the share's own chart; on the 1-hour chart v40's ends again: Tokyo's 11:00 bar at the lunch break
// (11:30) and its 15:00 bar at the closing auction (15:30), New York's 15:30 bar at its close (16:00), each half an hour
// after it opens; every other an hour after it opens (the bar stamped 12:00 in Tokyo, trading 12:30-13:00, at 13:00).
// `chart` is the chart the bar is of: by default the share's own (stockmacdChartOf); stockBarsOf passes the chart of
// the answer it parses. v44: on the 5-minute chart every bar ends 5 minutes after it opens, but Tokyo's 15:20 bar, which
// ends at the closing auction (15:30: Yahoo's 15:25 row is empty and the auction's point joins the 15:20 bar), or at an
// earlier session end Yahoo gives
export const stockBarEnd = (
  sym: string,
  openMs: number,
  sessionEndMs: number | null = null,
  chart: StockmacdChart = stockmacdChartOf(sym),
): number => {
  let len = BAR_MS[chart];
  if (chart === "1h") {
    const l = localOf(sym, openMs);
    const half = stockMarketOf(sym) === "jp" ? l.min === hm(11, 0) || l.min === hm(15, 0) : l.min === hm(15, 30);
    if (half) len = 30 * MIN;
  }
  // v44: Tokyo's last 5-minute bar (15:20) runs to the closing auction, 15:30
  if (chart === "5min" && stockMarketOf(sym) === "jp" && localOf(sym, openMs).min === hm(15, 20)) len = 10 * MIN;
  const end = openMs + len;
  return sessionEndMs !== null && openMs < sessionEndMs && sessionEndMs < end ? sessionEndMs : end;
};

// v56 (2026-12-22): when the bar that holds `ms` opens on a share's chart, by the stamps Yahoo gives its bars: every
// bar's length from the session's open, New York's 9:30 (on the 1-hour chart 9:30, 10:30, … 15:30) and Tokyo's 9:00
// (9:00, 10:00, 11:00, 12:00 — the bar trading from 12:30 —, 13:00, 14:00, 15:00)
export const stockBarOpenOf = (sym: string, ms: number, chart: StockmacdChart = stockmacdChartOf(sym)): number => {
  const minute = Math.floor(ms / MIN) * MIN;
  const len = BAR_MS[chart] / MIN;
  const into = localOf(sym, minute).min - SESSIONS[stockMarketOf(sym)][0][0];
  return minute - (((into % len) + len) % len) * MIN;
};

export interface StockBar extends Candle {
  open_ms: number;
  end: number;
  closed: boolean;
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const rec = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

// Yahoo's answer on the rule's chart (v41: its `15m` bars, STOCKMACD_INTERVALS) -> the chart's bars (rounded as its
// history is: Number(v.toFixed(d))), each with its end and whether it has closed by Yahoo's last price (`marketMs`,
// its regularMarketTime) — or a later bar is there. v43: `chart` is the chart of the answer `body` is, and the bars
// are parsed and ended on it (on "1h" as the live chart parses its 1-hour bars, Yahoo's closing point joined to the
// session's last bar as v40's were). The run reads each share on its own chart and passes it (stockmacdChartOf: `60m`
// for 4063.T); the default is the `15m` answer (yahooChartUrl(sym, "15min")), so a caller that reads every share's
// `15m` bars, as research/allstocks-scan/scan.ts does, gets them as 15-minute bars for 4063.T too, not as 1-hour ones.
// v53: the run passes "1h" for every share (`60m`); the default stays the `15m` answer, for such callers
// v56 (2026-12-22, found by the morning check of 2026-12-21): the newest bar opens where its bar does (stockBarOpenOf).
// While a session trades Yahoo's answer ends with a point at its last price, stamped with that trade's time; it is
// joined to the bar it falls in (parseYahooChart) when that bar's own row is there. In a bar's first minutes it can be
// there alone, and was then taken as a bar opened at the trade's time. A mail is sent once a bar, told by the bar's
// open, so Amazon's bar of 14:30:00 UTC, seen at 14:30:01, was mailed at 14:30:06, and, seen again at 14:31:00 as one
// opened at 14:30:41, was mailed again at 14:31:02 (its two rows of signal_alerts; that the point was there alone is
// inferred from them and the code: Yahoo's answers of those reads were not kept). A newest row in the same bar as the
// row before it (one with a volume, which parseYahooChart leaves apart; none in an hourly answer on record) is that
// bar's: its high, its low and its price, one bar. Only the newest row is looked at: the older ones are Yahoo's bars
export const stockBarsOf = (
  sym: string,
  body: unknown,
  nowMs: number,
  chart: StockmacdChart = STOCKMACD_INTERVALS[0],
): { bars: StockBar[]; marketMs: number | null } | null => {
  const got = parseYahooChart(sym, body, chart, nowMs);
  if (!got) return null;
  const result = rec(rec(body)?.chart)?.result;
  const meta = rec(Array.isArray(result) ? rec(result[0])?.meta : null);
  const at = num(meta?.regularMarketTime);
  const marketMs = at === null ? null : at * 1000;
  const regular = rec(rec(meta?.currentTradingPeriod)?.regular);
  const sEnd = num(regular?.end);
  const sStart = num(regular?.start);
  const session = sStart !== null && sEnd !== null && sEnd > sStart ? { start: sStart * 1000, end: sEnd * 1000 } : null;
  const d = stockDecimals(sym);
  const r = (v: number) => Number(v.toFixed(d));
  const rows = [...got.bars];
  const opens = rows.map((c) => barOpenMs(c.datetime));
  const n = rows.length - 1;
  if (n >= 0) {
    const last = rows[n];
    const slot = stockBarOpenOf(sym, opens[n], chart);
    if (n > 0 && opens[n - 1] >= slot) {
      const own = rows[n - 1];
      rows[n - 1] = { ...own, high: Math.max(own.high, last.high), low: Math.min(own.low, last.low), close: last.close };
      rows.pop();
      opens.pop();
    } else if (slot !== opens[n]) {
      rows[n] = { ...last, datetime: new Date(slot).toISOString().slice(0, 19).replace("T", " ") };
      opens[n] = slot;
    }
  }
  const bars: StockBar[] = rows.map((c, k) => {
    const open = opens[k];
    const sessionEnd = session && open >= session.start && open < session.end ? session.end : null;
    const end = stockBarEnd(sym, open, sessionEnd, chart);
    // docs §8.140: closed once its end has passed and Yahoo has priced at or past it, or a bar that opens at or after
    // its end is there. A later point inside the bar is not one: while a session trades, Yahoo's answer goes on past
    // the forming bar (2026-11-05: the bar opened 15:30 UTC was judged as closed from 15:32 on)
    const next = k < opens.length - 1 ? opens[k + 1] : null;
    const closed = end <= nowMs && ((marketMs !== null && marketMs >= end) || (next !== null && next >= end));
    return { datetime: c.datetime, open: r(c.open), high: r(c.high), low: r(c.low), close: r(c.close), open_ms: open, end, closed };
  });
  return { bars, marketMs };
};

// ---- v40 (docs §8.155): the fade on a share, judged at closes (research/macdfade1h-prod-spec.md 3.3; v41 on the ----
// ---- 15-minute bars, research/macdfade15min-prod-spec.md 3.3) ----------------------------------------------------
//
// #391's stockmacdSignals (the 95% email's decision, decideZoneOnWindow) went with that email; #397's
// stockRidesReached and stockRideClose (the ride's) went with the ride. What a read of a share's bars does now is told
// by two pure functions, in the order the run uses them: stockSweepOf (is the close due done, is the newest closed bar
// to be judged) and stockFadeClose (is that bar still fresh, and the entry at its close). The run (index.ts stockSweep,
// stockFade) prices it (the bar's close) and mails it; nothing of it is kept between reads.

// Whether an entry at a closed bar is still mailed: the bar ended at most STOCK_FRESH_MS ago
export const stockBarFresh = (bar: Pick<StockBar, "end">, nowMs: number): boolean => {
  const age = nowMs - bar.end;
  return age >= 0 && age <= STOCK_FRESH_MS;
};

// What the close of a share's newest closed bar gives (spec 3.3): `fresh`, whether it ended at most STOCK_FRESH_MS ago
// (an older bar is not judged: no entry), and the entry at it — fadeCloseEntryAt on the 600 closed bars ending at it
// (null with fewer, with a close that is not a number, or with none). None on a chart the rule is not offered on, or
// with no closed bar. `closed`: the share's closed bars, oldest first, the newest the one judged.
export interface StockFadeClose {
  fresh: boolean;
  entry: FadeEntry | null;
}
// v43: `closed` are the bars of the share's own chart (the run reads stockmacdChartOf's chart and passes it to
// stockBarsOf); on either chart an entry is mailed up to STOCK_FRESH_MS after its bar's end
export const stockFadeClose = (sym: string, closed: ReadonlyArray<StockBar>, nowMs: number): StockFadeClose => {
  const newest = isStockmacdJudged(sym, stockmacdChartOf(sym)) && closed.length > 0 ? closed[closed.length - 1] : null;
  if (newest === null || !stockBarFresh(newest, nowMs)) return { fresh: false, entry: null };
  return { fresh: true, entry: fadeCloseEntryAt(closed.map((b) => b.close)) };
};

// What a run does for one share this minute, from its bars as Yahoo answered: the closed ones, the newest of them
// (judged unless this instance has), whether an entry at it would still be mailed (`fresh`), and whether the close
// due is done (its bar is in, or the share did not trade today: no bar in the six hours before it)
export const stockSweepOf = (
  sym: string,
  bars: ReadonlyArray<StockBar>,
  due: number,
  judgedOpen: number | undefined,
  nowMs: number,
): { closed: StockBar[]; newest: StockBar | null; judge: boolean; fresh: boolean; done: boolean; noSession: boolean } => {
  const last = bars.length > 0 ? bars[bars.length - 1] : null;
  if (!last || last.open_ms < due - 6 * HOUR) return { closed: [], newest: null, judge: false, fresh: false, done: true, noSession: true };
  const closed = bars.filter((b) => b.closed);
  const newest = closed.length > 0 ? closed[closed.length - 1] : null;
  return {
    closed,
    newest,
    judge: newest !== null && isStockmacdJudged(sym, stockmacdChartOf(sym)) && newest.open_ms !== judgedOpen,
    fresh: newest !== null && stockBarFresh(newest, nowMs),
    done: newest !== null && newest.end >= due,
    noSession: false,
  };
};

// Whether trading stops at the end of the bar that opens at `openMs`, by the regular hours: "close" for a session's
// last bar (v41, spec 3.3 item 5: New York's 15:45, Tokyo's 15:15), "lunch" for Tokyo's 11:15 bar (the lunch break
// follows), null for the others. A day that ends early is not told from here: its last bar reads as any other. v43: by
// the share's own chart; on the 1-hour chart v40's: Tokyo's 15:00 bar "close" and its 11:00 bar "lunch", New York's
// 15:30 bar "close". v44: on the 5-minute chart Tokyo's 15:20 bar "close" (the session's last bar in Yahoo's answer:
// its 15:25 row is empty, and the closing auction's point joins the 15:20 bar on the session's own day) and its 11:25
// bar "lunch" (the bar before the morning's closing auction at 11:30), New York's 15:55 bar "close"
export const stockBarBreak = (sym: string, openMs: number): "close" | "lunch" | null => {
  const l = localOf(sym, openMs);
  const b = BREAKS[stockmacdChartOf(sym)];
  if (stockMarketOf(sym) === "jp") return l.min === b.jp.close ? "close" : l.min === b.jp.lunch ? "lunch" : null;
  return l.min === b.us.close ? "close" : null;
};

// ---- v55: the fade on a share judged while the bar forms (the touch rule, _shared/macd-fade-touch.ts) --------------
//
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに
// 変えて。」, not measured first, as CLAUDE.md says): a share's email goes the moment its 1-hour bar's high so far (low so
// far) puts the MACD line at the pane's top (bottom) edge, the bar before having closed not at that edge, without
// waiting for the bar to close. So a share is read every minute of its session, not only in the half hour after each
// close (stockCloseDue, CLOSES_1H: v40 to v54's, kept for the tests and the record), and each read is judged twice
// (stockTouchOf): (i) the bar forming, its high and low so far, against the closed bars before it (touchEntryAt on
// their newest 599 closes: no state table for the shares, each read brings the bars); (ii) the CATCH-UP of the newest
// closed bar while it is fresh (STOCK_FRESH_MS), its final high and low against the closed bars before it, for a touch
// in its last minutes that no read saw while it formed (Yahoo's Tokyo prices come some 15 minutes late, docs §8.141).
// Only bars that opened at or after FADE_TOUCH_FROM_MS are judged (v54 judged the earlier ones at their close). Both are
// mailed under stockmacd_..._1h_fade100of120_in_v10 (STOCKMACD_FADE_VERSION_OF), one mail a bar a side a follower (the
// claim's key) and one side a bar (index.ts mailRide). Nothing of this is measured.

// How long after a session segment ends a share is still read each minute: Yahoo's Tokyo prices some 15 minutes late
// (docs §8.141: 891 to 933 seconds on 2026-11-06), and the catch-up of the segment's last bar. 30 minutes (the first
// build had 20): Tokyo's bars that end a segment (the 11:00 bar at 11:30, the 15:00 bar at 15:30) reach Yahoo some
// 15.5 minutes after their end, so 20 minutes left their catch-up 4 to 5 minutes of reads; 30 leave it about 15
// (counted from the code, not measured). In Tokyo the morning's tail, to 12:00, still falls in the lunch break
export const STOCK_TOUCH_TAIL_MS = 30 * MIN;
// The regular session's segments, in the market's time of day (minutes, [open, end)): Tokyo 9:00-11:30 and 12:30-15:30
// (the closing auctions included), New York 9:30-16:00 (13:00 on US_EARLY_CLOSES)
export const SESSIONS: Record<"us" | "jp", ReadonlyArray<readonly [number, number]>> = {
  jp: [[hm(9, 0), hm(11, 30)], [hm(12, 30), hm(15, 30)]],
  us: [[hm(9, 30), hm(16, 0)]],
};

// The minute now (ms, on the minute) when a share is read for the touch rule: a weekday, within a session segment or
// up to STOCK_TOUCH_TAIL_MS after its end (in Tokyo the morning's tail, to 12:00, falls in the lunch break); null
// otherwise. A holiday is told by the bars (stockTouchOf noSession)
export const stockTouchDue = (sym: string, nowMs: number): number | null => {
  const minute = Math.floor(nowMs / MIN) * MIN;
  const l = localOf(sym, minute);
  if (l.wd < 1 || l.wd > 5) return null;
  const market = stockMarketOf(sym);
  const tail = STOCK_TOUCH_TAIL_MS / MIN;
  for (const [from, to] of SESSIONS[market]) {
    const end = market === "us" && usEarlyCloseOn(minute) ? Math.min(to, hm(13, 0)) : to;
    if (l.min >= from && l.min < end + tail) return minute;
  }
  return null;
};

// What a read of a share's bars gives the touch rule (stockTouchOf):
//   closed     the closed bars, oldest first
//   forming    the newest bar while it forms: not closed, Yahoo's last price (marketMs) inside [its open, its end) (not a
//              bar left standing after the session), the bar before it closed, opened at or after FADE_TOUCH_FROM_MS,
//              on the share's judged chart; else null
//   catchUp    the newest closed bar while it is fresh (ended at most STOCK_FRESH_MS ago), opened at or after
//              FADE_TOUCH_FROM_MS, not yet judged by this instance (`judgedOpen`), on the judged chart; else null
//   noSession  the share did not trade today: no bar in the six hours before `due` (nothing else is given then)
export interface StockTouchStep {
  closed: StockBar[];
  forming: StockBar | null;
  catchUp: StockBar | null;
  noSession: boolean;
}
export const stockTouchOf = (
  sym: string,
  bars: ReadonlyArray<StockBar>,
  marketMs: number | null,
  due: number,
  judgedOpen: number | undefined,
  nowMs: number,
): StockTouchStep => {
  const last = bars.length > 0 ? bars[bars.length - 1] : null;
  if (!last || last.open_ms < due - 6 * HOUR) return { closed: [], forming: null, catchUp: null, noSession: true };
  const judged = isStockmacdJudged(sym, stockmacdChartOf(sym));
  const closed = bars.filter((b) => b.closed);
  const before = bars.length > 1 ? bars[bars.length - 2] : null;
  const forming = judged && !last.closed && before !== null && before.closed && marketMs !== null &&
      last.open_ms <= marketMs && marketMs < last.end && last.open_ms >= FADE_TOUCH_FROM_MS
    ? last
    : null;
  const newest = closed.length > 0 ? closed[closed.length - 1] : null;
  const catchUp = judged && newest !== null && stockBarFresh(newest, nowMs) && newest.open_ms !== judgedOpen &&
      newest.open_ms >= FADE_TOUCH_FROM_MS
    ? newest
    : null;
  return { closed, forming, catchUp, noSession: false };
};

// The touch rule on a share's bar `bar` (forming: its high and low so far; closed: its final ones), from the closed
// bars before it (`before`, oldest first; the newest 599 closes are taken), all rounded as the chart draws them
// (stockBarsOf)
export const stockTouchAt = (before: ReadonlyArray<StockBar>, bar: Pick<StockBar, "high" | "low">): TouchResult =>
  touchEntryAt(before.map((b) => b.close), bar.high, bar.low);

// The MACD numbers as the email writes them: the price's decimals, or more where the pane's edge the mail is about
// (`end`) would come out with fewer than two significant digits; the minus as the chart's (U+2212). v40: the edge is
// the pane's on the fade's side, the top for a SELL and the bottom for a BUY (#397: the ride's was the top for a BUY)
const macdText = (sym: string, end: number | null): ((v: number | null) => string) => {
  const d = stockDecimals(sym);
  const md = end !== null && Number.isFinite(end) && end !== 0 ? Math.min(20, Math.max(d, 1 - Math.floor(Math.log10(Math.abs(end))))) : d;
  return (v: number | null) => (v !== null && Number.isFinite(v) ? v.toFixed(md).replace(/^-/, "−") : "—");
};

// v40 (docs §8.155; research/macdfade1h-prod-spec.md 4.1, 4.2 and 4.4): the MACD fade's one email on a share, the
// spec's words, ja and en, in its order: (1) the share, its market and the side (a SELL is a short sale); (2) the bar
// judged, by its end (stockBarEnd: the signal's closedAt); (3, 4) that the blue line closed at 96% or more of the
// pane's top (bottom) with the bar before not at 96% — a fade SELL (BUY) — and its numbers; (5) the bar's close, and,
// on a session's last bar or Tokyo's bar before lunch (stockBarBreak), that nothing can be traded at it until the
// market opens again; (6) that there is no take-profit and no stop price (how the rule is built, not advice); (7) that
// it is the only email; (8) when it is judged and sent, a US share's and a Tokyo share's own (not the pairs' reads);
// (9) not measured on shares, no number; (10) whose choices these are; (11) Yahoo's source line, the app link, how to
// stop under 「株の MACD」 / "Stock MACD" and the disclaimer, as before. The pane's edge is the side's: the top for a
// SELL, the bottom for a BUY. No price is labelled a take-profit or a stop, and no text asserts that a price recovers
// (spec 4.1). (#397: the ride's three mails — email 1, the notice, email 2 with its result — went with the ride.)
// v41 (research/macdfade15min-prod-spec.md 3.3 item 7, 4.2 and 4.4): the bar's word from the signal's interval
// (tfLabel: 「15分足」 / "15-minute"); (8) rewritten: a US share's read judges only the newest bar closed by then, a
// Tokyo share's is judged some 15 minutes after its close (Yahoo's delay, measured on the 1-hour reads of 2026-11-06;
// not yet measured on 15-minute bars); (10) rewritten: the shares' 15-minute bars and the pane of the newest 120
// 15-minute bars are the owner's choices too (2026-11-17 and 11-19), written 「株を15分足で判定すること」 / "judging
// shares on 15-minute bars" with no 「も」 / "too" (spec 4.4 item 10: under per pair four of the fade's six charts
// are 1-hour, so "too" would say the fade's mails are on 15-minute bars as well). The source line no longer says that a session's
// last bar is judged on its closing price: that holds only once parseYahooChart is fitted to Yahoo's 15-minute closing
// points (spec 3.3 item 6, its "closing-price condition"), and on Yahoo's answer of 2026-11-19 it does not (Tokyo's
// 11:30 closing-auction row has volume, so it stays a bar of its own).
// v43: a share on the 1-hour chart (4063.T, STOCKMACD_CHART_OF) has the bar's word 「1時間足」 / "1-hour" from the
// signal's interval, as every share's, and two items of its own: (8) a Tokyo share's, judged and sent some 15 minutes
// after the close with no "not measured yet" clause (Yahoo's delay was measured on the 1-hour reads, docs §8.141);
// (10) the owner's choices without "judging shares on 15-minute bars" and the 15-minute pane, then that judging this
// share on 1-hour bars, the other shares being judged on 15-minute bars, is the owner's choice too (2026-11-27), and
// that the MACD pane is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's (stated as a
// fact of the rule: the live chart draws the newest CHART_BARS, 120, closed bars of a share's chart on every
// timeframe, and ZONE_BARS is CHART_BARS). A share's mail on the 15-minute chart is word for word as in v42. A signal
// off its share's chart is refused (the 1-hour text says the share is judged on 1-hour bars, and the run would have
// read and judged it otherwise).
// v44: a share on its own chart (STOCKMACD_CHART_OF: 4063.T's 1-hour, 7267.T's 5-minute) has item (10)'s own sentence,
// with the day the owner chose that chart (STOCKMACD_CHART_CHOSEN) and, beside it, that the other shares are judged on
// 15-minute bars except those given a chart of their own (so no such share's text says the others are all on
// 15-minute bars). Item (8) on the 5-minute chart is the 15-minute chart's sentence with its "not measured yet"
// clause (Yahoo's delay was measured on the 1-hour reads only) and that a read judges only the newest bar closed by
// then (a 5-minute bar is Yahoo's newest closed bar for some 5 minutes: runs missing that long miss its mail); on the
// 1-hour chart it is v43's
// v53: every share on the 1-hour chart (STOCKMACD_DEFAULT_CHART; STOCKMACD_CHART_OF is empty), so every share's mail
// is the 1-hour one: the bar's word 「1時間足」 / "1-hour", item (8) v43's (a Tokyo share's some 15 minutes after the
// close, Yahoo's delay measured on the 1-hour reads; a US share's at a read after the close), and item (10) its own
// sentence for the chart every share is judged on: that judging every share on 1-hour bars is the owner's choice
// (STOCKMACD_DEFAULT_CHOSEN, 2026-12-11) and not measured, and that the MACD pane is the newest 120 bars of the 1-hour
// chart, the same as the app's 1-hour chart's. No share has a chart of its own, so "the other shares are judged on
// ... bars" is in no mail (the `own` sentence is kept for a share given a chart of its own again, which would need
// "every share" rewritten). A signal off its share's chart ('5min', '15min', '30min') is refused, as before
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに
// 変えて。」, not measured first, as CLAUDE.md says; _shared/macd-fade-touch.ts, the touch rule, stockTouchOf): a share's
// mail says that the blue line REACHED the pane's edge (100%) during the bar, by the bar's high (the top) or low (the
// bottom) so far, the bar before having closed below it, and that the email goes at the first read that sees it,
// without waiting for the bar to close (a touch no read saw while the bar formed is seen after its close, by its final
// high or low: the catch-up); at the close the line may no longer be at the edge (not measured). Rewritten, ja and en,
// the item layout kept: the subject (「…100%に届きました」 / "reached 100%", no longer 「…で確定」 / "closed at"); (2) the
// bar by its open and its end (fade.barEnd, else the signal's closedAt, which was the bar's end to v54) and the moment
// it was seen (the signal's closedAt from v55, the run's clock); (3) the touch; (5) the price when seen, Yahoo's latest
// price of the bar as read (its close if the bar had closed by then), Tokyo's about 15 minutes late; the session-break
// sentence where it is still true: on a bar that ends at the lunch break or the session's end (stockBarBreak), that
// trading stops at its end when it was seen before its end, and that nothing can be traded until the market opens
// again when it was seen after; (8) the reads: about once a minute through the session (SESSIONS, the US early close
// at 13:00) and STOCK_TOUCH_TAIL_MS after each part, each read judging the bar forming and once more the newest closed
// bar (a bar more than STOCK_FRESH_MS past its close is not sent), Tokyo's prices about 15 minutes late (measured on
// 2026-11-06), a touch between two reads seen at the next, how long a mail takes not measured; (9) not measured on
// shares, and the touch rule not measured anywhere; (10) the owner's choices: 100%, sending when the line reaches it
// during the bar (FADE_TOUCH_CHOSEN; not measured), the fade side, no take-profit or stop price, and the chart as
// before. Item (8) no longer depends on the chart (the 5- and 15-minute clauses went: no share is judged on those)
const FADE_TOUCH_CHOSEN = "2026-12-17";
// a market's time of day (minutes) as the mail writes it, 9:30
const hhmm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
export const renderStockMail = (s: IndicatorSignal, lang: Lang): Mail => {
  if (!isStockmacdJudged(s.pair, s.interval)) {
    throw new Error(`the stock MACD email: ${s.pair} is not judged on "${s.interval}" (its chart is ${stockmacdChartOf(s.pair)})`);
  }
  // v43: on the 1-hour chart (spec above), and the word of the other shares' chart. v44: `own`, a share on a chart of
  // its own (not the 15-minute one), and the day that was chosen. v53: `own`, a share on a chart of its own, not
  // STOCKMACD_DEFAULT_CHART (none in v53); the day is its own (STOCKMACD_CHART_CHOSEN) or, on the chart every share
  // is judged on, STOCKMACD_DEFAULT_CHOSEN
  const own = s.interval !== STOCKMACD_DEFAULT_CHART;
  const chosen = own ? (STOCKMACD_CHART_CHOSEN[s.pair] ?? null) : STOCKMACD_DEFAULT_CHOSEN;
  if (own && chosen === null) throw new Error(`the stock MACD email: ${s.pair} has a chart of its own and no day it was chosen`);
  const others = tfLabel(lang, STOCKMACD_DEFAULT_CHART);
  const f = s.fade ?? null;
  const jp = stockMarketOf(s.pair) === "jp";
  const d = stockDecimals(s.pair);
  const money = (v: number) => (jp ? `${v.toFixed(d)}${lang === "en" ? " yen" : "円"}` : lang === "en" ? `$${v.toFixed(d)}` : `${v.toFixed(d)}ドル`);
  const px = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : money(v));
  const buy = s.side === "BUY";
  const top = (f?.zside ?? (buy ? "bottom" : "top")) === "top";
  const edge = f ? (top ? f.top : f.bottom) : null;
  const mx = macdText(s.pair, edge);
  const mark = edge === null ? null : FADE_SHARE * edge;
  // v42 (research/allstocks-prod-spec.md 7): the 22's own name, another share's stored one (Yahoo's search's), else
  // none: then the code alone. A stored name is named Yahoo's in the source line
  const name = stockNameOf(s.pair, lang, s.stockName ?? null);
  const yahooName = name !== null && NAMES[s.pair] === undefined;
  const open = Date.parse(s.barTime);
  // v55: the moment the touch was seen (the signal's closedAt), and the bar's end (fade.barEnd; to v54 the closedAt)
  const seen = Date.parse(s.closedAt);
  const close = f?.barEnd !== undefined ? Date.parse(f.barEnd) : seen;
  // the price when seen: Yahoo's latest price of the bar as read (its close once the bar has closed)
  const price = f ? f.price : s.close;
  // trading stops at the end of this bar: a session's last bar, Tokyo's bar before the lunch break. v55: seen after
  // that end (the catch-up, or Tokyo's late prices), nothing can be traded until the market opens again
  const brk = Number.isFinite(open) ? stockBarBreak(s.pair, open) !== null : false;
  const after = Number.isFinite(seen) && Number.isFinite(close) && seen >= close;
  // the minutes after its close a bar is still mailed (45), and after a session's part it is still read (30)
  const freshMin = STOCK_FRESH_MS / MIN;
  const tailMin = STOCK_TOUCH_TAIL_MS / MIN;
  // the session's parts, as the market's clock reads them (SESSIONS)
  const parts = SESSIONS[jp ? "jp" : "us"].map(([a, b]) => [hhmm(a), hhmm(b)] as const);
  // the bar's word: 「15分足」 / "15-minute" on the rule's chart (spec 3.3 item 7); v43: 「1時間足」 / "1-hour" on 4063.T's
  const tf = tfLabel(lang, s.interval);
  if (lang === "en") {
    const side = buy ? "BUY" : "SELL";
    const end = top ? "top" : "bottom";
    const extreme = top ? "high" : "low";
    const market = jp ? "Tokyo" : "US";
    const label = name === null ? `${s.pair} ` : `${name} (${s.pair}) `;
    const on = name === null ? `${s.pair} (${market})` : `${name} (${s.pair}, ${market})`;
    const session = jp
      ? `Tokyo time ${parts.map(([a, b]) => `${a} to ${b}`).join(" and ")}`
      : `New York time ${parts.map(([a, b]) => `${a} to ${b}`).join(" and ")}; 13:00 on the days the exchanges close early`;
    return assemble(`[Sextant] ${label}${tf} ${buy ? "BUY" : "SELL (short sale)"}: the MACD line reached ${FADE_PCT}% of the ${end} (Stock MACD)`, [
      `A MACD fade ${side} signal on ${on}, ${tf} chart.${buy ? "" : " A SELL on a share is a short sale."}`,
      [
        `Bar: the ${tf} bar from ${clock(open, 0)} to ${clock(close, 0).slice(11)} UTC (${clock(open, 9)} to ${clock(close, 9).slice(11)} JST); seen at ${clock(seen, 0)} UTC (${clock(seen, 9)} JST)`,
        `During this bar the MACD line (blue) reached ${FADE_PCT}% of the ${end} of the MACD pane of the newest ${ZONE_BARS} bars (${tf}) (the ${top ? "highest" : "lowest"} of the blue line, the orange line and the bars), measured from the zero line, with the bar's ${extreme} (so far, while it formed) as its price. At the close of the bar before, it was below ${FADE_PCT}%. It is the ${end}, so this is a fade ${side} signal. This email is sent at the first read that sees it, without waiting for the bar to close (a touch no read saw while the bar formed is seen after its close, by its final ${extreme}); at the bar's close the line may no longer be at ${FADE_PCT}% (how often has not been measured).`,
        `MACD = ${mx(f?.m ?? null)}, the pane's ${end} = ${mx(edge)} (${FADE_PCT}% of it = ${mx(mark)})`,
        `Price when seen: ${px(price)} (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then${jp ? "; Tokyo's prices come about 15 minutes late" : ""})`,
        ...(brk ? [after ? "By the time it was seen this bar had ended, and nothing can be traded until the market opens again." : "Trading stops at this bar's end until the market opens again."] : []),
      ].join("\n"),
      "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop.",
      "This is the only email: nothing more is sent about this signal. A later signal on the same chart and side is sent too, whatever came before it.",
      `This share is read about once a minute through its session (${session}) and for ${tailMin} minutes after ${jp ? "each part" : "it"} ends. ` +
        (jp ? "Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so a touch is seen some 15 minutes after the price got there. " : "") +
        `Each read judges the bar forming (its high and low so far) and, once more, the newest closed bar with its final high and low (for a touch no read saw while it formed; a bar more than ${freshMin} minutes past its close is not sent). A touch between two reads is seen at the next one, as the bar's high and low so far are used. How long the email takes to arrive has not been measured. The price when it arrives may differ from the price above (the difference has not been measured).`,
      `Not measured on shares. This rule, sent the moment the MACD line reaches ${FADE_PCT}% of the pane's edge during the bar, has not been measured anywhere yet.`,
      own
        ? `This rule is Sextant's own, not a published indicator. ${FADE_PCT}%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (${FADE_TOUCH_CHOSEN}; not measured), the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging this share on ${tf} bars (the other shares are judged on ${others} bars, except those given a chart of their own) is the app owner's choice too (${chosen}). The MACD pane is the newest ${ZONE_BARS} bars of the ${tf} chart, the same as the app's ${tf} chart's pane.`
        : `This rule is Sextant's own, not a published indicator. ${FADE_PCT}%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (${FADE_TOUCH_CHOSEN}; not measured), the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging every share on ${tf} bars is the app owner's choice too (${chosen}; not measured). The MACD pane is the newest ${ZONE_BARS} bars of the ${tf} chart, the same as the app's ${tf} chart's pane.`,
      `${yahooName ? "The bars, the price and the stock's name are" : "The bars and the price are"} Yahoo Finance's public data (not an official feed; it may stop), the same as the app's stock chart. Check the latest state in the app before you place an order:\n${APP_URL}`,
      "To stop these emails, open Settings → Email alerts in the app and untick the share under Stock MACD.\nThis is reference information, not investment advice. Every trading decision is your own.",
    ]);
  }
  const sideJ = `${buy ? "買い" : "売り"}（${s.side}）`;
  const end = top ? "上" : "下";
  const extremeJ = top ? "高値" : "安値";
  const market = jp ? "東証" : "米国";
  const labelJ = name === null ? `${s.pair} ` : `${name}（${s.pair}）`;
  const onJ = name === null ? `${s.pair}（${market}）` : `${name}（${s.pair}、${market}）`;
  const sessionJ = jp
    ? `東京の時刻で ${parts.map(([a, b]) => `${a}〜${b}`).join("・")}`
    : `ニューヨークの時刻で ${parts.map(([a, b]) => `${a}〜${b}`).join("・")}。早く終わる日は 13:00 まで`;
  return assemble(`【Sextant】${labelJ}${tf} ${buy ? "買い（BUY）" : "売り（SELL・空売り）"}: 青い線が${end}の端の${FADE_PCT}%に届きました（株の MACD）`, [
    `${onJ}の${tf}で、MACD の逆張りの${sideJ}の合図が出ました。${buy ? "" : "株の売りは空売りです。"}`,
    [
      `足: ${clock(open, 9)}〜${clock(close, 9).slice(11)}（日本時間）の${tf}。見た時: ${clock(seen, 9)}（日本時間）`,
      `この足の${extremeJ}（足の途中ではその時までの${extremeJ}）で、青い線（MACD）が、新しい${ZONE_BARS}本（${tf}）の MACD の枠の${end}の端（青い線・オレンジの線・棒の${top ? "一番高い" : "一番低い"}所）の${FADE_PCT}%（0の線から測って）に届きました。一つ前の足の終わりでは、${FADE_PCT}%に届いていませんでした。${end}の端なので、逆張りの${sideJ}の合図です。足の確定を待たずに、届いたのを最初に見た読み込みで送っています（足の途中の読み込みで見なかった時は、足の確定の後に、確定した${extremeJ}で見ます）。足の終わりでは、青い線がもう${FADE_PCT}%にないことがあります（どれくらいあるかは測っていません）。`,
      `MACD = ${mx(f?.m ?? null)}、枠の${end}の端 = ${mx(edge)}（その${FADE_PCT}% = ${mx(mark)}）`,
      `見た時の値段: ${px(price)}（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です${jp ? "。東証の値段は約15分遅れです" : ""}）`,
      ...(brk ? [after ? "見た時には、この足はもう終わっていて、次に市場が開くまで売買できません。" : "この足の終わりで市場が閉まり、次に開くまで売買できません。"] : []),
    ].join("\n"),
    "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。",
    "メールはこの1通だけです。このあと、この合図について知らせは送りません。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。",
    `この銘柄は、取引の時間（${sessionJ}）の間と、${jp ? "それぞれ" : ""}終わった後の${tailMin}分間、約1分ごとに読みます。` +
      (jp ? "東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、届いたのを見るのは、値段がそこに来てから15分ほど後です。" : "") +
      `読み込みのたびに、途中の足（その時までの高値・安値）と、一番新しい確定した足（確定した高値・安値。足の途中で見なかった届きの分。確定から${freshMin}分を過ぎた足は送りません）を判定します。読み込みと読み込みの間に届いた時は、次の読み込みで見ます（その時までの高値・安値を使うため）。実際に何分で届くかは測っていません。届いた時の値段は、上の値段と違うことがあります（その差は測っていません）。`,
    `株では測っていません。足の途中で青い線が端の${FADE_PCT}%に届いた時点で送るこの決まりは、どこでもまだ測っていません。`,
    own
      ? `この決まりは Sextant 独自のもので、公開されているインジケーターではありません。${FADE_PCT}%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（${FADE_TOUCH_CHOSEN}。測っていません）・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。この銘柄を${tf}で判定すること（ほかの株は、銘柄ごとに別の時間足にしたものを除いて、${others}で判定します）も、アプリのオーナーが決めたものです（${chosen}）。MACD の枠は${tf}の新しい${ZONE_BARS}本で、アプリの${tf}のチャートの枠と同じです。`
      : `この決まりは Sextant 独自のもので、公開されているインジケーターではありません。${FADE_PCT}%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（${FADE_TOUCH_CHOSEN}。測っていません）・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。すべての株を${tf}で判定することも、アプリのオーナーが決めたものです（${chosen}。測っていません）。MACD の枠は${tf}の新しい${ZONE_BARS}本で、アプリの${tf}のチャートの枠と同じです。`,
    `${yahooName ? "足と値段と銘柄の名前は" : "足と値段は"} Yahoo Finance の公開データ（公式の配信ではないため、止まることがあります）で、アプリの株のチャートと同じです。注文の前にアプリで最新の状態を確認してください。\n${APP_URL}`,
    "この通知を止めるには、アプリの「設定」→「メール通知」の「株の MACD」でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。",
  ]);
};
