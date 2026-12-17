// #155: an email when Q-Trend or ULTRA marks a BUY or SELL on the live chart.
//
// The owner's request (2026-09-29), with a screenshot of the live chart
// (USD/JPY 5-minute, Q-Trend's BUY/SELL labels and ULTRA's Buy ☆/Sell ☆):
// 「全ての銘柄でこのsellとbuyの判断がでたときstrongも含む。その時にメールが
// 届く様にして」. Asked what exactly, the owner chose: both indicators (Q-Trend's
// BUY, SELL and STRONG; ULTRA's Buy ☆ and Sell ☆), the 5-minute, 15-minute,
// 1-hour, 4-hour and daily charts, the pairs Twelve Data serves (GMO does not)
// on 1 hour and up only (「1時間足まで」: its free allowance is 800 reads a day,
// shared with the chart), and one email per signal.
//
// The signal is the chart's own. The chart judges both indicators on the
// closed bars it holds — its history (the 600 closed bars before the
// newest, read as live-chart's "history" reads them, rounded as it draws
// them) — from the start _shared/qtrend.ts anchoredStart picks, counted from
// the newest bar judged on (#155, so a chart left open, a chart opened now
// and this email start at the same bar). This file reads the same bars with
// the same functions (live-chart/logic.ts historyRead / historyOfBars) and
// judges with the same code (_shared/qtrend.ts, _shared/ultra.ts), so a label
// that appears on the chart at a close is the one mailed.
//
// Everything here is Deno-free: src/test/indicator-alerts.test.tsx imports it.

import type { Candle } from "../analyze/indicators.ts";
import { barOpenMs } from "../analyze/state.ts";
import { QT_DEFAULTS, anchoredStart, barStepMs, qTrend } from "../_shared/qtrend.ts";
import { ULTRA_DEFAULTS, ultra, ultraLevels, ultraParamsFor } from "../_shared/ultra.ts";
// #275: the MACD peak-and-valley rule (docs §8.109), the very code it was measured with
import { MACD_DEFAULTS } from "../_shared/macd.ts";
import { N_TR as MACDX_N_TR, WINDOW as MACDX_WINDOW, decideOnWindow } from "../_shared/macd-extreme.ts";
// #324: the MACD email's rule on the 1-hour chart (docs §8.114); #339: from v26 against each pair's own level (§8.116);
// #353: from v28 the blue line at 90% of the top or bottom of the newest 120 bars' MACD pane (§8.119)
// (#397: from v39 the email was the ride's; v40: the fade's, below; the pane's 120 bars are still this file's)
import { ZONE_BARS } from "../_shared/macd-level.ts";
// v40 (docs §8.155; research/macdfade1h-prod-spec.md): the MACD email as the fade at a closed 1-hour bar: one email
// when the line closes at 96% of the pane's top (a SELL) or bottom (a BUY), the bar before not at 96%. The rule is the
// shared one (_shared/macd-fade.ts, which research/macdfade-prod-check.ts holds to the study, research/macdfade15-spec.md
// "On 1-hour bars"); what was measured of it is kept in one place (_shared/macd-fade-measured.ts). v41
// (research/macdfade15min-prod-spec.md): the same fade at a closed bar of each pair's own chart (MACDH_INTERVAL_OF:
// 15-minute bars for USD/JPY and AUD/USD, 1-hour bars for EUR/JPY, AUD/JPY, EUR/USD and gold), one run of record per
// chart in the measured module. v43: the five pairs on 5-minute bars, where nothing was measured (the pairs' mail says
// so, in the measured module's words), gold on 1-hour bars as before
import { FADE_PCT, FADE_SHARE, fadeRuleId, type FadeEntry, type FadeZoneSide } from "../_shared/macd-fade.ts";
import { FADE_MAILED_TF_OF, FADE_NOT_MEASURED, MEASURED_PCT } from "../_shared/macd-fade-measured.ts";
import { pineAtr } from "../_shared/pine.ts";
// #291: the owner's video's way (docs §8.112), the code the chart's marks are drawn with
import { SWEEPX, sweepCrossOnWindow, sweepPip } from "../_shared/sweep-cross.ts";
// #385: WillyAlgoTrader's AMD Po3 (docs §8.128), the code the chart draws it with
import { AMD_PO3, amdPo3, amdPo3Trades, pineFmt } from "../_shared/amd-po3.ts";
// #387: the owner's video's EMA 20 / 200 way (docs §8.130), the code the chart draws it with
import { EMA_RETURN, emaReturnOnWindow } from "../_shared/ema-return.ts";
// #395: a sharp rise or fall of the 1-hour bar (docs §8.138)
import { SPIKE, spikeOf, spikeRange } from "../_shared/spike.ts";
import { isPossiblyClosedFor } from "../_shared/market-hours.ts";
// #211: the Japanese emails name the pair as 楽天FX does (ユーロ/円)
import { pairJa } from "../_shared/pair-names.ts";
import { CHART_BARS, GOLD, LIVE_PAIRS, LIVE_STEP_MS, isGold, isTwelvePair } from "../live-chart/logic.ts";
import { GMO_SYMBOLS, fillSide, sideOf, type QuoteCandle } from "../track-outcomes/quotes.ts";
import { APP_URL, assemble, clock, tfLabel, type Lang, type Mail } from "./logic.ts";
import { isStockmacdChart, renderStockMail, stockmacdRuleId } from "./stocks.ts";

// #291: and "sweepx", the owner's video's way on gold's 1-minute chart (the
// low or high taken, then the cross of EMA 20 and EMA 80; docs §8.112)
// #385: and "amdpo3", AMD Po3's DIST (the reference trade opened; docs §8.128)
// #387: and "emarm", the owner's video's EMA 20 / 200 way (the cross, the
// candle back to the 200 EMA, the necklines' break and the return move; docs
// §8.130)
// #391: and "stockmacd", the MACD email on shares (stocks.ts; docs §8.134; v41:
// the fade on their 15-minute bars; v42: any share Yahoo's search finds, up to
// 50 for all users together, research/allstocks-prod-spec.md), judged by the
// "stocks" run on Yahoo's bars (v43: 4063.T on its 1-hour bars, the other
// shares on their 15-minute bars, stocks.ts STOCKMACD_CHART_OF; v44: 7267.T on
// its 5-minute bars; v53: every share on its 1-hour bars, stocks.ts
// stockmacdChartOf)
// #395: and "spike", a sharp rise or fall of the 1-hour bar, seen as the bar
// forms (_shared/spike.ts; docs §8.138)
export const INDICATOR_RULES = ["qtrend", "ultra", "macdx", "sweepx", "amdpo3", "emarm", "stockmacd", "spike"] as const;
export type IndicatorRule = (typeof INDICATOR_RULES)[number];
export const isIndicatorRule = (v: unknown): v is IndicatorRule =>
  v === "qtrend" || v === "ultra" || v === "macdx" || v === "sweepx" || v === "amdpo3" || v === "emarm" || v === "stockmacd" || v === "spike";
// #275: the rules judged on the chart's own bars the way Q-Trend and ULTRA are
// (the measured figures below are kept for these; #324: the MACD rule, now the
// 1-hour one, is not measured; #291: nor is the video's way)
// (#385: nor is AMD Po3; #387: the EMA 20 / 200 way has its own figures, below)
export type ChartRule = Exclude<IndicatorRule, "macdx" | "sweepx" | "amdpo3" | "emarm" | "stockmacd" | "spike">;
// The rule ids kept with each alert (signal_alerts.rule): the settings the
// signal was judged at. #166 left ULTRA's as it was (the video's, sl10): the
// signals do not depend on the stop, the id is part of the key that keeps a
// signal from being mailed twice, and each row keeps the stop it was mailed
// with (signal_alerts.stop; 30 pips on a currency pair from #166, 13 on
// gold and the pairs since #192, which left the id as it was too).
export const QTREND_RULE_ID = `qtrend_${QT_DEFAULTS.period}_${QT_DEFAULTS.atrPeriod}_${QT_DEFAULTS.mult}_v1`;
export const ULTRA_RULE_ID =
  `ultra_rsi${ULTRA_DEFAULTS.rsiLength}_${ULTRA_DEFAULTS.oversold}_${ULTRA_DEFAULTS.overbought}` +
  `_sl${ULTRA_DEFAULTS.sl}_tp${ULTRA_DEFAULTS.tp1}_${ULTRA_DEFAULTS.tp2}_${ULTRA_DEFAULTS.tp3}_v1`;
// #275: the MACD peak-and-valley rule (docs §8.109): MACD(12, 26, 9) crossing
// its signal line, judged on the 600 closed bars ending at the bar, with the
// three conditions' numbers (C1 a quarter of the mean range over 288 bars, C2
// a half of the wave's peak). The id is the key that keeps a signal from being
// mailed twice, so it must differ from ULTRA's.
// #324: the id the 5-minute rule was mailed under (v23 and v24); the studies
// still decide through that rule (macdxSignals, below)
export const MACDX_RULE_ID =
  `macdx_${MACD_DEFAULTS.fast}_${MACD_DEFAULTS.slow}_${MACD_DEFAULTS.signal}_w${MACDX_WINDOW}_n${MACDX_N_TR}_k4_2_v1`;
// #324 (docs §8.114): the MACD email's rule from v25, the owner's: on the
// 1-hour chart, a cross with MACD at or above +8.5 pips (a SELL) or at or
// below -8.5 pips (a BUY) — 0.085 on the yen pairs, as the owner put it on
// USD/JPY's chart, and 0.00085 on EUR/USD and AUD/USD; mailed under
// macdx_12_26_9_w600_1h_lv8.5p_v2.
// #339 (docs §8.116): from v26 the level is each pair's own, MACDH_K times
// its usual hourly move (the mean move from one close to the next over the
// 600 bars judged on): the owner, on AUD/USD's chart, 「通貨のペアによります
// よね？大体紫丸ぐらいの高さ、低さでクロスした時にメールください。どのペアも」,
// then 0.8: it takes in both crosses circled (some 1.2 and 0.9 times the
// usual move); on USD/JPY it is a little above the 0.085 chosen before (some
// 0.75 times it). The subscriptions keep rule = 'macdx' (the app's "MACD
// peak/valley"); this id, which starts as the app reads the rule back from
// it, tells its emails from the 5-minute rule's and from v25's.
// #353 (docs §8.119): from v28 no cross and no level: a SELL where the MACD
// line (the blue line) comes to ZONE_PCT (90; 95 from v30)% or more of the way from the
// zero line to the top of the MACD pane of the newest ZONE_BARS (120) bars
// (the highest of the MACD line, the signal line and the histogram there), a
// BUY likewise toward the pane's bottom, once as it gets there
// (_shared/macd-level.ts decideZoneOnWindow): the owner's 「macdの青い線が上か
// 下の90%以上の所までいったら売買のメールを送る様に」, and for the top 「2で」
// (the pane's, 2026-10-14). Mailed under macdx_12_26_9_w600_1h_z90of120_v4
// (v26 and v27's was macdx_12_26_9_w600_1h_k0.8mv_v3; the id was made for
// the blue line's own top, which was never mailed, and is the pane's rule's);
// the subscriptions are as they were.
// #362 (docs §8.122): from v30 the band starts at 95% (ZONE_PCT 95), the
// owner's 「やっぱりメールの判断を95%に設定して」 (2026-10-19), mailed under
// macdx_12_26_9_w600_1h_z95of120_v6 (not _v5: the 80% cross rule of #359,
// never put out, was made under macdx_12_26_9_w600_1h_x80of120_v5, docs
// §8.121); the pane, the bars and the subscriptions are as they were.
// #384 (docs §8.127): from v31 the same rule on the 15-minute chart in place
// of the 1-hour one (MACDH_INTERVALS), the owner's 「メールの判断15分足に変更して」
// (2026-10-26): the same 600 bars, 120-bar pane and 95%, now 15-minute bars,
// mailed under macdx_12_26_9_w600_15min_z95of120_v7; the subscriptions are
// moved to the 15-minute chart of the same six.
// #386 (docs §8.129): from v33 back on the 1-hour chart (MACDH_INTERVALS),
// the owner's 「やっぱりメールの判断を1時間にしてください」 (2026-10-30): v30's
// rule again (600 bars, 120-bar pane, 95%), mailed under
// macdx_12_26_9_w600_1h_z95of120_v8 (not v6's id again, so the days on the
// 15-minute chart stay apart in the record); the subscriptions are moved back
// to the 1-hour chart of the same six.
// #397 (docs §8.150): from v39 the email is a ride (_shared/macd-ride.ts,
// research/macdride-spec.md), the owner's 「MACD 90%→96%: 足の確定で入ると 96%
// まで行く メールをこれに変更、なので、一つのペアで2回メールを送る」
// (2026-11-12): email 1 at the close of the 1-hour bar at which the blue line
// came into the 90% band of the pane's top (a BUY) or bottom (a SELL) with
// the bar before outside it, an entry with the flow (the opposite side of
// v28 to v38's); a notice in its place where the line is already at 96% at
// that close; email 2 the moment the line reaches 96% of the same edge. The
// 95% email is stopped: its id, macdx_12_26_9_w600_1h_z95of120_v8, is never
// written again. Three ids, one a mail, built from the ride's constants
// (rideRuleId): macdx_12_26_9_w600_1h_ride90to96of120_in_v9 (email 1),
// ..._at_v9 (the notice) and ..._out_v9 (email 2). They start as the app
// reads the rule back from them; the subscriptions keep rule = 'macdx', on
// the same charts.
// v40 (docs §8.155; research/macdfade1h-prod-spec.md): the MACD email is the
// fade at a closed 1-hour bar, the owner's 「もうシンプル96%の足できたら逆張り
// のメールちょうだい」, then 「メールを1時間足から15分足に変更」, then 「やっぱり
// メールの判断1時間足で」 (2026-11-17): one email at the close of the 1-hour
// bar at which the blue line is at 96% or more of the pane's top (a SELL) or
// bottom (a BUY), the bar before not at 96% (_shared/macd-fade.ts
// fadeCloseEntryAt, on the 600 closes ending at the bar), with the price in
// only (a pair's ask close for a BUY and bid close for a SELL of GMO's 1-hour
// bar, gold's close): no take-profit and no stop price. v9's ride and its
// three ids are written no more. One id, built from the constants
// (MACDH_RULE_ID, below MACDH_INTERVALS, which stayed the 1-hour chart):
// macdx_12_26_9_w600_1h_fade96of120_in_v11 (v11: a number no id ever written
// held, spec 3.7). The subscriptions kept rule = 'macdx', on the same charts.
// v41 (research/macdfade15min-prod-spec.md): the same fade, each pair on its
// own chart, the owner's per-pair decision (2026-11-19: each pair's email on
// the timeframe of its higher win rate, 15-minute or 1-hour bars; gold stays
// on 1-hour bars until it is measured another way): USD/JPY and AUD/USD on
// the 15-minute chart, EUR/JPY, AUD/JPY, EUR/USD and gold on the 1-hour chart
// as v40 (MACDH_INTERVAL_OF). The rule is the same on both: the 600 closes
// ending at the bar, 96%, the bar before not at 96%, the pane of the newest
// 120 bars of the chart, the price in (a pair's ask close for a BUY and bid
// close for a SELL of GMO's bar of the pair's own chart, gold's close), no
// take-profit and no stop price. One id per chart (macdhRuleId):
// macdx_12_26_9_w600_15min_fade96of120_in_v12 on 15-minute bars (v12: 11 is
// v40's, and every change of the MACD email's chart raised the number, spec
// 3.7) and v40's macdx_12_26_9_w600_1h_fade96of120_in_v11 on 1-hour bars
// (nothing of the rule changes for those four, so a 1-hour close judged by
// both v40 and v41 at the switch is mailed once a follower). The
// subscriptions keep rule = 'macdx'; the '1h' rows of USD/JPY and AUD/USD get
// a '15min' twin before the release (spec 3.6), the other four's '1h' rows
// stay as they are.
// v43: the five pairs on 5-minute bars, gold kept on 1-hour bars. The owner:
// 「fxと金は全て5分足に切り替えて」 (2026-11-26), then 「いや、もう本番変えて。
// 5分足に」 (production switched now, before anything is measured), then
// 「金は1時間足で判断して」 (2026-11-27, final: gold stays on its 1-hour
// chart). USD/JPY, AUD/USD, EUR/JPY, AUD/JPY and EUR/USD on the 5-minute chart
// (MACDH_INTERVAL_OF), read as every GMO 5-minute chart is (GMO's bars right
// after the close and 1 and 3 minutes after, gmoIntervalsDue; fresh 10
// minutes, freshFor), mailed under macdx_12_26_9_w600_5min_fade96of120_in_v13
// (v13: every change of the MACD email's chart raised the number, and no
// 'macdx' id held it); gold on its 1-hour chart with v40's
// macdx_12_26_9_w600_1h_fade96of120_in_v11, read and mailed exactly as in
// v42. The rule is the same: the 600 closes ending at the bar, MACD(12, 26,
// 9), the pane of the newest 120 bars of the chart (on 5-minute bars, 10
// hours), 96%, the bar before not at 96%, the price in (a pair's ask close for
// a BUY and bid close for a SELL of GMO's 5-minute bar, gold's close), no
// take-profit, no stop, one email. Nothing of the fade has been measured on
// 5-minute bars: a pair's mail says so (renderFadeMail), and the two runs of
// record (15 minutes, 1 hour) stay in the app's notes only. The subscriptions
// keep rule = 'macdx': each pair's '5min' twin is added in production by hand
// before the release; the pairs' old '15min' and '1h' rows are kept until the
// morning check has read the new form (no run reads them: they are not 'macdx'
// charts from v43), and gold's '1h' rows stay as they are.
// v46: EUR/JPY on the 15-minute chart again, the other four pairs on 5-minute
// bars, gold on 1-hour bars. The owner: 「ユーロ円は15分足」 (2026-11-30), not
// measured first (「量らなくていい、すぐ実装して これからも」, 2026-11-29).
// EUR/JPY is read as v41 and v42 read USD/JPY's and AUD/USD's 15-minute chart
// (GMO's bars right after each quarter-hour close and 1 and 3 minutes after,
// gmoIntervalsDue; fresh 20 minutes, freshFor("15min")) and mailed under v41's
// macdx_12_26_9_w600_15min_fade96of120_in_v12 (MACDH_FADE_VERSION_OF), its
// mail with the 15-minute run's measured paragraph (renderFadeMail). The rule
// is the same. EUR/JPY's '15min' subscription twin is added in production by
// hand before the release; its '5min' and '1h' rows stay (no run reads them).
// MACDH_K is v26's k, kept with the rule it belongs to (decideScaledOnWindow,
// which the morning check's SQL v3 mirrors); no email uses it from v28.
export const MACDH_K = 0.8;
// v40: the version in the fade's rule id (spec 3.7). v41: one version per
// chart (research/macdfade15min-prod-spec.md 3.2 item 3 and 3.7): 12 on the
// 15-minute chart (a number no 'macdx' id ever written held), 11 on the 1-hour
// chart (v40's, written from 2026-11-18). No single version stands beside it
// (v40's MACDH_FADE_VERSION is gone): one would read as the one in force.
// v43: 13 on the 5-minute chart (the five pairs'; no 'macdx' id ever held 13).
// 11 stays gold's, in force; 12 is no chart's in force from v43 (no pair is on
// '15min'), kept so the ids written up to v42 can still be built. v46: 12 is in
// force again, EUR/JPY's (the only pair on '15min'). v48: 14 on the 30-minute
// chart (gold's; no 'macdx' id ever held 14). 11 is no chart's in force from
// v48 (nothing on '1h'), kept so the ids written up to v47 can still be built.
// v49 (the owner, 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに
// 変更して」; _shared/macd-fade.ts FADE_PCT 100): 15 on every chart, with the
// tag fade100of120 (no 'macdx' id ever held 15). The 96% ids (fade96of120,
// v11 to v14) are no longer built here: their rows stay in signal_alerts as
// written, and the app reads the level back from the id. v50 (gold back on its
// 1-hour chart): gold's id is the '1h' one, macdx_12_26_9_w600_1h_fade100of120_in_v15,
// which no row held before v50 (nothing was on '1h' in v49); '30min' is no
// chart's in force from v50, kept so the ids written in v49 (gold, 2026-12-06
// and 07) can still be built. v51 (the five pairs on '1h' too): the pairs' id is
// the same '1h' one, which only gold's rows held before v51 (a row's pair tells
// them apart); '5min' and '15min' are no chart's in force from v51, kept so the
// ids written in v49 and v50 (the pairs, 2026-12-06 to 08) can still be built.
// v52 (gold on '15min' too, its '1h' kept): '15min' is in force again, gold's
// (macdx_12_26_9_w600_15min_fade100of120_in_v15, the id EUR/JPY's rows held
// in v49 and v50: a row's pair tells them apart); '1h' stays in force for the
// five pairs and gold.
// v53 (gold's '15min' cancelled, every pair and gold on '1h' only): '15min' is
// no chart's in force again, kept so the ids written under it can still be
// built (EUR/JPY's in v49 and v50, and any gold's in v52); '1h' is the one
// chart in force.
// v54 (gold on '30min' only, the five pairs on '1h'): '30min' is in force
// again, gold's, under macdx_12_26_9_w600_30min_fade100of120_in_v15, the id
// gold's rows held in v49 (2026-12-06 and 07, the same rule: v50 reused the
// '1h' v15 id the same way); '1h' stays in force for the five pairs only. The
// '5min' and '15min' ids still build, for the rows written under them
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに
// 変えて。」, not measured first, as CLAUDE.md says): 16 on the one chart in force, '1h', for the touch rule
// (_shared/macd-fade-touch.ts: mailed the moment the line reaches 100% during the bar, not at its close):
// macdx_12_26_9_w600_1h_fade100of120_in_v16 (no 'macdx' id ever held 16), so a touch row is never a close row. The
// five pairs and gold share it (the owner, 2026-12-17: 「金は1時間足で判断して」, not measured first: gold on '1h'
// again, MACDH_INTERVAL_OF), a row's pair telling them apart, as in v50 to v53. The v15 id of '1h' (the close rule's,
// v49 to v54) is no longer built here: its rows stay in signal_alerts as written. '30min' (gold's in v54) is no chart in
// force from v55 and goes back to 15 (no row was ever written under a '30min' v16 id: v55 was built with gold on
// '30min' and moved to '1h' before its release), so the ids gold's rows held in v49 and v54
// (macdx_12_26_9_w600_30min_fade100of120_in_v15) can still be built; '5min' and '15min' are no chart in force and stay
// 15, for the rows written under them
export type MacdhChart = "5min" | "15min" | "30min" | "1h";
export const MACDH_FADE_VERSION_OF: Readonly<Record<MacdhChart, number>> = { "5min": 15, "15min": 15, "30min": 15, "1h": 16 };
// #291: the video's way (docs §8.112, _shared/sweep-cross.ts): EMA 20 and EMA
// 80, judged on the 600 closed bars ending at the bar, crosses counted from
// its 241st, the stop a pip beyond the last five bars, the targets 15 and 20
// pips
export const SWEEPX_RULE_ID =
  `sweepx_ema${SWEEPX.fast}_${SWEEPX.slow}_w${SWEEPX.window}_from${SWEEPX.warm}` +
  `_sl${SWEEPX.slBars}b${SWEEPX.slPips}p_tp${SWEEPX.tp1Pips}_${SWEEPX.tp2Pips}_v1`;
