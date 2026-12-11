// v40 (docs §8.155; research/macdfade1h-prod-spec.md): the MACD email as the fade at a closed 1-hour bar, in the
// function, for the five pairs and gold. v41 (research/macdfade15min-prod-spec.md sections 2, 3.2, 3.4, 3.6, 3.7, 4.1 to
// 4.5 and 7.1): the same fade, each pair on its own chart, the owner's per-pair decision (2026-11-19): USD/JPY and
// AUD/USD on 15-minute bars (GMO's 15-minute files, read 0, 1 and 3 minutes after each quarter-hour close, fresh 20
// minutes, id v12), EUR/JPY, AUD/JPY and EUR/USD on 1-hour bars as v40 (read 0, 3 and 5 minutes after the hour, fresh
// 30 minutes, v40's id v11), gold on its 1-hour chart as v40 (Twelve Data's stored bars, from a minute after the close
// to :29). Each pair's mail carried its own chart's measured paragraph (fadeMeasuredLine of the signal's interval).
// v43 (the owner, 2026-11-26: 「fxと金は全て5分足に切り替えて」, 「いや、もう本番変えて。 5分足に」; 2026-11-27: 「金は1時間足で
// 判断して」): the five pairs on 5-minute bars (GMO's 5-minute files, read 0, 1 and 3 minutes after each 5-minute close,
// fresh 10 minutes, id v13), gold kept on its 1-hour chart exactly as v40 to v42 (id v11, its email word for word).
// v48 (the owner, 2026-12-02: 「金は30分足で判断して」, not measured first): gold on its 30-minute chart, Twelve Data's own
// 30-minute series (stored under '30min', else read), judged from a minute after the close to 20 minutes after it
// (freshFor("30min")), id v14; its email v40's with the chart, the window and the bars' sentence its own.
// v50 (the owner, 2026-12-07: 「金の判断して1時間足にして」, not measured first): gold on its 1-hour chart again, read
// and judged as v40 to v47 (Twelve Data's 1-hour bars, stored under '1h', else read, from a minute after the close to
// :29, freshFor("1h")), under v49's 100% id on '1h' (v15); its email v40's at 100% again. A
// pair's mail carries no measured paragraph: nothing was measured on 5-minute bars, and it says so (the measured
// module's FADE_NOT_MEASURED_ON_MAILED_TF). The scenarios below are v41's, moved to the 5-minute chart; v41's 1-hour
// pairs' ones (EUR/JPY) now stand on its 5-minute chart, and the rows of v41 and v42's charts ('15min', '1h') make no
// follower.
// v51 (the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」, not measured first, as CLAUDE.md says for a
// change of the emails' timeframe): the five pairs on their 1-hour chart too, read as v40 to v42 read EUR/JPY's,
// AUD/JPY's and EUR/USD's (GMO's 1-hour files, read 0, 3 and 5 minutes after each hourly close, gmoIntervalsDue; fresh
// 30 minutes, freshFor("1h"); the 601 bars from the kept day files of 40 days, klinePreloadDays("1h"), and GMO's
// newest), mailed under the '1h' id gold has held since v50 (macdx_12_26_9_w600_1h_fade100of120_in_v15; a row's pair
// tells them apart). A pair's mail names the 1-hour reads (right after the close, 3 and 5 minutes after) and the 1-hour
// pane (120 × 60 minutes = 120 hours); its item 9 is v49's not-measured sentence (FADE_NOT_MEASURED: the 100% rule has
// not been measured, on any chart; nothing of v51 has been measured). The scenarios below stand on the 1-hour chart
// (the pairs' as v42's 1-hour pairs' did); the rows of v43 to v50's charts ('5min', and EUR/JPY's '15min') make no
// follower, and no chart reads the 5-minute direct way (kline-direct.ts, public.gmo_kline_index) any more.
// v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first, as CLAUDE.md says for a change of
// the emails' timeframe): gold judged and mailed on its 15-minute chart too, its 1-hour chart kept as v50 and v51
// (indicators.ts MACDH_MORE_CHARTS_OF, read with MACDH_INTERVAL_OF through macdhChartsOf). Gold's 15-minute bars are
// Twelve Data's (its '15min' row of live_chart_fallback, else read with interval=15min), judged from a minute after
// each quarter-hour close until the next close (twelveCloseDue looks at the newest close only, so freshFor("15min"),
// 20 minutes, never binds), under the '15min' v15 id (N15, EUR/JPY's in v49 and v50; a row's pair tells them apart).
// Its mail is the 1-hour one with the 15-minute chart's words and item 8's window 1 to 15 minutes. The two gold charts
// are judged and mailed apart (both close at each full hour); the fade's followers are kept by chart, so a follower of
// one gold chart is no follower of the other. The five pairs as v51. Gold's 15-minute rule is not measured.
// v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first, as CLAUDE.md
// says for a change of the emails' timeframe): gold's 15-minute chart cancelled (MACDH_MORE_CHARTS_OF empty), gold
// judged and mailed on its 1-hour chart only, as in v50 and v51. v52's gold 15-minute scenarios are kept below turned
// round: gold's '15min' 'macdx' rows (v52's twins) make no follower, its 15-minute bars are not read for the fade nor
// judged, nobody is mailed from them and nothing is written under N15 for gold; set, set_many and the test mail refuse or
// leave out gold's '15min'. Every '1h' mail, the five pairs' and gold's, is byte for byte v52's and v51's (pinned below
// by the sha-256 of each mail as v52's code, 4128e3e, and v51's, 337812e, rendered it). Nothing of v53 is measured.
// v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first, as CLAUDE.md says for a change of the
// emails' timeframe): gold judged and mailed on its 30-minute chart only, as in v48 and v49 (MACDH_INTERVAL_OF
// "30min"; MACDH_MORE_CHARTS_OF still empty): Twelve Data's own 30-minute series (its '30min' row of
// live_chart_fallback, else read with interval=30min), from a minute after each half-hour close to 20 minutes after it
// (freshFor("30min")), under v49's '30min' id (N30). Its mail is v49's 30-minute mail, byte for byte (pinned below by the
// sha-256 of each mail as v49's code, 81a413f, rendered it): item 8's window 1 to 20 minutes, item 10's 30-minute chart,
// item 11 v48's bars' sentence (Twelve Data's 30-minute series; the app's 30-minute gold chart made of its 15-minute
// bars, two to a bar, not checked to be the same bars). The scenarios of gold's chart stand on the 30-minute grid again
// (GOLD_IV); v53's gold 1-hour scenarios and v52's gold 15-minute ones are kept turned round: gold's '1h' and '15min'
// 'macdx' rows make no follower, those charts are not read for the fade nor judged, nobody is mailed from them and
// nothing is written under N1H or N15 for gold; set, set_many and the test mail refuse or leave them out. The five pairs'
// '1h' mails are byte for byte v53's (and v52's and v51's). No other rule is offered gold's 30-minute chart. Nothing of
// v54 is measured.
//
// Three parts. The first holds what indicators.ts gives for it to the spec: the ids, the price in (ridePaidAt, kept
// from v9: its checks moved here from the v9 ride's tests, deleted with the ride), the signal and its row, each mail
// variant word for word (4.2, 4.3; v43: a pair's 5-minute mail and gold's 1-hour mail; v51: a pair's 1-hour mail) and
// 4.1's guards. The second runs the REAL supabase/functions/signal-alerts/index.ts — imported with `Deno`
// stubbed and every outside call faked (Supabase's REST with the tables the run uses, the auth lookups, GMO's 5-minute,
// 15-minute and 1-hour klines, Twelve Data's stored bars and its time_series, Resend; the clock and the sleeps too, so nothing
// waits and nothing reaches the network) — over fake tables, each import of the module one instance: spec 7.1's pairs'
// and gold's list, the status, set and set_many per pair, the test mail's list and the ticks' created_at. The third
// reads the function's code as text. The rule itself (fadeCloseEntryAt) is checked in src/test/macd-fade.test.ts and
// against the study by research/macdfade-prod-check.ts. The shares' fade (spec 3.3, 4.4) is not here
// (src/test/stockmacd-alerts.test.tsx).
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  MACDH_FADE_VERSION_OF,
  MACDH_INTERVAL_OF,
  MACDH_INTERVALS,
  MACDH_MORE_CHARTS_OF,
  MACDH_PAIRS,
  ULTRA_RULE_ID,
  fadeSignal,
  freshFor,
  gmoIntervalsDue,
  indicatorRuleId,
  isIndicatorChartFor,
  isMacdhChart,
  klineFileEnded,
  klinePreloadDays,
  macdhChartsOf,
  macdhRuleId,
  renderIndicatorMail,
  ridePaidAt,
  rideSignalTag,
  signalRow,
  signalRuleId,
  twelveCloseDue,
  type IndicatorSignal,
} from "../../supabase/functions/signal-alerts/indicators";
import { FADE_SHARE, fadeCloseEntryAt, fadeRuleId, type FadeEntry } from "../../supabase/functions/_shared/macd-fade";
import { FADE_NOT_MEASURED, fadeMeasuredLine } from "../../supabase/functions/_shared/macd-fade-measured";
import { jstDayKey, type QuoteCandle } from "../../supabase/functions/track-outcomes/quotes";
import { fetchRecentQuotes } from "../../supabase/functions/analyze/price-source";
import { APP_URL, renderTestMail } from "../../supabase/functions/signal-alerts/logic";
import { HISTORY_BARS, TWELVE_BUILT, isTwelveServed, twelveSourceOf } from "../../supabase/functions/live-chart/logic";
import { isKlineDirectChart } from "../../supabase/functions/signal-alerts/kline-direct";

const H = 3_600_000;
const MIN = 60_000;
// a bar's length: v43 to v50's 5-minute chart (the five pairs; v46 to v50: four of them), the 15-minute chart (read
// here for another rule, 'emarm') and the 1-hour chart (gold; v51: and the five pairs, H)
const STEP = 5 * MIN;
// (v48: and the 30-minute chart, gold's)
const T30 = 30 * MIN;
const STEP_OF: Record<string, number> = { "5min": STEP, "15min": 15 * MIN, "30min": T30, "1h": H };
const iso = (ms: number) => new Date(ms).toISOString();
const dt = (ms: number) => iso(ms).slice(0, 19).replace("T", " ");
// "2026-08-21 06:00", in UTC or Japan time, as the mails write a close
const utc = (ms: number) => iso(ms).slice(0, 16).replace("T", " ");
const jst = (ms: number) => utc(ms + 9 * H);
// the ids (research/macdfade15min-prod-spec.md 3.7): v41 and v42's 15-minute one (written no more from v43), gold's
// 1-hour one (v40's, kept), v43's 5-minute one (the five pairs')
const V12 = "macdx_12_26_9_w600_15min_fade96of120_in_v12";
const V11 = "macdx_12_26_9_w600_1h_fade96of120_in_v11";
const V13 = "macdx_12_26_9_w600_5min_fade96of120_in_v13";
// v48: gold's 30-minute one
const V14 = "macdx_12_26_9_w600_30min_fade96of120_in_v14";
// v49 (the owner, 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに変更して」): the ids in force, the
// 100% tag and one version, 15, on every chart. The four 96% ids above are written no more (kept for the rows written
// up to v48). v51: N1H is the five pairs' and gold's (gold's alone in v50); N5 and N15 are written no more (kept for
// the pairs' rows written in v49 and v50), N30 none since v50. v52: N15 is written again, gold's 15-minute chart's (the
// id EUR/JPY's rows held in v49 and v50: a row's pair tells them apart). v53: N15 written no more (gold's 15-minute
// chart cancelled; kept for the rows written under it, EUR/JPY's in v49 and v50 and gold's in v52); N1H the one id in
// force. v54: N30 written again, gold's (its rows of v49, 2026-12-06 and 07, under the same rule); N1H the five pairs'
// (gold's rows of v50 to v53 are kept under it)
const N5 = "macdx_12_26_9_w600_5min_fade100of120_in_v15";
const N15 = "macdx_12_26_9_w600_15min_fade100of120_in_v15";
const N30 = "macdx_12_26_9_w600_30min_fade100of120_in_v15";
const N1H = "macdx_12_26_9_w600_1h_fade100of120_in_v15";

// ---- the bars: 2,600 bars of a yen pair over the hours the market is open (shut Friday 21:00 to Sunday 22:00 UTC), on
// the 5-minute grid (`times`, v43's chart of the pairs: USD/JPY's and EUR/JPY's), the 15-minute grid (`qtimes`, read for
// 'emarm') and the 1-hour grid (`htimes`, gold's; v51: the pairs' too; v54: gold's on the 30-minute grid, `ttimes`,
// below), the same closes on each
// (the waves of the #339 / #353 blocks of indicator-alerts.test.tsx, rounded as the chart draws a yen pair);
// gold the same waves at gold's size, rounded to cents. A bar opens at the close before it and has no wick. The entries
// the scenarios stand on are found below with the shared code (by index, so the same on both grids)
const shut = (t: number) => {
  const d = new Date(t);
  const day = d.getUTCDay();
  const h = d.getUTCHours();
  return day === 6 || (day === 5 && h >= 21) || (day === 0 && h < 22);
};
const N = 2600;
const gridOf = (step: number) => {
  const out: number[] = [];
  for (let t = Date.UTC(2026, 6, 1); out.length < N; t += step) if (!shut(t)) out.push(t);
  return out;
};
const times = gridOf(STEP);
const qtimes = gridOf(15 * MIN);
const htimes = gridOf(H);
// v48: the 30-minute grid, gold's (v50 to v53: no chart's; v54: gold's again)
const ttimes = gridOf(T30);
// v50 (the owner, 2026-12-07: 「金の判断して1時間足にして」): gold's chart, its 1-hour chart again (as up to v47): its
// interval, its bar's length and its grid, which the scenarios and the fakes below use. v54 (the owner, 2026-12-11:
// 「やっぱり金は30分足で判断して」): its 30-minute chart again, as in v48 and v49
const GOLD_IV = "30min";
const GSTEP = T30;
const gtimes = ttimes;
// v54: gold's 1-hour chart (v40 to v47's and v50 to v53's), no 'macdx' chart: kept for the scenarios that show it is
// neither read for the fade nor judged nor mailed
const GOLD_IV1H = "1h";
const GSTEP1H = H;
const gtimes1h = htimes;
// v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」): gold's second chart, its 15-minute one (the 15-minute
// grid, `qtimes`), beside the 1-hour one above. v53 (the owner, 2026-12-11: 「金の15分足取り消して」): no 'macdx' chart;
// kept for the scenarios that show it is neither read for the fade nor judged nor mailed (v54: still none)
const GOLD_IV15 = "15min";
const GSTEP15 = 15 * MIN;
const gtimes15 = qtimes;
const TIMES_OF: Record<string, number[]> = { "5min": times, "15min": qtimes, "30min": ttimes, "1h": htimes };
const indexOf: Record<string, Map<number, number>> = {
  "5min": new Map(times.map((t, i) => [t, i])),
  "15min": new Map(qtimes.map((t, i) => [t, i])),
  "30min": new Map(ttimes.map((t, i) => [t, i])),
  "1h": new Map(htimes.map((t, i) => [t, i])),
};
const wave = (i: number) => 0.9 * Math.sin(i / 90) + 0.35 * Math.sin(i / 23) + 0.12 * Math.sin(i / 7) + 0.03 * Math.sin(i * 1.9) + 0.0004 * i;
const closes = Array.from({ length: N }, (_, i) => Number((150 + wave(i)).toFixed(3)));
const gcloses = Array.from({ length: N }, (_, i) => Number((4150 + 240 * wave(i)).toFixed(2)));
const openOf = (k: number) => (k > 0 ? closes[k - 1] : closes[k]);
const bid = (mid: number) => Number((mid - 0.005).toFixed(3));
const ask = (mid: number) => Number((mid + 0.005).toFixed(3));
const entryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(closes.slice(i - 599, i + 1));
const gEntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(gcloses.slice(i - 599, i + 1));

// the bars the scenarios stand on (each checked below): a SELL (the top) and a BUY (the bottom) of the pairs, and a
// SELL and a BUY of gold, each closing on a weekday with the next bar a bar's length on (on 5 minutes, v43 to v50's
// chart of the pairs: I_SELL closes 2026-07-06 02:55 UTC, I_BUY 2026-07-06 08:25; on 1 hour: G_SELL and G_BUY gold's;
// v48: on 30 minutes, gold's chart; v51: on 1 hour, the pairs' chart too, as up to v42: I_SELL closes 2026-08-21 06:00
// UTC (a Friday), I_BUY 2026-08-26 01:00 (a Wednesday), the same closes by index on every grid)
const I_SELL = 886;
const I_BUY = 952;
const G_SELL = 1012;
// (v49: G_BUY 1223, where the line is the pane's bottom itself; v40 to v48's 1222 is at 96% of it, not at 100%)
const G_BUY = 1223;

describe("v43 the bars the scenarios stand on (found with the shared code)", () => {
  it("hold a SELL at the pane's top and a BUY at its bottom, on the pairs and on gold, away from the weekend, on the 5-minute and the 1-hour grid (v51: the pairs' and gold's chart)", () => {
    expect(entryAt(I_SELL)).toMatchObject({ zside: "top", side: "SELL" });
    expect(entryAt(I_BUY)).toMatchObject({ zside: "bottom", side: "BUY" });
    expect(gEntryAt(G_SELL)).toMatchObject({ zside: "top", side: "SELL" });
    expect(gEntryAt(G_BUY)).toMatchObject({ zside: "bottom", side: "BUY" });
    for (const i of [I_SELL, I_BUY, G_SELL, G_BUY]) {
      expect(times[i + 1] - times[i], `bar ${i}`).toBe(STEP);
      // the 5-minute chart (v43 to v50's of the pairs) is read at +0, +1 and +3 minutes (and not at +2 or +4, before
      // the next close at +5)
      for (const m of [0, 1, 3]) expect(gmoIntervalsDue(times[i] + STEP + m * MIN + 1_000), `bar ${i} +${m}`).toContain("5min");
      for (const m of [2, 4]) expect(gmoIntervalsDue(times[i] + STEP + m * MIN + 1_000), `bar ${i} +${m}`).not.toContain("5min");
      expect(htimes[i + 1] - htimes[i], `bar ${i}`).toBe(H);
      // the 1-hour chart (v51: the pairs') at +0, +3 and +5 minutes (and not at +1, +2 or +4)
      for (const m of [0, 3, 5]) expect(gmoIntervalsDue(htimes[i] + H + m * MIN + 1_000), `bar ${i} +${m}`).toContain("1h");
      for (const m of [1, 2, 4]) expect(gmoIntervalsDue(htimes[i] + H + m * MIN + 1_000), `bar ${i} +${m}`).not.toContain("1h");
    }
    expect([iso(times[I_SELL] + STEP), iso(times[I_BUY] + STEP)]).toEqual(["2026-07-06T02:55:00.000Z", "2026-07-06T08:25:00.000Z"]);
    // v51: the pairs' two on the 1-hour grid: a Friday's and a Wednesday's close, the next bar an hour on (held above)
    expect([iso(htimes[I_SELL] + H), iso(htimes[I_BUY] + H)]).toEqual(["2026-08-21T06:00:00.000Z", "2026-08-26T01:00:00.000Z"]);
    expect([new Date(htimes[I_SELL]).getUTCDay(), new Date(htimes[I_BUY]).getUTCDay()]).toEqual([5, 3]);
    // v48: gold's two on its 30-minute grid, each with the next bar 30 minutes on (no weekend between); v50: on its
    // 1-hour grid again (each with the next bar an hour on, held above with the pairs')
    for (const i of [G_SELL, G_BUY]) expect(ttimes[i + 1] - ttimes[i], `bar ${i}`).toBe(T30);
    for (const i of [G_SELL, G_BUY]) expect(htimes[i + 1] - htimes[i], `bar ${i}`).toBe(H);
    // v54: gold's chart the 30-minute grid again (GOLD_IV): the bar before each 30 minutes back too, on a weekday:
    // G_SELL closes Thursday 2026-07-30 06:30 UTC (a half hour), G_BUY Wednesday 2026-08-05 17:00 UTC (a full hour)
    expect([GOLD_IV, GSTEP, gtimes]).toEqual(["30min", T30, ttimes]);
    for (const i of [G_SELL, G_BUY]) expect(ttimes[i] - ttimes[i - 1], `bar ${i}`).toBe(T30);
    expect([iso(ttimes[G_SELL] + T30), iso(ttimes[G_BUY] + T30)]).toEqual(["2026-07-30T06:30:00.000Z", "2026-08-05T17:00:00.000Z"]);
    expect([new Date(ttimes[G_SELL]).getUTCDay(), new Date(ttimes[G_BUY]).getUTCDay()]).toEqual([4, 3]);
    // v52: and on its 15-minute grid (gold's second chart), each with the next bar 15 minutes on and the bar before 15
    // minutes back, on a weekday: G_SELL closes Wednesday 2026-07-15 15:15 UTC, G_BUY Friday 2026-07-17 20:00 UTC (a full
    // hour, before the 21:00 pause)
    for (const i of [G_SELL, G_BUY]) {
      expect(gtimes15[i + 1] - gtimes15[i], `bar ${i}`).toBe(GSTEP15);
      expect(gtimes15[i] - gtimes15[i - 1], `bar ${i}`).toBe(GSTEP15);
    }
    expect([iso(gtimes15[G_SELL] + GSTEP15), iso(gtimes15[G_BUY] + GSTEP15)]).toEqual(["2026-07-15T15:15:00.000Z", "2026-07-17T20:00:00.000Z"]);
    expect([new Date(gtimes15[G_SELL]).getUTCDay(), new Date(gtimes15[G_BUY]).getUTCDay()]).toEqual([3, 5]);
    // the bar before each is not an entry on the same side (no entry while the line stays at the share; v49: 100%)
    expect(entryAt(I_SELL - 1)?.side).not.toBe("SELL");
    expect(entryAt(I_BUY - 1)?.side).not.toBe("BUY");
    expect(gEntryAt(G_SELL - 1)?.side).not.toBe("SELL");
    expect(gEntryAt(G_BUY - 1)?.side).not.toBe("BUY");
    // v49: at each, the line is itself the pane's edge
    for (const e of [entryAt(I_SELL), entryAt(I_BUY), gEntryAt(G_SELL), gEntryAt(G_BUY)]) {
      expect(e?.z.m).toBe(e?.zside === "top" ? e?.z.top : e?.z.bottom);
      expect(e?.share0).toBe(1);
    }
  });
});

// ---- part 1: the ids, the price, the signal, its row, the mails --------------------------------------------------

// the app's regexes: RIDE_ID as src/lib/signalAlerts.ts has it (v9's rows), FADE_ID as research/macdfade1h-prod-spec.md
// section 5 writes it (research/macdfade15min-prod-spec.md section 5: unchanged; src/test/macd-fade.test.ts holds both
// against their files)
const RIDE_ID = /^(?:macdx|stockmacd)_.*_(?:touch|ride)(\d+)to(\d+)of120_(in|at|out)_/;
const FADE_ID = /^(?:macdx|stockmacd)_.*_fade(\d+)(?:tp[0-9a-z]+)?of120_in_/;

describe("v43 the ids and the charts, per pair (spec 3.2 items 1 to 4, 3.6 and 3.7)", () => {
  it("v49: the ids, built from the constants through macdhRuleId: one version, 15, and the 100% tag on every chart (the five pairs' 5-minute and EUR/JPY's 15-minute, gold's 30-minute, '1h' still built; v50: gold's '1h', '30min' still built; v51: the five pairs' and gold's '1h', '5min', '15min' and '30min' still built; v54: gold's '30min' and the five pairs' '1h', '5min' and '15min' still built); none is an id written up to v48 (v43's v13, v41's v12, v48's v14, v40's v11, all 96%)", () => {
    expect(MACDH_FADE_VERSION_OF).toEqual({ "5min": 15, "15min": 15, "30min": 15, "1h": 15 });
    expect(macdhRuleId("5min")).toBe(N5);
    expect(macdhRuleId("15min")).toBe(N15);
    expect(macdhRuleId("30min")).toBe(N30);
    expect(macdhRuleId("1h")).toBe(N1H);
    expect(N5).toBe(fadeRuleId("macdx", "5min", 15));
    expect(N15).toBe(fadeRuleId("macdx", "15min", 15));
    expect(N30).toBe(fadeRuleId("macdx", "30min", 15));
    expect(N1H).toBe(fadeRuleId("macdx", "1h", 15));
    for (const iv of ["1min", "4h", "1day", "15m", "5m"]) expect(() => macdhRuleId(iv), iv).toThrow(/no version/);
    expect(() => indicatorRuleId("macdx")).toThrow(/one id per chart/);
    // the app reads each as a fade at 100% (FADE_ID), not as v9's ride (RIDE_ID); the 96% ids written up to v48 as 96
    for (const id of [N5, N15, N30, N1H]) {
      expect(FADE_ID.exec(id)?.[1]).toBe("100");
      expect(RIDE_ID.test(id)).toBe(false);
    }
    for (const id of [V13, V12, V14, V11]) {
      expect(FADE_ID.exec(id)?.[1]).toBe("96");
      expect(RIDE_ID.test(id)).toBe(false);
    }
    // none of the ids found in the repository (spec 3.7), written or never written, the four 96% ids included
    for (const old of [
      "macdx_12_26_9_w600_n288_k4_2_v1",
      "macdx_12_26_9_w600_1h_lv8.5p_v2",
      "macdx_12_26_9_w600_1h_k0.8mv_v3",
      "macdx_12_26_9_w600_1h_z90of120_v4",
      "macdx_12_26_9_w600_1h_x80of120_v5",
      "macdx_12_26_9_w600_1h_z95of120_v6",
      "macdx_12_26_9_w600_15min_z95of120_v7",
      "macdx_12_26_9_w600_1h_z95of120_v8",
      "macdx_12_26_9_w600_1h_ride90to96of120_in_v9",
      "macdx_12_26_9_w600_1h_ride90to96of120_at_v9",
      "macdx_12_26_9_w600_1h_ride90to96of120_out_v9",
      "macdx_12_26_9_w600_1h_touch90to95of120_in_v10",
      "macdx_12_26_9_w600_1h_fade96tp10of120_in_v11",
      "macdx_12_26_9_w600_15min_fade96of120_in_v11",
      V11,
      V12,
      V13,
      V14,
    ]) {
      for (const id of [N5, N15, N30, N1H]) expect(id).not.toBe(old);
    }
    expect(new Set([N5, N15, N30, N1H]).size).toBe(4);
    expect(new Set([V13, V12, V14, V11]).size).toBe(4);
  });

  it("the per-pair map (spec 3.2 item 1; v43): the five pairs on '5min', gold on '1h' (v46: EUR/JPY on '15min'; v48: gold on '30min'; v50: gold on '1h' again; v51: the five pairs on '1h' too, every 'macdx' chart '1h'; v52: gold on '15min' too, MACDH_MORE_CHARTS_OF; v53: gold's '15min' cancelled, every pair and gold on '1h' only again; v54: gold on '30min' only, the five pairs on '1h'); each pair offered and judged on its own charts only (macdhChartsOf); MACDH_INTERVALS the column list (v51: ['1h']; v52: ['15min', '1h']; v53: ['1h'] again; v54: ['30min', '1h'])", () => {
    expect(MACDH_INTERVAL_OF).toEqual({ "USD/JPY": "1h", "AUD/USD": "1h", "EUR/JPY": "1h", "AUD/JPY": "1h", "EUR/USD": "1h", "XAU/USD": "30min" });
    // v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」): gold's second chart ({ "XAU/USD": ["15min"] }).
    // v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」): no pair's second chart.
    // v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」): still none (gold's one chart is its
    // MACDH_INTERVAL_OF entry, '30min': a move, not a second chart)
    expect(MACDH_MORE_CHARTS_OF).toEqual({});
    expect([...MACDH_INTERVALS]).toEqual(["30min", "1h"]);
    expect([...MACDH_PAIRS]).toEqual(["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD", "XAU/USD"]);
    for (const p of MACDH_PAIRS) {
      const own = MACDH_INTERVAL_OF[p];
      expect(own, p).toBe(p === "XAU/USD" ? "30min" : "1h");
      // (v52: gold's charts '15min' and '1h'; v53: every pair's and gold's '1h' alone, as v51; v54: gold's '30min'
      // alone, each of the five pairs' '1h' alone)
      const charts = macdhChartsOf(p);
      expect([...charts], p).toEqual([own]);
      for (const iv of charts) {
        expect(isMacdhChart(p, iv), `${p} ${iv}`).toBe(true);
        expect(isIndicatorChartFor("macdx", p, iv), `${p} ${iv}`).toBe(true);
      }
      // (v51: '5min', the four pairs' chart v43 to v50, and '15min', EUR/JPY's v46 to v50, among them; v53: '15min'
      // none of the five pairs', nor gold's, v52's; v54: '1h' not gold's, '30min' none of the five pairs')
      for (const iv of ["1min", "5min", "15min", "30min", "1h", "4h", "1day"].filter((x) => !(charts as readonly string[]).includes(x))) {
        expect(isMacdhChart(p, iv), `${p} ${iv}`).toBe(false);
        expect(isIndicatorChartFor("macdx", p, iv), `${p} ${iv}`).toBe(false);
      }
    }
    // v53: gold on '15min' is no 'macdx' chart (v52's), though a chart the run reads for its other rules; v54: nor gold
    // on '1h' (v50 to v53's), a chart the run reads for its other rules too
    for (const iv of ["15min", "1h"]) {
      expect(isMacdhChart("XAU/USD", iv), iv).toBe(false);
      expect(isIndicatorChartFor("macdx", "XAU/USD", iv), iv).toBe(false);
      expect(isIndicatorChartFor("qtrend", "XAU/USD", iv), iv).toBe(true);
      expect(isIndicatorChartFor("ultra", "XAU/USD", iv), iv).toBe(true);
    }
    // v54: gold's '30min' is its MACD's chart alone (v48's exception back, GOLD_MACDH_CHART): no other rule is offered
    // it (Q-Trend's, ULTRA's and AMD Po3's charts are GOLD_ALERT_INTERVALS, which hold no '30min'; the EMA 20 / 200
    // way's, the sharp rise's, the video's way's and RSI + SAR's are their own)
    expect(isMacdhChart("XAU/USD", "30min")).toBe(true);
    for (const rule of ["qtrend", "ultra", "amdpo3", "emarm", "spike", "sweepx", "stockmacd", "rsi_sar", "gainz"]) {
      expect(isIndicatorChartFor(rule, "XAU/USD", "30min"), rule).toBe(false);
    }
    // gold's one id, the '30min' v15 (N30, v49's; v50 to v53: N1H; v52: N15 and N1H); N1H the five pairs'; N15 still
    // builds, for the rows written under it
    expect(macdhChartsOf("XAU/USD").map((iv) => macdhRuleId(iv))).toEqual([N30]);
    for (const p of ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"]) expect(macdhChartsOf(p).map((iv) => macdhRuleId(iv)), p).toEqual([N1H]);
    expect(macdhRuleId("15min")).toBe(N15);
    // (own keys only: a name of Object.prototype is no pair's)
    expect([...macdhChartsOf("toString")]).toEqual([]);
  });

  it("v51: the five pairs' 1-hour chart is read as v40 to v42 read EUR/JPY's, AUD/JPY's and EUR/USD's: at +0, +3 and +5 minutes after each hourly close (gmoIntervalsDue), fresh 30 minutes (freshFor('1h'), gold's too up to v53; v54: gold's 30-minute chart fresh 20 minutes, freshFor('30min')), the 601 bars a read needs preloaded from 40 days of kept files (klinePreloadDays('1h')); the 5-minute and 15-minute charts (v43 to v50's of the pairs) keep their reads, which no pair's fade takes now", () => {
    for (const p of ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"]) expect(MACDH_INTERVAL_OF[p], p).toBe("1h");
    expect(freshFor("1h")).toBe(30 * MIN);
    // (v50 to v53: 30 minutes, gold's '1h'; v48, v49 and v54: 20 minutes, gold's '30min')
    expect(freshFor(MACDH_INTERVAL_OF["XAU/USD"])).toBe(20 * MIN);
    for (let m = 0; m < 60; m++) expect(gmoIntervalsDue(Date.UTC(2026, 7, 21, 6, m, 1)).includes("1h"), `1h :${m}`).toBe([0, 3, 5].includes(m));
    // the sweep's preload (index.ts preload, HISTORY_BARS + 1 bars by default): 601 1-hour bars are some 25.0 open days
    // (24 a day), so 26 open days, padded for weekends (seven days in five) and three days more: 40 days of files
    expect(HISTORY_BARS + 1).toBe(601);
    expect(klinePreloadDays("1h", HISTORY_BARS + 1)).toBe(40);
    expect(klinePreloadDays("1h", HISTORY_BARS + 1)).toBe(Math.ceil((Math.ceil((HISTORY_BARS + 1) / 24) * 7) / 5) + 3);
    // (the 5-minute and 15-minute charts, read for other rules, as before: v43's 6 days and 13 days of files)
    expect(freshFor("15min")).toBe(20 * MIN);
    for (let m = 0; m < 60; m++) expect(gmoIntervalsDue(Date.UTC(2026, 6, 6, 3, m, 1)).includes("15min"), `15min :${m}`).toBe([0, 1, 3].includes(m % 15));
    expect(freshFor("5min")).toBe(10 * MIN);
    for (let m = 0; m < 60; m++) expect(gmoIntervalsDue(Date.UTC(2026, 6, 6, 3, m, 1)).includes("5min"), `:${m}`).toBe([0, 1, 3].includes(m % 5));
    expect(klinePreloadDays("5min", HISTORY_BARS + 1)).toBe(6);
    expect(klinePreloadDays("15min", HISTORY_BARS + 1)).toBe(13);
  });

  // v51: the pairs' 1-hour chart's preload, as the 5-minute one's below (v43's A-load): the walk (analyze/price-source.ts
  // fetchRecentQuotes) stops once it holds 601 bars, so the preload needs only the ended files it may ask for. Made-up
  // GMO day files (prices made up) of 1-hour bars, filed from GMO's roll at 06:00 JST or at 07:00 JST, with bars while
  // the market is open
  it("v51: every ended 1-hour file the walk asks for is inside the 40 days the preload reads, under either roll, every hour of two weeks, and with a weekday holiday too", async () => {
    const DAY = 24 * H;
    const keyMs = (k: string) => Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8)) - 9 * H;
    const days = klinePreloadDays("1h", HISTORY_BARS + 1);
    expect(days).toBe(40);
    for (const holiday of ["", "20261111"]) {
      for (const roll of [6, 7]) {
        const closeH = roll === 6 ? 21 : 22;
        const open = (t: number) => {
          const d = new Date(t);
          const wd = d.getUTCDay();
          const h = d.getUTCHours();
          return !(wd === 6 || (wd === 5 && h >= closeH) || (wd === 0 && h < closeH));
        };
        let worst = 0;
        for (let now = Date.UTC(2026, 10, 2); now < Date.UTC(2026, 10, 16); now += H) {
          const asked: string[] = [];
          const fetcher = async (url: string) => {
            const u = new URL(url);
            expect(u.searchParams.get("interval")).toBe("1hour");
            const k = u.searchParams.get("date")!;
            const side = u.searchParams.get("priceType")!;
            if (side === "BID") asked.push(k);
            const from = keyMs(k) + roll * H;
            if (now < from) return { status: 5, messages: [{ message_code: "ERR-5207" }] };
            if (k === holiday) return { status: 0, data: [] };
            const data = [];
            for (let t = from; t < from + DAY && t <= now; t += H) {
              if (!open(t)) continue;
              const c = side === "BID" ? "1.0000" : "1.0002";
              data.push({ openTime: String(t), open: c, high: c, low: c, close: c });
            }
            return { status: 0, data };
          };
          const got = await fetchRecentQuotes("USD/JPY", "1h", HISTORY_BARS + 1, now, Number.POSITIVE_INFINITY, fetcher);
          expect(got?.bars.length, new Date(now).toISOString()).toBe(HISTORY_BARS + 1);
          // index.ts preload: the kept files with date_key >= jstDayKey(now - days a day)
          const since = jstDayKey(now - days * DAY);
          for (const k of asked.filter((x) => klineFileEnded(x, now))) {
            expect(k >= since, `${new Date(now).toISOString()} roll ${roll} holiday ${holiday}: ${k} < ${since}`).toBe(true);
            worst = Math.max(worst, Math.round((keyMs(jstDayKey(now)) - keyMs(k)) / DAY));
          }
        }
        // the walk reaches back some five weeks: inside the 40 days, with days to spare
        expect(worst, `roll ${roll} holiday ${holiday}`).toBeLessThanOrEqual(days);
        expect(worst, `roll ${roll} holiday ${holiday}`).toBeGreaterThan(30);
      }
    }
  }, 120_000);

  // A-load (v43's review): each run on a new instance reads the 5-minute chart's kept files again, 36 runs an hour.
  // The walk (analyze/price-source.ts fetchRecentQuotes) stops once it holds 601 bars, so the preload needs only the
  // ended files it may ask for. Made-up GMO day files (prices made up), filed from GMO's roll at 06:00 JST or at
  // 07:00 JST (quotes.ts jstDayKey: which one GMO follows in winter is not known), with bars while the market is open.
  // (v51: no pair's fade is on the 5-minute chart; its preload of 6 days holds for any 5-minute chart still read, the
  // other rules' on GMO's pairs, INDICATOR_INTERVALS)
  it("v43: every ended 5-minute file the walk asks for is inside the 6 days the preload reads, under either roll, every hour of two weeks (the walk reaches furthest at 00:00 JST), and with a weekday holiday too; and the preload reads fewer kept files than the 8 days did", async () => {
    const H = 60 * MIN;
    const DAY = 24 * H;
    const keyMs = (k: string) => Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8)) - 9 * H;
    const days = klinePreloadDays("5min", HISTORY_BARS + 1);
    for (const holiday of ["", "20261111"]) {
      for (const roll of [6, 7]) {
        const closeH = roll === 6 ? 21 : 22;
        const open = (t: number) => {
          const d = new Date(t);
          const wd = d.getUTCDay();
          const h = d.getUTCHours();
          return !(wd === 6 || (wd === 5 && h >= closeH) || (wd === 0 && h < closeH));
        };
        let worst = 0;
        let keptNow = 0;
        let keptOld = 0;
        let runs = 0;
        for (let now = Date.UTC(2026, 10, 2); now < Date.UTC(2026, 10, 16); now += H) {
          const asked: string[] = [];
          const fetcher = async (url: string) => {
            const u = new URL(url);
            const k = u.searchParams.get("date")!;
            const side = u.searchParams.get("priceType")!;
            if (side === "BID") asked.push(k);
            const from = keyMs(k) + roll * H;
            if (now < from) return { status: 5, messages: [{ message_code: "ERR-5207" }] };
            if (k === holiday) return { status: 0, data: [] };
            const data = [];
            for (let t = from; t < from + DAY && t <= now; t += 5 * MIN) {
              if (!open(t)) continue;
              const c = side === "BID" ? "1.0000" : "1.0002";
              data.push({ openTime: String(t), open: c, high: c, low: c, close: c });
            }
            return { status: 0, data };
          };
          const got = await fetchRecentQuotes("USD/JPY", "5min", HISTORY_BARS + 1, now, Number.POSITIVE_INFINITY, fetcher);
          expect(got?.bars.length, new Date(now).toISOString()).toBe(HISTORY_BARS + 1);
          // index.ts preload: the kept files with date_key >= jstDayKey(now - days a day) (v43: and keptIndex's p_since,
          // the index of them the five pairs' 5-minute chart reads instead: the harness below holds it to this)
          const since = jstDayKey(now - days * DAY);
          for (const k of asked.filter((x) => klineFileEnded(x, now))) {
            expect(k >= since, `${new Date(now).toISOString()} roll ${roll} holiday ${holiday}: ${k} < ${since}`).toBe(true);
            worst = Math.max(worst, Math.round((keyMs(jstDayKey(now)) - keyMs(k)) / DAY));
          }
          // the non-empty ended files a preload of 6 days and of 8 days would read
          const keptIn = (span: number) => {
            let n = 0;
            for (let d = 0; d <= span; d++) {
              const k = jstDayKey(now - d * DAY);
              const wd = new Date(keyMs(k) + 9 * H).getUTCDay();
              if (wd >= 1 && wd <= 5 && k !== holiday && klineFileEnded(k, now)) n++;
            }
            return n;
          };
          keptNow += keptIn(days);
          keptOld += keptIn(8);
          runs++;
        }
        // an ordinary week leaves a day spare; a week with a weekday of no bars uses it
        expect(worst, `roll ${roll} holiday ${holiday}`).toBe(holiday ? days : days - 1);
        expect(keptNow / runs).toBeLessThan(0.8 * (keptOld / runs));
      }
    }
  }, 60_000);

  it("the rule is named 「MACD の逆張り」 / \"MACD fade\" in the test email too (the subscription's rule stays 'macdx'; the shares keep 「株の MACD」); each row with its own timeframe (spec 3.6: the function lists only the rows it mails, below)", () => {
    // (v48: gold's row on its 30-minute chart; v50: on its 1-hour chart again; v51: USD/JPY's on its 1-hour chart, v43
    // to v50's '5min'; v54: gold's on its 30-minute chart again)
    const ja = renderTestMail([{ pair: "USD/JPY", interval: "1h", rule: "macdx" }, { pair: "XAU/USD", interval: "30min", rule: "macdx" }, { pair: "AAPL", interval: "15min", rule: "stockmacd" }], "ja").text;
    expect(ja).toContain("登録中のチャート: ドル/円 1時間足（MACD の逆張り）、金 30分足（MACD の逆張り）、AAPL 15分足（株の MACD）");
    expect(ja).toContain("（RSI＋パラボリックSAR、GA型、Q-Trend、ULTRA、MACD の逆張り、流動性狩り＋EMAクロス、AMD Po3、EMAクロス＋リターンムーブ）");
    expect(ja).not.toContain("MACD の流れ");
    const en = renderTestMail([{ pair: "USD/JPY", interval: "1h", rule: "macdx" }, { pair: "XAU/USD", interval: "30min", rule: "macdx" }], "en").text;
    expect(en).toContain("Charts you follow: USD/JPY 1-hour (MACD fade), XAU/USD 30-minute (MACD fade)");
    expect(en).toContain("(RSI + Parabolic SAR, the GA-style rule, Q-Trend, ULTRA, MACD fade, Liquidity sweep + EMA cross, AMD Po3 or EMA cross + return move)");
    expect(en).not.toContain("MACD ride");
  });
});