// #385: AMD Po3 v2.4.0 at its default settings (docs §8.128)
export const AMDPO3_RULE_ID = `amdpo3_${AMD_PO3.version}_defaults_v1`;
// #387: the EMA 20 / 200 way (docs §8.130, research/ema-return-spec.md):
// judged on the 600 closed bars ending at the bar, crosses counted from its
// 401st, swings 3 bars on each side, the 1st and 2nd bars after the break no
// return move
export const EMARM_RULE_ID =
  `emarm_ema${EMA_RETURN.fast}_${EMA_RETURN.slow}_w${EMA_RETURN.window}_from${EMA_RETURN.warm}_piv${EMA_RETURN.piv}_skip${EMA_RETURN.skip}_v1`;
// #395: a sharp rise (fall): the 1-hour bar's high (low) SPIKE.k times the mean
// range of the SPIKE.bars closed bars before it away from its open
export const SPIKE_RULE_ID = `spike_1h_x${SPIKE.k}_r${SPIKE.bars}_v1`;
// The id each rule's emails are recorded under now (#324: 'macdx' under the
// 1-hour rule's; #397: v39 under its email 1's, the ride's other two mails
// each under its own; v40: the fade's one id). v41: 'macdx' has one id per
// chart (macdhRuleId, by the signal's interval), so it has no answer here: it
// throws, and signalRuleId (its only caller) takes the chart's id. v43:
// 'stockmacd' likewise (stocks.ts stockmacdRuleId: v5 on '15min', v6 on '1h';
// v44: v7 on '5min', 7267.T's; v53: every share's on '1h', v9 from v49)
export const indicatorRuleId = (rule: IndicatorRule): string => {
  if (rule === "macdx") throw new Error("indicatorRuleId: 'macdx' has one id per chart (macdhRuleId of the signal's interval)");
  if (rule === "stockmacd") throw new Error("indicatorRuleId: 'stockmacd' has one id per chart (stockmacdRuleId of the signal's interval)");
  return rule === "qtrend"
    ? QTREND_RULE_ID
    : rule === "sweepx"
    ? SWEEPX_RULE_ID
    : rule === "amdpo3"
    ? AMDPO3_RULE_ID
    : rule === "emarm"
    ? EMARM_RULE_ID
    : rule === "spike"
    ? SPIKE_RULE_ID
    : ULTRA_RULE_ID;
};
// The id a signal's row is written under (signal_alerts.rule, part of the key
// that keeps a mail from being sent twice): its rule's (indicatorRuleId).
// (#397: v39's ride wrote each of its three mails under that mail's own id;
// v40: the fade has one mail and one id.) v41: a 'macdx' signal's is its
// chart's (macdhRuleId(s.interval): v12 on '15min', v40's v11 on '1h'), so
// signalRow, claimRow and mailRide's read carry the chart's id
// (research/macdfade15min-prod-spec.md 3.2 item 4); it throws for a chart
// with no version. v43: v13 on '5min' (the five pairs), v11 on '1h' (gold);
// and a 'stockmacd' signal's is its chart's too (stocks.ts stockmacdRuleId:
// v5 on '15min', v6 on '1h', 4063.T's; v44: v7 on '5min', 7267.T's), so a
// share's row carries the id of
// the chart it was judged on, whatever row it is followed by. v53: a 'macdx'
// signal's on '1h' only (the five pairs and gold), and every share's on '1h'
// (stockmacd_12_26_9_w600_1h_fade100of120_in_v9), followed by its '15min' row
export const signalRuleId = (s: Pick<IndicatorSignal, "rule" | "interval">): string =>
  s.rule === "macdx" ? macdhRuleId(s.interval) : s.rule === "stockmacd" ? stockmacdRuleId(s.interval) : indicatorRuleId(s.rule);

// Every pair the live chart has, on these timeframes; those read from
// Twelve Data on 1 hour and up only, but gold on 15 minutes too (#212, the
// owner 2026-10-07: gold's 15-minute ULTRA emails; one more Twelve Data read
// a 15-minute close, within the day's 800 shared with the chart)
export const INDICATOR_PAIRS: readonly string[] = LIVE_PAIRS;
export const INDICATOR_INTERVALS = ["5min", "15min", "1h", "4h", "1day"] as const;
export const TWELVE_ALERT_INTERVALS = ["1h", "4h", "1day"] as const;
export const GOLD_ALERT_INTERVALS = ["15min", "1h", "4h", "1day"] as const;
export const indicatorIntervalsFor = (pair: string): readonly string[] =>
  isGold(pair) ? GOLD_ALERT_INTERVALS : isTwelvePair(pair) ? TWELVE_ALERT_INTERVALS : INDICATOR_INTERVALS;
export const isIndicatorChart = (pair: unknown, interval: unknown): boolean =>
  typeof pair === "string" && typeof interval === "string" && INDICATOR_PAIRS.includes(pair) &&
  indicatorIntervalsFor(pair).includes(interval);
// Read from GMO (its free public bars), or from Twelve Data
export const isGmoChartPair = (pair: string): boolean => GMO_SYMBOLS[pair] !== undefined && !isTwelvePair(pair);

// #275: the MACD rule is read on the 5-minute chart only (the rule was frozen
// and measured there, §8.109) and on GMO's currency pairs only (the 600
// closed bars it judges on are GMO's own, mid of bid and ask; gold and the
// pairs read from Twelve Data are not offered)
// #324: from v25 that rule is no longer mailed (the 1-hour rule below is, in
// its place), but the studies still decide through it (research/macdx.ts,
// research/ownerhold-data.ts, §8.113's research/chartbest-*): its chart and
// macdxSignals are kept as they were
export const MACDX_INTERVALS = ["5min"] as const;
export const MACDX_PAIRS: readonly string[] = INDICATOR_PAIRS.filter((p) => isGmoChartPair(p) && !isGold(p));
export const isMacdxChart = (pair: unknown, interval: unknown): boolean =>
  typeof pair === "string" && typeof interval === "string" && MACDX_PAIRS.includes(pair) &&
  (MACDX_INTERVALS as readonly string[]).includes(interval) && isIndicatorChart(pair, interval);
// #324: the charts the MACD email ('macdx') is followed on from v25: the
// 1-hour chart of the five pairs the owner chose (「今の5ペア」). The level was
// the owner's number on USD/JPY's chart, so the other GMO pairs were not
// offered (on the cheap yen pairs — HUF/JPY is some 0.4 yen — 0.085 is
// another thing altogether). #339: the level is each pair's own from v26,
// and the owner kept the five pairs (「今の5ペア」)
// #345 (docs §8.118): and gold, from v27 (the owner: 「金も1時間足でmacdのクロス
// でメールを送るようにして」). Its bars are Twelve Data's, not GMO's (GMO has no
// gold), kept by the live chart and read by the sweep as gold's other Twelve
// Data charts are; the level is the same rule's, MACDH_K times gold's usual
// hourly move (dollars), so nothing in the rule is gold's own.
// #353 (docs §8.119): from v28 the zone rule on the same charts (the five
// pairs and gold): each on its own MACD, so nothing in it is a pair's or
// gold's own either.
// #384 (docs §8.127): from v31 their 15-minute chart in place of the 1-hour
// one (the owner: 「メールの判断15分足に変更して」). The five pairs' 15-minute
// bars are GMO's, read 0, 1 and 3 minutes after each quarter hour
// (gmoIntervalsDue); gold's are Twelve Data's, read from a minute after the
// close (twelveCloseDue), one read a close, within the day's reads shared with
// the chart (gold's 15-minute ULTRA emails were read the same way, #212).
// #386 (docs §8.129): from v33 their 1-hour chart again, as up to v30 (the
// owner: 「やっぱりメールの判断を1時間にしてください」): the five pairs' bars
// read 0, 3 and 5 minutes after the hour, gold's from a minute after the close.
// v40 (docs §8.155; research/macdfade1h-prod-spec.md 2.4, 3.2 and 3.6): the
// MACD fade on the same 1-hour charts, read and judged as v39 read them
// (「やっぱりメールの判断1時間足で」).
// v41 (research/macdfade15min-prod-spec.md 2.4, 3.2 and 3.6): each pair on
// its own chart, the owner's per-pair decision (2026-11-19: 「それぞれのペア
// に合った時間足で判断のメールを流すようにしましょう」; gold stays on 1-hour
// bars until it is measured another way). MACDH_INTERVAL_OF (v52: with
// MACDH_MORE_CHARTS_OF, both read through macdhChartsOf; v53: that map
// empty again) is the one place
// that says on which charts a pair's mail is judged: USD/JPY and AUD/USD on
// the 15-minute chart, read as v31 read it (GMO's bars 0, 1 and 3 minutes
// after each quarter hour, gmoIntervalsDue; fresh 20 minutes, freshFor);
// EUR/JPY, AUD/JPY and EUR/USD on the 1-hour chart, read as v40 (0, 3 and 5
// minutes after the hour, fresh 30 minutes); gold on its 1-hour chart as v40
// (Twelve Data's bars from a minute after the close to :29, twelveCloseDue).
// It drives isMacdhChart (v41 to v51: one chart a pair; v52: a pair's
// charts, macdhChartsOf; v53: one chart a pair again, '1h'), and through it
// isIndicatorChartFor('macdx'), the run's subscriptions, the fade's
// followers, set / set_many and the econ digest's recipients
// (econ-calendar/mailer.ts); the status call sends it as macdx.limited. The
// subscriptions move for USD/JPY and AUD/USD only: v41 reads, offers and
// accepts their '15min' row, so each '1h' row of theirs gets a '15min' twin
// before the release (spec 3.6); the other four keep their '1h' rows.
// v43: the five pairs on the 5-minute chart (the owner: 「fxと金は全て5分足に
// 切り替えて」, 2026-11-26), read as every GMO 5-minute chart is (GMO's bars
// right after each 5-minute close and 1 and 3 minutes after, gmoIntervalsDue;
// fresh 10 minutes, freshFor("5min")); gold on its 1-hour chart as before (the
// owner: 「金は1時間足で判断して」, 2026-11-27: Twelve Data's bars from a minute
// after the close to :29, twelveCloseDue; gold has no 5-minute chart,
// GOLD_ALERT_INTERVALS). v43 reads, offers and accepts each pair's '5min' row
// and gold's '1h' row only, so each pair gets a '5min' twin by hand before the
// release; their '15min' and '1h' rows stay until the morning check has read
// the new form (no run reads them), gold's '1h' rows as they are. The econ
// digest's recipients (econ-calendar/mailer.ts) go by this map too, but
// econ-calendar bundles its own copy of this file and is not in the default
// deploy list: it is deployed by name (workflow_dispatch,
// functions=econ-calendar) right after the merge, before the pairs' old rows
// are deleted, as v41 did (docs §8.156).
// v46: EUR/JPY on the 15-minute chart (the owner, 2026-11-30: 「ユーロ円は15分
// 足」), read as v41 read USD/JPY's and AUD/USD's (0, 1 and 3 minutes after
// each quarter hour, fresh 20 minutes); the other four pairs on 5-minute bars
// and gold on 1-hour bars as v43 to v45. EUR/JPY's '15min' row gets a twin of
// its '5min' row by hand before the release (the run reads a pair's own chart's
// rows only); the econ digest's recipients follow (econ-calendar deployed by
// name after the merge, as v41 and v43)
// v48: gold on its 30-minute chart (the owner, 2026-12-02: 「金は30分足で判断し
// て」, not measured first), the five pairs as v46. Gold's 30-minute bars are
// Twelve Data's own (its "30min" series), read from a minute after each
// half-hour close (twelveCloseDue on the 30-minute grid; fresh 20 minutes,
// freshFor("30min")), one read a close (48 a day, within the day's reads; the
// days before held 2 to 60), kept in live_chart_fallback under '30min' (the
// chart's 30-minute gold is made of its 15-minute bars and does not read that
// row). '30min' is gold's MACD chart only (GOLD_MACDH_CHART, isMacdhChart): no
// other rule is offered gold's 30-minute chart (GOLD_ALERT_INTERVALS is as it
// was). Gold's '30min' row gets a twin of each '1h' row by hand before the
// release; the '1h' rows stay (no run reads them for 'macdx'); the econ
// digest's recipients follow (econ-calendar deployed by name after the merge)
// v50: gold on its 1-hour chart again (the owner, 2026-12-07: 「金の判断して1時間
// 足にして」, not measured first), the five pairs as v46 to v49. Gold is read and
// judged as v43 to v47 read it (Twelve Data's 1-hour bars from a minute after
// the close, twelveCloseDue; fresh 30 minutes, freshFor("1h")), a chart the run
// reads for its other rules too (isIndicatorChart), so v48's '30min' exception
// (GOLD_MACDH_CHART) is gone: gold's 30-minute chart is no rule's again. Its
// follows are its '1h' rows, which v48 left in place (one, read in production
// on 2026-12-07 with its '30min' twin beside it): no row is added; the '30min'
// rows stay (no run reads them). The econ digest's recipients follow
// (econ-calendar deployed by name after the merge)
// v51: the five pairs on their 1-hour chart too (the owner, 2026-12-08: 「FX の
// 通貨の判断を全部1時間足に変更して」, not measured first, as CLAUDE.md says for a
// change of the emails' timeframe), gold on 1-hour bars as v50: every 'macdx'
// chart is '1h'. A pair's 1-hour chart is read as v40 to v42 read EUR/JPY's,
// AUD/JPY's and EUR/USD's (GMO's 1-hour bars right after each hourly close and 3
// and 5 minutes after, gmoIntervalsDue; fresh 30 minutes, freshFor("1h"); the
// 601 bars from the kept day files, klinePreloadDays("1h"): 40 days, which
// production held for all five pairs, both sides, every weekday from 2026-10-28
// to 2026-12-07, read 2026-12-08), mailed under the '1h' id at v49's 100%
// (MACDH_FADE_VERSION_OF: macdx_12_26_9_w600_1h_fade100of120_in_v15, gold's
// since v50). No pair is on '5min' or '15min' any more, so the 5-minute direct
// read (kline-direct.ts) reads nothing. The follows are each pair's '1h' rows:
// AUD/JPY's, EUR/JPY's and EUR/USD's were kept from v42; USD/JPY and AUD/USD
// get a twin of their '5min' row by hand before the release; the '5min' and
// '15min' rows stay (no run reads them). The econ digest's recipients follow
// (econ-calendar deployed by name after the merge)
// v52: gold on its 15-minute chart too, its 1-hour chart kept (the owner,
// 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first, as CLAUDE.md
// says for a change of the emails' timeframe); the five pairs on '1h' only, as
// v51. This map stays each pair's first chart, as it was (gold's '1h'); gold's
// second chart is in MACDH_MORE_CHARTS_OF, below, and every reader of a pair's
// charts reads both through macdhChartsOf (isMacdhChart, the screen's column
// list, the fade's refusal in renderFadeMail and the status call's
// macdx.limited). Gold's '15min' follows are new rows beside its '1h' ones (a
// twin of each '1h' row added by hand before the release; the '1h' rows stay
// and are still read: two mail streams, not a move). The econ digest's
// recipients follow (econ-calendar deployed by name after the merge)
// v53: gold's 15-minute chart cancelled, every pair and gold on '1h' only
// (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にし
// て。」, not measured first, as CLAUDE.md says for a change of the emails'
// timeframe). This map is v51's and v52's (every entry '1h'), and
// MACDH_MORE_CHARTS_OF, below, is empty again, so macdhChartsOf gives each of
// the six ["1h"], as v51 did: gold is read, judged and mailed on its 1-hour
// chart only, under macdx_12_26_9_w600_1h_fade100of120_in_v15, its mail byte
// for byte as in v51 and v52. Gold's '15min' 'macdx' rows (v52's twins of its
// '1h' rows) are no 'macdx' charts any more: no run reads them for the fade
// (the run's subscriptions are those isIndicatorChartFor accepts), set and
// set_many refuse them, the test mail leaves them out, and the econ digest's
// recipients do not count them (econ-calendar deployed by name after the
// merge, as before); they stay in the table as written. Gold's '1h' rows are
// its follows, as in v50 to v52. The five pairs as in v51
// v54: gold on its 30-minute chart only (the owner, 2026-12-11: 「やっぱり金は
// 30分足で判断して」, not measured first, as CLAUDE.md says for a change of the
// emails' timeframe), as in v48 and v49; the five pairs on '1h' as v51 to v53.
// Gold's 1-hour MACD fade emails stop (a move, not a second stream: its '1h'
// chart is no 'macdx' chart, MACDH_MORE_CHARTS_OF staying empty, so
// macdhChartsOf gives gold ["30min"]). Gold's 30-minute bars are Twelve Data's
// own "30min" series, as v48 read them (twelveDataUrl with interval=30min,
// GOLD_BARS a read), from a minute after each half-hour close
// (twelveCloseDue on the 30-minute grid; fresh 20 minutes, freshFor("30min")),
// kept in live_chart_fallback under '30min' (a row only this run writes: the
// app's 30-minute gold chart is made of the stored '15min' row's bars, two to a
// bar, live-chart TWELVE_BUILT; the '30min' row was last written in v49, so
// the first close reads Twelve Data). '30min' is no chart the run reads for
// gold's other rules (GOLD_ALERT_INTERVALS is as it was), so v48's exception
// is back (GOLD_MACDH_CHART, isMacdhChart): no other rule is offered gold's
// 30-minute chart. Mailed under the '30min' id
// (macdx_12_26_9_w600_30min_fade100of120_in_v15). Gold's follows are its
// '30min' 'macdx' rows, which v48 added and v50 to v53 left in place (no row is
// added: the one follower has one, read in production on 2026-12-11 beside its
// '1h' and '15min' rows); its '1h' and '15min' 'macdx' rows are no 'macdx'
// charts any more (not read for the fade, refused by set and set_many, left out
// of the test mail and the econ digest's recipients, econ-calendar deployed by
// name after the merge as before) and stay in the table as written
// v55: gold on its 1-hour chart again (the owner, 2026-12-17: 「金は1時間足で判断
// して」, not measured first, as CLAUDE.md says for a change of the emails'
// timeframe), as in v50 to v53, judged by v55's touch rule (sent the moment the
// line reaches 100% during the bar) like the five pairs. Gold's 30-minute
// emails stop (a move, not a second stream: MACDH_MORE_CHARTS_OF stays empty,
// so macdhChartsOf gives gold ["1h"], as each of the five pairs). Gold's closed
// 1-hour bars are Twelve Data's '1h' series, the stored row live_chart_fallback
// XAU/USD '1h' (the app's 1-hour gold chart reads the same row), looked for
// from a minute after each hourly close (twelveCloseDue on the 1-hour grid;
// fresh 30 minutes, freshFor("1h")), as v50 to v53 read it; the bar forming is
// made of the minutes recorded from Swissquote's prices since the hour opened
// (public.gold_tick_bars, as the sharp rise's goldHourBar; index.ts
// fadeTouchRead). '1h' is a chart the run reads for gold's other rules too
// (isIndicatorChart), so v48's and v54's '30min' exception (GOLD_MACDH_CHART)
// is gone again, as in v50: gold's 30-minute chart is no rule's. Mailed under
// the '1h' id (macdx_12_26_9_w600_1h_fade100of120_in_v16, the five pairs' id: a
// row's pair tells them apart). Gold's follows are its '1h' 'macdx' rows (its
// '1h' row was taken out on 2026-12-15, docs §8.165, so a twin of its '30min'
// row is added by hand before the release, as in v46 and v48; the '30min' row
// stays in the table, no 'macdx' chart, unread for the fade). Twelve Data:
// about one read an hourly close for gold's 1-hour chart while it is followed,
// fewer than v54's one a half-hour close (counted from the code, not measured)
export const MACDH_INTERVAL_OF: Readonly<Record<string, MacdhChart>> = {
  "USD/JPY": "1h",
  "AUD/USD": "1h",
  "EUR/JPY": "1h",
  "AUD/JPY": "1h",
  "EUR/USD": "1h",
  "XAU/USD": "1h",
};
// (v48, back in v54: GOLD_MACDH_CHART, "30min", gold's MACD chart, which no
// other rule reads. Gone in v50 and again in v55: gold's MACD chart, '1h', is
// one the run reads for its other rules, so no exception is needed)
// v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured
// first): the charts a pair is judged on besides its MACDH_INTERVAL_OF one.
// Gold's '15min': Twelve Data's 15-minute bars, a chart offered to gold's
// other rules (GOLD_ALERT_INTERVALS, isIndicatorChart) and read only while
// someone follows it (on 2026-12-07/08 the run read gold '1h' only, docs
// §8.160, so v52's '15min' rows most likely add this read; not measured),
// read from a minute after each quarter-hour close until the next close
// (twelveCloseDue looks at the newest close only, so freshFor("15min"), 20
// minutes, never binds), judged and mailed apart from its '1h' chart under
// the '15min' id (macdx_12_26_9_w600_15min_fade100of120_in_v15, the id
// EUR/JPY's rows held in v49 and v50: a row's pair tells them apart). Both
// gold charts close together at each full hour, each judged and mailed on
// its own (one side a bar is per chart, mailRide).
// v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足
// にして。」, not measured first): empty. Gold's '15min' (v52's, from
// 2026-12-10) is cancelled: no pair is judged on a second chart, and every
// pair's charts are its MACDH_INTERVAL_OF one ('1h'). The map and
// macdhChartsOf are kept, so the readers of a pair's charts are as in v52.
// v54: still empty (gold's one chart, '30min', is its MACDH_INTERVAL_OF entry)
// v55: still empty (gold's one chart, '1h' again, is its MACDH_INTERVAL_OF entry)
export const MACDH_MORE_CHARTS_OF: Readonly<Record<string, readonly MacdhChart[]>> = {};
const MACDH_CHART_ORDER = ["5min", "15min", "30min", "1h"] as const;
// v52: a pair's 'macdx' charts, shortest first: its MACDH_INTERVAL_OF chart
// and its MACDH_MORE_CHARTS_OF ones (gold: ["15min", "1h"]; each of the five
// pairs: ["1h"]; anything else: []; v53: gold ["1h"] too, as each of the five
// pairs; v54: gold ["30min"]; v55: gold ["1h"] again). Own keys only, so a pair such as
// "toString" (renderFadeMail's refusal can be given any pair) gets [] and
// does not throw. Nothing here throws at load (live-chart and econ-calendar
// load this module when they boot)
export const macdhChartsOf = (pair: string): readonly MacdhChart[] => {
  const own = Object.prototype.hasOwnProperty.call(MACDH_INTERVAL_OF, pair) ? MACDH_INTERVAL_OF[pair] : undefined;
  const more: readonly MacdhChart[] = Object.prototype.hasOwnProperty.call(MACDH_MORE_CHARTS_OF, pair) ? MACDH_MORE_CHARTS_OF[pair] : [];
  return MACDH_CHART_ORDER.filter((iv) => iv === own || more.includes(iv));
};
// The screen's column list only (the status call's macdx.intervals): the
// charts of MACDH_INTERVAL_OF, shortest first (v41 and v42: ["15min", "1h"];
// v43: ["5min", "1h"]; v46: ["5min", "15min", "1h"]; v48: ["5min", "15min",
// "30min"]; v50: ["5min", "15min", "1h"] again; v51: ["1h"]; v52: ["15min",
// "1h"], every pair's charts through macdhChartsOf, gold's '15min' among
// them; v53: ["1h"] again; v54: ["30min", "1h"], gold's '30min' and the five
// pairs' '1h'; v55: ["1h"] again, gold and the five pairs), each pair's cell on its own charts and a "—" on
// the others. No code
// takes one of it as the fade's chart: a pair's charts are macdhChartsOf's.
// (Object.keys, not MACDH_PAIRS: that is declared below)
const MACDH_CHARTS: readonly string[] = Object.keys(MACDH_INTERVAL_OF).flatMap(macdhChartsOf);
export const MACDH_INTERVALS: readonly string[] = MACDH_CHART_ORDER.filter((iv) => MACDH_CHARTS.includes(iv));
export const MACDH_PAIRS: readonly string[] = [
  ...MACDX_PAIRS.filter((p) => ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"].includes(p)),
  GOLD,
];
// a 'macdx' chart: a pair of MACDH_PAIRS on its own chart (MACDH_INTERVAL_OF),
// and a chart the run reads (isIndicatorChart). Not a cross product: USD/JPY
// on '1h' and EUR/JPY on '15min' were not 'macdx' charts in v41 (v43: no pair
// on '15min' or '1h', and gold on '1h' only: gold on '5min' is no chart the
// run reads either, GOLD_ALERT_INTERVALS). v48: and gold on '30min', the
// chart the run read for gold's MACD only (GOLD_MACDH_CHART). v50: gold on
// '1h' again, a chart the run reads (isIndicatorChart), and the '30min'
// exception gone with GOLD_MACDH_CHART: gold on '30min' is no 'macdx' chart.
// v51: every pair and gold on '1h' only (no pair on '5min' or '15min')
// v52: a pair on one of its charts (macdhChartsOf): gold on '15min' and '1h',
// each of the five pairs on '1h' only. Still not a cross product: the pairs'
// '5min' and '15min' rows left from v49 and v50 are no 'macdx' charts (no run
// reads them), and gold on '5min' or '30min' is none either. Gold's '15min' is
// a chart the run reads (GOLD_ALERT_INTERVALS), so no exception is needed
// v53: every pair and gold on '1h' only again, as v51 (macdhChartsOf gives
// each of the six ["1h"]): gold on '15min' is no 'macdx' chart, though the
// run still reads that chart for gold's other rules (GOLD_ALERT_INTERVALS)
// v54: gold on '30min' only (macdhChartsOf gives gold ["30min"]), a chart the
// run reads for gold's MACD only, so v48's exception is back
// (GOLD_MACDH_CHART): gold on '1h' and '15min' is no 'macdx' chart, though the
// run still reads those charts for gold's other rules (GOLD_ALERT_INTERVALS);
// each of the five pairs on '1h' only, as v51 to v53
// v55: every pair and gold on '1h' only again, as v53 (macdhChartsOf gives each
// of the six ["1h"]), a chart the run reads (isIndicatorChart), and the '30min'
// exception gone with GOLD_MACDH_CHART, as in v50: gold on '30min' (and on
// '15min') is no 'macdx' chart, though the run still reads gold's 15-minute
// chart for its other rules (GOLD_ALERT_INTERVALS)
export const isMacdhChart = (pair: unknown, interval: unknown): boolean =>
  typeof pair === "string" && typeof interval === "string" && MACDH_PAIRS.includes(pair) &&
  (macdhChartsOf(pair) as readonly string[]).includes(interval) && isIndicatorChart(pair, interval);
// v40 (spec 3.7): the fade's one rule id, every part from a constant:
// macdx_12_26_9_w600_1h_fade96of120_in_v11. v41 (research/macdfade15min-prod-
// spec.md 3.2 item 3, 3.7): one id per chart, with the chart's version
// (MACDH_FADE_VERSION_OF): macdx_12_26_9_w600_15min_fade96of120_in_v12 on
// '15min', v40's macdx_12_26_9_w600_1h_fade96of120_in_v11 on '1h'. A chart
// with no version throws (v40's one MACDH_RULE_ID is gone). v43:
// macdx_12_26_9_w600_5min_fade96of120_in_v13 on '5min' (the five pairs'),
// v11 on '1h' (gold's); v12's '15min' id still builds, for the rows up to v42.
// v53: the '1h' id is the one in force (v15, MACDH_FADE_VERSION_OF); the
// '5min', '15min' and '30min' ids still build, for the rows written under them.
// v54: the '30min' id (gold's) and the '1h' id (the five pairs') are in force;
// the '5min' and '15min' ids still build
// v55: the '1h' id (v16, the touch rule's) is the one in force, the five pairs'
// and gold's; the '5min', '15min' and '30min' ids (v15) still build
export const macdhRuleId = (interval: string): string => {
  if (!Object.prototype.hasOwnProperty.call(MACDH_FADE_VERSION_OF, interval)) {
    throw new Error(`macdhRuleId: the MACD fade has no version on the chart "${interval}"`);
  }
  return fadeRuleId("macdx", interval, MACDH_FADE_VERSION_OF[interval as keyof typeof MACDH_FADE_VERSION_OF]);
};
// #291: the video's way is mailed on gold's 1-minute chart only (the owner:
// 「1分足のゴールド専用のゴールドの売買のメールだけはこれで判断して」), whose bars
// are the minutes recorded from Swissquote's prices (gold-minutes.ts); the
// chart draws its marks on every pair and timeframe
export const SWEEPX_PAIRS = ["XAU/USD"] as const;
export const SWEEPX_INTERVALS = ["1min"] as const;
export const isSweepxChart = (pair: unknown, interval: unknown): boolean =>
  typeof pair === "string" && typeof interval === "string" && (SWEEPX_PAIRS as readonly string[]).includes(pair) &&
  (SWEEPX_INTERVALS as readonly string[]).includes(interval);
// #387: the EMA 20 / 200 way is mailed on the 15-minute chart of the five
// pairs and gold (the owner: 「今の5ペア＋金の15分足」, 2026-10-30; the
// video's is GBP/JPY's 15-minute chart); the chart draws it on every pair and
// timeframe
export const EMARM_PAIRS: readonly string[] = MACDH_PAIRS;
export const EMARM_INTERVALS = ["15min"] as const;
export const isEmarmChart = (pair: unknown, interval: unknown): boolean =>
  typeof pair === "string" && typeof interval === "string" && EMARM_PAIRS.includes(pair) &&
  (EMARM_INTERVALS as readonly string[]).includes(interval) && isIndicatorChart(pair, interval);
// #395: a sharp rise or fall is mailed on the 1-hour chart of the five pairs
// and gold (the owner: 「5ペア＋金」, 2026-11-05); the chart draws it on every
// pair's 1-hour chart
export const SPIKE_PAIRS: readonly string[] = MACDH_PAIRS;
export const SPIKE_INTERVALS = ["1h"] as const;
export const isSpikeChart = (pair: unknown, interval: unknown): boolean =>
  typeof pair === "string" && typeof interval === "string" && SPIKE_PAIRS.includes(pair) &&
  (SPIKE_INTERVALS as readonly string[]).includes(interval) && isIndicatorChart(pair, interval);
// Whether a chart can be followed under a rule (#324: 'macdx' on the 1-hour
// rule's charts; #385: 'amdpo3' on Q-Trend's and ULTRA's; #387: 'emarm' on its own;
// #395: 'spike' on its own). v43: 'stockmacd' on its follow's chart, every
// share's '15min' row (stocks.ts isStockmacdChart), 4063.T's too, though its
// email is judged on its 1-hour bars (stocks.ts stockmacdChartOf). v53: every
// share's email is judged on its 1-hour bars, and every share's follow is
// still its '15min' row
export const isIndicatorChartFor =(rule: unknown, pair: unknown, interval: unknown): boolean =>
  rule === "macdx"
    ? isMacdhChart(pair, interval)
    : rule === "spike"
    ? isSpikeChart(pair, interval)
    : rule === "sweepx"
    ? isSweepxChart(pair, interval)
    : rule === "emarm"
    ? isEmarmChart(pair, interval)
    : rule === "stockmacd"
    ? isStockmacdChart(pair, interval)
    : isIndicatorChart(pair, interval);

// ULTRA's numbers are dollars on gold, pips on a currency pair (the chart's
// `isGoldPair(pair) ? 1 : pipSize(pair)`)
export const ultraUnit = (pair: string): number => (isGold(pair) ? 1 : pair.toUpperCase().includes("JPY") ? 0.01 : 0.0001);

// A signal is mailed while its bar closed at most this long ago: a missed
// run is covered by the next, and past this the price has moved on. The
// hourly and slower ones wait longer: those read from Twelve Data are read
// a few a minute (TWELVE_READS_PER_RUN), up to 48 at midnight UTC (#175:
// 18, six of them on three timeframes; #180: 21, seven).
// #291: gold's 1-minute bars, two minutes (docs §8.112)
// v48: gold's 30-minute bars (its MACD chart), 20 minutes, as the 15-minute
// ones (a fresh window as long as the bar would never close). v50: no rule is
// on a 30-minute chart (gold's MACD is on '1h' again, 30 minutes); the branch
// is kept as it was. v52: gold's MACD on '15min' too, 20 minutes here, which
// never binds on Twelve Data's 15-minute bars: twelveCloseDue looks at the
// newest close only, so such a bar is judged from 1 minute after its close
// until the next close (renderFadeMail's item 8 says 15 minutes). v53: gold's
// MACD on '1h' only again (30 minutes); the 15-minute branch is as it was, for
// the other rules on 15-minute charts. v54: gold's MACD on '30min' only, 20
// minutes here, as in v48 and v49 (unchanged branch): shorter than the bar, so
// a 30-minute bar is judged from 1 to 20 minutes after its close
// (twelveCloseDue), and renderFadeMail's item 8 says 20 minutes. v55: gold's
// MACD on '1h' again (30 minutes, the catch-up's window after an hourly close:
// renderFadeMail's item 8 says 30 minutes); the 30-minute branch is as it was
export const freshFor = (interval: string): number =>
  interval === "1min" ? 2 * 60_000 : interval === "5min" ? 10 * 60_000 : interval === "15min" || interval === "30min" ? 20 * 60_000 : 30 * 60_000;

export interface IndicatorSignal {
  rule: IndicatorRule;
  pair: string;
  interval: string;
  side: "BUY" | "SELL";
  // Q-Trend's STRONG (a bar in the last five opened in the 200-bar range's
  // end eighth); false for ULTRA
  strong: boolean;
  // the open of the bar it fired on, and when that bar closed, ISO
  barTime: string;
  closedAt: string;
  close: number;
  // Q-Trend: its trend line at the bar, and ε (ATR(14) of the bar before × 1)
  line: number | null;
  eps: number | null;
  // ULTRA: RSI(14) at the bar and the bar before, the entry (the close), the
  // stop and three targets (#291: the video's way, two)
  rsi: number | null;
  rsiPrev: number | null;
  sl: number | null;
  tps: number[] | null;
  // #275: the MACD rule's numbers at the bar (absent on the other rules')
  macd?: MacdxFacts | null;
  // #291: the video's way's (absent on the other rules')
  sweep?: SweepxFacts | null;
  // #324: the 1-hour MACD rule's (the MACD email's from v25; absent on the others'; #384: the 15-minute chart's from v31;
  // #386: the 1-hour chart's again from v33; #397: no email of the pairs' or gold's carries it from v39; v40: `fade`, below)
  macdh?: MacdhFacts | null;
  // #385: AMD Po3's (absent on the other rules')
  amd?: AmdFacts | null;
  // #387: the EMA 20 / 200 way's (absent on the other rules')
  emarm?: EmarmFacts | null;
  // #395: a sharp rise's or fall's (absent on the other rules')
  spike?: SpikeFacts | null;
  // v40: the MACD fade's (the MACD email's from v40, and the shares'; absent
  // on the other rules'). (#397: v39's `ride`, its three mails, went with it)
  fade?: FadeFacts | null;
  // v42 (research/allstocks-prod-spec.md 4.3): a share's stored name (Yahoo's
  // search's, set by the stocks run for a share outside the 22; absent on the
  // other rules'). Only the mail reads it: signalRow and the claim's body list
  // their own fields
  stockName?: string | null;
}

// v40 (docs §8.155; research/macdfade1h-prod-spec.md 3.4): what made the MACD
// fade's one email, at a closed bar (v40: a 1-hour bar; v41: a bar of the
// pair's own chart, 15-minute for USD/JPY and AUD/USD, 1-hour for the other
// pairs and gold, research/macdfade15min-prod-spec.md 3.4; v43: 5-minute for
// the five pairs, 1-hour for gold). `zside`: the edge of the MACD
// pane the line closed at, the top (a SELL) or the bottom (a BUY). m, top and
// bottom: the MACD line and the pane's edges at the bar's close (Z), as the
// shared code gives them, unrounded; share0 the line's share of that edge (m /
// top or m / bottom). `price`: the price in, a pair's ask close for a BUY and
// bid close for a SELL (GMO's bar of the chart judged, as given), gold's and a
// share's close. On a fade's signal barTime is the bar's open, closedAt its close,
// close its close as the chart draws it; no stop and no target (sl and tps
// null), and no text states either. (#397: v39's RideFacts, a mail of the
// ride, went with it)
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに
// 変えて。」, not measured first; _shared/macd-fade-touch.ts, the touch rule): the entry is seen while the bar forms (or,
// for a touch in the bar's last minutes, at the reads right after its close). Then m, top and bottom are the line and
// the pane's edges with the bar's high so far (the top side) or low so far (the bottom side) as its close, `price` the
// price when it was seen (a pair's latest bid for a SELL and ask for a BUY of GMO's 1-hour bar then; gold's newest
// Swissquote minute's close while the bar forms, Twelve Data's close after it; a share's latest Yahoo price), and the
// signal's closedAt is the moment it was seen (the run's clock, as the sharp rise's), no longer the bar's end:
// `barEnd` (ISO) keeps the bar's end, so that a mail can show both. Absent on a signal made without it (the tests'
// close-rule signals).
export interface FadeFacts {
  zside: FadeZoneSide;
  m: number;
  top: number;
  bottom: number;
  share0: number;
  price: number;
  barEnd?: string;
}

// #395: what was seen: the bar's open, how far it went (its high on a rise,
// its low on a fall, at the time seen), the move from the open, the usual
// range R (the mean high − low of the 120 closed bars before it) and the move
// as a multiple of R; whether the bar was still forming, and when it closes.
// A spike's closedAt is when it was seen (the sweep's clock), not the close,
// so the time to send is counted from there (docs §8.138)
export interface SpikeFacts {
  open: number;
  extreme: number;
  move: number;
  r: number;
  x: number;
  forming: boolean;
  closesAt: string;
  // the open hours between the newest bar R was made from and the bar (0;
  // 1 when gold's stored read was a bar behind: spikeRangeFor)
  behind: number;
}

// #387: what made the EMA 20 / 200 way enter: the cross, the touch of the
// 200 EMA, A (the highest high since the cross on a BUY, the lowest low on a
// SELL: target 1) and its bar, B's bar and the horizontal at its high (low),
// the break of both lines, the return move, each bar by its close (ISO), and
// the ratio of the distance to target 1 to the stop's
export interface EmarmFacts {
  crossClosedAt: string;
  touchClosedAt: string;
  a: number;
  aClosedAt: string;
  neck: number;
  neckClosedAt: string;
  breakClosedAt: string;
  retestClosedAt: string;
  rr: number;
}

// #385: what made AMD Po3 open its reference trade: the accumulation range as
// it stood (its high and low, and the bar it began on by its close, ISO), the
// side swept (HIGH: over the range, a SELL; LOW: under it, a BUY) and the
// sweep's tip, the risk (entry to stop) and the R:R as D's tooltip writes it
export interface AmdFacts {
  rangeHigh: number;
  rangeLow: number;
  rangeFromClosedAt: string;
  sweepSide: "HIGH" | "LOW";
  sweepExtreme: number;
  riskR: number;
  rr: string;
}

// #324: what made the 1-hour MACD rule fire, in price units (v25 to v27:
// MACD and its signal line at the cross, and the level held against).
// #353 (docs §8.119): from v28 the zone rule's (_shared/macd-level.ts
// decideZoneOnWindow): the MACD line (the blue line) at the bar, the top and
// bottom of the MACD pane of the ZONE_BARS ending at the bar (the highest and
// lowest of the MACD line, the signal line and the histogram there, and 0),
// and the mark the side's band starts at, ZONE_SHARE times the top (a SELL
// needs m >= mark) or the bottom (a BUY m <= mark), as compared, unrounded
export interface MacdhFacts {
  m: number;
  top: number;
  bottom: number;
  mark: number;
}

// #291: what made the video's way fire: the last wave's low (BUY) or high
// (SELL) that was taken and the bar it was on, how far the leg went past it
// and the bar, the two crosses before the bar's (the leg's start and the
// wave's), each bar by its close (ISO), and the two lines at the bar
export interface SweepxFacts {
  level: number;
  levelClosedAt: string;
  extreme: number;
  extremeClosedAt: string;
  legFromClosedAt: string;
  waveFromClosedAt: string;
  fast: number;
  slow: number;
}

// #275: what made the MACD rule fire, in price units: m the MACD line at the
// bar, x its distance from zero on the side the cross happened (C0: x > 0),
// avgRange the mean true range over the last 288 bars (C1: x at least a
// quarter of it), peak the wave's largest |MACD| (C2: x at least half of it)
export interface MacdxFacts {
  dir: "UP" | "DOWN";
  m: number;
  x: number;
  avgRange: number;
  peak: number;
}

// Every signal of either indicator whose bar closed inside `freshMs`, judged
// as the chart judges it. `closed`: the chart's closed bars for this chart,
// oldest first (live-chart historyRead / historyOfBars: its history, rounded
// as drawn) — ANCHOR_WINDOW of them, or as many as the chart's history
// holds where it holds fewer (GMO's daily bars: this year's file and last
// year's); the caller sees to that (a read cut short is not judged on).
// Fewer than Q-Trend's first line needs: nothing is judged.
export const indicatorSignals = (
  pair: string,
  interval: string,
  closed: ReadonlyArray<Candle>,
  nowMs: number,
  freshMs: number = freshFor(interval),
): IndicatorSignal[] => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined || closed.length <= QT_DEFAULTS.period) return [];
  const times = closed.map((c) => barOpenMs(c.datetime));
  if (times.some((t) => !Number.isFinite(t))) return [];
  const last = closed.length - 1;
  // the chart draws the newest CHART_BARS closed bars (and the one forming)
  const firstShown = Math.max(0, last - (CHART_BARS - 1));
  const from = anchoredStart(times, barStepMs(times.slice(firstShown)), firstShown, QT_DEFAULTS.period, last);
  const bars = closed.slice(from);
  const freshAt = (i: number) => {
    const open = times[i + from];
    const age = nowMs - (open + step);
    return age >= 0 && age <= freshMs ? open : null;
  };
  const out: IndicatorSignal[] = [];
  // #192: the stop 13 and the targets 4, 10 and 16, dollars on gold and pips
  // on a currency pair (before it #166's stop of 30 pips, #168's gold targets
  // of $30, $60 and $90, #173's pair targets of 20, 40 and 60 pips)
  const levels = ultraParamsFor(isGold(pair));
  const qt = qTrend(bars, QT_DEFAULTS, bars.length - 1);
  const atr = pineAtr(bars, QT_DEFAULTS.atrPeriod);
  for (const s of qt.signals) {
    const open = freshAt(s.i);
    if (open === null) continue;
    // what the close broke: the line as it stood (m[1] in Pine, past the
    // first `period` bars) by ε, ATR of the bar before × mult
    const line = s.i > QT_DEFAULTS.period ? qt.line[s.i - 1] : null;
    const a = s.i > 0 ? atr[s.i - 1] : null;
    // #156: ULTRA's stop and targets (the owner's choice), as the chart draws them
    const lv = ultraLevels(s.side, bars[s.i].close, ultraUnit(pair), levels);
    out.push({
      rule: "qtrend",
      pair,
      interval,
      side: s.side,
      strong: s.strong,
      barTime: new Date(open).toISOString(),
      closedAt: new Date(open + step).toISOString(),
      close: bars[s.i].close,
      line: line ?? null,
      eps: a === null ? null : QT_DEFAULTS.mult * a,
      rsi: null,
      rsiPrev: null,
      sl: lv.sl,
      tps: lv.tps,
    });
  }
  const ul = ultra(bars, bars.length - 1, ultraUnit(pair), levels);
  for (const tr of ul.trades) {
    const open = freshAt(tr.i);
    if (open === null) continue;
    out.push({
      rule: "ultra",
      pair,
      interval,
      side: tr.side,
      strong: false,
      barTime: new Date(open).toISOString(),
      closedAt: new Date(open + step).toISOString(),
      close: tr.entry,
      line: null,
      eps: null,
      rsi: ul.rsi[tr.i],
      rsiPrev: tr.i > 0 ? ul.rsi[tr.i - 1] : null,
      sl: tr.sl,
      tps: tr.tps,
    });
  }
  return out;
};