describe("v43 the price in, the signal and its row (spec 2.3 and 3.4)", () => {
  const q = (bidClose: number, askClose: number): QuoteCandle => ({
    datetime: iso(times[I_SELL]),
    bid: { datetime: iso(times[I_SELL]), open: 150, high: 150.4, low: 149.8, close: bidClose },
    ask: { datetime: iso(times[I_SELL]), open: 150.01, high: 150.41, low: 149.81, close: askClose },
  });

  // (moved from the v9 ride's tests, deleted with the ride: ridePaidAt stays)
  it("a BUY pays the ask close and a SELL the bid close, GMO's own, as given (not rounded)", () => {
    const quote = q(150.118, 150.128);
    expect(ridePaidAt("BUY", quote)).toBe(150.128);
    expect(ridePaidAt("SELL", quote)).toBe(150.118);
    // more digits than the chart draws stay as they are
    const raw = q(150.1184, 150.1287);
    expect(ridePaidAt("BUY", raw)).toBe(150.1287);
    expect(ridePaidAt("SELL", raw)).toBe(150.1184);
  });

  it("the signal on each pair's own chart: the bar's open and close (the open plus the chart's bar), its close as drawn, the price in, the line and the pane's edges, no stop, no target, the interval; its row under the chart's id (v49: v15 on every chart, the 100% tag; up to v48: v13 on '5min', v12 on '15min', gold's v11 on '1h' and v14 on '30min'; v51: every pair on '1h', under gold's '1h' id)", () => {
    const e = entryAt(I_SELL)!;
    const price = bid(closes[I_SELL]);
    // (v46: EUR/JPY on '15min'; v49: both under v15; v51: both on '1h', under the '1h' id, as AUD/JPY and EUR/USD
    // below)
    for (const [pair, iv, id] of [["USD/JPY", "1h", N1H], ["EUR/JPY", "1h", N1H]] as const) {
      expect(MACDH_INTERVAL_OF[pair]).toBe(iv);
      const t = TIMES_OF[iv][I_SELL];
      const sig = fadeSignal("macdx", pair, iv, e, { openMs: t, closeMs: t + STEP_OF[iv], close: closes[I_SELL], price });
      expect(sig).toEqual({
        rule: "macdx",
        pair,
        interval: iv,
        side: "SELL",
        strong: false,
        barTime: iso(t),
        closedAt: iso(t + STEP_OF[iv]),
        close: closes[I_SELL],
        line: null,
        eps: null,
        rsi: null,
        rsiPrev: null,
        sl: null,
        tps: null,
        fade: { zside: "top", m: e.z.m, top: e.z.top, bottom: e.z.bottom, share0: e.share0, price },
      });
      // its row: the bar's open and close, the price in as the entry (not the mid), no stop, no target, the chart's id
      expect(signalRow(sig)).toEqual({ bar_time: iso(t), closed_at: iso(t + STEP_OF[iv]), side: "SELL", entry: price, stop: null, target: null, rule: id });
      expect(signalRow(sig).entry).not.toBe(closes[I_SELL]);
      expect(signalRuleId(sig)).toBe(id);
      // the run's record writes it "macdx:SELL"
      expect(rideSignalTag(sig)).toBe("macdx:SELL");
    }
    expect(e.share0).toBe(e.z.m / e.z.top);
    expect(e.z.m >= FADE_SHARE * e.z.top).toBe(true);
    // v49: FADE_SHARE 1, the line the top itself
    expect(e.z.m).toBe(e.z.top);
    // a chart with no version has no id (signalRuleId throws); v49: every chart's id v15 (gold's '30min' one, the '1h'
    // and '15min' ones). v50: gold's signal on its '1h' chart again, under the '1h' one; the '30min' one still built.
    // v54: gold's signal on its '30min' chart again, under the '30min' one (v49's); the '1h' one the five pairs'
    expect(() => signalRuleId({ rule: "macdx", interval: "4h" })).toThrow(/no version/);
    expect(goldSig(G_SELL).interval).toBe("30min");
    expect(signalRuleId(goldSig(G_SELL))).toBe(N30);
    expect(signalRow(goldSig(G_SELL))).toMatchObject({ entry: gcloses[G_SELL], stop: null, target: null, rule: N30 });
    expect(signalRow(goldSig(G_SELL))).toMatchObject({ bar_time: iso(ttimes[G_SELL]), closed_at: iso(ttimes[G_SELL] + T30) });
    expect(signalRuleId({ rule: "macdx", interval: "1h" })).toBe(N1H);
    expect(signalRuleId({ rule: "macdx", interval: "15min" })).toBe(N15);
    // (v51: the '5min' id still built, for the pairs' rows of v49 and v50)
    expect(signalRuleId({ rule: "macdx", interval: "5min" })).toBe(N5);
    const b = entryAt(I_BUY)!;
    const buy = fadeSignal("macdx", "USD/JPY", "1h", b, { openMs: htimes[I_BUY], closeMs: htimes[I_BUY] + H, close: closes[I_BUY], price: ask(closes[I_BUY]) });
    expect(buy).toMatchObject({ side: "BUY", fade: { zside: "bottom", price: ask(closes[I_BUY]) } });
    expect(signalRow(buy)).toMatchObject({ side: "BUY", entry: ask(closes[I_BUY]), stop: null, target: null, rule: N1H });
    expect(signalRow(buy)).toMatchObject({ bar_time: iso(htimes[I_BUY]), closed_at: iso(htimes[I_BUY] + H) });
    expect(rideSignalTag(buy)).toBe("macdx:BUY");
    // (v51 to v53: a pair's row and gold's shared the id, the row's pair telling them apart, as gold's rows of v50 to v53
    // and a pair's do under N1H; v54: gold's rows under N30 again, the pairs' under N1H)
    expect(signalRow(buy).rule).toBe(signalRow(goldSig1h(G_BUY)).rule);
    expect(signalRow(goldSig(G_BUY)).rule).toBe(N30);
    expect(signalRow(buy).rule).not.toBe(signalRow(goldSig(G_BUY)).rule);
  });

  it("a rule that is no fade keeps its row as it was (the stop, the first target, its own id)", () => {
    const e = entryAt(I_SELL)!;
    const sig = fadeSignal("macdx", "USD/JPY", "1h", e, { openMs: htimes[I_SELL], closeMs: htimes[I_SELL] + H, close: closes[I_SELL], price: 1 });
    const ultra: IndicatorSignal = { ...sig, rule: "ultra", fade: undefined, sl: 150.5, tps: [149.9, 149.8, 149.7] };
    expect(signalRow(ultra)).toEqual({ bar_time: sig.barTime, closed_at: sig.closedAt, side: "SELL", entry: closes[I_SELL], stop: 150.5, target: 149.9, rule: ULTRA_RULE_ID });
    expect(rideSignalTag(ultra)).toBe("ultra:SELL");
  });
});

// The signals the mails are written for, each on its pair's own chart: a pair's at the bid (SELL) or ask (BUY) close,
// gold's at its close (1 hour; v48: 30 minutes; v50: 1 hour again; v54: 30 minutes again, GOLD_IV)
const pairSig = (i: number, pair = "USD/JPY") => {
  const e = entryAt(i)!;
  const iv = MACDH_INTERVAL_OF[pair];
  const t = TIMES_OF[iv][i];
  return fadeSignal("macdx", pair, iv, e, { openMs: t, closeMs: t + STEP_OF[iv], close: closes[i], price: e.side === "BUY" ? ask(closes[i]) : bid(closes[i]) });
};
const goldSig = (i: number) => {
  const e = gEntryAt(i)!;
  return fadeSignal("macdx", "XAU/USD", GOLD_IV, e, { openMs: gtimes[i], closeMs: gtimes[i] + GSTEP, close: gcloses[i], price: gcloses[i] });
};
// v54: gold's on its 1-hour chart (v50 to v53's), its close the price; `openMs` another open for a grid of its own (the
// full-hour scenarios below). No chart's in force (renderFadeMail refuses it); kept for the checks that it is neither
// written nor mailed
const goldSig1h = (i: number, openMs = gtimes1h[i]) => {
  const e = gEntryAt(i)!;
  return fadeSignal("macdx", "XAU/USD", GOLD_IV1H, e, { openMs, closeMs: openMs + GSTEP1H, close: gcloses[i], price: gcloses[i] });
};
// v52: gold's on its 15-minute chart (the same closes by index on the 15-minute grid), its close the price; `openMs`
// another open for a grid of its own (the full-hour scenario below). v53: no chart's in force (renderFadeMail refuses
// it); kept for the checks that it is neither written nor mailed
const goldSig15 = (i: number, openMs = gtimes15[i]) => {
  const e = gEntryAt(i)!;
  return fadeSignal("macdx", "XAU/USD", GOLD_IV15, e, { openMs, closeMs: openMs + GSTEP15, close: gcloses[i], price: gcloses[i] });
};
// a number as the mails write the MACD line and the edges (the minus the chart's, U+2212)
const num = (v: number, d: number) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(d)}`;

// Each variant written out here from the spec's words (research/macdfade15min-prod-spec.md 4.2, 4.3; gold's v40's,
// research/macdfade1h-prod-spec.md 4.3), the numbers filled in. v43: a pair's mail on its 5-minute chart (v41's
// 15-minute mail with items 8, 9 and 10 rewritten: the 5-minute reads, not measured on 5-minute bars, the 5-minute
// pane), gold's on its 1-hour chart word for word as before. v48: gold's on its 30-minute chart, v40's with item 8's
// window (1 to 20 minutes, freshFor("30min")), item 10's chart and the bars' sentence its own (Twelve Data's 30-minute
// series; the chart's 30-minute gold made of its 15-minute bars, the same bars expected, not checked). v50: gold's on
// its 1-hour chart again, v40's words (at v49's 100%): item 8's window 1 to 30 minutes, item 10's 1-hour chart, v40's
// bars' sentence. v51: a pair's mail on its 1-hour chart (v49's pair mail with item 8 the 1-hour reads, right after the
// close and 3 and 5 minutes after, as v40 to v42's 1-hour pairs' mails said, and item 10 the 1-hour pane, 120 × 60
// minutes = 120 hours); no pair's mail on the 5-minute or 15-minute chart (their items 8 and 10 kept below, to show that
// no mail carries them). v54: gold's on its 30-minute chart again, v48's words at v49's 100% (item 8's window 1 to 20
// minutes, item 10's 30-minute chart, v48's bars' sentence); its 1-hour words of v50 to v53 kept below, to show that no
// mail carries them
const TF_JA: Record<string, string> = { "5min": "5分足", "15min": "15分足", "30min": "30分足", "1h": "1時間足" };
const TF_EN: Record<string, string> = { "5min": "5-minute", "15min": "15-minute", "30min": "30-minute", "1h": "1-hour" };
// (v51: every pair's and gold's chart '1h', the default; v43 to v50's '5min')
const subjectJa = (pairJa: string, side: "SELL" | "BUY", iv = "1h") =>
  side === "SELL"
    ? `【Sextant】${pairJa} ${TF_JA[iv]} 売り（SELL）: 青い線が上の端の100%で確定（MACD の逆張り）`
    : `【Sextant】${pairJa} ${TF_JA[iv]} 買い（BUY）: 青い線が下の端の100%で確定（MACD の逆張り）`;
const subjectEn = (pair: string, side: "SELL" | "BUY", iv = "1h") =>
  side === "SELL"
    ? `[Sextant] ${pair} ${TF_EN[iv]} SELL: the MACD line closed at 100% of the top (MACD fade)`
    : `[Sextant] ${pair} ${TF_EN[iv]} BUY: the MACD line closed at 100% of the bottom (MACD fade)`;
const ITEM6_JA = "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。";
const ITEM7_JA = "メールはこの1通だけです。このあと、この合図について知らせは送りません。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。";
// item 8: the pairs' on 5 minutes (v43: the words of v41's 15-minute item, GMO's 5-minute reads at 0, 1 and 3 minutes
// after the close, gmoIntervalsDue; v43 to v50's, and EUR/JPY's 15-minute mail's v46 to v50; no mail's from v51) and
// gold's (v40's; v48: 1 to 20 minutes, where v40's said 30; v50: 30 again; v54: 20 again, ITEM8_GOLD_JA below)
const ITEM8_PAIR5_JA = "このメールは、足の確定の直後・1分後・3分後の読み込みで判定して送ります（実際に何分で届くかは測っていません）。";
// v51: the pairs' on 1 hour (GMO's 1-hour reads right after the close and 3 and 5 minutes after, gmoIntervalsDue; v40 to
// v42's words for the pairs then on '1h')
const ITEM8_PAIR1H_JA = "このメールは、足の確定の直後・3分後・5分後の読み込みで判定して送ります（実際に何分で届くかは測っていません）。";
// v54: gold's on its 30-minute chart (v48 and v49's words: 1 to 20 minutes, freshFor("30min"), shorter than the bar)
const ITEM8_GOLD_JA = "このメールは、足の確定の1分後から20分後までの間に判定して送ります（実際に何分で届くかは測っていません）。";
// gold's on its 1-hour chart (v40 to v47's, and v50 to v53's: 1 to 30 minutes). v54: no mail's, kept to show that no
// mail carries it
const ITEM8_GOLD1H_JA = "このメールは、足の確定の1分後から30分後までの間に判定して送ります（実際に何分で届くかは測っていません）。";
// v52: gold's on its 15-minute chart: 1 to 15 minutes (twelveCloseDue looks at the newest close only: the next close
// comes before freshFor("15min"), 20 minutes). v53: no mail's (gold's 15-minute chart cancelled), kept to show that
// no mail carries it
const ITEM8_GOLD15_JA = "このメールは、足の確定の1分後から15分後までの間に判定して送ります（実際に何分で届くかは測っていません）。";
const ITEM8_BOTH_JA = "届いた時の値段は、上の終値と違うことがあります（その差は測っていません）。週末の止まっている時間（日本時間 土曜6:00〜月曜7:00）に確定した足は判定しません。";
// item 9 (v49): a pair's, every pair's (EUR/JPY's 15-minute mail included; the measured module's FADE_NOT_MEASURED,
// written out here: the 100% rule not measured, the notes' numbers the earlier 96% rule's) and gold's (v40's with the
// same two facts)
const PAIR9_JA = "この決まり（100%）は、まだ測っていません（数字はありません）。アプリの設定の注にある数字は、前の96%の決まりを15分足と1時間足で測ったもので、この決まりの数字ではありません。";
const GOLD9_JA = "金では測っていません（足は Twelve Data のもので、売値・買値の別はありません）。この決まり（100%）は、ほかのペアでもまだ測っていません。アプリの設定の注にある数字は、前の96%の決まりを5ペアで測ったもので、この決まりの数字ではありません。";
// item 10: the pairs' on 5 minutes (v43: judging the email on 5-minute bars the owner's choice; the pane the newest 120
// 5-minute bars, 10 hours, as a fact, not as the owner's choice; no mail's from v51) and gold's (v40's)
const ITEM10_5_JA = "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・メールを5分足で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は5分足の新しい120本（120本 × 5分 = 10時間）で、アプリの5分足のチャートの枠と同じです。";
// v46: EUR/JPY's on 15 minutes (the 5-minute item with the 15-minute chart: 120 × 15 minutes = 30 hours; no mail's from
// v51)
const ITEM10_15_JA = "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・メールを15分足で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は15分足の新しい120本（120本 × 15分 = 30時間）で、アプリの15分足のチャートの枠と同じです。";
// v51: the pairs' on 1 hour (the 5-minute item with the 1-hour chart: 120 × 60 minutes = 120 hours; not gold's words,
// ITEM10_1H below)
const ITEM10_P1H_JA = "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・メールを1時間足で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は1時間足の新しい120本（120本 × 60分 = 120時間）で、アプリの1時間足のチャートの枠と同じです。";
// gold's (v40's on its 1-hour chart; v48: the same words on its 30-minute chart; v50: on its 1-hour chart again; v54: no
// mail's, kept to show that no mail carries it)
const ITEM10_1H_JA = "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・メールを1時間足で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい120本）は、アプリの1時間足のチャートの枠と同じです。";
// v54: gold's on its 30-minute chart (v48 and v49's words: v40's with the 30-minute chart)
const ITEM10_30_JA = "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・メールを30分足で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい120本）は、アプリの30分足のチャートの枠と同じです。";
// v52: gold's on its 15-minute chart (v40's words with the 15-minute chart; the pane's claim not checked again for gold,
// as on '1h'). v53: no mail's, kept as ITEM8_GOLD15_JA
const ITEM10_G15_JA = "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・メールを15分足で判定すること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい120本）は、アプリの15分足のチャートの枠と同じです。";
const sourcePairJa = (iv: string) => `足は GMOコインの公開レート（買値と売値の中間）で、アプリのチャートと同じです。上の値段は、同じ${TF_JA[iv]}の売値・買値の終値です。`;
// gold's bars (v40's; v48: its 30-minute bars Twelve Data's own series, not the chart's; v50: v40's again; v54: v48's
// again, on its 30-minute chart: the app's 30-minute gold chart is still made of the stored 15-minute bars, two to a bar,
// live-chart/logic.ts TWELVE_BUILT, held in the test below)
const SOURCE_GOLD_JA = "足は Twelve Data の30分足です（金は GMOコインにないため）。アプリの金の30分足のチャートは、Twelve Data の15分足2本ずつから作っています。同じ足になるはずですが、確かめていません。";
// (v40 to v47's and v50 to v53's, gold's 1-hour mail's: no mail's from v54)
const SOURCE_GOLD1H_JA = "足は Twelve Data のもの（金は GMOコインにないため）で、アプリのチャートと同じです。";
const STOP_JA = "この通知を止めるには、アプリの「設定」→「メール通知」の「MACD の逆張り」（画面が新しくなる前は「MACD の流れ」）でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。";
const ITEM6_EN = "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop.";
const ITEM7_EN = "This is the only email: nothing more is sent about this signal. A later signal on the same chart and side is sent too, whatever came before it.";
const ITEM8_PAIR5_EN = "This email is judged and sent at the reads right after the bar closes and 1 and 3 minutes after (how long it takes to arrive has not been measured).";
const ITEM8_PAIR1H_EN = "This email is judged and sent at the reads right after the bar closes and 3 and 5 minutes after (how long it takes to arrive has not been measured).";
const ITEM8_GOLD_EN = "This email is judged and sent between 1 and 20 minutes after the bar closes (how long it takes to arrive has not been measured).";
const ITEM8_GOLD1H_EN = "This email is judged and sent between 1 and 30 minutes after the bar closes (how long it takes to arrive has not been measured).";
const ITEM8_GOLD15_EN = "This email is judged and sent between 1 and 15 minutes after the bar closes (how long it takes to arrive has not been measured).";
const ITEM8_BOTH_EN = "The price when it arrives may differ from the close above (the difference has not been measured). Bars that close in the weekend pause (Friday 21:00 to Sunday 22:00 UTC) are not judged.";
const PAIR9_EN = "This rule (100%) has not been measured (there are no numbers for it). The numbers in the app's settings notes were measured on the earlier 96% rule, on 15-minute and 1-hour bars; they are not this rule's numbers.";
const GOLD9_EN = "Not measured on gold (its bars are Twelve Data's, with no separate bid and ask). This rule (100%) has not been measured on any pair either; the numbers in the app's settings notes were measured on the earlier 96% rule on the five pairs, and are not this rule's numbers.";
const ITEM10_5_EN = "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging the email on 5-minute bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 5-minute chart (120 × 5 minutes = 10 hours), the same as the app's 5-minute chart's pane.";
const ITEM10_15_EN = "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging the email on 15-minute bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 15-minute chart (120 × 15 minutes = 30 hours), the same as the app's 15-minute chart's pane.";
const ITEM10_P1H_EN = "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging the email on 1-hour bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 1-hour chart (120 × 60 minutes = 120 hours), the same as the app's 1-hour chart's pane.";
const ITEM10_1H_EN = "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging the email on 1-hour bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest 120 bars) is the same as the app's 1-hour chart's.";
const ITEM10_30_EN = "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging the email on 30-minute bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest 120 bars) is the same as the app's 30-minute chart's.";
const ITEM10_G15_EN = "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging the email on 15-minute bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest 120 bars) is the same as the app's 15-minute chart's.";
const sourcePairEn = (iv: string) => `The bars are the mid of GMO Coin's public bid and ask, as the app's chart draws them; the price above is the same ${TF_EN[iv]} bar's bid or ask close.`;
// (v48's; v50: v40's again, SOURCE_GOLD1H_EN; v54: v48's again)
const SOURCE_GOLD_EN = "The bars are Twelve Data's 30-minute bars (GMO Coin does not carry XAU/USD). The app's 30-minute gold chart is made of Twelve Data's 15-minute bars, two to a bar: they should be the same bars, but that has not been checked.";
const SOURCE_GOLD1H_EN = "The bars are Twelve Data's (GMO Coin does not carry XAU/USD), as the app's chart draws them.";
const STOP_EN = "To stop these emails, open Settings → Email alerts in the app and untick the chart under MACD fade (MACD ride until the screen is updated).\nThis is reference information, not investment advice. Every trading decision is your own.";

// v49: no mail carries a measured paragraph (every pair's item 9 is the not-measured sentence); the paragraphs below are
// written out as the module builds them now (v49's 〔mailedOn〕 and entry sentence: the earlier 96% rule's numbers).
// The measured paragraphs as the owner read them in v41 and v42's mails, written out: a USD/JPY mail's (the 15-minute
// run 44535888012) and an EUR/JPY mail's (the 1-hour run 44555599946), with v46's 〔mailedOn〕 (USD/JPY, AUD/JPY,
// EUR/USD and AUD/USD's emails judged on 5-minute bars, EUR/JPY's on 15-minute bars, every number measured on the run's
// own bars; v43 to v45's said all five pairs on 5-minute bars). Each equals section 4.5's text of its chart filled with
// its run's values (src/test/macd-fade.test.ts holds the module's paragraphs to the spec file's text and the ledger
// copies, word for word). v43: no mail carries them (a pair's 5-minute mail says it is not measured there); they are held
// here so that the 5-minute pairs' mails can be shown to hold none of them (v46: EUR/JPY's 15-minute mail carries its
// own pair's paragraph of the 15-minute run). v51: with v51's 〔mailedOn〕 (the measured module's FADE_MAILED_TF_OF:
// all five pairs' emails judged on 1-hour bars; the 15-minute run's numbers measured on 15-minute bars, not on 1-hour
// bars; the 1-hour run's on 1-hour bars, at the earlier 96% rule), still in no mail: the pairs' 1-hour mails are shown
// below to hold none of them, the 1-hour run's included (its numbers are the 96% rule's, not the 100% rule's)
const MEASURED_USDJPY_JA =
  "測った数字（5ペア、2024年1月1日 0:00（UTC）以後、2026年11月10日 21:00（UTC）より前に確定した15分足、スプレッド込み、docs §8.156）。" +
  "この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、青い線が端の100%に届いた足で判定しています。" +
  "この段落の数字は、どのペアの分も、すべて前の96%の決まりを15分足で測ったもので、1時間足で測ったものではありません。100%の決まりは、まだ測っていません。" +
  "過去の GMO の足を読み直して測ったもので、メールの読み込みが失敗した時などは入っていません（その回数は測っていません）。" +
  "前の96%の決まりで足の終値で入り、+10 pips で利確・損切りなしで持ったとして測りました（オーナーの持ち方です。" +
  "メールには利確の値段を書いていません）: 合図は6,006回、うち5,926回が+10 pips に届きました。" +
  "80回は2026年11月10日 21:00（UTC）の時点でまだ届いておらず、その含み損益は合わせて-44,784.5 pips（マイナスが損）、いちばん悪いもので-1,913.4 pips、いちばん長いもので約666日持ったままでした（その後は追っていません）。" +
  "1回あたり平均+2.41 pips（届いていないものは、その時の含み損益で数えました）。" +
  "途中の含み損は中央値11.9 pips、最大2,975.8 pips。" +
  "+10 pips に届くまでの時間は中央値約2時間、10回に1回は約4日より長く、いちばん長いもので約545日でした。" +
  "足の終値で入るので指値ではなく、入らなかった注文はありません（週末の止まっている時間に確定した足のもの〈下〉を除き、この決まりの合図は、そのペアのメールをこの時間足で判定するかどうかに関わらず、すべて入ったとして数えました）。" +
  "損切りをしないので、+10 pips に届く割合は作りの上で高く出ます。" +
  "同じ合図で逆向き（上で買い・下で売り）に入ると1回あたり+3.19 pips、合図なしで5ペアの15分足ごとの最初の1分に（週末の止まっている時間に確定した足を除く。" +
  "買いと売りを1回ずつ）入ると+3.32 pips でした（合図なしは、同じ持ち方〈+10 pips で利確・損切りなし〉ですが、足の終値ではなく15分足の最初の1分に入ったもので、同じ入りではありません）。" +
  "合図なしとの差（この決まり − 合図なし）は1回あたり-0.91 pips で、合図なしで入った時より低くありました。" +
  "値動きに傾きのない作り物の値段10本で同じように測った差は-0.80〜+2.24 pips で、この差はその幅より下（合図なしより悪い側）でした。" +
  "逆向きとの差は-0.78 pips で、10本の幅（-2.25〜+5.70 pips）の中でした（偶然で出る幅の中なので、逆向きより良いとも悪いとも言えません）。" +
  "10本の幅の外には偶然だけでも11回に約2回は出るので、幅の外に出たことも確かめ〈検定〉ではありません（作り物の値段は GMO のものではありません）。" +
  "ドル/円だけでは平均+2.67 pips（合図なしでは+5.69 pips）です。" +
  "ペアごとの合図なしとの差は、偶然で出る差より大きいとは示せていません（値動きに傾きのない作り物の値段10本の幅の外には、偶然だけでも11回に約2回は出ます）。" +
  "平均がマイナスだったペア: 豪ドル/円（-0.82 pips）。" +
  "ほかに3回、週末の止まっている時間に確定した足に合図がありましたが、その足はどのペアのメールでも判定しないので、上の数字に入れていません。";
const MEASURED_USDJPY_EN = [
  "Measured (five pairs, 15-minute bars that closed from 1 January 2024, 00:00 UTC up to, not including, 10 November 2026, 21:00 UTC, spread paid, docs §8.156).",
  "The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each at the close where the MACD line reaches 100% of the pane's edge.",
  "Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 15-minute bars, not on 1-hour bars.",
  "The 100% rule has not been measured yet.",
  "The measurement re-reads GMO's past bars; times this email's reads failed and the like are not in it (how often: not measured).",
  "Entered by the earlier 96% rule at the bar's close and held with a take profit of +10 pips and no stop (the owner's way of holding; this email states no take-profit price): 6,006 signals, of which 5,926 reached +10 pips.",
  "80 had not reached it by 10 November 2026, 21:00 UTC; their unrealised result was -44,784.5 pips in all (a minus is a loss), the worst -1,913.4 pips, the longest held about 666 days (not followed after that).",
  "The mean was +2.41 pips a trade (those not reached counted at their unrealised result then).",
  "The largest loss on the way: median 11.9 pips, largest 2,975.8 pips.",
  "Time to +10 pips: median about 2 hours, longer than about 4 days one time in ten, longest about 545 days.",
  "The entry is at the bar's close, not a limit order, so no order went unfilled (every signal of this rule, but those on bars that closed in the weekend pause (below), is counted as entered, whether or not that pair's email is judged on this timeframe).",
  "With no stop, the share reaching +10 pips comes out high by construction.",
  "Entering the other way on the same signals (a BUY at the top, a SELL at the bottom) gave +3.19 pips a trade, and entering with no signal at the first minute of every 15-minute bar of the five pairs (bars that closed in the weekend pause left out; a BUY and a SELL) gave +3.32 pips (held the same way, +10 pips and no stop, but entered at the 15-minute bar's first minute, not at its close, so not the same entry).",
  "The difference from no signal (this rule less no signal) was -0.91 pips a trade: lower than entering with no signal.",
  "The same difference measured on ten made-up price walks with no trend ranged from -0.80 to +2.24 pips, and this one was below that range (on the side of doing worse than no signal).",
  "The difference from the other way was -0.78 pips, within the walks' range (-2.25 to +5.70 pips; a range chance alone gives, so it is not shown to do better or worse than the other way).",
  "Chance alone puts a gap outside ten walks' range about 2 times in 11, so being outside it is not a test either (the walks' prices are not GMO's).",
  "On USD/JPY alone the mean was +2.67 pips (with no signal, +5.69 pips).",
  "Each pair's difference from no signal has not been shown to be larger than chance gives (chance alone puts a gap outside the range of ten made-up price walks with no trend about 2 times in 11).",
  "Pairs whose mean was below zero: AUD/JPY (-0.82 pips).",
  "Besides these, 3 signals fell on bars that closed in the weekend pause; no pair's email judges those bars, so they are not in the numbers above.",
].join(" ");
const MEASURED_EURJPY_JA =
  "測った数字（5ペア、2024年1月1日 0:00（UTC）以後、2026年11月10日 21:00（UTC）より前に確定した1時間足、スプレッド込み、docs §8.156）。" +
  "この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、青い線が端の100%に届いた足で判定しています。" +
  "この段落の数字は、どのペアの分も、すべて前の96%の決まりを1時間足で測ったものです。100%の決まりは、まだ測っていません。" +
  "過去の GMO の足を読み直して測ったもので、メールの読み込みが失敗した時などは入っていません（その回数は測っていません）。" +
  "前の96%の決まりで足の終値で入り、+10 pips で利確・損切りなしで持ったとして測りました（オーナーの持ち方です。" +
  "メールには利確の値段を書いていません）: 合図は1,490回、うち1,468回が+10 pips に届きました。" +
  "22回は2026年11月10日 21:00（UTC）の時点でまだ届いておらず、その含み損益は合わせて-9,820.9 pips（マイナスが損）、いちばん悪いもので-1,733.2 pips、いちばん長いもので約617日持ったままでした（その後は追っていません）。" +
  "1回あたり平均+3.26 pips（届いていないものは、その時の含み損益で数えました）。" +
  "途中の含み損は中央値10.7 pips、最大2,243.6 pips。" +
  "+10 pips に届くまでの時間は中央値約2時間、10回に1回は約3日より長く、いちばん長いもので約477日でした。" +
  "足の終値で入るので指値ではなく、入らなかった注文はありません（週末の止まっている時間に確定した足のもの〈下〉を除き、この決まりの合図は、そのペアのメールをこの時間足で判定するかどうかに関わらず、すべて入ったとして数えました）。" +
  "損切りをしないので、+10 pips に届く割合は作りの上で高く出ます。" +
  "同じ合図で逆向き（上で買い・下で売り）に入ると1回あたり-2.08 pips、合図なしで5ペアの1時間足ごとの最初の1分に（週末の止まっている時間に確定した足を除く。" +
  "買いと売りを1回ずつ）入ると+3.21 pips でした（合図なしは、同じ持ち方〈+10 pips で利確・損切りなし〉ですが、足の終値ではなく1時間足の最初の1分に入ったもので、同じ入りではありません）。" +
  "合図なしとの差も、逆向きとの差も、値動きに傾きのない作り物の値段10本で同じように測った差の幅の中でした（偶然で出る幅の中なので、どちらより良いとも言えません。" +
  "作り物の値段は GMO のものではなく、10本で分かるのは幅だけで、確かめ〈検定〉ではありません）。" +
  "ユーロ/円だけでは平均+4.30 pips（合図なしでは+3.28 pips）です。" +
  "ペアごとの合図なしとの差は、偶然で出る差より大きいとは示せていません（値動きに傾きのない作り物の値段10本の幅の外には、偶然だけでも11回に約2回は出ます）。" +
  "平均がマイナスだったペア: ドル/円（-0.26 pips）。" +
  "ほかに11回、週末の止まっている時間に確定した足に合図がありましたが、その足はどのペアのメールでも判定しないので、上の数字に入れていません。";
const MEASURED_EURJPY_EN = [
  "Measured (five pairs, 1-hour bars that closed from 1 January 2024, 00:00 UTC up to, not including, 10 November 2026, 21:00 UTC, spread paid, docs §8.156).",
  "The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each at the close where the MACD line reaches 100% of the pane's edge.",
  "Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 1-hour bars.",
  "The 100% rule has not been measured yet.",
  "The measurement re-reads GMO's past bars; times this email's reads failed and the like are not in it (how often: not measured).",
  "Entered by the earlier 96% rule at the bar's close and held with a take profit of +10 pips and no stop (the owner's way of holding; this email states no take-profit price): 1,490 signals, of which 1,468 reached +10 pips.",
  "22 had not reached it by 10 November 2026, 21:00 UTC; their unrealised result was -9,820.9 pips in all (a minus is a loss), the worst -1,733.2 pips, the longest held about 617 days (not followed after that).",
  "The mean was +3.26 pips a trade (those not reached counted at their unrealised result then).",
  "The largest loss on the way: median 10.7 pips, largest 2,243.6 pips.",
  "Time to +10 pips: median about 2 hours, longer than about 3 days one time in ten, longest about 477 days.",
  "The entry is at the bar's close, not a limit order, so no order went unfilled (every signal of this rule, but those on bars that closed in the weekend pause (below), is counted as entered, whether or not that pair's email is judged on this timeframe).",
  "With no stop, the share reaching +10 pips comes out high by construction.",
  "Entering the other way on the same signals (a BUY at the top, a SELL at the bottom) gave -2.08 pips a trade, and entering with no signal at the first minute of every 1-hour bar of the five pairs (bars that closed in the weekend pause left out; a BUY and a SELL) gave +3.21 pips (held the same way, +10 pips and no stop, but entered at the 1-hour bar's first minute, not at its close, so not the same entry).",
  "The differences from no signal and from the other way were both within the range of the same differences measured on ten made-up price walks with no trend (a range chance alone gives, so it is not shown to do better than either; the walks' prices are not GMO's, and ten walks give a range, not a test).",
  "On EUR/JPY alone the mean was +4.30 pips (with no signal, +3.28 pips).",
  "Each pair's difference from no signal has not been shown to be larger than chance gives (chance alone puts a gap outside the range of ten made-up price walks with no trend about 2 times in 11).",
  "Pairs whose mean was below zero: USD/JPY (-0.26 pips).",
  "Besides these, 11 signals fell on bars that closed in the weekend pause; no pair's email judges those bars, so they are not in the numbers above.",
].join(" ");

// a mail as the spec words it, on the signal's own chart (its interval: '5min' for a pair, '1h' for gold; v48: '30min';
// v51: '1h' for every pair too, items 8 and 10 the 1-hour chart's; the 5- and 15-minute pair items kept as v43 to v50's
// words, which renderFadeMail no longer writes, as it refuses a pair off '1h'; v52: gold's '15min' too, its own items 8
// and 10; v54: gold's '30min', its own items 8, 10 and 11, its '1h' and '15min' words kept, which renderFadeMail no
// longer writes)
const item8Ja = (gold: boolean, iv: string) =>
  gold ? (iv === "30min" ? ITEM8_GOLD_JA : iv === "15min" ? ITEM8_GOLD15_JA : ITEM8_GOLD1H_JA) : iv === "1h" ? ITEM8_PAIR1H_JA : ITEM8_PAIR5_JA;
const item8En = (gold: boolean, iv: string) =>
  gold ? (iv === "30min" ? ITEM8_GOLD_EN : iv === "15min" ? ITEM8_GOLD15_EN : ITEM8_GOLD1H_EN) : iv === "1h" ? ITEM8_PAIR1H_EN : ITEM8_PAIR5_EN;
const item10Ja = (gold: boolean, iv: string) =>
  gold ? (iv === "30min" ? ITEM10_30_JA : iv === "15min" ? ITEM10_G15_JA : ITEM10_1H_JA) : iv === "1h" ? ITEM10_P1H_JA : iv === "15min" ? ITEM10_15_JA : ITEM10_5_JA;