// #275: the MACD peak-and-valley rule (docs §8.109) at the newest closed bar.
// The sweep calls it beside indicatorSignals, not inside it: that one gives
// what the live chart labels (Q-Trend's and ULTRA's; src/test/indicator-
// alerts.test.tsx holds the two to each other), and the chart draws no
// MACD peak/valley label. It is judged as the study judged it: on the 600 closed bars ending at the
// bar and on nothing else (decideOnWindow, the code the rule was measured
// with), so the chart's `closed` — the 600 closed bars the sweep reads — gives
// exactly one decision, the newest bar's. Not on a short history, not on a
// chart the rule is not offered on, and only while the bar is fresh. Its
// stop and targets are ULTRA's (the rule has none of its own; the study
// followed these, docs §8.109 測り方). Only the newest bar is judged, so a bar
// GMO publishes after the reads at +0, +1 and +3 minutes (and not in time for
// the next close) is not judged late, as ULTRA's older bars are within their
// freshness window; the study's "mailed" is the same (docs §8.110).
export const macdxSignals = (
  pair: string,
  interval: string,
  closed: ReadonlyArray<Candle>,
  nowMs: number,
  freshMs: number = freshFor(interval),
): IndicatorSignal[] => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined || !isMacdxChart(pair, interval) || closed.length < MACDX_WINDOW) return [];
  const i = closed.length - 1;
  const open = barOpenMs(closed[i].datetime);
  if (!Number.isFinite(open)) return [];
  const age = nowMs - (open + step);
  if (age < 0 || age > freshMs) return [];
  const d = decideOnWindow(closed, i);
  if (d === null || !d.fire) return [];
  const close = closed[i].close;
  const lv = ultraLevels(d.side, close, ultraUnit(pair), ultraParamsFor(false));
  return [{
    rule: "macdx",
    pair,
    interval,
    side: d.side,
    strong: false,
    barTime: new Date(open).toISOString(),
    closedAt: new Date(open + step).toISOString(),
    close,
    line: null,
    eps: null,
    rsi: null,
    rsiPrev: null,
    sl: lv.sl,
    tps: lv.tps,
    // x is MACD on a down cross and minus MACD on an up cross (price units)
    macd: { dir: d.dir, m: d.dir === "DOWN" ? d.x : -d.x, x: d.x, avgRange: d.S / MACDX_N_TR, peak: d.P },
  }];
};

// #324: the MACD email's rule from v25 (docs §8.114; _shared/macd-level.ts)
// was judged here at the newest closed bar of a 1-hour chart (macdhSignals:
// v25's cross at the owner's level, v26's at the pair's own, §8.116; v27 gold
// too, §8.118; from v28 the zone rule, a SELL at the bar where the blue line
// came into the top band of the newest 120 bars' MACD pane and a BUY into the
// bottom band, §8.119, 95% from v30, §8.122; v31 on the 15-minute chart,
// §8.127; v33 on the 1-hour chart again, §8.129), with ULTRA's stop and
// targets.
// #397 (docs §8.150): from v39 that decision made no email: the MACD email
// was a ride (_shared/macd-ride.ts; research/macdride-spec.md), two emails a
// trade, its rows in public.macd_rides and public.macd_ride_state (not
// written from v40; v9's morning check and a rollback read them).
// v40 (docs §8.155; research/macdfade1h-prod-spec.md sections 2 and 3): the
// MACD email is the fade at a closed bar (v40: 1-hour; v41: each pair's own
// chart, MACDH_INTERVAL_OF, research/macdfade15min-prod-spec.md sections 2
// and 3; v43: the five pairs' 5-minute chart, gold's 1-hour). What a close does is
// fadeCloseEntryAt (_shared/macd-fade.ts) on the 600 closes ending there; the
// sweep (index.ts fadeAtClose) prices it and mails it, and keeps nothing.
// What is here: the price in, the signal, its row and its tag, all pure so
// that the tests and the shares' run can call them. No take-profit and no
// stop price.

// The price in at a bar's close, from GMO's bar with both sides (as given,
// unrounded): a BUY is filled on the ask, a SELL on the bid (fillSide,
// track-outcomes/quotes.ts): the study's price, GMO's own bar's bid and ask
// close (research/macdfade15-spec.md "Prices in", on either TF; v41: the bar
// of the pair's own chart, from the same read the chart's closes come from,
// index.ts fadeQuotes, keyed by pair and chart; v43: GMO's 5-minute bar). Gold
// and the shares have one price, the bar's close. (v39's ride paid the same;
// research/macdfade-prod-check.ts prices the study's entries with this one)
export const ridePaidAt = (side: "BUY" | "SELL", q: QuoteCandle): number => sideOf(q, fillSide(side)).close;

const isoOf = (ms: number): string => new Date(ms).toISOString();

// The fade's one email at the close of the bar an entry was found at
// (fadeCloseEntryAt), as a signal. `bar`: its open and close (ms), its close
// as the chart draws it, and the price in (a pair's ask close for a BUY and
// bid close for a SELL; gold's and a share's close). `rule`: 'macdx' (the
// pairs and gold) or 'stockmacd' (the shares).
// v55 (_shared/macd-fade-touch.ts, the touch rule): the entry is a touch
// (TouchEntry: a FadeEntry without zp, which no mail reads), `closeMs` the
// moment it was seen (the signal's closedAt, the row's closed_at) and
// `barEndMs` the bar's end (fade.barEnd); `close` the bar's close so far as
// the chart draws it, `price` the price when it was seen
export const fadeSignal = (
  rule: "macdx" | "stockmacd",
  pair: string,
  interval: string,
  entry: Pick<FadeEntry, "zside" | "side" | "z" | "share0">,
  bar: { openMs: number; closeMs: number; close: number; price: number; barEndMs?: number },
): IndicatorSignal => ({
  rule,
  pair,
  interval,
  side: entry.side,
  strong: false,
  barTime: isoOf(bar.openMs),
  closedAt: isoOf(bar.closeMs),
  close: bar.close,
  line: null,
  eps: null,
  rsi: null,
  rsiPrev: null,
  sl: null,
  tps: null,
  fade: {
    zside: entry.zside,
    m: entry.z.m,
    top: entry.z.top,
    bottom: entry.z.bottom,
    share0: entry.share0,
    price: bar.price,
    ...(bar.barEndMs !== undefined ? { barEnd: isoOf(bar.barEndMs) } : {}),
  },
});

// What a signal's row in public.signal_alerts says of it (the claim's key is
// user_id, kind, pair, interval, bar_time, side, rule). A fade's: under its
// rule's id, the entry the price in (a pair's bid or ask close, not the mid),
// no stop and no target.
export const signalRow = (s: IndicatorSignal): {
  bar_time: string;
  closed_at: string;
  side: "BUY" | "SELL";
  entry: number;
  stop: number | null;
  target: number | null;
  rule: string;
} => ({
  bar_time: s.barTime,
  closed_at: s.closedAt,
  side: s.side,
  entry: s.fade ? s.fade.price : s.close,
  stop: s.fade ? null : s.sl,
  target: s.fade ? null : s.tps ? s.tps[0] : null,
  rule: signalRuleId(s),
});

// How a signal is written in a run's record (the signals of an entry of
// summary.reads): "macdx:SELL", "macdx:BUY" (the shares' "stockmacd:SELL").
// (#397: v39's notice and email 2 were "macdx-at:" and "macdx-out:"; v40 has
// neither, so a reader of the record who takes what starts with "macdx:", the
// morning check's Routine, takes the fade's email)
export const rideSignalTag = (s: Pick<IndicatorSignal, "rule" | "side">): string => `${s.rule}:${s.side}`;

// #291: the owner's video's way (docs §8.112) on gold's 1-minute chart. Each
// of the newest closed bars still fresh (two minutes: the minute just closed,
// and one a run that was missed did not judge) is judged on the SWEEPX.window
// closed bars ending at it and on nothing else — sweepCrossOnWindow, the
// code the moving-average chart draws its marks with, on the same bars (the
// minutes recorded, rounded as the chart's history is): a mark drawn on a
// bar the chart holds a full window before is the one mailed. Not on a
// history shorter than the window, nor on a chart the rule is not offered
// on. `closed`: those bars, oldest first.
export const sweepxSignals = (
  pair: string,
  interval: string,
  closed: ReadonlyArray<Candle>,
  nowMs: number,
  freshMs: number = freshFor(interval),
): IndicatorSignal[] => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined || !isSweepxChart(pair, interval) || closed.length < SWEEPX.window) return [];
  const pip = sweepPip(pair);
  const closeOf = (k: number) => new Date(barOpenMs(closed[k].datetime) + step).toISOString();
  const out: IndicatorSignal[] = [];
  // the bars that can still be fresh: a minute's, at most every few
  const first = Math.max(SWEEPX.window - 1, closed.length - 1 - Math.ceil(freshMs / step));
  for (let i = first; i < closed.length; i++) {
    const open = barOpenMs(closed[i].datetime);
    if (!Number.isFinite(open)) continue;
    const age = nowMs - (open + step);
    if (age < 0 || age > freshMs) continue;
    const start = i - SWEEPX.window + 1;
    const d = sweepCrossOnWindow(closed.slice(start, i + 1), pip);
    if (d === null) continue;
    out.push({
      rule: "sweepx",
      pair,
      interval,
      side: d.side,
      strong: false,
      barTime: new Date(open).toISOString(),
      closedAt: new Date(open + step).toISOString(),
      close: d.entry,
      line: null,
      eps: null,
      rsi: null,
      rsiPrev: null,
      sl: d.sl,
      tps: [...d.tps],
      sweep: {
        level: d.level,
        levelClosedAt: closeOf(start + d.levelAt),
        extreme: d.extreme,
        extremeClosedAt: closeOf(start + d.extremeAt),
        legFromClosedAt: closeOf(start + d.legFrom),
        waveFromClosedAt: closeOf(start + d.waveFrom),
        fast: d.fast,
        slow: d.slow,
      },
    });
  }
  return out;
};

// #385 (docs §8.128): AMD Po3's DIST — "manipulation confirmed, reference trade
// opened — the working signal", the alert the original sends at the D bar's
// close — on the charts Q-Trend and ULTRA are mailed on. Judged with the
// chart's code (_shared/amd-po3.ts, at its default settings) on the sweep's
// closed bars, `closed` (the chart's history: 600 on GMO's charts, rounded as
// drawn — fewer on GMO's daily chart, this year's and last year's: some 280 in
// January): each DIST whose bar closed inside `freshMs`. Its levels are the
// original's: the entry the D bar's close, the stop 0.4 × ATR 14 beyond the
// sweep's tip, the target the 1.5 extension of the sweep. A cycle depends on
// the bars before it; on 80 random walks the 600 bars ending at a bar opened
// the run over all of them's trade at every one, 450 bars all but 4 of 1,595,
// 300 bars all but 264 of 1,740 (docs §8.128). Not on fewer bars than its
// first cycle needs.
export const amdpo3Signals = (
  pair: string,
  interval: string,
  closed: ReadonlyArray<Candle>,
  nowMs: number,
  freshMs: number = freshFor(interval),
): IndicatorSignal[] => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined || !isIndicatorChart(pair, interval) || closed.length <= AMD_PO3.statWindow + AMD_PO3.rangeWin) return [];
  const times = closed.map((c) => barOpenMs(c.datetime));
  if (times.some((t) => !Number.isFinite(t))) return [];
  const run = amdPo3(closed.map((c) => ({ o: c.open, h: c.high, l: c.low, c: c.close })), { mintick: 1 / 10 ** decimalsOf(pair) });
  const out: IndicatorSignal[] = [];
  for (const tr of amdPo3Trades(run.events)) {
    const open = times[tr.bar];
    const age = nowMs - (open + step);
    if (age < 0 || age > freshMs) continue;
    out.push({
      rule: "amdpo3",
      pair,
      interval,
      side: tr.dir === 1 ? "BUY" : "SELL",
      strong: false,
      barTime: new Date(open).toISOString(),
      closedAt: new Date(open + step).toISOString(),
      close: tr.entry,
      line: null,
      eps: null,
      rsi: null,
      rsiPrev: null,
      sl: tr.stop,
      tps: [tr.target],
      amd: {
        rangeHigh: tr.rangeHigh,
        rangeLow: tr.rangeLow,
        rangeFromClosedAt: new Date(times[tr.rangeStart] + step).toISOString(),
        sweepSide: tr.sweepSide === 1 ? "HIGH" : "LOW",
        sweepExtreme: tr.sweepExtreme,
        riskR: tr.riskR,
        rr: pineFmt(tr.rr, 2),
      },
    });
  }
  return out;
};

// #387 (docs §8.130): the owner's video's EMA 20 / 200 way on the 15-minute
// chart of the five pairs and gold. Each of the newest closed bars still
// fresh (the bar just closed, and one a run that was missed did not judge,
// where `closed` holds the window before it too: gold's kept bars do, GMO's
// 600 hold the newest's only, so a bar no read judged is not mailed later) is
// judged on the EMA_RETURN.window closed bars ending at it and on nothing
// else — emaReturnOnWindow, the code the chart draws its marks with, on the
// same bars (the chart's history: 600 on GMO's charts, rounded as drawn;
// gold's Twelve Data bars kept by the live chart): a mark drawn on a bar the
// chart holds a full window before is the one mailed. Its levels are the
// rule's: the entry the bar's close, the stop the lowest low (highest high)
// from the bar that broke the diagonal to the entry, target 1 A, target 2 wave
// 1's height (when beyond the entry). Not on a history shorter than the
// window, nor on a chart the rule is not offered on.
export const emarmSignals = (
  pair: string,
  interval: string,
  closed: ReadonlyArray<Candle>,
  nowMs: number,
  freshMs: number = freshFor(interval),
): IndicatorSignal[] => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined || !isEmarmChart(pair, interval) || closed.length < EMA_RETURN.window) return [];
  const closeOf = (k: number) => new Date(barOpenMs(closed[k].datetime) + step).toISOString();
  const out: IndicatorSignal[] = [];
  const first = Math.max(EMA_RETURN.window - 1, closed.length - 1 - Math.ceil(freshMs / step));
  for (let i = first; i < closed.length; i++) {
    const open = barOpenMs(closed[i].datetime);
    if (!Number.isFinite(open)) continue;
    const age = nowMs - (open + step);
    if (age < 0 || age > freshMs) continue;
    const start = i - EMA_RETURN.window + 1;
    const d = emaReturnOnWindow(closed.slice(start, i + 1).map((c) => ({ o: c.open, h: c.high, l: c.low, c: c.close })));
    if (d === null) continue;
    out.push({
      rule: "emarm",
      pair,
      interval,
      side: d.side,
      strong: false,
      barTime: new Date(open).toISOString(),
      closedAt: new Date(open + step).toISOString(),
      close: d.entry,
      line: null,
      eps: null,
      rsi: null,
      rsiPrev: null,
      sl: d.stop,
      tps: d.tp2 === null ? [d.tp1] : [d.tp1, d.tp2],
      emarm: {
        crossClosedAt: closeOf(start + d.x),
        touchClosedAt: closeOf(start + d.t),
        a: d.a,
        aClosedAt: closeOf(start + d.aAt),
        neck: d.neck,
        neckClosedAt: closeOf(start + d.b),
        breakClosedAt: closeOf(start + d.k),
        retestClosedAt: closeOf(start + d.r),
        rr: d.rr,
      },
    });
  }
  return out;
};

// #395 (docs §8.138): the usual range R of the 1-hour bar opening at
// `openMs`: the mean high − low of the SPIKE.bars bars of `history` (closed,
// oldest first, rounded as the chart draws them) that opened before it,
// counted by the bar, gaps and all (_shared/spike.ts spikeRange). Not worked
// out ("short") with fewer bars than that before it, nor ("stale") when the
// newest of them leaves more than SPIKE_BEHIND_MAX hours the market was open
// (isPossiblyClosedFor: the weekend, gold's daily hour) without a bar before
// the bar (a stored read that was not made again); one is allowed, gold's
// stored read being made a minute after the hour. "zero": R not above zero.
export const SPIKE_BEHIND_MAX = 1;
export interface SpikeRangeRead {
  status: "ok" | "short" | "stale" | "zero";
  r: number | null;
  behind: number;
  lastBar: number | null;
}
export const spikeRangeFor = (pair: string, history: ReadonlyArray<Candle>, openMs: number): SpikeRangeRead => {
  const before = history.filter((c) => barOpenMs(c.datetime) < openMs);
  const lastBar = before.length > 0 ? barOpenMs(before[before.length - 1].datetime) : null;
  if (lastBar === null || !Number.isFinite(lastBar) || before.length < SPIKE.bars) return { status: "short", r: null, behind: 0, lastBar };
  let behind = 0;
  for (let t = lastBar + HOUR_MS; t < openMs; t += HOUR_MS) if (!isPossiblyClosedFor(pair, t)) behind++;
  if (behind > SPIKE_BEHIND_MAX) return { status: "stale", r: null, behind, lastBar };
  const r = spikeRange(before.slice(-SPIKE.bars).map((c) => ({ h: c.high, l: c.low })));
  return r === null ? { status: "zero", r: null, behind, lastBar } : { status: "ok", r, behind, lastBar };
};

// #395: the sharp rises and falls among `candidates` — the 1-hour bar
// forming now (its high and low so far), and the newest closed one while it
// closed at most SPIKE_LATE_MS ago (a move it made in its last minute is seen
// after its close) — each read against its R in `ranges` (by its open:
// spikeRangeFor's, kept for the hour; none, none judged). Each side once: a
// bar can be both. Its "entry" is the price seen (the bar's close so far),
// with no stop or target; its closedAt is when it was seen. Not on a chart
// the rule is not offered on.
export const SPIKE_LATE_MS = 10 * 60_000;
export const spikeSignals = (
  pair: string,
  interval: string,
  candidates: ReadonlyArray<{ bar: Candle; forming: boolean }>,
  ranges: ReadonlyMap<number, { r: number; behind: number }>,
  nowMs: number,
): IndicatorSignal[] => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined || !isSpikeChart(pair, interval)) return [];
  const out: IndicatorSignal[] = [];
  for (const { bar, forming } of candidates) {
    const open = barOpenMs(bar.datetime);
    if (!Number.isFinite(open)) continue;
    const end = open + step;
    if (forming ? !(open <= nowMs && nowMs < end) : !(end <= nowMs && nowMs - end <= SPIKE_LATE_MS)) continue;
    const range = ranges.get(open);
    if (!range || !Number.isFinite(range.r) || !(range.r > 0)) continue;
    const r = range.r;
    const s = spikeOf({ o: bar.open, h: bar.high, l: bar.low }, r);
    const sides = [
      { hit: s.isUp, side: "BUY" as const, extreme: bar.high, move: s.up, x: s.upX },
      { hit: s.isDown, side: "SELL" as const, extreme: bar.low, move: s.down, x: s.downX },
    ];
    for (const f of sides) {
      if (!f.hit) continue;
      out.push({
        rule: "spike",
        pair,
        interval,
        side: f.side,
        strong: false,
        barTime: new Date(open).toISOString(),
        closedAt: new Date(nowMs).toISOString(),
        close: bar.close,
        line: null,
        eps: null,
        rsi: null,
        rsiPrev: null,
        sl: null,
        tps: null,
        spike: { open: bar.open, extreme: f.extreme, move: f.move, r, x: f.x, forming, closesAt: new Date(end).toISOString(), behind: range.behind },
      });
    }
  }
  return out;
};

// #395: gold's 1-hour bar starting at `hourMs` from its recorded minutes
// (public.gold_tick_bars: Swissquote's prices, oldest first): the open the
// hour's first minute's, the high and low the minutes' extremes, the close
// the last minute's, rounded as the chart draws gold (2 decimals); null with
// no minute in the hour, or when its first minute began more than
// SPIKE_GOLD_OPEN_MS after the hour (its open is not known)
export const SPIKE_GOLD_OPEN_MS = 2 * 60_000;
export const goldHourBar = (
  minutes: ReadonlyArray<{ minute: string; open: number; high: number; low: number; close: number }>,
  hourMs: number,
): Candle | null => {
  const inHour = minutes.filter((m) => {
    const t = Date.parse(m.minute);
    return t >= hourMs && t < hourMs + 60 * 60_000 && [m.open, m.high, m.low, m.close].every((v) => Number.isFinite(v));
  });
  if (inHour.length === 0 || Date.parse(inHour[0].minute) - hourMs > SPIKE_GOLD_OPEN_MS) return null;
  const r2 = (v: number) => Number(v.toFixed(2));
  return {
    datetime: new Date(hourMs).toISOString().slice(0, 19).replace("T", " "),
    open: r2(inHour[0].open),
    high: r2(Math.max(...inHour.map((m) => m.high))),
    low: r2(Math.min(...inHour.map((m) => m.low))),
    close: r2(inHour[inHour.length - 1].close),
  };
};

// ---- when each chart is read ---------------------------------------------------------
//
// The sweep runs every minute. #171: a GMO chart is read in the minute its
// bar closes, as soon as GMO has the bar — the owner, on an email that came
// four minutes after its 4-hour close (TP1 was reached in those minutes):
// 「4分後じゃ遅いじゃないですか？一瞬で届く様にはならない？」. Measured
// (research/gmo-lag.py, docs §8.81): GMO's answers pass a CDN and can be a
// few seconds old, but an answer GMO made after the close held the closed
// bar as it finally stood. So an answer made before the close that holds
// the bar is read again, not judged on (staleForClose).
//
// The later reads stay, for a run that failed or did not get a fresh answer
// in time: the 5- and 15-minute charts a minute and three minutes after
// their close, the hourly three and five, the 4-hour and daily four and six,
// apart from each other so a run does not ask GMO for everything at once. A
// chart whose newest bar was already judged is not read again. 4-hour and
// daily bars: GMO's trading day rolls at 06:00 or 07:00 JST (quotes.ts
// jstDayKey), so where they close is not asserted: they are looked at every
// hour, the first chart read telling whether a bar closed this hour
// (hourCloseOf); when none did, the others are not read.
export const gmoIntervalsDue = (nowMs: number): string[] => {
  const m = new Date(nowMs).getUTCMinutes();
  const out: string[] = [];
  if (m % 5 === 0 || m % 5 === 1 || m % 5 === 3) out.push("5min");
  if (m % 15 === 0 || m % 15 === 1 || m % 15 === 3) out.push("15min");
  if (m === 0 || m === 3 || m === 5) out.push("1h");
  if (m === 0 || m === 4 || m === 6) out.push("4h", "1day");
  return out;
};

const MIN_MS = 60_000;
const HOUR_MS = 60 * MIN_MS;

// #171: the newest time a bar of this chart can have closed at — the close a
// read now is for: the grid of its length on the day-keyed charts (5 minutes
// to an hour, on the UTC grid), some hour on the 4-hour and daily ones
export const latestCloseMs = (interval: string, nowMs: number): number => {
  const step = LIVE_STEP_MS[interval] ?? MIN_MS;
  const grid = Math.min(step, HOUR_MS);
  return Math.floor(nowMs / grid) * grid;
};

// When GMO made an answer (its `responsetime`), ms; null when it does not say
export const gmoMadeAt = (body: unknown): number | null => {
  const rt = typeof body === "object" && body !== null ? (body as { responsetime?: unknown }).responsetime : undefined;
  const t = typeof rt === "string" ? Date.parse(rt) : Number.NaN;
  return Number.isFinite(t) ? t : null;
};

// #171: whether an answer cannot be judged on for the close at `closeMs`:
// GMO made it before the close (the CDN keeps answers a few seconds) and it
// holds the bar that closed then or a later one, which it may hold short of
// its last prices. An answer holding older bars only (a trading day's file
// that ended earlier, served from the CDN for hours) is as good as ever; one
// that does not say when it was made is taken as it is, as before #171.
export const staleForClose = (body: unknown, closeMs: number, stepMs: number): boolean => {
  const made = gmoMadeAt(body);
  if (made === null || made >= closeMs) return false;
  const data = typeof body === "object" && body !== null ? (body as { data?: unknown }).data : undefined;
  if (!Array.isArray(data)) return false;
  return data.some((b) => {
    const t = typeof b === "object" && b !== null ? Number((b as { openTime?: unknown }).openTime) : Number.NaN;
    return Number.isFinite(t) && t >= closeMs - stepMs;
  });
};
// Read again this long after a stale answer, this many times at most
export const STALE_RETRY_MS = 1_000;
export const STALE_TRIES = 8;

// #171: what a 4-hour or daily chart's newest closed bar (its open) says of
// the hour now, so its other pairs are read only when a bar closed in it:
// "closed" (it closed at this hour), "none" (it closed within the bar's
// length before this hour, so none closed now) or "unknown" (older still: a
// read cut short, or the market's weekend — the next pair is asked). #182:
// GMO's 4-hour bar stamped Sunday 20:00 UTC is kept now, so a week's first
// 4-hour close is Monday 00:00 UTC (09:00 JST), not 04:00.
export type HourClose = "closed" | "none" | "unknown";
export const hourCloseOf = (newestOpenMs: number, interval: string, nowMs: number): HourClose => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined || !Number.isFinite(newestOpenMs)) return "unknown";
  const hour = Math.floor(nowMs / HOUR_MS) * HOUR_MS;
  const close = newestOpenMs + step;
  if (close === hour) return "closed";
  return close < hour && close > hour - step ? "none" : "unknown";
};

// #171: how long a run waits before reading, from where in the minute it
// starts: the cron starts it at the minute, and a bar that closed then is
// taken as closed from a second after it (a clock a little behind would
// otherwise not count it as closed yet); a run that starts in the last two
// seconds of a minute waits for the next one's
export const FAST_START_MS = 1_000;
export const startWaitMs = (nowMs: number): number => {
  const into = ((nowMs % MIN_MS) + MIN_MS) % MIN_MS;
  if (into >= MIN_MS - 2_000) return MIN_MS - into + FAST_START_MS;
  return into < FAST_START_MS ? FAST_START_MS - into : 0;
};

// Twelve Data's bars close on the grid of their length, shifted by where
// they start: the hourly and daily on the UTC grid, the 4-hour ones at
// 01:00, 05:00 ... UTC (every pair's, gold's too, read 2026-09-28). The
// newest close of this timeframe, if it fell inside its freshness window.
export const twelveCloseDue = (interval: string, nowMs: number, phaseMs = 0): number | null => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined) return null;
  const close = Math.floor((nowMs - phaseMs) / step) * step + phaseMs;
  const age = nowMs - close;
  // a minute after the close at the earliest (Twelve Data has the bar)
  return age >= 60_000 && age <= freshFor(interval) ? close : null;
};

// #212: whether a Twelve Data chart is looked at in this minute. Where its
// bars' phase is known, by its own close (twelveCloseDue). Where it is not —
// and a sweep mostly runs on a fresh instance (docs §8.81, §8.105), so mostly
// it is not — a timeframe shorter than an hour by its own UTC grid (Twelve
// Data's 15-minute bars sit on the quarter hours), an hour and longer in the
// first half hour of every hour, when its stored bars tell. (Before #212 only
// the latter: every Twelve Data chart was an hour or longer, and gold's 15
// minutes would have been looked at only in :01-:29, its :30 close lost.)
export const twelveChartDue = (interval: string, nowMs: number, phaseMs: number | undefined): boolean => {
  if (phaseMs !== undefined) return twelveCloseDue(interval, nowMs, phaseMs) !== null;
  const step = LIVE_STEP_MS[interval];
  if (step !== undefined && step < 3_600_000) return twelveCloseDue(interval, nowMs, 0) !== null;
  return twelveCloseDue("1h", nowMs) !== null;
};

// Where a timeframe's bars start within its length, from the bars
// themselves (the newest's open), so a shift Twelve Data makes (daylight
// saving, say) is followed rather than assumed
export const twelvePhase = (bars: ReadonlyArray<{ datetime: string }>, interval: string): number | null => {
  const step = LIVE_STEP_MS[interval];
  const last = bars[bars.length - 1];
  if (step === undefined || !last) return null;
  const t = barOpenMs(last.datetime);
  return Number.isFinite(t) ? ((t % step) + step) % step : null;
};

// Whether a chart's bars may be read from Twelve Data again for a close,
// by when they were last read (the stored row's time, the chart's reads
// too, so every instance keeps to it): once a minute after the close, and
// once more three minutes later if the bar was not there yet; never a third
// time. 2026-09-28: the 4-hour charts, looked for at the wrong hour, were
// read every minute for half an hour.
export const TWELVE_RETRY_MS = 3 * 60_000;
export const TWELVE_RETRY_WINDOW_MS = 4 * 60_000;
export const twelveReadDue = (closeMs: number, fetchedAtMs: number, nowMs: number): boolean =>
  !Number.isFinite(fetchedAtMs) ||
  fetchedAtMs < closeMs + 60_000 ||
  (fetchedAtMs < closeMs + TWELVE_RETRY_WINDOW_MS && nowMs - fetchedAtMs >= TWELVE_RETRY_MS);

// Twelve Data reads a sweep may make: the key allows eight a minute and the
// live chart makes its own
export const TWELVE_READS_PER_RUN = 3;
// The day's count the alerts may read up to: above the chart's caps (720 at
// most, live-chart logic.ts TWELVE_CAPS), so once the chart has spent its
// share the alerts still read; 20 are left under the key's 800
export const ALERT_TWELVE_CAP = 780;

// ---- GMO's files, kept -----------------------------------------------------------------
//
// Q-Trend needs the 600 closed bars the chart holds: on the hourly chart that
// is some 35 days of GMO's daily files, both sides, 70 requests a pair. A
// file of a day (or year) that has ended does not change, so each is read
// from GMO once and kept (public.gmo_kline_files); a sweep asks GMO only for
// the files still being written. A day's file (06:00 or 07:00 JST to the
// next) has ended by 09:00 JST the next day; a year's by 2 January UTC.

export interface KlineFile {
  symbol: string;
  priceType: string;
  interval: string;
  date: string;
}

export const klineFileOf = (url: string): KlineFile | null => {
  try {
    const u = new URL(url);
    if (!u.pathname.endsWith("/klines")) return null;
    const [symbol, priceType, interval, date] = ["symbol", "priceType", "interval", "date"].map((k) => u.searchParams.get(k));
    if (!symbol || !priceType || !interval || !date || !/^\d{4}(\d{4})?$/.test(date)) return null;
    return { symbol, priceType, interval, date };
  } catch {
    return null;
  }
};

export const klineFileEnded = (date: string, nowMs: number): boolean => {
  if (/^\d{8}$/.test(date)) {
    const next = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(4, 6)) - 1, Number(date.slice(6, 8)) + 1);
    // the next day's 00:00 UTC is 09:00 JST
    return nowMs >= next;
  }
  if (/^\d{4}$/.test(date)) return nowMs >= Date.UTC(Number(date) + 1, 0, 2);
  return false;
};

export const klineFileKey = (f: KlineFile): string => `${f.symbol}|${f.priceType}|${f.interval}|${f.date}`;

// How many days of a day-keyed chart's kept files one read from the table
// brings: the span analyze/price-source.ts fetchRecentQuotes walks for
// `bars` bars (open days, padded for weekends and two more), and a day more.
// v43 (the five pairs' MACD fade on 5-minute bars, read 36 times an hour,
// mostly by new instances, each of which reads this span again): on the
// 5-minute chart, the open days `bars` need, two days for each weekend in
// them, and a day more (6 days for 601 bars, where the rule below gives 8).
// The walk stops once it holds the bars (3 open days of 288), so it never
// asks for the older files: a probe of the walk (fetchRecentQuotes, 601
// 5-minute bars, every 5 minutes of 2026-11-02 to 11-29, made-up day files
// with GMO's roll at 06:00 or at 07:00 JST) reached ended files at most 5
// calendar days back, and 6 with one weekday of no bars (a holiday); 8 days
// of files are some 5.4 non-empty files a run, 6 days some 4.0 (that probe;
// not measured in production). A walk that reaches further (e.g. over the
// new year's days off) reads the older files from GMO, as a file missing
// from the table is read today. The other charts keep their spans (the
// morning check's history reach is worked out from them)
export const klinePreloadDays = (interval: string, bars: number): number => {
  const step = LIVE_STEP_MS[interval];
  if (step === undefined) return 0;
  const perDay = Math.max(1, Math.floor(86_400_000 / step));
  const openDays = Math.ceil(bars / perDay);
  if (interval === "5min") return openDays + 2 * Math.ceil(openDays / 5) + 1;
  return Math.ceil((openDays * 7) / 5) + 3;
};

// Only a sound answer is kept: GMO's status 0 with its data (a day with no
// bars, a weekend's, is an empty list and is kept as one)
export const keepableKlines = (body: unknown): boolean =>
  typeof body === "object" && body !== null && (body as { status?: unknown }).status === 0 &&
  Array.isArray((body as { data?: unknown }).data);

// ---- the email --------------------------------------------------------------------------
//
// What fired and on which bar, the numbers that made it fire, the stop and
// targets (ULTRA's for the chart's pair, ultraParamsFor: since #192 the stop
// 13 and the targets 4, 10 and 16, dollars on gold and pips on a pair, from a
// second F-INVEST video's chart lines rather than its settings dialog; #156:
// Q-Trend's the same numbers, the owner's choice), where the prices come
// from, and — as plainly as the other alerts — what these levels did on the
// email's own timeframe.

// #157: what the emails' own levels did (research/tf-winrate.ts, docs §8.69):
// GMO's FX pairs, 2024-01-01 to 2026-09-29, each signal the sweep would mail
// entered at its bar's close on the side it fills on (spread paid) and
// followed on 5-minute bid/ask. `win`: the share of those settled that
// reached TP1 before the stop, %; `pips`: a trade's mean when all of it is
// closed at TP1 or the stop (or after five days, where neither was
// reached). Gold: GOLD_MEASURED below; the pairs read from Twelve Data were
// not measured.
// #166: measured again at the currency pairs' stop of 30 pips (tf-winrate
// with SL=30, GitHub Actions run 36587276263, docs §8.78); #157's were at 10.
// #173: measured again at their targets since, TP1 20 pips (TP2 40, TP3 60)
// and the stop 30 (tf-winrate with TP1=20 and SL=30, 2024-01-01 to
// 2026-09-30, GitHub Actions run 36730814776, docs §8.82); #166's were at TP1 5.
// #182: 4h measured again on the bars the sweep reads since, GMO's 4-hour bar
// stamped Sunday 20:00 UTC kept (tf-winrate with WEEKEND=inside, the same end,
// 2026-09-30T14:40:11Z, GitHub Actions run 37134322956, docs §8.93; the other
// timeframes came out the same to the trade). Before: Q-Trend 58.3 / -1.47,
// ULTRA 60.1 / -0.54 (run 37133903888, WEEKEND=stamp, repeating 36730814776).
// #192: measured again at the levels since, the stop 13 and TP1 4 (TP2 10,
// TP3 16): tf-winrate with SL=13, TP1=4, TP2=10, TP3=16, the same end and
// WEEKEND=inside (GitHub Actions run 37191488441, docs §8.98); the same
// program at #173's levels (run 37191489765) came out as the numbers then,
// every one. Those were: Q-Trend 58.0 / -2.03, 58.4 / -1.8, 59.2 / -1.33,
// 59.1 / -1.17, 55.1 / -6.92; ULTRA 58.2 / -1.81, 58.0 / -1.79, 58.4 /
// -1.87, 60.8 / -0.37, 50.0 / -9.5 (5min to 1day).
export const INDICATOR_MEASURED: Record<ChartRule, Record<string, { win: number; pips: number }>> = {
  qtrend: {
    "5min": { win: 70.3, pips: -2.03 },
    "15min": { win: 70.5, pips: -1.9 },
    "1h": { win: 72.6, pips: -1.46 },
    "4h": { win: 73.6, pips: -1.07 },
    "1day": { win: 50.8, pips: -8.88 },
  },
  ultra: {
    "5min": { win: 71.9, pips: -1.62 },
    "15min": { win: 72.0, pips: -1.51 },
    "1h": { win: 72.8, pips: -1.6 },
    "4h": { win: 74.5, pips: -0.94 },
    "1day": { win: 53.0, pips: -8.79 },
  },
};
// #168: gold's, at its levels then (TP1 $30, the stop $10): research/gold.ts
// on Dukascopy's gold, bid and ask, cut into bars as the app holds Twelve
// Data's (docs §8.79, §8.80; the "Study gold" run 36678229867), 2024-01-01
// to 2026-09-28, each signal the sweep would mail entered at its bar's close
// on the side it fills on and followed on 5-minute bid/ask, as the pairs'
// above. `usd`: dollars a trade.
// #192: measured again at the levels since, TP1 $4 and the stop $13 (the
// same program, prices and period: the "Study gold" run 37191490950, its job
// "4h tw, daily tw, fill twelve", the lines "MAIL #192"; its lines "MAIL
// #168" came out as #168's to the digit, docs §8.98). #168's: Q-Trend 25.5 /
// -0.09, 25.6 / -0.01, 25.6 / -0.03, 27.2 / +0.59, 26.5 / +0.21; ULTRA 22.8 /
// -1.14, 21.4 / -1.68, 23.9 / -0.74, 20.8 / -1.97, 15.4 / -4.45 (5min to 1day).
export const GOLD_MEASURED: Record<ChartRule, Record<string, { win: number; usd: number }>> = {
  qtrend: {
    "5min": { win: 74.3, usd: -0.66 },
    "15min": { win: 74.3, usd: -0.65 },
    "1h": { win: 75.3, usd: -0.5 },
    "4h": { win: 73.9, usd: -0.68 },
    "1day": { win: 78.0, usd: -0.19 },
  },
  ultra: {
    "5min": { win: 73.0, usd: -0.87 },
    "15min": { win: 73.6, usd: -0.78 },
    "1h": { win: 72.1, usd: -1.05 },
    "4h": { win: 72.5, usd: -1.02 },
    "1day": { win: 42.3, usd: -6.41 },
  },
};

// the sentence saying so, on this email's timeframe. The share of TP1
// before the stop that breaks even, spread aside: the stop over the stop and
// TP1 (#192: 13 against 4 on gold and the pairs both, 76%; before it 30 pips
// against 20, 60%, and gold's $10 against $30, 25%).
export const breakEvenPct = (gold: boolean): number => {
  const o = ultraParamsFor(gold);
  return Math.round((100 * o.sl) / (o.sl + o.tp1));
};
// #168: gold's, measured on Dukascopy's gold (GOLD_MEASURED)
const goldMeasuredLine = (s: IndicatorSignal, lang: Lang): string => {
  const g = s.rule === "macdx" || s.rule === "sweepx" || s.rule === "amdpo3" || s.rule === "emarm" || s.rule === "stockmacd" || s.rule === "spike" ? undefined : GOLD_MEASURED[s.rule][s.interval];
  const even = breakEvenPct(true);
  if (lang === "en") {
    if (!g) return "This timeframe has not been measured.";
    return `Measured on past ${tfLabel("en", s.interval)} bars (January 2024–September 2026, Dukascopy's gold prices cut into bars as Twelve Data's, spread paid), these levels reached TP1 before the stop ${g.win.toFixed(1)}% of the time (breaking even needs more than ${even}%, and more to pay the spread); closing all of it at TP1 or the stop (or after five days, where neither was reached) ${g.usd < 0 ? "lost" : "made"} about $${Math.abs(g.usd).toFixed(2)} a trade on average.`;
  }
  if (!g) return "この時間足は測っていません。";
  return `過去の${tfLabel("ja", s.interval)}（2024年1月〜2026年9月、Dukascopy の金の値を Twelve Data と同じ区切りの足にしたもの、スプレッド込み）で測ると、この目安で損切りより先に利確1に届いたのは ${g.win.toFixed(1)}%（損益ゼロには${even}%より上、スプレッドの分さらに上が要ります）で、利確1か損切りで全部決済すると（5日たっても決着しなければその時点で決済）1回あたり平均で約${Math.abs(g.usd).toFixed(2)}ドルの${g.usd < 0 ? "負け" : "勝ち"}でした。`;
};
// #291: the video's way has not been measured (docs §8.112); #324: nor has
// the 1-hour MACD rule (the owner: 「今は測らない」, 2026-10-12; docs §8.114);
// #385: nor has AMD Po3 (its table counts the chart's own, §8.128).
// (The 5-minute MACD rule's measured figures, §8.109, went with its emails:
// they are another rule's.)
// (#397: the MACD email, a ride in v39, had its own measured paragraph; v40:
// the fade's is fadeMeasuredLine, _shared/macd-fade-measured.ts; this line is
// not its; v43: a pair's 5-minute fade mail says it is not measured there in
// the measured module's own words, FADE_NOT_MEASURED_ON_MAILED_TF; v49: every
// pair's says the 100% rule is not measured, FADE_NOT_MEASURED)
const notMeasuredLine = (lang: Lang): string =>
  lang === "en"
    ? "This rule's win rate and its profit or loss a trade have not been measured."
    : "この決まりの勝率と1回あたりの損益は、まだ測っていません。";