const item10En = (gold: boolean, iv: string) =>
  gold ? (iv === "30min" ? ITEM10_30_EN : iv === "15min" ? ITEM10_G15_EN : ITEM10_1H_EN) : iv === "1h" ? ITEM10_P1H_EN : iv === "15min" ? ITEM10_15_EN : ITEM10_5_EN;
const sourceGoldJa = (iv: string) => (iv === "30min" ? SOURCE_GOLD_JA : SOURCE_GOLD1H_JA);
const sourceGoldEn = (iv: string) => (iv === "30min" ? SOURCE_GOLD_EN : SOURCE_GOLD1H_EN);
const textJa = (s: IndicatorSignal, pairJa: string, d: number, md: number) => {
  const f = s.fade!;
  const sell = s.side === "SELL";
  const close = Date.parse(s.closedAt);
  const gold = s.pair === "XAU/USD";
  const iv = s.interval;
  const tf = TF_JA[iv];
  return [
    `${pairJa}の${tf}で、MACD の逆張りの${sell ? "売り（SELL）" : "買い（BUY）"}の合図が出ました。`,
    [
      `判定した足: ${jst(close)}（日本時間）に確定した${tf}`,
      sell
        ? `この足の終わりで、青い線（MACD）が、新しい120本（${tf}）の MACD の枠の上の端（青い線・オレンジの線・棒の一番高い所）の100%以上（0の線から測って）でした。一つ前の足の終わりでは、100%に届いていませんでした。上の端なので、逆張りの売り（SELL）の合図です。`
        : `この足の終わりで、青い線（MACD）が、新しい120本（${tf}）の MACD の枠の下の端（青い線・オレンジの線・棒の一番低い所）の100%以上（0の線から測って）でした。一つ前の足の終わりでは、100%に届いていませんでした。下の端なので、逆張りの買い（BUY）の合図です。`,
      sell
        ? `MACD = ${num(f.m, md)}、枠の上の端 = ${num(f.top, md)}（その100% = ${num(f.top, md)}）`
        : `MACD = ${num(f.m, md)}、枠の下の端 = ${num(f.bottom, md)}（その100% = ${num(f.bottom, md)}）`,
      gold
        ? `この足の終値: ${f.price.toFixed(d)}（売値・買値の別はありません）`
        : sell
        ? `売値（この足の終値の売値）: ${f.price.toFixed(d)}`
        : `買値（この足の終値の買値）: ${f.price.toFixed(d)}`,
    ].join("\n"),
    ITEM6_JA,
    ITEM7_JA,
    item8Ja(gold, iv) + ITEM8_BOTH_JA,
    // v49: every pair's the not-measured sentence (v46 to v48: EUR/JPY's 15-minute mail the 15-minute run's paragraph)
    gold ? GOLD9_JA : PAIR9_JA,
    item10Ja(gold, iv),
    `${gold ? sourceGoldJa(iv) : sourcePairJa(iv)}注文の前にアプリで最新の状態を確認してください。\n${APP_URL}`,
    STOP_JA,
  ].join("\n\n");
};
const textEn = (s: IndicatorSignal, d: number, md: number) => {
  const f = s.fade!;
  const sell = s.side === "SELL";
  const close = Date.parse(s.closedAt);
  const gold = s.pair === "XAU/USD";
  const iv = s.interval;
  const tf = TF_EN[iv];
  return [
    `A MACD fade ${sell ? "SELL" : "BUY"} signal on ${s.pair}'s ${tf} chart.`,
    [
      `Bar judged: the ${tf} bar that closed at ${utc(close)} UTC (${jst(close)} JST)`,
      sell
        ? `At this bar's close the MACD line (blue) was at 100% or more of the top of the MACD pane of the newest 120 bars (${tf}) (the highest of the blue line, the orange line and the bars), measured from the zero line. At the close of the bar before, it was below 100%. It is the top, so this is a fade SELL signal.`
        : `At this bar's close the MACD line (blue) was at 100% or more of the bottom of the MACD pane of the newest 120 bars (${tf}) (the lowest of the blue line, the orange line and the bars), measured from the zero line. At the close of the bar before, it was below 100%. It is the bottom, so this is a fade BUY signal.`,
      sell
        ? `MACD = ${num(f.m, md)}, the pane's top = ${num(f.top, md)} (100% of it = ${num(f.top, md)})`
        : `MACD = ${num(f.m, md)}, the pane's bottom = ${num(f.bottom, md)} (100% of it = ${num(f.bottom, md)})`,
      gold ? `This bar's close: ${f.price.toFixed(d)} (no separate bid and ask)` : sell ? `Bid at this bar's close: ${f.price.toFixed(d)}` : `Ask at this bar's close: ${f.price.toFixed(d)}`,
    ].join("\n"),
    ITEM6_EN,
    ITEM7_EN,
    `${item8En(gold, iv)} ${ITEM8_BOTH_EN}`,
    gold ? GOLD9_EN : PAIR9_EN,
    item10En(gold, iv),
    `${gold ? sourceGoldEn(iv) : sourcePairEn(iv)} Check the latest state in the app before you place an order:\n${APP_URL}`,
    STOP_EN,
  ].join("\n\n");
};

// research/macdfade96-spec.md 6.1's two patterns: no text says a price will come back (src/test/macd-fade.test.ts
// holds them against that file)
const COME_BACK_JA = /(必ず|いずれ|きっと|そのうち|やがて)[^。]{0,8}戻|戻ってく|戻ってき|戻るはず|戻ります/;
const COME_BACK_EN =
  /\b(always|will|surely|certainly|eventually)\s+(come|comes|go|goes)\s+back\b|\b(always|will|surely|certainly|eventually)\s+(return|returns|recover|recovers)\b|\bcomes?\s+back\s+(eventually|in\s+the\s+end)\b/i;
// 「5分足」 / "5-minute", not as the end of 「15分足」 / "15-minute"
const FIVE_JA = /(?<!1)5分足/;
const FIVE_EN = /(?<!1)5-minute/;

describe("v51 the pairs' 1-hour email and gold's 1-hour email, word for word (spec 4.1 to 4.3; v43's items 8 to 10, v51's on the 1-hour chart; v43 to v50: the pairs' 5-minute email; v54: gold's 30-minute email, v48's at v49's 100%)", () => {
  it("v49: item 9 of every pair's mail is the measured module's not-measured sentence (the 100% rule not measured; the notes' numbers the earlier 96% rule's), written out here; v51: every pair's mail on its 1-hour chart, and no run's paragraph in any of them, the 1-hour run's included (its numbers are the 96% rule's); the runs' paragraphs, mail form, still build, with v51's 〔mailedOn〕", () => {
    expect(FADE_NOT_MEASURED.ja).toBe(PAIR9_JA);
    expect(FADE_NOT_MEASURED.en).toBe(PAIR9_EN);
    expect(fadeMeasuredLine("ja", "USD/JPY", "15min")).toBe(MEASURED_USDJPY_JA);
    expect(fadeMeasuredLine("en", "USD/JPY", "15min")).toBe(MEASURED_USDJPY_EN);
    expect(fadeMeasuredLine("ja", "EUR/JPY", "1h")).toBe(MEASURED_EURJPY_JA);
    expect(fadeMeasuredLine("en", "EUR/JPY", "1h")).toBe(MEASURED_EURJPY_EN);
    for (const pair of ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"]) {
      for (const i of [I_SELL, I_BUY]) {
        const s = pairSig(i, pair);
        expect(s.interval, pair).toBe("1h");
        for (const lang of ["ja", "en"] as const) {
          const t = renderIndicatorMail(s, lang).text;
          expect(t, `${pair} ${lang}`).toContain(`\n\n${FADE_NOT_MEASURED[lang]}\n\n`);
          for (const tf of ["15min", "1h"] as const) expect(t.includes(fadeMeasuredLine(lang, pair, tf)), `${pair} ${lang} ${tf}`).toBe(false);
          // no measured count, mean or number of pips
          expect(t, `${pair} ${lang}`).not.toMatch(/pips|合図は[0-9]|signals, of which|平均|\bmean\b/);
          for (const n of ["6,006", "5,926", "1,490", "1,468", "2.41", "3.26", "8.156", "8.155"]) expect(t, `${pair} ${lang} ${n}`).not.toContain(n);
        }
      }
    }
  });

  it("a pair's SELL in Japanese (USD/JPY, its 1-hour chart; v43 to v50: its 5-minute chart): the bar, the line at 100% of the TOP (v49) with the bar before not, the numbers, the bid close, no take-profit and no stop price, one email, when it is judged (v51: 0, 3 and 5 minutes after the close), not measured, whose choices (judging on 1-hour bars the owner's; the pane 120 1-hour bars, 120 hours), the source, how to stop", () => {
    const s = pairSig(I_SELL);
    expect(s.interval).toBe("1h");
    expect(s.fade!.top).toBeGreaterThan(0.01);
    const mail = renderIndicatorMail(s, "ja");
    expect(mail.subject).toBe(subjectJa("ドル/円", "SELL"));
    expect(mail.subject).toBe("【Sextant】ドル/円 1時間足 売り（SELL）: 青い線が上の端の100%で確定（MACD の逆張り）");
    // v49: the line is the top itself, and the mark (100% of it) the top
    expect(s.fade!.m).toBe(s.fade!.top);
    expect(mail.text).toContain(`MACD = ${num(s.fade!.m, 3)}、枠の上の端 = ${num(s.fade!.top, 3)}（その100% = ${num(s.fade!.top, 3)}）`);
    expect(mail.text).toBe(textJa(s, "ドル/円", 3, 3));
    // the bid close of the bar, not the mid
    expect(mail.text).toContain(`\n売値（この足の終値の売値）: ${bid(closes[I_SELL]).toFixed(3)}\n`);
    // the bar judged, in Japan time: the bar that opened 2026-08-21 05:00 UTC closed 15:00 JST
    expect(mail.text).toContain("判定した足: 2026-08-21 15:00（日本時間）に確定した1時間足\n");
    expect(mail.text).toContain("新しい120本（1時間足）の MACD の枠の上の端");
    expect(mail.text).toContain(`\n\n${ITEM8_PAIR1H_JA}${ITEM8_BOTH_JA}\n\n${PAIR9_JA}\n\n${ITEM10_P1H_JA}\n\n`);
    // v51: nothing of v43 to v50's 5-minute mail (its reads 1 and 3 minutes after, its 10-hour pane)
    for (const no of [ITEM8_PAIR5_JA, ITEM10_5_JA, ITEM10_15_JA, "1分後", "10時間", "30時間"]) expect(mail.text, no).not.toContain(no);
    expect(mail.text).not.toMatch(FIVE_JA);
  });

  it("a pair's BUY in Japanese: the BOTTOM, the ask close, the chart's minus", () => {
    const s = pairSig(I_BUY);
    const mail = renderIndicatorMail(s, "ja");
    expect(mail.subject).toBe(subjectJa("ドル/円", "BUY"));
    expect(mail.text).toBe(textJa(s, "ドル/円", 3, 3));
    expect(s.fade!.m).toBeLessThan(0);
    expect(mail.text).toContain(`\n買値（この足の終値の買値）: ${ask(closes[I_BUY]).toFixed(3)}\n`);
    // below zero the minus is the chart's (U+2212), not toFixed's hyphen
    expect(mail.text).toContain(`MACD = −${(-s.fade!.m).toFixed(3)}、枠の下の端 = −${(-s.fade!.bottom).toFixed(3)}`);
    expect(mail.text).not.toContain("= -");
    // (v51: the 1-hour bar that opened 2026-08-26 00:00 UTC, closed 10:00 JST)
    expect(mail.text).toContain("判定した足: 2026-08-26 10:00（日本時間）に確定した1時間足\n");
  });

  it("a pair's SELL and BUY in English (v51: on its 1-hour chart)", () => {
    for (const i of [I_SELL, I_BUY]) {
      const s = pairSig(i);
      const mail = renderIndicatorMail(s, "en");
      expect(mail.subject).toBe(subjectEn("USD/JPY", s.side));
      expect(mail.text).toBe(textEn(s, 3, 3));
    }
    const sell = renderIndicatorMail(pairSig(I_SELL), "en");
    expect(sell.subject).toBe("[Sextant] USD/JPY 1-hour SELL: the MACD line closed at 100% of the top (MACD fade)");
    expect(sell.text).toContain(`\nBid at this bar's close: ${bid(closes[I_SELL]).toFixed(3)}\n`);
    expect(sell.text).toContain("Bar judged: the 1-hour bar that closed at 2026-08-21 06:00 UTC (2026-08-21 15:00 JST)\n");
    expect(sell.text).toContain(`\n\n${ITEM8_PAIR1H_EN} ${ITEM8_BOTH_EN}\n\n${PAIR9_EN}\n\n${ITEM10_P1H_EN}\n\n`);
    for (const no of [ITEM8_PAIR5_EN, ITEM10_5_EN, ITEM10_15_EN, "1 and 3 minutes", "10 hours", "30 hours"]) expect(sell.text, no).not.toContain(no);
    expect(sell.text).not.toMatch(FIVE_EN);
    expect(renderIndicatorMail(pairSig(I_BUY), "en").text).toContain(`\nAsk at this bar's close: ${ask(closes[I_BUY]).toFixed(3)}\n`);
  });

  it("AUD/JPY (v41 and v42's 1-hour pair; v43 to v50 on 5 minutes) on its 1-hour chart again, ja and en: the same mail as USD/JPY's but for its name; no 5-minute word, and no 15-minute word but in item 9 (where the measured runs are named)", () => {
    for (const i of [I_SELL, I_BUY]) {
      const s = pairSig(i, "AUD/JPY");
      expect(s.interval).toBe("1h");
      const ja = renderIndicatorMail(s, "ja");
      expect(ja.subject).toBe(subjectJa("豪ドル/円", s.side));
      expect(ja.text).toBe(textJa(s, "豪ドル/円", 3, 3));
      const en = renderIndicatorMail(s, "en");
      expect(en.subject).toBe(subjectEn("AUD/JPY", s.side));
      expect(en.text).toBe(textEn(s, 3, 3));
      expect(ja.text.replace(PAIR9_JA, "")).not.toContain("15分足");
      expect(en.text.replace(PAIR9_EN, "")).not.toContain("15-minute");
      expect(ja.text).not.toMatch(FIVE_JA);
      expect(en.text).not.toMatch(FIVE_EN);
      expect(ja.text.replace(PAIR9_JA, "")).toContain("1時間足");
      expect(en.text.replace(PAIR9_EN, "")).toContain("1-hour");
    }
    const s = pairSig(I_SELL, "AUD/JPY");
    expect(renderIndicatorMail(s, "ja").text).toContain(`判定した足: ${jst(htimes[I_SELL] + H)}（日本時間）に確定した1時間足\n`);
  });

  it("v51: EUR/JPY on its 1-hour chart (v46 to v50: its 15-minute chart, the owner's 「ユーロ円は15分足」 of 2026-11-30), ja and en, word for word: the 1-hour bar, its bid / ask close, item 8 the 1-hour reads (right after the close, 3 and 5 minutes after), item 9 the not-measured sentence as every pair's, item 10 the 1-hour pane (120 × 60 minutes = 120 hours); no 5-minute word, no 15-minute word but in item 9, no measured number; nothing of its 15-minute mail", () => {
    for (const i of [I_SELL, I_BUY]) {
      const s = pairSig(i, "EUR/JPY");
      expect(s.interval).toBe("1h");
      expect(s.closedAt).toBe(iso(htimes[i] + H));
      const ja = renderIndicatorMail(s, "ja");
      expect(ja.subject).toBe(subjectJa("ユーロ/円", s.side));
      expect(ja.text).toBe(textJa(s, "ユーロ/円", 3, 3));
      const en = renderIndicatorMail(s, "en");
      expect(en.subject).toBe(subjectEn("EUR/JPY", s.side));
      expect(en.text).toBe(textEn(s, 3, 3));
      expect(ja.text).toContain(`\n\n${ITEM8_PAIR1H_JA}${ITEM8_BOTH_JA}\n\n${PAIR9_JA}\n\n${ITEM10_P1H_JA}\n\n`);
      expect(en.text).toContain(`\n\n${ITEM8_PAIR1H_EN} ${ITEM8_BOTH_EN}\n\n${PAIR9_EN}\n\n${ITEM10_P1H_EN}\n\n`);
      // v51: nothing of its v46 to v50 15-minute mail (its reads 1 and 3 minutes after, its 30-hour pane)
      for (const no of [ITEM8_PAIR5_JA, ITEM10_15_JA, "30時間"]) expect(ja.text, no).not.toContain(no);
      for (const no of [ITEM8_PAIR5_EN, ITEM10_15_EN, "30 hours"]) expect(en.text, no).not.toContain(no);
      // v49: no run's paragraph and no measured number (the 15-minute and 1-hour runs' were the 96% rule's)
      for (const tf of ["15min", "1h"] as const) {
        expect(ja.text.includes(fadeMeasuredLine("ja", "EUR/JPY", tf))).toBe(false);
        expect(en.text.includes(fadeMeasuredLine("en", "EUR/JPY", tf))).toBe(false);
      }
      for (const n of ["6,006", "5,926", "1,490", "1,468", "2.41", "1.29", "4.30", "8.156"]) {
        expect(ja.text, n).not.toContain(n);
        expect(en.text, n).not.toContain(n);
      }
      // no 5-minute word; no 15-minute word but in item 9 (where the earlier rule's runs are named)
      expect(ja.text).not.toMatch(FIVE_JA);
      expect(en.text).not.toMatch(FIVE_EN);
      expect(ja.text.replace(PAIR9_JA, "")).not.toContain("15分足");
      expect(en.text.replace(PAIR9_EN, "")).not.toContain("15-minute");
    }
    const s = pairSig(I_SELL, "EUR/JPY");
    expect(renderIndicatorMail(s, "ja").text).toContain(`判定した足: ${jst(htimes[I_SELL] + H)}（日本時間）に確定した1時間足\n`);
    expect(renderIndicatorMail(s, "ja").text).toContain(`\n売値（この足の終値の売値）: ${bid(closes[I_SELL]).toFixed(3)}\n`);
    expect(renderIndicatorMail(pairSig(I_BUY, "EUR/JPY"), "en").text).toContain(`\nAsk at this bar's close: ${ask(closes[I_BUY]).toFixed(3)}\n`);
  });

  it("each of the five pairs on its 1-hour chart (v51; v43 to v50: four of them on 5 minutes, EUR/JPY on 15 minutes from v46): its name, its digits, its bid close, the not-measured sentence and no measured number", () => {
    const want: Record<string, { d: number }> = { "USD/JPY": { d: 3 }, "EUR/JPY": { d: 3 }, "AUD/JPY": { d: 3 }, "EUR/USD": { d: 5 }, "AUD/USD": { d: 5 } };
    const names: Record<string, string> = { "USD/JPY": "ドル/円", "EUR/JPY": "ユーロ/円", "AUD/JPY": "豪ドル/円", "EUR/USD": "ユーロ/ドル", "AUD/USD": "豪ドル/ドル" };
    expect(MACDH_PAIRS.filter((p) => p !== "XAU/USD")).toEqual(Object.keys(want));
    for (const [pair, w] of Object.entries(want)) {
      expect(MACDH_INTERVAL_OF[pair], pair).toBe("1h");
      const usd = pair.endsWith("/USD");
      const base = pairSig(I_SELL, pair);
      const s: IndicatorSignal = usd ? { ...base, fade: { ...base.fade!, top: 0.0021, m: 0.00205, bottom: -0.0009, price: 1.10123 } } : base;
      const ja = renderIndicatorMail(s, "ja");
      expect(ja.subject).toBe(subjectJa(names[pair], "SELL"));
      expect(ja.text).toBe(textJa(s, names[pair], w.d, w.d));
      const en = renderIndicatorMail(s, "en");
      expect(en.subject).toBe(subjectEn(pair, "SELL"));
      expect(en.text).toBe(textEn(s, w.d, w.d));
      if (usd) expect(ja.text).toContain("\n売値（この足の終値の売値）: 1.10123\n");
      expect(ja.text, pair).toContain(PAIR9_JA);
      expect(en.text, pair).toContain(PAIR9_EN);
      expect(ja.text, pair).toContain(ITEM10_P1H_JA);
      expect(en.text, pair).toContain(ITEM10_P1H_EN);
      for (const t of [ja.text, en.text]) expect(t, pair).not.toContain("pips");
    }
  });

  it("gold's SELL and BUY on its 30-minute chart (v40 to v47 and v50 to v53: its 1-hour chart; v48 and v49: its 30-minute chart, as v54), Japanese and English: v48's email at v49's 100%, word for word (the bar's close, its own timing 1 to 20 minutes (v50 to v53: 30), not measured on gold and no number, Twelve Data's source: its 30-minute series, the app's 30-minute gold chart made of 15-minute bars, two to a bar, not checked to be the same bars); nothing of the pairs' 1-hour mail (their reads 3 and 5 minutes after the close, their pane in hours), nor of gold's 1-hour mail of v50 to v53", () => {
    for (const i of [G_SELL, G_BUY]) {
      const s = goldSig(i);
      expect(s.interval).toBe("30min");
      expect(s.closedAt).toBe(iso(ttimes[i] + T30));
      expect(Math.abs(s.side === "SELL" ? s.fade!.top : s.fade!.bottom)).toBeGreaterThan(1);
      const ja = renderIndicatorMail(s, "ja");
      expect(ja.subject).toBe(subjectJa("金", s.side, "30min"));
      expect(ja.text).toBe(textJa(s, "金", 2, 2));
      expect(ja.text).toContain(`判定した足: ${jst(ttimes[i] + T30)}（日本時間）に確定した30分足\n`);
      expect(ja.text).toContain(`\nこの足の終値: ${gcloses[i].toFixed(2)}（売値・買値の別はありません）\n`);
      expect(ja.text).toContain(`\n\n${ITEM8_GOLD_JA}${ITEM8_BOTH_JA}\n\n${GOLD9_JA}\n\n${ITEM10_30_JA}\n\n`);
      const en = renderIndicatorMail(s, "en");
      expect(en.subject).toBe(subjectEn("XAU/USD", s.side, "30min"));
      expect(en.text).toBe(textEn(s, 2, 2));
      expect(en.text).toContain(`Bar judged: the 30-minute bar that closed at ${utc(ttimes[i] + T30)} UTC (${jst(ttimes[i] + T30)} JST)\n`);
      expect(en.text).toContain(`\n\n${ITEM8_GOLD_EN} ${ITEM8_BOTH_EN}\n\n${GOLD9_EN}\n\n${ITEM10_30_EN}\n\n`);
      // v54: v48's bars' sentence again (the bars Twelve Data's 30-minute series, the app's 30-minute gold chart made of
      // its 15-minute bars, not checked to be the same), and nothing of gold's 1-hour mail of v50 to v53 (its chart, its
      // 30 minutes, v40's bars' sentence)
      expect(ja.text).toContain(`\n\n${SOURCE_GOLD_JA}注文の前に`);
      expect(en.text).toContain(`\n\n${SOURCE_GOLD_EN} Check the latest state`);
      for (const no of ["1時間足", "30分後", SOURCE_GOLD1H_JA, ITEM8_GOLD1H_JA, ITEM10_1H_JA]) expect(ja.text, no).not.toContain(no);
      for (const no of ["1-hour", "1 and 30 minutes", SOURCE_GOLD1H_EN, ITEM8_GOLD1H_EN, ITEM10_1H_EN]) expect(en.text, no).not.toContain(no);
      // gold is not measured, and the 100% rule on no pair either (item 9, as v49 to v53); the bars' sentence says the
      // two 30-minute bars were not checked to be the same
      expect(ja.text).toContain("金では測っていません");
      expect(ja.text).toContain("この決まり（100%）は、ほかのペアでもまだ測っていません。");
      expect(ja.text).toContain("同じ足になるはずですが、確かめていません。");
      expect(en.text).toContain("Not measured on gold");
      expect(en.text).toContain("they should be the same bars, but that has not been checked.");
      // no measured number on gold, nothing of GMO's bid and ask, not the pairs' read times, no 15-minute word but in the
      // bars' sentence (taken out first, as v48 did: the app's 30-minute gold made of 15-minute bars) and no 5-minute word,
      // nothing of the pairs' 5-minute mail, nor of their 1-hour mail
      for (const t of [ja.text.replace(SOURCE_GOLD_JA, ""), en.text.replace(SOURCE_GOLD_EN, "")]) {
        for (const no of ["1,490", "1,468", "6,006", "5,926", "pips", "GMOコインの公開レート", "GMO Coin's public bid and ask", "docs §8.155", "docs §8.156", "3分後", "1 and 3 minutes", "15分足", "15-minute", "次の足が確定するまで", "until the next bar closes", PAIR9_JA, PAIR9_EN, "10時間", "10 hours", ITEM8_PAIR1H_JA, ITEM8_PAIR1H_EN, ITEM10_P1H_JA, ITEM10_P1H_EN, "5分後", "3 and 5 minutes", "120時間", "120 hours"]) expect(t, no).not.toContain(no);
        expect(t).not.toMatch(FIVE_JA);
        expect(t).not.toMatch(FIVE_EN);
      }
    }
  });

  // v54: the app's 30-minute gold chart, which item 11 speaks of, is still made of the stored 15-minute bars, two to a
  // bar (live-chart/logic.ts TWELVE_BUILT, read on 2026-12-11), and the live chart asks Twelve Data for its own
  // timeframes only (TWELVE_SERVED, no '30min'): so item 11 is still true, and only this run writes gold's '30min' row
  it("v54: item 11's facts hold in the live chart's code: its 30-minute gold chart made of Twelve Data's 15-minute bars, two to a bar; '30min' not a timeframe it reads from Twelve Data", () => {
    expect(TWELVE_BUILT["30min"]).toEqual({ base: "15min", of: 2, offsetMs: 0 });
    expect(twelveSourceOf("30min")).toEqual({ base: "15min", of: 2, offsetMs: 0 });
    expect(isTwelveServed("30min")).toBe(false);
    expect(isTwelveServed("15min")).toBe(true);
    // (the run reads gold's own 30-minute series, interval=30min, and keeps it under '30min': the part-2 scenarios below)
  });

  // v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first): gold's 15-minute mail, word for
  // word, ja and en (textJa / textEn with item 8's 15-minute window and item 10's 15-minute chart). v53 (the owner,
  // 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first): that mail is written no
  // more; gold's 15-minute signal is refused as any chart off the pair's, and v52's 15-minute words are in no mail.
  // v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first): gold's 1-hour mail (v50 to v53's)
  // is written no more either; its 1-hour signal is refused, the refusal naming gold's one chart ('30min'), and the
  // 1-hour words of gold's mail (item 8's 30 minutes, item 10's 1-hour chart, v40's bars' sentence) are in no mail
  it("v54: gold's SELL and BUY on its 1-hour chart (v50 to v53's mail) and on its 15-minute chart (v52's) are refused, Japanese and English, the refusal naming gold's one chart ('30min'); the same entries on its 30-minute chart are v54's mail word for word; gold's 1-hour items 8, 10 and 11 and v52's 15-minute items 8 and 10 are in no mail of gold's or a pair's", () => {
    for (const i of [G_SELL, G_BUY]) {
      const h1 = goldSig1h(i);
      expect(h1.interval).toBe("1h");
      expect(h1.closedAt).toBe(iso(gtimes1h[i] + GSTEP1H));
      const q = goldSig15(i);
      expect(q.interval).toBe("15min");
      expect(q.closedAt).toBe(iso(gtimes15[i] + GSTEP15));
      for (const lang of ["ja", "en"] as const) {
        expect(() => renderIndicatorMail(h1, lang), `1h ${h1.side} ${lang}`).toThrow('the MACD fade\'s email: XAU/USD is not judged on "1h" (its charts are 30min)');
        expect(() => renderIndicatorMail(q, lang), `15min ${q.side} ${lang}`).toThrow('the MACD fade\'s email: XAU/USD is not judged on "15min" (its charts are 30min)');
      }
      // the same entry's 30-minute mail is v54's (the 1-hour and 15-minute words are in none of its items; the bars'
      // sentence names the 15-minute bars the app's 30-minute chart is made of, taken out first)
      for (const lang of ["ja", "en"] as const) {
        const t = renderIndicatorMail(goldSig(i), lang).text;
        expect(t).toBe(lang === "ja" ? textJa(goldSig(i), "金", 2, 2) : textEn(goldSig(i), 2, 2));
        const left = t.replace(lang === "ja" ? SOURCE_GOLD_JA : SOURCE_GOLD_EN, "");
        for (const no of [ITEM8_GOLD15_JA, ITEM10_G15_JA, "15分足", ITEM8_GOLD15_EN, ITEM10_G15_EN, "15-minute", ITEM8_GOLD1H_JA, ITEM10_1H_JA, SOURCE_GOLD1H_JA, "1時間足", ITEM8_GOLD1H_EN, ITEM10_1H_EN, SOURCE_GOLD1H_EN, "1-hour"]) expect(left, no).not.toContain(no);
      }
    }
    // no mail of the five pairs' carries gold's 1-hour words of v50 to v53, v52's gold 15-minute words, or gold's
    // 30-minute words either
    for (const p of ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"]) {
      for (const i of [I_SELL, I_BUY]) {
        for (const lang of ["ja", "en"] as const) {
          const t = renderIndicatorMail(pairSig(i, p), lang).text;
          for (const no of [ITEM8_GOLD15_JA, ITEM10_G15_JA, ITEM8_GOLD15_EN, ITEM10_G15_EN, ITEM8_GOLD1H_JA, ITEM10_1H_JA, SOURCE_GOLD1H_JA, ITEM8_GOLD1H_EN, ITEM10_1H_EN, SOURCE_GOLD1H_EN, ITEM8_GOLD_JA, ITEM10_30_JA, SOURCE_GOLD_JA, ITEM8_GOLD_EN, ITEM10_30_EN, SOURCE_GOLD_EN, "30分足", "30-minute"]) expect(t, `${p} ${lang} ${no.slice(0, 20)}`).not.toContain(no);
        }
      }
    }
    // the words as written out above, kept to show that no mail carries them: v52's (v40's with the 15-minute chart),
    // and gold's 30-minute ones (v48's) the 1-hour ones (v40's) but for the window, the chart and the bars' sentence
    expect(ITEM8_GOLD15_JA).toBe(ITEM8_GOLD1H_JA.replace("30分後", "15分後"));
    expect(ITEM8_GOLD15_EN).toBe(ITEM8_GOLD1H_EN.replace("1 and 30 minutes", "1 and 15 minutes"));
    expect(ITEM10_G15_JA).toBe(ITEM10_1H_JA.split("1時間足").join("15分足"));
    expect(ITEM10_G15_EN).toBe(ITEM10_1H_EN.split("1-hour").join("15-minute"));
    expect(ITEM8_GOLD_JA).toBe(ITEM8_GOLD1H_JA.replace("30分後", "20分後"));
    expect(ITEM8_GOLD_EN).toBe(ITEM8_GOLD1H_EN.replace("1 and 30 minutes", "1 and 20 minutes"));
    expect(ITEM10_30_JA).toBe(ITEM10_1H_JA.split("1時間足").join("30分足"));
    expect(ITEM10_30_EN).toBe(ITEM10_1H_EN.split("1-hour").join("30-minute"));
  });

  // v53: every '1h' mail, byte for byte as v52's and v51's. Each digest below is the sha-256 of the mail's subject, a
  // newline and its text, as the code of v52 (4128e3e, signal-alerts-v52-2026-12-10) and of v51 (337812e,
  // signal-alerts-v51-2026-12-08) rendered it for these signals (the same 24 digests from both; worked out on 2026-12-11
  // by rendering these signals with each version's indicators.ts). v54: the five pairs' 20 '1h' mails, byte for byte as
  // v53's (f0ee979, signal-alerts-v53-2026-12-11: the same 20 digests, worked out on 2026-12-11 by rendering these
  // signals with v53's indicators.ts); gold's 4 '1h' mails (v50 to v53's) are written no more (refused, above), their
  // digests kept here as v53 rendered them
  const V53_1H_MAILS: Record<string, string> = {
    "USD/JPY SELL ja": "84d2b725c94403f1",
    "USD/JPY SELL en": "8ed69ec8222106ef",
    "USD/JPY BUY ja": "f6271ab500fd3237",
    "USD/JPY BUY en": "5bbc73b5b78a87f2",
    "EUR/JPY SELL ja": "8776293eca773ebe",
    "EUR/JPY SELL en": "5716d43b89120b33",
    "EUR/JPY BUY ja": "ffd777064693225f",
    "EUR/JPY BUY en": "1a4276dc5def1ddc",
    "AUD/JPY SELL ja": "1ee4a532c8e5a9db",
    "AUD/JPY SELL en": "36a07b8aaba0f5eb",
    "AUD/JPY BUY ja": "ffdf2053078e6231",
    "AUD/JPY BUY en": "3896bd23ba464592",
    "EUR/USD SELL ja": "25449019dec60dfb",
    "EUR/USD SELL en": "9243a49dd5707903",
    "EUR/USD BUY ja": "5742c267a7674b49",
    "EUR/USD BUY en": "ce2b6142f389a485",
    "AUD/USD SELL ja": "cfaf91403e0d8630",
    "AUD/USD SELL en": "880d8792c4bface1",
    "AUD/USD BUY ja": "6e7776ed05f0a061",
    "AUD/USD BUY en": "3251b6cd3b2fcf29",
  };
  const V53_GOLD_1H_MAILS: Record<string, string> = {
    "XAU/USD SELL ja": "fe6d3414d53cf554",
    "XAU/USD SELL en": "5709f9eb98a0ba48",
    "XAU/USD BUY ja": "4567a63d38ee9703",
    "XAU/USD BUY en": "3582dad168470fbb",
  };
  // v54: gold's 30-minute mails, byte for byte as v49's (81a413f, signal-alerts-v49-2026-12-06, gold's 30-minute chart
  // at 100%: worked out on 2026-12-11 by rendering these signals with v49's indicators.ts)
  const V49_GOLD_30MIN_MAILS: Record<string, string> = {
    "XAU/USD SELL ja": "d723ecf3a755c7df",
    "XAU/USD SELL en": "444870f8f2a7d7a9",
    "XAU/USD BUY ja": "7ad08ddcad7f0bdf",
    "XAU/USD BUY en": "9f9bb4ed71ffe912",
  };
  const digestOf = (s: IndicatorSignal, lang: "ja" | "en") => {
    const m = renderIndicatorMail(s, lang);
    return createHash("sha256").update(`${m.subject}\n${m.text}`).digest("hex").slice(0, 16);
  };
  it("v54: the five pairs' '1h' mails, SELL and BUY, Japanese and English, are byte for byte v53's (and v52's and v51's: the sha-256 of each mail's subject and text as v53's code rendered it); gold's '1h' mails (v50 to v53's) are refused", () => {
    const got: Record<string, string> = {};
    for (const p of ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"]) {
      for (const s of [pairSig(I_SELL, p), pairSig(I_BUY, p)]) {
        expect(s.interval, s.pair).toBe("1h");
        for (const lang of ["ja", "en"] as const) got[`${s.pair} ${s.side} ${lang}`] = digestOf(s, lang);
      }
    }
    expect(got).toEqual(V53_1H_MAILS);
    expect(Object.keys(got)).toHaveLength(20);
    // gold's '1h' signals, whose mails v53 wrote (V53_GOLD_1H_MAILS), are refused now
    for (const s of [goldSig1h(G_SELL), goldSig1h(G_BUY)]) {
      for (const lang of ["ja", "en"] as const) expect(() => renderIndicatorMail(s, lang), `${s.side} ${lang}`).toThrow(/XAU\/USD is not judged on "1h"/);
    }
    expect(Object.keys(V53_GOLD_1H_MAILS)).toHaveLength(4);
  });

  it("v54: gold's '30min' mails, SELL and BUY, Japanese and English, are byte for byte v49's (the sha-256 of each mail's subject and text as v49's code, gold's 30-minute chart at 100%, rendered it), and none is v53's gold '1h' mail", () => {
    const got: Record<string, string> = {};
    for (const s of [goldSig(G_SELL), goldSig(G_BUY)]) {
      expect(s.interval).toBe("30min");
      for (const lang of ["ja", "en"] as const) got[`${s.pair} ${s.side} ${lang}`] = digestOf(s, lang);
    }
    expect(got).toEqual(V49_GOLD_30MIN_MAILS);
    for (const d of Object.values(got)) expect(Object.values(V53_GOLD_1H_MAILS)).not.toContain(d);
  });

  it("renderFadeMail refuses a signal off its pair's chart (spec 3.2 item 7): gold on '5min' or '15min', a pair on '15min' or '1h' (v41's and v42's charts); v46: EUR/JPY on '5min' or '1h'; v48: gold on '1h' (v27 to v47's), a pair on '30min'; v50: gold on '30min' (v48 and v49's), not on '1h'; v51: a pair on '5min' (v43 to v50's) or '15min' (EUR/JPY's v46 to v50), not on '1h'; every pair and gold written on '1h'; v52: gold on '15min' written too (its second chart), gold on '5min' or '30min' refused; v53: gold on '15min' refused again (v52's chart cancelled), only '1h' written; v54: gold on '1h' (v50 to v53's) and '15min' refused, gold written on '30min' only (as v48 and v49), the five pairs on '1h'", () => {
    const g = goldSig(G_SELL);
    const u = pairSig(I_SELL);
    const a = pairSig(I_SELL, "AUD/JPY");
    const e = pairSig(I_SELL, "EUR/JPY");
    for (const s of [
      { ...g, interval: "5min" },
      // (v53: refused again, as up to v51)
      { ...g, interval: "15min" },
      goldSig15(G_SELL),
      // (v54: refused, as v48 and v49; v50 to v53 wrote it)
      { ...g, interval: "1h" },
      goldSig1h(G_SELL),
      { ...g, interval: "4h" },
      { ...u, interval: "5min" },
      { ...u, interval: "15min" },
      { ...u, interval: "30min" },
      { ...e, interval: "15min" },
      { ...e, interval: "5min" },
      { ...e, interval: "30min" },
      { ...a, interval: "5min" },
      { ...a, interval: "15min" },
      { ...u, pair: "AUD/USD", interval: "5min" },
      { ...u, pair: "EUR/USD", interval: "5min" },
      { ...u, pair: "EUR/USD", interval: "4h" },
    ]) {
      for (const lang of ["ja", "en"] as const) expect(() => renderIndicatorMail(s, lang), `${s.pair} ${s.interval}`).toThrow(/is not judged on/);
    }
    for (const s of [u, e, a, pairSig(I_SELL, "EUR/USD"), pairSig(I_SELL, "AUD/USD")]) {
      expect(s.interval, s.pair).toBe("1h");
      for (const lang of ["ja", "en"] as const) expect(renderIndicatorMail(s, lang).subject, `${s.pair} ${lang}`).toContain(lang === "ja" ? " 1時間足 " : " 1-hour ");
    }
    // v54: gold written on '30min' (v50 to v53: on '1h')
    expect(g.interval).toBe("30min");
    for (const lang of ["ja", "en"] as const) expect(renderIndicatorMail(g, lang).subject, `XAU/USD ${lang}`).toContain(lang === "ja" ? " 30分足 " : " 30-minute ");
    // v52: gold on '15min' (refused up to v51) was written, under its own chart's words. v53: refused again (above)
    // the refusal names the pair's charts (v52: gold's two, "15min, 1h"; v53: gold's one, "1h"; v54: gold's one, "30min")
    expect(() => renderIndicatorMail({ ...g, interval: "5min" }, "ja")).toThrow('XAU/USD is not judged on "5min" (its charts are 30min)');
    expect(() => renderIndicatorMail({ ...g, interval: "15min" }, "en")).toThrow('XAU/USD is not judged on "15min" (its charts are 30min)');
    expect(() => renderIndicatorMail({ ...g, interval: "1h" }, "ja")).toThrow('XAU/USD is not judged on "1h" (its charts are 30min)');
    expect(() => renderIndicatorMail({ ...u, interval: "15min" }, "ja")).toThrow('USD/JPY is not judged on "15min" (its charts are 1h)');
    expect(() => renderIndicatorMail({ ...u, interval: "30min" }, "en")).toThrow('USD/JPY is not judged on "30min" (its charts are 1h)');
  });

  it("each kind's timing sentence (item 8): a pair's reads at 0, 3 and 5 minutes after the 1-hour close (v51, gmoIntervalsDue; v43 to v50: 0, 1 and 3 minutes after the 5-minute or 15-minute close), gold's 1 to 30 minutes (v48: 1 to 20 minutes; v50: 1 to 30 again; v54: 1 to 20 minutes again, the 30-minute close due from 60 s to 20 minutes after it, twelveCloseDue); how long the mail takes not measured; the arrival price; none says 「数分後」 / \"a few minutes\"; item 10 per chart (v51: a pair's the 1-hour pane, 120 hours)", () => {
    // the 1-hour chart's reads are those the pairs' item 8 names
    const close = htimes[I_SELL] + H;
    for (const m of [0, 3, 5]) expect(gmoIntervalsDue(close + m * MIN + 1_000), `+${m}`).toContain("1h");
    for (const m of [1, 2, 4, 6, 10, 30]) expect(gmoIntervalsDue(close + m * MIN + 1_000), `+${m}`).not.toContain("1h");
    const pj = renderIndicatorMail(pairSig(I_SELL), "ja").text;
    const pe = renderIndicatorMail(pairSig(I_SELL), "en").text;
    const gj = renderIndicatorMail(goldSig(G_SELL), "ja").text;
    const ge = renderIndicatorMail(goldSig(G_SELL), "en").text;
    expect(pj).toContain(`\n\n${ITEM8_PAIR1H_JA}${ITEM8_BOTH_JA}\n\n`);
    expect(pe).toContain(`\n\n${ITEM8_PAIR1H_EN} ${ITEM8_BOTH_EN}\n\n`);
    expect(gj).toContain(`\n\n${ITEM8_GOLD_JA}${ITEM8_BOTH_JA}\n\n`);
    expect(ge).toContain(`\n\n${ITEM8_GOLD_EN} ${ITEM8_BOTH_EN}\n\n`);
    // v54: gold's 30-minute close is looked at from a minute after it to 20 minutes after it (twelveCloseDue,
    // freshFor("30min")), the window item 8 names: at the cron's reads (a second into the minute) minutes 1 to 19, not
    // minute 0 nor minute 20 (20 minutes and a second) to the next close; the bar is 30 minutes, so the next close does
    // not cut the window short (v52's 15-minute chart: 15 minutes)
    const gClose = ttimes[G_SELL] + T30;
    expect(freshFor("30min")).toBe(20 * MIN);
    expect(twelveCloseDue("30min", gClose + MIN - 1)).toBeNull();
    expect(twelveCloseDue("30min", gClose + MIN)).toBe(gClose);
    expect(twelveCloseDue("30min", gClose + 20 * MIN)).toBe(gClose);
    expect(twelveCloseDue("30min", gClose + 20 * MIN + 1)).toBeNull();
    const due = Array.from({ length: 30 }, (_, m) => m).filter((m) => twelveCloseDue("30min", gClose + m * MIN + 1_000) === gClose);
    expect(due).toEqual(Array.from({ length: 19 }, (_, k) => k + 1));
    for (const t of [pj, gj]) {
      expect(t).toContain("実際に何分で届くかは測っていません");
      expect(t).not.toContain("数分後");
    }
    for (const t of [pe, ge]) {
      expect(t).toContain("how long it takes to arrive has not been measured");
      expect(t).not.toContain("a few minutes");
    }
    // item 10 (v43; v51 on the 1-hour chart): judging the email on 1-hour bars is named the owner's choice; the pane is
    // stated as 120 1-hour bars, 120 hours, not as a choice of the owner's; gold keeps v40's sentence (v48: on its
    // 30-minute chart; v50: its 1-hour chart again; v54: its 30-minute chart again)
    expect(pj).toContain(ITEM10_P1H_JA);
    expect(pe).toContain(ITEM10_P1H_EN);
    expect(gj).toContain(ITEM10_30_JA);
    expect(ge).toContain(ITEM10_30_EN);
    expect(gj).not.toContain(ITEM10_1H_JA);
    expect(ge).not.toContain(ITEM10_1H_EN);
    const [choicesJa, paneJa] = ITEM10_P1H_JA.split("アプリのオーナーが決めたものです。");
    expect(choicesJa).toContain("・メールを1時間足で判定すること・");
    expect(choicesJa).not.toContain("枠");
    expect(choicesJa).not.toContain("120時間");
    expect(paneJa).toBe("MACD の枠は1時間足の新しい120本（120本 × 60分 = 120時間）で、アプリの1時間足のチャートの枠と同じです。");
    const [choicesEn, paneEn] = ITEM10_P1H_EN.split("are the app owner's choices.");
    expect(choicesEn).toContain(", judging the email on 1-hour bars,");
    expect(choicesEn).not.toContain("pane");
    expect(choicesEn).not.toContain("120 hours");
    expect(paneEn).toBe(" The MACD pane is the newest 120 bars of the 1-hour chart (120 × 60 minutes = 120 hours), the same as the app's 1-hour chart's pane.");
    // a pair's mail names its 1-hour chart only, but in item 9 (the measured runs' 15-minute bars); gold's its 1-hour
    // chart only (held above)
    expect(pj).not.toMatch(FIVE_JA);
    expect(pe).not.toMatch(FIVE_EN);
    expect(pj.replace(PAIR9_JA, "")).not.toContain("15分足");
    expect(pe.replace(PAIR9_EN, "")).not.toContain("15-minute");
    // v51: EUR/JPY's mail the same reads and pane as every pair's (v46 to v50: its 15-minute chart's, read 0, 1 and 3
    // minutes after each quarter-hour close, the 30-hour pane); no pair's mail carries v43 to v50's items 8 and 10
    const ej = renderIndicatorMail(pairSig(I_SELL, "EUR/JPY"), "ja").text;
    const ee = renderIndicatorMail(pairSig(I_SELL, "EUR/JPY"), "en").text;
    expect(ej).toContain(`\n\n${ITEM8_PAIR1H_JA}${ITEM8_BOTH_JA}\n\n`);
    expect(ee).toContain(`\n\n${ITEM8_PAIR1H_EN} ${ITEM8_BOTH_EN}\n\n`);
    expect(ej).toContain(ITEM10_P1H_JA);
    expect(ee).toContain(ITEM10_P1H_EN);
    for (const pair of ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"]) {
      for (const i of [I_SELL, I_BUY]) {
        const ja = renderIndicatorMail(pairSig(i, pair), "ja").text;
        const en = renderIndicatorMail(pairSig(i, pair), "en").text;
        for (const old of [ITEM8_PAIR5_JA, ITEM10_5_JA, ITEM10_15_JA]) expect(ja.includes(old), `${pair} ${old.slice(0, 20)}`).toBe(false);
        for (const old of [ITEM8_PAIR5_EN, ITEM10_5_EN, ITEM10_15_EN]) expect(en.includes(old), `${pair} ${old.slice(0, 20)}`).toBe(false);
      }
    }
  });

  it("4.1's guards: 「利確」 / \"take profit\" only in the sentences that say there is no take-profit price and in item 10; 「利確の目安」, \"take-profit level\" never; no price labelled a target or a stop; no text says a price will come back; no text puts the five pairs and gold on one chart", () => {
    expect(COME_BACK_JA.test("必ず戻ってくる")).toBe(true);
    expect(COME_BACK_EN.test("the price will come back")).toBe(true);
    const spec96 = readFileSync("research/macdfade96-spec.md", "utf8");
    expect(spec96).toContain(`\`/${COME_BACK_JA.source}/\``);
    expect(spec96).toContain(`\`/${COME_BACK_EN.source}/i\``);
    // (v51: every pair's variant on its 1-hour chart; v52: and gold's 15-minute ones; v53: those refused, above, so
    // the 1-hour ones only, as v51; v54: gold's on its 30-minute chart, the pairs' on their 1-hour chart)
    const variants = [pairSig(I_SELL), pairSig(I_BUY), pairSig(I_SELL, "AUD/JPY"), pairSig(I_BUY, "AUD/JPY"), pairSig(I_SELL, "EUR/JPY"), pairSig(I_BUY, "EUR/JPY"), pairSig(I_SELL, "EUR/USD"), pairSig(I_SELL, "AUD/USD"), goldSig(G_SELL), goldSig(G_BUY)];
    for (const s of variants) {
      expect(s.interval).toBe(s.pair === "XAU/USD" ? "30min" : "1h");
      const ja = renderIndicatorMail(s, "ja");
      const en = renderIndicatorMail(s, "en");
      // the whole mail first (subject too)
      for (const t of [ja.subject, ja.text]) {
        expect(t).not.toContain("利確の目安");
        expect(t).not.toMatch(COME_BACK_JA);
        expect(t).not.toContain("必ず");
        expect(t).not.toMatch(/(利確|損切り|目標)[^。\n]{0,6}[0-9]/);
        // 4.1: no text gives the reason for a pair's chart, and none puts every pair and gold on one chart
        expect(t).not.toContain("勝率");
        expect(t).not.toMatch(/5ペアと金を?(5分足|15分足|30分足|1時間足)/);
      }
      for (const t of [en.subject, en.text]) {
        expect(t.toLowerCase()).not.toContain("take-profit level");
        expect(t).not.toMatch(COME_BACK_EN);
        expect(t).not.toMatch(/\b(take profit|take-profit|stop|target|TP\d)\s*(price)?\s*[:=]?\s*[0-9]/i);
        expect(t.toLowerCase()).not.toContain("win rate");
        expect(t).not.toMatch(/five pairs and gold on (5-minute|15-minute|30-minute|1-hour)/);
      }
      // the sentences 4.1 allows, written out (4.3 items 6 and 10), taken out: none left
      const strip = (t: string, allowed: string[]) =>
        allowed.reduce((x, a) => {
          expect(x, a.slice(0, 30)).toContain(a);
          return x.replace(a, "");
        }, t);
      const gold = s.pair === "XAU/USD";
      // (v46 to v48: EUR/JPY's 15-minute mail's item 9, the 15-minute run's paragraph, was allowed too; v49: no mail
      // carries it; v51: a pair's item 10 the 1-hour one)
      const jaLeft = strip(ja.text, [ITEM6_JA, item10Ja(gold, s.interval)]);
      const enLeft = strip(en.text, [ITEM6_EN, item10En(gold, s.interval)]);
      expect(jaLeft).not.toContain("利確");
      expect(enLeft.toLowerCase()).not.toContain("take profit");
      expect(enLeft.toLowerCase()).not.toContain("take-profit");
    }
  });
});

// ---- part 2: the real index.ts over fake tables ----------------------------------------------------------------------

type Row = Record<string, unknown>;
const SB = "https://sb.test";
const TIME_COLS = new Set(["bar_time", "closed_at", "created_at"]);

const world = {
  subs: [] as Row[],
  alerts: [] as Row[],
  klineFiles: new Map<string, Row>(),
  sent: [] as Array<{ to: string; subject: string; text: string }>,
  // followers whose plan lookup fails (a 503); followers whose address lookup answers this status
  failPlanFor: new Set<string>(),
  failAuthFor: new Map<string, number>(),
  // signal_alerts cannot be read (its GET answers a 503); its inserts still work
  failAlertsRead: false,
  gold: null as null | { bars: Row[]; fetched_at: string },
  // v52: gold's '15min' row of live_chart_fallback (its second chart), apart from its '1h' row (`gold`). v54: `gold`
  // its '30min' row (GOLD_IV)
  gold15: null as null | { bars: Row[]; fetched_at: string },
  // v54: gold's '1h' row (v50 to v53's chart, no 'macdx' chart now; read for its other rules only)
  gold1h: null as null | { bars: Row[]; fetched_at: string },
  gmoCalls: 0,
  // v41: Twelve Data's key given to the run (the env), its time_series answers (the newest bar it holds: an index of
  // `times`; v52: -1, it answers an error, as its 15-minute series below), how many times it was read, and the day's
  // counts taken
  twelveKey: false,
  twelveUpTo: -1,
  // v52: the newest bar Twelve Data's 15-minute series of gold holds (an index of gtimes15); -1: it answers an error,
  // as up to v51 (no gold 15-minute series was served)
  twelveUpTo15: -1,
  // v52: the grid that series lays its bars on (null: gtimes15; the full-hour scenario's grid of its own, so that both
  // gold charts can be read from Twelve Data at the same full hour)
  twelveGrid15: null as null | number[],
  // v54: the newest bar of Twelve Data's 1-hour series of gold (an index of `twelveGrid1h ?? gtimes1h`; -1: an error),
  // its 30-minute series being `twelveUpTo` (GOLD_IV)
  twelveUpTo1h: -1,
  twelveGrid1h: null as null | number[],
  twelveCalls: 0,
  twelveCredits: 0,
  // v48: each Twelve Data read as "symbol|interval|outputsize"; the intervals of gold's live_chart_fallback reads
  // ("eq.30min") and writes ("30min"). v50: gold's chart's ("eq.1h", "1h"). v52: and its 15-minute chart's ("eq.15min",
  // "15min"). v54: gold's chart's ("eq.30min", "30min") again, and its 1-hour chart's when another rule reads it
  twelveAsked: [] as string[],
  goldReadIntervals: [] as string[],
  goldPostIntervals: [] as string[],
  // the app's user (the auth lookup of a Bearer token answers this id), the subscription upserts as the fake received
  // them (the Prefer header and the body), and the deletes' URLs
  me: "userM",
  subPosts: [] as Array<{ prefer: string; url: string; body: unknown }>,
  subDeletes: [] as string[],
  // every REST read as "table select"; every REST request as "METHOD table"; every request no route took
  reads: [] as string[],
  requests: [] as string[],
  unrouted: [] as string[],
  ids: 0,
  // v43 (kline-direct.ts): public.gmo_kline_index's answer made to fail (a status, or "throw": the request itself
  // fails), rows answered in place of the table's (a malformed answer), the bodies it was called with (v51: no chart
  // asks for it; the fake answers as the migration would, to show that nothing calls it); GMO's answer to a file of the
  // pairs' fade chart (FAULT_IV; v43 to v50: the 5-minute files; v51: the 1-hour ones) (`${date}|${side}`) made wrong:
  // "null" (a 503, every time), "null_once" (a 503, once), "short" (its last bar cut), "close" (its last bar's close 2.000 higher), "maint" (down
  // for maintenance, status 5); a delay (ms) GMO's next answer to an ended file of that chart takes once; the query of
  // every gmo_kline_files read; the bytes the database's answers to gmo_kline_files reads and to the index held
  failIndex: null as null | number | "throw",
  indexRows: null as unknown,
  indexCalls: [] as Array<Record<string, unknown>>,
  gmoFault: new Map<string, string>(),
  gmoDelayOnce: 0,
  klineGets: [] as string[],
  dbBytes: 0,
  // (the fixer's) the preload's read answering 500; the clock and `${date}|${side}` of each GMO request for a file of
  // the pairs' fade chart
  failPreload: false,
  gmoAsked: [] as Array<[number, string]>,
};
const resetWorld = () => {
  Object.assign(world, {
    subs: [], alerts: [], sent: [], gold: null, gold15: null, gold1h: null, gmoCalls: 0, reads: [], requests: [], unrouted: [], ids: 0, failAlertsRead: false,
    twelveKey: false, twelveUpTo: -1, twelveUpTo15: -1, twelveGrid15: null, twelveUpTo1h: -1, twelveGrid1h: null, twelveCalls: 0, twelveCredits: 0, twelveAsked: [], goldReadIntervals: [], goldPostIntervals: [],
    me: "userM", subPosts: [], subDeletes: [],
    failIndex: null, indexRows: null, indexCalls: [], gmoDelayOnce: 0, klineGets: [], dbBytes: 0,
    failPreload: false, gmoAsked: [],
  });
  world.klineFiles.clear();
  world.failPlanFor.clear();
  world.failAuthFor.clear();
  world.gmoFault.clear();
};
let clock = 0;

// GMO's file of a JST day key, on the chart `iv` ("5min", "15min" or "1h"): the bars opened from 21:00 UTC the day
// before (06:00 JST, GMO's roll in summer), 288, 96 or 24 a day, the same waves on each grid (so USD/JPY's and EUR/JPY's files are
// alike), bid and ask a spread of 0.010 around the mid; the bar forming 0.007 above its open, so that a price taken
// from the forming bar (or from the read's last quote) is not the judged bar's and the price tests catch it
const midBar = (k: number, iv: string) => {
  const open = openOf(k);
  if (TIMES_OF[iv][k] + STEP_OF[iv] > clock) return { o: open, h: open + 0.007, l: open, c: open + 0.007 };
  return { o: open, h: Math.max(open, closes[k]), l: Math.min(open, closes[k]), c: closes[k] };
};
const gmoFile = (iv: string, side: string, key: string) => {
  const start = Date.UTC(Number(key.slice(0, 4)), Number(key.slice(4, 6)) - 1, Number(key.slice(6, 8))) - 3 * H;
  const data: Row[] = [];
  for (let t = start; t < start + 24 * H; t += STEP_OF[iv]) {
    const k = indexOf[iv].get(t);
    if (k === undefined || t > clock) continue;
    const m = midBar(k, iv);
    const f = (v: number) => (v + (side === "BID" ? -0.005 : 0.005)).toFixed(3);
    data.push({ openTime: String(t), open: f(m.o), high: f(m.h), low: f(m.l), close: f(m.c) });
  }
  return { status: 0, data, responsetime: iso(clock) };
};
// GMO's interval names (track-outcomes/quotes.ts GMO_INTERVALS) of the charts served here (v43: the pairs' 5-minute one;
// v51: their 1-hour one, "1hour")
const GMO_IV: Record<string, string> = { "5min": "5min", "15min": "15min", "1hour": "1h" };
// the chart whose files world.gmoFault makes wrong and world.gmoAsked records: the pairs' fade chart (v43 to v50: "5min",
// kline-direct.ts's; v51: "1h", read through the preload and chartFetcher as v40 to v42)
const FAULT_IV = "1h";
// gold's 1-hour bars, the 700 ending at bar i, as Twelve Data gives them and the live chart keeps them. v48: its
// 30-minute bars (the 30-minute grid), as Twelve Data's own 30-minute series gives them and the run keeps them. v50:
// its 1-hour bars again (gold's grid, gtimes). v54: its 30-minute bars again (gtimes, the 30-minute grid)
const goldBars = (i: number) =>
  Array.from({ length: 700 }, (_, n) => {
    const k = i - 699 + n;
    const open = gcloses[k - 1];
    return { datetime: dt(gtimes[k]), open, high: Math.max(open, gcloses[k]), low: Math.min(open, gcloses[k]), close: gcloses[k] };
  });
// gold's stored bars (public.live_chart_fallback, v48 and v49's '30min' row; v50: its '1h' row again; v54: its '30min'
// row again), the 700 ending at bar i, read at `readAt`
const goldStored = (i: number, readAt: number) => ({ bars: goldBars(i), fetched_at: iso(readAt) });
// v52: gold's 15-minute bars (its second chart), the 700 ending at bar i, on the 15-minute grid (gtimes15) or on `grid`
// (a grid of its own: the full-hour scenario below), as Twelve Data's 15-minute series gives them; and its '15min' row
const goldBars15 = (i: number, grid: number[] = gtimes15) =>
  Array.from({ length: 700 }, (_, n) => {
    const k = i - 699 + n;
    const open = gcloses[k - 1];
    return { datetime: dt(grid[k]), open, high: Math.max(open, gcloses[k]), low: Math.min(open, gcloses[k]), close: gcloses[k] };
  });
const goldStored15 = (i: number, readAt: number, grid: number[] = gtimes15) => ({ bars: goldBars15(i, grid), fetched_at: iso(readAt) });
// v54: gold's 1-hour bars (v50 to v53's chart), the 700 ending at bar i, on the 1-hour grid (gtimes1h) or on `grid`, as
// Twelve Data's 1-hour series gives them; and its '1h' row
const goldBars1h = (i: number, grid: number[] = gtimes1h) => goldBars15(i, grid);
const goldStored1h = (i: number, readAt: number, grid: number[] = gtimes1h) => ({ bars: goldBars1h(i, grid), fetched_at: iso(readAt) });
// v52: a 15-minute grid whose bar i opens at `open`, the n - 1 bars before it (699 unless asked) on the open hours (shut
// as above), 15 minutes apart: the same closes by index, ending at another time. v54: on any step (gridEnding), the
// 1-hour one too
const grid15Ending = (i: number, open: number, n = 700) => gridEnding(i, open, GSTEP15, n);
const gridEnding = (i: number, open: number, step: number, n = 700) => {
  const g: number[] = [];
  for (let t = open, k = i; k > i - n; t -= step) {
    if (!shut(t)) {
      g[k] = t;
      k--;
    }
  }
  return g;
};