// #387 (docs §8.130): the EMA 20 / 200 way, measured on the five pairs'
// 15-minute bars (research/emarm.ts, GMO's mid as the chart draws it, the
// 52 weeks to 2026-10-29; the Python written apart agreed on every row: the
// "Research emarm" run 41009164135): 22 entries; with the stop and target 1
// 11 won and 11 lost, +18.22 pips a win and −16.74 a loss on average, +0.74
// a trade, spread not paid; held with no stop to target 1 (CLAUDE.md: the
// profit or loss a trade, how far it went against, how long it was held and
// the ones still open, all with it), 20 reached it (+21.43 pips on average,
// the bars to it 35 in the middle and 1,894 at most) and 2 were still open at
// −786.1 and −607.2 pips (held 18,594 and 11,741 bars), −964.7 pips in all
// and −43.85 a trade with those two at the last close; the price went
// against the entry 7.7 pips in the middle and 861.2 at most. Gold not measured
export const EMARM_MEASURED = {
  entries: 22,
  won: 11,
  lost: 11,
  avgWin: 18.2,
  avgLoss: -16.7,
  perTrade: 0.7,
  ownerReached: 20,
  ownerAvgWin: 21.4,
  ownerBarsMedian: 35,
  ownerBarsMax: 1894,
  ownerOpen: [-786.1, -607.2],
  ownerOpenBars: [18594, 11741],
  ownerTotal: -964.7,
  ownerPerTrade: -43.9,
  maeMedian: 7.7,
  maeMax: 861.2,
} as const;
const emarmMeasuredLine = (s: IndicatorSignal, lang: Lang): string => {
  const m = EMARM_MEASURED;
  const pct = ((100 * m.won) / (m.won + m.lost)).toFixed(1);
  // the minus as the chart's (U+2212)
  const sg = (v: number) => (v < 0 ? `\u2212${Math.abs(v)}` : `+${v}`);
  const open = m.ownerOpen.map(sg);
  const n = (v: number) => v.toLocaleString("en-US");
  if (lang === "en") {
    return `Measured on the 15-minute bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD over the 52 weeks to 2026-10-29 (GMO's mid, as the chart draws them): ${m.entries} entries; with this stop and target 1, ${m.won} won and ${m.lost} lost (${pct}%), ${sg(m.avgWin)} pips a win and ${sg(m.avgLoss)} pips a loss on average, ${sg(m.perTrade)} pips a trade (spread not paid; the video's 60% cannot be confirmed on so few). Held with no stop until target 1, ${m.ownerReached} of the ${m.entries} reached it (${sg(m.ownerAvgWin)} pips on average; ${m.ownerBarsMedian} bars to it in the middle, ${n(m.ownerBarsMax)} at most) and ${open.length} have not yet (open at ${open.join(" and ")} pips, held ${m.ownerOpenBars.map(n).join(" and ")} bars); counting those at the last close, ${sg(m.ownerTotal)} pips in all, ${sg(m.ownerPerTrade)} pips a trade. The price went against the entry ${m.maeMedian} pips in the middle and ${m.maeMax} pips at most.` +
      (isGold(s.pair) ? " Gold itself has not been measured." : "");
  }
  return `ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの15分足の過去52週（2026年10月29日まで、GMO の中値、チャートと同じ足）で測ると、エントリーは${m.entries}回、この損切りと利確1では${m.won}勝${m.lost}敗（勝率${pct}%）、平均で勝ち ${sg(m.avgWin)} pips・負け ${sg(m.avgLoss)} pips、1回あたり ${sg(m.perTrade)} pips でした（スプレッドは引いていません。回数が少なく、動画の言う勝率60%は確かめられません）。損切りなしで利確1まで持つと、${m.entries}回のうち${m.ownerReached}回が届き（平均 ${sg(m.ownerAvgWin)} pips、届くまでの足は中ほど${m.ownerBarsMedian}本・最長${n(m.ownerBarsMax)}本）、${open.length}回はまだ届いていません（含み損 ${open.join(" pips と ")} pips、${m.ownerOpenBars.map(n).join("本と")}本持っている）。この2回を最後の終値で数えると、合計 ${sg(m.ownerTotal)} pips、1回あたり ${sg(m.ownerPerTrade)} pips です。持っている間に逆へ動いた幅は、中ほど${m.maeMedian} pips、最大${m.maeMax} pips でした。` +
    (isGold(s.pair) ? "金そのものは測っていません。" : "");
};
const measuredLine = (s: IndicatorSignal, lang: Lang): string => {
  if (s.rule === "emarm") return emarmMeasuredLine(s, lang);
  if (s.rule === "macdx" || s.rule === "sweepx" || s.rule === "amdpo3" || s.rule === "stockmacd" || s.rule === "spike") return notMeasuredLine(lang);
  if (isGold(s.pair)) return goldMeasuredLine(s, lang);
  const m = INDICATOR_MEASURED[s.rule][s.interval];
  const unmeasured = !isGmoChartPair(s.pair);
  const even = breakEvenPct(false);
  if (lang === "en") {
    if (!m) return "This timeframe has not been measured.";
    return `Measured on past ${tfLabel("en", s.interval)} bars (January 2024–September 2026, GMO's FX pairs, spread paid), these levels reached TP1 before the stop ${m.win.toFixed(1)}% of the time (breaking even needs more than ${even}%, and more to pay the spread); closing all of it at TP1 or the stop (or after five days, where neither was reached) ${m.pips < 0 ? "lost" : "made"} about ${Math.abs(m.pips).toFixed(2)} pips a trade on average.` +
      (unmeasured ? ` ${s.pair} itself was not measured; these are GMO's FX pairs' figures.` : "");
  }
  if (!m) return "この時間足は測っていません。";
  return `過去の${tfLabel("ja", s.interval)}（2024年1月〜2026年9月、GMO の FX、スプレッド込み）で測ると、この目安で損切りより先に利確1に届いたのは ${m.win.toFixed(1)}%（損益ゼロには${even}%より上、スプレッドの分さらに上が要ります）で、利確1か損切りで全部決済すると（5日たっても決着しなければその時点で決済）1回あたり平均で約${Math.abs(m.pips).toFixed(2)} pips の${m.pips < 0 ? "負け" : "勝ち"}でした。` +
    (unmeasured ? `${pairJa(s.pair)}そのものは測っていません（GMO の FX の値です）。` : "");
};

const decimalsOf = (pair: string) => (isGold(pair) ? 2 : pair.toUpperCase().includes("JPY") ? 3 : 5);

// #353 (docs §8.119): how the MACD email writes its numbers (the blue line,
// an edge of the newest 120 bars' MACD pane, and the marks on the way to it),
// the minus as the chart's (U+2212), not toFixed's hyphen. In the price's
// decimals, as the chart's MACD pane shows them, or more where the pane's
// edge the mail is about (`end`) would come out with fewer than two
// significant digits in those (a top of 0.0000125 on EUR/USD is written
// 0.000013, not 0.00001); the numbers of a mail in the same decimals, at most
// 20. #397: the edge was the pane's on the ride's side, the top for a BUY and
// the bottom for a SELL (the 95% email took the bottom for a BUY); v40: the
// fade's side, the top for a SELL and the bottom for a BUY, as the 95% email's
const macdNumbers = (pair: string, end: number | null): ((v: number | null) => string) => {
  const d = decimalsOf(pair);
  const md = end !== null && Number.isFinite(end) && end !== 0 ? Math.min(20, Math.max(d, 1 - Math.floor(Math.log10(Math.abs(end))))) : d;
  return (v: number | null) => (v !== null && Number.isFinite(v) ? v.toFixed(md).replace(/^-/, "−") : "—");
};

// v40 (docs §8.155; research/macdfade1h-prod-spec.md 4.1 to 4.3): the MACD
// fade's one email on the five pairs and gold, the spec's words, ja and en:
// the bar, that the blue line closed at 96% or more of the pane's top
// (bottom) with the bar before not at 96% (a fade SELL, BUY), its numbers, the
// price in, that there is no take-profit and no stop price (how the rule is
// built, not advice), that it is the only email, when it is judged and sent,
// what was measured (the pairs': _shared/macd-fade-measured.ts; gold: not
// measured, no number) and whose choices these are. The pane's edge is the
// side's: the top for a SELL, the bottom for a BUY. No price is labelled a
// take-profit or a stop, and nothing says a price will come back. (#397:
// v39's three mails, renderRideMail and its measured paragraph, went with the
// ride)
// v41 (research/macdfade15min-prod-spec.md 4.1 to 4.3): each pair's mail on
// its own chart (MACDH_INTERVAL_OF); the bar's word comes from the signal's
// interval (tfLabel). A signal off its pair's chart (gold on anything but
// '1h', USD/JPY or AUD/USD on '1h', the other three pairs on '15min') is
// refused before any mail is sent (the throw keeps a test or a later caller
// from mailing one). In the run the follower's row is already claimed as
// 'pending' by then (mailerFor's claimRow comes before renderIndicatorMail),
// so the throw would leave a pending row and no mail, and the next judging
// would count that follower as mailed (spec 3.2 item 7): the run must never
// reach it (isMacdhChart keeps it from making such a signal). On '1h'
// (EUR/JPY, AUD/JPY, EUR/USD and gold) it is v40's email word for word but
// for a pair's measured paragraph (item 9: the 1-hour run's, 4.5). On '15min'
// (USD/JPY and AUD/USD) items 8 and 10 are rewritten: judged at the reads
// right after the close and 1 and 3 minutes after (gmoIntervalsDue), and the
// pane of the newest 120 15-minute bars named as the owner's choice
// (2026-11-17); item 9 is the 15-minute run's paragraph. Item 9 took the
// signal's own chart (fadeMeasuredLine's tf), so its numbers and bar word were
// always those of the chart the bar was judged on.
// v43: two mails. Gold's, on '1h', is v40's and v41's word for word (nothing
// in it became untrue: the five pairs' numbers are still in the app's
// settings notes). A pair's, on '5min' (the five pairs, MACDH_INTERVAL_OF),
// v41's '15min' mail with three items rewritten: item 8, judged at GMO's reads
// right after the close and 1 and 3 minutes after (gmoIntervalsDue's 5-minute
// reads; the same words as v41's 15-minute ones); item 9, not measured on
// 5-minute bars (FADE_NOT_MEASURED_ON_MAILED_TF, the measured module's words:
// no run's numbers are put in a 5-minute mail; v49: FADE_NOT_MEASURED, below);
// item 10, judging the email on
// 5-minute bars the owner's choice (2026-11-26), and the pane the newest 120
// bars of the 5-minute chart, 120 × 5 minutes = 10 hours (a fact of the pane,
// not a choice of the owner's), the same as the app's 5-minute chart's (the
// chart draws CHART_BARS, 120, closed bars on every timeframe of a GMO pair,
// and ZONE_BARS is CHART_BARS). The bar word is tfLabel's 「5分足」 /
// "5-minute". v41's '15min' and the pairs' '1h' texts went: no pair is mailed
// on those charts, and a pair off '5min' is refused (it would be judged and
// read otherwise, and its not-measured sentence names 5-minute bars).
// v46: EUR/JPY's mail on '15min' (MACDH_INTERVAL_OF) is the 5-minute mail with
// item 9 the 15-minute run's measured paragraph in the mail's form
// (fadeMeasuredLine, as v41 and v42's 15-minute mail; its 〔mailedOn〕 says which
// pairs are mailed on which chart, FADE_MAILED_TF_OF); its item 8 is the same
// words (GMO's 15-minute reads right after the close and 1 and 3 minutes
// after), its item 10 the 5-minute mail's with the 15-minute pane (120 × 15
// minutes = 30 hours). A pair whose interval is not its email chart in the
// measured module's map (FADE_MAILED_TF_OF) is refused, so the two maps cannot
// drift apart unseen.
// v48: gold's mail on '30min' (MACDH_INTERVAL_OF): v43's gold mail with item 8's
// window from freshFor (1 to 20 minutes after the close on the 30-minute chart;
// 30 on the 1-hour chart, as before) and, on the 30-minute chart, item 11 saying
// that its bars are Twelve Data's 30-minute series while the app's 30-minute gold
// chart is made of Twelve Data's 15-minute bars, two to a bar (they should be the
// same bars; that has not been checked). Item 9 is as before: not measured on
// gold.
// v49 (FADE_PCT 100, _shared/macd-fade.ts): every 96 of the text is FADE_PCT's,
// so the subject, item 2 and item 10 say 100%. Item 9 of every pair's mail is
// the measured module's FADE_NOT_MEASURED (the 100% rule has not been measured;
// the notes' numbers are the earlier 96% rule's), EUR/JPY's 15-minute mail
// included (v46 to v48 carried the 96% run's paragraph there); gold's says the
// same after its own not-measured sentence.
// v50: gold's mail on '1h' again (MACDH_INTERVAL_OF): v49's gold mail on the
// 1-hour chart, so item 8's window is 1 to 30 minutes after the close
// (freshFor("1h")) and item 11 is v43 to v47's (the bars are Twelve Data's, as
// the app's chart draws them). v48's 30-minute item 11 (the app's 30-minute
// gold made of 15-minute bars) went with the 30-minute chart: gold off '1h' is
// refused above (isMacdhChart).
// v51: every pair's mail on '1h' (MACDH_INTERVAL_OF, FADE_MAILED_TF_OF): v49's
// pair mail on the 1-hour chart, so item 8 names the 1-hour chart's reads,
// right after the close and 3 and 5 minutes after (gmoIntervalsDue; v40 to v42's
// words for the pairs then on '1h'; the 5- and 15-minute charts' stay "1 and 3
// minutes after"), and item 10 the 1-hour pane (120 × 60 minutes = 120 hours).
// Item 9 is v49's (FADE_NOT_MEASURED: the 100% rule has not been measured).
// v52: gold's mail on '15min' too (MACDH_MORE_CHARTS_OF, macdhChartsOf), its
// '1h' mail byte for byte as in v51. The 15-minute mail is the 1-hour one with
// the bar's word from tfLabel (the subject, items 1, 2, 10) and item 8's
// window 1 to 15 minutes after the close: goldLastMinute is the shorter of
// freshFor(interval) and the bar's length, since twelveCloseDue looks at the
// newest close only and a 15-minute bar is not judged once the next one has
// closed (freshFor("15min"), 20 minutes, never binds; on '1h' it is 30, as
// before). Item 9 is gold's not-measured sentence as before (nothing is
// measured on gold, on either chart); item 10 names the app's 15-minute chart's
// pane (not checked again for gold, as on '1h'); item 11 is as on '1h' (the
// bars are Twelve Data's 15-minute series, the stored row the app's gold
// 15-minute chart reads). The refusal names the pair's charts (gold: "15min,
// 1h").
// v53: gold's '15min' mail went with its 15-minute chart (MACDH_MORE_CHARTS_OF
// is empty): gold off '1h' is refused above (isMacdhChart), and the refusal
// names gold's one chart ("1h"). Every '1h' mail, the five pairs' and gold's,
// is byte for byte as in v51 and v52 (goldLastMinute on '1h' is freshFor's 30
// minutes, the bar being longer)
// v54: gold's mail on '30min' only (MACDH_INTERVAL_OF), v48's 30-minute mail
// with v49's 100% words: the bar's word from tfLabel (「30分足」 / "30-minute"
// in the subject, items 1, 2 and 10), item 8's window 1 to 20 minutes after the
// close (goldLastMinute: freshFor("30min"), 20, is shorter than the bar), item
// 9 gold's not-measured sentence as before (nothing is measured on gold, on any
// chart), and item 11 v48's (goldBuilt): the bars are Twelve Data's 30-minute
// series, while the app's 30-minute gold chart is made of Twelve Data's
// 15-minute bars, two to a bar (live-chart TWELVE_BUILT, read again on
// 2026-12-11: still so); they should be the same bars, and that has not been
// checked. Gold off '30min' is refused above (isMacdhChart), and the refusal
// names gold's one chart ("30min"). The five pairs' '1h' mails are byte for
// byte as in v51 to v53
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに
// 変えて。」, not measured first, as CLAUDE.md says; _shared/macd-fade-touch.ts, the touch rule): every mail, the five
// pairs' on '1h' and gold's (on '30min' as first built, on '1h' as released, below), says that the blue line REACHED the pane's edge (100%) during the bar, by the
// bar's high so far (the top) or low so far (the bottom), the bar before having closed below it, and that the email
// goes when that is first seen, without waiting for the bar to close (at the close the line may no longer be at the
// edge: not measured). Rewritten, ja and en, the item layout kept: the subject (「…100%に届きました」 / "reached
// 100%", no longer 「…で確定」 / "closed at"); item 2, the bar by its open and its end (fade.barEnd, else the open plus
// the chart's step: a close-rule signal of the tests) and the moment it was seen (the signal's closedAt, the run's
// clock from v55), while the bar formed or after it closed (`forming`: seen before the bar's end; after it, the
// catch-up at the close); item 3, the touch, and for the catch-up that no read saw it while the bar formed; item 5,
// the price when seen (a pair's latest bid for a SELL and ask for a BUY of the bar in GMO's newest 1-hour file, or its
// bid / ask close when seen after the close; gold's newest Swissquote minute's price, or Twelve Data's close after the
// close; gold has no separate bid and ask); item 8, how it is read: a pair every minute while the bar forms (GMO's
// newest file, BID and ASK) and again at the reads right after the close and 3 and 5 minutes after (the catch-up with
// the bar's final high and low); gold every minute from Swissquote's prices recorded each minute and again 1 to 30
// minutes after the close with Twelve Data's bar (goldLastMinute; 20 on '30min') (the two feeds' difference not checked); a touch between two reads
// seen at the next; nothing read or judged in the weekend pause (so a touch in the last minute before it is not
// seen); how long a mail takes not measured; item 9, FADE_NOT_MEASURED's v55 words (the touch rule not measured; the
// notes' numbers the earlier 96% rule's, judged at the close), gold's own sentence alike; item 10, the owner's
// choices: 100%, sending when the line reaches it during the bar (FADE_TOUCH_CHOSEN; not measured), the chart, the
// fade side, no take-profit or stop price; item 11, a pair's source line names the price as the same bar's latest bid
// or ask in GMO's file when seen (its close after the close), gold's that the forming bar's prices are Swissquote's
// (the difference from Twelve Data's not checked). Nothing says a price will come back
// v55, gold on '1h' (the owner, 2026-12-17: 「金は1時間足で判断して」, not measured first, as CLAUDE.md says;
// MACDH_INTERVAL_OF): gold's mail on '1h' only. The bar's word from tfLabel (「1時間足」 / "1-hour" in the subject and
// items 1, 2 and 10); item 8's catch-up window 1 to 30 minutes after the close (goldLastMinute: freshFor("1h"), 30, the
// bar being longer); item 11 the '1h' one of v43 to v53 (the closed bars Twelve Data's, as the app's chart draws them:
// the app's 1-hour gold chart reads the same stored row) with v55's sentence on the forming bar's Swissquote prices;
// v54's 30-minute item 11 (goldBuilt: the app's 30-minute gold made of 15-minute bars) went with the 30-minute chart.
// Gold off '1h' is refused above (isMacdhChart), and the refusal names gold's one chart ("1h"). The five pairs' mails
// as built for v55
const FADE_TOUCH_CHOSEN = "2026-12-17";
const renderFadeMail = (s: IndicatorSignal, lang: Lang): Mail => {
  if (!isMacdhChart(s.pair, s.interval)) {
    throw new Error(`the MACD fade's email: ${s.pair} is not judged on "${s.interval}" (its charts are ${macdhChartsOf(s.pair).join(", ") || "none"})`);
  }
  const gold = isGold(s.pair);
  if (!gold && FADE_MAILED_TF_OF[s.pair] !== s.interval) {
    throw new Error(`the MACD fade's email: ${s.pair}'s text is written for "${FADE_MAILED_TF_OF[s.pair] ?? "none"}", not "${s.interval}"`);
  }
  // item 9 of a pair's mail (v49): the rule at FADE_PCT has not been measured, and the notes' numbers are the earlier
  // rule's (every pair alike; v46's EUR/JPY 15-minute mail carried the 96% run's paragraph, which is not this rule's).
  // v55: the touch rule (sent during the bar) has not been measured
  const measured = (l: Lang) => FADE_NOT_MEASURED[l];
  const f = s.fade ?? null;
  const d = decimalsOf(s.pair);
  const px = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : v.toFixed(d));
  const buy = s.side === "BUY";
  const top = (f?.zside ?? (buy ? "bottom" : "top")) === "top";
  const edge = f ? (top ? f.top : f.bottom) : null;
  const mx = macdNumbers(s.pair, edge);
  const mark = edge === null ? null : FADE_SHARE * edge;
  const tf = tfLabel(lang, s.interval);
  const price = f ? f.price : null;
  // a pair's pane in time: ZONE_BARS bars of the chart (5 minutes each: 10 hours)
  const barMinutes = (LIVE_STEP_MS[s.interval] ?? 0) / 60_000;
  const paneHours = (ZONE_BARS * barMinutes) / 60;
  // v55: the bar by its open and its end, and the moment the touch was seen (the signal's closedAt); seen before the
  // bar's end: while it formed (the minute check), else after its close (the catch-up)
  const open = Date.parse(s.barTime);
  const barEnd = f?.barEnd !== undefined ? Date.parse(f.barEnd) : open + (LIVE_STEP_MS[s.interval] ?? 0);
  const seen = Date.parse(s.closedAt);
  const forming = Number.isFinite(seen) && Number.isFinite(barEnd) && seen < barEnd;
  // gold's: how long after the close it is judged and sent (v48: its fresh window; v50: 30 minutes on '1h'; v52: no
  // longer than the bar, 15 minutes on '15min', where the next close comes before freshFor's 20 minutes; v53: '1h'
  // only again, 30 minutes; v54: '30min' only, freshFor's 20 minutes, the bar being longer). v55: the catch-up's
  // window after the close (the bar's final high and low, Twelve Data's bar); on '1h' again, 30 minutes
  const goldLastMinute = Math.min(freshFor(s.interval), LIVE_STEP_MS[s.interval] ?? freshFor(s.interval)) / 60_000;
  // (v48, back in v54: goldBuilt, gold's 30-minute chart, whose bars were Twelve Data's own 30-minute series while the
  // app's were made of its 15-minute bars; gone in v55 with the 30-minute chart, as in v50)
  // a pair's: the reads after the close (gmoIntervalsDue): the 1-hour chart's 3 and 5 minutes after (v51), the 5- and
  // 15-minute charts' 1 and 3 minutes after. v55: the catch-up's reads
  const [readA, readB] = s.interval === "1h" ? [3, 5] : [1, 3];
  if (lang === "en") {
    const side = buy ? "BUY" : "SELL";
    const end = top ? "top" : "bottom";
    const extreme = top ? "high" : "low";
    const quote = buy ? "Ask" : "Bid";
    return assemble(`[Sextant] ${s.pair} ${tf} ${side}: the MACD line reached ${FADE_PCT}% of the ${end} (MACD fade)`, [
      `A MACD fade ${side} signal on ${s.pair}'s ${tf} chart.`,
      [
        `Bar: the ${tf} bar from ${clock(open, 0)} to ${clock(barEnd, 0).slice(11)} UTC (${clock(open, 9)} to ${clock(barEnd, 9).slice(11)} JST); seen at ${clock(seen, 0)} UTC (${clock(seen, 9)} JST), ${forming ? "while the bar was forming" : "after the bar closed"}`,
        `During this bar the MACD line (blue) reached ${FADE_PCT}% of the ${end} of the MACD pane of the newest ${ZONE_BARS} bars (${tf}) (the ${top ? "highest" : "lowest"} of the blue line, the orange line and the bars), measured from the zero line, with the bar's ${extreme}${forming ? " so far" : ""} as its price. At the close of the bar before, it was below ${FADE_PCT}%. It is the ${end}, so this is a fade ${side} signal. ${forming
          ? `This email is sent when that is first seen, without waiting for the bar to close; at the bar's close the line may no longer be at ${FADE_PCT}% (how often has not been measured).`
          : `This email was not sent while the bar was forming; it is sent after the bar's close, from the bar's final ${extreme}.`}`,
        `MACD = ${mx(f?.m ?? null)}, the pane's ${end} = ${mx(edge)} (${FADE_PCT}% of it = ${mx(mark)})`,
        gold
          ? forming
            ? `Price when seen: ${px(price)} (Swissquote's latest minute, the mid; no separate bid and ask)`
            : `This bar's close: ${px(price)} (Twelve Data's bar; no separate bid and ask)`
          : forming
          ? `${quote} when seen: ${px(price)} (the latest ${quote.toLowerCase()} of this bar in GMO's newest 1-hour file, which can be a few seconds old)`
          : `${quote} at this bar's close: ${px(price)}`,
      ].join("\n"),
      "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop.",
      "This is the only email: nothing more is sent about this signal. A later signal on the same chart and side is sent too, whatever came before it.",
      (gold
        ? `While the bar forms, this is checked every minute with Swissquote's prices recorded each minute (the bar's high and low so far), and once more between 1 and ${goldLastMinute} minutes after the bar closes with Twelve Data's bar and its final high and low (for a touch no check saw while it formed). The forming bar's prices are Swissquote's and the closed bars Twelve Data's; the difference between the two has not been checked.`
        : `While the bar forms, this is checked every minute with GMO's newest 1-hour file (bid and ask: the bar's high and low so far), and once more at the reads right after the bar closes and ${readA} and ${readB} minutes after, with the bar's final high and low (for a touch in its last minute, or one no check saw while it formed).`) +
        " A touch between two checks is seen at the next one, as the bar's high and low so far are used. How long the email takes to arrive has not been measured. The price when it arrives may differ from the price above (the difference has not been measured). Nothing is read or judged in the weekend pause (Friday 21:00 to Sunday 22:00 UTC), so a touch in the last minute before it is not seen.",
      gold
        ? `Not measured on gold (its bars are Twelve Data's, with no separate bid and ask). This rule (the email sent the moment the MACD line reaches ${FADE_PCT}% of the pane's edge during the bar) has not been measured on any pair either; the numbers in the app's settings notes were measured on the earlier ${MEASURED_PCT}% rule, judged at the bar's close, on the five pairs, and are not this rule's numbers.`
        : measured("en"),
      gold
        ? `This rule is Sextant's own, not a published indicator. ${FADE_PCT}%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (${FADE_TOUCH_CHOSEN}; not measured), judging the email on ${tf} bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest ${ZONE_BARS} bars) is the same as the app's ${tf} chart's.`
        : `This rule is Sextant's own, not a published indicator. ${FADE_PCT}%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (${FADE_TOUCH_CHOSEN}; not measured), judging the email on ${tf} bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest ${ZONE_BARS} bars of the ${tf} chart (${ZONE_BARS} × ${barMinutes} minutes = ${paneHours} hours), the same as the app's ${tf} chart's pane.`,
      `${gold
        ? "The closed bars are Twelve Data's (GMO Coin does not carry XAU/USD), as the app's chart draws them; while a bar forms, its high, low and price are Swissquote's, recorded each minute (the difference from Twelve Data's has not been checked)."
        : `The bars are the mid of GMO Coin's public bid and ask, as the app's chart draws them; the price above is ${forming ? `the latest bid or ask of the same ${tf} bar in GMO's file when it was seen` : `the same ${tf} bar's bid or ask close`}.`} Check the latest state in the app before you place an order:\n${APP_URL}`,
      "To stop these emails, open Settings → Email alerts in the app and untick the chart under MACD fade (MACD ride until the screen is updated).\nThis is reference information, not investment advice. Every trading decision is your own.",
    ]);
  }
  const sideJ = `${buy ? "買い" : "売り"}（${s.side}）`;
  const end = top ? "上" : "下";
  const extremeJ = top ? "高値" : "安値";
  const quoteJ = buy ? "買値" : "売値";
  return assemble(`【Sextant】${pairJa(s.pair)} ${tf} ${sideJ}: 青い線が${end}の端の${FADE_PCT}%に届きました（MACD の逆張り）`, [
    `${pairJa(s.pair)}の${tf}で、MACD の逆張りの${sideJ}の合図が出ました。`,
    [
      `足: ${clock(open, 9)}〜${clock(barEnd, 9).slice(11)}（日本時間）の${tf}。見た時: ${clock(seen, 9)}（日本時間、${forming ? "足の途中" : "足の確定の後"}）`,
      `${forming ? `この足の途中で、その時までの${extremeJ}で` : `この足の${extremeJ}で`}、青い線（MACD）が、新しい${ZONE_BARS}本（${tf}）の MACD の枠の${end}の端（青い線・オレンジの線・棒の${top ? "一番高い" : "一番低い"}所）の${FADE_PCT}%（0の線から測って）に届きました。一つ前の足の終わりでは、${FADE_PCT}%に届いていませんでした。${end}の端なので、逆張りの${sideJ}の合図です。${forming
        ? `足の確定を待たずに、届いたのを最初に見た時に送っています。足の終わりでは、青い線がもう${FADE_PCT}%にないことがあります（どれくらいあるかは測っていません）。`
        : `足の途中では送っておらず、足の確定の後に、この足の${extremeJ}で見て送っています。`}`,
      `MACD = ${mx(f?.m ?? null)}、枠の${end}の端 = ${mx(edge)}（その${FADE_PCT}% = ${mx(mark)}）`,
      gold
        ? forming
          ? `見た時の値段: ${px(price)}（Swissquote の一番新しい1分の値段〈買値と売値の中間〉。売値・買値の別はありません）`
          : `この足の終値: ${px(price)}（Twelve Data の足。売値・買値の別はありません）`
        : forming
        ? `${quoteJ}（見た時の、この足の最新の${quoteJ}）: ${px(price)}`
        : `${quoteJ}（この足の終値の${quoteJ}）: ${px(price)}`,
    ].join("\n"),
    "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。",
    "メールはこの1通だけです。このあと、この合図について知らせは送りません。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。",
    (gold
      ? `足の途中は、毎分記録している Swissquote の値段で、その時までの高値・安値を出して毎分判定します。足の確定の1分後から${goldLastMinute}分後までの間にも、Twelve Data の確定した足の高値・安値でもう一度判定します（足の途中で見なかった届きの分）。足の途中の値段は Swissquote のもの、確定した足は Twelve Data のもので、その違いは確かめていません。`
      : `足の途中は、毎分、GMO の一番新しい1時間足のファイル（売値と買値）を読み、その時までの高値・安値で判定します。足の確定の直後・${readA}分後・${readB}分後の読み込みでも、確定した高値・安値でもう一度判定します（足の最後の1分に届いた時や、足の途中で見なかった時の分）。`) +
      "読み込みと読み込みの間に届いた時は、次の読み込みで見ます（その時までの高値・安値を使うため）。実際に何分で届くかは測っていません。届いた時の値段は、上の値段と違うことがあります（その差は測っていません）。週末の止まっている時間（日本時間 土曜6:00〜月曜7:00）は、読み込みも判定もしません。そのため、止まる直前の最後の1分に届いた時は見ません。",
    gold
      ? `金では測っていません（足は Twelve Data のもので、売値・買値の別はありません）。足の途中で青い線が端の${FADE_PCT}%に届いた時点で送るこの決まりは、ほかのペアでもまだ測っていません。アプリの設定の注にある数字は、前の${MEASURED_PCT}%の決まり（足の確定で判定）を5ペアで測ったもので、この決まりの数字ではありません。`
      : measured("ja"),
    gold
      ? `この決まりは Sextant 独自のもので、公開されているインジケーターではありません。${FADE_PCT}%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（${FADE_TOUCH_CHOSEN}。測っていません）・メールを${tf}で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい${ZONE_BARS}本）は、アプリの${tf}のチャートの枠と同じです。`
      : `この決まりは Sextant 独自のもので、公開されているインジケーターではありません。${FADE_PCT}%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（${FADE_TOUCH_CHOSEN}。測っていません）・メールを${tf}で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は${tf}の新しい${ZONE_BARS}本（${ZONE_BARS}本 × ${barMinutes}分 = ${paneHours}時間）で、アプリの${tf}のチャートの枠と同じです。`,
    `${gold
      ? `確定した足は Twelve Data のもの（${pairJa(s.pair)}は GMOコインにないため）で、アプリのチャートと同じです。足の途中の高値・安値・値段は、Swissquote の値段を毎分記録したもので、Twelve Data の値段との違いは確かめていません。`
      : `足は GMOコインの公開レート（買値と売値の中間）で、アプリのチャートと同じです。上の値段は、${forming ? `見た時の GMO のファイルの、同じ${tf}の最新の売値・買値です。` : `同じ${tf}の売値・買値の終値です。`}`}注文の前にアプリで最新の状態を確認してください。\n${APP_URL}`,
    "この通知を止めるには、アプリの「設定」→「メール通知」の「MACD の逆張り」（画面が新しくなる前は「MACD の流れ」）でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。",
  ]);
};