// PostgREST's filters, as far as the function uses them here
const unquote = (v: string) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v);
const same = (col: string, a: unknown, b: string) => (TIME_COLS.has(col) ? Date.parse(String(a)) === Date.parse(b) : String(a) === b);
const condOf = (col: string, expr: string): ((r: Row) => boolean) => {
  const dot = expr.indexOf(".");
  const op = expr.slice(0, dot);
  const raw = expr.slice(dot + 1);
  if (op === "in") {
    const list = raw.slice(1, -1).split(",").map(unquote);
    return (r) => r[col] !== null && r[col] !== undefined && list.some((v) => same(col, r[col], v));
  }
  const val = unquote(raw);
  if (op === "eq") return (r) => r[col] !== null && r[col] !== undefined && same(col, r[col], val);
  if (op === "gte" || op === "lt" || op === "gt") {
    return (r) => {
      if (r[col] === null || r[col] === undefined) return false;
      const d = TIME_COLS.has(col) ? Date.parse(String(r[col])) - Date.parse(val) : String(r[col]).localeCompare(val);
      return op === "gte" ? d >= 0 : op === "gt" ? d > 0 : d < 0;
    };
  }
  throw new Error(`a filter the fake does not know: ${col}=${expr}`);
};
const META = new Set(["select", "order", "limit", "on_conflict"]);
const whereOf = (u: URL): ((r: Row) => boolean) => {
  const conds: Array<(r: Row) => boolean> = [];
  for (const [k, v] of u.searchParams) if (!META.has(k)) conds.push(condOf(k, v));
  return (r) => conds.every((c) => c(r));
};
const pick = (r: Row, select: string | null): Row => (select === null || select === "*" ? { ...r } : Object.fromEntries(select.split(",").map((c) => [c, r[c] ?? null])));
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const empty = (status: number) => new Response(null, { status });
// v43: public.gmo_kline_index as its migration's SQL reads (supabase/migrations/20261128130000_gmo_kline_index.sql),
// modelled here apart from kline-direct.ts: the kept files of p_interval, of a symbol of p_symbols, with date_key >=
// p_since, status 0 and data a list; per file its symbol, price_type, date_key, its bars' count, and the first 16 hex
// digits of the SHA-256 of a line a bar (e ->> each of openTime, open, high, low and close, concat dropping a NULL,
// joined by ','), the lines joined by chr(10), '' for none; ordered by symbol, price_type, date_key
const sqlField = (e: unknown, k: string): string => {
  if (typeof e !== "object" || e === null || Array.isArray(e)) return "";
  const v = (e as Row)[k];
  return v === undefined || v === null ? "" : typeof v === "string" ? v : JSON.stringify(v);
};
const keptIndexModel = (args: Row): Row[] =>
  [...world.klineFiles.values()]
    .filter((r) => {
      const b = r.body as Row;
      return r.interval === args.p_interval && (args.p_symbols as string[]).includes(String(r.symbol)) && String(r.date_key) >= String(args.p_since) &&
        typeof b === "object" && b !== null && b.status === 0 && Array.isArray(b.data);
    })
    .sort((a, b) => [a.symbol, a.price_type, a.date_key].join("|").localeCompare([b.symbol, b.price_type, b.date_key].join("|")))
    .map((r) => {
      const data = (r.body as { data: unknown[] }).data;
      const text = data.map((e) => ["openTime", "open", "high", "low", "close"].map((k) => sqlField(e, k)).join(",")).join("\n");
      return { s: r.symbol, p: r.price_type, d: r.date_key, n: data.length, h: createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex").slice(0, 16) };
    });

const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  const method = init?.method ?? "GET";
  const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
  if (url.startsWith("https://forex-api.coin.z.com/public/v1/klines")) {
    world.gmoCalls++;
    const u = new URL(url);
    // USD/JPY's, EUR/JPY's and (v46) AUD/JPY's 5-minute, 15-minute and 1-hour files (the same waves); v51: and
    // EUR/USD's and AUD/USD's (the same waves, at a yen pair's size: the five pairs' 1-hour charts read together below);
    // any other: nothing
    const iv = GMO_IV[u.searchParams.get("interval") ?? ""];
    if (!["USD_JPY", "EUR_JPY", "AUD_JPY", "EUR_USD", "AUD_USD"].includes(u.searchParams.get("symbol") ?? "") || iv === undefined) return reply({ status: 0, data: [], responsetime: iso(clock) });
    const date = u.searchParams.get("date")!;
    const side = u.searchParams.get("priceType")!;
    if (iv === FAULT_IV) world.gmoAsked.push([clock, `${date}|${side}`]);
    // v43: a slow answer, and the answers made wrong (world.gmoFault), on the pairs' fade chart's files only (v51: the
    // 1-hour ones)
    if (iv === FAULT_IV && world.gmoDelayOnce > 0 && klineFileEnded(date, clock)) {
      clock += world.gmoDelayOnce;
      world.gmoDelayOnce = 0;
    }
    const fault = iv === FAULT_IV ? world.gmoFault.get(`${date}|${side}`) : undefined;
    if (fault === "null_once") world.gmoFault.delete(`${date}|${side}`);
    if (fault === "null" || fault === "null_once") return reply({ status: 1, messages: [{ message_code: "ERR-503" }] }, 503);
    if (fault === "maint") return reply({ status: 5, messages: [{ message_code: "ERR-5201", message_string: "MAINTENANCE." }] });
    const file = gmoFile(iv, side, date);
    if (fault === "short") return reply({ ...file, data: file.data.slice(0, -1) });
    if (fault === "close") return reply({ ...file, data: file.data.map((b, k) => (k === file.data.length - 1 ? { ...b, close: (Number(b.close) + 2).toFixed(3) } : b)) });
    return reply(file);
  }
  // Twelve Data's time_series of gold's 1-hour bars, newest first, up to bar world.twelveUpTo. v48: its 30-minute
  // series (interval=30min); any other interval is recorded and answered with an error. v50: its 1-hour series again
  // (GOLD_IV). v52: and its 15-minute series (GOLD_IV15), up to bar world.twelveUpTo15, on world.twelveGrid15 (gtimes15
  // while that is null); each series answers an error while its newest bar is -1 (a read that fails). v54: GOLD_IV its
  // 30-minute series again, and its 1-hour series (GOLD_IV1H) up to bar world.twelveUpTo1h, on world.twelveGrid1h
  if (url.startsWith("https://api.twelvedata.com/time_series")) {
    world.twelveCalls++;
    const u = new URL(url);
    const iv = u.searchParams.get("interval");
    world.twelveAsked.push(`${u.searchParams.get("symbol")}|${iv}|${u.searchParams.get("outputsize")}`);
    const served = (iv === GOLD_IV && world.twelveUpTo >= 0) || (iv === GOLD_IV15 && world.twelveUpTo15 >= 0) || (iv === GOLD_IV1H && world.twelveUpTo1h >= 0);
    if (u.searchParams.get("symbol") !== "XAU/USD" || !served) return reply({ status: "error", message: "not here" });
    const bars = iv === GOLD_IV15 ? goldBars15(world.twelveUpTo15, world.twelveGrid15 ?? gtimes15) : iv === GOLD_IV1H ? goldBars1h(world.twelveUpTo1h, world.twelveGrid1h ?? gtimes1h) : goldBars(world.twelveUpTo);
    const values = bars.reverse().map((b) => ({ datetime: b.datetime, open: String(b.open), high: String(b.high), low: String(b.low), close: String(b.close) }));
    return reply({ meta: { symbol: "XAU/USD", interval: iv }, values, status: "ok" });
  }
  if (url === "https://api.resend.com/emails") {
    world.sent.push({ to: body.to[0], subject: body.subject, text: body.text });
    return reply({ id: `re_${world.sent.length}` });
  }
  // the app's user behind a Bearer token
  if (url === `${SB}/auth/v1/user`) return reply({ id: world.me, email: `${world.me}@example.test` });
  if (url.startsWith(`${SB}/auth/v1/admin/users/`)) {
    const uid = decodeURIComponent(url.split("/").pop()!);
    const failed = world.failAuthFor.get(uid);
    if (failed !== undefined) return reply({ message: "boom" }, failed);
    return reply({ id: uid, email: `${uid}@example.test` });
  }
  if (!url.startsWith(`${SB}/rest/v1/`)) {
    world.unrouted.push(`${method} ${url.slice(0, 90)}`);
    return new Response("not found", { status: 404 });
  }
  const u = new URL(url);
  const table = u.pathname.slice("/rest/v1/".length);
  const select = u.searchParams.get("select");
  const where = whereOf(u);
  world.requests.push(`${method} ${table}`);
  if (method === "GET") world.reads.push(`${table} ${select ?? "*"}`);
  if (table === "rpc/track_outcomes_sweep_token") return reply("tok");
  if (table === "signal_alert_subscriptions" && method === "GET") return reply(world.subs.filter(where).map((r) => pick(r, select)));
  // the app's ticks: an upsert on (user_id, pair, interval, rule) merging into a row that is there, and the unticks
  if (table === "signal_alert_subscriptions" && method === "POST") {
    const prefer = new Headers(init?.headers).get("Prefer") ?? "";
    world.subPosts.push({ prefer, url, body });
    for (const r of Array.isArray(body) ? body : [body]) {
      const there = world.subs.find((x) => x.user_id === r.user_id && x.pair === r.pair && x.interval === r.interval && x.rule === r.rule);
      if (there) Object.assign(there, r);
      else world.subs.push({ created_at: iso(clock), ...r });
    }
    return empty(201);
  }
  if (table === "signal_alert_subscriptions" && method === "DELETE") {
    world.subDeletes.push(url);
    world.subs = world.subs.filter((r) => !where(r));
    return empty(204);
  }
  if (table === "signal_events" && method === "GET") return reply([]);
  if (table === "profiles" && method === "GET") {
    const uid = u.searchParams.get("id")!.slice(3);
    return world.failPlanFor.has(uid) ? reply({ message: "boom" }, 503) : reply([{ plan: "light" }]);
  }
  // v43: the index of the kept files (kline-direct.ts), as the migration's SQL gives it (keptIndexModel); v51: asked
  // for by no chart (world.indexCalls stays empty)
  if (table === "rpc/gmo_kline_index" && method === "POST") {
    world.indexCalls.push(body);
    if (world.failIndex === "throw") throw new TypeError(`error sending request for url (${url})`);
    if (world.failIndex !== null) return reply({ code: "PGRST202", message: "Could not find the function" }, world.failIndex);
    const text = JSON.stringify(world.indexRows !== null ? world.indexRows : keptIndexModel(body));
    world.dbBytes += text.length;
    return new Response(text, { status: 200, headers: { "Content-Type": "application/json" } });
  }
  if (table === "gmo_kline_files") {
    if (method === "GET") {
      world.klineGets.push(u.search);
      if (world.failPreload && u.search.includes("select=price_type,date_key,body")) return reply({ message: "boom" }, 500);
      const text = JSON.stringify([...world.klineFiles.values()].filter(where).map((r) => pick(r, select)));
      world.dbBytes += text.length;
      return new Response(text, { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (method === "POST") {
      world.klineFiles.set(`${body.symbol}|${body.price_type}|${body.interval}|${body.date_key}`, body);
      return empty(201);
    }
  }
  // (v48: gold's '30min' row; v50: its '1h' row again; v52: and its '15min' row, world.gold15; v54: its '30min' row
  // again, and its '1h' row, world.gold1h; the reads of any gold row are recorded)
  if (table === "live_chart_fallback" && method === "GET") {
    if (u.searchParams.get("pair") === "eq.XAU/USD") world.goldReadIntervals.push(u.searchParams.get("interval") ?? "");
    const ivq = u.searchParams.get("interval");
    const row = u.searchParams.get("pair") !== "eq.XAU/USD" ? null : ivq === `eq.${GOLD_IV}` ? world.gold : ivq === `eq.${GOLD_IV15}` ? world.gold15 : ivq === `eq.${GOLD_IV1H}` ? world.gold1h : null;
    return reply(row ? [pick(row, select)] : []);
  }
  // a Twelve Data read stored for the chart (the run keeps it in the chart's shape), and the day's count taken
  if (table === "live_chart_fallback" && method === "POST") {
    if (body.pair === "XAU/USD") world.goldPostIntervals.push(String(body.interval));
    if (body.pair === "XAU/USD" && body.interval === GOLD_IV) world.gold = { bars: body.bars, fetched_at: body.fetched_at };
    if (body.pair === "XAU/USD" && body.interval === GOLD_IV15) world.gold15 = { bars: body.bars, fetched_at: body.fetched_at };
    if (body.pair === "XAU/USD" && body.interval === GOLD_IV1H) world.gold1h = { bars: body.bars, fetched_at: body.fetched_at };
    return empty(201);
  }
  if (table === "rpc/take_twelve_data_credit" && method === "POST") {
    world.twelveCredits++;
    return reply(true);
  }
  if (table === "signal_alerts") {
    if (method === "GET" && world.failAlertsRead) return reply({ message: "boom" }, 503);
    if (method === "GET") return reply(world.alerts.filter(where).map((r) => pick(r, select)));
    if (method === "POST") {
      const key = (r: Row) => [r.user_id, r.kind, r.pair, r.interval, Date.parse(String(r.bar_time)), r.side, r.rule].join("|");
      if (world.alerts.some((r) => key(r) === key(body))) return reply([], 201);
      const row = { ...body, id: `alert-${++world.ids}` };
      world.alerts.push(row);
      return reply([{ id: row.id }], 201);
    }
    if (method === "PATCH") {
      for (const r of world.alerts.filter(where)) Object.assign(r, body);
      return empty(204);
    }
  }
  world.unrouted.push(`${method} ${table}?${u.searchParams.toString().slice(0, 90)}`);
  return reply([], 200);
};

type Handler = (req: Request) => Promise<Response>;
type Read = Record<string, unknown> & { pair?: string; interval?: string; signals?: string[]; fade?: Record<string, unknown> };
type Summary = Record<string, unknown> & { reads?: Read[] };

const INDEX = "../../supabase/functions/signal-alerts/index.ts";
const INDICATORS = "../../supabase/functions/signal-alerts/indicators.ts";

describe("v43 the fade in the function, each pair on its own chart (the five pairs' 5-minute, gold's 1-hour; v51: the five pairs' and gold's 1-hour; v54: the five pairs' 1-hour, gold's 30-minute): the real index.ts over fake tables (spec 2.4, 2.5, 3.2, 3.4, 3.6 and 7.1)", () => {
  let captured: Handler | null = null;
  const realSetTimeout = globalThis.setTimeout;
  beforeAll(() => {
    vi.stubGlobal("Deno", {
      env: {
        get: (k: string) =>
          ({ SUPABASE_URL: SB, SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc", RESEND_API_KEY: "re_test", ...(world.twelveKey ? { TWELVE_DATA_API_KEY: "td_test" } : {}) } as Record<string, string>)[k],
      },
      serve: (h: Handler) => {
        captured = h;
      },
    });
    vi.stubGlobal("fetch", fakeFetch);
    // the function's sleeps (GMO a request at a time, Resend two a second) pass at once, the clock moved on by them
    vi.stubGlobal("setTimeout", (fn: () => void, ms?: number) => {
      clock += Math.max(0, ms ?? 0);
      return realSetTimeout(fn, 0);
    });
    vi.spyOn(Date, "now").mockImplementation(() => clock);
    // (absent in the test DOM, always there in Deno)
    const signal = AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal };
    if (typeof signal.timeout !== "function") signal.timeout = () => new AbortController().signal;
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  beforeEach(() => resetWorld());

  // one import of the module is one instance: nothing of an earlier one's memory is in it
  const instance = async (): Promise<Handler> => {
    vi.resetModules();
    captured = null;
    await import(/* @vite-ignore */ INDEX);
    if (!captured) throw new Error("the function did not start");
    return captured;
  };
  // a run of the "indicators" mode at `at`
  const sweep = async (h: Handler, at: number): Promise<Summary> => {
    clock = at;
    const res = await h(new Request("https://fn.test/signal-alerts", { method: "POST", headers: { "x-sweep-token": "tok", "Content-Type": "application/json" }, body: JSON.stringify({ mode: "indicators" }) }));
    expect(res.status).toBe(200);
    const text = await res.text();
    // no run's record holds a follower, an address or a row id
    for (const no of ["userA", "userB", "userC", "userZ", "example.test", "alert-", "user_id"]) expect(text, no).not.toContain(no);
    return JSON.parse(text) as Summary;
  };
  const fresh = async (at: number) => sweep(await instance(), at);
  // a second into minute `minute` after bar i's close on the chart `iv` (the cron's run reads its clock a second into
  // the minute). v51: the pairs' chart, "1h", the default of these helpers (v43 to v50: "5min")
  const at = (i: number, minute: number, iv = "1h") => TIMES_OF[iv][i] + STEP_OF[iv] + minute * MIN + 1_000;
  const follow = (user: string, lang = "ja", pair = "USD/JPY", interval = "1h", rule = "macdx") => ({ user_id: user, pair, interval, lang, rule });
  // the judged chart's entry of a run's record, its signals the fade's alone
  const judged = (s: Summary, pair = "USD/JPY", iv = "1h"): Read | undefined => {
    const r = (s.reads ?? []).find((x) => x.pair === pair && x.interval === iv && typeof x.fade === "object" && x.fade !== null);
    return r ? { ...r, signals: (r.signals ?? []).filter((x) => x.startsWith("macdx")) } : undefined;
  };
  const readOf = (s: Summary, pair = "USD/JPY", iv = "1h") => (s.reads ?? []).find((x) => x.pair === pair && x.interval === iv);
  const mails = () => world.sent.map((m) => `${m.to.split("@")[0]}: ${m.subject}`);
  const alertsOf = (rule: string) => world.alerts.filter((r) => r.rule === rule);
  // nothing the function asked for went unanswered, no read took every column, the alerts were read by user and side
  // only, and nothing of v9's ride tables was asked for (spec 3.2 and 7.1: nothing read or written each minute, no state
  // row)
  const clean = () => {
    expect(world.unrouted).toEqual([]);
    for (const r of world.reads) {
      expect(r, r).not.toMatch(/ \*$/);
      if (r.startsWith("signal_alerts ")) expect(r).toBe("signal_alerts user_id,side");
    }
    expect(world.requests.filter((r) => /macd_ride/.test(r))).toEqual([]);
  };

  it("v51: a pair's 1-hour close judged at minutes 0, 3 and 5 by fresh instances (v43 to v50: its 5-minute close at 0, 1 and 3): one email a follower, the same price (the bar's 1-hour bid close for a SELL, from the run's own 1-hour read, fadeQuotes), the row of spec 3.4 under the '1h' v15 id (gold's since v50; v49 and v50: the '5min' one; v43 to v48: v13)", async () => {
    world.subs = [follow("userA"), follow("userB"), follow("userC", "en")];
    const s0 = await fresh(at(I_SELL, 0));
    const want = pairSig(I_SELL);
    expect(want.interval).toBe("1h");
    expect(judged(s0)).toMatchObject({
      pair: "USD/JPY", interval: "1h", bars: 600, newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"],
      fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) },
    });
    expect(Object.keys(judged(s0)!.fade!).sort()).toEqual(["entry", "fresh", "price"]);
    expect(s0).toMatchObject({ sent: 3 });
    expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "SELL")}`, `userB: ${subjectJa("ドル/円", "SELL")}`, `userC: ${subjectEn("USD/JPY", "SELL")}`]);
    // the mail as the spec words it, from the chart's own bars and GMO's bid close of the bar
    expect(world.sent[0].text).toBe(textJa(want, "ドル/円", 3, 3));
    expect(world.sent[1].text).toBe(world.sent[0].text);
    expect(world.sent[2].text).toBe(textEn(want, 3, 3));
    // the rows: the bar's open and close (the open plus an hour), the price in, no stop and no target, the 1-hour
    // chart, the '1h' id
    expect(alertsOf(N1H)).toHaveLength(3);
    for (const r of alertsOf(N1H)) {
      expect(r).toMatchObject({
        kind: "signal", pair: "USD/JPY", interval: "1h", bar_time: iso(htimes[I_SELL]), closed_at: iso(htimes[I_SELL] + H), side: "SELL",
        entry: bid(closes[I_SELL]), stop: null, target: null, rule: N1H, status: "sent", event_id: null,
      });
    }
    expect(alertsOf(N5)).toEqual([]);
    expect(alertsOf(N15)).toEqual([]);
    // nothing else was mailed or written (no other rule is followed here)
    expect(world.alerts).toHaveLength(3);
    // minutes 3 and 5, fresh instances: the same bar judged again, the same decision and price, nobody mailed twice
    for (const m of [3, 5]) {
      const s = await fresh(at(I_SELL, m));
      expect(judged(s), `minute ${m}`).toMatchObject({ newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(s.sent ?? 0).toBe(0);
    }
    expect(world.sent).toHaveLength(3);
    expect(world.alerts).toHaveLength(3);
    // minutes 1, 2 and 4: the 1-hour chart is not read (v43 to v50's 5-minute chart was, at minute 1)
    for (const m of [1, 2, 4]) expect(readOf(await fresh(at(I_SELL, m))), `minute ${m}`).toBeUndefined();
    // the price came from the 1-hour read: GMO's 1-hour files were read and kept, never its 5-minute or 15-minute ones;
    // the 5-minute direct way's index never asked for
    expect(world.gmoCalls).toBeGreaterThan(0);
    expect([...world.klineFiles.values()].map((r) => r.interval).filter((v, k, a) => a.indexOf(v) === k)).toEqual(["1hour"]);
    expect(world.indexCalls).toEqual([]);
    clean();
  });

  it("a BUY: the ask close of the bar; the mail and the row say it (v51: on the 1-hour chart)", async () => {
    world.subs = [follow("userA"), follow("userC", "en")];
    const s0 = await fresh(at(I_BUY, 0));
    expect(judged(s0)).toMatchObject({ newest: iso(htimes[I_BUY]), signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY", price: ask(closes[I_BUY]) } });
    expect(world.sent.map((m) => m.text)).toEqual([textJa(pairSig(I_BUY), "ドル/円", 3, 3), textEn(pairSig(I_BUY), 3, 3)]);
    expect(alertsOf(N1H).map((r) => [r.side, r.entry, r.stop, r.target, r.interval, r.closed_at])).toEqual([
      ["BUY", ask(closes[I_BUY]), null, null, "1h", iso(htimes[I_BUY] + H)],
      ["BUY", ask(closes[I_BUY]), null, null, "1h", iso(htimes[I_BUY] + H)],
    ]);
    clean();
  });

  it("a close with no entry: nothing mailed, the record says so (fresh, no entry, no price)", async () => {
    world.subs = [follow("userA")];
    expect(entryAt(I_SELL + 1)).toBeNull();
    const s0 = await fresh(at(I_SELL + 1, 0));
    expect(judged(s0)).toMatchObject({ newest: iso(htimes[I_SELL + 1]), signals: [], fade: { fresh: true, entry: null, price: null } });
    expect(world.sent).toEqual([]);
    expect(world.alerts).toEqual([]);
    clean();
  });

  it("a follower whose address lookup failed gets no row and is mailed when the bar is judged again (v51: minute 5, a fresh instance); the failure alone does not unsettle the bar on a warm instance (minute 3)", async () => {
    world.subs = [follow("userA"), follow("userB")];
    world.failAuthFor.set("userB", 503);
    const h = await instance();
    const s0 = await sweep(h, at(I_BUY, 0));
    expect(judged(s0)).toMatchObject({ signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY", unsent: ["lookup_failed"] } });
    expect(s0).toMatchObject({ sent: 1, lookup_failed: 1 });
    expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "BUY")}`]);
    expect(alertsOf(N1H).map((r) => r.user_id)).toEqual(["userA"]);
    world.failAuthFor.delete("userB");
    // the same instance at minute 3: the bar is held judged (a lookup that failed does not unsettle it)
    const w3 = await sweep(h, at(I_BUY, 3));
    expect(readOf(w3)).toMatchObject({ skipped: "judged" });
    expect(world.sent).toHaveLength(1);
    // a fresh instance at minute 5 judges it again: the follower is mailed, the same mail
    const s5 = await fresh(at(I_BUY, 5));
    expect(judged(s5)).toMatchObject({ signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY" } });
    expect(judged(s5)!.fade).not.toHaveProperty("unsent");
    expect(s5).not.toHaveProperty("lookup_failed");
    expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "BUY")}`, `userB: ${subjectJa("ドル/円", "BUY")}`]);
    expect(world.sent[1].text).toBe(world.sent[0].text);
    expect(alertsOf(N1H).map((r) => r.user_id)).toEqual(["userA", "userB"]);
    clean();
  });

  it("one side a bar: a row of the other side at the bar under the fade's id — nothing mailed, the record says other_side, and the bar stays judged; v51: a row of another id on the same 1-hour bar (v40's 96% one), or gold's row under the same '1h' id, is not the other side", async () => {
    world.subs = [follow("userA")];
    // a SELL row at the BUY bar (as a feed that changed the closed bars between two judgings could leave)
    world.alerts.push({
      id: "alert-planted", user_id: "userZ", kind: "signal", pair: "USD/JPY", interval: "1h", bar_time: iso(htimes[I_BUY]), closed_at: iso(htimes[I_BUY] + H),
      side: "SELL", entry: 150, stop: null, target: null, rule: N1H, status: "sent",
    });
    const h = await instance();
    const s0 = await sweep(h, at(I_BUY, 0));
    expect(judged(s0)).toMatchObject({ signals: [], fade: { fresh: true, entry: "BUY", price: ask(closes[I_BUY]), other_side: true } });
    expect(judged(s0)!.fade).not.toHaveProperty("error");
    expect(world.sent).toEqual([]);
    expect(world.alerts).toHaveLength(1);
    // (nobody was looked up)
    expect(world.requests.filter((r) => r === "GET profiles")).toEqual([]);
    // held judged: the same instance does not judge it again at minute 3
    const s3 = await sweep(h, at(I_BUY, 3));
    expect(readOf(s3)).toMatchObject({ skipped: "judged" });
    // a row of another rule's id on the same 1-hour bar (v40 to v42's 96% fade on '1h', macdx_..._fade96of120_in_v11,
    // wrote its rows on this chart), and gold's row of the bar under the '1h' id the pairs share with it from v51 (a
    // row's pair tells them apart), are not the other side
    resetWorld();
    world.subs = [follow("userA")];
    world.alerts.push(
      { id: "alert-other", user_id: "userZ", kind: "signal", pair: "USD/JPY", interval: "1h", bar_time: iso(htimes[I_BUY]), side: "SELL", rule: V11, status: "sent" },
      { id: "alert-gold", user_id: "userZ", kind: "signal", pair: "XAU/USD", interval: "1h", bar_time: iso(htimes[I_BUY]), side: "SELL", rule: N1H, status: "sent" },
    );
    const t0 = await fresh(at(I_BUY, 0));
    expect(judged(t0)).toMatchObject({ signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY" } });
    expect(judged(t0)!.fade).not.toHaveProperty("other_side");
    expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "BUY")}`]);
    expect(alertsOf(N1H).map((r) => [r.pair, r.user_id, r.side])).toEqual([["XAU/USD", "userZ", "SELL"], ["USD/JPY", "userA", "BUY"]]);
    clean();
  });

  it("one side a bar holds when the bar's rows cannot be read: nothing mailed, an error, the bar left unsettled; read again at the next read (v51: minute 3), other_side", async () => {
    world.subs = [follow("userA")];
    // a SELL row at the BUY bar, and signal_alerts answering its read with a 503 (its inserts would still work)
    world.alerts.push({
      id: "alert-planted", user_id: "userZ", kind: "signal", pair: "USD/JPY", interval: "1h", bar_time: iso(htimes[I_BUY]), closed_at: iso(htimes[I_BUY] + H),
      side: "SELL", entry: 150, stop: null, target: null, rule: N1H, status: "sent",
    });
    world.failAlertsRead = true;
    const h = await instance();
    const s0 = await sweep(h, at(I_BUY, 0));
    // (an unread table is not "no row of either side": the read throws before anything is mailed or claimed)
    expect(judged(s0)).toMatchObject({ signals: [], fade: { fresh: true, entry: "BUY", price: ask(closes[I_BUY]), error: "failed" } });
    expect(judged(s0)!.fade).not.toHaveProperty("other_side");
    expect(world.sent).toEqual([]);
    expect(world.alerts.map((r) => r.side)).toEqual(["SELL"]);
    expect(world.requests.filter((r) => r === "GET profiles" || r === "POST signal_alerts")).toEqual([]);
    // minute 3, the same instance, the table read again: the bar was left unsettled, so it is judged again, and the row
    // of the other side is seen: nothing mailed, other_side, no error, and the bar held judged from then on
    world.failAlertsRead = false;
    const s3 = await sweep(h, at(I_BUY, 3));
    expect(judged(s3)).toMatchObject({ newest: iso(htimes[I_BUY]), signals: [], fade: { fresh: true, entry: "BUY", other_side: true } });
    expect(judged(s3)!.fade).not.toHaveProperty("error");
    expect(world.sent).toEqual([]);
    const s5 = await sweep(h, at(I_BUY, 5));
    expect(readOf(s5)).toMatchObject({ skipped: "judged" });
    expect(world.alerts.map((r) => r.side)).toEqual(["SELL"]);
    // with no row of the other side: the unread table at minute 0 mails nothing; minute 3 mails the follower once
    resetWorld();
    world.subs = [follow("userA")];
    world.failAlertsRead = true;
    const g = await instance();
    const t0 = await sweep(g, at(I_BUY, 0));
    expect(judged(t0)).toMatchObject({ signals: [], fade: { fresh: true, entry: "BUY", error: "failed" } });
    expect(world.sent).toEqual([]);
    expect(world.alerts).toEqual([]);
    world.failAlertsRead = false;
    const t3 = await sweep(g, at(I_BUY, 3));
    expect(judged(t3)).toMatchObject({ signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY", price: ask(closes[I_BUY]) } });
    expect(judged(t3)!.fade).not.toHaveProperty("error");
    expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "BUY")}`]);
    expect(alertsOf(N1H).map((r) => [r.user_id, r.side])).toEqual([["userA", "BUY"]]);
    clean();
  });

  it("v51: not fresh at 31 minutes: nothing (fade.fresh false); fresh at 29 minutes: mailed (freshFor('1h') is 30 minutes, as v40 to v42's 1-hour pairs'; v43 to v50: freshFor('5min'), 10 minutes)", async () => {
    expect(freshFor("1h")).toBe(30 * MIN);
    world.subs = [follow("userA")];
    // A run never judges a pair's 1-hour close more than about 5 minutes after it (GMO's chart is judged at minutes 0,
    // 3 and 5 only), so the window is moved instead: freshFor as index.ts takes it gives `less` minutes less, so a
    // judging a second after the close is held against the window as one `less` minutes after it (gold, on '30min' from
    // v54, is not followed here)
    const withWindowLess = async (less: number) => {
      vi.doMock(INDICATORS, async (importOriginal) => {
        const real = await importOriginal<Record<string, unknown>>();
        const realFresh = real.freshFor as (iv: string) => number;
        return { ...real, freshFor: (iv: string) => (iv === "1h" ? realFresh(iv) - less * MIN : realFresh(iv)) };
      });
      try {
        return await fresh(at(I_SELL, 0));
      } finally {
        vi.doUnmock(INDICATORS);
      }
    };
    // 31 minutes: not fresh
    const s31 = await withWindowLess(31);
    expect(judged(s31)).toMatchObject({ signals: [], fade: { fresh: false, entry: null, price: null } });
    expect(world.sent).toEqual([]);
    expect(world.alerts).toEqual([]);
    // 29 minutes: fresh, mailed
    const s29 = await withWindowLess(29);
    expect(judged(s29)).toMatchObject({ signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
    expect(world.sent).toHaveLength(1);
    // the window as it is: the same close is fresh at minute 5, and nobody is mailed twice
    const s5 = await fresh(at(I_SELL, 5));
    expect(judged(s5)).toMatchObject({ signals: ["macdx:SELL"], fade: { fresh: true } });
    expect(world.sent).toHaveLength(1);
    clean();
  });

  it("no price: nothing mailed, no_price, and the bar left unsettled, so the same instance judges it again at the next read (v51: minute 3) and mails it", async () => {
    // GMO's bars come with both sides or not at all (parseKlines, mergeSides), so the bar's quote cannot go missing in
    // a read; the price is made to fail instead, until it is let through
    let broken = true;
    vi.doMock(INDICATORS, async (importOriginal) => {
      const real = await importOriginal<Record<string, unknown>>();
      const paid = real.ridePaidAt as (side: "BUY" | "SELL", q: QuoteCandle) => number;
      return { ...real, ridePaidAt: (side: "BUY" | "SELL", q: QuoteCandle) => (broken ? Number.NaN : paid(side, q)) };
    });
    try {
      world.subs = [follow("userA")];
      const h = await instance();
      const s0 = await sweep(h, at(I_SELL, 0));
      expect(judged(s0)).toMatchObject({ signals: [], fade: { fresh: true, entry: "SELL", price: null, error: "no_price" } });
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      broken = false;
      // minute 3, the same instance: not held judged, so read and judged again
      const s3 = await sweep(h, at(I_SELL, 3));
      expect(judged(s3)).toMatchObject({ newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(judged(s3)!.fade).not.toHaveProperty("error");
      expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "SELL")}`]);
      // settled now: minute 5 skips it
      const s5 = await sweep(h, at(I_SELL, 5));
      expect(readOf(s5)).toMatchObject({ skipped: "judged" });
      expect(world.sent).toHaveLength(1);
    } finally {
      vi.doUnmock(INDICATORS);
    }
    clean();
  });

  it("nobody follows the chart under 'macdx' (another rule on the same chart): nothing of the fade is done or said", async () => {
    world.subs = [{ user_id: "userA", pair: "USD/JPY", interval: "1h", lang: "ja", rule: "ultra" }];
    const s0 = await fresh(at(I_SELL, 0));
    const r = readOf(s0)!;
    expect(r).toMatchObject({ pair: "USD/JPY", interval: "1h", newest: iso(htimes[I_SELL]) });
    expect(r).not.toHaveProperty("fade");
    expect((r.signals ?? []).filter((x) => x.startsWith("macdx"))).toEqual([]);
    expect(alertsOf(N1H)).toEqual([]);
    clean();
  });

  it("v51: a '1h' follower is mailed while the same pair's '5min' and '15min' followers (v43 to v50's rows, and v41 and v42's '15min') are not: USD/JPY's 'macdx' is read on its 1-hour chart only", async () => {
    world.subs = [follow("userA"), follow("userB", "ja", "USD/JPY", "5min"), follow("userC", "ja", "USD/JPY", "15min")];
    const s0 = await fresh(at(I_SELL, 0));
    expect(s0.subscriptions).toBe(1);
    expect(judged(s0)).toMatchObject({ signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL" } });
    expect((s0.reads ?? []).filter((r) => r.pair === "USD/JPY").map((r) => r.interval)).toEqual(["1h"]);
    expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "SELL")}`]);
    expect(alertsOf(N1H).map((r) => [r.user_id, r.interval])).toEqual([["userA", "1h"]]);
    expect(alertsOf(N5)).toEqual([]);
    expect(alertsOf(N15)).toEqual([]);
    // the old rows alone: nobody is read as a follower, nothing is read or mailed
    resetWorld();
    world.subs = [follow("userB", "ja", "USD/JPY", "5min"), follow("userC", "ja", "USD/JPY", "15min")];
    const t0 = await fresh(at(I_SELL, 0));
    expect(t0.subscriptions).toBe(0);
    expect(world.gmoCalls).toBe(0);
    expect(world.sent).toEqual([]);
    clean();
  });

  // ---- v41's 1-hour pairs (EUR/JPY, AUD/JPY, EUR/USD): from v43 on their 5-minute chart, as USD/JPY and AUD/USD, under
  // v13; their '1h' rows (and the '15min' ones) made no follower. v46: EUR/JPY on its 15-minute chart. v51: every pair
  // on its 1-hour chart again, as v40 to v42 read these three (the price from the read of the pair's own chart,
  // fadeQuotes under `AUD/JPY|1h`), under the '1h' v15 id; their '5min' rows (and EUR/JPY's '15min' ones) make no
  // follower. These stand on AUD/JPY (a yen pair of the same digits; the fake GMO gives it the same waves)

  it("v51: AUD/JPY on its 1-hour chart (v41 and v42's; v43 to v50: its 5-minute chart), judged at minutes 0, 3 and 5 by fresh instances under the '1h' v15 id: one email a follower, the 1-hour bar's bid close; minutes 1, 2 and 4 read nothing; GMO's 1-hour files only", async () => {
    world.subs = [follow("userA", "ja", "AUD/JPY"), follow("userC", "en", "AUD/JPY")];
    const s0 = await fresh(at(I_SELL, 0));
    const want = pairSig(I_SELL, "AUD/JPY");
    expect(want.interval).toBe("1h");
    expect(judged(s0, "AUD/JPY")).toMatchObject({
      pair: "AUD/JPY", interval: "1h", bars: 600, newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"],
      fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) },
    });
    expect(mails()).toEqual([`userA: ${subjectJa("豪ドル/円", "SELL")}`, `userC: ${subjectEn("AUD/JPY", "SELL")}`]);
    expect(world.sent[0].text).toBe(textJa(want, "豪ドル/円", 3, 3));
    expect(world.sent[1].text).toBe(textEn(want, 3, 3));
    // the rows: the bar's open and close (the open plus an hour), '1h', the '1h' v15 id; nothing under the '5min' or
    // '15min' one, nor under v40's v11
    expect(alertsOf(N1H)).toHaveLength(2);
    expect(alertsOf(N5)).toEqual([]);
    expect(alertsOf(N15)).toEqual([]);
    expect(alertsOf(V11)).toEqual([]);
    for (const r of alertsOf(N1H)) {
      expect(r).toMatchObject({
        kind: "signal", pair: "AUD/JPY", interval: "1h", bar_time: iso(htimes[I_SELL]), closed_at: iso(htimes[I_SELL] + H), side: "SELL",
        entry: bid(closes[I_SELL]), stop: null, target: null, rule: N1H, status: "sent",
      });
    }
    for (const m of [3, 5]) {
      const s = await fresh(at(I_SELL, m));
      expect(judged(s, "AUD/JPY"), `minute ${m}`).toMatchObject({ newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(s.sent ?? 0).toBe(0);
    }
    expect(world.sent).toHaveLength(2);
    for (const m of [1, 2, 4]) expect(readOf(await fresh(at(I_SELL, m)), "AUD/JPY"), `minute ${m}`).toBeUndefined();
    // GMO's 1-hour files were read, never its 5-minute or 15-minute ones
    expect([...world.klineFiles.values()].map((r) => r.interval).filter((v, k, a) => a.indexOf(v) === k)).toEqual(["1hour"]);
    expect(world.indexCalls).toEqual([]);
    clean();
  });

  it("v51: at the hour's close AUD/JPY's '5min' row (v43 to v50's) makes no follower and its 5-minute chart is not read for the fade; its '1h' follower is mailed from the 1-hour bar (v43 to v50: the other way round)", async () => {
    // at the hour's close the 5-minute, 15-minute and 1-hour charts are all due
    expect(gmoIntervalsDue(at(I_SELL, 0))).toEqual(expect.arrayContaining(["5min", "15min", "1h"]));
    // the '5min' row alone: no follower, nothing read
    world.subs = [follow("userB", "ja", "AUD/JPY", "5min")];
    const t0 = await fresh(at(I_SELL, 0));
    expect(t0.subscriptions).toBe(0);
    expect(world.gmoCalls).toBe(0);
    expect(world.sent).toEqual([]);
    // with the '1h' twin: the 1-hour chart alone is read and judged, the '5min' follower is not mailed
    resetWorld();
    world.subs = [follow("userB", "ja", "AUD/JPY", "5min"), follow("userA", "ja", "AUD/JPY")];
    const s0 = await fresh(at(I_SELL, 0));
    expect(s0.subscriptions).toBe(1);
    expect((s0.reads ?? []).filter((r) => r.pair === "AUD/JPY").map((r) => r.interval)).toEqual(["1h"]);
    expect(judged(s0, "AUD/JPY")).toMatchObject({ newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
    expect(mails()).toEqual([`userA: ${subjectJa("豪ドル/円", "SELL")}`]);
    expect(alertsOf(N1H).map((r) => [r.user_id, r.interval])).toEqual([["userA", "1h"]]);
    expect(alertsOf(N5)).toEqual([]);
    expect([...world.klineFiles.values()].map((r) => r.interval).filter((v, k, a) => a.indexOf(v) === k)).toEqual(["1hour"]);
    clean();
  });

  it("a 15-minute read of AUD/JPY (followed under another rule, 'emarm') neither judges the fade nor prices it: its record has no fade, and the 1-hour chart's judging takes the 1-hour bar's price (v51: as v42 held for EUR/JPY; v43 to v50: the 5-minute chart's)", async () => {
    expect(isMacdhChart("AUD/JPY", "15min")).toBe(false);
    // the 1-hour bar judged here lies inside the 15-minute grid (2026-07-01 to 2026-08-07 06:45 UTC), so GMO's
    // 15-minute file at its close holds 600 closed bars and the 15-minute read gets as far as the judging (I_SELL's
    // 1-hour bar, 2026-08-21, is past that grid). It is the one 1-hour entry inside that grid late enough for the
    // 1-hour read's 600 bars (v42's bar, a BUY at 100% too): AUD/JPY's bar opened 2026-08-07 05:00 UTC (a Friday), a
    // BUY at the pane's bottom, the next bar an hour on
    const j = 648;
    expect(iso(htimes[j])).toBe("2026-08-07T05:00:00.000Z");
    expect(entryAt(j)).toMatchObject({ zside: "bottom", side: "BUY" });
    expect(htimes[j + 1] - htimes[j]).toBe(H);
    const k15 = indexOf["15min"].get(htimes[j]);
    expect(k15).toBeDefined();
    expect(qtimes[k15! + 4]).toBe(htimes[j] + H);
    world.subs = [follow("userE", "ja", "AUD/JPY", "15min", "emarm"), follow("userA", "ja", "AUD/JPY")];
    // on the hour both charts are read: the 15-minute read is a real read (600 closed bars, the newest the quarter
    // closing on the hour) and no fade chart; the 1-hour one is
    const s0 = await fresh(at(j, 0));
    const q = readOf(s0, "AUD/JPY", "15min")!;
    expect(q).toMatchObject({ pair: "AUD/JPY", interval: "15min", bars: 600, newest: iso(qtimes[k15! + 3]) });
    expect(q).not.toHaveProperty("error");
    expect(q).not.toHaveProperty("fade");
    expect(judged(s0, "AUD/JPY")).toMatchObject({ bars: 600, newest: iso(htimes[j]), signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY", price: ask(closes[j]) } });
    // (the 15-minute bars opened at the 1-hour bar's open and in its last quarter have other closes on this grid: had
    // the 15-minute read priced the fade, the price would differ)
    expect(ask(closes[k15!])).not.toBe(ask(closes[j]));
    expect(ask(closes[k15! + 3])).not.toBe(ask(closes[j]));
    expect(world.sent.filter((m) => m.subject.includes("MACD の逆張り")).map((m) => m.to.split("@")[0])).toEqual(["userA"]);
    expect(alertsOf(N1H).map((r) => [r.user_id, r.interval, r.entry])).toEqual([["userA", "1h", ask(closes[j])]]);
    // a quarter past the hour: only the 15-minute chart is due, read whole; nothing of the fade
    resetWorld();
    world.subs = [follow("userE", "ja", "AUD/JPY", "15min", "emarm"), follow("userA", "ja", "AUD/JPY")];
    const s15 = await fresh(htimes[j] + H + 15 * MIN + 1_000);
    expect((s15.reads ?? []).filter((r) => r.pair === "AUD/JPY").map((r) => r.interval)).toEqual(["15min"]);
    const q15 = readOf(s15, "AUD/JPY", "15min")!;
    expect(q15).toMatchObject({ bars: 600, newest: iso(qtimes[k15! + 4]) });
    expect(q15).not.toHaveProperty("error");
    expect((s15.reads ?? []).some((r) => typeof r.fade === "object")).toBe(false);
    expect(alertsOf(N1H)).toEqual([]);
    clean();
  });

  it("v51 at the switch: rows written up to v50 for the same moment on the pair's old charts (v49 and v50's v15 on '5min' and '15min', v43's v13 on '5min', either side), and gold's row of the bar under the same '1h' id, are other charts' rows and no other side; a follower with a row of the bar under the id in force (the '1h' v15) is not mailed again", async () => {
    world.subs = [follow("userA"), follow("userB")];
    world.alerts.push(
      { id: "alert-v50-5", user_id: "userA", kind: "signal", pair: "USD/JPY", interval: "5min", bar_time: iso(htimes[I_SELL]), side: "BUY", entry: 150, stop: null, target: null, rule: N5, status: "sent" },
      { id: "alert-v50-15", user_id: "userA", kind: "signal", pair: "USD/JPY", interval: "15min", bar_time: iso(htimes[I_SELL]), side: "BUY", entry: 150, stop: null, target: null, rule: N15, status: "sent" },
      { id: "alert-v43", user_id: "userA", kind: "signal", pair: "USD/JPY", interval: "5min", bar_time: iso(htimes[I_SELL]), side: "BUY", entry: 150, stop: null, target: null, rule: V13, status: "sent" },
      { id: "alert-gold", user_id: "userZ", kind: "signal", pair: "XAU/USD", interval: "1h", bar_time: iso(htimes[I_SELL]), side: "BUY", entry: 4150, stop: null, target: null, rule: N1H, status: "sent" },
      { id: "alert-v51", user_id: "userB", kind: "signal", pair: "USD/JPY", interval: "1h", bar_time: iso(htimes[I_SELL]), closed_at: iso(htimes[I_SELL] + H), side: "SELL", entry: bid(closes[I_SELL]), stop: null, target: null, rule: N1H, status: "sent" },
    );
    const s0 = await fresh(at(I_SELL, 0));
    expect(judged(s0)).toMatchObject({ signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL" } });
    expect(judged(s0)!.fade).not.toHaveProperty("other_side");
    expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "SELL")}`]);
    expect(alertsOf(N1H).filter((r) => r.pair === "USD/JPY").map((r) => r.user_id).sort()).toEqual(["userA", "userB"]);
    // judged again at minute 3 by a fresh instance: nobody mailed twice
    await fresh(at(I_SELL, 3));
    expect(world.sent).toHaveLength(1);
    clean();
  });

  it("AUD/JPY's follower whose address lookup failed is mailed at the next judging (v51: minute 5, a fresh instance); a row of the other side under the '1h' v15: nothing, other_side", async () => {
    world.subs = [follow("userA", "ja", "AUD/JPY"), follow("userB", "ja", "AUD/JPY")];
    world.failAuthFor.set("userB", 503);
    const h = await instance();
    const s0 = await sweep(h, at(I_BUY, 0));
    expect(judged(s0, "AUD/JPY")).toMatchObject({ signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY", price: ask(closes[I_BUY]), unsent: ["lookup_failed"] } });
    expect(mails()).toEqual([`userA: ${subjectJa("豪ドル/円", "BUY")}`]);
    world.failAuthFor.delete("userB");
    // the same instance at minute 3: held judged
    expect(readOf(await sweep(h, at(I_BUY, 3)), "AUD/JPY")).toMatchObject({ skipped: "judged" });
    const s5 = await fresh(at(I_BUY, 5));
    expect(judged(s5, "AUD/JPY")).toMatchObject({ signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY" } });
    expect(mails()).toEqual([`userA: ${subjectJa("豪ドル/円", "BUY")}`, `userB: ${subjectJa("豪ドル/円", "BUY")}`]);
    // a row of the other side at the bar under the '1h' v15: nothing mailed, other_side
    resetWorld();
    world.subs = [follow("userA", "ja", "AUD/JPY")];
    world.alerts.push({ id: "alert-planted", user_id: "userZ", kind: "signal", pair: "AUD/JPY", interval: "1h", bar_time: iso(htimes[I_BUY]), side: "SELL", rule: N1H, status: "sent" });
    const t0 = await fresh(at(I_BUY, 0));
    expect(judged(t0, "AUD/JPY")).toMatchObject({ signals: [], fade: { fresh: true, entry: "BUY", other_side: true } });
    expect(world.sent).toEqual([]);
    clean();
  });

  it("per pair, the followers: an AUD/JPY '1h' follower is mailed and its '5min' and '15min' rows are not (dropped by the run's filter; v43 to v50: its '5min' follower, and its '15min' and '1h' rows dropped)", async () => {
    world.subs = [follow("userA", "ja", "AUD/JPY"), follow("userB", "ja", "AUD/JPY", "5min"), follow("userC", "ja", "AUD/JPY", "15min")];
    const s0 = await fresh(at(I_SELL, 0));
    expect(s0.subscriptions).toBe(1);
    expect(mails()).toEqual([`userA: ${subjectJa("豪ドル/円", "SELL")}`]);
    expect(alertsOf(N1H).map((r) => [r.user_id, r.interval])).toEqual([["userA", "1h"]]);
    expect(world.alerts.filter((r) => r.interval !== "1h")).toEqual([]);
    clean();
  });

  // ---- v46 (the owner, 2026-11-30: 「ユーロ円は15分足」): EUR/JPY on its 15-minute chart, read as v41 and v42 read
  // USD/JPY's and AUD/USD's, under v41's v12 with the 15-minute run's paragraph (v49: under v15, the not-measured
  // sentence). v51: EUR/JPY on its 1-hour chart, as every pair and as v40 to v42 (GMO's 1-hour bars right after each
  // hourly close and 3 and 5 minutes after; its kept files through the preload), under the '1h' v15 id

  it("v51: EUR/JPY on its 1-hour chart (v46 to v50: its 15-minute chart), judged at minutes 0, 3 and 5 after the hourly close by fresh instances under the '1h' v15 id: one email a follower, the 1-hour bar's bid close, the not-measured sentence in the mail; minutes 1, 2 and 4 read nothing; GMO's 1-hour files only, the index never asked for", async () => {
    world.subs = [follow("userA", "ja", "EUR/JPY"), follow("userC", "en", "EUR/JPY")];
    const s0 = await fresh(at(I_SELL, 0));
    const want = pairSig(I_SELL, "EUR/JPY");
    expect(want.interval).toBe("1h");
    expect(judged(s0, "EUR/JPY")).toMatchObject({
      pair: "EUR/JPY", interval: "1h", bars: 600, newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"],
      fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) },
    });
    expect(mails()).toEqual([`userA: ${subjectJa("ユーロ/円", "SELL")}`, `userC: ${subjectEn("EUR/JPY", "SELL")}`]);
    expect(world.sent[0].text).toBe(textJa(want, "ユーロ/円", 3, 3));
    expect(world.sent[1].text).toBe(textEn(want, 3, 3));
    // v49: the not-measured sentence, not a run's paragraph (v46 to v48: the 15-minute run's)
    expect(world.sent[0].text).toContain(PAIR9_JA);
    for (const tf of ["15min", "1h"] as const) expect(world.sent[0].text).not.toContain(fadeMeasuredLine("ja", "EUR/JPY", tf));
    // the rows: the bar's open and close (the open plus an hour), '1h', the '1h' v15; nothing under the 5-minute or
    // 15-minute id
    expect(alertsOf(N1H)).toHaveLength(2);
    expect(alertsOf(N5)).toEqual([]);
    expect(alertsOf(N15)).toEqual([]);
    for (const r of alertsOf(N1H)) {
      expect(r).toMatchObject({
        kind: "signal", pair: "EUR/JPY", interval: "1h", bar_time: iso(htimes[I_SELL]), closed_at: iso(htimes[I_SELL] + H), side: "SELL",
        entry: bid(closes[I_SELL]), stop: null, target: null, rule: N1H, status: "sent",
      });
    }
    for (const m of [3, 5]) {
      const s = await fresh(at(I_SELL, m));
      expect(judged(s, "EUR/JPY"), `minute ${m}`).toMatchObject({ newest: iso(htimes[I_SELL]), signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(s.sent ?? 0).toBe(0);
    }
    expect(world.sent).toHaveLength(2);
    for (const m of [1, 2, 4]) expect(readOf(await fresh(at(I_SELL, m)), "EUR/JPY"), `minute ${m}`).toBeUndefined();
    // GMO's 1-hour files were read, never its 5-minute or 15-minute ones; the 5-minute direct way's index never asked for
    expect([...world.klineFiles.values()].map((r) => r.interval).filter((v, k, a) => a.indexOf(v) === k)).toEqual(["1hour"]);
    expect(world.indexCalls).toEqual([]);
    clean();
  });

  it("v51: EUR/JPY's '15min' row (v46 to v50's) and '5min' row (v43 to v45's) make no follower; its '1h' row is mailed, from the 1-hour chart alone (no 5-minute or 15-minute read of EUR/JPY for the fade)", async () => {
    // the hour's close of the BUY: the 5-minute, 15-minute and 1-hour charts all due
    const t = at(I_BUY, 0);
    expect(gmoIntervalsDue(t)).toEqual(expect.arrayContaining(["5min", "15min", "1h"]));
    world.subs = [follow("userB", "ja", "EUR/JPY", "5min"), follow("userC", "ja", "EUR/JPY", "15min"), follow("userA", "ja", "EUR/JPY")];
    const s0 = await fresh(t);
    expect(s0.subscriptions).toBe(1);
    expect((s0.reads ?? []).filter((r) => r.pair === "EUR/JPY").map((r) => r.interval)).toEqual(["1h"]);
    expect(judged(s0, "EUR/JPY")).toMatchObject({ newest: iso(htimes[I_BUY]), signals: ["macdx:BUY"], fade: { fresh: true, entry: "BUY", price: ask(closes[I_BUY]) } });
    expect(mails()).toEqual([`userA: ${subjectJa("ユーロ/円", "BUY")}`]);
    expect(alertsOf(N1H).map((r) => [r.user_id, r.interval])).toEqual([["userA", "1h"]]);
    expect(alertsOf(N15)).toEqual([]);
    expect(alertsOf(N5)).toEqual([]);
    // the old rows alone: nobody is read as a follower, nothing is read or mailed
    resetWorld();
    world.subs = [follow("userB", "ja", "EUR/JPY", "5min"), follow("userC", "ja", "EUR/JPY", "15min")];
    const t0 = await fresh(t);
    expect(t0.subscriptions).toBe(0);
    expect(world.gmoCalls).toBe(0);
    expect(world.sent).toEqual([]);
    clean();
  });

  // ---- gold: v40's chart, reads and id (Twelve Data's stored 1-hour bars, from a minute after the close to :29); v48:
  // its 30-minute chart (Twelve Data's 30-minute series, from a minute after the close to 20 minutes after it), v14

  // v48 (the owner, 2026-12-02: 「金は30分足で判断して」): gold on its 30-minute chart, Twelve Data's own 30-minute
  // series (its '30min' row of live_chart_fallback, else read with interval=30min), judged from a minute after the
  // close to 20 minutes after it (freshFor("30min")), under v14; its '1h' rows (v27 to v47's) make no follower.
  // v50 (the owner, 2026-12-07: 「金の判断して1時間足にして」, not measured first): gold on its 1-hour chart again, as
  // v40 to v47 (its '1h' row of live_chart_fallback, else read with interval=1h; from a minute after the close to :29,
  // freshFor("1h")), under v49's '1h' id (v15); its '30min' rows (v48 and v49's) make no follower.
  // v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first): gold on its 30-minute chart again,
  // as v48 and v49 (its '30min' row, else read with interval=30min; from a minute after the close to 20 minutes after
  // it), under v49's '30min' id (N30); its '1h' rows (v50 to v53's) and '15min' rows (v52's) make no follower (the
  // describe after this one). The scenarios are v49's, on the 30-minute grid (GOLD_IV)
  describe("gold: Twelve Data's 1-hour bars (stored, else read), judged from a minute after the close to :29, under v40's v11 id (v48: its 30-minute bars, to 20 minutes after the close, under v14; v49: under v15; v50: its 1-hour bars again, to :29, under the '1h' v15; v54: its 30-minute bars again, to 20 minutes after the close, under the '30min' v15)", () => {
    const goldFollow = (user: string, lang = "ja") => ({ user_id: user, pair: "XAU/USD", interval: GOLD_IV, lang, rule: "macdx" });
    const goldRead = (s: Summary) => (s.reads ?? []).find((r) => r.pair === "XAU/USD" && r.twelve === true);

    it("a minute after the close: the bar's close as the price, one email a follower, under the '30min' id; judged again each minute to minute 19 (v50 to v53: to :29; v48 and v49: to minute 19) by fresh instances (a follower whose lookup failed is mailed then); not before, and not from minute 20", async () => {
      expect(GOLD_IV).toBe(MACDH_INTERVAL_OF["XAU/USD"]);
      expect(GOLD_IV).toBe("30min");
      const e = gEntryAt(G_SELL)!;
      const close = gtimes[G_SELL] + GSTEP;
      // (the bar a weekday's, on the half-hour grid: a half hour, not a full hour)
      expect(new Date(close).getUTCMinutes()).toBe(30);
      expect([1, 2, 3, 4, 5]).toContain(new Date(close).getUTCDay());
      world.subs = [goldFollow("userA"), goldFollow("userB"), goldFollow("userC", "en")];
      world.failAuthFor.set("userB", 503);
      world.gold = goldStored(G_SELL, close + 61_000);
      // minute 0: Twelve Data's bar is not looked for before a minute past the close
      const s0 = await fresh(close + 1_000);
      expect(goldRead(s0)).toBeUndefined();
      expect(world.sent).toEqual([]);
      // minute 1: the stored read holds the closed bar
      const s1 = await fresh(close + MIN + 2_000);
      const j1 = goldRead(s1)!;
      expect(j1).toMatchObject({ interval: "30min", newest: iso(gtimes[G_SELL]), fetched_at: iso(close + 61_000), close: gcloses[G_SELL], fade: { fresh: true, entry: e.side, price: gcloses[G_SELL], unsent: ["lookup_failed"] } });
      expect(j1.signals!.filter((x) => x.startsWith("macdx"))).toEqual(["macdx:SELL"]);
      expect(mails()).toEqual([`userA: ${subjectJa("金", "SELL", "30min")}`, `userC: ${subjectEn("XAU/USD", "SELL", "30min")}`]);
      expect(world.sent[0].text).toBe(textJa(goldSig(G_SELL), "金", 2, 2));
      expect(world.sent[1].text).toBe(textEn(goldSig(G_SELL), 2, 2));
      expect(alertsOf(N30)).toHaveLength(2);
      for (const r of alertsOf(N30)) {
        expect(r).toMatchObject({
          pair: "XAU/USD", interval: "30min", bar_time: iso(gtimes[G_SELL]), closed_at: iso(close), side: "SELL", entry: gcloses[G_SELL], stop: null, target: null, rule: N30,
        });
      }
      expect(alertsOf(N15)).toEqual([]);
      expect(alertsOf(N1H)).toEqual([]);
      // minute 2, the lookup working: judged again, the follower left is mailed, the same mail
      world.failAuthFor.delete("userB");
      const s2 = await fresh(close + 2 * MIN + 2_000);
      expect(goldRead(s2)).toMatchObject({ newest: iso(gtimes[G_SELL]), fade: { fresh: true, entry: "SELL" } });
      expect(goldRead(s2)!.fade).not.toHaveProperty("unsent");
      expect(mails()).toEqual([`userA: ${subjectJa("金", "SELL", "30min")}`, `userC: ${subjectEn("XAU/USD", "SELL", "30min")}`, `userB: ${subjectJa("金", "SELL", "30min")}`]);
      expect(world.sent[2].text).toBe(world.sent[0].text);
      // minutes 10, 15 and 19: judged again, nothing new
      for (const m of [10, 15, 19]) {
        const s = await fresh(close + m * MIN + 2_000);
        expect(goldRead(s), `minute ${m}`).toMatchObject({ newest: iso(gtimes[G_SELL]), signals: expect.arrayContaining(["macdx:SELL"]), fade: { fresh: true } });
      }
      expect(world.sent).toHaveLength(3);
      expect(alertsOf(N30)).toHaveLength(3);
      // minutes 20, 21 and 29: no longer looked at (past freshFor("30min"), 20 minutes; v50 to v53's 1-hour chart
      // looked to :29), and the next close not yet come
      for (const m of [20, 21, 29]) expect(goldRead(await fresh(close + m * MIN + 2_000)), `minute ${m}`).toBeUndefined();
      expect(world.sent).toHaveLength(3);
      // nothing was read from Twelve Data: the stored bars had the bar; the one gold row read is '30min', none kept
      expect(world.twelveCalls).toBe(0);
      expect(new Set(world.goldReadIntervals)).toEqual(new Set(["eq.30min"]));
      expect(world.goldPostIntervals).toEqual([]);
      clean();
    });

    it("a BUY on gold: the close, in gold's digits (v54: at a full hour, the 30-minute chart's close)", async () => {
      const close = gtimes[G_BUY] + GSTEP;
      expect(close % H).toBe(0);
      world.subs = [goldFollow("userA")];
      world.gold = goldStored(G_BUY, close + 61_000);
      const s1 = await fresh(close + MIN + 2_000);
      expect(goldRead(s1)).toMatchObject({ interval: "30min", fade: { fresh: true, entry: "BUY", price: gcloses[G_BUY] } });
      expect(world.sent.map((m) => m.subject)).toEqual([subjectJa("金", "BUY", "30min")]);
      expect(world.sent[0].text).toBe(textJa(goldSig(G_BUY), "金", 2, 2));
      expect(alertsOf(N30).map((r) => [r.side, r.entry, r.stop, r.target, r.interval])).toEqual([["BUY", gcloses[G_BUY], null, null, "30min"]]);
      clean();
    });

    it("the stored bars lack the bar: Twelve Data is read at most twice a close (a minute after it, and once more from about four minutes after it), each read counted for the day; a bar it never gives is not sent (v48, v49 and v54: its 30-minute series, interval=30min; v50 to v53: its 1-hour series)", async () => {
      const close = gtimes[G_SELL] + GSTEP;
      world.subs = [goldFollow("userA")];
      world.twelveKey = true;
      // stored and Twelve Data both end at the bar before
      world.gold = goldStored(G_SELL - 1, close - 30_000);
      world.twelveUpTo = G_SELL - 1;
      const notYet = (s: Summary) => (s.reads ?? []).filter((r) => r.pair === "XAU/USD").map((r) => r.skipped ?? r.error ?? "judged");
      // minute 1: read once, the bar not there
      expect(notYet(await fresh(close + MIN + 2_000))).toEqual(["not_yet"]);
      expect(world.twelveCalls).toBe(1);
      // minutes 2 and 3: not read again yet
      for (const m of [2, 3]) expect(notYet(await fresh(close + m * MIN + 2_000)), `minute ${m}`).toEqual(["not_yet"]);
      expect(world.twelveCalls).toBe(1);
      // minute 4: the second read, the bar still not there
      expect(notYet(await fresh(close + 4 * MIN + 2_000))).toEqual(["not_yet"]);
      expect(world.twelveCalls).toBe(2);
      // minutes 5 to 19 (v50 to v53: to 29): never a third read; nothing judged, nothing sent; from minute 20 not
      // looked at
      for (const m of [5, 14, 19]) expect(notYet(await fresh(close + m * MIN + 2_000)), `minute ${m}`).toEqual(["not_yet"]);
      for (const m of [20, 25]) expect(notYet(await fresh(close + m * MIN + 2_000)), `minute ${m}`).toEqual([]);
      expect(world.twelveCalls).toBe(2);
      expect(world.twelveCredits).toBe(2);
      // both reads of gold's 30-minute series, GOLD_BARS (1,400) bars each; each kept under '30min' (v50 to v53: '1h')
      expect(world.twelveAsked).toEqual(["XAU/USD|30min|1400", "XAU/USD|30min|1400"]);
      expect(world.goldPostIntervals).toEqual(["30min", "30min"]);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
    });

    it("the stored bars lack the bar and Twelve Data has it at its second read: judged then, at the bar's close, and mailed once; later minutes judge it from the stored read", async () => {
      const close = gtimes[G_SELL] + GSTEP;
      world.subs = [goldFollow("userA")];
      world.twelveKey = true;
      world.gold = goldStored(G_SELL - 1, close - 30_000);
      world.twelveUpTo = G_SELL - 1;
      await fresh(close + MIN + 2_000);
      expect(world.twelveCalls).toBe(1);
      expect(world.sent).toEqual([]);
      world.twelveUpTo = G_SELL;
      const s4 = await fresh(close + 4 * MIN + 2_000);
      expect(world.twelveCalls).toBe(2);
      expect(goldRead(s4)).toMatchObject({ interval: "30min", newest: iso(gtimes[G_SELL]), fetched_at: iso(close + 4 * MIN + 2_000), fade: { fresh: true, entry: "SELL", price: gcloses[G_SELL] } });
      expect(mails()).toEqual([`userA: ${subjectJa("金", "SELL", "30min")}`]);
      expect(world.sent[0].text).toBe(textJa(goldSig(G_SELL), "金", 2, 2));
      // minute 6: from the stored read, no Twelve Data read, nobody mailed twice
      const s6 = await fresh(close + 6 * MIN + 2_000);
      expect(goldRead(s6)).toMatchObject({ newest: iso(gtimes[G_SELL]), fade: { fresh: true, entry: "SELL" } });
      expect(world.twelveCalls).toBe(2);
      expect(world.sent).toHaveLength(1);
      clean();
    });

    // v54: gold's '30min' row of live_chart_fallback is written by this run only (the live chart makes its 30-minute gold
    // of the '15min' row's bars, and asks Twelve Data for its own timeframes only), and was last written in v49 (to
    // 2026-12-07): at v54's first close the stored row is days old, so the run reads Twelve Data
    it("v54: the stored '30min' row days old (v49 wrote it last; v50 to v53 wrote none): at a minute after the close Twelve Data's 30-minute series is read (interval=30min, GOLD_BARS bars) and kept under '30min', the bar judged at its close and mailed once; the next minutes judge it from the stored read, with no Twelve Data read", async () => {
      const close = gtimes[G_SELL] + GSTEP;
      world.subs = [goldFollow("userA"), goldFollow("userC", "en")];
      world.twelveKey = true;
      // the row as v49 left it: its newest bar four days (192 half hours of the open hours) before, read then
      world.gold = goldStored(G_SELL - 192, gtimes[G_SELL - 192] + GSTEP + 61_000);
      expect(close - Date.parse(world.gold.fetched_at)).toBeGreaterThan(4 * 24 * H);
      world.twelveUpTo = G_SELL;
      const s1 = await fresh(close + MIN + 2_000);
      expect(world.twelveCalls).toBe(1);
      expect(world.twelveCredits).toBe(1);
      expect(world.twelveAsked).toEqual(["XAU/USD|30min|1400"]);
      expect(world.goldPostIntervals).toEqual(["30min"]);
      expect(world.goldReadIntervals).toEqual(["eq.30min"]);
      expect(s1.twelve_reads).toBe(1);
      expect(goldRead(s1)).toMatchObject({ interval: "30min", newest: iso(gtimes[G_SELL]), fetched_at: iso(close + MIN + 2_000), close: gcloses[G_SELL], fade: { fresh: true, entry: "SELL", price: gcloses[G_SELL] } });
      expect(world.gold!.fetched_at).toBe(iso(close + MIN + 2_000));
      expect(mails()).toEqual([`userA: ${subjectJa("金", "SELL", "30min")}`, `userC: ${subjectEn("XAU/USD", "SELL", "30min")}`]);
      expect(world.sent[0].text).toBe(textJa(goldSig(G_SELL), "金", 2, 2));
      expect(world.sent[1].text).toBe(textEn(goldSig(G_SELL), 2, 2));
      expect(alertsOf(N30).map((r) => [r.user_id, r.interval, r.bar_time, r.side])).toEqual([["userA", "30min", iso(gtimes[G_SELL]), "SELL"], ["userC", "30min", iso(gtimes[G_SELL]), "SELL"]]);
      for (const m of [2, 5, 19]) expect(goldRead(await fresh(close + m * MIN + 2_000)), `minute ${m}`).toMatchObject({ newest: iso(gtimes[G_SELL]), fade: { fresh: true, entry: "SELL" } });
      expect(world.twelveCalls).toBe(1);
      expect(world.sent).toHaveLength(2);
      expect(world.alerts).toHaveLength(2);
      clean();
    });

    // v52 (review): a read that fails is tried again while the close is due, as the screen's note says (v54, v49's
    // words: 「読み込みそのものが失敗した時は、確定から20分まで…読み直します。確定から20分を過ぎた足は送りません。」);
    // nothing stamps the stored row on a failure, so each fresh instance reads again and each read is counted for the day
    it("a read that fails (Twelve Data's error answer): twelve_unavailable each minute 1 to 19 by fresh instances (v50 to v53: to 29), each read counted for the day, nobody mailed; at minutes 20 and 21 the bar is not looked at, though Twelve Data has it then; a failure then a good read: judged and mailed once", async () => {
      const close = gtimes[G_SELL] + GSTEP;
      const said = (s: Summary) => (s.reads ?? []).filter((r) => r.pair === "XAU/USD").map((r) => r.skipped ?? r.error ?? "judged");
      world.subs = [goldFollow("userA")];
      world.twelveKey = true;
      world.gold = goldStored(G_SELL - 1, close - 30_000);
      world.twelveUpTo = -1;
      for (let m = 1; m <= 19; m++) expect(said(await fresh(close + m * MIN + 2_000)), `minute ${m}`).toEqual(["twelve_unavailable"]);
      expect(world.twelveCalls).toBe(19);
      expect(world.twelveCredits).toBe(19);
      expect(world.twelveAsked.every((x) => x === "XAU/USD|30min|1400")).toBe(true);
      expect(world.goldPostIntervals).toEqual([]);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      world.twelveUpTo = G_SELL;
      for (const m of [20, 21]) expect(said(await fresh(close + m * MIN + 2_000)), `minute ${m}`).toEqual([]);
      expect(world.twelveCalls).toBe(19);
      expect(world.sent).toEqual([]);
      clean();
      // a failure at minute 1, a good read at minute 3 (a fresh instance: the stored row was not stamped by the failure)
      resetWorld();
      world.subs = [goldFollow("userA")];
      world.twelveKey = true;
      world.gold = goldStored(G_SELL - 1, close - 30_000);
      world.twelveUpTo = -1;
      expect(said(await fresh(close + MIN + 2_000))).toEqual(["twelve_unavailable"]);
      world.twelveUpTo = G_SELL;
      expect(goldRead(await fresh(close + 3 * MIN + 2_000))).toMatchObject({ newest: iso(gtimes[G_SELL]), fade: { fresh: true, entry: "SELL", price: gcloses[G_SELL] } });
      expect(mails()).toEqual([`userA: ${subjectJa("金", "SELL", "30min")}`]);
      await fresh(close + 5 * MIN + 2_000);
      expect(world.twelveCalls).toBe(2);
      expect(world.sent).toHaveLength(1);
      clean();
    });

    it("a '15min', '5min' or '1h' gold row is not followed under 'macdx' (v54: gold on its 30-minute chart, as v48 and v49; v43: 「金は1時間足で判断して」, v50 to v53 followed its '1h' row; v52 followed its '15min' row too; v53: not any more, 「金の15分足取り消して」): nothing read for it, nobody mailed", async () => {
      const rows = [
        { user_id: "userA", pair: "XAU/USD", interval: "15min", lang: "ja", rule: "macdx" },
        { user_id: "userB", pair: "XAU/USD", interval: "5min", lang: "ja", rule: "macdx" },
        { user_id: "userC", pair: "XAU/USD", interval: "1h", lang: "ja", rule: "macdx" },
      ];
      // at a close of every gold grid (a full hour: gold's 30-minute close G_BUY, and a 1-hour and a 15-minute one)
      const hour = gtimes[G_BUY] + GSTEP;
      expect(hour % H).toBe(0);
      world.subs = rows;
      world.twelveKey = true;
      world.twelveUpTo = G_BUY;
      world.twelveUpTo1h = G_SELL;
      world.twelveGrid1h = gridEnding(G_SELL, hour - H, H);
      world.gold = goldStored(G_BUY, hour + 61_000);
      world.gold1h = goldStored1h(G_SELL, hour + 61_000, gridEnding(G_SELL, hour - H, H));
      const s1 = await fresh(hour + MIN + 2_000);
      expect(s1.subscriptions).toBe(0);
      expect(world.goldReadIntervals).toEqual([]);
      expect(world.sent).toEqual([]);
      expect(world.twelveCalls).toBe(0);
      clean();
      // v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」): the '15min' row alone was followed (one
      // subscription, its chart read). v53 (the owner, 2026-12-11: 「金の15分足取り消して」): not followed again, as up to
      // v51 (above: no subscription, nothing read), with gold's 15-minute bars stored and served by Twelve Data too
      resetWorld();
      world.subs = rows;
      world.twelveKey = true;
      world.twelveUpTo15 = G_SELL;
      world.gold15 = goldStored15(G_SELL, hour + 61_000, grid15Ending(G_SELL, hour - GSTEP15));
      const t1 = await fresh(hour + MIN + 2_000);
      expect(t1.subscriptions).toBe(0);
      expect(world.goldReadIntervals).toEqual([]);
      expect(world.twelveAsked).toEqual([]);
      expect(world.twelveCalls).toBe(0);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
    });
  });

  // v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first, as CLAUDE.md says for a change of
  // the emails' timeframe): gold's 15-minute chart too, its 1-hour chart kept. Twelve Data's 15-minute bars (its '15min'
  // row of live_chart_fallback, else read with interval=15min), due on the UTC quarter hours (twelveChartDue), judged from
  // a minute after each close until the next close, under the '15min' v15 id (N15; EUR/JPY's in v49 and v50).
  // v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first): that chart
  // cancelled. v52's scenarios, turned round: gold's '15min' 'macdx' rows (v52's twins of its '1h' rows, left in the
  // table) make no follower; its 15-minute bars are neither read for the fade (stored or from Twelve Data) nor judged;
  // nobody is mailed from them and nothing is written under N15 for gold; its 1-hour chart is judged and mailed as in
  // v50 and v51, whoever also has a '15min' row.
  // v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first): gold's 1-hour chart goes the same
  // way. v53's scenarios, turned round again: gold's '1h' 'macdx' rows (v50 to v53's) and '15min' rows make no follower;
  // its 1-hour and 15-minute bars are neither read for the fade (stored or from Twelve Data) nor judged; nobody is mailed
  // from them and nothing is written under N1H or N15 for gold; its 30-minute chart is judged and mailed, whoever also has
  // '1h' or '15min' rows. Both close at a full hour with the 30-minute chart: the full-hour scenarios lay a 1-hour and a
  // 15-minute grid of their own so that a 1-hour and a 15-minute SELL close at the hour the 30-minute BUY G_BUY closes
  describe("v54 gold: its 1-hour chart (v50 to v53's) and its 15-minute chart (v52's) no 'macdx' chart, its 30-minute chart alone judged and mailed, as v48 and v49", () => {
    const gold30Follow = (user: string, lang = "ja") => ({ user_id: user, pair: "XAU/USD", interval: GOLD_IV, lang, rule: "macdx" });
    const gold1hFollow = (user: string, lang = "ja") => ({ user_id: user, pair: "XAU/USD", interval: GOLD_IV1H, lang, rule: "macdx" });
    const gold15Follow = (user: string, lang = "ja") => ({ user_id: user, pair: "XAU/USD", interval: GOLD_IV15, lang, rule: "macdx" });
    const goldReadOn = (s: Summary, iv: string) => (s.reads ?? []).find((r) => r.pair === "XAU/USD" && r.interval === iv && r.twelve === true);
    const goldSaidOn = (s: Summary, iv: string) => (s.reads ?? []).filter((r) => r.pair === "XAU/USD" && r.interval === iv).map((r) => r.skipped ?? r.error ?? "judged");
    // the full hour the 30-minute BUY G_BUY closes at (Wednesday 17:00 UTC), and a 1-hour and a 15-minute grid of their
    // own on which the SELL G_SELL closes there too (the same closes by index)
    const hour = gtimes[G_BUY] + GSTEP;
    const h2 = gridEnding(G_SELL, hour - H, H);
    const q2 = grid15Ending(G_SELL, hour - GSTEP15);

    it("gold's '1h' followers (v50 to v53's rows) are no followers: at an hour's close, gold's stored '1h' row holding a SELL (v53 mailed it from a minute after the close to :29), minutes 0 to 31 by fresh instances: no subscription, no gold row read, nothing judged, nobody mailed, nothing written; a BUY likewise", async () => {
      expect([...macdhChartsOf("XAU/USD")]).toEqual([GOLD_IV]);
      expect(gEntryAt(G_SELL)!.side).toBe("SELL");
      const close = gtimes1h[G_SELL] + GSTEP1H;
      // (the bar a weekday's, on the hour: Friday 2026-08-28 13:00 UTC)
      expect(iso(close)).toBe("2026-08-28T13:00:00.000Z");
      world.subs = [gold1hFollow("userA"), gold1hFollow("userB"), gold1hFollow("userC", "en")];
      world.gold1h = goldStored1h(G_SELL, close + 61_000);
      for (const m of [0, 1, 2, 3, 10, 19, 29, 31]) {
        const s = await fresh(close + m * MIN + 2_000);
        expect(s.subscriptions, `minute ${m}`).toBe(0);
        expect(goldReadOn(s, GOLD_IV1H), `minute ${m}`).toBeUndefined();
        expect(goldSaidOn(s, GOLD_IV1H), `minute ${m}`).toEqual([]);
      }
      expect(world.goldReadIntervals).toEqual([]);
      expect(world.twelveCalls).toBe(0);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
      // a BUY on its 1-hour chart likewise
      resetWorld();
      expect(gEntryAt(G_BUY)!.side).toBe("BUY");
      const closeB = gtimes1h[G_BUY] + GSTEP1H;
      world.subs = [gold1hFollow("userA"), gold1hFollow("userC", "en")];
      world.gold1h = goldStored1h(G_BUY, closeB + 61_000);
      const b1 = await fresh(closeB + MIN + 2_000);
      expect(b1.subscriptions).toBe(0);
      expect(goldReadOn(b1, GOLD_IV1H)).toBeUndefined();
      expect(world.goldReadIntervals).toEqual([]);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
    });

    it("gold's '15min' followers (v52's twins) are no followers either, as in v53: at a quarter-hour close, gold's stored '15min' row holding a SELL (v52 mailed it from a minute after the close to minute 14), minutes 0 to 20 by fresh instances: no subscription, no gold row read, nothing judged, nobody mailed, nothing written; a BUY likewise", async () => {
      const close = gtimes15[G_SELL] + GSTEP15;
      // (the bar a weekday's, on a quarter hour that is not a full hour: Wednesday 15:15 UTC)
      expect(new Date(close).getUTCMinutes()).toBe(15);
      expect(new Date(close).getUTCDay()).toBe(3);
      world.subs = [gold15Follow("userA"), gold15Follow("userB"), gold15Follow("userC", "en")];
      world.gold15 = goldStored15(G_SELL, close + 61_000);
      for (const m of [0, 1, 2, 3, 14, 15, 16, 20]) {
        const s = await fresh(close + m * MIN + 2_000);
        expect(s.subscriptions, `minute ${m}`).toBe(0);
        expect(goldReadOn(s, GOLD_IV15), `minute ${m}`).toBeUndefined();
        expect(goldSaidOn(s, GOLD_IV15), `minute ${m}`).toEqual([]);
      }
      expect(world.goldReadIntervals).toEqual([]);
      expect(world.twelveCalls).toBe(0);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
      // a BUY on its 15-minute chart likewise
      resetWorld();
      const closeB = gtimes15[G_BUY] + GSTEP15;
      world.subs = [gold15Follow("userA"), gold15Follow("userC", "en")];
      world.gold15 = goldStored15(G_BUY, closeB + 61_000);
      const b1 = await fresh(closeB + MIN + 2_000);
      expect(b1.subscriptions).toBe(0);
      expect(goldReadOn(b1, GOLD_IV15)).toBeUndefined();
      expect(world.goldReadIntervals).toEqual([]);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
    });

    it("gold's stored '1h' and '15min' rows a bar short and Twelve Data's 1-hour and 15-minute series holding the bar: never read for a '1h' or '15min' follower (v53 read the 1-hour series, v52 the 15-minute one, at most twice a close, each read counted for the day): no Twelve Data read, no credit taken, nothing kept, nobody mailed; nor when those series answer an error", async () => {
      for (const [iv, close, store] of [
        [GOLD_IV1H, gtimes1h[G_SELL] + GSTEP1H, () => { world.gold1h = goldStored1h(G_SELL - 1, gtimes1h[G_SELL] + GSTEP1H - 30_000); world.twelveUpTo1h = G_SELL; }],
        [GOLD_IV15, gtimes15[G_SELL] + GSTEP15, () => { world.gold15 = goldStored15(G_SELL - 1, gtimes15[G_SELL] + GSTEP15 - 30_000); world.twelveUpTo15 = G_SELL; }],
      ] as const) {
        resetWorld();
        world.subs = [iv === GOLD_IV1H ? gold1hFollow("userA") : gold15Follow("userA")];
        world.twelveKey = true;
        store();
        for (const m of [1, 2, 4, 5, 9, 14]) expect(goldSaidOn(await fresh(close + m * MIN + 2_000), iv), `${iv} minute ${m}`).toEqual([]);
        expect(world.twelveCalls, iv).toBe(0);
        expect(world.twelveCredits, iv).toBe(0);
        expect(world.twelveAsked, iv).toEqual([]);
        expect(world.goldPostIntervals, iv).toEqual([]);
        expect(world.goldReadIntervals, iv).toEqual([]);
        expect(world.sent, iv).toEqual([]);
        expect(world.alerts, iv).toEqual([]);
        clean();
        // (v53 on '1h', v52 on '15min': twelve_unavailable each minute of the window, each read counted for the day)
        resetWorld();
        world.subs = [iv === GOLD_IV1H ? gold1hFollow("userA") : gold15Follow("userA")];
        world.twelveKey = true;
        store();
        world.twelveUpTo1h = -1;
        world.twelveUpTo15 = -1;
        for (const m of [1, 2, 14]) expect(goldSaidOn(await fresh(close + m * MIN + 2_000), iv), `${iv} minute ${m}`).toEqual([]);
        expect(world.twelveCalls, iv).toBe(0);
        expect(world.twelveCredits, iv).toBe(0);
        expect(world.sent, iv).toEqual([]);
        clean();
      }
    });

    it("at a full hour, gold's 30-minute BUY, a 1-hour SELL and a 15-minute SELL all closing: the 30-minute chart's BUY to its '30min' followers alone, word for word as v49's, under N30; the '1h' followers (v50 to v53's rows) and the '15min' ones (v52's) get no SELL, nothing written under N1H or N15; gold's '1h' and '15min' rows not read; at minute 2 nobody mailed twice", async () => {
      expect(hour % H).toBe(0);
      expect([1, 2, 3, 4, 5]).toContain(new Date(hour).getUTCDay());
      expect(h2[G_SELL] + H).toBe(hour);
      expect(q2[G_SELL] + GSTEP15).toBe(hour);
      expect(gEntryAt(G_SELL)!.side).toBe("SELL");
      expect(gEntryAt(G_BUY)!.side).toBe("BUY");
      // userA and userC follow all three of gold's rows, userB the '1h' and '15min' ones only
      world.subs = [gold30Follow("userA"), gold1hFollow("userA"), gold15Follow("userA"), gold30Follow("userC", "en"), gold1hFollow("userC", "en"), gold15Follow("userC", "en"), gold1hFollow("userB"), gold15Follow("userB")];
      world.gold = goldStored(G_BUY, hour + 61_000);
      world.gold1h = goldStored1h(G_SELL, hour + 61_000, h2);
      world.gold15 = goldStored15(G_SELL, hour + 61_000, q2);
      const s1 = await fresh(hour + MIN + 2_000);
      expect(s1.subscriptions).toBe(2);
      expect(goldReadOn(s1, GOLD_IV)).toMatchObject({ interval: "30min", newest: iso(gtimes[G_BUY]), fade: { fresh: true, entry: "BUY", price: gcloses[G_BUY] } });
      expect(goldReadOn(s1, GOLD_IV1H)).toBeUndefined();
      expect(goldReadOn(s1, GOLD_IV15)).toBeUndefined();
      expect((s1.reads ?? []).filter((r) => r.pair === "XAU/USD").map((r) => r.interval)).toEqual(["30min"]);
      expect(mails().sort()).toEqual([`userA: ${subjectJa("金", "BUY", "30min")}`, `userC: ${subjectEn("XAU/USD", "BUY", "30min")}`].sort());
      const textOf = (user: string) => world.sent.find((m) => m.to.startsWith(`${user}@`))!.text;
      expect(textOf("userA")).toBe(textJa(goldSig(G_BUY), "金", 2, 2));
      expect(textOf("userC")).toBe(textEn(goldSig(G_BUY), 2, 2));
      expect(alertsOf(N30).map((r) => [r.user_id, r.interval, r.bar_time, r.side, r.closed_at])).toEqual([["userA", "30min", iso(gtimes[G_BUY]), "BUY", iso(hour)], ["userC", "30min", iso(gtimes[G_BUY]), "BUY", iso(hour)]]);
      expect(alertsOf(N1H)).toEqual([]);
      expect(alertsOf(N15)).toEqual([]);
      expect(world.alerts).toHaveLength(2);
      expect(new Set(world.goldReadIntervals)).toEqual(new Set(["eq.30min"]));
      const s2 = await fresh(hour + 2 * MIN + 2_000);
      expect(goldReadOn(s2, GOLD_IV)).toMatchObject({ fade: { fresh: true, entry: "BUY" } });
      expect(goldReadOn(s2, GOLD_IV1H)).toBeUndefined();
      expect(goldReadOn(s2, GOLD_IV15)).toBeUndefined();
      expect(world.sent).toHaveLength(2);
      expect(world.twelveCalls).toBe(0);
      expect(new Set(world.goldReadIntervals)).toEqual(new Set(["eq.30min"]));
      // (the 1-hour SELL would have been v53's mail, the 15-minute one v52's: neither is written)
      expect(world.sent.some((m) => /SELL/.test(m.subject))).toBe(false);
      clean();
    });

    it("at a full hour with no stored rows, Twelve Data serving all three gold series: only the 30-minute series read (one of the run's reads; v53: the 1-hour series; v52: the 15-minute and the 1-hour series), kept under '30min'; its BUY mailed to the '30min' followers; nothing of the 1-hour or 15-minute series asked for", async () => {
      world.subs = [gold30Follow("userA"), gold1hFollow("userA"), gold15Follow("userA"), gold30Follow("userC", "en"), gold1hFollow("userC", "en"), gold15Follow("userB")];
      world.twelveKey = true;
      world.twelveUpTo = G_BUY;
      world.twelveUpTo1h = G_SELL;
      world.twelveGrid1h = h2;
      world.twelveUpTo15 = G_SELL;
      world.twelveGrid15 = q2;
      const s1 = await fresh(hour + MIN + 2_000);
      expect(world.twelveCalls).toBe(1);
      expect(world.twelveCredits).toBe(1);
      expect(world.twelveAsked).toEqual(["XAU/USD|30min|1400"]);
      expect(s1.twelve_reads).toBe(1);
      expect(world.goldPostIntervals).toEqual(["30min"]);
      expect(world.goldReadIntervals).toEqual(["eq.30min"]);
      expect((s1.reads ?? []).filter((r) => r.pair === "XAU/USD").map((r) => r.interval)).toEqual(["30min"]);
      expect(goldReadOn(s1, GOLD_IV)).toMatchObject({ newest: iso(gtimes[G_BUY]), fade: { fresh: true, entry: "BUY", price: gcloses[G_BUY] } });
      expect(mails().sort()).toEqual([`userA: ${subjectJa("金", "BUY", "30min")}`, `userC: ${subjectEn("XAU/USD", "BUY", "30min")}`].sort());
      expect(alertsOf(N1H)).toEqual([]);
      expect(alertsOf(N15)).toEqual([]);
      clean();
    });

    it("one warm instance, gold's '30min', '1h' and '15min' followers: a minute after the full hour the 30-minute chart judged and mailed; the next minutes skipped as judged, no gold row read; a minute after the next quarter hour (v52: the 15-minute chart judged its next bar there) nothing of the 15-minute chart read or judged; from minute 20 gold not looked at, and nothing of the 1-hour chart read at :29 (v53 judged it to :29); nobody mailed twice", async () => {
      world.subs = [gold30Follow("userA"), gold1hFollow("userA"), gold15Follow("userA")];
      world.gold = goldStored(G_BUY, hour + 61_000);
      world.gold1h = goldStored1h(G_SELL, hour + 61_000, h2);
      world.gold15 = goldStored15(G_SELL, hour + 61_000, q2);
      const h = await instance();
      const said = (s: Summary) => (s.reads ?? []).filter((r) => r.pair === "XAU/USD").map((r) => `${r.interval}:${r.skipped ?? r.newest}`);
      expect(said(await sweep(h, hour + MIN + 2_000))).toEqual([`30min:${iso(gtimes[G_BUY])}`]);
      expect(mails()).toEqual([`userA: ${subjectJa("金", "BUY", "30min")}`]);
      const rowReads = world.goldReadIntervals.length;
      expect(said(await sweep(h, hour + 2 * MIN + 2_000))).toEqual(["30min:judged"]);
      expect(world.goldReadIntervals).toHaveLength(rowReads);
      world.gold15 = goldStored15(G_SELL + 1, hour + 15 * MIN + 61_000, grid15Ending(G_SELL + 1, hour));
      expect(said(await sweep(h, hour + 16 * MIN + 2_000))).toEqual(["30min:judged"]);
      expect(said(await sweep(h, hour + 19 * MIN + 2_000))).toEqual(["30min:judged"]);
      for (const m of [20, 21, 29]) expect(said(await sweep(h, hour + m * MIN + 2_000)), `minute ${m}`).toEqual([]);
      expect(world.sent).toHaveLength(1);
      expect(alertsOf(N30)).toHaveLength(1);
      expect(alertsOf(N1H)).toEqual([]);
      expect(alertsOf(N15)).toEqual([]);
      expect(world.goldReadIntervals.every((x) => x === "eq.30min")).toBe(true);
      clean();
    });

    it("gold's 1-hour and 15-minute charts read for another rule (Q-Trend) are not fade-judged, whoever has gold '1h' or '15min' rows under 'macdx' (v53: the 1-hour chart fade-judged for those rows; v52: both); a '30min' follower under 'macdx' is mailed from the 30-minute chart alone, the 1-hour and 15-minute reads beside it carrying no fade", async () => {
      expect(isIndicatorChartFor("qtrend", "XAU/USD", "1h")).toBe(true);
      expect(isIndicatorChartFor("qtrend", "XAU/USD", "15min")).toBe(true);
      const fadeMails = () => world.sent.filter((m) => /MACD (の逆張り|fade)/.test(m.subject)).map((m) => `${m.to.split("@")[0]}: ${m.subject}`);
      // '1h' and '15min' rows under 'macdx' (v50 to v53's and v52's), and gold's 1-hour and 15-minute charts read for Q-Trend
      world.subs = [gold1hFollow("userA"), gold15Follow("userA"), { user_id: "userB", pair: "XAU/USD", interval: "1h", lang: "ja", rule: "qtrend" }, { user_id: "userB", pair: "XAU/USD", interval: "15min", lang: "ja", rule: "qtrend" }];
      world.gold1h = goldStored1h(G_SELL, hour + 61_000, h2);
      world.gold15 = goldStored15(G_SELL, hour + 61_000, q2);
      const s1 = await fresh(hour + MIN + 2_000);
      expect(s1.subscriptions).toBe(2);
      for (const iv of [GOLD_IV1H, GOLD_IV15]) {
        expect(goldReadOn(s1, iv), iv).toBeDefined();
        expect(goldReadOn(s1, iv), iv).not.toHaveProperty("fade");
      }
      expect(fadeMails()).toEqual([]);
      expect(alertsOf(N1H)).toEqual([]);
      expect(alertsOf(N15)).toEqual([]);
      expect(alertsOf(N30)).toEqual([]);
      clean();
      // a '30min' follower under 'macdx', and gold's 1-hour and 15-minute charts read for Q-Trend only
      resetWorld();
      world.subs = [gold30Follow("userA"), gold1hFollow("userA"), gold15Follow("userA"), { user_id: "userB", pair: "XAU/USD", interval: "1h", lang: "ja", rule: "qtrend" }, { user_id: "userB", pair: "XAU/USD", interval: "15min", lang: "ja", rule: "qtrend" }];
      world.gold = goldStored(G_BUY, hour + 61_000);
      world.gold1h = goldStored1h(G_SELL, hour + 61_000, h2);
      world.gold15 = goldStored15(G_SELL, hour + 61_000, q2);
      const t1 = await fresh(hour + MIN + 2_000);
      expect(goldReadOn(t1, GOLD_IV)).toMatchObject({ fade: { fresh: true, entry: "BUY" } });
      for (const iv of [GOLD_IV1H, GOLD_IV15]) {
        expect(goldReadOn(t1, iv), iv).toBeDefined();
        expect(goldReadOn(t1, iv), iv).not.toHaveProperty("fade");
      }
      expect(fadeMails()).toEqual([`userA: ${subjectJa("金", "BUY", "30min")}`]);
      expect(alertsOf(N30)).toHaveLength(1);
      expect(alertsOf(N1H)).toEqual([]);
      expect(alertsOf(N15)).toEqual([]);
      clean();
    });

    it("gold's rows under N1H (v50 to v53's, its 1-hour chart's; the id the five pairs' rows hold) and under N15 (v52's) are no other side of its 30-minute chart: a 30-minute SELL with gold rows of both sides under N1H and N15 at its bar_time is mailed under N30; a gold BUY row under N30 at the bar holds it back (other_side), as v48 and v49", async () => {
      const close = gtimes[G_SELL] + GSTEP;
      world.subs = [gold30Follow("userA")];
      world.gold = goldStored(G_SELL, close + 61_000);
      world.alerts.push(
        { id: "alert-gold1h-buy", user_id: "userZ", kind: "signal", pair: "XAU/USD", interval: "1h", bar_time: iso(gtimes[G_SELL]), side: "BUY", rule: N1H, status: "sent" },
        { id: "alert-gold1h-sell", user_id: "userZ", kind: "signal", pair: "XAU/USD", interval: "1h", bar_time: iso(gtimes[G_SELL]), side: "SELL", rule: N1H, status: "sent" },
        { id: "alert-gold15-buy", user_id: "userZ", kind: "signal", pair: "XAU/USD", interval: "15min", bar_time: iso(gtimes[G_SELL]), side: "BUY", rule: N15, status: "sent" },
        { id: "alert-gold15-sell", user_id: "userZ", kind: "signal", pair: "XAU/USD", interval: "15min", bar_time: iso(gtimes[G_SELL]), side: "SELL", rule: N15, status: "sent" },
      );
      const s1 = await fresh(close + MIN + 2_000);
      expect(goldReadOn(s1, GOLD_IV)).toMatchObject({ signals: expect.arrayContaining(["macdx:SELL"]), fade: { fresh: true, entry: "SELL" } });
      expect(goldReadOn(s1, GOLD_IV)!.fade).not.toHaveProperty("other_side");
      expect(mails()).toEqual([`userA: ${subjectJa("金", "SELL", "30min")}`]);
      expect(alertsOf(N30).map((r) => [r.pair, r.user_id, r.interval, r.side])).toEqual([["XAU/USD", "userA", "30min", "SELL"]]);
      expect(alertsOf(N1H).map((r) => r.id)).toEqual(["alert-gold1h-buy", "alert-gold1h-sell"]);
      expect(alertsOf(N15).map((r) => r.id)).toEqual(["alert-gold15-buy", "alert-gold15-sell"]);
      clean();
      // a BUY row of gold at the SELL bar under the '30min' id (v49's): the other side, nothing mailed
      resetWorld();
      world.subs = [gold30Follow("userA")];
      world.gold = goldStored(G_SELL, close + 61_000);
      world.alerts.push({
        id: "alert-planted", user_id: "userZ", kind: "signal", pair: "XAU/USD", interval: "30min", bar_time: iso(gtimes[G_SELL]), closed_at: iso(close),
        side: "BUY", entry: gcloses[G_SELL], stop: null, target: null, rule: N30, status: "sent",
      });
      const t1 = await fresh(close + MIN + 2_000);
      expect(goldReadOn(t1, GOLD_IV)).toMatchObject({ signals: [], fade: { fresh: true, entry: "SELL", other_side: true } });
      expect(world.sent).toEqual([]);
      expect(world.alerts).toHaveLength(1);
      clean();
    });
  });

  // ---- the app's calls, per pair (spec 3.2 item 6, 3.6): the status's macdx.limited, set and set_many on each pair's
  // own chart only, created_at in every tick, the test mail's list

  // a call of the app (a user's Bearer token; the user is world.me) on a warm instance at `clockAt`
  const call = async (h: Handler, body: Record<string, unknown>, clockAt = Date.UTC(2026, 6, 15, 3, 7, 30)) => {
    clock = clockAt;
    const res = await h(new Request("https://fn.test/signal-alerts", { method: "POST", headers: { Authorization: "Bearer user-token", "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    return { status: res.status, body: (await res.json()) as Record<string, unknown> & { indicator?: Record<string, Record<string, unknown>>; error?: string } };
  };

  it("the status gives 'macdx' each pair's charts as `limited` (v43: the five pairs '5min', gold '1h'; v46: EUR/JPY '15min'; v48: gold '30min'; v50: gold '1h' again; v51: every pair '1h' too; v52: gold '15min' and '1h'; v53: every pair and gold '1h' again; v54: gold '30min', the five pairs '1h'), the columns ['30min', '1h'] (v54; v53 and v51: ['1h']; v52: ['15min', '1h']; v46, v47 and v50: ['5min', '15min', '1h']; v48 and v49: ['5min', '15min', '30min'])", async () => {
    const h = await instance();
    const r = await call(h, { action: "status" });
    expect(r.status).toBe(200);
    const m = r.body.indicator!.macdx as { pairs: string[]; intervals: string[]; limited: Record<string, string[]> };
    expect(m.pairs).toEqual(["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD", "XAU/USD"]);
    // (v52: ["15min", "1h"], gold's "XAU/USD": ["15min", "1h"]; v53, the owner's 「金の15分足取り消して」: v51's again;
    // v54, the owner's 「やっぱり金は30分足で判断して」: gold's "30min" and the five pairs' "1h", the columns both)
    expect(m.intervals).toEqual(["30min", "1h"]);
    expect(m.limited).toEqual({ "USD/JPY": ["1h"], "EUR/JPY": ["1h"], "AUD/JPY": ["1h"], "EUR/USD": ["1h"], "AUD/USD": ["1h"], "XAU/USD": ["30min"] });
    // (each pair's list is its charts, macdhChartsOf; the screen offers a box only where both lists name the chart)
    for (const p of m.pairs) expect(m.limited[p], p).toEqual([...macdhChartsOf(p)]);
    // the same shape as the base block's per-pair `limited`
    expect(Object.values(r.body.indicator!.limited as Record<string, unknown>).every((v) => Array.isArray(v))).toBe(true);
  });

  it("set refuses a pair on '5min' (v43 to v50's chart of four of them) or '15min' (EUR/JPY's v46 to v50, and v41 and v42's of USD/JPY and AUD/USD) or '30min', and gold on '5min', '15min' (v52's, taken in v52 only) or '1h' (v50 to v53's, taken then; v54 refuses it) (400), and takes each pair's '1h' and gold's '30min' (v54, as v48 and v49; v51 and v53: gold's '1h'; v43 to v50: the pairs' '5min', EUR/JPY's '15min' from v46); its upsert holds created_at (the function's now) beside lang, with resolution=merge-duplicates", async () => {
    const h = await instance();
    // (v52: gold's '15min' was taken; v53, the owner's 「金の15分足取り消して」: refused again, as up to v51; v54, the
    // owner's 「やっぱり金は30分足で判断して」: gold's '1h' refused, its '30min' taken)
    for (const [pair, interval] of [["USD/JPY", "5min"], ["USD/JPY", "15min"], ["USD/JPY", "30min"], ["EUR/JPY", "15min"], ["EUR/JPY", "5min"], ["EUR/JPY", "30min"], ["AUD/JPY", "5min"], ["AUD/JPY", "15min"], ["EUR/USD", "5min"], ["EUR/USD", "15min"], ["AUD/USD", "5min"], ["AUD/USD", "15min"], ["XAU/USD", "15min"], ["XAU/USD", "5min"], ["XAU/USD", "1h"], ["XAU/USD", "4h"], ["USD/JPY", "4h"]]) {
      const r = await call(h, { action: "set", rule: "macdx", pair, interval, on: true, lang: "ja" });
      expect(r.status, `${pair} ${interval}`).toBe(400);
      expect(r.body.error).toBe("invalid_request");
    }
    expect(world.subPosts).toEqual([]);
    const at = Date.UTC(2026, 6, 15, 3, 7, 30);
    for (const [pair, interval] of [["USD/JPY", "1h"], ["EUR/JPY", "1h"], ["AUD/JPY", "1h"], ["EUR/USD", "1h"], ["AUD/USD", "1h"], ["XAU/USD", "30min"]]) {
      const r = await call(h, { action: "set", rule: "macdx", pair, interval, on: true, lang: "en" }, at);
      expect(r.status, `${pair} ${interval}`).toBe(200);
    }
    expect(world.subPosts).toHaveLength(6);
    for (const p of world.subPosts) {
      expect(p.prefer).toContain("resolution=merge-duplicates");
      expect(p.url).toContain("on_conflict=user_id,pair,interval,rule");
      expect(p.body).toMatchObject({ user_id: "userM", rule: "macdx", interval: (p.body as Row).pair === "XAU/USD" ? "30min" : "1h", lang: "en", created_at: iso(at) });
      expect(Object.keys(p.body as object)).toEqual(["user_id", "pair", "interval", "rule", "lang", "created_at"]);
    }
    // v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」): gold's '15min' was taken too, beside its '1h'. v53
    // (the owner, 2026-12-11: 「金の15分足取り消して」): refused, its tick and its untick alike (the screen offers no gold
    // 15-minute box), so nothing is posted or deleted. v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」): gold's
    // '1h' likewise (the screen offers no gold 1-hour box); gold's '30min' row alone
    for (const iv of ["15min", "1h"]) {
      const on = await call(h, { action: "set", rule: "macdx", pair: "XAU/USD", interval: iv, on: true, lang: "en" }, at);
      expect(on.status, iv).toBe(400);
      expect(on.body.error, iv).toBe("invalid_request");
      const off = await call(h, { action: "set", rule: "macdx", pair: "XAU/USD", interval: iv, on: false }, at);
      expect(off.status, iv).toBe(400);
    }
    expect(world.subPosts).toHaveLength(6);
    expect(world.subDeletes).toEqual([]);
    expect(world.subs.filter((r) => r.pair === "XAU/USD").map((r) => r.interval)).toEqual(["30min"]);
    // v54: gold's '30min' untick is a delete of that row
    const gOff = await call(h, { action: "set", rule: "macdx", pair: "XAU/USD", interval: "30min", on: false }, at);
    expect(gOff.status).toBe(200);
    expect(world.subDeletes).toHaveLength(1);
    expect(world.subDeletes[0]).toContain("pair=eq.XAU%2FUSD");
    expect(world.subDeletes[0]).toContain("interval=eq.30min");
    expect(world.subs.filter((r) => r.pair === "XAU/USD")).toEqual([]);
    // a tick of a row that is there (an old twin) brings its created_at to the tick's time (spec 3.6)
    world.subs = [{ user_id: "userM", pair: "USD/JPY", interval: "1h", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:00.000Z" }];
    const later = at + 5 * MIN;
    await call(h, { action: "set", rule: "macdx", pair: "USD/JPY", interval: "1h", on: true, lang: "ja" }, later);
    expect(world.subs).toEqual([{ user_id: "userM", pair: "USD/JPY", interval: "1h", rule: "macdx", lang: "ja", created_at: iso(later) }]);
    // every rule's rows alike
    await call(h, { action: "set", rule: "ultra", pair: "USD/JPY", interval: "1h", on: true, lang: "ja" }, later);
    expect(world.subPosts[world.subPosts.length - 1].body).toMatchObject({ rule: "ultra", created_at: iso(later) });
    // an untick is a delete of that interval only, plan or not
    const off = await call(h, { action: "set", rule: "macdx", pair: "USD/JPY", interval: "1h", on: false }, later);
    expect(off.status).toBe(200);
    expect(world.subDeletes.at(-1)).toContain("interval=eq.1h");
  });

  // v54: gold's 30-minute chart is its MACD fade's alone (v48's exception back, indicators.ts GOLD_MACDH_CHART): no
  // other rule's chart list names it, and the run reads it only for the fade's followers
  it("v54: no other rule is offered gold's 30-minute chart: the status's other blocks name no gold '30min', set refuses it for every other rule (400), and rows of other rules on gold '30min' make no subscription and no read", async () => {
    const h = await instance();
    const r = await call(h, { action: "status" });
    expect(r.status).toBe(200);
    const ind = r.body.indicator as Record<string, unknown> & { limited: Record<string, string[]>; intervals: string[] };
    expect(ind.limited["XAU/USD"]).toBeDefined();
    expect(ind.limited["XAU/USD"]).not.toContain("30min");
    for (const block of ["sweepx", "emarm", "spike"]) {
      const b = ind[block] as { pairs?: string[]; intervals?: string[]; limited?: Record<string, string[]> } | undefined;
      if (!b) continue;
      if ((b.pairs ?? []).includes("XAU/USD")) expect(b.intervals ?? [], block).not.toContain("30min");
      expect(b.limited?.["XAU/USD"] ?? [], block).not.toContain("30min");
    }
    for (const rule of ["qtrend", "ultra", "amdpo3", "emarm", "spike", "sweepx", "stockmacd", "rsi_sar", "gainz"]) {
      const x = await call(h, { action: "set", rule, pair: "XAU/USD", interval: "30min", on: true, lang: "ja" });
      expect(x.status, rule).toBe(400);
      const many = await call(h, { action: "set_many", rule, on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "30min" }] });
      expect(many.status, rule).toBe(400);
    }
    expect(world.subPosts).toEqual([]);
    // (the status's count of the shares followed, rpc/stockmacd_followed_count, is not faked here: its one request is
    // the only one no route took)
    expect(world.unrouted).toEqual(["POST rpc/stockmacd_followed_count?"]);
    // (the app's calls' own reads, its alerts list among them, are left out of the run's checks below)
    Object.assign(world, { unrouted: [], reads: [], requests: [] });
    // the run: rows of the other rules on gold '30min' (none the app can write; planted here) are no subscription, and
    // gold's 30-minute chart is not read for them
    world.subs = ["qtrend", "ultra", "amdpo3", "emarm", "spike"].map((rule) => ({ user_id: "userA", pair: "XAU/USD", interval: "30min", lang: "ja", rule }));
    world.twelveKey = true;
    world.twelveUpTo = G_SELL;
    world.gold = goldStored(G_SELL, ttimes[G_SELL] + T30 + 61_000);
    const s1 = await fresh(ttimes[G_SELL] + T30 + MIN + 2_000);
    expect(s1.subscriptions).toBe(0);
    expect(world.goldReadIntervals).toEqual([]);
    expect(world.twelveCalls).toBe(0);
    expect(world.sent).toEqual([]);
    clean();
  });

  it("set_many refuses a batch with one chart not offered, and takes the 1時間 column of the five pairs and the 30分 column of gold (v54; v51 and v53: the 1時間 column of the five pairs and gold; v43 to v50: the 5分 column of the pairs on it, EUR/JPY's 15分 from v46, gold's 1時間 or, v48 and v49, its 30分); v52 took the 15分 column, gold alone; v53 refuses it, alone or beside gold's 1時間; v54 refuses gold's 1時間, alone, in the column of all six or beside gold's 30分; every row of its upsert holds created_at beside lang", async () => {
    const h = await instance();
    // (v51: a pair's '5min', v43 to v50's chart, and EUR/JPY's '15min', v46 to v50's, are not offered)
    const bad = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "USD/JPY", interval: "1h" }, { pair: "EUR/JPY", interval: "15min" }] });
    expect(bad.status).toBe(400);
    const bad4 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "USD/JPY", interval: "1h" }, { pair: "AUD/JPY", interval: "5min" }] });
    expect(bad4.status).toBe(400);
    const bad2 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "30min" }, { pair: "USD/JPY", interval: "5min" }] });
    expect(bad2.status).toBe(400);
    const bad3 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "EUR/USD", interval: "1h" }, { pair: "XAU/USD", interval: "5min" }] });
    expect(bad3.status).toBe(400);
    // v48: gold's '1h' (v27 to v47's chart) was not offered; v50: its '30min' (v48 and v49's chart) was not offered;
    // v54: its '1h' (v50 to v53's chart) is not offered now, alone, in the column of all six, or beside its '30min'
    const bad5 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "1h" }] });
    expect(bad5.status).toBe(400);
    expect(bad5.body.error).toBe("invalid_request");
    const all1h = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD", "XAU/USD"].map((pair) => ({ pair, interval: "1h" })) });
    expect(all1h.status).toBe(400);
    const gBoth = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "30min" }, { pair: "XAU/USD", interval: "1h" }] });
    expect(gBoth.status).toBe(400);
    // (a pair's '30min', gold's alone: not offered)
    const all30 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD", "XAU/USD"].map((pair) => ({ pair, interval: "30min" })) });
    expect(all30.status).toBe(400);
    // (the four pairs' 5分 column of v43 to v50, alone: not offered)
    const bad6 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: ["USD/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"].map((pair) => ({ pair, interval: "5min" })) });
    expect(bad6.status).toBe(400);
    expect(world.subPosts).toEqual([]);
    const at = Date.UTC(2026, 6, 15, 3, 9, 0);
    // the 1時間 column (the five pairs) and the 30分 column (gold alone), each a batch, as the screen's column ticks send
    const q = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"].map((pair) => ({ pair, interval: "1h" })) }, at);
    expect(q.status).toBe(200);
    const g = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "30min" }] }, at);
    expect(g.status).toBe(200);
    expect(world.subPosts).toHaveLength(2);
    for (const p of world.subPosts) {
      expect(p.prefer).toContain("resolution=merge-duplicates");
      for (const row of p.body as Row[]) {
        expect(row).toMatchObject({ user_id: "userM", rule: "macdx", lang: "ja", created_at: iso(at) });
        expect(Object.keys(row)).toEqual(["user_id", "pair", "interval", "rule", "lang", "created_at"]);
      }
    }
    expect((world.subPosts[0].body as Row[]).map((r) => [r.pair, r.interval])).toEqual([["USD/JPY", "1h"], ["EUR/JPY", "1h"], ["AUD/JPY", "1h"], ["EUR/USD", "1h"], ["AUD/USD", "1h"]]);
    expect((world.subPosts[1].body as Row[]).map((r) => [r.pair, r.interval])).toEqual([["XAU/USD", "30min"]]);
    // v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」): the 15分 column was gold's alone, a batch of it
    // taken. v53 (the owner, 2026-12-11: 「金の15分足取り消して」): no column 15分: gold's 15分 refused alone, beside
    // gold's 1時間, in the column of all six, and on an untick; nothing posted or deleted. v54: gold's 15分 refused beside
    // its 30分 too, and gold's 1時間 on an untick
    const all15 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD", "XAU/USD"].map((pair) => ({ pair, interval: "15min" })) }, at);
    expect(all15.status).toBe(400);
    const pair15 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "15min" }, { pair: "AUD/USD", interval: "15min" }] }, at);
    expect(pair15.status).toBe(400);
    const g15 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "15min" }] }, at);
    expect(g15.status).toBe(400);
    expect(g15.body.error).toBe("invalid_request");
    const both = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "15min" }, { pair: "XAU/USD", interval: "1h" }] }, at);
    expect(both.status).toBe(400);
    const both30 = await call(h, { action: "set_many", rule: "macdx", on: true, lang: "ja", charts: [{ pair: "XAU/USD", interval: "15min" }, { pair: "XAU/USD", interval: "30min" }] }, at);
    expect(both30.status).toBe(400);
    const g15off = await call(h, { action: "set_many", rule: "macdx", on: false, lang: "ja", charts: [{ pair: "XAU/USD", interval: "15min" }] }, at);
    expect(g15off.status).toBe(400);
    const g1hoff = await call(h, { action: "set_many", rule: "macdx", on: false, lang: "ja", charts: [{ pair: "XAU/USD", interval: "1h" }] }, at);
    expect(g1hoff.status).toBe(400);
    expect(world.subPosts).toHaveLength(2);
    expect(world.subDeletes).toEqual([]);
    // v54: the 30分 column's untick (gold alone) deletes gold's '30min' row
    const g30off = await call(h, { action: "set_many", rule: "macdx", on: false, lang: "ja", charts: [{ pair: "XAU/USD", interval: "30min" }] }, at);
    expect(g30off.status).toBe(200);
    expect(world.subDeletes).toHaveLength(1);
    expect(world.subDeletes[0]).toContain("interval=eq.30min");
    expect(world.subs.filter((r) => r.pair === "XAU/USD")).toEqual([]);
    expect(world.subs.filter((r) => r.rule === "macdx").map((r) => r.interval)).toEqual(["1h", "1h", "1h", "1h", "1h"]);
  });

  it("the test mail lists only the rows this version mails (spec 3.6; v43; v51; v52; v53; v54): of USD/JPY's 'macdx' rows on '1h', '15min' and '5min' only the '1h' one (v43 to v50: the '5min' one), of EUR/JPY's only the '1h' one (v46 to v50: the '15min' one), gold's '30min' row and not its '15min' or '1h' one (v54, as v48 and v49; v50 to v53: its '1h' row; v52: its '15min' one too); of a share's two rows the '15min' one, named by the 1-hour chart its email is judged on (v53; up to v52 AAPL's on the 15-minute chart); an 'rsi_sar' row, an 'emarm' row on USD/JPY '15min' and a 'spike' row on USD/JPY '1h' as before", async () => {
    world.subs = [
      { user_id: "userM", pair: "USD/JPY", interval: "1h", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:00Z" },
      { user_id: "userM", pair: "USD/JPY", interval: "15min", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:01Z" },
      { user_id: "userM", pair: "USD/JPY", interval: "5min", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:01.5Z" },
      { user_id: "userM", pair: "AAPL", interval: "1h", rule: "stockmacd", lang: "ja", created_at: "2026-07-01T00:00:02Z" },
      { user_id: "userM", pair: "AAPL", interval: "15min", rule: "stockmacd", lang: "ja", created_at: "2026-07-01T00:00:03Z" },
      { user_id: "userM", pair: "EUR/JPY", interval: "1h", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:04Z" },
      { user_id: "userM", pair: "EUR/JPY", interval: "15min", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:05Z" },
      { user_id: "userM", pair: "EUR/JPY", interval: "5min", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:05.5Z" },
      { user_id: "userM", pair: "XAU/USD", interval: "1h", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:05.6Z" },
      { user_id: "userM", pair: "XAU/USD", interval: "15min", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:05.7Z" },
      { user_id: "userM", pair: "XAU/USD", interval: "30min", rule: "macdx", lang: "ja", created_at: "2026-07-01T00:00:05.8Z" },
      { user_id: "userM", pair: "USD/JPY", interval: "1h", rule: "rsi_sar", lang: "ja", created_at: "2026-07-01T00:00:06Z" },
      { user_id: "userM", pair: "USD/JPY", interval: "15min", rule: "emarm", lang: "ja", created_at: "2026-07-01T00:00:07Z" },
      { user_id: "userM", pair: "USD/JPY", interval: "1h", rule: "spike", lang: "ja", created_at: "2026-07-01T00:00:08Z" },
    ];
    const h = await instance();
    const r = await call(h, { action: "test", lang: "ja" });
    expect(r.status).toBe(200);
    expect(world.sent).toHaveLength(1);
    const want = renderTestMail(
      [
        { pair: "USD/JPY", interval: "1h", rule: "macdx" },
        // (v53: the share's '15min' row, named by its email's chart, '1h' for every share; up to v52 AAPL's '15min')
        { pair: "AAPL", interval: "1h", rule: "stockmacd" },
        { pair: "EUR/JPY", interval: "1h", rule: "macdx" },
        // (v54: gold's '30min' row, after its '1h' and '15min' rows in the table's order; v50 to v53: its '1h' row)
        { pair: "XAU/USD", interval: "30min", rule: "macdx" },
        { pair: "USD/JPY", interval: "1h", rule: "rsi_sar" },
        { pair: "USD/JPY", interval: "15min", rule: "emarm" },
        { pair: "USD/JPY", interval: "1h", rule: "spike" },
      ],
      "ja",
    );
    expect(world.sent[0].text).toBe(want.text);
    expect(world.sent[0].text).toContain("ドル/円 1時間足（MACD の逆張り）");
    expect(world.sent[0].text).not.toContain("ドル/円 15分足（MACD の逆張り）");
    expect(world.sent[0].text).not.toContain("ドル/円 5分足（MACD の逆張り）");
    expect(world.sent[0].text).not.toContain("ユーロ/円 5分足（MACD の逆張り）");
    expect(world.sent[0].text).not.toContain("ユーロ/円 15分足（MACD の逆張り）");
    expect(world.sent[0].text).toContain("ユーロ/円 1時間足（MACD の逆張り）");
    // v52: gold's '15min' row was listed beside its '1h' row; v53: not any more (as up to v51); v54: its '30min' row
    // alone (as v48 and v49), not its '1h' row (v50 to v53's)
    expect(world.sent[0].text).not.toContain("金 15分足（MACD の逆張り）");
    expect(world.sent[0].text).not.toContain("金 1時間足（MACD の逆張り）");
    expect(world.sent[0].text).toContain("金 30分足（MACD の逆張り）");
    expect(world.sent[0].text.match(/金 /g)).toHaveLength(1);
    // v53: AAPL once, on its 1-hour chart (its '15min' row; its '1h' row of v35 to v40 is no follow); up to v52 on 15
    expect(world.sent[0].text.match(/AAPL /g)).toHaveLength(1);
    expect(world.sent[0].text).toContain("AAPL 1時間足");
    expect(world.sent[0].text).not.toContain("AAPL 15分足");
  });

  // ---- v43 (kline-direct.ts): the five pairs' 5-minute chart took its ended files from GMO, each checked against the
  // kept copy's row in the index (public.gmo_kline_index, modelled by keptIndexModel), the kept copy read alone when
  // GMO's answer was not it. v51: no pair is on the 5-minute chart, so no chart reads that way (isKlineDirectChart is
  // false for every chart; the code stays, src/test/kline-direct.test.ts holds it): the pairs' 1-hour chart reads as v40
  // to v42 read EUR/JPY's, AUD/JPY's and EUR/USD's, and as every other GMO chart: its kept files from the table once an
  // instance (index.ts preload, the 40 days of klinePreloadDays('1h')), the files the walk needs that are not kept from
  // GMO (and kept), and the file still being written (the JST day's, "live") from GMO at each read. The scenarios below
  // are v43's, read on the 1-hour chart. v43's hole is kept for this path too (v51, index.ts chartFetcher's `guard`):
  // the direct way left a chart unjudged when a file its walk needed came from neither GMO nor the table, files.hole;
  // from v51 a MACD fade chart read through chartFetcher does the same when an ended file is not kept and GMO does not
  // give it (without the guard the walk skipped that day and read an older one in its place, and a test with a kept day
  // gone and GMO's answer a 503 mailed a SELL the whole history does not hold: found 2026-12-08, the test below)

  describe("v51 the five pairs' 1-hour chart: its kept files from the table (the preload) and GMO's newest, as v40 to v42; no chart reads the 5-minute direct way (v43 to v50: the five pairs' 5-minute chart, its ended files from GMO checked against the index of the kept copies)", () => {
    // a run and what it asked the database and GMO for: its index calls, its gmo_kline_files reads (the preloads, the
    // one-file reads of the direct way), its stores, the bytes the database sent for both, its GMO requests
    const run = async (h: Handler, t: number) => {
      const r0 = world.requests.length;
      const g0 = world.klineGets.length;
      const i0 = world.indexCalls.length;
      const b0 = world.dbBytes;
      const m0 = world.gmoCalls;
      const s = await sweep(h, t);
      const gets = world.klineGets.slice(g0);
      return {
        s,
        files: s.files as Record<string, number>,
        index: world.indexCalls.slice(i0),
        gets,
        preloads: gets.filter((q) => q.includes("select=price_type,date_key,body")),
        one: gets.filter((q) => q.endsWith("&select=body")),
        stores: world.requests.slice(r0).filter((r) => r === "POST gmo_kline_files").length,
        bytes: world.dbBytes - b0,
        gmo: world.gmoCalls - m0,
      };
    };
    const freshRun = async (t: number) => run(await instance(), t);
    // the chart's record but for when it was judged (judged_after_ms: the GMO reads take longer one way than another)
    const record = (s: Summary, pair = "USD/JPY") => {
      const r = readOf(s, pair);
      if (!r) return undefined;
      const { judged_after_ms: _after, ...rest } = r;
      return rest;
    };
    // the preload's span (index.ts preload: klinePreloadDays of HISTORY_BARS + 1 bars), which the 1-hour walk test above
    // holds the walk's ended files to
    const since = (t: number) => jstDayKey(t - klinePreloadDays("1h", HISTORY_BARS + 1) * 24 * H);
    // the ended files the walk reads at the SELL bar's close (2026-08-21 06:00 UTC, a Friday; its JST day 20260821 is
    // the live file, 10 bars): back to Friday 2026-07-17 (JST days 20260717 to 20260820, 595 bars), both sides, but the
    // JST Sundays (a whole JST day inside the weekend's pause, which the walk does not ask for): 30 days, 60 files
    const KEPT_DAYS: string[] = [];
    for (let t = Date.UTC(2026, 6, 17); t <= Date.UTC(2026, 7, 20); t += 24 * H) if (new Date(t).getUTCDay() !== 0) KEPT_DAYS.push(iso(t).slice(0, 10).replace(/-/g, ""));
    const keptOf = (symbol: string) => KEPT_DAYS.flatMap((d) => ["ASK", "BID"].map((p) => `${symbol}|${p}|1hour|${d}`)).sort();
    const KEPT = keptOf("USD_JPY");
    // a run's files record with nothing of the 5-minute direct way (v51: the index never read, -1)
    const FILES0 = { memory: 0, table: 0, ended: 0, live: 0, stale: 0, direct: 0, matched: 0, mismatch: 0, fallback: 0, hole: 0, indexed: -1, index_failed: 0 };

    it("v51: minute 0, a fresh instance, nothing kept: no index call; one preload (the kept 1-hour files of the 40 days, none yet); GMO's live file and the 30 ended days the walk needs read, the ended ones kept; minutes 3 and 5, fresh: no index call, one preload each, holding those 60 files, GMO asked for the live file alone (both sides), nothing stored, the same record, nobody mailed twice", async () => {
      expect(KEPT_DAYS).toHaveLength(30);
      expect(KEPT_DAYS[0]).toBe("20260717");
      expect(KEPT_DAYS.at(-1)).toBe("20260820");
      world.subs = [follow("userA"), follow("userC", "en")];
      const r0 = await freshRun(at(I_SELL, 0));
      expect(judged(r0.s)).toMatchObject({ newest: iso(htimes[I_SELL]), bars: 600, signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(r0.index).toEqual([]);
      expect(r0.files).toEqual({ ...FILES0, ended: 60, live: 2 });
      expect(since(at(I_SELL, 0))).toBe("20260712");
      expect(r0.preloads).toEqual([`?symbol=eq.USD_JPY&interval=eq.1hour&date_key=gte.${since(at(I_SELL, 0))}&select=price_type,date_key,body`]);
      expect(r0.one).toEqual([]);
      expect(r0.stores).toBe(60);
      expect(r0.gmo).toBe(62);
      expect([...world.klineFiles.keys()].sort()).toEqual(KEPT);
      expect(world.sent).toHaveLength(2);
      for (const m of [3, 5]) {
        world.gmoAsked = [];
        const r = await freshRun(at(I_SELL, m));
        expect(r.index, `minute ${m}`).toEqual([]);
        expect(r.preloads, `minute ${m}`).toHaveLength(1);
        expect(r.one, `minute ${m}`).toEqual([]);
        expect(r.stores, `minute ${m}`).toBe(0);
        // the kept files from the table (table), each used by the walk from the instance's memory (memory)
        expect(r.files, `minute ${m}`).toEqual({ ...FILES0, memory: 60, table: 60, live: 2 });
        expect(r.gmo, `minute ${m}`).toBe(2);
        expect(world.gmoAsked.map(([, k]) => k).sort(), `minute ${m}`).toEqual(["20260821|ASK", "20260821|BID"]);
        expect(record(r.s), `minute ${m}`).toEqual(record(r0.s));
        expect(r.s.sent ?? 0).toBe(0);
        // the preload's answer is what the database sent for the chart: the 60 kept files
        expect(r.bytes, `minute ${m}`).toBeGreaterThan(60 * 1_000);
      }
      expect(world.sent).toHaveLength(2);
      clean();
    });

    it("v51: the index is never asked for, whatever it would answer (404, 500, a request that fails, rows not of its shape): the same files and record as with it working, no 'kline index failed' line; what is logged names no address", async () => {
      world.subs = [follow("userA")];
      await freshRun(at(I_SELL, 0));
      const base = await freshRun(at(I_SELL, 3));
      expect(base.index).toEqual([]);
      const rows = () => keptIndexModel({ p_interval: "5min", p_symbols: ["USD_JPY"], p_since: "20260101" });
      // (no 5-minute file is kept: the index would hold no row of the pair at all)
      expect(rows()).toEqual([]);
      const modes: Array<[string, () => void]> = [
        ["404", () => (world.failIndex = 404)],
        ["500", () => (world.failIndex = 500)],
        ["throw", () => (world.failIndex = "throw")],
        ["no list", () => (world.indexRows = { rows: [] })],
        ["a date of 7 digits", () => (world.indexRows = [{ s: "USD_JPY", p: "ASK", d: "2026070", n: 1, h: "0000000000000000" }])],
      ];
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        for (const [name, mode] of modes) {
          world.failIndex = null;
          world.indexRows = null;
          mode();
          errors.mockClear();
          const r = await freshRun(at(I_SELL, 3));
          expect(r.index, name).toEqual([]);
          expect(r.files, name).toEqual(base.files);
          expect(r.files, name).toMatchObject({ indexed: -1, index_failed: 0, direct: 0 });
          expect(r.preloads, name).toHaveLength(1);
          expect(r.stores, name).toBe(0);
          expect(record(r.s), name).toEqual(record(base.s));
          const said = errors.mock.calls.map((c) => c.map(String).join(" "));
          expect(said.filter((x) => x.startsWith("kline index failed:")), name).toEqual([]);
          for (const x of said) expect(x, name).not.toMatch(/https?:|sb\.test|user|@/);
        }
      } finally {
        errors.mockRestore();
      }
      expect(world.sent).toHaveLength(1);
      clean();
    });

    it("v51: AUD/JPY's kept files gone: its preload finds none, and its ended files come from GMO and are kept again; USD/JPY's from its own preload; no index call (v43 to v50: no index row of AUD_JPY, its chart read as v43 did)", async () => {
      world.subs = [follow("userA"), follow("userB", "ja", "AUD/JPY")];
      const r0 = await freshRun(at(I_SELL, 0));
      expect(r0.index).toEqual([]);
      expect([...world.klineFiles.keys()].sort()).toEqual([...keptOf("AUD_JPY"), ...KEPT].sort());
      for (const k of [...world.klineFiles.keys()]) if (k.startsWith("AUD_JPY|")) world.klineFiles.delete(k);
      const r = await freshRun(at(I_SELL, 3));
      expect(r.index).toEqual([]);
      expect(r.files).toEqual({ ...FILES0, table: 60, memory: 60, ended: 60, live: 4 });
      expect(r.preloads).toHaveLength(2);
      expect(r.preloads.filter((q) => q.includes("symbol=eq.AUD_JPY"))).toHaveLength(1);
      expect(r.stores).toBe(60);
      expect([...world.klineFiles.keys()].sort()).toEqual([...keptOf("AUD_JPY"), ...KEPT].sort());
      for (const p of ["USD/JPY", "AUD/JPY"]) expect(record(r.s, p), p).toEqual(record(r0.s, p));
      expect(record(r.s, "AUD/JPY")).toMatchObject({ signals: ["macdx:SELL"], fade: { entry: "SELL" } });
      clean();
    });

    it("v51: once a day's files are kept, GMO is not asked for them (the kept copies come from the preload, as v40 to v42): GMO's answer to a kept day's file made wrong (cut short, a close changed, a 503, down for maintenance) changes nothing; GMO is asked for the live file alone (v43 to v50: GMO's answer to a kept file asked for and checked, the kept copy read on a mismatch)", async () => {
      world.subs = [follow("userA")];
      const r0 = await freshRun(at(I_SELL, 0));
      const want = record(r0.s);
      expect(want).toMatchObject({ signals: ["macdx:SELL"], fade: { entry: "SELL" } });
      for (const fault of ["short", "close", "null", "maint"]) {
        world.gmoFault.clear();
        for (const side of ["ASK", "BID"]) world.gmoFault.set(`20260820|${side}`, fault);
        world.gmoAsked = [];
        const r = await freshRun(at(I_SELL, 3));
        expect(r.files, fault).toEqual({ ...FILES0, table: 60, memory: 60, live: 2 });
        expect(world.gmoAsked.map(([, k]) => k).sort(), fault).toEqual(["20260821|ASK", "20260821|BID"]);
        expect(r.stores, fault).toBe(0);
        expect(record(r.s), fault).toEqual(want);
      }
      expect(world.sent).toHaveLength(1);
      // the changed close would bite: the last bar of that day's file (the bar of 2026-08-20 20:00 UTC) is in the pane
      // of the 120 bars judged, and with its close 2.000 higher the bar would not be a SELL
      const last = indexOf["1h"].get(Date.UTC(2026, 7, 20, 20))!;
      expect(last).toBeGreaterThan(I_SELL - 120);
      const changed = closes.map((c, k) => (k === last ? Number((c + 2).toFixed(3)) : c));
      expect(fadeCloseEntryAt(changed.slice(I_SELL - 599, I_SELL + 1))?.side).not.toBe("SELL");
      clean();
    });

    it("a warm instance keeps what it read: at the next hour's close nothing of the ended files is asked for again, from GMO or the table (v51: the 1-hour chart's preload is held for the instance)", async () => {
      world.subs = [follow("userA")];
      await freshRun(at(I_SELL, 0));
      const h = await instance();
      const r3 = await run(h, at(I_SELL, 3));
      expect(r3.files).toEqual({ ...FILES0, table: 60, memory: 60, live: 2 });
      // the next hour's close: the 60 ended files from this instance's memory, the live file from GMO
      const r6 = await run(h, at(I_SELL + 1, 0));
      expect(judged(r6.s)).toMatchObject({ newest: iso(htimes[I_SELL + 1]), bars: 600 });
      expect(r6.files).toEqual({ ...FILES0, memory: 60, live: 2 });
      expect(r6.gets).toEqual([]);
      expect(r6.stores).toBe(0);
      expect(r6.gmo).toBe(2);
      expect(r6.index).toEqual([]);
      clean();
    });

    it("a file not kept: read from GMO and stored once (v40 to v42's way for it, as v43's), the others from the preload; the next fresh run finds it in its preload and stores nothing", async () => {
      world.subs = [follow("userA")];
      const r0 = await freshRun(at(I_SELL, 0));
      world.klineFiles.delete("USD_JPY|ASK|1hour|20260814");
      world.gmoAsked = [];
      const r3 = await freshRun(at(I_SELL, 3));
      expect(r3.files).toEqual({ ...FILES0, table: 59, memory: 59, ended: 1, live: 2 });
      expect(world.gmoAsked.map(([, k]) => k).sort()).toEqual(["20260814|ASK", "20260821|ASK", "20260821|BID"]);
      expect(r3.stores).toBe(1);
      expect([...world.klineFiles.keys()].sort()).toEqual(KEPT);
      const r5 = await freshRun(at(I_SELL, 5));
      expect(r5.files).toEqual({ ...FILES0, table: 60, memory: 60, live: 2 });
      expect(r5.stores).toBe(0);
      for (const r of [r3, r5]) expect(record(r.s)).toEqual(record(r0.s));
      clean();
    });

    it("v51: a file not kept that GMO does not give (a 503 every time): a hole (files.hole), the chart not judged this run (unavailable), nobody mailed, nothing kept for that file; GMO giving it at the next due minute, a fresh instance judges as a clean run (without the guard the walk read an older day in its place)", async () => {
      world.subs = [follow("userA")];
      const r0 = await freshRun(at(I_SELL, 0));
      world.sent.length = 0;
      world.klineFiles.delete("USD_JPY|ASK|1hour|20260814");
      world.klineFiles.delete("USD_JPY|BID|1hour|20260814");
      world.gmoFault.set("20260814|ASK", "null");
      world.gmoFault.set("20260814|BID", "null");
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const r3 = await freshRun(at(I_SELL, 3));
        expect(r3.files.hole).toBeGreaterThan(0);
        const read = (r3.s.reads as Array<Record<string, unknown>>).find((x) => x.pair === "USD/JPY" && x.interval === "1h");
        expect(read).toMatchObject({ pair: "USD/JPY", interval: "1h", error: "unavailable" });
        expect(read).not.toHaveProperty("fade");
        expect(world.sent).toHaveLength(0);
        expect(world.klineFiles.has("USD_JPY|ASK|1hour|20260814")).toBe(false);
        expect(world.klineFiles.has("USD_JPY|BID|1hour|20260814")).toBe(false);
      } finally {
        errors.mockRestore();
      }
      world.gmoFault.clear();
      const r5 = await freshRun(at(I_SELL, 5));
      expect(r5.files.hole).toBe(0);
      expect(record(r5.s)).toEqual(record(r0.s));
      expect(world.sent).toHaveLength(0);
      clean();
    });

    it("the preload's read failing (a 500): every ended file the walk needs is read from GMO (and kept again), the same record; what is logged names no address", async () => {
      world.subs = [follow("userA")];
      const r0 = await freshRun(at(I_SELL, 0));
      world.failPreload = true;
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        const r = await freshRun(at(I_SELL, 3));
        expect(r.preloads).toHaveLength(1);
        expect(r.files).toEqual({ ...FILES0, ended: 60, live: 2 });
        expect(r.stores).toBe(60);
        expect(r.gmo).toBe(62);
        expect(record(r.s)).toEqual(record(r0.s));
        const said = errors.mock.calls.map((c) => c.map(String).join(" "));
        expect(said).toContain("read failed: gmo_kline_files 500");
        for (const x of said) expect(x).not.toMatch(/https?:|sb\.test|user|@/);
      } finally {
        errors.mockRestore();
      }
      expect([...world.klineFiles.keys()].sort()).toEqual(KEPT);
      expect(world.sent).toHaveLength(1);
      clean();
    });

    it("GMO down for maintenance at the first read of the hour (nothing kept): the chart is not judged (maintenance), nothing kept, nobody mailed; the next due minute, a fresh instance with GMO up, judges and mails as a clean run (v43 to v50: maintenance partway through the direct way's files)", async () => {
      world.subs = [follow("userA")];
      for (const side of ["ASK", "BID"]) world.gmoFault.set(`20260821|${side}`, "maint");
      const r0 = await freshRun(at(I_SELL, 0));
      expect(readOf(r0.s)).toEqual({ pair: "USD/JPY", interval: "1h", error: "maintenance" });
      expect(r0.stores).toBe(0);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      world.gmoFault.clear();
      const r3 = await freshRun(at(I_SELL, 3));
      expect(judged(r3.s)).toMatchObject({ newest: iso(htimes[I_SELL]), bars: 600, signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(r3.files).toEqual({ ...FILES0, ended: 60, live: 2 });
      expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "SELL")}`]);
      clean();
    });

    it("GMO's 503 on the live file (the hour's newest bars): the read lacks them, so its newest bar is not the hour's close and the chart is not judged (not_yet), nobody mailed; the next due minute, a fresh instance, judges and mails (v43 to v50: GMO's 503 on a kept 5-minute file, tried again a second later)", async () => {
      world.subs = [follow("userA")];
      // the hour before (05:00 UTC's close, no entry): the ended files kept, as the runs of the day keep them
      expect(entryAt(I_SELL - 1)).toBeNull();
      await freshRun(at(I_SELL - 1, 0));
      expect([...world.klineFiles.keys()].sort()).toEqual(KEPT);
      for (const side of ["ASK", "BID"]) world.gmoFault.set(`20260821|${side}`, "null");
      const r0 = await freshRun(at(I_SELL, 0));
      // (the walk went one JST day further back, Thursday 2026-07-16's, read from GMO and kept)
      expect(readOf(r0.s)).toEqual({ pair: "USD/JPY", interval: "1h", skipped: "not_yet", newest: "2026-08-20T20:00:00.000Z" });
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      world.gmoFault.clear();
      const r3 = await freshRun(at(I_SELL, 3));
      expect(judged(r3.s)).toMatchObject({ newest: iso(htimes[I_SELL]), bars: 600, signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "SELL")}`]);
      clean();
    });

    it("the index made to fail, two of the five pairs' charts followed: it is not asked for (v43 to v50: asked once a run, its failure kept for the run, each chart then read as v43's first build did); each chart reads its own preload, the same records", async () => {
      world.subs = [follow("userA"), follow("userB", "ja", "AUD/JPY")];
      const r0 = await freshRun(at(I_SELL, 0));
      expect(r0.files).toEqual({ ...FILES0, ended: 120, live: 4 });
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        for (const mode of [404, 500, "throw", "rows"] as const) {
          world.failIndex = mode === "rows" ? null : mode;
          world.indexRows = mode === "rows" ? { rows: [] } : null;
          errors.mockClear();
          const r = await freshRun(at(I_SELL, 3));
          expect(r.index, String(mode)).toEqual([]);
          expect(r.files, String(mode)).toEqual({ ...FILES0, table: 120, memory: 120, live: 4 });
          expect(r.preloads, String(mode)).toHaveLength(2);
          for (const p of ["USD/JPY", "AUD/JPY"]) expect(record(r.s, p), `${mode} ${p}`).toEqual(record(r0.s, p));
          expect(errors.mock.calls.map((c) => c.map(String).join(" ")).filter((x) => x.startsWith("kline index failed:")), String(mode)).toEqual([]);
        }
      } finally {
        errors.mockRestore();
      }
      clean();
    });

    it("GMO slow (its answer to the first ended file some 89 s late) runs the read into the run's 90 s budget (FETCH_BUDGET_MS): no GMO request begun past it, the chart not judged, nobody mailed, the files read before it kept; the next due minute, a fresh instance, judges and mails as a clean run (v43 to v50: the index read late in a slow run, the direct way's tries stopped at the deadline)", async () => {
      const BUDGET = 90_000;
      expect(readFileSync("supabase/functions/signal-alerts/index.ts", "utf8")).toContain("const FETCH_BUDGET_MS = 90_000;");
      world.subs = [follow("userA")];
      world.gmoDelayOnce = BUDGET - 1_000;
      const start = at(I_SELL, 0);
      const r0 = await freshRun(start);
      expect(readOf(r0.s)).toEqual({ pair: "USD/JPY", interval: "1h", error: "unavailable" });
      // the walk (fetchRecentQuotes) checks the deadline once a JST day, and GMO's pacing (GMO_GAP_MS) may hold the two
      // requests of a day begun before it up to two gaps past it (v43's direct way checked each try against it); no day
      // is begun after it: the live day, then Thursday's to Tuesday's (2026-08-20 to 08-18), and no older one
      expect(readFileSync("supabase/functions/signal-alerts/index.ts", "utf8")).toContain("const GMO_GAP_MS = 200;");
      for (const [t, k] of world.gmoAsked) expect(t - start, k).toBeLessThanOrEqual(BUDGET + 2 * 200);
      expect([...new Set(world.gmoAsked.map(([, k]) => k.split("|")[0]))]).toEqual(["20260821", "20260820", "20260819", "20260818"]);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      // (the three ended days read before it, both sides, kept)
      expect(r0.stores).toBe(6);
      const r3 = await freshRun(at(I_SELL, 3));
      expect(judged(r3.s)).toMatchObject({ newest: iso(htimes[I_SELL]), bars: 600, signals: ["macdx:SELL"], fade: { fresh: true, entry: "SELL", price: bid(closes[I_SELL]) } });
      expect(mails()).toEqual([`userA: ${subjectJa("ドル/円", "SELL")}`]);
      clean();
    });

    it("no chart asks for the index: the pairs' 1-hour fade (v51), the 1-hour ULTRA, the sharp rise and a 15-minute chart (they read as v43 did, the preload); isKlineDirectChart is false for every pair and chart; at minutes 1, 2 and 4 after the hour, the pairs' 1-hour charts followed, nothing is asked for", async () => {
      for (const p of [...MACDH_PAIRS, "GBP/JPY"]) {
        for (const iv of ["1min", "5min", "15min", "30min", "1h", "4h", "1day"]) expect(isKlineDirectChart(p, iv), `${p} ${iv}`).toBe(false);
      }
      world.subs = [
        follow("userD"),
        { user_id: "userA", pair: "USD/JPY", interval: "1h", lang: "ja", rule: "ultra" },
        { user_id: "userB", pair: "USD/JPY", interval: "1h", lang: "ja", rule: "spike" },
        { user_id: "userC", pair: "AUD/JPY", interval: "15min", lang: "ja", rule: "emarm" },
      ];
      const t = htimes[G_SELL] + H + 1_000;
      expect(gmoIntervalsDue(t)).toEqual(expect.arrayContaining(["5min", "15min", "1h"]));
      const r = await freshRun(t);
      expect(readOf(r.s, "USD/JPY", "1h")).toMatchObject({ bars: 600 });
      expect(judged(r.s)).toMatchObject({ newest: iso(htimes[G_SELL]), fade: { fresh: true } });
      expect(readOf(r.s, "AUD/JPY", "15min")).toBeDefined();
      expect((r.s.reads ?? []).some((x) => x.spike === true)).toBe(true);
      expect(world.indexCalls).toEqual([]);
      expect(r.files).toMatchObject({ indexed: -1, index_failed: 0, direct: 0, matched: 0 });
      expect(r.preloads.length).toBeGreaterThan(0);
      // (the sharp rise's own table, public.spike_ranges, is not faked here)
      expect(world.unrouted.every((x) => x.includes("spike_ranges"))).toBe(true);
      // minutes 1, 2 and 4 after an hourly close, two of the pairs' 1-hour charts followed: nothing asked for
      resetWorld();
      world.subs = [follow("userA"), follow("userB", "ja", "AUD/JPY")];
      for (const m of [1, 2, 4]) {
        const q = await freshRun(at(I_SELL, m));
        expect(q.index, `minute ${m}`).toEqual([]);
        expect(q.gets, `minute ${m}`).toEqual([]);
        expect(q.gmo, `minute ${m}`).toBe(0);
      }
      clean();
    });

    it("v51, the reads of an hour: each minute on a fresh instance, the five pairs' 1-hour charts followed (their files kept by the hour before): the charts are read at minutes 0, 3 and 5 only (v43 to v50: the five pairs' 5-minute charts at 36 minutes an hour), each of the three reading every pair's kept files once (five preloads, the same files) and GMO's live files; the other 57 minutes ask the database and GMO for nothing of them; no run asks for the index", async () => {
      const five = ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"];
      world.subs = five.map((p) => follow("userA", "ja", p));
      // the hour before (05:00 UTC's close, no entry on any of the five here: the same waves): the ended files kept
      await freshRun(at(I_SELL - 1, 0));
      expect(world.klineFiles.size).toBe(5 * 60);
      const out: Array<Awaited<ReturnType<typeof run>>> = [];
      for (let m = 0; m < 60; m++) out.push(await freshRun(at(I_SELL, m)));
      const read = out.flatMap((r, m) => (r.gets.length > 0 || r.gmo > 0 ? [m] : []));
      expect(read).toEqual([0, 3, 5]);
      for (const r of out) expect(r.index).toEqual([]);
      for (const m of [0, 3, 5]) {
        expect(out[m].preloads, `minute ${m}`).toHaveLength(5);
        expect(out[m].one, `minute ${m}`).toEqual([]);
        expect(out[m].files, `minute ${m}`).toEqual({ ...FILES0, table: 5 * 60, memory: 5 * 60, live: 5 * 2 });
        expect(out[m].gmo, `minute ${m}`).toBe(5 * 2);
        expect(out[m].stores, `minute ${m}`).toBe(0);
        expect(out[m].bytes, `minute ${m}`).toBe(out[0].bytes);
        for (const p of five) expect(judged(out[m].s, p), `minute ${m} ${p}`).toMatchObject({ newest: iso(htimes[I_SELL]), bars: 600, signals: ["macdx:SELL"] });
      }
      // (the database's answers to the three reads: the kept files of the five pairs' preloads, made-up bars here)
      expect(out[0].bytes).toBeGreaterThan(5 * 60 * 1_000);
      for (const m of [1, 2, 4, ...Array.from({ length: 54 }, (_, k) => k + 6)]) expect(out[m].bytes, `minute ${m}`).toBe(0);
      // each pair's SELL mailed once
      expect(world.sent).toHaveLength(5);
      clean();
    }, 120_000);

    it("v51, a trading day of the 1-hour charts: every due minute from Tuesday 2026-08-25 12:00 UTC to Wednesday 12:00 UTC (across GMO's roll at 21:00 UTC and 00:00 UTC, when a day's file ends), every run on a fresh instance, USD/JPY's and AUD/JPY's 1-hour charts followed: the index failing or not gives the same records, mails and kept files (it is never asked for); each run reads its kept files from the table and GMO's newest; the day that ended at 00:00 UTC read from GMO once and kept (4 files); every close judged at its three reads; the two BUYs of the day (01:00 and 07:00 UTC) mailed once to each follower (v43 to v50: A/B of the 5-minute direct way against v43's preload)", async () => {
      const from = Date.UTC(2026, 7, 25, 12, 0);
      const minutes: number[] = [];
      for (let t = from; t < from + 24 * H; t += MIN) if ([0, 3, 5].includes(new Date(t).getUTCMinutes())) minutes.push(t + 1_000);
      expect(minutes).toHaveLength(72);
      // the BUYs of the day: the 1-hour bars opened 2026-08-26 00:00 and 06:00 UTC
      expect(entryAt(I_BUY)?.side).toBe("BUY");
      expect(entryAt(958)?.side).toBe("BUY");
      expect([iso(htimes[I_BUY]), iso(htimes[958])]).toEqual(["2026-08-26T00:00:00.000Z", "2026-08-26T06:00:00.000Z"]);
      const sequence = async (failIndex: number | null) => {
        resetWorld();
        world.subs = [follow("userA"), follow("userC", "en", "AUD/JPY")];
        // the files kept by then: every ended 1-hour file of the 40 days before
        clock = from;
        for (let d = 1; d <= 40; d++) {
          const key = jstDayKey(from - d * 24 * H);
          if (!klineFileEnded(key, from)) continue;
          for (const symbol of ["USD_JPY", "AUD_JPY"]) {
            for (const side of ["BID", "ASK"]) world.klineFiles.set(`${symbol}|${side}|1hour|${key}`, { symbol, price_type: side, interval: "1hour", date_key: key, body: gmoFile("1h", side, key) });
          }
        }
        world.failIndex = failIndex;
        const records: unknown[] = [];
        const sums: Record<string, number> = { direct: 0, matched: 0, table: 0, ended: 0, fallback: 0, mismatch: 0, index_failed: 0, hole: 0 };
        let indexed = 0;
        for (const t of minutes) {
          const s = await fresh(t);
          records.push(["USD/JPY", "AUD/JPY"].map((p) => record(s, p) ?? null));
          const f = s.files as Record<string, number>;
          for (const k of Object.keys(sums)) sums[k] += f[k];
          if (f.indexed !== -1) indexed++;
          // every run read its kept files from the table
          expect(f.table, new Date(t).toISOString()).toBeGreaterThan(0);
        }
        return {
          records,
          sums,
          indexed,
          mails: world.sent.map((m) => [m.to, m.subject, m.text]),
          kept: [...world.klineFiles.entries()].map(([k, v]) => [k, JSON.stringify((v.body as Row).data)]).sort(),
          indexCalls: world.indexCalls.length,
        };
      };
      const a = await sequence(404);
      const b = await sequence(null);
      expect(b.records).toEqual(a.records);
      expect(b.mails).toEqual(a.mails);
      expect(b.kept).toEqual(a.kept);
      for (const x of [a, b]) {
        expect(x.indexCalls).toBe(0);
        expect(x.indexed).toBe(0);
        // nothing of the direct way; the day that ended at 00:00 UTC read from GMO once and kept (both sides, two pairs)
        expect(x.sums).toMatchObject({ direct: 0, matched: 0, mismatch: 0, fallback: 0, hole: 0, index_failed: 0, ended: 4 });
        expect(x.sums.table).toBeGreaterThan(72 * 2 * 50);
      }
      // the day held judgments (both charts at each hourly close's three reads) and emails to compare
      const judgedReads = (a.records as Array<Array<Read | null>>).flat().filter((r) => r !== null && typeof r.fade === "object");
      expect(judgedReads.length).toBe(2 * 72);
      expect(a.mails.map((m) => [m[0], m[1]])).toEqual([
        ["userA@example.test", subjectJa("ドル/円", "BUY")],
        ["userC@example.test", subjectEn("AUD/JPY", "BUY")],
        ["userA@example.test", subjectJa("ドル/円", "BUY")],
        ["userC@example.test", subjectEn("AUD/JPY", "BUY")],
      ]);
      clean();
    }, 600_000);
  });
});

// ---- part 3: the function's code, read as text ------------------------------------------------------------------------

describe("v43 the function's code, read as text", () => {
  const fn = readFileSync("supabase/functions/signal-alerts/index.ts", "utf8");
  const ind = readFileSync("supabase/functions/signal-alerts/indicators.ts", "utf8");
  const logic = readFileSync("supabase/functions/signal-alerts/logic.ts", "utf8");
  // the code without its comment lines (the history in the comments names v9's ride)
  const codeOf = (src: string) => src.split("\n").filter((l) => !l.trimStart().startsWith("//")).join("\n");
  // the first argument of every call of `name(` in `src`, as written (to its comma or closing parenthesis at depth 0;
  // strings and template literals with their ${…} taken whole)
  const firstArgs = (src: string, name: string): string[] => {
    const out: string[] = [];
    const re = new RegExp(`(?<![\\w.])${name}\\(`, "g");
    for (let m = re.exec(src); m; m = re.exec(src)) {
      let i = m.index + m[0].length;
      let depth = 0;
      let quote: string | null = null;
      const start = i;
      for (; i < src.length; i++) {
        const c = src[i];
        if (quote) {
          if (c === "\\") i++;
          else if (c === quote) quote = null;
          else if (quote === "`" && c === "$" && src[i + 1] === "{") {
            // a template's ${…}: to its closing brace
            let d = 0;
            for (i += 1; i < src.length; i++) {
              if (src[i] === "{") d++;
              else if (src[i] === "}" && --d === 0) break;
            }
          }
          continue;
        }
        if (c === '"' || c === "'" || c === "`") quote = c;
        else if (c === "(" || c === "[" || c === "{") depth++;
        else if (c === ")" || c === "]" || c === "}") {
          if (depth === 0) break;
          depth--;
        } else if (c === "," && depth === 0) break;
      }
      out.push(src.slice(start, i).trim());
    }
    return out;
  };

  // (v42 changed the shares' email only: any share, research/allstocks-prod-spec.md; the pairs' and gold's fade as v41.
  // v43: the five pairs' fade on 5-minute bars, gold's kept on 1-hour bars; v44 changed one share's chart only, 7267.T's
  // 5-minute bars, stocks.ts; the date is set again at the release)
  // v46: EUR/JPY's fade on its 15-minute chart; v47 changed the shares' due closes only (stocks.ts US_EARLY_CLOSES);
  // v48 gold on its 30-minute chart; v49 every fade at 100%; v50 gold on its 1-hour chart again; v51 the five pairs' fade
  // on their 1-hour chart too; v52 gold's on its 15-minute chart too, its 1-hour chart kept; v53 gold's 15-minute chart
  // cancelled (every pair and gold on its 1-hour chart only, as v51) and every share judged on its 1-hour bars; v54
  // gold's on its 30-minute chart only (as v48 and v49), the five pairs and the shares as v53
  it("is v54 (gold on its 30-minute chart only, as v48 and v49; the five pairs on their 1-hour chart as v51 to v53, at v49's 100%; every share on its 1-hour bars as v53)", () => {
    expect(fn).toContain('const FUNCTION_VERSION = "signal-alerts-v54-2026-12-11";');
    expect(fn).not.toContain("signal-alerts-v53-2026-12-11\";");
    expect(fn).not.toContain("signal-alerts-v52-2026-12-10\";");
    expect(fn).not.toContain("signal-alerts-v51-2026-12-08\";");
  });

  it("the fade is judged in its own try / catch after the other rules' mails; its price from the run's own read of the pair's own chart (fadeQuotes keyed by pair and chart, spec 3.2 item 5); unsettled only on an error; one side a bar", () => {
    expect(fn).toMatch(
      // (v54: the comment between them grew; the window holds it)
      /if \(sigs\.length > 0\) await mailSignals\(sigs\);[\s\S]{0,1200}try \{\s+await fadeAtClose\(pair, interval, closed, newest, said\);\s+\} catch \(err\) \{\s+console\.error\("macdx failed:", pair, interval, errText\(err\)\);/,
    );
    // v52: the fade's followers kept by chart (`${pair}|${interval}`), not by pair (v40 to v51's fadePairs): gold is on
    // two charts, and a follower of one is no follower of the other
    expect(fn).toContain('const fadeSubs = subs.filter((x) => x.rule === "macdx" && isMacdhChart(x.pair, x.interval));');
    expect(fn).toContain("const fadeCharts = new Set(fadeSubs.map((x) => `${x.pair}|${x.interval}`));");
    expect(fn).toContain("const faded = isMacdhChart(pair, interval) && fadeCharts.has(`${pair}|${interval}`);");
    expect(codeOf(fn)).not.toContain("fadePairs");
    // the 1-hour reads stay the sharp rise's (hourQuotes); the read of each pair's own fade chart is kept apart,
    // keyed `${pair}|${interval}` (fadeQuotes), and looked up by the chart judged
    expect(fn).toContain("if (c.interval === \"1h\") hourQuotes.set(c.pair, quotes);");
    expect(fn).toContain("if (isMacdhChart(c.pair, c.interval)) fadeQuotes.set(`${c.pair}|${c.interval}`, quotes);");
    expect(fn).toContain("const fadeQuotes = new Map<string, QuoteCandle[]>();");
    expect(fn).toContain("const entry = fadeCloseEntryAt(closed.map((c) => c.close));");
    expect(fn).toContain("const quote = gold ? null : (fadeQuotes.get(`${pair}|${interval}`) ?? []).find((x) => Date.parse(x.datetime) === newest) ?? null;");
    // the one-chart lines of the first build are gone (spec 3.2 item 5)
    expect(fn).not.toContain("if (c.interval === MACDH_INTERVALS[0]) fadeQuotes.set(c.pair, quotes);");
    expect(fn).not.toContain("fadeQuotes.get(pair)");
    expect(fn).not.toContain("fadeQuotes.set(c.pair,");
    expect(fn).toContain("const price = gold ? last.close : quote ? ridePaidAt(entry.side, quote) : Number.NaN;");
    // spec 3.2 item 2: the bar's length and freshness from the chart's interval
    expect(fn).toContain("const step = LIVE_STEP_MS[interval];");
    expect(fn).toContain("const age = nowMs - (newest + step);");
    expect(fn).toContain("if (age < 0 || age > freshFor(interval)) {");
    expect(fn).toContain('const sig = fadeSignal("macdx", pair, interval, entry, { openMs: newest, closeMs: newest + step, close: last.close, price });');
    // no "1h" and no hour left in fadeAtClose (spec 7.1)
    const fade = fn.slice(fn.indexOf("const fadeAtClose = async ("), fn.indexOf("const judge = async ("));
    expect(fade.length).toBeGreaterThan(500);
    expect(codeOf(fade)).not.toContain('"1h"');
    expect(codeOf(fade)).not.toMatch(/\bHOUR\b/);
    expect(codeOf(fade)).not.toContain("hourQuotes");
    expect(fn).toContain("if (said.fade.error !== undefined) judgedBar.delete(`${pair}|${interval}`);");
    expect(fn).toContain("...signalRow(sig),");
    // one side a bar: mailRide's read has no side filter
    expect(fn).toContain("&bar_time=eq.${e(row.bar_time)}&rule=eq.${e(row.rule)}&select=user_id,side`");
    expect(fn.includes("&side=eq.${row.side}&rule=eq.${e(row.rule)}&select=user_id`")).toBe(false);
    // the charts the app is told of: the columns (MACDH_INTERVALS) and each pair's one chart as `limited` (spec 3.2
    // item 6; v52: each pair's charts, macdhChartsOf, gold's two); the subscriptions read are v39's
    expect(fn).toContain("macdx: { pairs: MACDH_PAIRS, intervals: MACDH_INTERVALS, limited: Object.fromEntries(MACDH_PAIRS.map((p) => [p, [...macdhChartsOf(p)]])) },");
    expect(fn).not.toContain("[p, [MACDH_INTERVAL_OF[p]]]");
    expect(fn).not.toContain("macdx: { pairs: MACDH_PAIRS, intervals: MACDH_INTERVALS },");
    // spec 3.6: the ticks send created_at (set and set_many, every rule), and the test mail lists the rows mailed only
    expect(fn).toContain('body: JSON.stringify({ user_id: userId, pair: body.pair, interval: body.interval, rule, lang: isLang(body.lang) ? body.lang : "ja", created_at: new Date(nowMs).toISOString() }),');
    expect(fn).toContain("body: JSON.stringify(list.map((c) => ({ user_id: userId, pair: c.pair, interval: c.interval, rule, lang, created_at: createdAt }))),");
    expect(fn).toContain(".filter((s) => !isIndicatorRule(s.rule) || isIndicatorChartFor(s.rule, s.pair, s.interval))");
    expect(fn).toContain('readRows("signal_alert_subscriptions?rule=in.(qtrend,ultra,macdx,amdpo3,emarm,spike)&select=user_id,pair,interval,lang,rule")');
    // nothing of a follower is logged by the fade's catch
    for (const line of fn.split("\n").filter((l) => l.includes("console.error") && /macdx/.test(l))) expect(line, line).not.toMatch(/user_id|email|\bid\b/);
  });

  // spec 7.1: "nothing read or written each minute, no state row" held as code text: no rest( or readRows( call in
  // index.ts names macd_rides or macd_ride_state (comments may still name the tables, so the calls are read, not the
  // lines). (It holds with the shares' v9 path still in index.ts too, since that path reached the table only through
  // the helpers removed here; it is to hold once the shares' fade is in, spec 3.3)
  it("no rest( or readRows( call in index.ts names macd_rides or macd_ride_state", () => {
    const calls = [...firstArgs(fn, "rest"), ...firstArgs(fn, "readRows")];
    // the reader found the calls (the sweep's many), and reads their arguments whole
    expect(calls.length).toBeGreaterThan(20);
    expect(calls).toContain('"signal_alert_subscriptions?rule=in.(qtrend,ultra,macdx,amdpo3,emarm,spike)&select=user_id,pair,interval,lang,rule"');
    expect(calls.some((c) => c.startsWith("`signal_alerts?kind=eq.signal&pair=eq.${e(sig.pair)}"))).toBe(true);
    for (const c of calls) {
      expect(c, c).not.toContain("macd_rides");
      expect(c, c).not.toContain("macd_ride_state");
    }
    // and the check can fail: v39's index.ts (origin/main's, kept in the git history) had six such calls
    const v39like = 'const res = await rest(`macd_rides?${filters}&select=${MACD_RIDE_COLUMNS}`);\nconst rows = await readRows(`macd_ride_state?pair=eq.${enc(pair)}`);';
    expect([...firstArgs(v39like, "rest"), ...firstArgs(v39like, "readRows")].filter((c) => /macd_ride/.test(c))).toHaveLength(2);
  });

  it("v9's ride is gone from the pairs' and gold's path: no ride at a close, no minute's check, no state kept", () => {
    for (const gone of [
      "rideAtClose", "rideMinute", "rideStateMemo", "RIDE_STATE_MEMO_MAX", "RIDE_STATE_KEEP_MS", "macd_ride_state", "rideStateOf", "rideStateFrom",
      "rideTouch", "rideCatchUp", "rideEntryAt", "rideCloseStep", "rideFormingOf", "goldHourExtremes", "RIDE_OUT_FRESH_MS", "rideLeaveAt", "ridePairs", "rideSubs",
      "const readRides", "const rideKey", "const rideNow", "const openRide", "const reachRide", "const rideMailThere", "macd-ride.ts", "MACD_RIDE_COLUMNS", "macdRideOf",
    ]) {
      expect(codeOf(fn).includes(gone), gone).toBe(false);
    }
    for (const gone of [
      "RideFacts", "rideCloseSignal", "rideOutSignal", "MACD_RIDE_COLUMNS", "macdRideOf", "rideRowOf", "rideLeaveAt", "rideFormingOf", "goldHourExtremes",
      "RIDE_OUT_FRESH_MS", "ridePnl", "RIDE_MEASURED", "rideMeasuredLine", "renderRideMail", "rideRuleIdOf", "MACDH_AT_RULE_ID", "MACDH_OUT_RULE_ID", "MACDH_RIDE_VERSION",
      "export interface MacdRide", "macd-ride.ts", "rideHeldText", "ride?:", "s.ride",
    ]) {
      expect(codeOf(ind).includes(gone), gone).toBe(false);
    }
    // logic.ts's rideHeldText (v9's email 2's) goes with the ride (spec 3.5): no file of the function defines or calls it
    expect(codeOf(ind).includes("rideHeldText") || codeOf(fn).includes("rideHeldText") || codeOf(logic).includes("rideHeldText")).toBe(false);
    // the fade's signal takes no stop or target from ULTRA's
    const body = ind.slice(ind.indexOf("export const fadeSignal = ("), ind.indexOf("export const signalRow = ("));
    expect(body).not.toContain("ultraLevels");
    expect(body).toMatch(/sl: null,\n\s+tps: null,/);
    // v41 (spec 3.2 items 1 and 3): the ids per chart, built from the constants through macdhRuleId; the single id and
    // version of the first build are gone, and MACDH_INTERVALS is derived from the per-pair map
    expect(ind).not.toContain('export const MACDH_RULE_ID = fadeRuleId("macdx", MACDH_INTERVALS[0], MACDH_FADE_VERSION);');
    expect(ind).not.toContain('export const MACDH_INTERVALS = ["15min"] as const;');
    expect(ind).not.toContain("export const MACDH_FADE_VERSION = 12;");
    // v43: the version per chart with the 5-minute one (13) added, over the named chart type. v48: and the 30-minute
    // one (14, gold's); the column list in its own order, shortest first (INDICATOR_INTERVALS holds no '30min')
    expect(ind).toContain('export type MacdhChart = "5min" | "15min" | "30min" | "1h";');
    // v49: 15 on every chart (the 100% tag)
    expect(ind).toContain('export const MACDH_FADE_VERSION_OF: Readonly<Record<MacdhChart, number>> = { "5min": 15, "15min": 15, "30min": 15, "1h": 15 };');
    expect(ind).toContain("export const MACDH_INTERVAL_OF: Readonly<Record<string, MacdhChart>> = {");
    // v52: gold's second chart in a map of its own, both read through macdhChartsOf (own keys only), the columns every
    // pair's charts in MACDH_CHART_ORDER (v41 to v51: Object.values(MACDH_INTERVAL_OF), one chart a pair). v53: that
    // map empty (v52's { "XAU/USD": ["15min"] } cancelled), the code around it kept
    expect(ind).toContain("export const MACDH_MORE_CHARTS_OF: Readonly<Record<string, readonly MacdhChart[]>> = {};");
    expect(codeOf(ind)).not.toContain('{ "XAU/USD": ["15min"] }');
    expect(ind).toContain('const MACDH_CHART_ORDER = ["5min", "15min", "30min", "1h"] as const;');
    expect(ind).toContain("export const macdhChartsOf = (pair: string): readonly MacdhChart[] => {");
    expect(ind).toContain("export const MACDH_INTERVALS: readonly string[] = MACDH_CHART_ORDER.filter((iv) => MACDH_CHARTS.includes(iv));");
    expect(ind).toContain("const MACDH_CHARTS: readonly string[] = Object.keys(MACDH_INTERVAL_OF).flatMap(macdhChartsOf);");
    expect(ind).not.toContain("const MACDH_CHARTS: readonly string[] = Object.values(MACDH_INTERVAL_OF);");
    // v54: and v48's exception back, gold's MACD chart, which no other rule reads (GOLD_MACDH_CHART, '30min')
    expect(ind).toContain("(macdhChartsOf(pair) as readonly string[]).includes(interval) &&\n  (isIndicatorChart(pair, interval) || (isGold(pair) && interval === GOLD_MACDH_CHART));");
    expect(ind).toContain('export const GOLD_MACDH_CHART = "30min";');
    expect(codeOf(ind)).not.toContain("(macdhChartsOf(pair) as readonly string[]).includes(interval) && isIndicatorChart(pair, interval);");
    expect(codeOf(ind)).not.toContain("MACDH_INTERVAL_OF[pair] === interval");
    // gold's window in item 8: no longer than the bar (v52: 15 minutes on '15min'; 30 on '1h' as before, the one chart of
    // gold's from v53; v54: 20 on '30min', freshFor's, shorter than the bar); item 11 v48's on gold's '30min' (goldBuilt)
    expect(ind).toContain("const goldLastMinute = Math.min(freshFor(s.interval), LIVE_STEP_MS[s.interval] ?? freshFor(s.interval)) / 60_000;");
    expect(ind).toContain("const goldBuilt = gold && s.interval === GOLD_MACDH_CHART;");
    expect(ind).toContain('return fadeRuleId("macdx", interval, MACDH_FADE_VERSION_OF[interval as keyof typeof MACDH_FADE_VERSION_OF]);');
    expect(codeOf(ind)).not.toContain("MACDH_INTERVALS[0]");
    expect(codeOf(fn)).not.toContain("MACDH_INTERVALS[0]");
  });

  it("the pairs' and gold's files import nothing of _shared/macd-ride.ts, and no file under supabase/functions does", () => {
    for (const [name, src] of [["index.ts", fn], ["indicators.ts", ind], ["logic.ts", logic]] as const) {
      expect(src.split("\n").filter((l) => /^\s*(import|export)\b.*macd-ride/.test(l) || /from "\.\.\/_shared\/macd-ride\.ts"/.test(l)), name).toEqual([]);
    }
    // spec 3.5: after the build no file under supabase/functions imports it (the shares' stocks.ts included); it stays
    // as main's v9 file for the v9 morning-check bench, v9's replay and a rollback
    const importers: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = `${dir}/${f}`;
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith(".ts") && /from "[^"]*macd-ride\.ts"/.test(readFileSync(p, "utf8"))) importers.push(p);
      }
    };
    walk("supabase/functions");
    expect(importers).toEqual([]);
  });

  it("v43 (kline-direct.ts): the index is asked for in keptIndex only, over the preload's own span; the preload is skipped only for a 5-minute chart of the five pairs whose index was read and holds its symbol; directFetcher stores nothing; the new error lines name no id or address; the migration's function reads only, in an empty search path, for the service role only; v51: the code stays, and no chart is read that way (isKlineDirectChart, a 5-minute MACD fade chart, is false for every chart, every pair's fade chart being '1h'; v54: gold's '30min')", () => {
    // v51: kline-direct.ts's test of a chart, unchanged, now true of none
    expect(readFileSync("supabase/functions/signal-alerts/kline-direct.ts", "utf8")).toContain('  interval === "5min" && isMacdhChart(pair, interval);');
    for (const p of MACDH_PAIRS) {
      expect(MACDH_INTERVAL_OF[p], p).toBe(p === "XAU/USD" ? "30min" : "1h");
      for (const iv of ["5min", "15min", "30min", "1h"]) expect(isKlineDirectChart(p, iv), `${p} ${iv}`).toBe(false);
    }
    const code = codeOf(fn);
    // one call of the index, in keptIndex, and the name nowhere else in the code
    expect(firstArgs(fn, "rest").filter((c) => c.includes("gmo_kline_index"))).toEqual(['"rpc/gmo_kline_index"']);
    expect(code.split("gmo_kline_index")).toHaveLength(2);
    const kept = fn.slice(fn.indexOf("const keptIndex = ("), fn.indexOf("const keptFile = async ("));
    expect(kept.length).toBeGreaterThan(500);
    expect(kept).toContain('const res = await rest("rpc/gmo_kline_index", { method: "POST", body: JSON.stringify({ p_interval: name, p_symbols: symbols, p_since: since }) });');
    expect(kept).toContain("keptIndexRead ??= (async () => {");
    // its span is the preload's: jstDayKey(nowMs - days a day), days klinePreloadDays of HISTORY_BARS + 1 bars
    expect(kept).toContain('const since = jstDayKey(nowMs - klinePreloadDays("5min", HISTORY_BARS + 1) * 24 * 60 * MIN);');
    expect(fn).toContain("const preload = async (pair: string, interval: string, bars: number = HISTORY_BARS + 1) => {");
    expect(fn).toContain('const days = spec.key === "day" ? klinePreloadDays(interval, bars) : Number.POSITIVE_INFINITY;');
    expect(fn).toContain("? jstDayKey(nowMs - days * 24 * 60 * MIN)");
    // the GMO loop: the preload only when the index cannot stand in for it
    expect(fn).toContain("const direct = isKlineDirectChart(c.pair, c.interval);");
    expect(fn).toContain("const index = direct ? await keptIndex() : null;");
    expect(fn).toContain("const usable = index !== null && symbolsOf(index).has(GMO_SYMBOLS[c.pair]);");
    expect(fn).toContain("if (!usable) await preload(c.pair, c.interval);");
    // (v51: chartFetcher's guard on a MACD fade chart, its hole as directFetcher's)
    expect(fn).toContain("? directFetcher(latestCloseMs(c.interval, nowMs), step, index)");
    expect(fn).toContain(": chartFetcher(latestCloseMs(c.interval, nowMs), step, isMacdhChart(c.pair, c.interval));");
    expect(fn).toContain("const chartFetcher = (closeMs: number, stepMs: number, guard = false): Fetcher => async (url) => {");
    expect(fn).toContain("} else if (guard) {\n          files.hole++;\n        }");
    // every preload( call: that one, and the sharp rise's 1-hour one (as before)
    expect(firstArgs(code, "preload")).toEqual(["c.pair", "pair"]);
    expect(code).toContain('await preload(pair, "1h", SPIKE.bars + 3);');
    // keptIndex is reached only past the judged, deadline and maintenance checks
    const loop = fn.slice(fn.indexOf("for (const c of gmoCharts) {"), fn.indexOf("const quotes = await fetchLiveQuotes(c.pair, c.interval, nowMs, deadline, fetcher, HISTORY_BARS + 1);"));
    expect(loop.indexOf('skipped: maintenance ? "maintenance" : "deadline"')).toBeGreaterThan(0);
    expect(loop.indexOf("await keptIndex()")).toBeGreaterThan(loop.indexOf('skipped: maintenance ? "maintenance" : "deadline"'));
    // directFetcher: chartFetcher's way for live files and files not kept; GMO's answer never stored here
    const df = fn.slice(fn.indexOf("const directFetcher = ("), fn.indexOf("// Each fresh signal to each follower of its chart"));
    expect(df.length).toBeGreaterThan(500);
    expect(df).toContain("const base = chartFetcher(closeMs, stepMs);");
    expect(df).toContain("if (!f || !klineFileEnded(f.date, nowMs)) return base(url);");
    expect(df).toContain("if (kept === undefined || klineMemory.has(k)) return base(url);");
    expect(df).not.toContain("storeFile(");
    expect(df).toContain("(got as { data: unknown[] }).data.length === kept.n && (await klineDigest(got)) === kept.h");
    // the new error lines: a status, "rows" or errText (which takes out any URL), nothing of a follower
    const errs = fn.split("\n").filter((l) => /console\.error\("kline (index|file read) failed:"/.test(l));
    expect(errs).toHaveLength(4);
    for (const l of errs) expect(l.trim(), l).toMatch(/^console\.error\("kline (index|file read) failed:", (res\.status|"rows"|errText\(err\))\);$/);
    // the migration: a read-only SQL function, no write, its own empty search path, run by the service role only
    const mig = readFileSync("supabase/migrations/20261128130000_gmo_kline_index.sql", "utf8");
    expect(mig).toContain("revoke all on function public.gmo_kline_index(text, text[], text) from public, anon, authenticated;");
    expect(mig).toContain("grant execute on function public.gmo_kline_index(text, text[], text) to service_role;");
    const migCode = mig.split("\n").filter((l) => !l.trimStart().startsWith("--")).join("\n");
    for (const w of ["create or replace function public.gmo_kline_index(p_interval text, p_symbols text[], p_since text)", "language sql", "\nstable\n", "security invoker", "set search_path = ''", "from public.gmo_kline_files f"]) expect(migCode, w).toContain(w);
    expect(migCode).not.toMatch(/\b(insert|update|delete|truncate|merge|alter|drop|copy|definer|volatile)\b/i);
    expect(migCode.match(/\bgrant\b/gi)).toHaveLength(1);
    expect(migCode.match(/\brevoke\b/gi)).toHaveLength(1);
  });
});