// #395 (docs §8.138): how often the rule went off on the five pairs' 1-hour
// bars in the database (GMO's mid rounded as the chart draws it, the bars
// opened 2026-07-19 23:00 to 2026-11-04 20:00 UTC, some 15.4 weeks, read as
// the bar formed: its high or low SPIKE.k times R from its open): 36 rises
// and 116 falls; gold on the
// Twelve Data 1-hour bars the live chart keeps (the bars opened 2026-09-14
// 13:00 to 2026-11-05 01:00 UTC, some 7.4 weeks): 2 and 6. What the price did
// after them has not been measured
export const SPIKE_MEASURED = {
  weeks: 15.4, up: 36, down: 116, from: "2026-07-19", to: "2026-11-04",
  goldWeeks: 7.4, goldUp: 2, goldDown: 6, goldFrom: "2026-09-14", goldTo: "2026-11-05",
} as const;

const renderSpikeMail = (s: IndicatorSignal, lang: Lang): Mail => {
  const f = s.spike;
  const d = decimalsOf(s.pair);
  const px = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? "—" : v.toFixed(d));
  const gold = isGold(s.pair);
  const unit = ultraUnit(s.pair);
  // a distance in pips, or dollars on gold
  const amt = (v: number) => (gold ? (lang === "en" ? `$${v.toFixed(2)}` : `${v.toFixed(2)}ドル`) : `${(v / unit).toFixed(1)}${lang === "en" ? " pips" : "pips"}`);
  const up = s.side === "BUY";
  const open = Date.parse(s.barTime);
  const closes = f ? Date.parse(f.closesAt) : open + 60 * 60_000;
  const seen = Date.parse(s.closedAt);
  const x = f ? f.x.toFixed(1) : "—";
  const m = SPIKE_MEASURED;
  if (lang === "en") {
    const what = up ? "sharp rise" : "sharp fall";
    return assemble(`[Sextant] ${s.pair} 1-hour ${what} (${x}× its usual range from the open)`, [
      `${s.pair}'s 1-hour bar has ${up ? "risen" : "fallen"} sharply: its ${up ? "high" : "low"} went ${x} times the usual hourly range ${up ? "above" : "below"} its open${f?.forming ? " (seen while the bar was forming)" : ""}.`,
      [
        `Bar: opened ${clock(open, 0)} UTC (${clock(open, 9)} JST), ${f?.forming ? "closes" : "closed"} ${clock(closes, 0).slice(11)} UTC`,
        `Open ${px(f?.open)}, ${up ? "high" : "low"} ${px(f?.extreme)} (${up ? "+" : "−"}${f ? amt(f.move) : "—"} from the open)`,
        f?.forming
          ? `Price when seen: ${px(s.close)} (${clock(seen, 0)} UTC, ${clock(seen, 9).slice(11)} JST)`
          : `Close: ${px(s.close)} (seen after the close, ${clock(seen, 0)} UTC, ${clock(seen, 9).slice(11)} JST)`,
        `The usual hourly range: ${f ? amt(f.r) : "—"} (the mean high − low of the ${SPIKE.bars} closed bars before this one${f && f.behind > 0 ? `; the stored bars were ${f.behind} behind, so the ${SPIKE.bars} up to ${f.behind} bar${f.behind > 1 ? "s" : ""} earlier` : ""}); ${SPIKE.k} times it is ${f ? amt(SPIKE.k * f.r) : "—"}`,
      ].join("\n"),
      `${f?.forming ? "This was seen as the bar formed: the price may come back before the close. " : ""}This is not a signal to buy or sell. On the five pairs' 1-hour bars in the database (${m.from} to ${m.to}, some ${m.weeks} weeks) it went off ${m.up} times for a rise and ${m.down} for a fall${gold ? `; on gold's Twelve Data 1-hour bars (${m.goldFrom} to ${m.goldTo}, some ${m.goldWeeks} weeks) ${m.goldUp} and ${m.goldDown}` : ""}. What the price did after them has not been measured.`,
      `${gold ? "The usual range is from Twelve Data's 1-hour bars and this hour's prices from Swissquote's, recorded every minute." : "The prices are the mid of GMO Coin's public bid and ask, as the app's chart draws them."} The chart's "Sharp rise / fall (1 hour)" marks the bars by the same rule${gold ? ", but the gold chart's forming bar starts from the first price your screen received, so until it closes its mark may differ from this email however large the move (none, another multiple, or one this email does not have); its closed bars are Twelve Data's, so near the line they too may differ" : "; its bars are made a little differently, so near the line a bar may have no mark there or a slightly different multiple"}. Check the latest state in the app:\n${APP_URL}`,
      "To stop these emails, open Settings → Email alerts in the app and untick \"Sharp rise / fall\".\nThis is reference information, not investment advice. Every trading decision is your own.",
    ]);
  }
  const what = up ? "急騰" : "急落";
  return assemble(`【Sextant】${pairJa(s.pair)} 1時間足 ${what}（始値からふだんの値幅の${x}倍）`, [
    `${pairJa(s.pair)}の1時間足が、急に${up ? "上がりました" : "下がりました"}。この足の${up ? "高値" : "安値"}が、始値から、ふだんの1時間の値幅の${x}倍の所まで${up ? "上がりました" : "下がりました"}${f?.forming ? "（足の途中で見た値です）" : ""}。`,
    [
      `足: ${clock(open, 9)}（日本時間）に始まった1時間足（${clock(closes, 9).slice(11)} に確定${f?.forming ? "します" : "した足"}）`,
      `始値 ${px(f?.open)}、${up ? "高値" : "安値"} ${px(f?.extreme)}（始値から ${up ? "+" : "−"}${f ? amt(f.move) : "—"}）`,
      f?.forming
        ? `見た時の値段: ${px(s.close)}（日本時間 ${clock(seen, 9).slice(11)} に見ました）`
        : `終値: ${px(s.close)}（確定のあと、日本時間 ${clock(seen, 9).slice(11)} に見ました）`,
      `ふだんの1時間の値幅: ${f ? amt(f.r) : "—"}（この足の前の確定足${SPIKE.bars}本の「高値 − 安値」の平均${f && f.behind > 0 ? `。保存した足が${f.behind}本遅れていたため、その${f.behind}本前までの${SPIKE.bars}本` : ""}）。その${SPIKE.k}倍は ${f ? amt(SPIKE.k * f.r) : "—"}`,
    ].join("\n"),
    `${f?.forming ? "足の途中で見た値なので、確定までに値段が戻ることがあります。" : ""}売買の合図ではありません。データベースの5ペアの1時間足（${m.from.replace(/-/g, "/")}〜${m.to.replace(/-/g, "/")}、約${m.weeks}週）では、急騰${m.up}回・急落${m.down}回でした${gold ? `（金は Twelve Data の1時間足〈${m.goldFrom.replace(/-/g, "/")}〜${m.goldTo.replace(/-/g, "/")}、約${m.goldWeeks}週〉で、急騰${m.goldUp}回・急落${m.goldDown}回）` : ""}。急騰・急落のあと値段がどう動いたか（続くか戻るか）は測っていません。`,
    `${gold ? "ふだんの値幅は Twelve Data の1時間足、この時間の値段は Swissquote の値段を毎分記録したものです。" : "価格は GMOコインの公開レート（買値と売値の中間）で、アプリのチャートと同じ丸め方です。"}チャートの「急騰・急落（1時間足）」も同じ決まりで印を付けます${gold ? "。ただし金のチャートの作られている途中の足は、その画面が最初に受け取った値段から始まるため、確定するまでは、動きの大きさに関わらず印がこのメールと違うことがあります（印が出ない、倍数が違う、このメールに無い印が出る）。確定足は Twelve Data の足なので、境目の足では食い違うことがあります" : "が、チャートの足は作り方が少し違うため、境目の足では印が出ないことや、倍数が少し違うことがあります"}。アプリで最新の状態を確認してください。\n${APP_URL}`,
    "この通知を止めるには、アプリの「設定」→「メール通知」の「急騰・急落」でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。",
  ]);
};

export const renderIndicatorMail = (s: IndicatorSignal, lang: Lang): Mail => {
  // #391: a share's MACD email has its own text (stocks.ts)
  if (s.rule === "stockmacd") return renderStockMail(s, lang);
  // #395: a sharp rise's or fall's
  if (s.rule === "spike") return renderSpikeMail(s, lang);
  // v40: the MACD fade's one email (the MACD email from v40; docs §8.155). (#397: v39's ride's three mails before it)
  if (s.rule === "macdx") return renderFadeMail(s, lang);
  const d = decimalsOf(s.pair);
  const px = (v: number | null) => (v === null || !Number.isFinite(v) ? "—" : v.toFixed(d));
  const gold = isGold(s.pair);
  const unit = ultraUnit(s.pair);
  // a distance as ULTRA's settings are in: pips, or dollars on gold
  const dist = (v: number) => (gold ? `$${Math.abs(v - s.close).toFixed(2)}` : `${(Math.abs(v - s.close) / unit).toFixed(1)}${lang === "en" ? " pips" : "pips"}`);
  const closeMs = Date.parse(s.closedAt);
  const tf = tfLabel(lang, s.interval);
  const twelve = isTwelvePair(s.pair);
  const r1 = (v: number | null) => (v === null || !Number.isFinite(v) ? "—" : v.toFixed(1));
  // #173: a target at or below zero (a sell's TP3 on HUF/JPY, about 0.49
  // yen, when TP3 was 60 pips: 0.60) is no price, and is said to be none.
  // #192's 16 pips (0.16) reach none on the pairs mailed now; kept for a
  // level or a pair to come
  const tpLine = (k: number, v: number) =>
    v > 0
      ? lang === "en" ? `  TP${k + 1} ${px(v)} (${dist(v)})` : `  利確${k + 1} ${px(v)}（${dist(v)}）`
      : lang === "en" ? `  TP${k + 1} — (it would be below zero, so there is none)` : `  利確${k + 1} —（0より下になるため、この目安はありません）`;
  // #291: a bar of the video's way by its close, in the language's time
  // (the day said only when it is not the signal's bar's day)
  const whenClosed = (iso: string, offsetHours: number) => {
    const c = clock(Date.parse(iso), offsetHours);
    return c.slice(0, 10) === clock(closeMs, offsetHours).slice(0, 10) ? c.slice(11) : c;
  };
  // #291: how far beyond the last bars' extreme the stop goes, a pip as the
  // rule counts it ($0.10 on gold)
  const slStep = SWEEPX.slPips * sweepPip(s.pair);
  const slBeyond = gold
    ? lang === "en" ? `$${slStep.toFixed(2)}` : `${slStep}ドル`
    : `${SWEEPX.slPips} pip`;
  if (lang === "en") {
    if (s.rule === "sweepx") {
      const f = s.sweep;
      const buy = s.side === "BUY";
      const side = buy ? "BUY" : "SELL";
      return assemble(`[Sextant] ${s.pair} ${tf} ${side} signal (liquidity sweep + EMA cross)`, [
        `A ${side} signal of the video's way (a liquidity sweep, then the EMA cross) fired on ${s.pair}, ${tf} chart.`,
        [
          `Bar: closed ${clock(closeMs, 0)} UTC (${clock(closeMs, 9)} JST)`,
          ...(f
            ? [
              buy
                ? `Low taken: the last wave's low ${px(f.level)} (the bar closed ${whenClosed(f.levelClosedAt, 0)} UTC) was broken, down to ${px(f.extreme)} (the bar closed ${whenClosed(f.extremeClosedAt, 0)} UTC)`
                : `High taken: the last wave's high ${px(f.level)} (the bar closed ${whenClosed(f.levelClosedAt, 0)} UTC) was broken, up to ${px(f.extreme)} (the bar closed ${whenClosed(f.extremeClosedAt, 0)} UTC)`,
              `EMA cross: EMA 20 (${px(f.fast)}) crossed ${buy ? "above" : "below"} EMA 80 (${px(f.slow)})`,
            ]
            : []),
        ].join("\n"),
        [
          `Stop and targets (the video's "15 to 20 pips"${gold ? ", a pip being $0.10 on gold" : ""}):`,
          `  Entry ≈ ${px(s.close)}`,
          `  Stop ${px(s.sl)} (${s.sl === null ? "—" : dist(s.sl)}): ${slBeyond} beyond the ${buy ? "lowest low" : "highest high"} of the last ${SWEEPX.slBars} bars`,
          ...(s.tps ?? []).map((v, k) => tpLine(k, v)),
        ].join("\n"),
        `This is the way shown in a gold trader's Instagram video, made into a rule by this app (docs §8.112): the last wave's ${buy ? "low" : "high"} taken once (a liquidity sweep), then the entry on EMA 20 crossing EMA 80; the break of structure is not waited for. The video gives no numbers but "15 to 20 pips", so the window it is judged on (${SWEEPX.window} closed bars), where the stop goes and the like are this app's. ${measuredLine(s, "en")}`,
        `The bars are 1-minute bars made from Swissquote's gold prices (the mid, recorded every few seconds; the minutes before the recording began are Twelve Data's), the same as the app's gold 1-minute chart. Check the latest state in the app before you place an order:\n${APP_URL}`,
        "To stop these emails, open Settings → Email alerts in the app and untick \"Liquidity sweep + EMA cross\".\nThis is reference information, not investment advice. Every trading decision is your own.",
      ]);
    }
    if (s.rule === "emarm") {
      // #387 (docs §8.130): the EMA 20 / 200 way's entry, with its levels
      const f = s.emarm;
      const buy = s.side === "BUY";
      const side = buy ? "BUY" : "SELL";
      const src = twelve
        ? `The bars are Twelve Data's (GMO Coin does not carry ${s.pair}), as the app's chart draws them.`
        : "The bars are the mid of GMO Coin's public bid and ask, as the app's chart draws them.";
      return assemble(`[Sextant] ${s.pair} ${tf} ${side} signal (EMA cross + return move)`, [
        `A ${side} of the video's way (EMA 20 and EMA 200 cross, then the return move) fired on ${s.pair}, ${tf} chart: this bar closed ${buy ? "above" : "below"} the return move's body.`,
        [
          `Bar: closed ${clock(closeMs, 0)} UTC (${clock(closeMs, 9)} JST)`,
          ...(f
            ? [
              `${buy ? "Golden" : "Dead"} cross (EMA 20 ${buy ? "over" : "under"} EMA 200): the bar closed ${whenClosed(f.crossClosedAt, 0)} UTC`,
              `Back to the 200 EMA: the bar closed ${whenClosed(f.touchClosedAt, 0)} UTC`,
              `The horizontal neckline ${px(f.neck)} (the ${buy ? "high" : "low"} of the bar closed ${whenClosed(f.neckClosedAt, 0)} UTC) and the diagonal from A ${px(f.a)} (the bar closed ${whenClosed(f.aClosedAt, 0)} UTC): both broken by the bar closed ${whenClosed(f.breakClosedAt, 0)} UTC`,
              `The return move to the horizontal: the bar closed ${whenClosed(f.retestClosedAt, 0)} UTC`,
            ]
            : []),
        ].join("\n"),
        [
          "Stop and targets (the rule's, made from the video's):",
          `  Entry ≈ ${px(s.close)}`,
          `  Stop ${px(s.sl)} (${s.sl === null ? "—" : dist(s.sl)}): the ${buy ? "lowest low" : "highest high"} from the bar that broke the diagonal to this one`,
          ...(s.tps ?? []).map((v, k) =>
            k === 0
              ? `  TP1 ${px(v)} (${dist(v)}): A, the ${buy ? "highest high" : "lowest low"} since the cross`
              : `  TP2 ${px(v)} (${dist(v)}): wave 1's height from wave 3's start`
          ),
          `  TP1's distance over the stop's: ${f ? f.rr.toFixed(2) : "—"}`,
        ].join("\n"),
        `This is the way shown in an Instagram video (GBP/JPY scalping on the 15-minute chart), made into a rule by this app (docs §8.130). The video draws its lines by hand, so the swings (3 bars on each side), where the stop goes and the like are this app's. It is judged with the same code as "EMA cross + return move" on the app's chart, on the ${EMA_RETURN.window} closed bars ending at this bar. ${measuredLine(s, "en")}`,
        `${src} Check the latest state in the app before you place an order:\n${APP_URL}`,
        "To stop these emails, open Settings → Email alerts in the app and untick the chart under EMA cross + return move.\nThis is reference information, not investment advice. Every trading decision is your own.",
      ]);
    }
    if (s.rule === "amdpo3") {
      // #385 (docs §8.128): AMD Po3's DIST, with the original's levels
      const f = s.amd;
      const buy = s.side === "BUY";
      const src = twelve
        ? `The bars are Twelve Data's (GMO Coin does not carry ${s.pair}), as the app's chart draws them.`
        : "The bars are the mid of GMO Coin's public bid and ask, as the app's chart draws them.";
      return assemble(`[Sextant] ${s.pair} ${tf} ${buy ? "BUY (D ▲)" : "SELL (D ▼)"} signal (AMD Po3)`, [
        `AMD Po3 marked ${buy ? "D ▲ (BUY)" : "D ▼ (SELL)"} on ${s.pair}, ${tf} chart: the manipulation confirmed and its reference trade opened.`,
        [
          `Bar: closed ${clock(closeMs, 0)} UTC (${clock(closeMs, 9)} JST)`,
          ...(f
            ? [
              `Accumulation (the range that narrowed): ${px(f.rangeLow)} – ${px(f.rangeHigh)}, from the bar closed ${whenClosed(f.rangeFromClosedAt, 0)} UTC`,
              `Manipulation: the price broke ${f.sweepSide === "HIGH" ? "above the range" : "below the range"} to ${px(f.sweepExtreme)}, then this bar closed back inside it`,
            ]
            : []),
        ].join("\n"),
        [
          "The original's reference levels (entering at the D bar's close):",
          `  Entry ≈ ${px(s.close)}`,
          `  Stop ${px(s.sl)} (${s.sl === null ? "—" : dist(s.sl)}): 0.4 × ATR 14 beyond the sweep's tip`,
          ...(s.tps ?? []).map((v) => `  Target ${px(v)} (${dist(v)}): the 1.5 extension of the sweep — where the distribution is expected to reach, not a take-profit`),
          `  R:R ${f ? f.rr : "—"} (the target's distance over the stop's). Neither reached within ${AMD_PO3.distTimeoutBars} bars: a timeout`,
        ].join("\n"),
        `AMD Po3 with Live Edge Stats is the code WillyAlgoTrader published on TradingView (v2.4.0), ported at its default settings; this email is judged with the same code as the "AMD Po3" on the app's chart (docs §8.128), at the bar the original sends its DIST alert on. The target rate and average R in the chart's table count the bars that chart could read, and are not this email's win rate. ${measuredLine(s, "en")}`,
        `${src} Check the latest state in the app before you place an order:\n${APP_URL}`,
        "To stop these emails, open Settings → Email alerts in the app and untick the chart under AMD Po3.\nThis is reference information, not investment advice. Every trading decision is your own.",
      ]);
    }
    const side = s.side === "BUY" ? "BUY" : "SELL";
    const source = twelve
      ? `The bars are Twelve Data's (GMO Coin does not carry ${s.pair}), as the app's chart draws them.`
      : "The bars are the mid of GMO Coin's public bid and ask, as the app's chart draws them.";
    const footer = [
      `${source} Check the latest state in the app before you place an order:\n${APP_URL}`,
      "To stop these emails, open Settings → Email alerts in the app and untick the chart under Q-Trend or ULTRA.\nThis is reference information, not investment advice. Every trading decision is your own.",
    ];
    if (s.rule === "qtrend") {
      const how = s.side === "BUY" ? "above" : "below";
      return assemble(`[Sextant] ${s.pair} ${tf} ${side}${s.strong ? " (STRONG)" : ""} signal (Q-Trend)`, [
        `A Q-Trend ${side}${s.strong ? " (STRONG)" : ""} signal fired on ${s.pair}, ${tf} chart.`,
        [
          `Bar: closed ${clock(closeMs, 0)} UTC (${clock(closeMs, 9)} JST)`,
          `Close ${px(s.close)}, ${how} the trend line ${px(s.line)} by more than ε (ATR(14) × 1 = ${px(s.eps)})`,
          ...(s.strong
            ? [`STRONG: one of the last five bars opened in the ${s.side === "BUY" ? "lowest" : "highest"} eighth of the 200-bar range of closes`]
            : []),
        ].join("\n"),
        [
          "Stop and targets (ULTRA's numbers):",
          `  Entry ≈ ${px(s.close)}`,
          `  Stop ${px(s.sl)} (${s.sl === null ? "—" : dist(s.sl)})`,
          ...(s.tps ?? []).map((v, k) => tpLine(k, v)),
        ].join("\n"),
        `Q-Trend (tarasenko_'s open-source Pine script, at its defaults 200, 14, 1) has no stop or target of its own, so these are ULTRA's numbers. ${measuredLine(s, "en")}`,
        ...footer,
      ]);
    }
    const cross = s.side === "BUY" ? "back above 30" : "back below 70";
    return assemble(`[Sextant] ${s.pair} ${tf} ${s.side === "BUY" ? "Buy ☆" : "Sell ☆"} signal (ULTRA)`, [
      `An ULTRA ${s.side === "BUY" ? "Buy ☆" : "Sell ☆"} signal fired on ${s.pair}, ${tf} chart.`,
      [
        `Bar: closed ${clock(closeMs, 0)} UTC (${clock(closeMs, 9)} JST)`,
        `RSI(14): ${r1(s.rsiPrev)} → ${r1(s.rsi)} (${cross})`,
      ].join("\n"),
      [
        gold ? "ULTRA's levels (the stop $13; the targets $4, $10 and $16):" : "ULTRA's levels (the stop 13 pips; the targets 4, 10 and 16 pips):",
        `  Entry ≈ ${px(s.close)}`,
        `  Stop ${px(s.sl)} (${s.sl === null ? "—" : dist(s.sl)})`,
        ...(s.tps ?? []).map((v, k) => tpLine(k, v)),
      ].join("\n"),
      `ULTRA is built from F-INVEST's video (its code is not published), and its signals are that video's. Its stop and targets follow the chart of a second F-INVEST video (its premium version, on gold, whose table shows TP1 reached 80–82% of the time; its signals have filters this app does not have): the stop 13 and the targets 4, 10 and 16, ${gold ? "dollars on gold" : "pips on currency pairs"}. ${measuredLine(s, "en")}`,
      ...footer,
    ]);
  }
  if (s.rule === "sweepx") {
    const f = s.sweep;
    const buy = s.side === "BUY";
    const sideS = `${buy ? "買い" : "売り"}（${s.side}）`;
    return assemble(`【Sextant】${pairJa(s.pair)} ${tf} ${sideS}のサイン（流動性狩り＋EMAクロス）`, [
      `${pairJa(s.pair)}の${tf}で、動画のやり方（流動性狩り → EMAクロス）の${sideS}のサインが出ました。`,
      [
        `判定した足: ${clock(closeMs, 9)}（日本時間）に確定した足`,
        ...(f
          ? [
            buy
              ? `安値を狩った: ${whenClosed(f.levelClosedAt, 9)} に確定した足の安値 ${px(f.level)}（一つ前の波の谷）を、${whenClosed(f.extremeClosedAt, 9)} に確定した足で ${px(f.extreme)} まで下回りました（Low taken）`
              : `高値を狩った: ${whenClosed(f.levelClosedAt, 9)} に確定した足の高値 ${px(f.level)}（一つ前の波の山）を、${whenClosed(f.extremeClosedAt, 9)} に確定した足で ${px(f.extreme)} まで上回りました（High taken）`,
            `EMAクロス: EMA20（${px(f.fast)}）が EMA80（${px(f.slow)}）を${buy ? "下から上に" : "上から下に"}抜けました`,
          ]
          : []),
      ].join("\n"),
      [
        `損切り・利確の目安（動画の「15〜20ピップス」${gold ? "。金の1 pip は0.1ドル" : ""}）:`,
        `  エントリー ≈ ${px(s.close)}`,
        `  損切り ${px(s.sl)}（${s.sl === null ? "—" : dist(s.sl)}。直近${SWEEPX.slBars}本の${buy ? "安値の最安値より" : "高値の最高値より"}${slBeyond}${buy ? "下" : "上"}）`,
        ...(s.tps ?? []).map((v, k) => tpLine(k, v)),
      ].join("\n"),
      `この合図は、Instagram の金のトレーダーの動画のやり方（一つ前の波の${buy ? "安値" : "高値"}を一度抜ける「流動性狩り」のあと、EMA20 と EMA80 のクロスで入る）を、このアプリで決まりにしたものです（docs §8.112）。構造の崩壊（BOS）は待ちません。動画には「15〜20ピップス」のほかに数字がないため、判断する範囲（確定足${SWEEPX.window}本）や損切りの置き方などはこのアプリで決めました。${measuredLine(s, "ja")}`,
      `足は Swissquote の金の値段（約3秒ごとに記録した中値）から作った1分足（記録を始める前の分は Twelve Data の1分足）で、アプリのチャートの金の1分足と同じです。注文の前にアプリで最新の状態を確認してください。\n${APP_URL}`,
      "この通知を止めるには、アプリの「設定」→「メール通知」の「流動性狩り＋EMAクロス」でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。",
    ]);
  }
  if (s.rule === "emarm") {
    // #387 (docs §8.130): the EMA 20 / 200 way's entry, with its levels
    const f = s.emarm;
    const buy = s.side === "BUY";
    const sideA = buy ? "買い（BUY）" : "売り（SELL）";
    const src = twelve
      ? `足は Twelve Data のもの（${pairJa(s.pair)}は GMOコインにないため）で、アプリのチャートと同じです。`
      : "価格は GMOコインの公開レート（買値と売値の中間）で、アプリのチャートと同じ足で判定しています。";
    return assemble(`【Sextant】${pairJa(s.pair)} ${tf} ${sideA}のサイン（EMAクロス＋リターンムーブ）`, [
      `${pairJa(s.pair)}の${tf}で、EMAクロス＋リターンムーブ（動画のやり方）の${sideA}が出ました。リターンムーブの足の実体を、終値で${buy ? "上" : "下"}に抜けた足です。`,
      [
        `判定した足: ${clock(closeMs, 9)}（日本時間）に確定した足`,
        ...(f
          ? [
            `${buy ? "ゴールデン" : "デッド"}クロス（EMA20 が EMA200 を${buy ? "上" : "下"}に抜けた）: ${whenClosed(f.crossClosedAt, 9)} に確定した足`,
            `EMA200 へのタッチ: ${whenClosed(f.touchClosedAt, 9)} に確定した足`,
            `水平線 ${px(f.neck)}（${whenClosed(f.neckClosedAt, 9)} に確定した足の${buy ? "高値" : "安値"}）と、A ${px(f.a)}（${whenClosed(f.aClosedAt, 9)} に確定した足）からの斜めの線: ${whenClosed(f.breakClosedAt, 9)} に確定した足で両方を抜けました`,
            `水平線へのリターンムーブ: ${whenClosed(f.retestClosedAt, 9)} に確定した足`,
          ]
          : []),
      ].join("\n"),
      [
        "損切りと利確の目安（動画をもとに、このアプリで決めたもの）:",
        `  エントリー ≈ ${px(s.close)}`,
        `  損切り ${px(s.sl)}（${s.sl === null ? "—" : dist(s.sl)}。斜めの線を抜けた足からこの足までの${buy ? "最安値" : "最高値"}）`,
        ...(s.tps ?? []).map((v, k) =>
          k === 0
            ? `  利確1 ${px(v)}（${dist(v)}。A：クロスからの${buy ? "最高値" : "最安値"}、直近${buy ? "高値" : "安値"}）`
            : `  利確2 ${px(v)}（${dist(v)}。1波の値幅分）`
        ),
        `  利確1までの幅 ÷ 損切りまでの幅: ${f ? f.rr.toFixed(2) : "—"}`,
      ].join("\n"),
      `Instagram の動画（GBP/JPY の15分足のスキャルピング）のやり方を、このアプリで決まりにしたものです（docs §8.130）。動画は線を手で引いているため、山・谷（左右3本）や損切りの位置などは、このアプリで決めました。アプリのチャートの「EMAクロス＋リターンムーブ」と同じコードで、この足までの確定足${EMA_RETURN.window}本で判定しています。${measuredLine(s, "ja")}`,
      `${src}注文の前にアプリで最新の状態を確認してください。\n${APP_URL}`,
      "この通知を止めるには、アプリの「設定」→「メール通知」の「EMAクロス＋リターンムーブ」でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。",
    ]);
  }
  if (s.rule === "amdpo3") {
    // #385 (docs §8.128): AMD Po3's DIST, with the original's levels
    const f = s.amd;
    const buy = s.side === "BUY";
    const sideA = buy ? "買い（BUY・D ▲）" : "売り（SELL・D ▼）";
    const src = twelve
      ? `足は Twelve Data のもの（${pairJa(s.pair)}は GMOコインにないため）で、アプリのチャートと同じです。`
      : "価格は GMOコインの公開レート（買値と売値の中間）で、アプリのチャートと同じ足で判定しています。";
    return assemble(`【Sextant】${pairJa(s.pair)} ${tf} ${sideA}のサイン（AMD Po3）`, [
      `${pairJa(s.pair)}の${tf}で、AMD Po3 の ${buy ? "D ▲（買い）" : "D ▼（売り）"}が出ました。仕掛けが確定し、基準の売買が始まった足です。`,
      [
        `判定した足: ${clock(closeMs, 9)}（日本時間）に確定した足`,
        ...(f
          ? [
            `集積（値幅が縮んだ範囲）: ${px(f.rangeLow)} 〜 ${px(f.rangeHigh)}（${whenClosed(f.rangeFromClosedAt, 9)} に確定した足から）`,
            `仕掛け: 範囲の${f.sweepSide === "HIGH" ? "上" : "下"}を ${px(f.sweepExtreme)} まで抜けたあと、この足の終値で範囲の中に戻りました`,
          ]
          : []),
      ].join("\n"),
      [
        "元のインジケーターの基準の値（D の足の終値で入った場合）:",
        `  エントリー ≈ ${px(s.close)}`,
        `  損切り ${px(s.sl)}（${s.sl === null ? "—" : dist(s.sl)}。抜けた先端から ATR14 の0.4倍外）`,
        ...(s.tps ?? []).map((v) => `  目標 ${px(v)}（${dist(v)}。抜けた幅の1.5倍の延長。利確の指示ではなく、分配が届く目安）`),
        `  R:R ${f ? f.rr : "—"}（目標までの幅 ÷ 損切りまでの幅）。${AMD_PO3.distTimeoutBars}本たっても届かなければ時間切れ`,
      ].join("\n"),
      `AMD Po3 with Live Edge Stats（WillyAlgoTrader が TradingView に公開したコード、v2.4.0）を既定の設定のまま移植したもので、アプリのチャートの「AMD Po3」と同じコードで判定しています（docs §8.128）。元のインジケーターが DIST の通知を出す足（仕掛けが確定し、基準の売買が始まった足）で送ります。チャートの表の目標の割合や平均 R は、そのチャートで読めた足の中で数えたもので、このメールの勝率ではありません。${measuredLine(s, "ja")}`,
      `${src}注文の前にアプリで最新の状態を確認してください。\n${APP_URL}`,
      "この通知を止めるには、アプリの「設定」→「メール通知」の「AMD Po3」でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。",
    ]);
  }
  // Q-Trend's STRONG in the same brackets: 買い（BUY・STRONG）
  const qtSide = `${s.side === "BUY" ? "買い" : "売り"}（${s.side}${s.strong ? "・STRONG" : ""}）`;
  const source = twelve
    ? `足は Twelve Data のもの（${pairJa(s.pair)}は GMOコインにないため）で、アプリのチャートと同じです。`
    : "価格は GMOコインの公開レート（買値と売値の中間）で、アプリのチャートと同じ足で判定しています。";
  const footer = [
    `${source}注文の前にアプリで最新の状態を確認してください。\n${APP_URL}`,
    "この通知を止めるには、アプリの「設定」→「メール通知」の Q-Trend・ULTRA でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。",
  ];
  if (s.rule === "qtrend") {
    const how = s.side === "BUY" ? "上" : "下";
    return assemble(`【Sextant】${pairJa(s.pair)} ${tf} ${qtSide}のサイン（Q-Trend）`, [
      `${pairJa(s.pair)}の${tf}で、Q-Trend の${qtSide}のサインが出ました。`,
      [
        `判定した足: ${clock(closeMs, 9)}（日本時間）に確定した足`,
        `終値 ${px(s.close)} が Q-Trend の線 ${px(s.line)} を、ε（ATR(14)×1 = ${px(s.eps)}）より大きく${how}に抜けました`,
        ...(s.strong ? [`STRONG: 直近5本のうちに、終値の200本の値幅の${s.side === "BUY" ? "下" : "上"}から8分の1の所で始まった足があります`] : []),
      ].join("\n"),
      [
        "損切り・利確の目安（ULTRA と同じ数字）:",
        `  エントリー ≈ ${px(s.close)}`,
        `  損切り ${px(s.sl)}（${s.sl === null ? "—" : dist(s.sl)}）`,
        ...(s.tps ?? []).map((v, k) => tpLine(k, v)),
      ].join("\n"),
      `Q-Trend（tarasenko_ の公開コードを移植、既定の設定 200・14・1）にはもともと損切り・利確の目安がないため、ULTRA と同じ数字を付けています。${measuredLine(s, "ja")}`,
      ...footer,
    ]);
  }
  const sideU = s.side === "BUY" ? "買い（Buy ☆）" : "売り（Sell ☆）";
  const cross = s.side === "BUY" ? "30 を下から上に抜けました" : "70 を上から下に抜けました";
  return assemble(`【Sextant】${pairJa(s.pair)} ${tf} ${sideU}のサイン（ULTRA）`, [
    `${pairJa(s.pair)}の${tf}で、ULTRA の${sideU}のサインが出ました。`,
    [`判定した足: ${clock(closeMs, 9)}（日本時間）に確定した足`, `RSI(14): ${r1(s.rsiPrev)} → ${r1(s.rsi)}（${cross}）`].join("\n"),
    [
      gold ? "ULTRA の目安（損切りは13ドル、利確は4・10・16ドル）:" : "ULTRA の目安（損切りは13pips、利確は4・10・16pips）:",
      `  エントリー ≈ ${px(s.close)}`,
      `  損切り ${px(s.sl)}（${s.sl === null ? "—" : dist(s.sl)}）`,
      ...(s.tps ?? []).map((v, k) => tpLine(k, v)),
    ].join("\n"),
    `ULTRA は F-INVEST の動画の設定と印から作ったものです（コードは公開されていません）。サインの出し方はその動画のままです。損切り・利確は、F-INVEST のもう一つの動画（上位版・金。表では利確1に届いたのが80〜82%。サインには、このアプリにない絞り込みがあります）のチャートの線に合わせて、損切り13・利確4・10・16（${gold ? "金はドル" : "FX は pips"}）にしています。${measuredLine(s, "ja")}`,
    ...footer,
  ]);
};
