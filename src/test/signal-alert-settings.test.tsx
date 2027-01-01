import { describe, it, expect, vi, beforeEach } from "vitest";
import { render as rtlRender, screen, fireEvent, waitFor, cleanup, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/lib/i18n";

const toast = vi.hoisted(() => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import SignalAlertSettings from "../components/SignalAlertSettings";
import { ja } from "../lib/i18n/ja";
import { en } from "../lib/i18n/en";
// v49: the same, for the describe that puts v48's words back (view48)
const jaNow = ja;
const enNow = en;
import { AlertRequestError, indicatorChartOffered, normalizeAlertSettings, type AlertSettings } from "../lib/signalAlerts";
import {
  INDICATOR_INTERVALS,
  INDICATOR_PAIRS,
  MACDH_INTERVALS,
  MACDH_INTERVAL_OF,
  MACDH_PAIRS,
  SWEEPX_INTERVALS,
  macdhChartsOf,
  SWEEPX_PAIRS,
  SWEEPX_RULE_ID,
  gmoIntervalsDue,
  indicatorIntervalsFor,
} from "../../supabase/functions/signal-alerts/indicators";
import { FADE_MEASURED_NOTES } from "../../supabase/functions/_shared/macd-fade-measured";
import { CLOSES_1H, STOCK_FRESH_MS } from "../../supabase/functions/signal-alerts/stocks";
import { readFileSync } from "node:fs";

// 〔switch〕 (research/macdfade15min-prod-spec.md section 5, macdxNotes [0]): the UTC date of v41's first answer, ja
// 「2026年11月D日」, en "D November 2026", written in step 4's PR as FUNCTION_VERSION's date is (3.7); read from the
// function, so that the two dates change together at the release (if v41 first answers on another UTC date than
// FUNCTION_VERSION's, section 5's src/-only PR that corrects 〔switch〕 puts that date here in place of this reading).
// v42 (research/allstocks-prod-spec.md) moved FUNCTION_VERSION on (signal-alerts-v42-…); 〔switch〕 stays v41's first
// answer, so its date is the one v41's version line held (v41 first answered 2026-11-20 08:05 UTC, docs §8.156)
const SWITCH_DATE = "signal-alerts-v41-2026-11-20".match(/^signal-alerts-v41-(\d{4})-(\d{2})-(\d{2})$/)!;
// v42 (research/allstocks-prod-spec.md 6.4): stockmacdNotes [0], ja and en (pinned to that file's text below)
const V42_NOTE0_JA =
  "Yahoo の検索で見つかる米国株と日本株（Yahoo が株として出す、米国の取引所と東証の銘柄）の15分足で判定します。上の「通知する株を探す」で探して足せます。通知する株は、使う人全員で合わせて50銘柄までです（同じ株は、何人がチェックしても1銘柄と数えます）。はじめから表に出している22銘柄（米国株8・日本株14）は、前の決まりで過去の数字を測った銘柄です。今の決まりは、株では測っていません。";
const V42_NOTE0_EN =
  "Judged on the 15-minute chart of US and Japanese stocks that Yahoo's search finds (what Yahoo lists as equities on US exchanges and the Tokyo Stock Exchange). Find one with \"Find a stock to alert\" above and add it. Up to 50 stocks can be alerted for all users together (a stock counts once, however many people tick it). The 22 stocks in the table from the start (8 US, 14 Japanese) are the ones the earlier rule was measured on. The present rule is not measured on stocks.";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SWITCH_JA = `${Number(SWITCH_DATE[1])}年${Number(SWITCH_DATE[2])}月${Number(SWITCH_DATE[3])}日`;
const SWITCH_EN = `${Number(SWITCH_DATE[3])} ${MONTHS[Number(SWITCH_DATE[2]) - 1]} ${SWITCH_DATE[1]}`;

// research/macdfade15min-prod-spec.md 3.5 (review finding (1)): the forbidden-number patterns, the same four in
// src/test/landing.test.tsx and src/test/signal-alert-settings.test.tsx, copied from the spec (pinned to it below): the
// 1-hour runs' numbers (v40's run 44099401423 and run 44555599946), the 15-minute run's (44535888012, and the first run's
// 3.31 / 0.90) with the release's docs section 8.156, the durations the notes print and the minutes behind them, and the
// per-pair comparison the owner's choice rests on
const FORBIDDEN_NUMBERS = [
  /1,?490|1,?468|3\.26|3\.2[01]|2\.08|9,?820|1,?733|2,?243|0\.26|4\.30|3\.28|4\.44|0\.7[57]|3\.11|2\.6[01]|4\.42|5\.16|5\.74|0\.0[56]|5\.34|4\.10|0\.83|5\.42|5\.81|10\.7|8\.155/,
  /6,?006|5,?926|2\.41|3\.3[12]|3\.19|0\.9[01]|0\.78|0\.80|2\.24|2\.25|5\.70|44,?784|1,?913|2,?975|11\.9|2\.67|5\.69|1\.29|3\.41|0\.82|0\.30|3\.86|4\.94|5\.18|5,?681|784,?561|959,?205|8\.156/,
  /約?(545|666|477|617)\s?日|(545|666|477|617) days|4,?489|687,?037|888,?900/,
  /99\.18|98\.91|98\.90|99\.00|98\.56|98\.61|98\.67|98\.73|98\.04|97\.44|99\.42|99\.14|99\.12|98\.75|98\.70|98\.48|98\.51|98\.31|1,?167|1,?180|1,?184|1,?185|1,?200|1,?201|1,?207|1,?217|1,?224|0\.51|0\.72/,
];

// research/macdfade15min-prod-spec.md 4.1 and section 5 ("Tests to change") held v41's texts to name each pair's own
// chart (perPairLeft: 「15分足」 beside USD/JPY, AUD/USD or the shares, 「1時間足」 beside EUR/JPY, AUD/JPY, EUR/USD or gold).
// v43 moved the five pairs to 5-minute bars: chartWordsLeft, below, is that pin for v43's map

// v43 (signal-alerts v43; the owner, 2026-11-26: 「fxと金は全て5分足に切り替えて」, then 「いや、もう本番変えて。 5分足に」;
// 2026-11-27: 「金は1時間足で判断して」): the five pairs' fade emails on 5-minute bars, gold's on 1-hour bars. No spec file
// holds v43's screen texts: each text that named the fade's charts is v41's (research/macdfade15min-prod-spec.md section
// 5) with the swaps below, [v41's words, v43's words], each found once; put back (back43), the text is v41's again,
// which the describe at the end holds against the spec file word for word. macdxNotes [0] is rewritten whole (V43_NOTE0,
// v46's since then: V48_NOTE0; v50's: V50_NOTE0; v51's now: V51_NOTE0). v51: the v43 sides below stay v50's words (the
// record); the screen's texts are v51's, and V51's swaps (below V50_NOTE0) are put back first
type Swap = readonly [string, string];
const back43 = (t: string, swaps: readonly Swap[]): string =>
  swaps.reduce((x, [v41, v43]) => {
    expect(x.split(v43).length - 1, v43.slice(0, 50)).toBe(1);
    return x.replace(v43, v41);
  }, t);
const V43: Record<"timing" | "pairs" | "other" | "win" | "honest" | "intro" | "notes11" | "notes12", Record<"ja" | "en", readonly Swap[]>> = {
  // the card's lead and the FAQ's 「メールはいつ届きますか？」: when the fade is judged
  timing: {
    ja: [["MACD の逆張りは、ドル/円・豪ドル/ドルは15分足の確定の直後・1分後・3分後の読み込みで、ユーロ/円・豪ドル/円・ユーロ/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、", "MACD の逆張りは、ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足の、ユーロ/円は15分足の確定の直後・1分後・3分後の読み込みで、"]],
    en: [["the MACD fade is judged and sent on USD/JPY and AUD/USD at the reads right after the 15-minute close and 1 and 3 minutes after, on EUR/JPY, AUD/JPY and EUR/USD at the reads right after the 1-hour close and 3 and 5 minutes after, ", "the MACD fade is judged and sent on USD/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 5-minute close and 1 and 3 minutes after, on EUR/JPY at the reads right after the 15-minute close and 1 and 3 minutes after, "]],
  },
  // the FAQ's chart list
  pairs: {
    ja: [["MACD の逆張りのサインをドル/円・豪ドル/ドルの15分足と、ユーロ/円・豪ドル/円・ユーロ/ドル・金の1時間足から選べます。", "MACD の逆張りのサインをドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足と、ユーロ/円の15分足と、金の1時間足から選べます。"]],
    en: [["and for the MACD fade signals on the 15-minute bars of USD/JPY and AUD/USD and the 1-hour bars of EUR/JPY, AUD/JPY, EUR/USD and gold.", "and for the MACD fade signals on the 5-minute bars of USD/JPY, AUD/JPY, EUR/USD and AUD/USD, the 15-minute bars of EUR/JPY and the 1-hour bars of gold."]],
  },
  // the FAQ's 「他のツールと何が違いますか？」: the closes the fade is judged at
  other: {
    ja: [["（MACD の逆張りも、ペアごとに15分足か1時間足の確定で判定します）", "（MACD の逆張りも、ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足、ユーロ/円は15分足、金は1時間足の確定で判定します）"]],
    en: [["(the MACD fade too, at 15-minute or 1-hour closes, by pair)", "(the MACD fade too, at 5-minute closes on USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute closes on EUR/JPY and 1-hour closes on gold)"]],
  },
  // the FAQ's 「勝率はどのくらいですか？」: the measured numbers are not the 5-minute bars' the emails are judged on
  win: {
    ja: [["MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。", "MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルのメールを判定する5分足では、測っていません（ユーロ/円のメールは、測った15分足で判定します）。"]],
    en: [["The MACD fade has its own numbers, measured on the five pairs only, on 15-minute and on 1-hour bars, in the settings' notes. ", "The MACD fade has its own numbers, measured on the five pairs only, on 15-minute and on 1-hour bars, in the settings' notes. Its emails on USD/JPY, AUD/JPY, EUR/USD and AUD/USD are judged on 5-minute bars, where it has not been measured (those on EUR/JPY on 15-minute bars, where it was). "]],
  },
  // the sales page's honesty section, likewise
  honest: {
    ja: [["勝率では比べません。それ以外のアプリのサインは、", "勝率では比べません。測ったのは15分足と1時間足で、ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルのメールを判定する5分足では測っていません（ユーロ/円のメールは、測った15分足で判定します）。それ以外のアプリのサインは、"]],
    en: [["and is not compared by one. Of the app's other signals,", "and is not compared by one. It was measured on 15-minute and 1-hour bars; its emails on USD/JPY, AUD/JPY, EUR/USD and AUD/USD are judged on 5-minute bars, where it has not been measured (those on EUR/JPY on 15-minute bars, where it was). Of the app's other signals,"]],
  },
  // the fade tab's intro: the charts, whose choices, what was measured
  intro: {
    ja: [
      ["ドル/円・豪ドル/ドルの15分足と、ユーロ/円・豪ドル/円・ユーロ/ドルと金（XAU/USD）の1時間足だけです（時間足は、ペアごとにオーナーが選びました）。", "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足と、ユーロ/円の15分足と、金（XAU/USD）の1時間足だけです（時間足は、オーナーが選びました）。"],
      ["96%・足の確定で判定すること・ペアごとの時間足・15分足の MACD の枠を新しい120本にすること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい120本）は、アプリのその時間足のチャートの枠と同じです。", "96%・足の確定で判定すること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、その時間足の新しい120本（5分足では120本 × 5分 = 10時間、15分足では120本 × 15分 = 30時間）で、アプリのその時間足のチャートの枠と同じです。"],
      ["5ペアを15分足と1時間足で測った数字は下の注に、金では測っていません。", "5ペアを15分足と1時間足で測った数字は下の注にあり、4ペアのメールを判定する5分足では測っていません（ユーロ/円のメールを判定する15分足は、測った時間足です）。金では測っていません。"],
    ],
    en: [
      ["15-minute bars of USD/JPY and AUD/USD and 1-hour bars of EUR/JPY, AUD/JPY, EUR/USD and gold (XAU/USD) only (the owner chose each pair's timeframe).", "5-minute bars of USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute bars of EUR/JPY and 1-hour bars of gold (XAU/USD) only (the owner chose the timeframes)."],
      ["96%, judging at the bar's close, each pair's timeframe, the 15-minute MACD pane of the newest 120 bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest 120 bars) is the same as the app's chart's on that timeframe.", "96%, judging at the bar's close, the timeframes, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the timeframe (on 5-minute bars, 120 × 5 minutes = 10 hours; on 15-minute bars, 120 × 15 minutes = 30 hours), the same as the app's chart's on that timeframe."],
      ["Measured on the five pairs on 15-minute and on 1-hour bars (see the notes below); not measured on gold.", "Measured on the five pairs on 15-minute and on 1-hour bars (see the notes below), not on the 5-minute bars four pairs' emails are judged on (EUR/JPY's are judged on 15-minute bars, a timeframe measured); not measured on gold."],
    ],
  },
  // macdxNotes [11]: whose choices
  notes11: {
    ja: [["96%・足の確定で判定すること・ペアごとの時間足（ドル/円・豪ドル/ドルは15分足、ユーロ/円・豪ドル/円・ユーロ/ドルと金は1時間足）・15分足の MACD の枠を新しい120本にすること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい120本）は、アプリのその時間足のチャートの枠と同じです。", "96%・足の確定で判定すること・時間足（ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足、ユーロ/円は15分足、金は1時間足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、その時間足の新しい120本（5分足では120本 × 5分 = 10時間、15分足では120本 × 15分 = 30時間）で、アプリのその時間足のチャートの枠と同じです。"]],
    en: [["96%, judging at the bar's close, each pair's timeframe (15-minute bars for USD/JPY and AUD/USD, 1-hour bars for EUR/JPY, AUD/JPY, EUR/USD and gold), the 15-minute MACD pane of the newest 120 bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest 120 bars) is the same as the app's chart's on that timeframe.", "96%, judging at the bar's close, the timeframes (5-minute bars for USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute bars for EUR/JPY, 1-hour bars for gold), the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the timeframe (on 5-minute bars, 120 × 5 minutes = 10 hours; on 15-minute bars, 120 × 15 minutes = 30 hours), the same as the app's chart's on that timeframe."]],
  },
  // macdxNotes [12]: the weekend's last bar on GMO's bars (the 5-minute one seen on one US-summer Friday, docs §8.115:
  // GMO's 5-minute files of 2026-10-09, read from the database on 2026-10-13, ran to the bar opened 20:55 UTC; other
  // weeks not counted)
  notes12: {
    ja: [["（GMO の足では、ドル/円・豪ドル/ドルの15分足は金曜 20:45〜21:00 UTC の足、ユーロ/円・豪ドル/円・ユーロ/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）。", "（GMO の足では、ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足は金曜 20:55〜21:00 UTC の足です。米国の夏時間の金曜1日〈2026年10月9日〉で見たもので、ほかの週の5分足は数えていません。ユーロ/円の15分足は、15分ごとの区切りから金曜 20:45〜21:00 UTC の足のはずですが、数えていません。金の足は数えていません）。"]],
    en: [["(on GMO's bars: on the 15-minute chart of USD/JPY and AUD/USD the bar 20:45–21:00 UTC on Friday, on the 1-hour chart of EUR/JPY, AUD/JPY and EUR/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted).", "(on GMO's bars: on the 5-minute chart of USD/JPY, AUD/JPY, EUR/USD and AUD/USD the bar 20:55–21:00 UTC on Friday, as seen on one Friday in US summer time, 9 October 2026; the 5-minute bars of other weeks have not been counted. On EUR/JPY's 15-minute chart it should be the bar 20:45–21:00 UTC on Friday, by the quarter-hour grid, but that has not been counted. Gold's bars have not been counted)."]],
  },
};
// v43 too (the owner, 2026-11-27: 「信越化学工業 のメールは1時間足で判断して」): Shin-Etsu Chemical's (4063.T) stock MACD
// emails on 1-hour bars, every other share's on 15-minute bars. Each text that said the shares are judged on 15-minute
// bars is v41's or v42's with the swaps below, [the text before, v43's], each found once; put back (back43), the text
// is the one research/macdfade15min-prod-spec.md section 5 or research/allstocks-prod-spec.md 6.4 and 6.5 hold, word
// for word, as the describes below check. Every v43 side names Shin-Etsu Chemical. v44 (the owner, 2026-11-29:
// 「ホンダは5分足で判断してメール。」): Honda Motor's (7267.T) on 5-minute bars, named beside Shin-Etsu Chemical in each v43
// side (the sides below are v44's), and three swaps more, each marked "v44"
const V43S: Record<"stockNote" | "faq" | "intro" | "notes0" | "notes1" | "notes2" | "notes3" | "notes5", Record<"ja" | "en", readonly Swap[]>> = {
  // the chart's stock data note: its last parenthesis
  stockNote: {
    ja: [["（Yahoo の検索で見つかる株の15分足。使う人全員で合わせて50銘柄まで）", "（Yahoo の検索で見つかる株の15分足。信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足。使う人全員で合わせて50銘柄まで）"]],
    en: [["(the 15-minute chart of a stock Yahoo's search finds; up to 50 stocks for all users together)", "(the 15-minute chart of a stock Yahoo's search finds, the 1-hour chart for Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta, the 30-minute chart for Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft and the 5-minute chart for Honda Motor, Mitsubishi Corporation and Fast Retailing; up to 50 stocks for all users together)"]],
  },
  // the FAQ's 「メールはいつ届きますか？」: when the shares are judged
  faq: {
    ja: [
      ["、株は15分足の確定の後の読み込みで判定して送ります。", "、株は15分足（信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足）の確定の後の読み込みで判定して送ります。"],
      // v44
      ["確定の15分ほど後です（15分足では、まだ測っていません）", "確定の15分ほど後です（15分足・30分足・5分足では、まだ測っていません）"],
    ],
    en: [
      ["and on stocks at a read after each 15-minute close;", "and on stocks at a read after each 15-minute close (each 1-hour close for Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta, each 30-minute close for Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft, each 5-minute close for Honda Motor, Mitsubishi Corporation and Fast Retailing);"],
      // v44
      ["(not yet measured on 15-minute bars)", "(not yet measured on 15-minute, 30-minute or 5-minute bars)"],
    ],
  },
  // the stock tab's intro
  intro: {
    ja: [["米国株と日本株の15分足で、", "米国株と日本株の15分足（信越化学工業〈4063.T〉・任天堂〈7974.T〉・東京エレクトロン〈8035.T〉・キーエンス〈6861.T〉・テスラ〈TSLA〉・メタ〈META〉は1時間足、三菱UFJフィナンシャル・グループ〈8306.T〉・トヨタ自動車〈7203.T〉・マイクロソフト〈MSFT〉は30分足、ホンダ〈7267.T〉・三菱商事〈8058.T〉・ファーストリテイリング〈9983.T〉は5分足）で、"], ["（1つの足で1通だけ）。15分足が確定した時に、", "（1つの足で1通だけ）。足が確定した時に、"]],
    en: [["on US and Japanese stocks' 15-minute charts. When a 15-minute bar closes with", "on US and Japanese stocks' 15-minute charts (the 1-hour chart for Shin-Etsu Chemical, 4063.T, Nintendo, 7974.T, Tokyo Electron, 8035.T, Keyence, 6861.T, Tesla, TSLA, and Meta, META, the 30-minute chart for Mitsubishi UFJ Financial Group, 8306.T, Toyota Motor, 7203.T, and Microsoft, MSFT, and the 5-minute chart for Honda Motor, 7267.T, Mitsubishi Corporation, 8058.T, and Fast Retailing, 9983.T). When a bar closes with"]],
  },
  // stockmacdNotes [0]: which shares, on which chart
  notes0: {
    ja: [["東証の銘柄）の15分足で判定します。", "東証の銘柄）の15分足で判定します（信越化学工業〈4063.T〉・任天堂〈7974.T〉・東京エレクトロン〈8035.T〉・キーエンス〈6861.T〉・テスラ〈TSLA〉・メタ〈META〉は1時間足で、三菱UFJフィナンシャル・グループ〈8306.T〉・トヨタ自動車〈7203.T〉・マイクロソフト〈MSFT〉は30分足で、ホンダ〈7267.T〉・三菱商事〈8058.T〉・ファーストリテイリング〈9983.T〉は5分足で判定します。信越化学工業は 2026-11-27 に、ほかの11銘柄は 2026-11-29 にオーナーが決めました）。"]],
    en: [["Tokyo Stock Exchange). Find one", "Tokyo Stock Exchange); Shin-Etsu Chemical (4063.T), Nintendo (7974.T), Tokyo Electron (8035.T), Keyence (6861.T), Tesla (TSLA) and Meta (META) are judged on the 1-hour chart, Mitsubishi UFJ Financial Group (8306.T), Toyota Motor (7203.T) and Microsoft (MSFT) on the 30-minute chart and Honda Motor (7267.T), Mitsubishi Corporation (8058.T) and Fast Retailing (9983.T) on the 5-minute chart (the owner's choices: Shin-Etsu Chemical on 2026-11-27, the other eleven on 2026-11-29). Find one"]],
  },
  // [1]: the closes looked at
  notes1: {
    ja: [["見るのは15分足の確定ごとです。", "見るのは15分足（信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足）の確定ごとです。"]],
    en: [["a stock is looked at at each 15-minute close. ", "a stock is looked at at each 15-minute close (Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta at each 1-hour close, Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft at each 30-minute close, Honda Motor, Mitsubishi Corporation and Fast Retailing at each 5-minute close). "]],
  },
  // [2]: 4063.T's 1-hour closes (v40's), the 15-minute bars' 11:30 row named as theirs, and the Tokyo delay seen on the
  // 1-hour reads (docs §8.141)
  notes2: {
    ja: [
      ["日本株は 9:15〜11:30 と 12:45〜15:30 の15分ごとに足が確定し、", "日本株は 9:15〜11:30 と 12:45〜15:30 の15分ごとに足が確定し（1時間足の信越化学工業・任天堂・東京エレクトロン・キーエンスは、10:00・11:00・11:30・13:00・14:00・15:00・15:30 に確定します。11:00 の足は昼休みの 11:30 まで、12:00 と書かれた足は 12:30〜13:00、15:00 の足は大引けの 15:30 までです。30分足の三菱UFJフィナンシャル・グループ・トヨタ自動車は、9:30〜11:30 と 13:00〜15:30 の30分ごとに確定します。前場の引け（11:30）の値段は1本の足〈11:30〜12:00〉になり、12:00 の行は Yahoo では空でした。15:00 の足は大引けの 15:30 までです〈2026-11-29 に、Yahoo の三菱UFJフィナンシャル・グループの30分足の時刻の並びだけを見ました〉。5分足のホンダ・三菱商事・ファーストリテイリングは、足が 9:05〜11:25 と 12:30〜15:20 に始まり、それぞれ5分後に確定します。15:20 の足は取引時間の最後の足で、大引けの 15:30 に確定します。前場の引け（11:30）の値段は1本の足〈11:30〜11:35〉になります。9:00 の足は、見た2日とも Yahoo では空でした。その日のうちは、大引けの 15:30 の値段が 15:20 の足の終値になります（取引時間の後の答えで見たもので、取引時間中の答えでは、まだ見ていません）。2026-11-29 に、Yahoo のホンダ・三菱商事の5分足の時刻の並びだけを見ました〈ファーストリテイリングの5分足は見ていません〉）、"],
      // v45: Tesla's 1-hour and Microsoft's 30-minute closes, and the 30-minute bars not seen in a US share's mail yet
      ["米国株はニューヨークの 9:45〜16:00 の15分ごと、", "米国株はニューヨークの 9:45〜16:00 の15分ごと（1時間足のテスラ・メタは 10:30・11:30・12:30・13:30・14:30・15:30・16:00 に確定し、15:30 の足は 16:00 までです。30分足のマイクロソフトは 10:00〜16:00 の30分ごとに確定します）、"],
      ["15分足では、まだ見ていません）。受信箱", "15分足と、30分足のマイクロソフトでは、まだ見ていません）。受信箱"],
      ["確定から45分を過ぎた足は送りません。日本株の前場の引け（11:30）の値段は、", "確定から45分を過ぎた足は送りません。15分足では、日本株の前場の引け（11:30）の値段は、"],
      ["15分ほど後に判定して送ります（15分足で実際に何分後になるかは、まだ測っていません）。", "15分ほど後に判定して送ります（1時間足では、2026-11-06 に、確定の約15分後に判定していました。15分足と、30分足（三菱UFJフィナンシャル・グループ・トヨタ自動車）と5分足（ホンダ・三菱商事・ファーストリテイリング）で実際に何分後になるかは、まだ測っていません。5分足（ホンダ・三菱商事・ファーストリテイリング）では、15分の遅れは足3本ほどです。読み込みで判定するのは、その時に確定している一番新しい足だけなので、5分足（ホンダ・三菱商事・ファーストリテイリング）では、読み込みが5分ほど止まると、その間の足のメールは出ません）。"],
      // v44: 7267.T's 5-minute auction bar, never mailed
      ["まだ見ていません）。東証の値段は", "まだ見ていません）。5分足（ホンダ・三菱商事・ファーストリテイリング）の 11:30〜11:35 の足と、30分足（三菱UFJフィナンシャル・グループ・トヨタ自動車）の 11:30〜12:00 の足でも同じく、メールを送りません（コードから数えたもので、昼休みの間の Yahoo の答えは、まだ見ていません）。東証の値段は"],
    ],
    en: [
      ["from 12:45 to 15:30 Tokyo time; a bar is judged", "from 12:45 to 15:30 Tokyo time (Shin-Etsu Chemical's, Nintendo's, Tokyo Electron's and Keyence's, on the 1-hour chart, at 10:00, 11:00, 11:30, 13:00, 14:00, 15:00 and 15:30: the 11:00 bar ends at the lunch break, 11:30, the bar stamped 12:00 runs from 12:30 to 13:00, and the 15:00 bar ends at the closing auction, 15:30; Mitsubishi UFJ Financial Group's and Toyota Motor's, on the 30-minute chart, every 30 minutes from 9:30 to 11:30 and from 13:00 to 15:30: the morning's closing price, 11:30, is a bar of its own, 11:30 to 12:00, the 12:00 row was empty on Yahoo, and the 15:00 bar ends at the closing auction, 15:30, only the times of Yahoo's 30-minute rows of Mitsubishi UFJ Financial Group having been looked at, on 2026-11-29; Honda Motor's, Mitsubishi Corporation's and Fast Retailing's, on the 5-minute chart, bars opening from 9:05 to 11:25 and from 12:30 to 15:20, each closing 5 minutes after it opens but the 15:20 bar, the session's last, which closes at the closing auction, 15:30; the morning's closing price, 11:30, is a bar of its own, 11:30 to 11:35; the 9:00 bar was empty on Yahoo on both days seen; on the session's own day the 15:30 closing price is the 15:20 bar's close (seen in answers after the session, not yet in one during it); only the times of Yahoo's 5-minute rows of Honda Motor and Mitsubishi Corporation were looked at, on 2026-11-29, not Fast Retailing's); a bar is judged"],
      // v45
      ["US bars close every 15 minutes from 9:45 to 16:00 New York time, ", "US bars close every 15 minutes from 9:45 to 16:00 New York time (Tesla's and Meta's, on the 1-hour chart, at 10:30, 11:30, 12:30, 13:30, 14:30, 15:30 and 16:00, the 15:30 bar ending at 16:00; Microsoft's, on the 30-minute chart, every 30 minutes from 10:00 to 16:00), "],
      ["not yet seen on 15-minute bars). How long", "not yet seen on 15-minute bars or on Microsoft's 30-minute bars). How long"],
      ["is not mailed. Tokyo's morning closing price (11:30)", "is not mailed. On 15-minute bars, Tokyo's morning closing price (11:30)"],
      ["after the bar closed (how many minutes on 15-minute bars has not been measured yet);", "after the bar closed (on 1-hour bars they were judged some 15 minutes after the close on 2026-11-06; how many minutes on 15-minute bars, on the 30-minute bars of Mitsubishi UFJ Financial Group and Toyota Motor and on the 5-minute bars of Honda Motor, Mitsubishi Corporation and Fast Retailing has not been measured yet; on those 5-minute bars a 15-minute delay is some three bars, and as a read judges only the newest bar closed by then, a pause of some 5 minutes in the reads leaves those bars' emails unsent);"],
      // v44
      ["has not been seen yet). Yahoo's Tokyo prices", "has not been seen yet). Likewise, no email is sent on the 11:30 to 11:35 bar of the 5-minute bars (Honda Motor, Mitsubishi Corporation and Fast Retailing) nor on the 11:30 to 12:00 bar of the 30-minute bars (Mitsubishi UFJ Financial Group and Toyota Motor) (counted from the code; Yahoo's answer during the lunch break has not been seen yet). Yahoo's Tokyo prices"],
    ],
  },
  // [3]: the owner's choices, 4063.T's 1-hour bars among them, and its pane stated
  notes3: {
    ja: [
      ["株を15分足で判定すること・", "株を15分足で判定すること（信越化学工業は1時間足。2026-11-27。任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足。2026-11-29）・"],
      ["この枠は、アプリの15分足のチャートの枠と同じです。", "この枠は、アプリの15分足のチャートの枠と同じです。信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタの MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトの MACD の枠は30分足の新しい120本で、アプリの30分足のチャートの枠と同じです。ホンダ・三菱商事・ファーストリテイリングの MACD の枠は5分足の新しい120本で、アプリの5分足のチャートの枠と同じです。"],
    ],
    en: [
      ["judging shares on 15-minute bars,", "judging shares on 15-minute bars (Shin-Etsu Chemical on 1-hour bars, 2026-11-27; Nintendo, Tokyo Electron, Keyence, Tesla and Meta on 1-hour bars, Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft on 30-minute bars and Honda Motor, Mitsubishi Corporation and Fast Retailing on 5-minute bars, 2026-11-29),"],
      ["That pane is the same as the app's 15-minute chart's.", "That pane is the same as the app's 15-minute chart's. The MACD pane of Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's. The MACD pane of Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft is the newest 120 bars of the 30-minute chart, the same as the app's 30-minute chart's. The MACD pane of Honda Motor, Mitsubishi Corporation and Fast Retailing is the newest 120 bars of the 5-minute chart, the same as the app's 5-minute chart's."],
    ],
  },
  // v45 (the review of 2026-11-29): [5], a US half day's last bar by the chart: Microsoft's 30-minute one, and Tesla's
  // and Meta's 1-hour one, judged at the 13:30 read (13:00 is not one of CLOSES_1H.us; stockmacd-alerts.test.tsx pins it).
  // v47: at the 13:00 read on the early closes of stocks.ts US_EARLY_CLOSES (the three still to come named), at the 13:30
  // read on any other day that ends at 13:00
  notes5: {
    ja: [["米国の取引が早く終わる日は、最後の足（終わりの15分）も、ほかの足と同じく確定の後の読み込みで判定します（本物の早く終わる日では、まだ見ていません）。", "米国の取引が早く終わる日は、最後の足（15分足では終わりの15分、30分足のマイクロソフトでは終わりの30分）も、ほかの足と同じく確定の後の読み込みで判定します（本物の早く終わる日では、まだ見ていません）。1時間足のテスラ・メタでは、13:00 に終わる日の最後の足は 12:30〜13:00 です。取引所（NYSE）が発表した早く終わる日（2026年12月24日・2027年11月26日・2028年11月24日）は、テスラ・メタでも 13:00 を1時間足の確定の時刻として読み込み、13:00 の読み込みで判定します。ほかに 13:00 に終わる日があれば、テスラ・メタでは 13:00 は1時間足の確定の時刻ではないため、ふつうは 13:30 の読み込みで、確定の約30分後に判定します。確定から45分以内なので、メールは送ります（どちらもコードから数えたもので、本物の早く終わる日では、まだ見ていません）。"]],
    en: [["On a US half day the last bar (the last 15 minutes) is judged at a read after its close like any other (not yet seen on a real half day).", "On a US half day the last bar (the last 15 minutes; on Microsoft's 30-minute chart the last 30 minutes) is judged at a read after its close like any other (not yet seen on a real half day). On Tesla's and Meta's 1-hour chart, the last bar of a day that ends at 13:00 runs from 12:30 to 13:00. On the early closes the exchange (NYSE) has announced (24 December 2026, 26 November 2027 and 24 November 2028), 13:00 is read as a 1-hour close for Tesla and Meta too, and the bar is judged at the 13:00 read. On any other day that ends at 13:00, 13:00 is not a 1-hour close for Tesla and Meta, so it is usually judged at the 13:30 read, some 30 minutes after its close; that is within 45 minutes, so it is mailed (both counted from the code; not yet seen on a real half day)."]],
  },
};
// the other way: the text before with v43's swaps made (each of its sides found once)
const fwd43 = (t: string, swaps: readonly Swap[]): string =>
  swaps.reduce((x, [before, v43]) => {
    expect(x.split(before).length - 1, before.slice(0, 50)).toBe(1);
    return x.replace(before, v43);
  }, t);
// v48 (signal-alerts v48; the owner, 2026-12-02: 「金は30分足で判断して」, not measured first): gold's MACD fade on its
// 30-minute chart, Twelve Data's own 30-minute series, re-read until 20 minutes after the close (freshFor("30min")).
// macdxNotes [1], [2] and [13] are v40's with the swaps below, [v40's words, v48's words], each found once; put back
// (back43), the text is v40's again, which the describe at the end holds word for word. [1]'s v48 side says the
// chart's 30-minute gold is made of 15-minute bars (not the same series; that the bars match is not checked), and
// that the stored bars are the server's own 30-minute ones (the chart keeps no 30-minute gold row). v50 (signal-alerts
// v50; the owner, 2026-12-07: 「金の判断して1時間足にして」, not measured first): gold on its 1-hour chart again, and
// these notes and the timing sentence v40's words again: the swaps below are no longer made on the screen's texts (kept
// as v48's record; the describe at the end holds the texts to v40's with no swap)
const V48: Record<"timing" | "notes1" | "notes2" | "notes13", Record<"ja" | "en", readonly Swap[]>> = {
  // the card's lead and the FAQ's 「メールはいつ届きますか？」: gold's chart and how long after its close (put back
  // before V43's and V43S's swaps)
  timing: {
    ja: [["金は1時間足の確定の1分後から30分後までの間に", "金は30分足の確定の1分後から20分後までの間に"]],
    en: [["gold between 1 and 30 minutes after the 1-hour close", "gold between 1 and 20 minutes after the 30-minute close"]],
  },
  notes1: {
    ja: [
      ["MACD もその値で計算します。確定の1分後から判定します。", "MACD もその値で計算します。金の30分足は、Twelve Data の30分足をそのまま読みます（アプリの金の30分足のチャートは Twelve Data の15分足2本ずつから作っていて、同じ足になるはずですが、確かめていません）。確定の1分後から判定します。"],
      ["足は、すでに保存されている足（チャートや、サーバーの前回までの確認が読んで保存したもの）にその足があればそれを使い（金のチャートを開いていると、確定の数秒後に保存されることがあります）、", "足は、サーバーが前に読んで保存した30分足にその足があればそれを使い、"],
      ["確定から30分まで、1〜3分おきに読み直します。確定から30分を過ぎた足は送りません。", "確定から20分まで、1〜3分おきに読み直します。確定から20分を過ぎた足は送りません。"],
    ],
    en: [
      ["MACD is worked out on those. Judging starts", "MACD is worked out on those. Gold's 30-minute bars are Twelve Data's own 30-minute series (the app's 30-minute gold chart is made of Twelve Data's 15-minute bars, two to a bar: they should be the same bars, but that has not been checked). Judging starts"],
      ["The bar is taken from the bars already stored (read and kept by the chart or by the server's earlier checks) if they have it (a gold chart left open may have kept it a few seconds after the close), otherwise", "The bar is taken from the 30-minute bars the server read and kept before if they have it, otherwise"],
      ["until half an hour after the close. A bar more than half an hour after its close is not sent.", "until 20 minutes after the close. A bar more than 20 minutes after its close is not sent."],
    ],
  },
  notes2: {
    ja: [["金の1時間足を、本番で", "金の30分足を、本番で"]],
    en: [["gold's 1-hour alert", "gold's 30-minute alert"]],
  },
  // [13]: the quiet bars were seen on gold's stored 1-hour bars, not on its 30-minute bars
  notes13: {
    ja: [["これは、保存された足（2026年8月16日〜10月12日、米国の夏時間）で見たことです。", "これは、保存された1時間足（2026年8月16日〜10月12日、米国の夏時間）で見たことで、金の30分足では見ていません。"]],
    en: [["This is what the stored bars of 16 August to 12 October 2026 (US summer time) show;", "This is what the stored 1-hour bars of 16 August to 12 October 2026 (US summer time) show (gold's 30-minute bars have not been looked at);"]],
  },
};
// macdxNotes [0], whole: the charts and their read times, and (its last sentences) the charts before the move. v46 (the
// owner, 2026-11-30: 「ユーロ円は15分足」): EUR/JPY on 15 minutes, read at minutes 0, 1 and 3 after each quarter hour;
// the other four pairs on 5 minutes as in v43. v48 (the owner, 2026-12-02: 「金は30分足で判断して」): gold on 30 minutes,
// judged 1 to 20 minutes after the close (its fresh window, freshFor("30min")), its switch in the last sentence
const V43_NOTE0_HISTORY = {
  ja: "5ペアを5分足に移す前は、ドル/円・豪ドル/ドルは15分足（2026年11月18日から2026年11月20日〈UTC〉までは1時間足）で、ユーロ/円・豪ドル/円・ユーロ/ドルは1時間足で、メールを判定していました。ユーロ/円は、2026年11月30日〈UTC〉から15分足で判定しています（それまでは5分足でした）。金は、2026年12月2日〈UTC〉から30分足で判定しています（それまでは1時間足でした）。",
  en: "Before the five pairs were moved to 5-minute bars, USD/JPY and AUD/USD were judged on 15-minute bars (on 1-hour bars from 18 November 2026 to 20 November 2026 UTC) and EUR/JPY, AUD/JPY and EUR/USD on 1-hour bars. EUR/JPY is judged on 15-minute bars from 30 November 2026 UTC (on 5-minute bars before that). Gold is judged on 30-minute bars from 2 December 2026 UTC (on 1-hour bars before that).",
};
const V48_NOTE0 = {
  ja:
    "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足だけで、ユーロ/円は15分足だけで、金は30分足だけで判定します（オーナーが選んだ5ペアと、あとから足した金。どの時間足で判定するかも、オーナーが選びました）。" +
    "足が確定した後、4ペアは確定の直後・1分後・3分後（毎時0分・5分・10分…55分と、その1分後・3分後）の読み込みで、ユーロ/円は確定の直後・1分後・3分後（毎時0分・15分・30分・45分と、その1分後・3分後）の読み込みで、金は確定の1分後から20分後までの間に判定して送ります（実際に何分で届くかは測っていません）。" +
    "届いた時の値段は、メールに書いた値段と違うことがあります（その差は測っていません）。" +
    V43_NOTE0_HISTORY.ja,
  en:
    "Judged on the 5-minute chart only for USD/JPY, AUD/JPY, EUR/USD and AUD/USD, on the 15-minute chart only for EUR/JPY, and on the 30-minute chart only for gold (the five pairs the owner chose, and gold added since; the owner also chose the timeframes). " +
    "After the bar closes it is judged and sent: the four pairs at the reads right after the close and 1 and 3 minutes after (0, 5, 10 … 55 minutes past each hour, and 1 and 3 minutes after those), EUR/JPY at the reads right after the close and 1 and 3 minutes after (0, 15, 30 and 45 minutes past each hour, and 1 and 3 minutes after those), gold between 1 and 20 minutes after the close (how long it takes to arrive has not been measured). " +
    "The price when it arrives may differ from the price in the email (the difference has not been measured). " +
    V43_NOTE0_HISTORY.en,
};
// the 〔mailedOn〕 in the notes' two measured paragraphs (the measured module's, pinned word for word in
// src/test/macd-fade.test.ts): v43's, v46's charts; v49's, the emails judged at 100% and every number the earlier 96%
// rule's, the 100% rule not measured
const V43_MAILED_ON = {
  "15min": {
    ja: "この5ペアのメールは、今はドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが5分足、ユーロ/円が15分足で、青い線が端の100%に届いた足で判定しています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを15分足で測ったもので、5分足で測ったものではありません。100%の決まりは、まだ測っていません。",
    en: "The emails of USD/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 5-minute bars, and those of EUR/JPY on 15-minute bars, each at the close where the MACD line reaches 100% of the pane's edge. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 15-minute bars, not on 5-minute bars. The 100% rule has not been measured yet.",
  },
  "1h": {
    ja: "この5ペアのメールは、今はドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが5分足、ユーロ/円が15分足で、青い線が端の100%に届いた足で判定しています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを1時間足で測ったもので、5分足・15分足で測ったものではありません。100%の決まりは、まだ測っていません。",
    en: "The emails of USD/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 5-minute bars, and those of EUR/JPY on 15-minute bars, each at the close where the MACD line reaches 100% of the pane's edge. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 1-hour bars, not on 5-minute or 15-minute bars. The 100% rule has not been measured yet.",
  },
} as const;

// v49 (signal-alerts v49; the owner, 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに変更して」, not
// measured first): every 「96%」 / "96%" of the fade's and the shares' screen texts is 「100%」 / "100%" now (no text held
// "100%" before v49); macdxNotes [0] ends with the switch's sentence (V49_NOTE0_ADD); the fade tab's intro says the
// notes' numbers are the earlier 96% rule's and the 100% rule is measured nowhere (V49_INTRO_MEASURED, [v48's, v49's]);
// [7] and [8] are the measured module's (FADE_MEASURED_NOTES, v49's 〔mailedOn〕). back49 puts v48's words back (the two
// sentences, then every "100%" to "96%"), [7] and [8] left as they are; view48 does it to a whole dictionary, for the
// describe that holds the screen's texts to the spec files
const V49_NOTE0_ADD = {
  ja: "2026年12月6日〈UTC〉に、メールの判断を96%から100%（青い線が枠の端そのものになった足）に変えました（100%の決まりは測っていません）。",
  en: " On 6 December 2026 (UTC) the email moved from 96% to 100% (the bar where the blue line is itself the edge of the pane); the 100% rule has not been measured.",
};
const V49_INTRO_MEASURED = {
  ja: ["5ペアを15分足と1時間足で測った数字は下の注にあり、4ペアのメールを判定する5分足では測っていません（ユーロ/円のメールを判定する15分足は、測った時間足です）。", "5ペアを15分足と1時間足で測った数字が下の注にありますが、前の96%の決まりのもので、今の100%の決まりは、どのペア・時間足でも測っていません。"],
  en: ["Measured on the five pairs on 15-minute and on 1-hour bars (see the notes below), not on the 5-minute bars four pairs' emails are judged on (EUR/JPY's are judged on 15-minute bars, a timeframe measured); not measured on gold.", "The numbers measured on the five pairs on 15-minute and on 1-hour bars (see the notes below) are the earlier 96% rule's; the 100% rule has not been measured on any pair or timeframe. Not measured on gold."],
} as const;
const back49 = (t: string, lang: "ja" | "en"): string => {
  // (v55: or v54's, the record the describes hold, FADE_MEASURED_NOTES_V54)
  if (t === FADE_MEASURED_NOTES["15min"][lang] || t === FADE_MEASURED_NOTES["1h"][lang]) return t;
  if (t === FADE_MEASURED_NOTES_V54["15min"][lang] || t === FADE_MEASURED_NOTES_V54["1h"][lang]) return t;
  let x = t;
  for (const [v48, v49] of [["", V49_NOTE0_ADD[lang]], V49_INTRO_MEASURED[lang]] as const) {
    const n = x.split(v49).length - 1;
    expect(n, v49.slice(0, 40)).toBeLessThanOrEqual(1);
    if (n === 1) x = x.replace(v49, v48);
  }
  return x.split("100%").join("96%");
};
const view48 = <T,>(d: T, lang: "ja" | "en"): T => {
  const go = (v: unknown): unknown => {
    if (typeof v === "string") return back49(v, lang);
    if (typeof v === "function") return (...a: unknown[]) => go((v as (...b: unknown[]) => unknown)(...a));
    if (Array.isArray(v)) return v.map(go);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, go(w)]));
    return v;
  };
  return go(d) as T;
};
const V49_NOTE0 = { ja: V48_NOTE0.ja + V49_NOTE0_ADD.ja, en: V48_NOTE0.en + V49_NOTE0_ADD.en };
// v50 (signal-alerts v50; the owner, 2026-12-07: 「金の判断して1時間足にして」, not measured first): gold on its 1-hour
// chart again. macdxNotes [0] is v49's with gold's chart and window v43's again (1-hour, 1 to 30 minutes), v48's
// sentence on gold put in the past (V50_GOLD_WAS, [v48's, v50's]) and a sentence of its own at the end (V50_NOTE0_ADD)
const swapOnce = (x: string, a: string, b: string): string => {
  expect(x.split(a).length - 1, a.slice(0, 40)).toBe(1);
  return x.replace(a, b);
};
const V50_GOLD_WAS = {
  ja: ["金は、2026年12月2日〈UTC〉から30分足で判定しています（それまでは1時間足でした）。", "金は、2026年12月2日〈UTC〉から12月7日〈UTC〉まで30分足で判定していました（それまでは1時間足でした）。"],
  en: ["Gold is judged on 30-minute bars from 2 December 2026 UTC (on 1-hour bars before that).", "Gold was judged on 30-minute bars from 2 December to 7 December 2026 UTC (on 1-hour bars before that)."],
} as const;
const V50_NOTE0_ADD = {
  ja: "金は、2026年12月7日〈UTC〉から、また1時間足で判定しています（1時間足に戻した後の100%の決まりも測っていません）。",
  en: " Gold is judged on 1-hour bars again from 7 December 2026 UTC; the 100% rule on 1-hour bars has not been measured either.",
} as const;
const V50_NOTE0_HISTORY = {
  ja: swapOnce(V43_NOTE0_HISTORY.ja, V50_GOLD_WAS.ja[0], V50_GOLD_WAS.ja[1]),
  en: swapOnce(V43_NOTE0_HISTORY.en, V50_GOLD_WAS.en[0], V50_GOLD_WAS.en[1]),
};
const V50_NOTE0 = {
  ja:
    swapOnce(
      swapOnce(swapOnce(V48_NOTE0.ja, "金は30分足だけで判定します", "金は1時間足だけで判定します"), "金は確定の1分後から20分後までの間に", "金は確定の1分後から30分後までの間に"),
      V43_NOTE0_HISTORY.ja,
      V50_NOTE0_HISTORY.ja,
    ) +
    V49_NOTE0_ADD.ja +
    V50_NOTE0_ADD.ja,
  en:
    swapOnce(
      swapOnce(swapOnce(V48_NOTE0.en, "and on the 30-minute chart only for gold", "and on the 1-hour chart only for gold"), "gold between 1 and 20 minutes after the close", "gold between 1 and 30 minutes after the close"),
      V43_NOTE0_HISTORY.en,
      V50_NOTE0_HISTORY.en,
    ) +
    V49_NOTE0_ADD.en +
    V50_NOTE0_ADD.en,
};
// v51 (signal-alerts v51; the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」, not measured first, as
// CLAUDE.md says for a change of the emails' timeframe): the five pairs' MACD fade on their 1-hour chart too, read right
// after each hourly close and 3 and 5 minutes after (indicators.ts gmoIntervalsDue's 1-hour reads; v40 to v42's words
// for the pairs then on 1-hour bars), gold's as v50. Each screen text that named the fade's charts is v50's with the
// swaps below, [v50's words, v51's words], each found once; put back (back43 with V51's, then with V43's), the text is
// v41's again, which the describe at the end holds against the spec file word for word. The pane, said of the 1-hour
// chart in the intro and in the notes [11], is one swap (V51_PANE)
const V51_PANE = {
  ja: ["MACD の枠は、その時間足の新しい120本（5分足では120本 × 5分 = 10時間、15分足では120本 × 15分 = 30時間）で、アプリのその時間足のチャートの枠と同じです。", "MACD の枠は、1時間足の新しい120本（120本 × 1時間 = 120時間）で、アプリの1時間足のチャートの枠と同じです。"],
  en: ["The MACD pane is the newest 120 bars of the timeframe (on 5-minute bars, 120 × 5 minutes = 10 hours; on 15-minute bars, 120 × 15 minutes = 30 hours), the same as the app's chart's on that timeframe.", "The MACD pane is the newest 120 bars of the 1-hour chart (120 × 1 hour = 120 hours), the same as the app's 1-hour chart's pane."],
} as const;
const V51: Record<"timing" | "pairs" | "other" | "win" | "honest" | "intro" | "notes11" | "notes12", Record<"ja" | "en", readonly Swap[]>> = {
  // the card's lead and the FAQ's 「メールはいつ届きますか？」: the five pairs at the 1-hour close's reads, 0, 3 and 5 minutes
  // after it (put back before V43's)
  timing: {
    ja: [[V43.timing.ja[0][1], "MACD の逆張りは、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、"]],
    en: [[V43.timing.en[0][1], "the MACD fade is judged and sent on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 1-hour close and 3 and 5 minutes after, "]],
  },
  // the FAQ's chart list
  pairs: {
    ja: [[V43.pairs.ja[0][1], "MACD の逆張りのサインをドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル・金の1時間足から選べます。"]],
    en: [[V43.pairs.en[0][1], "and for the MACD fade signals on the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold."]],
  },
  // the FAQ's 「他のツールと何が違いますか？」: the closes the fade is judged at
  other: {
    ja: [[V43.other.ja[0][1], "（MACD の逆張りも、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は1時間足の確定で判定します）"]],
    en: [[V43.other.en[0][1], "(the MACD fade too, at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold)"]],
  },
  // the FAQ's 「勝率はどのくらいですか？」: the emails on 1-hour bars, the numbers the earlier rule's, the emails' current
  // rule not measured (src/test/landing.test.tsx holds the whole text)
  win: {
    ja: [[V43.win.ja[0][1], "MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。5ペアのメールは1時間足で判定しますが、測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。"]],
    en: [[V43.win.en[0][1], "The MACD fade has its own numbers, measured on the five pairs only, on 15-minute and on 1-hour bars, in the settings' notes. Its emails on the five pairs are judged on 1-hour bars, but those numbers are the earlier rule's; the emails' current rule has not been measured yet. "]],
  },
  // the sales page's honesty section, likewise
  honest: {
    ja: [[V43.honest.ja[0][1], "勝率では比べません。測ったのは15分足と1時間足で、5ペアのメールは1時間足で判定します。ただし、測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。それ以外のアプリのサインは、"]],
    en: [[V43.honest.en[0][1], "and is not compared by one. It was measured on 15-minute and 1-hour bars, and its emails on the five pairs are judged on 1-hour bars; but what was measured is the earlier rule, and the emails' current rule has not been measured yet. Of the app's other signals,"]],
  },
  // the fade tab's intro: the one chart, and the pane of it
  intro: {
    ja: [
      ["ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足と、ユーロ/円の15分足と、金（XAU/USD）の1時間足だけです（時間足は、オーナーが選びました）。", "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足だけです（時間足は、オーナーが選びました）。"],
      V51_PANE.ja,
    ],
    en: [
      ["5-minute bars of USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute bars of EUR/JPY and 1-hour bars of gold (XAU/USD) only (the owner chose the timeframes).", "1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD) only (the owner chose the timeframe)."],
      ["judging at the bar's close, the timeframes, the fade side", "judging at the bar's close, the timeframe, the fade side"],
      V51_PANE.en,
    ],
  },
  // macdxNotes [11]: whose choices (the one timeframe), and the pane
  notes11: {
    ja: [["時間足（ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足、ユーロ/円は15分足、金は1時間足）", "時間足（5ペアと金は1時間足）"], V51_PANE.ja],
    en: [["the timeframes (5-minute bars for USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute bars for EUR/JPY, 1-hour bars for gold)", "the timeframe (1-hour bars for the five pairs and gold)"], V51_PANE.en],
  },
  // macdxNotes [12]: the weekend's last bar on GMO's 1-hour bars, 20:00-21:00 UTC on Friday in US summer and winter time
  // alike (v41's words for the pairs then on 1-hour bars; research/macdfade15min-prod-spec.md "Never judged": 149 such
  // bars on every pair of the 1-hour run of record, the Fridays' number, 102 in summer time and 47 in winter time)
  notes12: {
    ja: [[V43.notes12.ja[0][1], "（GMO の足では、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）。"]],
    en: [[V43.notes12.en[0][1], "(on GMO's bars: on the 1-hour chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted)."]],
  },
};
// macdxNotes [0] (v51): v50's with the pairs' chart and reads v51's (the five pairs and gold on 1-hour bars; the five
// read 0, 3 and 5 minutes after each hour), v46's sentence on EUR/JPY put in the past (V51_EURJPY_WAS, [v50's, v51's])
// and a sentence of its own at the end (V51_NOTE0_ADD), which says that the 100% rule on the 1-hour bars has not been
// measured either. The date is the release's (FUNCTION_VERSION's, signal-alerts-v51-2026-12-08), as v50's was
const V51_EURJPY_WAS = {
  ja: ["ユーロ/円は、2026年11月30日〈UTC〉から15分足で判定しています（それまでは5分足でした）。", "ユーロ/円は、2026年11月30日〈UTC〉から12月8日〈UTC〉まで15分足で判定していました（それまでは5分足でした）。"],
  en: ["EUR/JPY is judged on 15-minute bars from 30 November 2026 UTC (on 5-minute bars before that).", "EUR/JPY was judged on 15-minute bars from 30 November to 8 December 2026 UTC (on 5-minute bars before that)."],
} as const;
const V51_NOTE0_ADD = {
  ja: "5ペアは、2026年12月8日〈UTC〉から1時間足で判定しています（ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは、それまで5分足でした。1時間足に変えた後の100%の決まりも測っていません）。",
  en: " The five pairs are judged on 1-hour bars from 8 December 2026 UTC (USD/JPY, AUD/JPY, EUR/USD and AUD/USD were on 5-minute bars before that); the 100% rule on their 1-hour bars has not been measured either.",
} as const;
const V51_NOTE0_HISTORY = {
  ja: swapOnce(V50_NOTE0_HISTORY.ja, V51_EURJPY_WAS.ja[0], V51_EURJPY_WAS.ja[1]),
  en: swapOnce(V50_NOTE0_HISTORY.en, V51_EURJPY_WAS.en[0], V51_EURJPY_WAS.en[1]),
};
const V51_NOTE0 = {
  ja:
    swapOnce(
      swapOnce(
        swapOnce(V50_NOTE0.ja, "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足だけで、ユーロ/円は15分足だけで、金は1時間足だけで判定します", "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は、1時間足だけで判定します"),
        "4ペアは確定の直後・1分後・3分後（毎時0分・5分・10分…55分と、その1分後・3分後）の読み込みで、ユーロ/円は確定の直後・1分後・3分後（毎時0分・15分・30分・45分と、その1分後・3分後）の読み込みで、",
        "5ペアは確定の直後・3分後・5分後（毎時0分・3分・5分）の読み込みで、",
      ),
      V50_NOTE0_HISTORY.ja,
      V51_NOTE0_HISTORY.ja,
    ) + V51_NOTE0_ADD.ja,
  en:
    swapOnce(
      swapOnce(
        swapOnce(
          swapOnce(V50_NOTE0.en, "Judged on the 5-minute chart only for USD/JPY, AUD/JPY, EUR/USD and AUD/USD, on the 15-minute chart only for EUR/JPY, and on the 1-hour chart only for gold", "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold"),
          "the owner also chose the timeframes)",
          "the owner also chose the timeframe)",
        ),
        "the four pairs at the reads right after the close and 1 and 3 minutes after (0, 5, 10 … 55 minutes past each hour, and 1 and 3 minutes after those), EUR/JPY at the reads right after the close and 1 and 3 minutes after (0, 15, 30 and 45 minutes past each hour, and 1 and 3 minutes after those), ",
        "the five pairs at the reads right after the close and 3 and 5 minutes after (0, 3 and 5 minutes past each hour), ",
      ),
      V50_NOTE0_HISTORY.en,
      V51_NOTE0_HISTORY.en,
    ) + V51_NOTE0_ADD.en,
};
// v51's 〔mailedOn〕 in the notes' two measured paragraphs (the measured module's, FADE_MAILED_TF_OF: the five pairs'
// emails all on 1-hour bars): the 15-minute run's numbers measured on 15-minute bars, not on 1-hour bars; the 1-hour
// run's on 1-hour bars; both the earlier 96% rule's, the 100% rule not measured. (V43_MAILED_ON, above, is v43 to v50's)
const V51_MAILED_ON = {
  "15min": {
    ja: "この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、青い線が端の100%に届いた足で判定しています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを15分足で測ったもので、1時間足で測ったものではありません。100%の決まりは、まだ測っていません。",
    en: "The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each at the close where the MACD line reaches 100% of the pane's edge. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 15-minute bars, not on 1-hour bars. The 100% rule has not been measured yet.",
  },
  "1h": {
    ja: "この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、青い線が端の100%に届いた足で判定しています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを1時間足で測ったものです。100%の決まりは、まだ測っていません。",
    en: "The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each at the close where the MACD line reaches 100% of the pane's edge. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 1-hour bars. The 100% rule has not been measured yet.",
  },
} as const;

// v52 (signal-alerts v52; the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first, as CLAUDE.md says
// for a change of the emails' timeframe): gold's MACD fade on its 15-minute chart too, its 1-hour chart kept (judged
// from 1 to 15 minutes after each quarter-hour close); the five pairs as v51. Each screen text that named the fade's
// charts is v51's with the swaps below, [v51's words, v52's words], each found once; put back (back43 with V52's, then
// V51's, then V43's), the text is v41's again, which the describe at the end holds against the spec file word for word
// (it reads the texts with V52's swaps put back, view51, then v48's words, view48). The pane, said of each timeframe
// in the intro and in the notes [11], is one swap (V52_PANE); [0] is rewritten (V52_NOTE0); [13] takes v31's facts on
// gold's stored 15-minute bars again (docs §8.127: four flat bars after Friday's 21:00 UTC close and four in the daily
// break of 2026-10-21, on the weekends of 10/16-18 and 10/23-25, US summer time); the "—" title drops 「1つの」 / "the
// one" (gold has two timeframes)
const V52_PANE = {
  ja: [V51_PANE.ja[1], "MACD の枠は、その時間足の新しい120本（1時間足は120本 × 1時間 = 120時間、金の15分足は120本 × 15分 = 30時間）で、アプリのその時間足のチャートの枠と同じです。"],
  en: [V51_PANE.en[1], "The MACD pane is the newest 120 bars of the timeframe (on 1-hour bars, 120 × 1 hour = 120 hours; on gold's 15-minute bars, 120 × 15 minutes = 30 hours), the same as the app's chart's on that timeframe."],
} as const;
const V52: Record<"timing" | "pairs" | "other" | "intro" | "notes1" | "notes2" | "notes10" | "notes11" | "notes13" | "otherChart", Record<"ja" | "en", readonly Swap[]>> = {
  // the card's lead and the FAQ's 「メールはいつ届きますか？」: gold's 15-minute close's window beside its 1-hour one's
  timing: {
    ja: [["金は1時間足の確定の1分後から30分後までの間に", "金は1時間足の確定の1分後から30分後まで、15分足の確定の1分後から15分後までの間に"]],
    en: [["gold between 1 and 30 minutes after the 1-hour close", "gold between 1 and 30 minutes after the 1-hour close and between 1 and 15 minutes after the 15-minute close"]],
  },
  // the FAQ's chart list
  pairs: {
    ja: [[V51.pairs.ja[0][1], "MACD の逆張りのサインをドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル・金の1時間足と、金の15分足から選べます。"]],
    en: [[V51.pairs.en[0][1], "and for the MACD fade signals on the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold, and on gold's 15-minute bars."]],
  },
  // the FAQ's 「他のツールと何が違いますか？」 (src/test/landing.test.tsx holds it whole, OTHER_52)
  other: {
    ja: [[V51.other.ja[0][1], "（MACD の逆張りも、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は1時間足の確定で、金は15分足の確定でも判定します）"]],
    en: [[V51.other.en[0][1], "(the MACD fade too, at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold, and at 15-minute closes on gold too)"]],
  },
  // the fade tab's intro: the charts (gold's two, judged and mailed apart), the pane of each, gold not measured on either
  intro: {
    ja: [[V51.intro.ja[0][1], "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足と、金の15分足だけです（時間足は、オーナーが選びました。金は、1時間足と15分足で別々に判定して、別々にメールを送ります）。"], V52_PANE.ja, ["金では測っていません。", "金では、1時間足でも15分足でも測っていません。"]],
    en: [[V51.intro.en[0][1], "1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD), and gold's 15-minute bars, only (the owner chose the timeframes; gold's 1-hour and 15-minute bars are judged apart, each with its own emails)."], V52_PANE.en, ["Not measured on gold.", "Not measured on gold, on 1-hour or on 15-minute bars."]],
  },
  // macdxNotes [1]: re-read until 30 minutes after the close on 1-hour bars, 15 on 15-minute bars (twelveCloseDue: the
  // next quarter hour's close ends the 15-minute bar's window)
  notes1: {
    ja: [["読み込みそのものが失敗した時は、確定から30分まで、1〜3分おきに読み直します。確定から30分を過ぎた足は送りません。", "読み込みそのものが失敗した時は、1時間足は確定から30分まで、15分足は確定から15分まで、1〜3分おきに読み直します。1時間足は確定から30分、15分足は確定から15分を過ぎた足は送りません。"]],
    en: [["until half an hour after the close. A bar more than half an hour after its close is not sent.", "until half an hour after the close on 1-hour bars, and until 15 minutes after the close on 15-minute bars. A 1-hour bar more than half an hour after its close, or a 15-minute bar more than 15 minutes after its close, is not sent."]],
  },
  // [2]: gold's 15-minute alerts not seen in production either
  notes2: {
    ja: [["金の1時間足を、本番で", "金の1時間足と15分足を、本番で"]],
    en: [["gold's 1-hour alert is sent", "gold's 1-hour and 15-minute alerts are sent"]],
  },
  // [10]: both gold charts close at each full hour: two mails, perhaps of opposite sides (not counted)
  notes10: {
    ja: [["同じ時刻に2通届くことがあります。", "同じ時刻に2通届くことがあります。金の1時間足と15分足の両方をオンにすると、毎時0分の確定で2通届くことがあり、向きが逆のこともあります（何回あるかは数えていません）。"]],
    en: [["two emails can come at the same time.", "two emails can come at the same time. With both gold's 1-hour and 15-minute charts on, two emails can come at the close on the hour, and they can be on opposite sides (how often has not been counted)."]],
  },
  // [11]: whose choices (gold's 15-minute bars too), and the pane
  notes11: {
    ja: [["時間足（5ペアと金は1時間足）", "時間足（5ペアと金は1時間足、金は15分足も）"], V52_PANE.ja],
    en: [["the timeframe (1-hour bars for the five pairs and gold)", "the timeframe (1-hour bars for the five pairs and gold, and 15-minute bars for gold too)"], V52_PANE.en],
  },
  // [13]: gold's quiet bars on its 15-minute bars too (v31's facts, docs §8.127)
  notes13: {
    ja: [["毎日の休み（1時間）の足", "毎日の休み（1時間。15分足では4本）の足"], ["金曜の引け後の1本と、", "金曜の引け後の足（1時間足では1本、15分足では4本）と、"], ["これは、保存された足（2026年8月16日〜10月12日、米国の夏時間）で見たことです。", "これは、保存された1時間足（2026年8月16日〜10月12日、米国の夏時間）と、保存された15分足（2026年10月16〜18日と23〜25日の週末、10月21日の休み）で見たことです。"]],
    en: [["for the daily break (one hour)", "for the daily break (one hour: four bars on the 15-minute chart)"], ["The bar after Friday's close and the bars", "The bars after Friday's close (one on the 1-hour chart, four on the 15-minute chart) and the bars"], ["This is what the stored bars of 16 August to 12 October 2026 (US summer time) show;", "This is what the stored 1-hour bars of 16 August to 12 October 2026 (US summer time) and the stored 15-minute bars (the weekends of 16 to 18 and 23 to 25 October 2026, and the break of 21 October) show;"]],
  },
  // the "—" title (alerts.macdxOtherChart): 「1つの」 / "the one" dropped
  otherChart: {
    ja: [["オーナーが選んだ1つの時間足だけで判定します", "オーナーが選んだ時間足だけで判定します"]],
    en: [["each pair is judged on the one timeframe the owner chose only", "each pair is judged on the timeframes the owner chose only"]],
  },
};
// macdxNotes [0] (v52): v51's with gold's charts and windows v52's (the 1-hour chart 1 to 30 minutes after the close,
// the 15-minute chart 1 to 15 minutes after it) and a sentence of its own at the end (V52_NOTE0_ADD), which says that
// the 100% rule on gold's 15-minute bars has not been measured either. The date is the release's (FUNCTION_VERSION's,
// signal-alerts-v52-2026-12-10)
const V52_NOTE0_ADD = {
  ja: "金は、2026年12月10日〈UTC〉から、1時間足に加えて15分足でも判定しています（15分足の100%の決まりも測っていません）。",
  en: " Gold is judged on 15-minute bars too, besides its 1-hour bars, from 10 December 2026 UTC; the 100% rule on its 15-minute bars has not been measured either.",
} as const;
const V52_NOTE0 = {
  ja:
    swapOnce(
      swapOnce(V51_NOTE0.ja, "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は、1時間足だけで判定します", "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足だけで、金は1時間足と15分足で判定します"),
      "金は確定の1分後から30分後までの間に",
      "金は、1時間足は確定の1分後から30分後まで、15分足は確定の1分後から15分後までの間に",
    ) + V52_NOTE0_ADD.ja,
  en:
    swapOnce(
      swapOnce(V51_NOTE0.en, "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold", "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD, and on the 1-hour and the 15-minute chart for gold"),
      "gold between 1 and 30 minutes after the close (",
      "gold between 1 and 30 minutes after the close on 1-hour bars and between 1 and 15 minutes after the close on 15-minute bars (",
    ) + V52_NOTE0_ADD.en,
};
// v52: the screen's texts on the fade with V52's swaps put back (and [0] v51's), each swap found once in its own text:
// v51's texts, which the describe at the end went on holding to the spec files (through view48). V52_FAQ and V52_NOTES
// name the text each of V52's swaps was in (v53: where none of V52's words is, the test "v53: none of v52's words")
const V52_FAQ: Record<"ja" | "en", Record<string, "timing" | "pairs" | "other">> = {
  ja: { "他のツールと何が違いますか？": "other", "どの通貨ペアに対応していますか？": "pairs", "メールはいつ届きますか？": "timing" },
  en: { "How is it different from other tools?": "other", "Which currency pairs are covered?": "pairs", "When do the emails arrive?": "timing" },
};
const V52_NOTES: Record<number, "notes1" | "notes2" | "notes10" | "notes11" | "notes13"> = { 1: "notes1", 2: "notes2", 10: "notes10", 11: "notes11", 13: "notes13" };

// v53 (signal-alerts v53; the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured
// first, as CLAUDE.md says for a change of the emails' timeframe): gold's 15-minute chart cancelled, gold on its 1-hour
// chart only, as in v51. Every screen text on the fade is v51's again, word for word (none of V52's swaps' v52 words is
// in it; the test "v53: none of v52's words" holds it), but macdxNotes [0]: v51's with a sentence of its own at the end
// (V53_NOTE0_ADD), which puts v52's 15-minute days in the past and says the 100% rule on them was not measured. The
// dates are the releases' (signal-alerts-v52-2026-12-10 and signal-alerts-v53-2026-12-11). V52's swaps and V52_NOTE0
// are kept as the record. (The shares' texts changed too, every share on 1-hour bars: src/test/stockmacd-alerts.test.tsx
// holds them; here the FAQ's 「メールはいつ届きますか？」 only)
const V53_NOTE0_ADD = {
  ja: "金は、2026年12月10日〈UTC〉から12月11日〈UTC〉まで、1時間足に加えて15分足でも判定していました（15分足はやめました。15分足の100%の決まりは測っていません）。",
  en: " Gold was judged on 15-minute bars too, besides its 1-hour bars, from 10 December to 11 December 2026 UTC (the 15-minute bars were dropped; the 100% rule on its 15-minute bars has not been measured).",
} as const;
const V53_NOTE0 = { ja: V51_NOTE0.ja + V53_NOTE0_ADD.ja, en: V51_NOTE0.en + V53_NOTE0_ADD.en } as const;
// v53 (the owner, 2026-12-11: 「あとすべての判断1時間足にして」, not measured first): every share judged on its 1-hour
// bars (stocks.ts stockmacdChartOf "1h" for every share; v43 to v52: twelve shares on charts of their own, the others on
// 15-minute bars). The shares' texts were rewritten for it: the stock tab's intro, its notes [0] (every share on 1-hour
// bars, the 「15分」 / "15m" column the follow's only, the shares' charts before 2026-12-11 in the past), [1] (each
// 1-hour close), [2] (a year of Yahoo's 1-hour bars, the closes CLOSES_1H, the 45 minutes, the Tokyo delay as measured
// on the 1-hour reads and nothing of the new reads seen yet), [3] (the owner's choice, 2026-12-11, not measured; the
// 1-hour pane) and [5] (the US early closes at 13:00 for every US share), the chart's stock note's last parenthesis,
// and the FAQ's 「メールはいつ届きますか？」 (every share at each 1-hour close). Each as a whole-text swap, [v51's (v52's
// too, but the FAQ's gold window), v53's], found once: put back (view51), the texts are v51's again, which the
// describes at the end go on holding to the spec files; the v53 side is the screen's text word for word
const V53S: Record<"intro" | "notes0" | "notes1" | "notes2" | "notes3" | "notes5" | "stockNote" | "faqTiming", Record<"ja" | "en", Swap>> = {
  intro: {
    ja: [
      "米国株と日本株の15分足（信越化学工業〈4063.T〉・任天堂〈7974.T〉・東京エレクトロン〈8035.T〉・キーエンス〈6861.T〉・テスラ〈TSLA〉・メタ〈META〉は1時間足、三菱UFJフィナンシャル・グループ〈8306.T〉・トヨタ自動車〈7203.T〉・マイクロソフト〈MSFT〉は30分足、ホンダ〈7267.T〉・三菱商事〈8058.T〉・ファーストリテイリング〈9983.T〉は5分足）で、FX と同じ「MACD の逆張り」のメールを送ります（1つの足で1通だけ）。足が確定した時に、MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は売り（株の売りは空売りです）、下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は買いです（逆張りの向きです）。入りの値段は、その足の終値です。青い線が100%以上にいる間は、次のメールは送りません。同じ株・同じ向きに前の合図があっても、次の合図は送ります。利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。株では測っていません。",
      "米国株と日本株の1時間足で（どの銘柄も1時間足です。時間足は、オーナーが選びました）、FX と同じ「MACD の逆張り」のメールを送ります（1つの足で1通だけ）。1時間足が確定した時に、MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は売り（株の売りは空売りです）、下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は買いです（逆張りの向きです）。入りの値段は、その足の終値です。青い線が100%以上にいる間は、次のメールは送りません。同じ株・同じ向きに前の合図があっても、次の合図は送ります。利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。株では測っていません（すべての株を1時間足で判定することも、測っていません）。",
    ],
    en: [
      "The MACD fade (the same email as on the currency pairs, one a bar) on US and Japanese stocks' 15-minute charts (the 1-hour chart for Shin-Etsu Chemical, 4063.T, Nintendo, 7974.T, Tokyo Electron, 8035.T, Keyence, 6861.T, Tesla, TSLA, and Meta, META, the 30-minute chart for Mitsubishi UFJ Financial Group, 8306.T, Toyota Motor, 7203.T, and Microsoft, MSFT, and the 5-minute chart for Honda Motor, 7267.T, Mitsubishi Corporation, 8058.T, and Fast Retailing, 9983.T). When a bar closes with the MACD(12, 26, 9) blue line at 100% or more of the top of the newest 120 bars' pane and it was below 100% at the close of the bar before, a SELL (a SELL on a stock is a short sale); at 100% or more of its bottom and below 100% at the close of the bar before, a BUY (the fade side). The price in is the bar's close. No further email while the blue line stays at 100% or more. A later signal on the same stock and side is sent too, whatever came before it. There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. Not measured on stocks.",
      "The MACD fade (the same email as on the currency pairs, one a bar) on US and Japanese stocks' 1-hour charts (every stock on its 1-hour chart; the owner chose the timeframe). When a 1-hour bar closes with the MACD(12, 26, 9) blue line at 100% or more of the top of the newest 120 bars' pane and it was below 100% at the close of the bar before, a SELL (a SELL on a stock is a short sale); at 100% or more of its bottom and below 100% at the close of the bar before, a BUY (the fade side). The price in is the bar's close. No further email while the blue line stays at 100% or more. A later signal on the same stock and side is sent too, whatever came before it. There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. Not measured on stocks (judging every stock on 1-hour bars has not been measured either).",
    ],
  },
  notes0: {
    ja: [
      "Yahoo の検索で見つかる米国株と日本株（Yahoo が株として出す、米国の取引所と東証の銘柄）の15分足で判定します（信越化学工業〈4063.T〉・任天堂〈7974.T〉・東京エレクトロン〈8035.T〉・キーエンス〈6861.T〉・テスラ〈TSLA〉・メタ〈META〉は1時間足で、三菱UFJフィナンシャル・グループ〈8306.T〉・トヨタ自動車〈7203.T〉・マイクロソフト〈MSFT〉は30分足で、ホンダ〈7267.T〉・三菱商事〈8058.T〉・ファーストリテイリング〈9983.T〉は5分足で判定します。信越化学工業は 2026-11-27 に、ほかの11銘柄は 2026-11-29 にオーナーが決めました）。上の「通知する株を探す」で探して足せます。通知する株は、使う人全員で合わせて50銘柄までです（同じ株は、何人がチェックしても1銘柄と数えます）。はじめから表に出している22銘柄（米国株8・日本株14）は、前の決まりで過去の数字を測った銘柄です。今の決まりは、株では測っていません。",
      "Yahoo の検索で見つかる米国株と日本株（Yahoo が株として出す、米国の取引所と東証の銘柄）の1時間足で判定します（どの銘柄も1時間足です。2026-12-11 にオーナーが決めました）。表の「15分」の列のチェックは、その株を通知するかどうかを選ぶもので、メールはどの株も1時間足で判定します。上の「通知する株を探す」で探して足せます。通知する株は、使う人全員で合わせて50銘柄までです（同じ株は、何人がチェックしても1銘柄と数えます）。はじめから表に出している22銘柄（米国株8・日本株14）は、前の決まりで過去の数字を測った銘柄です。今の決まりは、株では測っていません。株は、2026年12月11日〈UTC〉から、どの銘柄も1時間足で判定しています（それまでは銘柄ごとに5分足・15分足・30分足・1時間足でした。1時間足に変えた後の100%の決まりも測っていません）。",
    ],
    en: [
      "Judged on the 15-minute chart of US and Japanese stocks that Yahoo's search finds (what Yahoo lists as equities on US exchanges and the Tokyo Stock Exchange); Shin-Etsu Chemical (4063.T), Nintendo (7974.T), Tokyo Electron (8035.T), Keyence (6861.T), Tesla (TSLA) and Meta (META) are judged on the 1-hour chart, Mitsubishi UFJ Financial Group (8306.T), Toyota Motor (7203.T) and Microsoft (MSFT) on the 30-minute chart and Honda Motor (7267.T), Mitsubishi Corporation (8058.T) and Fast Retailing (9983.T) on the 5-minute chart (the owner's choices: Shin-Etsu Chemical on 2026-11-27, the other eleven on 2026-11-29). Find one with \"Find a stock to alert\" above and add it. Up to 50 stocks can be alerted for all users together (a stock counts once, however many people tick it). The 22 stocks in the table from the start (8 US, 14 Japanese) are the ones the earlier rule was measured on. The present rule is not measured on stocks.",
      "Judged on the 1-hour chart of US and Japanese stocks that Yahoo's search finds (what Yahoo lists as equities on US exchanges and the Tokyo Stock Exchange); every stock is judged on its 1-hour chart (the owner's choice, 2026-12-11). The tick in the table's \"15m\" column chooses whether a stock is alerted; its emails are judged on 1-hour bars, whatever the stock. Find one with \"Find a stock to alert\" above and add it. Up to 50 stocks can be alerted for all users together (a stock counts once, however many people tick it). The 22 stocks in the table from the start (8 US, 14 Japanese) are the ones the earlier rule was measured on. The present rule is not measured on stocks. Every stock is judged on 1-hour bars from 11 December 2026 UTC (before that each stock was on a chart of its own: 5-minute, 15-minute, 30-minute or 1-hour bars); the 100% rule on 1-hour bars has not been measured either.",
    ],
  },
  notes1: {
    ja: [
      "決まりは FX の「MACD の逆張り」と同じで、見るのは15分足（信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足）の確定ごとです。その足で終わる確定足600本から計算した MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で売り、下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で買いです（逆張りの向きです。株の売りは空売りで、メールにもそう書きます）。メールは1つの足で1通だけで、入りの値段はその足の終値です。青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。同じ株・同じ向きに前の合図があっても、次の合図は送ります。届いた時の値段は、メールに書いた終値と違うことがあります（その差は測っていません）。",
      "決まりは FX の「MACD の逆張り」と同じで、見るのは1時間足の確定ごとです（どの銘柄も同じです）。その足で終わる確定足600本から計算した MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で売り、下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で買いです（逆張りの向きです。株の売りは空売りで、メールにもそう書きます）。メールは1つの足で1通だけで、入りの値段はその足の終値です。青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。同じ株・同じ向きに前の合図があっても、次の合図は送ります。届いた時の値段は、メールに書いた終値と違うことがあります（その差は測っていません）。",
    ],
    en: [
      "The rule is the same as the currency pairs' MACD fade; a stock is looked at at each 15-minute close (Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta at each 1-hour close, Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft at each 30-minute close, Honda Motor, Mitsubishi Corporation and Fast Retailing at each 5-minute close). The MACD(12, 26, 9) blue line, computed on the 600 closed bars ending at the bar, is at 100% or more of the top of the newest 120 bars' pane and was below 100% at the close of the bar before: a SELL; at 100% or more of its bottom and below 100% at the close of the bar before: a BUY (the fade side; a SELL on a stock is a short sale, and the email says so). One email a bar, with the bar's close as the price in. No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more. A later signal on the same stock and side is sent too, whatever came before it. The price when it arrives may differ from the close in the email (the difference has not been measured).",
      "The rule is the same as the currency pairs' MACD fade; a stock is looked at at each 1-hour close (every stock alike). The MACD(12, 26, 9) blue line, computed on the 600 closed bars ending at the bar, is at 100% or more of the top of the newest 120 bars' pane and was below 100% at the close of the bar before: a SELL; at 100% or more of its bottom and below 100% at the close of the bar before: a BUY (the fade side; a SELL on a stock is a short sale, and the email says so). One email a bar, with the bar's close as the price in. No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more. A later signal on the same stock and side is sent too, whatever came before it. The price when it arrives may differ from the close in the email (the difference has not been measured).",
    ],
  },
  notes2: {
    ja: [
      "足と値段は Yahoo Finance の公開データで、チャートの株の足と同じです（公式の配信ではないため、止まることがあります）。足が確定してから送ります。米国株はニューヨークの 9:45〜16:00 の15分ごと（1時間足のテスラ・メタは 10:30・11:30・12:30・13:30・14:30・15:30・16:00 に確定し、15:30 の足は 16:00 までです。30分足のマイクロソフトは 10:00〜16:00 の30分ごとに確定します）、日本株は 9:15〜11:30 と 12:45〜15:30 の15分ごとに足が確定し（1時間足の信越化学工業・任天堂・東京エレクトロン・キーエンスは、10:00・11:00・11:30・13:00・14:00・15:00・15:30 に確定します。11:00 の足は昼休みの 11:30 まで、12:00 と書かれた足は 12:30〜13:00、15:00 の足は大引けの 15:30 までです。30分足の三菱UFJフィナンシャル・グループ・トヨタ自動車は、9:30〜11:30 と 13:00〜15:30 の30分ごとに確定します。前場の引け（11:30）の値段は1本の足〈11:30〜12:00〉になり、12:00 の行は Yahoo では空でした。15:00 の足は大引けの 15:30 までです〈2026-11-29 に、Yahoo の三菱UFJフィナンシャル・グループの30分足の時刻の並びだけを見ました〉。5分足のホンダ・三菱商事・ファーストリテイリングは、足が 9:05〜11:25 と 12:30〜15:20 に始まり、それぞれ5分後に確定します。15:20 の足は取引時間の最後の足で、大引けの 15:30 に確定します。前場の引け（11:30）の値段は1本の足〈11:30〜11:35〉になります。9:00 の足は、見た2日とも Yahoo では空でした。その日のうちは、大引けの 15:30 の値段が 15:20 の足の終値になります（取引時間の後の答えで見たもので、取引時間中の答えでは、まだ見ていません）。2026-11-29 に、Yahoo のホンダ・三菱商事の5分足の時刻の並びだけを見ました〈ファーストリテイリングの5分足は見ていません〉）、Yahoo の最後の約定の時刻がそれを過ぎたら判定します。確定から45分を過ぎた足は送りません。15分足では、日本株の前場の引け（11:30）の値段は、Yahoo では1本の足（11:30〜11:45）になり、チャートと MACD の600本に入りますが、その足ではメールを送りません。その足を判定できるのは 12:45 からの午後の読み込みで、確定から45分を過ぎているためです（コードから数えたもので、昼休みの間の Yahoo の答えは、まだ見ていません）。5分足（ホンダ・三菱商事・ファーストリテイリング）の 11:30〜11:35 の足と、30分足（三菱UFJフィナンシャル・グループ・トヨタ自動車）の 11:30〜12:00 の足でも同じく、メールを送りません（コードから数えたもので、昼休みの間の Yahoo の答えは、まだ見ていません）。東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、日本株のメールは足が確定してから15分ほど後に判定して送ります（1時間足では、2026-11-06 に、確定の約15分後に判定していました。15分足と、30分足（三菱UFJフィナンシャル・グループ・トヨタ自動車）と5分足（ホンダ・三菱商事・ファーストリテイリング）で実際に何分後になるかは、まだ測っていません。5分足（ホンダ・三菱商事・ファーストリテイリング）では、15分の遅れは足3本ほどです。読み込みで判定するのは、その時に確定している一番新しい足だけなので、5分足（ホンダ・三菱商事・ファーストリテイリング）では、読み込みが5分ほど止まると、その間の足のメールは出ません）。米国株は、1時間足の時に、確定の数秒後に送っていました（2026-11-05 の2通。15分足と、30分足のマイクロソフトでは、まだ見ていません）。受信箱に届くまでの時間は確かめていません。",
      "足と値段は Yahoo Finance の公開データで、チャートの株の足と同じです（公式の配信ではないため、止まることがあります）。1時間足は Yahoo から1年分を読みます。確定足が600本（1日7本で、約86取引日分）に届かない株（上場して間もない株など）は、届くまで判定しません（コードから数えたもので、どの株が届かないかは見ていません）。足が確定してから送ります。米国株はニューヨークの 10:30・11:30・12:30・13:30・14:30・15:30・16:00 に足が確定し（15:30 の足は 16:00 までです）、日本株は東京の 10:00・11:00・11:30・13:00・14:00・15:00・15:30 に足が確定し（11:00 の足は昼休みの 11:30 まで、12:00 と書かれた足は 12:30〜13:00、15:00 の足は大引けの 15:30 までです）、Yahoo の最後の約定の時刻がそれを過ぎたら判定します。確定から45分を過ぎた足は送りません。東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、日本株のメールは足が確定してから15分ほど後に判定して送ります（前に1時間足で判定していた 2026-11-06 に、確定の約15分後に判定していました。今の作りでは、まだ見ていません）。米国株は、前に1時間足で判定していた時に、確定の数秒後に送っていました（2026-11-05 の2通。今の作りでは、まだ見ていません）。受信箱に届くまでの時間は確かめていません。",
    ],
    en: [
      "The bars and the price are Yahoo Finance's public data, the same as the app's stock chart (not an official feed; it may stop). Mailed once the bar has closed: US bars close every 15 minutes from 9:45 to 16:00 New York time (Tesla's and Meta's, on the 1-hour chart, at 10:30, 11:30, 12:30, 13:30, 14:30, 15:30 and 16:00, the 15:30 bar ending at 16:00; Microsoft's, on the 30-minute chart, every 30 minutes from 10:00 to 16:00), Japanese ones every 15 minutes from 9:15 to 11:30 and from 12:45 to 15:30 Tokyo time (Shin-Etsu Chemical's, Nintendo's, Tokyo Electron's and Keyence's, on the 1-hour chart, at 10:00, 11:00, 11:30, 13:00, 14:00, 15:00 and 15:30: the 11:00 bar ends at the lunch break, 11:30, the bar stamped 12:00 runs from 12:30 to 13:00, and the 15:00 bar ends at the closing auction, 15:30; Mitsubishi UFJ Financial Group's and Toyota Motor's, on the 30-minute chart, every 30 minutes from 9:30 to 11:30 and from 13:00 to 15:30: the morning's closing price, 11:30, is a bar of its own, 11:30 to 12:00, the 12:00 row was empty on Yahoo, and the 15:00 bar ends at the closing auction, 15:30, only the times of Yahoo's 30-minute rows of Mitsubishi UFJ Financial Group having been looked at, on 2026-11-29; Honda Motor's, Mitsubishi Corporation's and Fast Retailing's, on the 5-minute chart, bars opening from 9:05 to 11:25 and from 12:30 to 15:20, each closing 5 minutes after it opens but the 15:20 bar, the session's last, which closes at the closing auction, 15:30; the morning's closing price, 11:30, is a bar of its own, 11:30 to 11:35; the 9:00 bar was empty on Yahoo on both days seen; on the session's own day the 15:30 closing price is the 15:20 bar's close (seen in answers after the session, not yet in one during it); only the times of Yahoo's 5-minute rows of Honda Motor and Mitsubishi Corporation were looked at, on 2026-11-29, not Fast Retailing's); a bar is judged once Yahoo's last trade is past its close. A bar that closed more than 45 minutes ago is not mailed. On 15-minute bars, Tokyo's morning closing price (11:30) is a bar of its own on Yahoo (11:30 to 11:45); it is in the chart and in the MACD's 600 bars, but no email is sent on that bar. It can be judged only at the afternoon's reads, from 12:45, more than 45 minutes after it closed (counted from the code; Yahoo's answer during the lunch break has not been seen yet). Likewise, no email is sent on the 11:30 to 11:35 bar of the 5-minute bars (Honda Motor, Mitsubishi Corporation and Fast Retailing) nor on the 11:30 to 12:00 bar of the 30-minute bars (Mitsubishi UFJ Financial Group and Toyota Motor) (counted from the code; Yahoo's answer during the lunch break has not been seen yet). Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so Japanese stocks' emails are judged and sent some 15 minutes after the bar closed (on 1-hour bars they were judged some 15 minutes after the close on 2026-11-06; how many minutes on 15-minute bars, on the 30-minute bars of Mitsubishi UFJ Financial Group and Toyota Motor and on the 5-minute bars of Honda Motor, Mitsubishi Corporation and Fast Retailing has not been measured yet; on those 5-minute bars a 15-minute delay is some three bars, and as a read judges only the newest bar closed by then, a pause of some 5 minutes in the reads leaves those bars' emails unsent); US stocks' were sent a few seconds after the close on 1-hour bars (the two on 2026-11-05; not yet seen on 15-minute bars or on Microsoft's 30-minute bars). How long they take to reach the inbox has not been checked.",
      "The bars and the price are Yahoo Finance's public data, the same as the app's stock chart (not an official feed; it may stop). The 1-hour bars are read from Yahoo a year back; a stock with fewer than 600 closed bars (seven a day, some 86 trading days; a stock listed lately, say) is not judged until it has them (counted from the code; which stocks fall short has not been looked at). Mailed once the bar has closed: US bars close at 10:30, 11:30, 12:30, 13:30, 14:30, 15:30 and 16:00 New York time (the 15:30 bar ending at 16:00), Japanese ones at 10:00, 11:00, 11:30, 13:00, 14:00, 15:00 and 15:30 Tokyo time (the 11:00 bar ends at the lunch break, 11:30, the bar stamped 12:00 runs from 12:30 to 13:00, and the 15:00 bar ends at the closing auction, 15:30); a bar is judged once Yahoo's last trade is past its close. A bar that closed more than 45 minutes ago is not mailed. Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so Japanese stocks' emails are judged and sent some 15 minutes after the bar closed (on 2026-11-06, when stocks were judged on 1-hour bars before, they were judged some 15 minutes after the close; not yet seen with the app as it is now); US stocks' were sent a few seconds after the close when they were judged on 1-hour bars before (the two on 2026-11-05; not yet seen with the app as it is now). How long they take to reach the inbox has not been checked.",
    ],
  },
  notes3: {
    ja: [
      "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・株を15分足で判定すること（信越化学工業は1時間足。2026-11-27。任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足。2026-11-29）・MACD の枠を15分足の新しい120本にすること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。この枠は、アプリの15分足のチャートの枠と同じです。信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタの MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトの MACD の枠は30分足の新しい120本で、アプリの30分足のチャートの枠と同じです。ホンダ・三菱商事・ファーストリテイリングの MACD の枠は5分足の新しい120本で、アプリの5分足のチャートの枠と同じです。取引時間の最後の足の終値は、次の取引時間の始まりまで売買できないことがあります（測っていません）。",
      "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。すべての株を1時間足で判定することも、アプリのオーナーが決めたものです（2026-12-11。測っていません）。MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。取引時間の最後の足の終値は、次の取引時間の始まりまで売買できないことがあります（測っていません）。",
    ],
    en: [
      "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging shares on 15-minute bars (Shin-Etsu Chemical on 1-hour bars, 2026-11-27; Nintendo, Tokyo Electron, Keyence, Tesla and Meta on 1-hour bars, Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft on 30-minute bars and Honda Motor, Mitsubishi Corporation and Fast Retailing on 5-minute bars, 2026-11-29), the MACD pane of the newest 120 15-minute bars, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. That pane is the same as the app's 15-minute chart's. The MACD pane of Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's. The MACD pane of Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft is the newest 120 bars of the 30-minute chart, the same as the app's 30-minute chart's. The MACD pane of Honda Motor, Mitsubishi Corporation and Fast Retailing is the newest 120 bars of the 5-minute chart, the same as the app's 5-minute chart's. The close of a session's last bar may not be tradable until the next session opens (not measured).",
      "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging every stock on 1-hour bars is the app owner's choice too (2026-12-11; not measured). The MACD pane is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's pane. The close of a session's last bar may not be tradable until the next session opens (not measured).",
    ],
  },
  notes5: {
    ja: [
      "週末と、足が無い日（祝日など）は判定しません。米国の取引が早く終わる日は、最後の足（15分足では終わりの15分、30分足のマイクロソフトでは終わりの30分）も、ほかの足と同じく確定の後の読み込みで判定します（本物の早く終わる日では、まだ見ていません）。1時間足のテスラ・メタでは、13:00 に終わる日の最後の足は 12:30〜13:00 です。取引所（NYSE）が発表した早く終わる日（2026年12月24日・2027年11月26日・2028年11月24日）は、テスラ・メタでも 13:00 を1時間足の確定の時刻として読み込み、13:00 の読み込みで判定します。ほかに 13:00 に終わる日があれば、テスラ・メタでは 13:00 は1時間足の確定の時刻ではないため、ふつうは 13:30 の読み込みで、確定の約30分後に判定します。確定から45分以内なので、メールは送ります（どちらもコードから数えたもので、本物の早く終わる日では、まだ見ていません）。",
      "週末と、足が無い日（祝日など）は判定しません。米国の取引が 13:00 に早く終わる日は、最後の1時間足は 12:30〜13:00 です。取引所（NYSE）が発表した早く終わる日（2026年12月24日・2027年11月26日・2028年11月24日）は、どの米国株でも 13:00 を1時間足の確定の時刻として読み込み、13:00 の読み込みで判定します。ほかに 13:00 に終わる日があれば、13:00 は1時間足の確定の時刻ではないため、ふつうは 13:30 の読み込みで、確定の約30分後に判定します。確定から45分以内なので、メールは送ります（どちらもコードから数えたもので、本物の早く終わる日では、まだ見ていません）。",
    ],
    en: [
      "Not judged at weekends or on a day with no bars (a holiday). On a US half day the last bar (the last 15 minutes; on Microsoft's 30-minute chart the last 30 minutes) is judged at a read after its close like any other (not yet seen on a real half day). On Tesla's and Meta's 1-hour chart, the last bar of a day that ends at 13:00 runs from 12:30 to 13:00. On the early closes the exchange (NYSE) has announced (24 December 2026, 26 November 2027 and 24 November 2028), 13:00 is read as a 1-hour close for Tesla and Meta too, and the bar is judged at the 13:00 read. On any other day that ends at 13:00, 13:00 is not a 1-hour close for Tesla and Meta, so it is usually judged at the 13:30 read, some 30 minutes after its close; that is within 45 minutes, so it is mailed (both counted from the code; not yet seen on a real half day).",
      "Not judged at weekends or on a day with no bars (a holiday). On a US half day that ends at 13:00, the last 1-hour bar runs from 12:30 to 13:00. On the early closes the exchange (NYSE) has announced (24 December 2026, 26 November 2027 and 24 November 2028), 13:00 is read as a 1-hour close for every US stock, and the bar is judged at the 13:00 read. On any other day that ends at 13:00, 13:00 is not a 1-hour close, so it is usually judged at the 13:30 read, some 30 minutes after its close; that is within 45 minutes, so it is mailed (both counted from the code; not yet seen on a real half day).",
    ],
  },
  stockNote: {
    ja: [
      "株の足と値段は、Yahoo Finance の公開データから読んでいます（公式の API ではないため、止まったり断られたりすることがあります）。売値・買値はなく、最後に約定した値段を5秒ごとに読みます。取引時間（米国株はニューヨークの 9:30〜16:00、日本株は東京の 9:00〜11:30・12:30〜15:30）の外は動きません（時間外取引は読みません）。時間足は Yahoo にあるもの（1・2・5・15・30分足、1時間足、日足、週足、月足）だけで、1分足は5日分、2・5分足は1か月分、15・30分足は60日分までです。日本株の値段は、実際より約15分遅れています（2026-11-06 に測りました）。サインの印とインジケーターは表示しますが、株で成績を確かめたものはありません。株のメール通知は、「設定」→「メール通知」の「株の MACD」で選べます（Yahoo の検索で見つかる株の15分足。信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足。使う人全員で合わせて50銘柄まで）。",
      "株の足と値段は、Yahoo Finance の公開データから読んでいます（公式の API ではないため、止まったり断られたりすることがあります）。売値・買値はなく、最後に約定した値段を5秒ごとに読みます。取引時間（米国株はニューヨークの 9:30〜16:00、日本株は東京の 9:00〜11:30・12:30〜15:30）の外は動きません（時間外取引は読みません）。時間足は Yahoo にあるもの（1・2・5・15・30分足、1時間足、日足、週足、月足）だけで、1分足は5日分、2・5分足は1か月分、15・30分足は60日分までです。日本株の値段は、実際より約15分遅れています（2026-11-06 に測りました）。サインの印とインジケーターは表示しますが、株で成績を確かめたものはありません。株のメール通知は、「設定」→「メール通知」の「株の MACD」で選べます（Yahoo の検索で見つかる株の1時間足。どの銘柄も1時間足で判定します。使う人全員で合わせて50銘柄まで）。",
    ],
    en: [
      "A stock's bars and price are read from Yahoo Finance's public data (not an official API, so it may stop or refuse). There is no bid or ask: the last trade's price, every 5 seconds. Outside the regular session (New York 9:30-16:00 for US stocks, Tokyo 9:00-11:30 and 12:30-15:30 for Japanese ones) it does not move (no pre- or after-market). The timeframes are those Yahoo has (1, 2, 5, 15 and 30 minutes, 1 hour, daily, weekly, monthly), the 1-minute bars five days back, the 2- and 5-minute a month, the 15- and 30-minute 60 days. Japanese prices lag the market by about 15 minutes (measured on 2026-11-06). Signal marks and indicators are drawn, but none has been tested on stocks. Stock emails can be chosen under Settings → Email alerts → Stock MACD (the 15-minute chart of a stock Yahoo's search finds, the 1-hour chart for Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta, the 30-minute chart for Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft and the 5-minute chart for Honda Motor, Mitsubishi Corporation and Fast Retailing; up to 50 stocks for all users together).",
      "A stock's bars and price are read from Yahoo Finance's public data (not an official API, so it may stop or refuse). There is no bid or ask: the last trade's price, every 5 seconds. Outside the regular session (New York 9:30-16:00 for US stocks, Tokyo 9:00-11:30 and 12:30-15:30 for Japanese ones) it does not move (no pre- or after-market). The timeframes are those Yahoo has (1, 2, 5, 15 and 30 minutes, 1 hour, daily, weekly, monthly), the 1-minute bars five days back, the 2- and 5-minute a month, the 15- and 30-minute 60 days. Japanese prices lag the market by about 15 minutes (measured on 2026-11-06). Signal marks and indicators are drawn, but none has been tested on stocks. Stock emails can be chosen under Settings → Email alerts → Stock MACD (the 1-hour chart of a stock Yahoo's search finds, every stock judged on its 1-hour chart; up to 50 stocks for all users together).",
    ],
  },
  faqTiming: {
    ja: [
      "足が確定した後の読み込みで判定して送ります（MACD の逆張りは、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、金は1時間足の確定の1分後から30分後までの間に、株は15分足（信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足）の確定の後の読み込みで判定して送ります。日本株は Yahoo の値段が約15分遅れて届くため、確定の15分ほど後です（15分足・30分足・5分足では、まだ測っていません）。MACD の逆張りが実際に何分で届くかは測っていません）。RSI＋SAR・GA型の15分足・1時間足で日本時間 2:00〜8:59 に確定したサインは、過去の検証で損失が大きかったためメールしません（アプリの履歴には残ります）。Q-Trend・ULTRA・MACD の逆張り・流動性狩り＋EMAクロスは、この時間もメールします。",
      "足が確定した後の読み込みで判定して送ります（MACD の逆張りは、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、金は1時間足の確定の1分後から30分後までの間に、株はどの銘柄も1時間足の確定の後の読み込みで判定して送ります。日本株は Yahoo の値段が約15分遅れて届くため、確定の15分ほど後です（2026-11-06 に、1時間足の読み込みで測りました）。MACD の逆張りが実際に何分で届くかは測っていません）。RSI＋SAR・GA型の15分足・1時間足で日本時間 2:00〜8:59 に確定したサインは、過去の検証で損失が大きかったためメールしません（アプリの履歴には残ります）。Q-Trend・ULTRA・MACD の逆張り・流動性狩り＋EMAクロスは、この時間もメールします。",
    ],
    en: [
      "It is judged and sent at a read after the bar closes (the MACD fade is judged and sent on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 1-hour close and 3 and 5 minutes after, on gold between 1 and 30 minutes after the 1-hour close, and on stocks at a read after each 15-minute close (each 1-hour close for Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta, each 30-minute close for Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft, each 5-minute close for Honda Motor, Mitsubishi Corporation and Fast Retailing); Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come some 15 minutes after the close (not yet measured on 15-minute, 30-minute or 5-minute bars); how long the MACD fade's emails take to arrive has not been measured). RSI + SAR and GA-style signals on 15-minute and 1-hour bars closing 17:00–23:59 UTC are not emailed, as those hours lost most on past charts (they stay in the app's log). Q-Trend, ULTRA, MACD fade and liquidity sweep + EMA cross are emailed at those hours too.",
      "It is judged and sent at a read after the bar closes (the MACD fade is judged and sent on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 1-hour close and 3 and 5 minutes after, on gold between 1 and 30 minutes after the 1-hour close, and on every stock at a read after each 1-hour close; Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come some 15 minutes after the close (measured on 2026-11-06, on the 1-hour reads); how long the MACD fade's emails take to arrive has not been measured). RSI + SAR and GA-style signals on 15-minute and 1-hour bars closing 17:00–23:59 UTC are not emailed, as those hours lost most on past charts (they stay in the app's log). Q-Trend, ULTRA, MACD fade and liquidity sweep + EMA cross are emailed at those hours too.",
    ],
  },
};
// v54 (signal-alerts v54; the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first, as CLAUDE.md says
// for a change of the emails' timeframe): gold's MACD fade on its 30-minute chart only again, as in v48 and v49 (Twelve
// Data's own 30-minute series, judged from 1 to 20 minutes after each half-hour close), its 1-hour emails stopped; the
// five pairs as v51 to v53. Each screen text that named the fade's charts is v53's with the swaps below, [v53's words,
// v54's words], each found once; put back (view53), the texts are v53's again, which the tests of v53 below go on
// holding (and, through view51, the describes at the end hold v51's to the spec files). The timing sentence and notes
// [1], [2] and [13] take v48's words again (V48's swaps: gold's 30-minute bars Twelve Data's own series, the app's
// 30-minute gold chart made of its 15-minute bars, not checked to be the same; the server's kept 30-minute bars; 20
// minutes; the 30-minute alert not yet seen in production; the quiet bars seen on the 1-hour bars, not on the 30-minute
// ones); the pane, said of each timeframe in the intro and in the notes [11], is one swap (V54_PANE, v52's way of
// writing two timeframes); [0] is rewritten (V54_NOTE0): the charts (the five pairs on 1-hour bars only, gold on
// 30-minute bars only), gold's window (1 to 20 minutes), v50's sentence on gold put in the past (to 11 December) and a
// sentence of its own at the end (V54_NOTE0_ADD), which says that the 100% rule on 30-minute bars has not been measured
// either. The "—" title (macdxOtherChart) is v53's as it is: each pair is again on one timeframe
const V54_PANE = {
  ja: [V51_PANE.ja[1], "MACD の枠は、その時間足の新しい120本（1時間足は120本 × 1時間 = 120時間、金の30分足は120本 × 30分 = 60時間）で、アプリのその時間足のチャートの枠と同じです。"],
  en: [V51_PANE.en[1], "The MACD pane is the newest 120 bars of the timeframe (on 1-hour bars, 120 × 1 hour = 120 hours; on gold's 30-minute bars, 120 × 30 minutes = 60 hours), the same as the app's chart's on that timeframe."],
} as const;
const V54: Record<"timing" | "pairs" | "other" | "intro" | "notes1" | "notes2" | "notes11" | "notes13", Record<"ja" | "en", readonly Swap[]>> = {
  // the card's lead and the FAQ's 「メールはいつ届きますか？」: gold's 30-minute close and its 20 minutes (v48's words)
  timing: V48.timing,
  // the FAQ's chart list
  pairs: {
    ja: [[V51.pairs.ja[0][1], "MACD の逆張りのサインをドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足と、金の30分足から選べます。"]],
    en: [[V51.pairs.en[0][1], "and for the MACD fade signals on the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and the 30-minute bars of gold."]],
  },
  // the FAQ's 「他のツールと何が違いますか？」 (src/test/landing.test.tsx holds it whole, OTHER_54)
  other: {
    ja: [[V51.other.ja[0][1], "（MACD の逆張りも、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足、金は30分足の確定で判定します）"]],
    en: [[V51.other.en[0][1], "(the MACD fade too, at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute closes on gold)"]],
  },
  // the fade tab's intro: the charts (the five pairs' 1-hour, gold's 30-minute) and each one's pane; 「金では測っていません。」
  // / "Not measured on gold." as it was
  intro: {
    ja: [[V51.intro.ja[0][1], "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足と、金（XAU/USD）の30分足だけです（時間足は、オーナーが選びました）。"], V54_PANE.ja],
    en: [
      [V51.intro.en[0][1], "1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute bars of gold (XAU/USD) only (the owner chose the timeframes)."],
      ["judging at the bar's close, the timeframe, the fade side", "judging at the bar's close, the timeframes, the fade side"],
      V54_PANE.en,
    ],
  },
  // [1], [2] and [13]: v48's words (v49's notes), as V48's swaps make them
  notes1: V48.notes1,
  notes2: V48.notes2,
  // [11]: whose choices (the five pairs' 1-hour bars, gold's 30-minute bars), and the pane
  notes11: {
    ja: [["時間足（5ペアと金は1時間足）", "時間足（5ペアは1時間足、金は30分足）"], V54_PANE.ja],
    en: [["the timeframe (1-hour bars for the five pairs and gold)", "the timeframes (1-hour bars for the five pairs, 30-minute bars for gold)"], V54_PANE.en],
  },
  notes13: V48.notes13,
};
// macdxNotes [0] (v54): v53's with the charts and gold's window v54's, v50's last sentence (gold on 1-hour bars again
// from 7 December) put in the past (V54_GOLD1H_WAS, [v53's, v54's]) and a sentence of its own at the end
// (V54_NOTE0_ADD). The date is the release's (FUNCTION_VERSION's, signal-alerts-v54-2026-12-11)
const V54_GOLD1H_WAS = {
  ja: [V50_NOTE0_ADD.ja, "金は、2026年12月7日〈UTC〉から12月11日〈UTC〉まで、また1時間足で判定していました（1時間足に戻した後の100%の決まりも測っていません）。"],
  en: [V50_NOTE0_ADD.en, " Gold was judged on 1-hour bars again from 7 December to 11 December 2026 UTC; the 100% rule on 1-hour bars has not been measured either."],
} as const;
const V54_NOTE0_ADD = {
  ja: "金は、2026年12月11日〈UTC〉から、また30分足で判定しています（1時間足のメールはやめました。30分足に変えた後の100%の決まりも測っていません）。",
  en: " Gold is judged on 30-minute bars again from 11 December 2026 UTC (its 1-hour emails stopped; the 100% rule on 30-minute bars has not been measured either).",
} as const;
const V54_NOTE0 = {
  ja:
    swapOnce(
      swapOnce(
        swapOnce(V53_NOTE0.ja, "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は、1時間足だけで判定します", "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足だけで、金は30分足だけで判定します"),
        "金は確定の1分後から30分後までの間に",
        "金は確定の1分後から20分後までの間に",
      ),
      V54_GOLD1H_WAS.ja[0],
      V54_GOLD1H_WAS.ja[1],
    ) + V54_NOTE0_ADD.ja,
  en:
    swapOnce(
      swapOnce(
        swapOnce(V53_NOTE0.en, "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (the five pairs the owner chose, and gold added since; the owner also chose the timeframe)", "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD, and on the 30-minute chart only for gold (the five pairs the owner chose, and gold added since; the owner also chose the timeframes)"),
        "gold between 1 and 30 minutes after the close (",
        "gold between 1 and 20 minutes after the close (",
      ),
      V54_GOLD1H_WAS.en[0],
      V54_GOLD1H_WAS.en[1],
    ) + V54_NOTE0_ADD.en,
};
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。足確定してから
// じゃなくて、すべてそれに変えて。」 and 「金は1時間足で判断して」; signal-alerts v55, not measured first): the fade is
// judged during the bar (the touch rule, _shared/macd-fade-touch.ts), on the five pairs', gold's and the shares' 1-hour
// bars, gold's 30-minute chart of v54 cancelled. The screen's texts that changed (21 a language: three FAQ answers, the
// card's lead, the two intros, macdxNotes [0], [1], [2], [3], [5], [7], [8], [11], [12], [13] and stockmacdNotes [0],
// [1], [2], [3], [5]) are v54's with V55's swaps, [v54's words, v55's words], each found once (back43): put back, each
// is v54's text again, word for word, which every describe below goes on holding (view54; view53 and view51 put the
// earlier versions' words back after it). The swaps were taken sentence by sentence from v54's texts (the released
// src/lib/i18n files, 106a3ca) and v55's; the v55 sides are pinned on their own in "v55: the screen's own texts"
const V55_FAQ: Record<"ja" | "en", Record<string, readonly Swap[]>> = {
  ja: {
    "他のツールと何が違いますか？": [
      ["売買のサインは確定した足で判定し（MACD の逆張りも、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足、金は30分足の確定で判定します）、後から消えたり動いたりしません。", "MACD の逆張りのほかの売買のサインは、確定した足で判定し、後から消えたり動いたりしません。MACD の逆張り（ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル・金の1時間足と、株の1時間足）は、2026年12月20日 21:00〈UTC〉（日本時間 12月21日 6:00）に始まる足から、足の確定を待たず、足の途中で青い線が枠の端に届いた時点でメールを送ります（この形は測っていません）。足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。"],
    ],
    "どの通貨ペアに対応していますか？": [
      ["金は15分足も）、GA型・RSI＋SAR のサインを USD/JPY・EUR/USD・EUR/JPY・GBP/JPY・AUD/USD・AUD/JPY の15分足・1時間足・4時間足・日足から、MACD の逆張りのサインをドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足と、金の30分足から選べます。", "金は15分足も）、GA型・RSI＋SAR のサインを USD/JPY・EUR/USD・EUR/JPY・GBP/JPY・AUD/USD・AUD/JPY の15分足・1時間足・4時間足・日足から、MACD の逆張りのサインをドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル・金の1時間足から選べます。"],
    ],
    "メールはいつ届きますか？": [
      ["足が確定した後の読み込みで判定して送ります（MACD の逆張りは、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、金は30分足の確定の1分後から20分後までの間に、株はどの銘柄も1時間足の確定の後の読み込みで判定して送ります。日本株は Yahoo の値段が約15分遅れて届くため、確定の15分ほど後です（2026-11-06 に、1時間足の読み込みで測りました）。", "足が確定した後の読み込みで判定して送ります（MACD の逆張りは別です。2026年12月20日 21:00〈UTC〉〈日本時間 12月21日 6:00〉に始まる足から、足の確定を待たず、足の途中で青い線が枠の端に届いた時点で送ります。この形は測っていません。ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は毎分の読み込みで、金の1時間足はサーバーが毎分記録している Swissquote の値段で、株の1時間足は取引時間の間の毎分の読み込みで見ます。読み込みと読み込みの間に届いて、そのまま足が確定した時は、確定の後の読み込み〈5ペアは確定の直後・3分後・5分後、金は確定の1分後から30分後まで、株は確定の後の読み込み〉で送ります。日本株は Yahoo の値段が約15分遅れて届くため、値段が動いてから15分ほど後です〈2026-11-06 に、1時間足の読み込みで測りました〉。"],
    ],
  },
  en: {
    "How is it different from other tools?": [
      ["Trade signals are judged on closed bars (the MACD fade too, at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute closes on gold) and never vanish or move afterwards.", "Trade signals other than the MACD fade are judged on closed bars and never vanish or move afterwards. The MACD fade (the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold, and stocks' 1-hour bars) is emailed, from the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), the moment the blue line is seen at the pane's edge during the bar, without waiting for the bar to close (this has not been measured). When the bar closes, the blue line may no longer be at the edge (how often has not been measured)."],
    ],
    "Which currency pairs are covered?": [
      ["Email alerts can be set for Q-Trend's and ULTRA's signals on every one of them, 5-minute to daily bars (1-hour to daily for those GMO Coin does not carry, and 15-minute too for gold), and for the GA-style and RSI + SAR signals on USD/JPY, EUR/USD, EUR/JPY, GBP/JPY, AUD/USD and AUD/JPY, 15-minute, 1-hour, 4-hour and daily bars, and for the MACD fade signals on the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and the 30-minute bars of gold.", "Email alerts can be set for Q-Trend's and ULTRA's signals on every one of them, 5-minute to daily bars (1-hour to daily for those GMO Coin does not carry, and 15-minute too for gold), and for the GA-style and RSI + SAR signals on USD/JPY, EUR/USD, EUR/JPY, GBP/JPY, AUD/USD and AUD/JPY, 15-minute, 1-hour, 4-hour and daily bars, and for the MACD fade signals on the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold."],
    ],
    "When do the emails arrive?": [
      ["It is judged and sent at a read after the bar closes (the MACD fade is judged and sent on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 1-hour close and 3 and 5 minutes after, on gold between 1 and 20 minutes after the 30-minute close, and on every stock at a read after each 1-hour close; Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come some 15 minutes after the close (measured on 2026-11-06, on the 1-hour reads); how long the MACD fade's emails take to arrive has not been measured). ", "It is judged and sent at a read after the bar closes (the MACD fade is apart: from the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), it is sent the moment the blue line is seen at the pane's edge during the bar, without waiting for the close; this has not been measured. The 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are looked at by a read every minute, gold's 1-hour bars by the Swissquote prices the server records every minute, and stocks' 1-hour bars by a read every minute of the session. When the line gets there between two reads and the bar then closes, it is sent at a read after the close (the five pairs right after the close and 3 and 5 minutes after, gold between 1 and 30 minutes after it, stocks at a read after it). Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come some 15 minutes after the price moved (measured on 2026-11-06, on the 1-hour reads). How long the MACD fade's emails take to arrive has not been measured). "],
    ],
  },
};
const V55_TEXT: Record<"intro" | "macdx" | "stockmacd", Record<"ja" | "en", readonly Swap[]>> = {
  intro: {
    ja: [
      ["足が確定した後の読み込みで判定して送ります（MACD の逆張りは、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、金は30分足の確定の1分後から20分後までの間に判定して送ります。", "足が確定した後の読み込みで判定して送ります（MACD の逆張りは別です。2026年12月20日 21:00〈UTC〉〈日本時間 12月21日 6:00〉に始まる足から、足の確定を待たず、足の途中で青い線が端の100%に届いた時点で送ります。この形は測っていません。ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は毎分の読み込みで、金の1時間足はサーバーが毎分記録している Swissquote の値段で見ます。読み込みと読み込みの間に届いて、そのまま足が確定した時は、確定の後の読み込み〈5ペアは確定の直後・3分後・5分後、金は確定の1分後から30分後まで〉で送ります。"],
    ],
    en: [
      ["It is judged and sent at a read after the bar closes (the MACD fade is judged and sent on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 1-hour close and 3 and 5 minutes after, and on gold between 1 and 20 minutes after the 30-minute close; how long it takes to arrive has not been measured).", "It is judged and sent at a read after the bar closes (the MACD fade is apart: from the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), it is sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the close; this has not been measured. The 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are looked at by a read every minute, and gold's 1-hour bars by the Swissquote prices the server records every minute. When the line gets there between two reads and the bar then closes, it is sent at a read after the close (the five pairs right after the close and 3 and 5 minutes after, gold between 1 and 30 minutes after it). How long it takes to arrive has not been measured)."],
    ],
  },
  macdx: {
    ja: [
      ["足が確定した時に、青い線が、新しい120本の MACD の枠の上の端（青い線・オレンジの線・棒のうち一番高い所）の100%以上（0の線から測って）にいて、一つ前の足の終わりでは100%に届いていなかった時は売り（SELL）、下の端（一番低い所）の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は買い（BUY）です（上の端で売り、下の端で買いの、逆張りの向きです）。メールは1つの足で1通だけで、入りの値段（5ペアは、売りはその足の終値の売値、買いは買値。金はその足の終値）を書きます。青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。", "足の途中で、青い線が、新しい120本の MACD の枠の上の端（青い線・オレンジの線・棒のうち一番高い所）の100%（0の線から測って）に届き、一つ前の足の終わり（確定）では100%に届いていなかった時は売り（SELL）、下の端（一番低い所）の100%に届き、一つ前の足の終わりでは100%に届いていなかった時は買い（BUY）です（上の端で売り、下の端で買いの、逆張りの向きです）。足の確定を待たず、届いたのを見た時点で送ります（2026年12月20日 21:00〈UTC〉、日本時間 12月21日 6:00 に始まる足から。それより前に始まった足は、足の確定で判定していました）。足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。メールは1つの足で1通だけで、入りの値段（見た時の値段。5ペアは、売りはその時の売値、買いは買値。金はその時の値段。確定の後の読み込みで送る時は、その足の終値〈5ペアは売値・買値の終値〉）を書きます。一つ前の足が100%以上で確定した足では、メールは送りません。一つ前の足が100%より下で確定していれば、その足でまた100%に届いた時に、次のメールを送ります。"],
      ["ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足と、金（XAU/USD）の30分足だけです（時間足は、オーナーが選びました）。この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、その時間足の新しい120本（1時間足は120本 × 1時間 = 120時間、金の30分足は120本 × 30分 = 60時間）で、アプリのその時間足のチャートの枠と同じです。チャートには印を出しません。5ペアを15分足と1時間足で測った数字が下の注にありますが、前の96%の決まりのもので、今の100%の決まりは、どのペア・時間足でも測っていません。", "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足だけです（時間足は、オーナーが選びました）。この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定を待たず足の途中で届いた時点で送ること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、1時間足の新しい120本（120本 × 1時間 = 120時間）で、アプリの1時間足のチャートの枠と同じです。チャートには印を出しません。5ペアを15分足と1時間足で測った数字が下の注にありますが、前の96%の決まり（足の確定で判定）のもので、今の決まり（100%・足の途中で届いた時点で送る）は、どのペア・時間足でも測っていません。"],
    ],
    en: [
      ["When a bar closes with the blue line at 100% or more of the top of the MACD pane of the newest 120 bars (the highest of the blue line, the orange line and the bars), measured from the zero line, and it was below 100% at the close of the bar before, a SELL; at 100% or more of the bottom (the lowest) and below 100% at the close of the bar before, a BUY (the fade side: a SELL at the top, a BUY at the bottom). One email a bar, with the price in (on the five pairs the bar's bid close for a SELL and its ask close for a BUY; on gold the bar's close). No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more. ", "When, during a bar, the blue line reaches 100% of the top of the MACD pane of the newest 120 bars (the highest of the blue line, the orange line and the bars), measured from the zero line, and it was below 100% at the close of the bar before, a SELL; when it reaches 100% of the bottom (the lowest) and was below 100% at the close of the bar before, a BUY (the fade side: a SELL at the top, a BUY at the bottom). It is sent the moment that is seen, without waiting for the bar to close (from the bars that open at 21:00 UTC on 20 December 2026, 6:00 on 21 December Japan time; bars that opened before that were judged at their close). When the bar closes, the blue line may no longer be at the edge (how often has not been measured). One email a bar, with the price in (the price when it was seen: on the five pairs the bid then for a SELL and the ask then for a BUY; on gold the price then; when it is sent at a read after the close, the bar's close, on the five pairs its bid or ask close). No email on a bar whose bar before closed at 100% or more; when the bar before closed below 100%, the next email comes when the line reaches 100% again in that bar. "],
      ["1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute bars of gold (XAU/USD) only (the owner chose the timeframes). This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, the timeframes, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the timeframe (on 1-hour bars, 120 × 1 hour = 120 hours; on gold's 30-minute bars, 120 × 30 minutes = 60 hours), the same as the app's chart's on that timeframe. No mark is drawn on the chart. The numbers measured on the five pairs on 15-minute and on 1-hour bars (see the notes below) are the earlier 96% rule's; the 100% rule has not been measured on any pair or timeframe. ", "1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD) only (the owner chose the timeframe). This rule is Sextant's own, not a published indicator. 100%, sending the moment it is reached during the bar (not waiting for the close), the timeframe, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 1-hour chart (120 × 1 hour = 120 hours), the same as the app's 1-hour chart's pane. No mark is drawn on the chart. The numbers measured on the five pairs on 15-minute and on 1-hour bars (see the notes below) are the earlier 96% rule's (judged at the close); the present rule (100%, sent the moment it is reached during the bar) has not been measured on any pair or timeframe. "],
    ],
  },
  stockmacd: {
    ja: [
      ["1時間足が確定した時に、MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は売り（株の売りは空売りです）、下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は買いです（逆張りの向きです）。入りの値段は、その足の終値です。青い線が100%以上にいる間は、次のメールは送りません。", "1時間足の途中で、MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%に届き、一つ前の足の終わり（確定）では100%に届いていなかった時は売り（株の売りは空売りです）、下の端の100%に届き、一つ前の足の終わりでは100%に届いていなかった時は買いです（逆張りの向きです）。足の確定を待たず、届いたのを見た時点で送ります（日本株・米国株とも、2026年12月21日〈現地の日付〉の取引の足から。それより前の足は、足の確定で判定していました。日本株は Yahoo の値段が約15分遅れて届くため、そのぶん遅れます）。入りの値段は、見た時の Yahoo の値段です（確定の後の読み込みで送る時は、その足の終値）。一つ前の足が100%以上で確定した足では、メールは送りません。"],
      ["株では測っていません（すべての株を1時間足で判定することも、測っていません）。", "株では測っていません（足の途中で届いた時点で送ることも、すべての株を1時間足で判定することも、測っていません）。"],
    ],
    en: [
      ["When a 1-hour bar closes with the MACD(12, 26, 9) blue line at 100% or more of the top of the newest 120 bars' pane and it was below 100% at the close of the bar before, a SELL (a SELL on a stock is a short sale); at 100% or more of its bottom and below 100% at the close of the bar before, a BUY (the fade side). The price in is the bar's close. No further email while the blue line stays at 100% or more. ", "When, during a 1-hour bar, the MACD(12, 26, 9) blue line reaches 100% of the top of the newest 120 bars' pane and it was below 100% at the close of the bar before, a SELL (a SELL on a stock is a short sale); when it reaches 100% of its bottom and was below 100% at the close of the bar before, a BUY (the fade side). It is sent the moment that is seen, without waiting for the bar to close (on Japanese and US stocks alike, from the bars of the sessions of 21 December 2026, local date; bars before those were judged at their close; Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come that much later). The price in is Yahoo's price when it was seen (when it is sent at a read after the close, the bar's close). No email on a bar whose bar before closed at 100% or more. "],
      ["Not measured on stocks (judging every stock on 1-hour bars has not been measured either).", "Not measured on stocks (sending the moment it is reached during the bar has not been measured, nor has judging every stock on 1-hour bars)."],
    ],
  },
};
const V55_MACDX_NOTES: Record<number, Record<"ja" | "en", readonly Swap[]>> = {
  0: {
    ja: [
      ["ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足だけで、金は30分足だけで判定します（オーナーが選んだ5ペアと、あとから足した金。どの時間足で判定するかも、オーナーが選びました）。足が確定した後、5ペアは確定の直後・3分後・5分後（毎時0分・3分・5分）の読み込みで、金は確定の1分後から20分後までの間に判定して送ります（実際に何分で届くかは測っていません）。", "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は、1時間足だけで判定します（オーナーが選んだ5ペアと、あとから足した金。どの時間足で判定するかも、オーナーが選びました）。足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（この形は測っていません）。5ペアは毎分、GMO の1時間足の最新のファイル（売値と買値）を読んで、作られている途中の足を見ます。金は毎分、サーバーが Swissquote の金の価格から記録している1分足で、作られている途中の1時間足を見ます。読み込みと読み込みの間に届いて、そのまま足が確定した時は、確定の後の読み込み（5ペアは確定の直後・3分後・5分後〈毎時0分・3分・5分〉、金は確定の1分後から30分後まで）で、確定した足の高値・安値で見て送ります（実際に何分で届くかは測っていません）。"],
      ["金は、2026年12月11日〈UTC〉から、また30分足で判定しています（1時間足のメールはやめました。30分足に変えた後の100%の決まりも測っていません）。", "金は、2026年12月11日〈UTC〉から12月18日〈UTC〉まで、また30分足で判定していました（その間、1時間足のメールはやめていました。30分足に変えた後の100%の決まりも測っていません）。2026年12月20日 21:00〈UTC〉（日本時間 12月21日 6:00）に始まる足から、5ペアも金も、足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（それより前に始まった足は、足の確定で判定していました。この形は測っていません）。金は、この時から、また1時間足で判定します（30分足のメールはやめました。オーナーが 2026-12-17 に決めました。1時間足に戻した後のこの決まりも測っていません）。"],
    ],
    en: [
      ["Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD, and on the 30-minute chart only for gold (the five pairs the owner chose, and gold added since; the owner also chose the timeframes). After the bar closes it is judged and sent: the five pairs at the reads right after the close and 3 and 5 minutes after (0, 3 and 5 minutes past each hour), gold between 1 and 20 minutes after the close (how long it takes to arrive has not been measured). ", "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (the five pairs the owner chose, and gold added since; the owner also chose the timeframe). The email is sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the bar to close (this has not been measured). Every minute, the five pairs' forming bar is read from GMO's newest 1-hour file (bid and ask), and gold's forming 1-hour bar is made of the 1-minute bars the server records from Swissquote's gold prices. When the line gets there between two reads and the bar then closes, it is sent at a read after the close (the five pairs right after the close and 3 and 5 minutes after, at 0, 3 and 5 minutes past each hour; gold between 1 and 30 minutes after the close), going by the closed bar's high and low (how long it takes to arrive has not been measured). "],
      ["Gold is judged on 30-minute bars again from 11 December 2026 UTC (its 1-hour emails stopped; the 100% rule on 30-minute bars has not been measured either).", "Gold was judged on 30-minute bars again from 11 December to 18 December 2026 UTC (its 1-hour emails stopped then; the 100% rule on 30-minute bars has not been measured either). From the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), the five pairs' and gold's emails are sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the bar to close (bars that opened before that were judged at their close; this has not been measured). From then on gold is judged on 1-hour bars again (its 30-minute emails stopped; the owner chose this on 2026-12-17; this rule on gold's 1-hour bars has not been measured either)."],
    ],
  },
  1: {
    ja: [
      ["金の30分足は、Twelve Data の30分足をそのまま読みます（アプリの金の30分足のチャートは Twelve Data の15分足2本ずつから作っていて、同じ足になるはずですが、確かめていません）。確定の1分後から判定します。足は、サーバーが前に読んで保存した30分足にその足があればそれを使い、なければ Twelve Data から読みます。読めたのに足がまだ無い時は、確定の約4分後にもう1回だけ読み、それでも無ければその足は送りません。読み込みそのものが失敗した時は、確定から20分まで、1〜3分おきに読み直します。確定から20分を過ぎた足は送りません。", "金の1時間足は、Twelve Data の1時間足で、アプリの金の1時間足のチャートと同じ足です。MACD の計算に使う確定した足は、確定の1分後から読みます。足は、すでに保存されている足（チャートや、サーバーの前回までの確認が読んで保存したもの）にその足があればそれを使い、なければ Twelve Data から読みます。読めたのに足がまだ無い時は、確定の約4分後にもう1回だけ読み、それでも無ければ、その足の確定の後の判定はしません。読み込みそのものが失敗した時は、確定から30分まで、1〜3分おきに読み直します。確定した足が読めるまでは、次の足（作られている途中の足）は判定しません（読めた後は、その足の始まりからの高値・安値で見るので、その間に届いた動きも見ます）。確定から30分までに確定した足が読めなかった時は、その足の確定の後の判定はしません。次の足は、確定から31分・41分・51分に、保存されている足（チャートが Twelve Data から読んで保存したものなど）を見て、確定したばかりの足までそろっていれば、そこから判定します（そろっていなければ、その時は判定せず、次の時刻にまた見ます。51分でもそろっていなければ、その足は足の途中では判定しません。データベースから読む量を抑えるため、見る時刻を決めています）。作られている途中の足は、サーバーが Swissquote の金の価格を毎分記録した1分足（中値）から作ります（Twelve Data の読み込みは増えません）。読み込みと読み込みの間に届いて、そのまま確定した足は、確定の後に Twelve Data の足の高値・安値で見て送ります（確定から30分を過ぎた足では、しません）。"],
    ],
    en: [
      ["Gold's 30-minute bars are Twelve Data's own 30-minute series (the app's 30-minute gold chart is made of Twelve Data's 15-minute bars, two to a bar: they should be the same bars, but that has not been checked). Judging starts a minute after the close. The bar is taken from the 30-minute bars the server read and kept before if they have it, otherwise it is read from Twelve Data. If the read works but the bar is not there yet, it is read once more about four minutes after the close, and if it is still not there the bar is not sent. If the read itself fails, it is tried again every one to three minutes until 20 minutes after the close. A bar more than 20 minutes after its close is not sent.", "Gold's 1-hour bars are Twelve Data's 1-hour bars, the same bars as the app's 1-hour gold chart. The closed bars MACD is worked out on are read from a minute after the close. The bar is taken from the bars already stored (read and kept by the chart or by the server's earlier checks) if they have it, otherwise it is read from Twelve Data. If the read works but the bar is not there yet, it is read once more about four minutes after the close, and if it is still not there, that bar is not judged after its close. If the read itself fails, it is tried again every one to three minutes until half an hour after the close. Until the closed bar has been read, the next bar (the one forming) is not judged (once it has, the forming bar's high and low from its start are used, so a move in the meantime is seen too). If the closed bar has not been read by half an hour after its close, that bar is not judged after its close; for the next bar, the stored bars (those the chart read from Twelve Data and kept, say) are looked at 31, 41 and 51 minutes after the close, and if they hold every bar up to the one that just closed, the next bar is judged from then on (if not, it is not judged then, and they are looked at again at the next of those times; if they still do not at 51 minutes, the bar is not judged while it forms. The times are fixed to keep the reads from the database down). The forming bar is made of the 1-minute bars (mids) the server records every minute from Swissquote's gold prices (no Twelve Data read is added). When the line gets there between two reads and the bar then closes, it is sent after the close, going by Twelve Data's bar's high and low (not for a bar more than half an hour after its close)."],
    ],
  },
  2: {
    ja: [
      ["金の足は、確定の直後（数秒後〜1分後）に読んだ足が、あとで読み直した足と同じかは、まだ確かめていません。金の30分足を、本番で確定の何秒後に送るかも、まだ見ていません。", "金の確定した足を、確定の直後（数秒後〜1分後）に読んだ足が、あとで読み直した足と同じかは、まだ確かめていません。作られている途中の足（Swissquote の価格から作った足）の高値・安値と値段が、確定した Twelve Data の足とどのくらい違うかも、確かめていません（毎分の記録は約3秒ごとの価格からなので、ヒゲの先が欠けることがあります）。1分足の記録が遅れた・止まった時は、記録のある分までで判定し、入りの値段はその最後の分の終値です（その時に、記録がどのくらい新しいかは確かめていません）。足の途中で届いてから何秒後に送るかは、本番でまだ見ていません。"],
    ],
    en: [
      ["Whether a bar read soon after its close (a few seconds to a minute) is the same as one read again later has not been checked, and how many seconds after the close gold's 30-minute alert is sent has not been seen in production yet.", "Whether a closed gold bar read soon after its close (a few seconds to a minute) is the same as one read again later has not been checked. How far the forming bar (made of Swissquote's prices) differs in its high, low and price from Twelve Data's closed bar has not been checked either (the minutes are recorded from prices about 3 seconds apart, so a wick's tip can be missed). When the 1-minute record is late or stops, the bar is judged on the minutes recorded, and the price in is the last of them's close (how recent the record is then has not been checked). How many seconds after the line gets there during the bar the email is sent has not been seen in production yet."],
    ],
  },
  3: {
    ja: [
      ["確定した足で、青い線（MACD）が、その足までの新しい120本の MACD の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は売り、枠の下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は買いです（どちらも0の線から測ります。上の端で売り、下の端で買いの、逆張りの向きです）。", "足の途中で、青い線（MACD）が、その足までの新しい120本の MACD の枠の上の端の100%に届き、一つ前の足の終わり（確定）では100%に届いていなかった時は売り、枠の下の端の100%に届き、一つ前の足の終わりでは100%に届いていなかった時は買いです（どちらも0の線から測ります。上の端で売り、下の端で買いの、逆張りの向きです）。届いたかは、その足のそれまでの高値（下の端は、それまでの安値）をその足の終値とした時の青い線で見ます（値段が高いほど青い線も高くなるので、その足のそれまでのどこかの値段で届いたかどうかと同じです）。その時までの高値と安値で、上と下の両方に同時に届いていた時（値幅がとても大きい足）は、送りません。先に片方に届いて送った後に、もう片方にも届いた時は、2通目は送りません（先のメールはそのままです）。"],
      ["MACD は、判定する足で終わる600本の足から計算し、一つ前の足の終わりも、同じ600本の中で見ます。オレンジの線とのクロスは待ちません。メールは1つの足で1通だけです。青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。入りの値段は、5ペアは、売りはその足の終値の売値、買いは買値で、金はその足の終値です（金には売値・買値の別はありません）。", "MACD は、判定する足の前の確定した599本と、その足（作られている途中なら、それまでの高値か安値）の600本から計算し、一つ前の足の終わりも、同じ600本の中で見ます。オレンジの線とのクロスは待ちません。メールは1つの足で1通だけです（上と下のどちらか1つだけ）。一つ前の足が100%以上で確定した足では、メールは送りません。一つ前の足が100%より下で確定していれば、その足でまた100%に届いた時に、次のメールを送ります（足の途中で届いて、100%より下で確定した足の次の足も、また送ることがあります）。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。入りの値段は、見た時の値段で、5ペアは、売りはその時の売値、買いは買値（GMO の1時間足の最新のファイルの、その足の値。数秒古いことがあります）、金は Swissquote の価格から記録した最新の1分足の終値です（金には売値・買値の別はありません）。確定の後の読み込みで送る時は、5ペアはその足の終値の売値・買値、金はその足（Twelve Data）の終値です。"],
    ],
    en: [
      ["Sent at a closed bar where the blue line (MACD) is at 100% or more of the top of the MACD pane of the newest 120 bars up to that bar and was below 100% at the close of the bar before (a SELL), or at 100% or more of the pane's bottom and below 100% at the close of the bar before (a BUY); both are measured from the zero line (the fade side: a SELL at the top, a BUY at the bottom). ", "Sent when, during a bar, the blue line (MACD) reaches 100% of the top of the MACD pane of the newest 120 bars up to that bar and was below 100% at the close of the bar before (a SELL), or reaches 100% of the pane's bottom and was below 100% at the close of the bar before (a BUY); both are measured from the zero line (the fade side: a SELL at the top, a BUY at the bottom). Whether it has got there is judged on the blue line with the bar's high so far (for the bottom, its low so far) taken as the bar's close (the higher the price, the higher the blue line, so this is the same as whether any price of the bar so far got it there). When the bar's high and low so far reach both the top and the bottom at once (a very wide bar), nothing is sent; if one side was reached and sent first, nothing more is sent when the other is reached later (the first email stands). "],
      ["MACD is worked out from the 600 bars ending at the bar judged, and the close of the bar before is read within the same 600 bars. A cross with the orange line is not waited for. One email a bar. No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more. A later signal on the same chart and side is sent too, whatever came before it. The price in is, on the five pairs, the bar's bid close for a SELL and its ask close for a BUY, and on gold the bar's close (gold has no separate bid and ask). ", "MACD is worked out from 600 bars: the 599 closed bars before the bar judged and that bar (while it forms, at its high or low so far); the close of the bar before is read within the same 600 bars. A cross with the orange line is not waited for. One email a bar (on one side only). No email on a bar whose bar before closed at 100% or more; when the bar before closed below 100%, the next email comes when the line reaches 100% again in that bar (so the bar after one that got there during the bar and closed below 100% can be sent again). A later signal on the same chart and side is sent too, whatever came before it. The price in is the price when it was seen: on the five pairs the bid then for a SELL and the ask then for a BUY (the bar's in GMO's newest 1-hour file, which can be a few seconds old), on gold the close of the newest 1-minute bar recorded from Swissquote's prices (gold has no separate bid and ask). When it is sent at a read after the close, the price in is, on the five pairs, the bar's bid close or ask close, and on gold the bar's (Twelve Data's) close. "],
    ],
  },
  5: {
    ja: [
      ["また、チャートは作っている途中の足（まだ確定していない足）も入れて枠を決めます。メールは、確定した足までの新しい120本で決めます。", "また、チャートは作っている途中の足（まだ確定していない足）を、その時の値段で枠に入れます。メールは、作っている途中の足を、それまでの高値（下の端は、それまでの安値）で枠に入れて決めます。そのため、画面で青い線が端に見えない時にも、メールが届くことがあります。"],
    ],
    en: [
      ["The chart also takes the bar still forming (not closed yet) into its pane. The email goes by the newest 120 bars up to the closed bar.", "The chart also takes the bar still forming (not closed yet) into its pane, at its price then. The email takes the forming bar into its pane at its high so far (for the bottom, its low so far), so an email can come while the blue line on the screen does not look at the edge."],
    ],
  },
  7: {
    ja: [
      ["この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、青い線が端の100%に届いた足で判定しています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを15分足で測ったもので、1時間足で測ったものではありません。100%の決まりは、まだ測っていません。", "この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、足の確定を待たずに、足の途中で青い線が端の100%に届いた時点で送っています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを15分足で測ったもので、1時間足で測ったものではありません。足の途中で100%に届いた時点で送る決まりは、まだ測っていません。"],
      ["ほかに3回、週末の止まっている時間に確定した足に合図がありましたが、その足はどのペアのメールでも判定しないので、上の数字に入れていません。", "ほかに3回、週末の止まっている時間に確定した足に合図がありましたが、その足は、前の決まり（足の確定で判定）では、どのペアのメールでも判定しなかったので、上の数字に入れていません。"],
    ],
    en: [
      ["The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each at the close where the MACD line reaches 100% of the pane's edge. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 15-minute bars, not on 1-hour bars. The 100% rule has not been measured yet. ", "The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each sent the moment the MACD line reaches 100% of the pane's edge during the bar, without waiting for the bar's close. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 15-minute bars, not on 1-hour bars. The 100% rule, sent during the bar, has not been measured yet. "],
      ["Besides these, 3 signals fell on bars that closed in the weekend pause; no pair's email judges those bars, so they are not in the numbers above.", "Besides these, 3 signals fell on bars that closed in the weekend pause; the earlier rule, judged at the bar's close, judged those bars in no pair's email, so they are not in the numbers above."],
    ],
  },
  8: {
    ja: [
      ["この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、青い線が端の100%に届いた足で判定しています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを1時間足で測ったものです。100%の決まりは、まだ測っていません。", "この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、足の確定を待たずに、足の途中で青い線が端の100%に届いた時点で送っています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを1時間足で測ったものです。足の途中で100%に届いた時点で送る決まりは、まだ測っていません。"],
      ["ほかに11回、週末の止まっている時間に確定した足に合図がありましたが、その足はどのペアのメールでも判定しないので、上の数字に入れていません。", "ほかに11回、週末の止まっている時間に確定した足に合図がありましたが、その足は、前の決まり（足の確定で判定）では、どのペアのメールでも判定しなかったので、上の数字に入れていません。"],
    ],
    en: [
      ["The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each at the close where the MACD line reaches 100% of the pane's edge. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 1-hour bars. The 100% rule has not been measured yet. ", "The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each sent the moment the MACD line reaches 100% of the pane's edge during the bar, without waiting for the bar's close. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 1-hour bars. The 100% rule, sent during the bar, has not been measured yet. "],
      ["Besides these, 11 signals fell on bars that closed in the weekend pause; no pair's email judges those bars, so they are not in the numbers above.", "Besides these, 11 signals fell on bars that closed in the weekend pause; the earlier rule, judged at the bar's close, judged those bars in no pair's email, so they are not in the numbers above."],
    ],
  },
  11: {
    ja: [
      ["100%・足の確定で判定すること・時間足（5ペアは1時間足、金は30分足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、その時間足の新しい120本（1時間足は120本 × 1時間 = 120時間、金の30分足は120本 × 30分 = 60時間）で、アプリのその時間足のチャートの枠と同じです。", "100%・足の確定を待たず足の途中で届いた時点で送ること・時間足（5ペアと金は1時間足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、1時間足の新しい120本（120本 × 1時間 = 120時間）で、アプリの1時間足のチャートの枠と同じです。"],
    ],
    en: [
      ["100%, judging at the bar's close, the timeframes (1-hour bars for the five pairs, 30-minute bars for gold), the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the timeframe (on 1-hour bars, 120 × 1 hour = 120 hours; on gold's 30-minute bars, 120 × 30 minutes = 60 hours), the same as the app's chart's on that timeframe. ", "100%, sending the moment it is reached during the bar (not waiting for the close), the timeframe (1-hour bars for the five pairs and gold), the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 1-hour chart (120 × 1 hour = 120 hours), the same as the app's 1-hour chart's pane. "],
    ],
  },
  12: {
    ja: [
      ["金曜 21:00 UTC（日本時間 土曜 6:00）以後、日曜 22:00 UTC（日本時間 月曜 7:00）より前に確定する足は判定しないので、週末の前の最後の足は判定されません（GMO の足では、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）。", "金曜 21:00 UTC（日本時間 土曜 6:00）から日曜 22:00 UTC（日本時間 月曜 7:00）までは、判定しません。週末の前の最後の足（GMO の足では、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）は、足の途中（金曜 21:00 UTC より前）には判定しますが、確定の後の読み込みはしないので、最後の読み込みの後に届いた動きでは送りません。5ペアの週の最初の足（日曜 22:00 UTC に始まる1時間足）は、その前に確定した足が金曜の最後の足なので、その足までの確定した足で判定の元を作り、足の途中から判定します（判定の元は、日曜 22:00 UTC の読み込みで作ります。その読み込みと3分後・5分後の読み込みがどれもできなかった時は、6分・16分・26分・36分・46分・56分の確認で読み直して作ります。データベースから読む量を抑えるため、読み直す時刻を決めています）。ほかの時間に、確定の後の読み込みがどれもできなかった足の次の足も、同じように読み直して、判定の元を作ります（どれもコードから数えたもので、本番ではまだ見ていません）。"],
    ],
    en: [
      ["The time over the weekend when nothing is judged is drawn wide: a bar that closes at or after Friday 21:00 UTC (Saturday 6:00 Japan time) and before Sunday 22:00 UTC (Monday 7:00 Japan time) is not judged, so the last bar before the weekend is not judged either (on GMO's bars: on the 1-hour chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted).", "The time over the weekend when nothing is judged is drawn wide: nothing is judged from Friday 21:00 UTC (Saturday 6:00 Japan time) to Sunday 22:00 UTC (Monday 7:00 Japan time). The last bar before the weekend (on GMO's bars: on the 1-hour chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted) is judged while it forms (before 21:00 UTC on Friday), but there is no read after its close, so a move after the last read is not sent. The five pairs' first bar of the week (the 1-hour bar that opens at 22:00 UTC on Sunday) is judged while it forms too: the bar closed before it is Friday's last bar, so what it is judged against is made from the closed bars up to that one (at the read at 22:00 UTC on Sunday; when that read and the reads 3 and 5 minutes after all fail, by a read again at the checks 6, 16, 26, 36, 46 and 56 minutes after the hour, the times fixed to keep the reads from the database down). The bar after one whose reads after the close all failed, at any other time, is made ready the same way, by a read again at those times (all counted from the code; not yet seen in production)."],
    ],
  },
  13: {
    ja: [
      ["金曜の引け後の1本と、日曜の市場が開く前の数時間の足（日曜 22:00 UTC より前に確定するもの）は、判定はしませんが、MACD の計算と、新しい120本には入ります。これは、保存された1時間足（2026年8月16日〜10月12日、米国の夏時間）で見たことで、金の30分足では見ていません。冬時間（11月1日から）の足と、祝日の足の動きは、まだ見ていません（祝日だけの決まりもありません）。毎日の休みの頭に確定する足（米国の夏時間は 21:00 UTC、日本時間 6:00）のメールは、休みの間に届きます。", "Swissquote の価格を記録していない間（毎日の休みなど）の足は、足の途中では判定せず、確定の後の読み込みで、Twelve Data の足で判定します。金曜の引け後の1本と、日曜の市場が開く前の数時間の足（日曜 22:00 UTC より前に確定するもの）は、判定はしませんが、MACD の計算と、新しい120本には入ります。これは、保存された1時間足（2026年8月16日〜10月12日、米国の夏時間）で見たことです。冬時間（11月1日から）の足と、祝日の足の動きは、まだ見ていません（祝日だけの決まりもありません）。毎日の休みの頭に確定する足（米国の夏時間は 21:00 UTC、日本時間 6:00）は、足の途中で届いた時はその時に送りますが、確定の後の読み込みで送る時は、そのメールは休みの間に届きます。"],
    ],
    en: [
      ["The bar after Friday's close and the bars of the hours before Sunday's open (those that close before 22:00 UTC on Sunday) are not judged, but they count in MACD and in the newest 120 bars. This is what the stored 1-hour bars of 16 August to 12 October 2026 (US summer time) show (gold's 30-minute bars have not been looked at); winter-time bars (from 1 November) and the bars of holidays have not been looked at yet (there is no rule for holidays either). The email for a bar that closes at the start of the daily break (21:00 UTC, 6:00 Japan time, in US summer time) arrives during the break; whether an order goes through during the break has not been checked.", "A bar during which Swissquote's prices are not recorded (the daily break and the like) is not judged while it forms; it is judged at a read after its close, on Twelve Data's bar. The bar after Friday's close and the bars of the hours before Sunday's open (those that close before 22:00 UTC on Sunday) are not judged, but they count in MACD and in the newest 120 bars. This is what the stored 1-hour bars of 16 August to 12 October 2026 (US summer time) show; winter-time bars (from 1 November) and the bars of holidays have not been looked at yet (there is no rule for holidays either). For a bar that closes at the start of the daily break (21:00 UTC, 6:00 Japan time, in US summer time), an email for a line that got there during the bar is sent then, but one sent at a read after its close arrives during the break; whether an order goes through during the break has not been checked."],
    ],
  },
};
const V55_STOCK_NOTES: Record<number, Record<"ja" | "en", readonly Swap[]>> = {
  0: {
    ja: [
      ["1時間足に変えた後の100%の決まりも測っていません）。", "1時間足に変えた後の100%の決まりも測っていません）。日本株・米国株とも、2026年12月21日〈現地の日付〉の取引の足から、足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（それより前の足は、足の確定で判定していました。この形は測っていません）。"],
    ],
    en: [
      ["Every stock is judged on 1-hour bars from 11 December 2026 UTC (before that each stock was on a chart of its own: 5-minute, 15-minute, 30-minute or 1-hour bars); the 100% rule on 1-hour bars has not been measured either.", "Every stock is judged on 1-hour bars from 11 December 2026 UTC (before that each stock was on a chart of its own: 5-minute, 15-minute, 30-minute or 1-hour bars); the 100% rule on 1-hour bars has not been measured either. On Japanese and US stocks alike, from the bars of the sessions of 21 December 2026 (local date), the email is sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the bar to close (bars before those were judged at their close; this has not been measured)."],
    ],
  },
  1: {
    ja: [
      ["決まりは FX の「MACD の逆張り」と同じで、見るのは1時間足の確定ごとです（どの銘柄も同じです）。その足で終わる確定足600本から計算した MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で売り、下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で買いです（逆張りの向きです。株の売りは空売りで、メールにもそう書きます）。メールは1つの足で1通だけで、入りの値段はその足の終値です。青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。同じ株・同じ向きに前の合図があっても、次の合図は送ります。届いた時の値段は、メールに書いた終値と違うことがあります（その差は測っていません）。", "決まりは FX の「MACD の逆張り」と同じで、1時間足の途中で見ます（どの銘柄も同じです）。その足の前の確定足599本と、その足（それまでの高値か安値）から計算した MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%に届き、一つ前の足の終わり（確定）では100%に届いていなかった足で売り、下の端の100%に届き、一つ前の足の終わりでは100%に届いていなかった足で買いです（逆張りの向きです。株の売りは空売りで、メールにもそう書きます）。届いたかは、その足のそれまでの高値（下の端は、それまでの安値）をその足の終値とした時の青い線で見ます。その時までの高値と安値で、上と下の両方に同時に届いていた時は、送りません。先に片方に届いて送った後に、もう片方にも届いた時は、2通目は送りません（先のメールはそのままです）。メールは1つの足で1通だけで、入りの値段は見た時の Yahoo の値段（その足のそれまでの終値）です。読み込みと読み込みの間に届いて、そのまま確定した足は、確定の後の読み込みで、確定した足の高値・安値で見て送り、入りの値段はその足の終値です。一つ前の足が100%以上で確定した足では、メールは送りません。一つ前の足が100%より下で確定していれば、その足でまた100%に届いた時に、次のメールを送ります。同じ株・同じ向きに前の合図があっても、次の合図は送ります。届いた時の値段は、メールに書いた値段と違うことがあります（その差は測っていません）。足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。"],
    ],
    en: [
      ["The rule is the same as the currency pairs' MACD fade; a stock is looked at at each 1-hour close (every stock alike). The MACD(12, 26, 9) blue line, computed on the 600 closed bars ending at the bar, is at 100% or more of the top of the newest 120 bars' pane and was below 100% at the close of the bar before: a SELL; at 100% or more of its bottom and below 100% at the close of the bar before: a BUY (the fade side; a SELL on a stock is a short sale, and the email says so). One email a bar, with the bar's close as the price in. No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more. A later signal on the same stock and side is sent too, whatever came before it. The price when it arrives may differ from the close in the email (the difference has not been measured).", "The rule is the same as the currency pairs' MACD fade; a stock is looked at during each 1-hour bar (every stock alike). The MACD(12, 26, 9) blue line, computed on the 599 closed bars before the bar and the bar itself (at its high or low so far), reaches 100% of the top of the newest 120 bars' pane and was below 100% at the close of the bar before: a SELL; reaches 100% of its bottom and was below 100% at the close of the bar before: a BUY (the fade side; a SELL on a stock is a short sale, and the email says so). Whether it has got there is judged on the blue line with the bar's high so far (for the bottom, its low so far) taken as the bar's close. When the bar's high and low so far reach both the top and the bottom at once, nothing is sent; if one side was reached and sent first, nothing more is sent when the other is reached later (the first email stands). One email a bar, with Yahoo's price when it was seen (the bar's close so far) as the price in. When the line gets there between two reads and the bar then closes, it is sent at a read after the close, going by the closed bar's high and low, with the bar's close as the price in. No email on a bar whose bar before closed at 100% or more; when the bar before closed below 100%, the next email comes when the line reaches 100% again in that bar. A later signal on the same stock and side is sent too, whatever came before it. The price when it arrives may differ from the price in the email (the difference has not been measured). When the bar closes, the blue line may no longer be at the edge (how often has not been measured)."],
    ],
  },
  2: {
    ja: [
      ["足が確定してから送ります。米国株はニューヨークの 10:30・11:30・12:30・13:30・14:30・15:30・16:00 に足が確定し（15:30 の足は 16:00 までです）、日本株は東京の 10:00・11:00・11:30・13:00・14:00・15:00・15:30 に足が確定し（11:00 の足は昼休みの 11:30 まで、12:00 と書かれた足は 12:30〜13:00、15:00 の足は大引けの 15:30 までです）、Yahoo の最後の約定の時刻がそれを過ぎたら判定します。確定から45分を過ぎた足は送りません。東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、日本株のメールは足が確定してから15分ほど後に判定して送ります（前に1時間足で判定していた 2026-11-06 に、確定の約15分後に判定していました。今の作りでは、まだ見ていません）。", "取引時間の間（日本株は東京の 9:00〜11:30 と 12:30〜15:30、米国株はニューヨークの 9:30〜16:00）と、それぞれが終わってから30分の間、毎分 Yahoo を読んで、作られている途中の足を見ます（1つの株は50秒に1回まで。株が多い時は、読むのが次の分になることがあります）。米国株はニューヨークの 10:30・11:30・12:30・13:30・14:30・15:30・16:00 に足が確定し（15:30 の足は 16:00 までです）、日本株は東京の 10:00・11:00・11:30・13:00・14:00・15:00・15:30 に足が確定します（11:00 の足は昼休みの 11:30 まで、12:00 と書かれた足は 12:30〜13:00、15:00 の足は大引けの 15:30 までです）。Yahoo の最後の約定の時刻がその足の中にある間を、作られている途中の足として見ます。読み込みと読み込みの間に届いて、そのまま確定した足は、確定の後の読み込みで送ります。確定から45分を過ぎた足は、確定の後の読み込みでは送りません。東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、日本株のメールは、値段が動いてから15分ほど後に送ります（今の作りでは、まだ見ていません）。"],
      ["受信箱に届くまでの時間は確かめていません。", "受信箱に届くまでの時間は確かめていません。株を毎分読むので、Yahoo を読む回数は前より多くなります（平日に1つの株で、多くて日本株は約390回、米国株は約420回。コードから数えたもので、読み込みにかかる時間は測っていません）。"],
    ],
    en: [
      ["Mailed once the bar has closed: US bars close at 10:30, 11:30, 12:30, 13:30, 14:30, 15:30 and 16:00 New York time (the 15:30 bar ending at 16:00), Japanese ones at 10:00, 11:00, 11:30, 13:00, 14:00, 15:00 and 15:30 Tokyo time (the 11:00 bar ends at the lunch break, 11:30, the bar stamped 12:00 runs from 12:30 to 13:00, and the 15:00 bar ends at the closing auction, 15:30); a bar is judged once Yahoo's last trade is past its close. A bar that closed more than 45 minutes ago is not mailed. Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so Japanese stocks' emails are judged and sent some 15 minutes after the bar closed (on 2026-11-06, when stocks were judged on 1-hour bars before, they were judged some 15 minutes after the close; not yet seen with the app as it is now); US stocks' were sent a few seconds after the close when they were judged on 1-hour bars before (the two on 2026-11-05; not yet seen with the app as it is now). How long they take to reach the inbox has not been checked.", "Yahoo is read every minute through the session (Japanese stocks 9:00–11:30 and 12:30–15:30 Tokyo time, US stocks 9:30–16:00 New York time) and for 30 minutes after each part of it ends, and the bar forming is looked at (a stock at most once in 50 seconds; with many stocks, a read can fall to the next minute). US bars close at 10:30, 11:30, 12:30, 13:30, 14:30, 15:30 and 16:00 New York time (the 15:30 bar ending at 16:00), Japanese ones at 10:00, 11:00, 11:30, 13:00, 14:00, 15:00 and 15:30 Tokyo time (the 11:00 bar ends at the lunch break, 11:30, the bar stamped 12:00 runs from 12:30 to 13:00, and the 15:00 bar ends at the closing auction, 15:30). A bar is looked at as forming while Yahoo's last trade is inside it. When the line gets there between two reads and the bar then closes, it is sent at a read after the close; a bar that closed more than 45 minutes ago is not sent at a read after the close. Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so Japanese stocks' emails are sent some 15 minutes after the price moved (not yet seen with the app as it is now); US stocks' were sent a few seconds after the close when they were judged on 1-hour bars before (the two on 2026-11-05; not yet seen with the app as it is now). How long they take to reach the inbox has not been checked. As stocks are read every minute, Yahoo is read more often than before (on a weekday, at most about 390 times for a Japanese stock and about 420 for a US stock; counted from the code; how long the reads take has not been measured)."],
    ],
  },
  3: {
    ja: [
      ["100%・足の確定で判定すること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。", "100%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（2026-12-17。測っていません）・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。"],
      ["取引時間の最後の足の終値は、次の取引時間の始まりまで売買できないことがあります（測っていません）。", "取引時間の最後の足を、確定の後の読み込みで送った時は、その値段で次の取引時間の始まりまで売買できないことがあります（測っていません）。日本株は値段が約15分遅れて届くため、取引時間の最後の15分ほどに届いた動きのメールは、取引時間が終わった後に届きます。"],
    ],
    en: [
      ["100%, judging at the bar's close, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. ", "100%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (2026-12-17; not measured), the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. "],
      ["The close of a session's last bar may not be tradable until the next session opens (not measured).", "When a session's last bar is sent at a read after its close, its price may not be tradable until the next session opens (not measured). As Yahoo's Tokyo prices come about 15 minutes late, an email for a move in about the last 15 minutes of a Tokyo session arrives after the session has ended."],
    ],
  },
  5: {
    ja: [
      ["取引所（NYSE）が発表した早く終わる日（2026年12月24日・2027年11月26日・2028年11月24日）は、どの米国株でも 13:00 を1時間足の確定の時刻として読み込み、13:00 の読み込みで判定します。ほかに 13:00 に終わる日があれば、13:00 は1時間足の確定の時刻ではないため、ふつうは 13:30 の読み込みで、確定の約30分後に判定します。確定から45分以内なので、メールは送ります（どちらもコードから数えたもので、本物の早く終わる日では、まだ見ていません）。", "取引所（NYSE）が発表した早く終わる日（2026年12月24日・2027年11月26日・2028年11月24日）は、どの米国株でも、13:00 までを取引時間として毎分読み、13:00 を最後の足の確定の時刻として、その30分後まで確定の後の読み込みをします。ほかに 13:00 に終わる日があれば、いつもの日と同じく 16:00 まで（とその30分後まで）読みます。その日の最後の足（12:30〜13:00）が、確定の後の読み込みで判定されるかは、確かめていません（どちらもコードから数えたもので、本物の早く終わる日では、まだ見ていません）。"],
    ],
    en: [
      ["On the early closes the exchange (NYSE) has announced (24 December 2026, 26 November 2027 and 24 November 2028), 13:00 is read as a 1-hour close for every US stock, and the bar is judged at the 13:00 read. On any other day that ends at 13:00, 13:00 is not a 1-hour close, so it is usually judged at the 13:30 read, some 30 minutes after its close; that is within 45 minutes, so it is mailed (both counted from the code; not yet seen on a real half day).", "On the early closes the exchange (NYSE) has announced (24 December 2026, 26 November 2027 and 24 November 2028), every US stock is read each minute through the session to 13:00, 13:00 is taken as the last bar's close, and the reads after the close go on for 30 minutes after it. On any other day that ends at 13:00, the stock is read as on any day, to 16:00 (and 30 minutes after); whether that day's last bar (12:30–13:00) is judged at a read after its close has not been checked (both counted from the code; not yet seen on a real half day)."],
    ],
  },
};
// v55: [7] and [8], the two measured paragraphs, as v54's measured module built them (FADE_MEASURED_NOTES is v55's now:
// the module's sentences on the rule were rewritten for sending during the bar): the screen's [7] and [8] (the module's,
// "4.1's allowed sentences" holds it) with V55's swaps put back. The describes holding v54's texts compare with these
const FADE_MEASURED_NOTES_V54 = {
  "15min": { ja: back43(FADE_MEASURED_NOTES["15min"].ja, V55_MACDX_NOTES[7].ja), en: back43(FADE_MEASURED_NOTES["15min"].en, V55_MACDX_NOTES[7].en) },
  "1h": { ja: back43(FADE_MEASURED_NOTES["1h"].ja, V55_MACDX_NOTES[8].ja), en: back43(FADE_MEASURED_NOTES["1h"].en, V55_MACDX_NOTES[8].en) },
} as const;
// (the no-take-profit sentence, as every version's screen writes it: the describes below hold it as NO_TP_JA)
const NO_TP_JA_V55 = "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。";
// v55: the screen's texts with V55's swaps put back: v54's texts, word for word
const view54 = (d: typeof jaNow, lang: "ja" | "en"): typeof jaNow => {
  const faqs = d.lp.faqs.map((f: { q: string; a: string }) => (V55_FAQ[lang][f.q] ? { ...f, a: back43(f.a, V55_FAQ[lang][f.q]) } : f));
  expect(faqs.filter((f, k) => f !== d.lp.faqs[k]), lang).toHaveLength(3);
  return {
    ...d,
    lp: { ...d.lp, faqs },
    alerts: {
      ...d.alerts,
      intro: (email: string) => back43(d.alerts.intro(email), V55_TEXT.intro[lang]),
      indicatorIntro: {
        ...d.alerts.indicatorIntro,
        macdx: back43(d.alerts.indicatorIntro.macdx, V55_TEXT.macdx[lang]),
        stockmacd: back43(d.alerts.indicatorIntro.stockmacd, V55_TEXT.stockmacd[lang]),
      },
      macdxNotes: d.alerts.macdxNotes.map((t, k) => (V55_MACDX_NOTES[k] ? back43(t, V55_MACDX_NOTES[k][lang]) : t)),
      stockmacdNotes: d.alerts.stockmacdNotes.map((t, k) => (V55_STOCK_NOTES[k] ? back43(t, V55_STOCK_NOTES[k][lang]) : t)),
    },
  } as typeof jaNow;
};

// v54: the screen's texts with V54's swaps put back and [0] v53's: v53's texts, word for word (none of V54's v54 words
// left in them; the test "v54: none of v54's words" holds it). V54_FAQ and V54_NOTES name the text each swap is in
const V54_FAQ: Record<"ja" | "en", Record<string, "timing" | "pairs" | "other">> = {
  ja: { "他のツールと何が違いますか？": "other", "どの通貨ペアに対応していますか？": "pairs", "メールはいつ届きますか？": "timing" },
  en: { "How is it different from other tools?": "other", "Which currency pairs are covered?": "pairs", "When do the emails arrive?": "timing" },
};
const V54_NOTES: Record<number, "notes1" | "notes2" | "notes11" | "notes13"> = { 1: "notes1", 2: "notes2", 11: "notes11", 13: "notes13" };
// (v55: from the screen's texts, v55's words put back first, view54)
const view53 = (now: typeof jaNow, lang: "ja" | "en"): typeof jaNow => {
  const d = view54(now, lang);
  expect(d.alerts.macdxNotes[0], lang).toBe(V54_NOTE0[lang]);
  const faqs = d.lp.faqs.map((f: { q: string; a: string }) => (V54_FAQ[lang][f.q] ? { ...f, a: back43(f.a, V54[V54_FAQ[lang][f.q]][lang]) } : f));
  expect(faqs.filter((f, k) => f !== d.lp.faqs[k]), lang).toHaveLength(3);
  return {
    ...d,
    lp: { ...d.lp, faqs },
    alerts: {
      ...d.alerts,
      intro: (email: string) => back43(d.alerts.intro(email), V54.timing[lang]),
      indicatorIntro: { ...d.alerts.indicatorIntro, macdx: back43(d.alerts.indicatorIntro.macdx, V54.intro[lang]) },
      macdxNotes: d.alerts.macdxNotes.map((t, k) => (k === 0 ? V53_NOTE0[lang] : V54_NOTES[k] ? back43(t, V54[V54_NOTES[k]][lang]) : t)),
    },
  } as typeof jaNow;
};

// v53: the screen's texts with [0] put back to v51's and the shares' texts (V53S) put back to v51's: v51's texts, which
// the describes at the end go on holding to the spec files (through view48). Every other text on the fade is v51's as
// it is (none of V52's words is on the screen)
// 2026-12-25 (docs §8.172): the share chart's note says that nothing has been
// shown to win on shares, and names what was counted on their past prices
const DEV25_NOTE: Record<"ja" | "en", Swap> = {
  ja: [
    "サインの印とインジケーターは表示しますが、株で成績を確かめたものはありません。",
    "サインの印とインジケーターは表示しますが、株で勝てると確かめたものはありません（過去の値動きで数えたものには、東証の株の日足の「25日平均−20%の線と合図」と、株12銘柄の1時間足の「トレンドライン①②と④（自動）」の抜けがあります）。",
  ],
  en: [
    "Signal marks and indicators are drawn, but none has been tested on stocks.",
    "Signal marks and indicators are drawn, but none has been shown to win on stocks (counted on past prices: \"25-day average −20%: line and signals\" on Tokyo shares' daily charts, and the breaks of \"Trend lines ① ② and ④ (automatic)\" on 12 stocks' 1-hour charts).",
  ],
};
// 2026-12-29 (docs §8.176): and that a Tokyo share's bar is over once its late
// prices are in
const TOKYO_NOTE: Record<"ja" | "en", Swap> = {
  ja: ["（2026-11-06 に測りました）。サインの印と", "（2026-11-06 に測りました）。そのため日本株の1時間足までの足は、足の時間が終わり、最後の値段も届いてから確定します（ふつうは足の時間が終わって約16分後、そのあと売買がなければ約35分〜1時間20分後です。11:30 と 15:30 のあとも、約15分は動きます）。サインの印と"],
  en: [
    "(measured on 2026-11-06). Signal marks",
    "(measured on 2026-11-06). So a Japanese stock's bar, up to the 1-hour one, closes here once its time is up and its last price is in (mostly about 16 minutes after its time is up, or 35 to 80 minutes where nothing is traded after it; and it goes on moving for about 15 minutes after 11:30 and 15:30). Signal marks",
  ],
};
// 2026-12-29 (docs §8.176): a Tokyo share's bars do move a while after 11:30 and 15:30, on
// the prices still on their way: only what is traded outside the session is not read
const HOURS_NOTE: Record<"ja" | "en", Swap> = {
  ja: ["）の外は動きません（時間外取引は読みません）。時間足は", "）の外の取引（時間外取引）は読みません。時間足は"],
  en: [
    "Outside the regular session (New York 9:30-16:00 for US stocks, Tokyo 9:00-11:30 and 12:30-15:30 for Japanese ones) it does not move (no pre- or after-market).",
    "Trades outside the regular session (New York 9:30-16:00 for US stocks, Tokyo 9:00-11:30 and 12:30-15:30 for Japanese ones) are not read (no pre- or after-market).",
  ],
};
// 2026-12-29 (docs §8.177): and that its weeks and months are made of its days
const SPANS_NOTE: Record<"ja" | "en", Swap> = {
  ja: ["1時間足、日足、週足、月足）だけで、1分足は", "1時間足、日足）と、日足をまとめた週足・月足だけで、1分足は"],
  en: ["1 hour, daily, weekly, monthly), the 1-minute bars", "1 hour, daily) and weeks and months made of its days, the 1-minute bars"],
};
// 2027-01-01 (docs §8.179): and that a New York share's last bar of the day waits for the
// closing price
const CLOSING_NOTE: Record<"ja" | "en", Swap> = {
  ja: ["約15分は動きます）。サインの印と", "約15分は動きます）。米国株の30分足までの足のうち1日の最後のものは、引けの値段が届いてから確定し、サインの印もそのときに付きます（引けの約1分後〜21分後。Yahoo が答えない間は、答えが来てから）。サインの印と"],
  en: [
    "after 11:30 and 15:30). Signal marks",
    "after 11:30 and 15:30). A US stock's last bar of the day, up to the 30-minute one, closes here once the day's closing price is in, and its signal marks come then (about 1 to 21 minutes after the close; while Yahoo does not answer, once it does). Signal marks",
  ],
};
const V53S_NOTES: Record<number, "notes0" | "notes1" | "notes2" | "notes3" | "notes5"> = { 0: "notes0", 1: "notes1", 2: "notes2", 3: "notes3", 5: "notes5" };
// (v54: from the screen's texts, v54's words put back first, view53)
const view51 = (now: typeof jaNow, lang: "ja" | "en"): typeof jaNow => {
  const d = view53(now, lang);
  expect(d.alerts.macdxNotes[0], lang).toBe(V53_NOTE0[lang]);
  const q = lang === "ja" ? "メールはいつ届きますか？" : "When do the emails arrive?";
  const faqs = d.lp.faqs.map((f: { q: string; a: string }) => (f.q === q ? { ...f, a: back43(f.a, [V53S.faqTiming[lang]]) } : f));
  expect(faqs.filter((f, k) => f !== d.lp.faqs[k]), lang).toHaveLength(1);
  return {
    ...d,
    lp: { ...d.lp, faqs },
    live: { ...d.live, stockNote: back43(d.live.stockNote, [CLOSING_NOTE[lang], HOURS_NOTE[lang], SPANS_NOTE[lang], TOKYO_NOTE[lang], DEV25_NOTE[lang], V53S.stockNote[lang]]) },
    alerts: {
      ...d.alerts,
      macdxNotes: d.alerts.macdxNotes.map((t, k) => (k === 0 ? V51_NOTE0[lang] : t)),
      indicatorIntro: { ...d.alerts.indicatorIntro, stockmacd: back43(d.alerts.indicatorIntro.stockmacd, [V53S.intro[lang]]) },
      stockmacdNotes: d.alerts.stockmacdNotes.map((t, k) => (V53S_NOTES[k] ? back43(t, [V53S[V53S_NOTES[k]][lang]]) : t)),
    },
  } as typeof jaNow;
};

// v43's pin of the charts (v41's perPairLeft, for v43's map): a text that names the fade's chart names the five
// pairs' 5-minute chart and gold's 1-hour chart, never a pair on 15-minute or 1-hour bars as its chart now. Once the
// measured runs named together, the 5-minute pane's hours, the not-measured clauses, the 5-minute bars not counted and
// [0]'s last sentence (the charts before the move) are taken out, no 「15分足」 / "15-minute" is left, every 「5分足」 /
// "5-minute" (not the end of 「15分足」 / "15-minute") stands beside the five pairs (or 「5ペア」 / "the five pairs")
// and not gold, and every 「1時間足」 / "1-hour" beside gold and none of the five. Beside: as v41's perPairLeft read it:
// in ja, the names between the bar word and the 「。」, 「、」 or bar word before it (ja names the instrument first); in en,
// the names between the bar word and the next ".", ";", "(", ")" or bar word, or, where there are none, between it and
// the ".", ";", "," or "(" before it.
// Gives what does not hold (empty when every one does)
// v46 (the owner, 2026-11-30: 「ユーロ円は15分足」): 「5分足」 / "5-minute" beside the four pairs (or 「4ペア」 / "four
// pairs"), 「15分足」 / "15-minute" beside EUR/JPY (and none of the others), 「1時間足」 / "1-hour" beside gold. v48 (the
// owner, 2026-12-02: 「金は30分足で判断して」): 「30分足」 / "30-minute" beside gold (and none of the five), and no
// 「1時間足」 / "1-hour" left at all; note [1]'s two v48 sides (V48.notes1: gold's 30-minute bars Twelve Data's own
// series, the chart's made of 15-minute bars, and the server's kept 30-minute bars) and note [13]'s (V48.notes13: the
// quiet bars seen on the 1-hour bars, not on the 30-minute ones), held word for word there, are taken out too. v50 (the
// owner, 2026-12-07: 「金の判断して1時間足にして」): 「1時間足」 / "1-hour" beside gold again, and no 「30分足」 /
// "30-minute" left at all; [0]'s history (V50_NOTE0_HISTORY, v48's 30-minute gold in the past) and its last sentence
// (V50_NOTE0_ADD) are taken out (v48's note [1] and [13] sides are no longer in the texts)
const PAIR_5 = { ja: /(?<!豪)ドル\/円|豪ドル\/ドル|豪ドル\/円|ユーロ\/ドル|4ペア/g, en: /USD\/JPY|AUD\/USD|AUD\/JPY|EUR\/USD|four pairs/g };
const PAIR_15 = { ja: /ユーロ\/円/g, en: /EUR\/JPY/g };
const GOLD_ONLY = { ja: /金(?!曜)|XAU\/USD/g, en: /gold|XAU\/USD/g };
const V43_OUT = {
  ja: ["15分足と1時間足", "（5分足では120本 × 5分 = 10時間、15分足では120本 × 15分 = 30時間）", "4ペアのメールを判定する5分足では測っていません", "ほかの週の5分足は数えていません", V50_NOTE0_HISTORY.ja, V50_NOTE0_ADD.ja, back49(V50_NOTE0_ADD.ja, "ja")],
  en: ["on 15-minute and on 1-hour bars", "(on 5-minute bars, 120 × 5 minutes = 10 hours; on 15-minute bars, 120 × 15 minutes = 30 hours)", "not on the 5-minute bars four pairs' emails are judged on", "the 5-minute bars of other weeks have not been counted", V50_NOTE0_HISTORY.en, V50_NOTE0_ADD.en, back49(V50_NOTE0_ADD.en, "en")],
};
const chartWordsLeft = (text: string, lang: "ja" | "en"): string[] => {
  const t = V43_OUT[lang].reduce((x, k) => x.split(k).join(""), text);
  const occ = [...t.matchAll(/15分足|(?<!1)5分足|30分足|1時間足|15-minute|(?<!1)5-minute|30-minute|1-hour/g)].map((m) => ({ at: m.index!, end: m.index! + m[0].length, word: m[0] }));
  const has = (re: RegExp, x: string) => (x.match(re) ?? []).length > 0;
  const left: string[] = [];
  occ.forEach((o, j) => {
    const before = (stops: string) => {
      const lo = Math.max(...[...stops].map((c) => t.lastIndexOf(c, o.at - 1)), j ? occ[j - 1].end - 1 : -1);
      return t.slice(lo + 1, o.at);
    };
    let span = "";
    if (lang === "ja") span = before("。、");
    else {
      const ends = [...".;()"].map((c) => t.indexOf(c, o.end)).filter((x) => x >= 0);
      span = t.slice(o.end, Math.min(...ends, j + 1 < occ.length ? occ[j + 1].at : t.length));
      if (!has(PAIR_5.en, span) && !has(PAIR_15.en, span) && !has(GOLD_ONLY.en, span)) span = before(".;,(");
    }
    const kinds = { five: PAIR_5[lang], fifteen: PAIR_15[lang], gold: GOLD_ONLY[lang] };
    // v48: no chart was the 1-hour one. v50: gold's is again, and none is the 30-minute one
    if (o.word === "30分足" || o.word === "30-minute") {
      left.push(`${o.word} beside 「${span}」`);
      return;
    }
    const mine = o.word === "15分足" || o.word === "15-minute" ? "fifteen" : o.word === "5分足" || o.word === "5-minute" ? "five" : "gold";
    const own = has(kinds[mine], span);
    const other = (Object.keys(kinds) as Array<keyof typeof kinds>).some((k) => k !== mine && has(kinds[k], span));
    if (!own || other) left.push(`${o.word} beside 「${span}」`);
  });
  return left;
};
// v51 (the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」): every chart of the fade is the 1-hour one, the
// five pairs' and gold's alike, so the pin for v51's map needs no "beside": once the passages that name the measured
// runs together (「15分足と1時間足」 / "on 15-minute and on 1-hour bars") and [0]'s sentences on the charts before v51
// (V51_NOTE0_HISTORY: the move to 5-minute bars, EUR/JPY's 15-minute days, gold's 30-minute days; V51_NOTE0_ADD, the
// four pairs' 5-minute bars before 2026-12-08; with 「96%」 / "96%" too, for the texts with v48's words put back) are
// taken out, no 「5分足」, 「15分足」 or 「30分足」 / "5-minute", "15-minute" or "30-minute" is left: no pair and no
// gold is named on a chart other than the 1-hour one. Gives what is left (empty when nothing is). chartWordsLeft, above,
// stays v43 to v50's pin (the describe at the end runs it on v50's texts, V51's swaps put back)
const V51_OUT = {
  ja: ["15分足と1時間足", V51_NOTE0_HISTORY.ja, V51_NOTE0_ADD.ja, back49(V51_NOTE0_ADD.ja, "ja")],
  en: ["on 15-minute and on 1-hour bars", V51_NOTE0_HISTORY.en, V51_NOTE0_ADD.en, back49(V51_NOTE0_ADD.en, "en")],
};
const chartWordsLeft51 = (text: string, lang: "ja" | "en"): string[] => {
  const t = V51_OUT[lang].reduce((x, k) => x.split(k).join(""), text);
  const other = lang === "ja" ? /(?<!1)5分足|15分足|30分足/g : /(?<!1)5-minute|15-minute|30-minute/g;
  return [...t.matchAll(other)].map((m) => `${m[0]} in 「${t.slice(Math.max(0, m.index! - 40), m.index! + m[0].length + 10)}」`);
};
// v53 (the owner, 2026-12-11: 「金の15分足取り消して」): v51's pin again, every chart of the fade the 1-hour one, with
// [0]'s v53 sentence (V53_NOTE0_ADD, gold's 15-minute days of v52 in the past) taken out too
const V53_OUT = { ja: [...V51_OUT.ja, V53_NOTE0_ADD.ja], en: [...V51_OUT.en, V53_NOTE0_ADD.en] };
const chartWordsLeft53 = (text: string, lang: "ja" | "en"): string[] => chartWordsLeft51(V53_OUT[lang].reduce((x, k) => x.split(k).join(""), text), lang);
// v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」): gold on its 15-minute chart too, the five pairs and
// gold on the 1-hour one. Once V51_OUT's passages are taken out (as chartWordsLeft51 does), no 「5分足」 or 「30分足」 /
// "5-minute" or "30-minute" is left, and every 「15分足」 / "15-minute" is gold's: in ja, the instrument named last before
// it (a pair, 「5ペア」 / 「4ペア」, or gold, 「金」 but not 「金曜」, or XAU/USD) is gold (ja names the instrument
// first), and no pair is named in its clause (back to the 「。」, 「、」, 「（」 or bar word before it: a list of the
// pairs and gold before one bar word puts the pairs on it too); in en, where the bar word is followed by 「bars of」,
// 「chart for」 and the like, the instruments named after it, up to the next ".", ";", "(" or ")", are gold alone,
// and otherwise the instrument named last before it is gold (en names the instrument before or after the bar word).
// Gives what does not hold (empty when every one does).
// chartWordsLeft51, above, stays v51's pin (the describe at the end runs it on v51's texts, V52's swaps put back)
const PAIR_ANY = { ja: /(?<!豪)ドル\/円|豪ドル\/ドル|豪ドル\/円|ユーロ\/ドル|ユーロ\/円|[45]ペア/g, en: /USD\/JPY|AUD\/USD|AUD\/JPY|EUR\/USD|EUR\/JPY|(?:five|four) pairs/gi };
const GOLD_ANY = { ja: /金(?!曜)|XAU\/USD/g, en: /\bgold\b|XAU\/USD/gi };
const chartWordsLeft52 = (text: string, lang: "ja" | "en"): string[] => {
  const t = V51_OUT[lang].reduce((x, k) => x.split(k).join(""), text);
  const at = (i: number, n: number) => `「${t.slice(Math.max(0, i - 40), i + n + 10)}」`;
  const other = lang === "ja" ? /(?<!1)5分足|30分足/g : /(?<!1)5-minute|30-minute/g;
  const left = [...t.matchAll(other)].map((m) => `${m[0]} in ${at(m.index!, m[0].length)}`);
  const names = [
    ...[...t.matchAll(PAIR_ANY[lang])].map((m) => ({ at: m.index!, end: m.index! + m[0].length, gold: false })),
    ...[...t.matchAll(GOLD_ANY[lang])].map((m) => ({ at: m.index!, end: m.index! + m[0].length, gold: true })),
  ].sort((a, b) => a.at - b.at);
  for (const m of t.matchAll(lang === "ja" ? /15分足/g : /15-minute/g)) {
    const from = m.index!;
    const to = from + m[0].length;
    const before = names.filter((n) => n.end <= from).at(-1);
    if (lang === "en" && /^ (bars?|charts?) (of|for) /.test(t.slice(to))) {
      const ends = [...".;()"].map((c) => t.indexOf(c, to)).filter((x) => x >= 0);
      const end = Math.min(...ends, t.length);
      const named = names.filter((n) => n.at >= to && n.end <= end);
      if (named.length === 0 || named.some((n) => !n.gold)) left.push(`${m[0]} of no gold alone in ${at(from, m[0].length)}`);
      continue;
    }
    if (!before || !before.gold) left.push(`${m[0]} beside no gold in ${at(from, m[0].length)}`);
    else if (lang === "ja") {
      const bars = [...t.slice(0, from).matchAll(/1時間足|15分足|(?<!1)5分足|30分足/g)].map((b) => b.index! + b[0].length);
      const lo = Math.max(...[..."。、（"].map((c) => t.lastIndexOf(c, from - 1) + 1), bars.at(-1) ?? 0);
      if ((t.slice(lo, from).match(PAIR_ANY.ja) ?? []).length > 0) left.push(`${m[0]} beside a pair in ${at(from, m[0].length)}`);
    }
  }
  return left;
};

// v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」): gold on its 30-minute chart only, the five pairs on the
// 1-hour one. Once V51_OUT's passages, [0]'s sentences on gold's days before v54 (V53_NOTE0_ADD, gold's 15-minute
// days; V54_GOLD1H_WAS's v54 side, gold's 1-hour days of 7 to 11 December) and the sentences that name the other bars
// as facts (V54_FACTS: the app's 30-minute gold chart made of 15-minute bars, two to a bar; the quiet bars seen on the
// stored 1-hour bars) are taken out, no 「5分足」 or 「15分足」 / "5-minute" or "15-minute" is left, and every 「30分足」
// / "30-minute" is gold's, as chartWordsLeft52 holds 「15分足」 / "15-minute" to gold (en: also where the bar word is
// followed by 「closes on」 or 「chart only for」, the instruments named after it). 「1時間足」 / "1-hour" are not looked at
// (the five pairs' chart; the test "v54: none of v53's words" holds that gold is not named on it). Gives what does not
// hold (empty when every one does)
const V54_FACTS = {
  ja: ["Twelve Data の15分足2本ずつから", "これは、保存された1時間足（2026年8月16日〜10月12日、米国の夏時間）で見たことで、金の30分足では見ていません。"],
  en: ["Twelve Data's 15-minute bars, two to a bar", "This is what the stored 1-hour bars of 16 August to 12 October 2026 (US summer time) show (gold's 30-minute bars have not been looked at);"],
} as const;
const V54_OUT = { ja: [...V51_OUT.ja, V53_NOTE0_ADD.ja, V54_GOLD1H_WAS.ja[1], ...V54_FACTS.ja], en: [...V51_OUT.en, V53_NOTE0_ADD.en, V54_GOLD1H_WAS.en[1], ...V54_FACTS.en] };
const chartWordsLeft54 = (text: string, lang: "ja" | "en"): string[] => {
  const t = V54_OUT[lang].reduce((x, k) => x.split(k).join(""), text);
  const at = (i: number, n: number) => `「${t.slice(Math.max(0, i - 40), i + n + 10)}」`;
  const other = lang === "ja" ? /(?<!1)5分足|15分足/g : /(?<!1)5-minute|15-minute/g;
  const left = [...t.matchAll(other)].map((m) => `${m[0]} in ${at(m.index!, m[0].length)}`);
  const names = [
    ...[...t.matchAll(PAIR_ANY[lang])].map((m) => ({ at: m.index!, end: m.index! + m[0].length, gold: false })),
    ...[...t.matchAll(GOLD_ANY[lang])].map((m) => ({ at: m.index!, end: m.index! + m[0].length, gold: true })),
  ].sort((a, b) => a.at - b.at);
  for (const m of t.matchAll(lang === "ja" ? /30分足/g : /30-minute/g)) {
    const from = m.index!;
    const to = from + m[0].length;
    const before = names.filter((n) => n.end <= from).at(-1);
    if (lang === "en" && /^ (bars?|charts?|closes?) (only )?(of|for|on) /.test(t.slice(to))) {
      const ends = [...".;()"].map((c) => t.indexOf(c, to)).filter((x) => x >= 0);
      const end = Math.min(...ends, t.length);
      const named = names.filter((n) => n.at >= to && n.end <= end);
      if (named.length === 0 || named.some((n) => !n.gold)) left.push(`${m[0]} of no gold alone in ${at(from, m[0].length)}`);
      continue;
    }
    if (!before || !before.gold) left.push(`${m[0]} beside no gold in ${at(from, m[0].length)}`);
    else if (lang === "ja") {
      const bars = [...t.slice(0, from).matchAll(/1時間足|15分足|(?<!1)5分足|30分足/g)].map((b) => b.index! + b[0].length);
      const lo = Math.max(...[..."。、（"].map((c) => t.lastIndexOf(c, from - 1) + 1), bars.at(-1) ?? 0);
      if ((t.slice(lo, from).match(PAIR_ANY.ja) ?? []).length > 0) left.push(`${m[0]} beside a pair in ${at(from, m[0].length)}`);
    }
  }
  return left;
};

const render = (ui: ReactElement, locale: "ja" | "en" = "ja"): RenderResult =>
  rtlRender(<LocaleProvider initial={locale}>{ui}</LocaleProvider>);

const payload = (over: Record<string, unknown> = {}) => ({
  ok: true,
  allowed: true,
  email_configured: true,
  email: "me@example.com",
  pairs: ["USD/JPY", "EUR/JPY"],
  intervals: ["15min", "1h", "4h", "1day"],
  subscriptions: [{ pair: "USD/JPY", interval: "15min" }],
  alerts: [
    {
      id: "a1",
      kind: "signal",
      pair: "USD/JPY",
      interval: "15min",
      side: "BUY",
      closed_at: "2026-09-25T01:00:00.000Z",
      entry: 149.5,
      stop: 149.42,
      target: 149.62,
      status: "sent",
      skip_reason: null,
      created_at: "2026-09-25T01:02:10.000Z",
    },
    {
      id: "a2",
      kind: "signal",
      pair: "USD/JPY",
      interval: "15min",
      side: "SELL",
      closed_at: "2026-09-24T19:00:00.000Z",
      entry: 149.9,
      stop: 149.98,
      target: 149.78,
      status: "skipped",
      skip_reason: "costly_hours",
      created_at: "2026-09-24T19:02:05.000Z",
    },
    { id: "bad", kind: "signal", status: "sent" },
  ],
  ...over,
});

const settings = (over: Record<string, unknown> = {}): AlertSettings => normalizeAlertSettings(payload(over))!;

beforeEach(() => {
  toast.success.mockReset();
  toast.warning.mockReset();
  toast.error.mockReset();
});

describe("the settings as they arrive", () => {
  it("keep the well-formed rows and drop the rest", () => {
    const s = settings();
    expect(s.alerts.map((r) => r.id)).toEqual(["a1", "a2"]);
    expect(s.alerts[1].skipReason).toBe("costly_hours");
    expect(normalizeAlertSettings({ ok: false })).toBeNull();
    expect(normalizeAlertSettings({ ok: true, allowed: true })).toBeNull();
  });
});

describe("the email-alert card", () => {
  it("shows what is followed and saves a tick in the app's language", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set" ? settings({ subscriptions: [{ pair: "USD/JPY", interval: "15min" }, { pair: "EUR/JPY", interval: "1h" }] }) : settings()
    );
    render(<SignalAlertSettings call={call} />);
    const on = await screen.findByTestId("signal-alert-USD/JPY-15min");
    expect((on as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/me@example\.com/)).toBeTruthy();
    const off = screen.getByTestId("signal-alert-EUR/JPY-1h") as HTMLInputElement;
    expect(off.checked).toBe(false);
    fireEvent.click(off);
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "EUR/JPY", interval: "1h", on: true, rule: "rsi_sar", lang: "ja" }));
    await waitFor(() => expect((screen.getByTestId("signal-alert-EUR/JPY-1h") as HTMLInputElement).checked).toBe(true));
  });

  it("#112: follows the GA-style rule separately, with its own record and what it was measured at", async () => {
    const ga = { rule: "gainz_v2a_050_50_5_atr1_v1" };
    const gaPerf = {
      mine: { n: 0, wins: 0, losses: 0, expired: 0, open: 0, winRate: null, meanR: null, ciR: null, sumR: 0 },
      all: { n: 4, wins: 1, losses: 3, expired: 0, open: 2, winRate: 0.25, meanR: -0.26, ciR: null, sumR: -1.04 },
      costly: { n: 0, wins: 0, losses: 0, expired: 0, open: 0, winRate: null, meanR: null, ciR: null, sumR: 0 },
      byTf: {},
      backtest: { period: "2025-07〜2026-09", n: 10757, winRate: 0.288, meanR: -0.134, breakeven: 1 / 3 },
    };
    const base = {
      mine: gaPerf.mine,
      all: { ...gaPerf.all, n: 7, wins: 3, losses: 4, winRate: 0.43, meanR: 0.1 },
      costly: gaPerf.costly,
      byTf: {},
      backtest: { period: "2025-07〜2026-09", n: 1255, winRate: 0.35, meanR: -0.125, breakeven: 0.4 },
    };
    const withGa = (subs: unknown[]) => settings({
      subscriptions: subs,
      performance: { days: 365, ...base, gainz: gaPerf },
      alerts: [{ id: "g1", kind: "signal", pair: "USD/JPY", interval: "4h", side: "SELL", closed_at: "2026-09-25T04:00:00.000Z", entry: 150, stop: 150.3, target: 149.4, status: "sent", created_at: "2026-09-25T04:02:00.000Z", ...ga }],
    });
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set"
        ? withGa([{ pair: "USD/JPY", interval: "15min", rule: "rsi_sar" }, { pair: "USD/JPY", interval: "4h", rule: "gainz" }])
        : withGa([{ pair: "USD/JPY", interval: "15min", rule: "rsi_sar" }])
    );
    render(<SignalAlertSettings call={call} />);
    await waitFor(() => expect(screen.getByTestId("signal-alerts-grid")).toBeTruthy());
    // RSI + SAR first, as before; its own record
    expect((screen.getByTestId("signal-alert-USD/JPY-15min") as HTMLInputElement).checked).toBe(true);
    expect(screen.getByTestId("signal-alerts-record-all").textContent).toContain("7回");
    expect(screen.getAllByTestId("signal-alert-row")[0].textContent).toContain("（GA型）");
    fireEvent.click(screen.getByTestId("signal-alerts-rule-gainz"));
    // the GA grid: the RSI + SAR tick does not carry over
    expect((screen.getByTestId("signal-alert-gainz-USD/JPY-15min") as HTMLInputElement).checked).toBe(false);
    expect(screen.getByTestId("signal-alerts-gainz-intro").textContent).toContain("GainzAlgo");
    expect(screen.getByTestId("signal-alerts-notes").textContent).toContain("30.1%");
    expect(screen.getByTestId("signal-alerts-record").textContent).toContain("GA型の通知の成績");
    expect(screen.getByTestId("signal-alerts-record-all").textContent).toContain("4回");
    expect(screen.getByTestId("signal-alerts-record").textContent).toContain("33%");
    fireEvent.click(screen.getByTestId("signal-alert-gainz-USD/JPY-4h"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "USD/JPY", interval: "4h", on: true, rule: "gainz", lang: "ja" }));
    await waitFor(() => expect((screen.getByTestId("signal-alert-gainz-USD/JPY-4h") as HTMLInputElement).checked).toBe(true));
    // and back: RSI + SAR's 4h is still unticked
    fireEvent.click(screen.getByTestId("signal-alerts-rule-rsi_sar"));
    expect((screen.getByTestId("signal-alert-USD/JPY-4h") as HTMLInputElement).checked).toBe(false);
  });

  it("without Pro nothing new can be ticked, but a tick can still be removed", async () => {
    render(<SignalAlertSettings call={async () => settings({ allowed: false })} />);
    expect(await screen.findByTestId("signal-alerts-pro-only")).toBeTruthy();
    expect((screen.getByTestId("signal-alert-EUR/JPY-1h") as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByTestId("signal-alert-USD/JPY-15min") as HTMLInputElement).disabled).toBe(false);
    expect((screen.getByTestId("signal-alerts-test") as HTMLButtonElement).disabled).toBe(true);
  });

  it("says plainly when no email can be sent yet", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "test" ? settings({ email_configured: false, test: "not_configured" }) : settings({ email_configured: false })
    );
    render(<SignalAlertSettings call={call} />);
    expect(await screen.findByTestId("signal-alerts-not-configured")).toBeTruthy();
    fireEvent.click(screen.getByTestId("signal-alerts-test"));
    await waitFor(() => expect(toast.warning).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("lists what was sent and what was held back, and why", async () => {
    render(<SignalAlertSettings call={async () => settings()} />);
    const rows = await screen.findAllByTestId("signal-alert-row");
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("09-25 10:00");
    expect(rows[0].textContent).toContain("買い");
    expect(rows[0].textContent).toContain("送信済み");
    expect(rows[0].textContent).toContain("149.500");
    expect(rows[1].textContent).toContain("損失の大きい時間帯");
  });

  it("a test inside the cooldown is refused with the reason", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) => {
      if (body.action === "test") throw new AlertRequestError("test_cooldown");
      return settings();
    });
    render(<SignalAlertSettings call={call} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-test"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("One test email every 5 minutes"));
  });

  it("shows what the alerts did afterwards, and says when there are too few to read anything into", async () => {
    const perf = {
      days: 365,
      mine: { n: 3, wins: 1, losses: 2, expired: 0, open: 1, winRate: 1 / 3, meanR: -0.18, ciR: null, sumR: -0.54 },
      all: { n: 12, wins: 4, losses: 7, expired: 1, open: 3, winRate: 4 / 12, meanR: -0.11, ciR: 0.62, sumR: -1.32 },
      costly: { n: 2, wins: 0, losses: 2, expired: 0, open: 0, winRate: 0, meanR: -1, ciR: null, sumR: -2 },
      byTf: {},
      backtest: { period: "2025-07〜2026-09", n: 1255, winRate: 0.35, meanR: -0.125, breakeven: 0.4 },
    };
    const alerts = [
      { ...payload().alerts[0], status: "sent", event: { outcome: "win", r: 1.4875, bars: 2, exit_at: null } },
      { ...payload().alerts[1], id: "a3", status: "sent", skip_reason: null, event: { outcome: null, r: null, bars: null, exit_at: null } },
    ];
    render(<SignalAlertSettings call={async () => normalizeAlertSettings(payload({ performance: perf, alerts }))!} />);
    const record = await screen.findByTestId("signal-alerts-record");
    expect(record.textContent).toContain("あなたに届いた通知");
    expect(screen.getByTestId("signal-alerts-record-mine").textContent).toContain("3回：勝ち1・負け2・期限切れ0");
    expect(screen.getByTestId("signal-alerts-record-mine").textContent).toContain("決着待ち 1回");
    const all = screen.getByTestId("signal-alerts-record-all").textContent!;
    expect(all).toContain("勝率 33%");
    expect(all).toContain("−0.11R");
    expect(all).toContain("±0.62R");
    expect(record.textContent).toContain("勝率 35%・平均 −0.13R");
    expect(screen.getByTestId("signal-alerts-record-small")).toBeTruthy();
    const results = screen.getAllByTestId("signal-alert-result").map((e) => e.textContent);
    expect(results).toEqual(["勝ち +1.49R", "決着待ち"]);
  });

  it("the warning about small numbers goes once thirty signals have settled", async () => {
    const big = { n: 40, wins: 14, losses: 24, expired: 2, open: 0, winRate: 0.35, meanR: -0.1, ciR: 0.4, sumR: -4 };
    const perf = { days: 365, mine: big, all: big, costly: big, byTf: {}, backtest: null };
    render(<SignalAlertSettings call={async () => normalizeAlertSettings(payload({ performance: perf }))!} />);
    await screen.findByTestId("signal-alerts-record");
    expect(screen.queryByTestId("signal-alerts-record-small")).toBeNull();
  });

  it("a load that fails says so instead of spinning", async () => {
    render(<SignalAlertSettings call={async () => { throw new Error("down"); }} />);
    expect(await screen.findByTestId("signal-alerts-error")).toBeTruthy();
  });
});

// #155: Q-Trend's and ULTRA's alerts, on every pair of the live chart
describe("#155 Q-Trend and ULTRA in the email-alert card", () => {
  const twelve = INDICATOR_PAIRS.filter((p) => indicatorIntervalsFor(p).length < INDICATOR_INTERVALS.length);
  const gmo = INDICATOR_PAIRS.filter((p) => !twelve.includes(p));
  const indicator = {
    rules: ["qtrend", "ultra"],
    pairs: INDICATOR_PAIRS,
    intervals: INDICATOR_INTERVALS,
    limited: Object.fromEntries(twelve.map((p) => [p, indicatorIntervalsFor(p)])),
  };
  const withInd = (over: Record<string, unknown> = {}) => settings({ indicator, ...over });

  it("reads the charts offered, each rule's subscriptions and a STRONG alert as they arrive", () => {
    const s = withInd({
      subscriptions: [{ pair: "USD/JPY", interval: "5min", rule: "qtrend" }, { pair: "HKD/JPY", interval: "1h", rule: "ultra" }],
      alerts: [
        { id: "q1", kind: "signal", rule: "qtrend_200_14_1_v1", strong: true, pair: "USD/JPY", interval: "5min", side: "SELL", closed_at: "2026-09-29T02:50:00.000Z", entry: 157.209, stop: null, target: null, status: "sent", created_at: "2026-09-29T02:51:30.000Z" },
        { id: "u1", kind: "signal", rule: "ultra_rsi14_30_70_sl10_tp5_10_15_v1", pair: "XAU/USD", interval: "1h", side: "BUY", closed_at: "2026-09-29T02:00:00.000Z", entry: 4139.89, stop: 4129.89, target: 4144.89, status: "sent", created_at: "2026-09-29T02:03:00.000Z" },
      ],
    });
    // #175: the yen pairs and gold (#177: and EUR/USD; #178: and AUD/USD;
    // #180: and USD/CAD); 6 of the pairs and gold from Twelve Data
    expect(s.indicator!.pairs).toHaveLength(21);
    expect(twelve).toHaveLength(7);
    expect(s.subscriptions.map((x) => x.rule)).toEqual(["qtrend", "ultra"]);
    expect(s.alerts.map((r) => [r.rule, r.strong])).toEqual([["qtrend", true], ["ultra", false]]);
    expect(indicatorChartOffered(s, "USD/JPY", "5min")).toBe(true);
    expect(indicatorChartOffered(s, "EUR/USD", "5min")).toBe(true);
    expect(indicatorChartOffered(s, "AUD/USD", "5min")).toBe(true);
    expect(indicatorChartOffered(s, "HKD/JPY", "5min")).toBe(false);
    expect(indicatorChartOffered(s, "HKD/JPY", "1h")).toBe(true);
    // a pair taken away (#175) is not offered on any timeframe
    expect(indicatorChartOffered(s, "USD/CHF", "1h")).toBe(false);
    // #180: USD/CAD again, from 1 hour as the others read from Twelve Data
    expect(indicatorChartOffered(s, "USD/CAD", "5min")).toBe(false);
    expect(indicatorChartOffered(s, "USD/CAD", "1h")).toBe(true);
    // #212: gold on 15 minutes too, not on 5
    expect(indicatorChartOffered(s, "XAU/USD", "15min")).toBe(true);
    expect(indicatorChartOffered(s, "XAU/USD", "5min")).toBe(false);
    expect(indicatorChartOffered(s, "HKD/JPY", "15min")).toBe(false);
    expect(indicatorChartOffered(s, "XAU/USD", "1h")).toBe(true);
    // a server that does not send them yet: nothing offered
    expect(indicatorChartOffered(settings(), "USD/JPY", "5min")).toBe(false);
  });

  it("lists every pair on 5 minutes to daily, those read from Twelve Data from 1 hour, and saves a tick as Q-Trend's", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set" ? withInd({ subscriptions: [{ pair: "HKD/JPY", interval: "1h", rule: "qtrend" }] }) : withInd()
    );
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-qtrend"));
    expect(screen.getByTestId("signal-alerts-indicator-intro").textContent).toContain("STRONG");
    const rows = screen.getByTestId("signal-alerts-grid").querySelectorAll("tbody tr");
    // the all-symbols row, then the 21 (#175: 18; #177: and EUR/USD; #178: and AUD/USD; #180: and USD/CAD)
    expect(rows).toHaveLength(22);
    expect(screen.getByTestId("signal-alert-qtrend-USD/JPY-5min")).toBeTruthy();
    expect(screen.getByTestId("signal-alert-qtrend-HKD/JPY-5min-none").textContent).toBe("—");
    expect(screen.queryByTestId("signal-alert-qtrend-USD/CHF-1h")).toBeNull();
    // #180: USD/CAD from 1 hour, as the others read from Twelve Data
    expect(screen.getByTestId("signal-alert-qtrend-USD/CAD-1h")).toBeTruthy();
    expect(screen.getByTestId("signal-alert-qtrend-USD/CAD-5min-none").textContent).toBe("—");
    // #212: gold on 15 minutes too, not on 5
    expect(screen.getByTestId("signal-alert-qtrend-XAU/USD-15min")).toBeTruthy();
    expect(screen.getByTestId("signal-alert-qtrend-XAU/USD-5min-none").textContent).toBe("—");
    expect(screen.getByTestId("signal-alert-qtrend-XAU/USD-5min-none").getAttribute("title")).toContain("金は15分足も");
    fireEvent.click(screen.getByTestId("signal-alert-qtrend-HKD/JPY-1h"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "HKD/JPY", interval: "1h", on: true, rule: "qtrend", lang: "ja" }));
    await waitFor(() => expect((screen.getByTestId("signal-alert-qtrend-HKD/JPY-1h") as HTMLInputElement).checked).toBe(true));
    // ULTRA's is its own
    fireEvent.click(screen.getByTestId("signal-alerts-rule-ultra"));
    expect((screen.getByTestId("signal-alert-ultra-HKD/JPY-1h") as HTMLInputElement).checked).toBe(false);
    // no record is kept of these signals, and their own notes are shown
    expect(screen.queryByTestId("signal-alerts-record")).toBeNull();
    expect(screen.getByTestId("signal-alerts-notes").textContent).toContain("1日100通");
  });

  it("the all-symbols row follows a timeframe on every pair offered at once, and shows how much of it is followed", async () => {
    const all5 = gmo.map((pair) => ({ pair, interval: "5min", rule: "ultra" }));
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set_many"
        ? withInd({ subscriptions: body.on ? all5 : [] })
        : withInd({ subscriptions: [{ pair: "USD/JPY", interval: "5min", rule: "ultra" }] })
    );
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-ultra"));
    const five = screen.getByTestId("signal-alert-ultra-all-5min") as HTMLInputElement;
    // one of 14 followed (#175: 12; #177: and EUR/USD; #178: and AUD/USD): neither ticked nor clear
    expect(five.checked).toBe(false);
    expect(five.indeterminate).toBe(true);
    fireEvent.click(five);
    await waitFor(() => expect(call).toHaveBeenCalledWith(expect.objectContaining({ action: "set_many", rule: "ultra", on: true, lang: "ja" })));
    const sent = call.mock.calls.find((c) => c[0].action === "set_many")![0] as { charts: Array<{ pair: string; interval: string }> };
    // the 14 GMO pairs (#177, #178): the 7 read from Twelve Data (#180) have no 5-minute alerts
    expect(gmo).toHaveLength(14);
    expect(sent.charts.map((c) => c.pair)).toEqual(gmo);
    expect(new Set(sent.charts.map((c) => c.interval))).toEqual(new Set(["5min"]));
    await waitFor(() => expect((screen.getByTestId("signal-alert-ultra-all-5min") as HTMLInputElement).checked).toBe(true));
    expect((screen.getByTestId("signal-alert-ultra-all-5min") as HTMLInputElement).indeterminate).toBe(false);
    // untick: every pair off again
    fireEvent.click(screen.getByTestId("signal-alert-ultra-all-5min"));
    await waitFor(() => expect(call).toHaveBeenCalledWith(expect.objectContaining({ action: "set_many", rule: "ultra", on: false })));
    // the hourly one takes all 21 (#180: USD/CAD among them)
    fireEvent.click(screen.getByTestId("signal-alert-ultra-all-1h"));
    await waitFor(() => expect(call.mock.calls.filter((c) => c[0].action === "set_many")).toHaveLength(3));
    const hourly = call.mock.calls.filter((c) => c[0].action === "set_many")[2][0] as { charts: Array<{ pair: string }> };
    expect(hourly.charts).toHaveLength(21);
    expect(hourly.charts.map((c) => c.pair)).toContain("USD/CAD");
  });

  it("names a STRONG Q-Trend alert in the recent list, with no stop or target to show", async () => {
    const call = vi.fn(async () =>
      withInd({
        alerts: [
          { id: "q1", kind: "signal", rule: "qtrend_200_14_1_v1", strong: true, pair: "USD/JPY", interval: "5min", side: "SELL", closed_at: "2026-09-29T02:50:00.000Z", entry: 157.209, stop: null, target: null, status: "sent", created_at: "2026-09-29T02:51:30.000Z" },
          { id: "u1", kind: "signal", rule: "ultra_rsi14_30_70_sl10_tp5_10_15_v1", pair: "XAU/USD", interval: "1h", side: "BUY", closed_at: "2026-09-29T02:00:00.000Z", entry: 4139.89, stop: 4129.89, target: 4144.89, status: "sent", created_at: "2026-09-29T02:03:00.000Z" },
        ],
      })
    );
    render(<SignalAlertSettings call={call} />);
    const rows = await screen.findAllByTestId("signal-alert-row");
    expect(rows[0].textContent).toContain("USD/JPY 5分 売り・STRONG（Q-Trend）");
    expect(rows[0].textContent).not.toContain("損切り");
    expect(rows[1].textContent).toContain("XAU/USD 1時間 買い（ULTRA）");
    expect(rows[1].textContent).toContain("目安 4139.89 / 損切り 4129.89 / 利確 4144.89");
  });
});

// v41 per pair (research/macdfade15min-prod-spec.md section 5; the function's status line, 3.2 item 6): the MACD fade's
// block holds its two timeframes and, in `limited`, each pair's own. v43: the five pairs on 5 minutes, gold on 1 hour
// (v41 and v42: USD/JPY and AUD/USD on 15 minutes, EUR/JPY, AUD/JPY, EUR/USD and gold on 1 hour). Written out here (and
// pinned below to the function's map)
// (v46, the owner 2026-11-30: 「ユーロ円は15分足」: EUR/JPY on 15 minutes, the other four pairs on 5 minutes)
// (v48, the owner 2026-12-02: 「金は30分足で判断して」: gold on 30 minutes; v50, the owner 2026-12-07: 「金の判断して1時間足
// にして」: gold on 1 hour again)
// v51 (the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」, not measured first): the five pairs on 1 hour too,
// with gold: every pair's own chart is 1 hour, and the fade's one column is 1時間
// v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first): gold on 15 minutes too, its 1 hour
// kept; the five pairs on 1 hour as v51. The fade's columns were 15分 and 1時間: gold a box under each, each of the five
// pairs a box under 1時間 and "—" under 15分.
// v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first): gold's 15
// minutes cancelled; every pair and gold on 1 hour only, the one column 1時間, as v51 (no "—" cell)
// v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first): gold on 30 minutes only, as in v48 and
// v49, the five pairs on 1 hour as v51 to v53. The fade's columns are 30分 and 1時間: gold a box under 30分 and "—"
// under 1時間, each of the five pairs a box under 1時間 and "—" under 30分
// v55 (the owner, 2026-12-17: 「金は1時間足で判断して」, not measured first; with the touch rule, the fade judged during
// the bar): gold's 30 minutes cancelled; every pair and gold on 1 hour only, the one column 1時間, as v51 and v53 (no
// "—" cell). v54's block (gold on 30分, the five pairs on 1時間) is kept as MACDX_LIMITED_V54 and MACDX_COLS_V54: a v54
// server's (the minutes of v55's release, before the function is deployed) is drawn as before (the tests marked "v54's
// block" hold it)
// (MACDX_ON_1H: the six of v51, v53 and v55, all on 1 hour, which the older blocks below are built from)
const MACDX_ON_1H = ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD", "XAU/USD"];
const MACDX_ON_1H_V54 = ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"];
const MACDX_ON_30_V54 = ["XAU/USD"];
const MACDX_LIMITED: Record<string, string[]> = Object.fromEntries(MACDX_ON_1H.map((p) => [p, ["1h"]]));
// the fade's columns (v46: 5分, 15分 and 1時間; v48: 5分, 15分 and 30分; v50: 5分, 15分 and 1時間 again; v51: 1時間 only;
// v52: 15分 and 1時間; v53: 1時間 only again; v54: 30分 and 1時間; v55: 1時間 only again)
const MACDX_COLS = ["1h"];
const MACDX_LIMITED_V54: Record<string, string[]> = Object.fromEntries([...MACDX_ON_1H_V54.map((p) => [p, ["1h"]]), ...MACDX_ON_30_V54.map((p) => [p, ["30min"]])]);
const MACDX_COLS_V54 = ["30min", "1h"];
// v51's block (every pair and gold on 1 hour, one column), kept as v50's is (v53's own is the same: a v53 server's, the
// minutes of v54's release before the function is deployed, is drawn as before)
const MACDX_LIMITED_V51: Record<string, string[]> = Object.fromEntries(MACDX_ON_1H.map((p) => [p, ["1h"]]));
const MACDX_COLS_V51 = ["1h"];
// v52's block (gold on 15分 and 1時間, the five pairs on 1時間), kept as v50's is: a v52 server's (the minutes of v53's
// release, before the function is deployed) is drawn as before (the tests marked "v52's block" hold it)
const MACDX_ON_15_V52 = ["XAU/USD"];
const MACDX_LIMITED_V52: Record<string, string[]> = Object.fromEntries(MACDX_ON_1H.map((p) => [p, MACDX_ON_15_V52.includes(p) ? ["15min", "1h"] : ["1h"]]));
const MACDX_COLS_V52 = ["15min", "1h"];
// v46 to v50's block (v48 and v49: gold on 30 minutes), kept: the app draws whatever block the server sends, and a v50
// server's (the minutes of the release, before the function is deployed) is drawn as before (the tests marked "v50's
// block" hold it, the per-pair "—" cell among them, which v51's own block no longer has)
const MACDX_ON_5_V50 = ["USD/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"];
const MACDX_ON_15_V50 = ["EUR/JPY"];
const MACDX_ON_1H_V50 = ["XAU/USD"];
const MACDX_LIMITED_V50: Record<string, string[]> = Object.fromEntries([
  ...MACDX_ON_5_V50.map((p) => [p, ["5min"]]),
  ...MACDX_ON_15_V50.map((p) => [p, ["15min"]]),
  ...MACDX_ON_1H_V50.map((p) => [p, ["1h"]]),
]);
const MACDX_COLS_V50 = ["5min", "15min", "1h"];
// the "—" cell's title of the fade's grid, section 5's new key, word for word (pinned to the spec below; v41 to v51's).
// v52: 「1つの」 / "the one" dropped, gold being judged on two timeframes (V52.otherChart; kept as the record:
// MACDX_OTHER_CHART_*_V52). v53: v41's again (gold on one timeframe again)
const MACDX_OTHER_CHART_JA = "このペアは、この時間足では判定しません（ペアごとに、オーナーが選んだ1つの時間足だけで判定します）";
const MACDX_OTHER_CHART_EN = "Not judged on this timeframe for this pair (each pair is judged on the one timeframe the owner chose only)";
const MACDX_OTHER_CHART_JA_V52 = "このペアは、この時間足では判定しません（ペアごとに、オーナーが選んだ時間足だけで判定します）";
const MACDX_OTHER_CHART_EN_V52 = "Not judged on this timeframe for this pair (each pair is judged on the timeframes the owner chose only)";

// #275: the MACD peak-and-valley rule, on its own charts (GMO's currency pairs; #324: on 1 hour,
// the owner's levels, from signal-alerts v25 — what the server sends now)
describe("#275 the MACD ride (once the peak-and-valley rule) in the email-alert card", () => {
  const twelve = INDICATOR_PAIRS.filter((p) => indicatorIntervalsFor(p).length < INDICATOR_INTERVALS.length);
  const indicator = {
    rules: ["qtrend", "ultra", "macdx"],
    pairs: INDICATOR_PAIRS,
    intervals: INDICATOR_INTERVALS,
    limited: Object.fromEntries(twelve.map((p) => [p, indicatorIntervalsFor(p)])),
    macdx: { pairs: MACDH_PAIRS, intervals: MACDH_INTERVALS, limited: MACDX_LIMITED },
  };
  const withMacdx = (over: Record<string, unknown> = {}) => settings({ indicator, ...over });
  // v55: v54's block (gold on 30分, the five pairs on 1時間), as a v54 server sends it in the minutes of v55's release
  // before the function is deployed: the tests marked "v54's block" hold the grid the app draws for it
  const withMacdx54 = (over: Record<string, unknown> = {}) =>
    settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V54, limited: MACDX_LIMITED_V54 } }, ...over });
  const chartOf54 = (pair: string) => ({ pair, interval: MACDX_LIMITED_V54[pair][0] });
  const box = (id: string) => screen.getByTestId(id) as HTMLInputElement;
  // each of the five pairs on its own chart: its interval in section 5's map (v52: gold had two, MACDX_LIMITED's list;
  // chartOf is for a pair with one chart only; v53: every pair and gold one again; v54: gold's '30min', the five pairs'
  // '1h'; v55: '1h' for every pair and gold)
  const chartOf = (pair: string) => {
    expect(MACDX_LIMITED[pair], pair).toHaveLength(1);
    return { pair, interval: MACDX_LIMITED[pair][0] };
  };

  it("reads the charts the rule is offered on, each pair on its own timeframes (v41's `limited`; v43: the five pairs on 5 minutes, gold on 1 hour; v48: gold on 30 minutes; v51: the five pairs and gold on 1 hour; v52: gold on 15 minutes too; v53: every pair and gold on 1 hour only again; v54: gold on 30 minutes only, the five pairs on 1 hour; v55: every pair and gold on 1 hour only again), and offers nothing when the server sends none", () => {
    const s = withMacdx({ subscriptions: [{ pair: "USD/JPY", interval: "1h", rule: "macdx" }, { pair: "USD/JPY", interval: "5min", rule: "ultra" }] });
    expect(s.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: MACDX_COLS, limited: MACDX_LIMITED });
    expect(s.subscriptions.map((x) => x.rule)).toEqual(["macdx", "ultra"]);
    // section 5's map is the function's (3.2 items 1 and 6: the status line's `limited` is built from MACDH_INTERVAL_OF;
    // v52: from macdhChartsOf, MACDH_INTERVAL_OF's chart and MACDH_MORE_CHARTS_OF's, gold's two; v53: that map empty,
    // so MACDH_INTERVAL_OF's alone again; v54 and v55: still)
    expect(MACDX_LIMITED).toEqual(Object.fromEntries(MACDH_PAIRS.map((p) => [p, [...macdhChartsOf(p)]])));
    expect(MACDX_LIMITED).toEqual(Object.fromEntries(MACDH_PAIRS.map((p) => [p, [MACDH_INTERVAL_OF[p]]])));
    // (v54: gold's ["30min"])
    expect(MACDX_LIMITED["XAU/USD"]).toEqual(["1h"]);
    expect([...MACDX_ON_1H].sort()).toEqual([...MACDH_PAIRS].sort());
    // v55: the server's column is the one 1時間 (indicators.ts MACDH_INTERVALS, the status call's macdx.intervals; v54:
    // 30分 and 1時間; v53 and v51: the one 1時間; v52: 15分 and 1時間)
    expect([...MACDH_INTERVALS]).toEqual(MACDX_COLS);
    // its own charts (v55): the five pairs and gold (#345, v27) on 1 hour (v43 to v50: the pairs on 5 minutes, v46 to v50:
    // EUR/JPY on 15 minutes; v48, v49 and v54: gold on 30 minutes; v50 to v53: gold on 1 hour; v52: gold on 15 minutes
    // too)
    for (const p of MACDX_ON_1H) {
      expect(indicatorChartOffered(s, p, "1h", "macdx"), p).toBe(true);
      expect(indicatorChartOffered(s, p, "5min", "macdx"), p).toBe(false);
      expect(indicatorChartOffered(s, p, "15min", "macdx"), p).toBe(false);
      expect(indicatorChartOffered(s, p, "30min", "macdx"), p).toBe(false);
    }
    // a v54 server's block (gold on 30 minutes) is read as it is
    const v54 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V54, limited: MACDX_LIMITED_V54 } } });
    expect(v54.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: MACDX_COLS_V54, limited: MACDX_LIMITED_V54 });
    expect(indicatorChartOffered(v54, "XAU/USD", "30min", "macdx")).toBe(true);
    for (const iv of ["5min", "15min", "1h"]) expect(indicatorChartOffered(v54, "XAU/USD", iv, "macdx"), iv).toBe(false);
    for (const p of MACDX_ON_1H_V54) expect(indicatorChartOffered(v54, p, "1h", "macdx"), p).toBe(true);
    // no other timeframe (v41 and v42's 15-minute chart of the pairs among them, v43 to v50's 5-minute chart, v46 to
    // v50's 15-minute chart of EUR/JPY and v48's 30-minute chart), no other pair; each of a pair's own offered
    for (const p of MACDH_PAIRS) {
      for (const iv of ["1min", "5min", "15min", "30min", "1h", "4h", "1day"]) expect(indicatorChartOffered(s, p, iv, "macdx"), `${p} ${iv}`).toBe(MACDX_LIMITED[p].includes(iv));
    }
    for (const p of ["GBP/JPY", "HKD/JPY"]) for (const iv of ["5min", "15min", "30min", "1h"]) expect(indicatorChartOffered(s, p, iv, "macdx"), `${p} ${iv}`).toBe(false);
    // the others' are as they were (the base block's own `limited`; v51 moves the fade only: ULTRA keeps a pair's
    // 5-minute chart)
    expect(indicatorChartOffered(s, "XAU/USD", "15min", "ultra")).toBe(true);
    expect(indicatorChartOffered(s, "USD/JPY", "1h", "ultra")).toBe(true);
    expect(indicatorChartOffered(s, "USD/JPY", "5min", "ultra")).toBe(true);
    expect(indicatorChartOffered(s, "EUR/JPY", "15min", "qtrend")).toBe(true);
    expect(indicatorChartOffered(s, "HKD/JPY", "1h")).toBe(true);
    expect(indicatorChartOffered(s, "HKD/JPY", "5min")).toBe(false);
    // a server that does not send them yet: nothing offered for the rule, the others still are
    const old = settings({ indicator: { ...indicator, macdx: undefined } });
    expect(old.indicator!.macdx).toBeNull();
    expect(indicatorChartOffered(old, "USD/JPY", "1h", "macdx")).toBe(false);
    expect(indicatorChartOffered(old, "USD/JPY", "5min", "macdx")).toBe(false);
    expect(indicatorChartOffered(old, "USD/JPY", "5min", "ultra")).toBe(true);
    // v50's block (the release's minutes, before the function is deployed) is read as before: each pair on its v50 chart
    // only (the four on 5 minutes, EUR/JPY on 15, gold on 1 hour)
    const v50 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V50, limited: MACDX_LIMITED_V50 } } });
    expect(v50.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: MACDX_COLS_V50, limited: MACDX_LIMITED_V50 });
    expect([...MACDX_ON_5_V50, ...MACDX_ON_15_V50, ...MACDX_ON_1H_V50].sort()).toEqual([...MACDH_PAIRS].sort());
    for (const p of MACDH_PAIRS) {
      for (const iv of MACDX_COLS_V50) expect(indicatorChartOffered(v50, p, iv, "macdx"), `${p} ${iv}`).toBe(iv === MACDX_LIMITED_V50[p][0]);
    }
    for (const p of MACDX_ON_5_V50) expect(indicatorChartOffered(v50, p, "5min", "macdx"), p).toBe(true);
    for (const p of MACDX_ON_15_V50) expect(indicatorChartOffered(v50, p, "15min", "macdx"), p).toBe(true);
    for (const p of MACDX_ON_1H_V50) expect(indicatorChartOffered(v50, p, "1h", "macdx"), p).toBe(true);
    // v51's block (the minutes of v52's release, before the function is deployed) likewise: every pair and gold on 1 hour
    // only, gold's 15-minute chart not offered (v53's own block is the same: the minutes of v54's release, before the
    // function is deployed, gold's 30-minute chart not offered)
    const v51 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V51, limited: MACDX_LIMITED_V51 } } });
    expect(v51.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: MACDX_COLS_V51, limited: MACDX_LIMITED_V51 });
    // (v54: not v54's own; v55: v51's again, word for word)
    expect(MACDX_LIMITED_V51).not.toEqual(MACDX_LIMITED_V54);
    expect(MACDX_COLS_V51).not.toEqual(MACDX_COLS_V54);
    expect(MACDX_LIMITED_V51).toEqual(MACDX_LIMITED);
    expect(MACDX_COLS_V51).toEqual(MACDX_COLS);
    for (const p of MACDH_PAIRS) {
      expect(indicatorChartOffered(v51, p, "1h", "macdx"), p).toBe(true);
      expect(indicatorChartOffered(v51, p, "15min", "macdx"), p).toBe(false);
      expect(indicatorChartOffered(v51, p, "30min", "macdx"), p).toBe(false);
    }
    // v52's block (the minutes of v53's release, before the function is deployed) is read as before: gold on 15 minutes
    // and 1 hour, the five pairs on 1 hour
    const v52 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V52, limited: MACDX_LIMITED_V52 } } });
    expect(v52.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: MACDX_COLS_V52, limited: MACDX_LIMITED_V52 });
    for (const p of MACDH_PAIRS) {
      expect(indicatorChartOffered(v52, p, "1h", "macdx"), p).toBe(true);
      expect(indicatorChartOffered(v52, p, "15min", "macdx"), p).toBe(MACDX_ON_15_V52.includes(p));
    }
  });

  // research/macdfade15min-prod-spec.md section 5: "With no `limited` (v40, or any server before the per-pair v41) the
  // app behaves exactly as today, which is why it can go first"
  // (v51: the server's own columns are v40's one 1-hour column again, MACDH_INTERVALS; the cross product over several
  // columns is held on v50's three, MACDX_COLS_V50, as a block with no `limited` and those columns would be drawn)
  it("with no `limited` in the rule's block (v40, or any server before the per-pair v41), offers the cross product, as before", () => {
    const cross = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V50 } } });
    expect(cross.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: MACDX_COLS_V50, limited: {} });
    for (const p of MACDH_PAIRS) for (const iv of MACDX_COLS_V50) expect(indicatorChartOffered(cross, p, iv, "macdx"), `${p} ${iv}`).toBe(true);
    expect(indicatorChartOffered(cross, "USD/JPY", "4h", "macdx")).toBe(false);
    expect(indicatorChartOffered(cross, "USD/JPY", "30min", "macdx")).toBe(false);
    expect(indicatorChartOffered(cross, "GBP/JPY", "1h", "macdx")).toBe(false);
    // v40's own block (the six on 1 hour): every one of them on 1 hour, none on 15 minutes. v51's columns were the same
    // one, so v51's block without its `limited` was v40's
    expect(MACDX_COLS_V51).toEqual(["1h"]);
    for (const block of [{ pairs: MACDH_PAIRS, intervals: ["1h"] }, { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V51 }]) {
      const v40 = settings({ indicator: { ...indicator, macdx: block } });
      expect(v40.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: ["1h"], limited: {} });
      for (const p of MACDH_PAIRS) {
        expect(indicatorChartOffered(v40, p, "1h", "macdx"), p).toBe(true);
        expect(indicatorChartOffered(v40, p, "15min", "macdx"), p).toBe(false);
        expect(indicatorChartOffered(v40, p, "5min", "macdx"), p).toBe(false);
      }
    }
    // v52's columns (15分 and 1時間) with no `limited`: the cross product, every one of the six on both (v53's own
    // columns were v51's one 1時間 again, held above; v54's are 30分 and 1時間, below)
    expect([...MACDH_INTERVALS]).toEqual(MACDX_COLS);
    const v52 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V52 } } });
    expect(v52.indicator!.macdx).toEqual({ pairs: [...MACDH_PAIRS], intervals: ["15min", "1h"], limited: {} });
    for (const p of MACDH_PAIRS) for (const iv of ["15min", "1h"]) expect(indicatorChartOffered(v52, p, iv, "macdx"), `${p} ${iv}`).toBe(true);
    // read as the base block's `limited` is: one that is not an object is none; a pair's entry keeps its strings only
    const odd = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V50, limited: ["1h"] } } });
    expect(odd.indicator!.macdx!.limited).toEqual({});
    expect(indicatorChartOffered(odd, "EUR/JPY", "5min", "macdx")).toBe(true);
    // (v51: with v51's one column, the same block offers its 1-hour chart only; v52: with the server's two columns, both,
    // a `limited` that is not an object being none)
    const odd51 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V51, limited: ["1h"] } } });
    expect(odd51.indicator!.macdx!.limited).toEqual({});
    expect(indicatorChartOffered(odd51, "EUR/JPY", "1h", "macdx")).toBe(true);
    expect(indicatorChartOffered(odd51, "EUR/JPY", "5min", "macdx")).toBe(false);
    const odd52 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V52, limited: ["1h"] } } });
    expect(odd52.indicator!.macdx!.limited).toEqual({});
    expect(indicatorChartOffered(odd52, "EUR/JPY", "15min", "macdx")).toBe(true);
    expect(indicatorChartOffered(odd52, "EUR/JPY", "5min", "macdx")).toBe(false);
    // (v48: "30min" where it was "1h": the block's columns held no "1h"; v50: "1h" again, the columns hold no "30min")
    const mixed = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V50, limited: { "EUR/JPY": ["1h", 5], "USD/JPY": "5min" } } } });
    expect(mixed.indicator!.macdx!.limited).toEqual({ "EUR/JPY": ["1h"], "USD/JPY": [] });
    expect(indicatorChartOffered(mixed, "USD/JPY", "5min", "macdx")).toBe(false);
    expect(indicatorChartOffered(mixed, "EUR/JPY", "1h", "macdx")).toBe(true);
    expect(indicatorChartOffered(mixed, "EUR/JPY", "5min", "macdx")).toBe(false);
    expect(indicatorChartOffered(mixed, "AUD/USD", "1h", "macdx")).toBe(true);
    expect(indicatorChartOffered(mixed, "AUD/USD", "5min", "macdx")).toBe(true);
  });

  // v53 (the owner, 2026-12-11: 「金の15分足取り消して」): v51's tab again (v52: two columns, 15分 and 1時間, gold a box under
  // each and the five pairs' "—" under 15分; the test "against v52's block" below holds that grid). v54 (the owner,
  // 2026-12-11: 「やっぱり金は30分足で判断して」): two columns, 30分 and 1時間, gold a box under 30分 and "—" under 1時間, each
  // of the five pairs a box under 1時間 and "—" under 30分 (v51 and v53's one column: the test "against v51's block")
  it("v54's block (v55: a v54 server's): has its own tab, with two columns (30分 and 1時間; v41: 15分 and 1時間; v43: 5分 and 1時間; v46 to v50: 5分, 15分 and 1時間; v51 and v53: 1時間; v52: 15分 and 1時間), gold a box under 30分 and \"—\" under 1時間, each of the five pairs a box under 1時間 and \"—\" under 30分, and saves a tick under its own rule", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set" ? withMacdx54({ subscriptions: [{ pair: "USD/JPY", interval: "1h", rule: "macdx" }] }) : withMacdx54()
    );
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect(screen.getByTestId("signal-alerts-rule-macdx").textContent).toBe("MACD の逆張り");
    // (v55: the screen's intro is v55's whatever block the server sends; the checks below hold v54's, view54's record of it)
    expect(screen.getByTestId("signal-alerts-indicator-intro").textContent).toBe(ja.alerts.indicatorIntro.macdx);
    const intro = view54(ja, "ja").alerts.indicatorIntro.macdx;
    // the MACD fade (research/macdfade15min-prod-spec.md section 5): one email when the blue line closes at 100% (v49; 96% up to v48) with the
    // bar before not at it, the fade side, the price in, no take-profit and no stop price, whose choices these are
    // (the timeframes the owner's too), on each pair's own chart (v43: the five pairs on 5-minute bars, gold on 1-hour
    // bars; the pane 120 bars of the timeframe, 10 hours on 5-minute bars; v51: the five pairs and gold on 1-hour bars,
    // the pane the 1-hour chart's newest 120 bars, 120 hours)
    expect(intro).toContain("MACD(12・26・9)の青い線を使った、逆張りのサインです。");
    expect(intro).toContain(
      "足が確定した時に、青い線が、新しい120本の MACD の枠の上の端（青い線・オレンジの線・棒のうち一番高い所）の100%以上（0の線から測って）にいて、一つ前の足の終わりでは100%に届いていなかった時は売り（SELL）、下の端（一番低い所）の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は買い（BUY）です（上の端で売り、下の端で買いの、逆張りの向きです）。",
    );
    expect(intro).toContain("メールは1つの足で1通だけで、入りの値段（5ペアは、売りはその足の終値の売値、買いは買値。金はその足の終値）を書きます。");
    expect(intro).toContain("青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。");
    expect(intro).toContain("同じチャート・同じ向きに前の合図があっても、次の合図は送ります。");
    expect(intro).toContain(NO_TP_JA);
    // v51: the five pairs and gold on 1-hour bars (V51.intro's first swap), not v50's per-pair charts. v54: the five pairs
    // on 1-hour bars and gold on 30-minute bars (V54.intro's first swap), each chart's pane (V54_PANE)
    expect(intro).toContain("ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足と、金（XAU/USD）の30分足だけです（時間足は、オーナーが選びました）。");
    expect(intro).toContain(V54.intro.ja[0][1]);
    expect(intro).not.toContain(V54.intro.ja[0][0]);
    expect(intro).not.toContain(V51.intro.ja[0][0]);
    expect(intro).toContain(V54_PANE.ja[1]);
    expect(intro).toContain("金の30分足は120本 × 30分 = 60時間");
    expect(intro).toContain(OWNER_INTRO_JA);
    // (the same sentence as the describe at the end holds at 96%, OWNER_INTRO_JA_V51, once V54's swaps are put back)
    expect(back43(OWNER_INTRO_JA, [V54.intro.ja[1]]).split("100%").join("96%")).toBe(OWNER_INTRO_JA_V51);
    expect(back43(OWNER_INTRO_EN, V54.intro.en.slice(1)).split("100%").join("96%")).toBe(OWNER_INTRO_EN_V51);
    // v49: the notes' numbers are the earlier 96% rule's; the 100% rule is measured on no pair or timeframe (v51: so not
    // on the five pairs' 1-hour bars either: 「どのペア・時間足でも」)
    expect(intro).toContain(`${V49_INTRO_MEASURED.ja[1]}金では測っていません。`);
    // each pair's own chart named (v43: the five on 5 minutes, gold on 1 hour; v51: all on 1 hour; v54: the five on 1
    // hour, gold on 30 minutes), never a pair or gold on another chart
    expect(chartWordsLeft54(intro, "ja")).toEqual([]);
    // nothing of v9's two emails (in at 90%, the notice, email 2 at 96%), nor of the rules before it
    for (const no of ["90%", "1通目", "2通目", "知らせ", "毎分", "流れに乗って", "MACD の流れ", "95%", "山・谷", "一つの山", "ULTRA", "損切り・利確の目安", "目標", "0.085"]) expect(intro, no).not.toContain(no);
    expectFadeGuards(intro, "ja", "the intro");
    const grid = screen.getByTestId("signal-alerts-grid");
    // two timeframes (v54: 30分 and 1時間; v51 and v53: 1時間; v52: 15分 and 1時間; v46 to v50: 5分, 15分 and 1時間; v43:
    // 5分 and 1時間; v41: 15分 and 1時間); the all-symbols row, the owner's five pairs and gold
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "30分", "1時間"]);
    expect(grid.querySelectorAll("tbody tr")).toHaveLength(1 + MACDH_PAIRS.length);
    expect(MACDH_PAIRS).toHaveLength(6);
    // each pair a box under its own chart (the five pairs' 1時間, gold's 30分) and "—" under the other, titled with the
    // fade's own key; no 5分 or 15分 cell, box or "—"
    for (const p of MACDH_PAIRS) {
      const on = chartOf54(p).interval;
      const off = on === "1h" ? "30min" : "1h";
      expect(on, p).toBe(p === "XAU/USD" ? "30min" : "1h");
      expect(box(`signal-alert-macdx-${p}-${on}`).tagName, p).toBe("INPUT");
      expect(screen.queryByTestId(`signal-alert-macdx-${p}-${on}-none`), p).toBeNull();
      expect(screen.queryByTestId(`signal-alert-macdx-${p}-${off}`), `${p} ${off}`).toBeNull();
      const none = screen.getByTestId(`signal-alert-macdx-${p}-${off}-none`);
      expect(none.textContent, `${p} ${off}`).toBe("—");
      expect(none.getAttribute("title"), `${p} ${off}`).toBe(MACDX_OTHER_CHART_JA);
      for (const no of ["5min", "15min"]) {
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-${no}`), `${p} ${no}`).toBeNull();
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-${no}-none`), `${p} ${no}`).toBeNull();
      }
    }
    for (const p of MACDX_ON_1H_V54) expect(screen.getByTestId(`signal-alert-macdx-${p}-1h`)).toBeTruthy();
    for (const p of MACDX_ON_30_V54) expect(screen.getByTestId(`signal-alert-macdx-${p}-30min`)).toBeTruthy();
    // six boxes in the pairs' rows, besides the all-symbols row's two; six "—" cells, one a pair, each titled with the
    // fade's own key (「1つの」 / "the one": each pair on one timeframe), not indicatorHourOnly's
    expect(grid.querySelectorAll("tbody input")).toHaveLength(2 + MACDH_PAIRS.length);
    const nones = [...grid.querySelectorAll("[data-testid$='-none']")];
    expect(nones).toHaveLength(MACDH_PAIRS.length);
    for (const n of nones) expect(n.getAttribute("title")).toBe(MACDX_OTHER_CHART_JA);
    expect(nones.some((n) => n.getAttribute("title") === ja.alerts.indicatorHourOnly)).toBe(false);
    expect(ja.alerts.macdxOtherChart).toBe(MACDX_OTHER_CHART_JA);
    // the all-symbols row: a box under 30分 and under 1時間 (no 5分 or 15分 box)
    for (const iv of MACDX_COLS_V54) expect(box(`signal-alert-macdx-all-${iv}`).tagName, iv).toBe("INPUT");
    for (const iv of ["5min", "15min"]) expect(screen.queryByTestId(`signal-alert-macdx-all-${iv}`), iv).toBeNull();
    for (const no of ["GBP/JPY", "HKD/JPY"]) for (const iv of [...MACDX_COLS, ...MACDX_COLS_V50]) expect(screen.queryByTestId(`signal-alert-macdx-${no}-${iv}`)).toBeNull();
    fireEvent.click(screen.getByTestId("signal-alert-macdx-USD/JPY-1h"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "USD/JPY", interval: "1h", on: true, rule: "macdx", lang: "ja" }));
    await waitFor(() => expect((screen.getByTestId("signal-alert-macdx-USD/JPY-1h") as HTMLInputElement).checked).toBe(true));
    // ULTRA's tick on the same chart is its own, and its "—" keeps indicatorHourOnly's title
    fireEvent.click(screen.getByTestId("signal-alerts-rule-ultra"));
    expect((screen.getByTestId("signal-alert-ultra-USD/JPY-1h") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByTestId("signal-alert-ultra-USD/JPY-5min") as HTMLInputElement).checked).toBe(false);
    expect(screen.getByTestId("signal-alerts-grid").querySelectorAll("thead th")).toHaveLength(1 + INDICATOR_INTERVALS.length);
    expect(screen.getByTestId("signal-alert-ultra-HKD/JPY-5min-none").getAttribute("title")).toBe(ja.alerts.indicatorHourOnly);
  });

  it("v54's block (v55: a v54 server's): the fade's grid in English: two columns (30m and 1h; v51 and v53: 1h; v43: 5m and 1h; v46 to v50: 5m, 15m and 1h), gold a box under 30m and \"—\" under 1h, the five pairs a box under 1h and \"—\" under 30m", async () => {
    render(<SignalAlertSettings call={async () => withMacdx54()} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([en.alerts.pairHeader, en.alerts.intervals["30min"], en.alerts.intervals["1h"]]);
    expect([en.alerts.intervals["30min"], en.alerts.intervals["1h"]]).toEqual(["30m", "1h"]);
    for (const p of MACDX_ON_1H_V54) {
      expect(box(`signal-alert-macdx-${p}-1h`).tagName, p).toBe("INPUT");
      expect(screen.getByTestId(`signal-alert-macdx-${p}-30min-none`).getAttribute("title"), p).toBe(MACDX_OTHER_CHART_EN);
    }
    expect(box("signal-alert-macdx-XAU/USD-30min").tagName).toBe("INPUT");
    expect(screen.getByTestId("signal-alert-macdx-XAU/USD-1h-none").getAttribute("title")).toBe(MACDX_OTHER_CHART_EN);
    expect(grid.querySelectorAll("[data-testid$='-none']")).toHaveLength(MACDH_PAIRS.length);
    expect(en.alerts.macdxOtherChart).toBe(MACDX_OTHER_CHART_EN);
  });

  // v51's block (the six on 1 hour, one column), as a v51 server sends it in the minutes of v52's release before the
  // function is deployed: the app draws v51's grid as before (its code is v41's; v52 changed the server's block only).
  // v54: v53's block is the same, as a v53 server sends it in the minutes of v54's release before the function is
  // deployed
  it("against v51's block (1時間 only, the five pairs and gold on it; v53's too) draws v51's grid: one column, six boxes and no \"—\", ja and en", async () => {
    const v51 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V51, limited: MACDX_LIMITED_V51 } } });
    render(<SignalAlertSettings call={async () => v51} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "1時間"]);
    for (const p of MACDH_PAIRS) {
      expect(box(`signal-alert-macdx-${p}-1h`).tagName, p).toBe("INPUT");
      for (const off of ["5min", "15min", "30min"]) {
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-${off}`), `${p} ${off}`).toBeNull();
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-${off}-none`), `${p} ${off}`).toBeNull();
      }
    }
    expect(grid.querySelectorAll("tbody input")).toHaveLength(1 + MACDH_PAIRS.length);
    expect(grid.querySelector("[data-testid$='-none']")).toBeNull();
    expect(box("signal-alert-macdx-all-1h").tagName).toBe("INPUT");
    expect(screen.queryByTestId("signal-alert-macdx-all-15min")).toBeNull();
    cleanup();
    render(<SignalAlertSettings call={async () => v51} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const gridEn = screen.getByTestId("signal-alerts-grid");
    expect([...gridEn.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([en.alerts.pairHeader, en.alerts.intervals["1h"]]);
    expect(gridEn.querySelector("[data-testid$='-none']")).toBeNull();
  });

  // v52's block (gold on 15分 and 1時間, the five pairs on 1時間), as a v52 server sends it in the minutes of v53's release
  // before the function is deployed: the app draws v52's grid as before (its code is v41's; v53 changed the server's
  // block and the texts only): gold a box under each column, each of the five pairs a box under 1時間 and "—" under 15分,
  // titled with the fade's own key (v53's words, section 5's: 「1つの」 / "the one" again)
  it("against v52's block (15分 and 1時間, gold on both, the five pairs on 1時間) draws v52's grid: gold a box under each, the five pairs' \"—\" under 15分 titled with the fade's own key, ja and en", async () => {
    const v52 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V52, limited: MACDX_LIMITED_V52 } } });
    render(<SignalAlertSettings call={async () => v52} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "15分", "1時間"]);
    for (const p of MACDH_PAIRS) {
      expect(box(`signal-alert-macdx-${p}-1h`).tagName, p).toBe("INPUT");
      if (MACDX_ON_15_V52.includes(p)) {
        expect(box(`signal-alert-macdx-${p}-15min`).tagName, p).toBe("INPUT");
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-15min-none`), p).toBeNull();
      } else {
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-15min`), p).toBeNull();
        const none = screen.getByTestId(`signal-alert-macdx-${p}-15min-none`);
        expect(none.textContent, p).toBe("—");
        expect(none.getAttribute("title"), p).toBe(MACDX_OTHER_CHART_JA);
      }
    }
    expect(grid.querySelectorAll("tbody input")).toHaveLength(2 + MACDH_PAIRS.length + MACDX_ON_15_V52.length);
    expect([...grid.querySelectorAll("[data-testid$='-none']")].map((n) => n.getAttribute("data-testid"))).toEqual(MACDH_PAIRS.filter((p) => !MACDX_ON_15_V52.includes(p)).map((p) => `signal-alert-macdx-${p}-15min-none`));
    expect(box("signal-alert-macdx-all-15min").tagName).toBe("INPUT");
    cleanup();
    render(<SignalAlertSettings call={async () => v52} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const gridEn = screen.getByTestId("signal-alerts-grid");
    expect([...gridEn.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([en.alerts.pairHeader, en.alerts.intervals["15min"], en.alerts.intervals["1h"]]);
    for (const n of [...gridEn.querySelectorAll("[data-testid$='-none']")]) expect(n.getAttribute("title")).toBe(MACDX_OTHER_CHART_EN);
    // (v53's own block draws no such cell: the test "v51: has its own tab" holds it)
  });

  // v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」): none of v52's words is on the
  // screen: each of V52's swaps' v52 side is in no text, and its v51 side is in the text V52 put it in (the card's
  // lead, the FAQ's three answers, the fade tab's intro, the notes [1], [2], [10], [11] and [13], the "—" title); [0] is
  // v53's (V53_NOTE0, not V52_NOTE0); the "—" title is section 5's again, not v52's; and no gold 15-minute word is left
  // (v54: held on v53's texts, view53, V54's swaps put back; the test after this one holds v54's)
  it("v53: none of v52's words (gold on 15-minute bars) is on the screen, ja and en: each of V52's swaps put back, [0] v53's, the \"—\" title section 5's", () => {
    for (const [d, lang] of [[view53(ja, "ja"), "ja"], [view53(en, "en"), "en"]] as const) {
      const faq = (q: string) => d.lp.faqs.find((f: { q: string }) => f.q === q)!.a;
      const where: Array<[string, readonly Swap[]]> = [
        [d.alerts.intro("a@b.c"), V52.timing[lang]],
        [d.alerts.indicatorIntro.macdx, V52.intro[lang]],
        [d.alerts.macdxOtherChart, V52.otherChart[lang]],
        ...Object.entries(V52_FAQ[lang]).map(([q, key]) => [faq(q), V52[key][lang]] as [string, readonly Swap[]]),
        ...Object.entries(V52_NOTES).map(([k, key]) => [d.alerts.macdxNotes[Number(k)], V52[key][lang]] as [string, readonly Swap[]]),
      ];
      expect(where).toHaveLength(11);
      for (const [t, swaps] of where) {
        for (const [was, now] of swaps) {
          expect(t, now.slice(0, 40)).not.toContain(now);
          expect(t, was.slice(0, 40)).toContain(was);
        }
      }
      expect(d.alerts.macdxNotes[0]).toBe(V53_NOTE0[lang]);
      expect(d.alerts.macdxNotes[0]).not.toContain(V52_NOTE0_ADD[lang]);
      expect(d.alerts.macdxOtherChart).toBe(lang === "ja" ? MACDX_OTHER_CHART_JA : MACDX_OTHER_CHART_EN);
      expect(d.alerts.macdxOtherChart).not.toBe(lang === "ja" ? MACDX_OTHER_CHART_JA_V52 : MACDX_OTHER_CHART_EN_V52);
      // no gold 15-minute word of the fade's in any text on the fade or in the FAQ (but [0]'s v53 sentence, which puts
      // v52's in the past; the FAQ's 「金は15分足も」 / gold's 15-minute chart of Q-Trend and ULTRA stays theirs)
      const all = [d.alerts.intro("a@b.c"), d.alerts.indicatorIntro.macdx, ...d.alerts.macdxNotes, d.alerts.macdxOtherChart, ...d.lp.faqs.map((f: { a: string }) => f.a)].join("\n").split(V53_NOTE0_ADD[lang]).join("");
      for (const no of lang === "ja" ? ["金の15分足", "15分足の確定の1分後", "金は1時間足と15分足", "1時間足と15分足で別々", "金は15分足の確定でも"] : ["gold's 15-minute", "15-minute closes on gold", "15-minute bars for gold", "after the 15-minute close"]) expect(all, no).not.toContain(no);
    }
  });

  // v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first): none of v53's words on gold's
  // 1-hour chart is on the screen: each of V54's swaps' v53 side is in no text, and its v54 side is in the text V54 put
  // it in (the card's lead, the FAQ's three answers, the fade tab's intro, the notes [1], [2], [11] and [13]); [0] is
  // v54's (V54_NOTE0: v53's sentence on gold's 1-hour days put in the past, and v54's own at the end); the "—" title is
  // section 5's (each pair on one timeframe); and what is not measured is said to be not measured
  it("v54: none of v53's words (gold on 1-hour bars) is on the screen, ja and en: each of V54's swaps made, [0] v54's, the \"—\" title section 5's, and the 30-minute chart said not to be measured", () => {
    // (v55: v54's texts, the screen's with V55's swaps put back, view54: the checks below hold them; v55's own are pinned in
    // "v55: the screen's own texts")
    const ja54 = view54(ja, "ja");
    const en54 = view54(en, "en");
    for (const [d, lang] of [[ja54, "ja"], [en54, "en"]] as const) {
      const faq = (q: string) => d.lp.faqs.find((f: { q: string }) => f.q === q)!.a;
      const where: Array<[string, readonly Swap[]]> = [
        [d.alerts.intro("a@b.c"), V54.timing[lang]],
        [d.alerts.indicatorIntro.macdx, V54.intro[lang]],
        ...Object.entries(V54_FAQ[lang]).map(([q, key]) => [faq(q), V54[key][lang]] as [string, readonly Swap[]]),
        ...Object.entries(V54_NOTES).map(([k, key]) => [d.alerts.macdxNotes[Number(k)], V54[key][lang]] as [string, readonly Swap[]]),
      ];
      expect(where).toHaveLength(9);
      for (const [t, swaps] of where) {
        for (const [was, now] of swaps) {
          expect(t, was.slice(0, 40)).not.toContain(was);
          expect(t.split(now).length - 1, now.slice(0, 40)).toBe(1);
        }
      }
      expect(d.alerts.macdxNotes[0]).toBe(V54_NOTE0[lang]);
      expect(d.alerts.macdxNotes[0].endsWith(V54_NOTE0_ADD[lang])).toBe(true);
      expect(d.alerts.macdxNotes[0]).toContain(V54_GOLD1H_WAS[lang][1]);
      expect(d.alerts.macdxNotes[0]).not.toContain(V54_GOLD1H_WAS[lang][0]);
      // (v53's sentence, gold's 15-minute days in the past, stays: the history in time order)
      expect(d.alerts.macdxNotes[0]).toContain(V53_NOTE0_ADD[lang]);
      expect(d.alerts.macdxOtherChart).toBe(lang === "ja" ? MACDX_OTHER_CHART_JA : MACDX_OTHER_CHART_EN);
      // no text on the fade or in the FAQ puts gold's MACD fade on 1-hour bars now (but [0]'s history, gold's 1-hour days
      // to 11 December, and [13]'s quiet bars, seen on the stored 1-hour bars)
      const all = [d.alerts.intro("a@b.c"), d.alerts.indicatorIntro.macdx, ...d.alerts.macdxNotes, d.alerts.macdxOtherChart, ...d.lp.faqs.map((f: { a: string }) => f.a)].join("\n");
      const bad =
        lang === "ja"
          ? ["と金は1時間足", "・金の1時間足", "金は1時間足の確定", "金（XAU/USD）の1時間足", "5ペアと金は1時間足", "金は、1時間足", "また1時間足で判定しています", "金の1時間足を、本番"]
          : ["AUD/USD and gold)", "AUD/USD and gold.", "AUD/USD and gold (XAU/USD)", "1 and 30 minutes after the 1-hour close", "five pairs and gold)", "Gold is judged on 1-hour", "gold's 1-hour alert"];
      for (const no of bad) expect(all, no).not.toContain(no);
      // the 30-minute chart: its window, and not measured (the 100% rule on it, in [0]; gold at all, in the intro)
      if (lang === "ja") {
        expect(all).toContain("金は30分足の確定の1分後から20分後までの間に");
        expect(d.alerts.macdxNotes[0]).toContain("30分足に変えた後の100%の決まりも測っていません");
        expect(d.alerts.indicatorIntro.macdx).toContain("金では測っていません。");
        expect(d.alerts.macdxNotes[1]).toContain("同じ足になるはずですが、確かめていません");
        expect(d.alerts.macdxNotes[2]).toContain("金の30分足を、本番で確定の何秒後に送るかも、まだ見ていません。");
      } else {
        expect(all).toContain("gold between 1 and 20 minutes after the 30-minute close");
        expect(d.alerts.macdxNotes[0]).toContain("the 100% rule on 30-minute bars has not been measured either");
        expect(d.alerts.indicatorIntro.macdx).toContain("Not measured on gold.");
        expect(d.alerts.macdxNotes[1]).toContain("they should be the same bars, but that has not been checked");
        expect(d.alerts.macdxNotes[2]).toContain("how many seconds after the close gold's 30-minute alert is sent has not been seen in production yet.");
      }
    }
    // [1], [2] and [13] are v49's (v48's words at v49's 100%): V48's swaps made on v40's words, the same as V54's
    expect(V54.notes1).toBe(V48.notes1);
    expect(V54.notes2).toBe(V48.notes2);
    expect(V54.notes13).toBe(V48.notes13);
    expect(V54.timing).toBe(V48.timing);
  });

  // v55 (the owner, 2026-12-17: 「金は1時間足で判断して」, with the touch rule: the fade judged during the bar, not measured
  // first): the server's own block is v51's and v53's again (the six on 1 hour, one column), so the tab is v51's grid:
  // one column 1時間, a box for each of the five pairs and gold, no "—"; the all-symbols row one box, the six together
  // (gold ticked with the five); gold's tick saves on 1 hour. The intro is the touch rule's (sent the moment the line is
  // seen at 100% during the bar, from the bars that open at 21:00 UTC on 20 December 2026; not measured)
  it("v55: has its own tab, one column (1時間) again, the five pairs and gold a box under it and no \"—\"; the all-symbols box ticks the six together; gold's tick saves on 1 hour; the intro the touch rule's, ja and en", async () => {
    let subs: Array<{ pair: string; interval: string; rule: string }> = [];
    const call = vi.fn(async (body: Record<string, unknown>) => {
      if (body.action === "set_many") {
        const charts = body.charts as Array<{ pair: string; interval: string }>;
        subs = subs.filter((s) => !charts.some((c) => c.pair === s.pair && c.interval === s.interval));
        if (body.on) subs = [...subs, ...charts.map((c) => ({ ...c, rule: "macdx" }))];
      }
      if (body.action === "set") {
        subs = subs.filter((s) => !(s.pair === body.pair && s.interval === body.interval));
        if (body.on) subs = [...subs, { pair: String(body.pair), interval: String(body.interval), rule: "macdx" }];
      }
      return withMacdx({ subscriptions: subs });
    });
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "1時間"]);
    for (const p of MACDH_PAIRS) {
      expect(chartOf(p).interval, p).toBe("1h");
      expect(box(`signal-alert-macdx-${p}-1h`).tagName, p).toBe("INPUT");
      for (const off of ["5min", "15min", "30min"]) {
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-${off}`), `${p} ${off}`).toBeNull();
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-${off}-none`), `${p} ${off}`).toBeNull();
      }
    }
    expect(grid.querySelectorAll("tbody input")).toHaveLength(1 + MACDH_PAIRS.length);
    expect(grid.querySelector("[data-testid$='-none']")).toBeNull();
    for (const iv of ["5min", "15min", "30min"]) expect(screen.queryByTestId(`signal-alert-macdx-all-${iv}`), iv).toBeNull();
    // the intro: the touch rule's (v55's own text, word for word the screen's)
    const intro = screen.getByTestId("signal-alerts-indicator-intro").textContent!;
    expect(intro).toBe(ja.alerts.indicatorIntro.macdx);
    expect(intro).toContain("足の途中で、青い線が、新しい120本の MACD の枠の上の端（青い線・オレンジの線・棒のうち一番高い所）の100%（0の線から測って）に届き、一つ前の足の終わり（確定）では100%に届いていなかった時は売り（SELL）");
    expect(intro).toContain("足の確定を待たず、届いたのを見た時点で送ります（2026年12月20日 21:00〈UTC〉、日本時間 12月21日 6:00 に始まる足から。それより前に始まった足は、足の確定で判定していました）。");
    expect(intro).toContain("足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。");
    expect(intro).toContain("ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足だけです（時間足は、オーナーが選びました）。");
    expect(intro).toContain("今の決まり（100%・足の途中で届いた時点で送る）は、どのペア・時間足でも測っていません。金では測っていません。");
    expect(intro).toContain(NO_TP_JA_V55);
    for (const no of ["30分足", "60時間", "100%以上（0の線から測って）にいて", "確定した時に、青い線が"]) expect(intro, no).not.toContain(no);
    expect(intro).not.toMatch(/必ず戻|戻ってく|戻るはず|戻ります/);
    // the all-symbols box: the six together (gold among them), then off together
    fireEvent.click(box("signal-alert-macdx-all-1h"));
    await waitFor(() => expect(call).toHaveBeenCalledWith(expect.objectContaining({ action: "set_many", rule: "macdx", on: true, lang: "ja" })));
    const sent = call.mock.calls.find((c) => c[0].action === "set_many")![0] as { charts: Array<{ pair: string; interval: string }> };
    expect(sent.charts).toEqual(MACDH_PAIRS.map((pair) => ({ pair, interval: "1h" })));
    await waitFor(() => expect(box("signal-alert-macdx-all-1h").checked).toBe(true));
    for (const p of MACDH_PAIRS) expect(box(`signal-alert-macdx-${p}-1h`).checked, p).toBe(true);
    // gold's own tick off: the all-symbols box part-ticked (the five still on)
    fireEvent.click(box("signal-alert-macdx-XAU/USD-1h"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "XAU/USD", interval: "1h", on: false, rule: "macdx", lang: "ja" }));
    await waitFor(() => expect(box("signal-alert-macdx-XAU/USD-1h").checked).toBe(false));
    expect(box("signal-alert-macdx-all-1h").indeterminate).toBe(true);
    // gold's tick on again: on 1 hour (v54: 30 minutes)
    fireEvent.click(box("signal-alert-macdx-XAU/USD-1h"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "XAU/USD", interval: "1h", on: true, rule: "macdx", lang: "ja" }));
    await waitFor(() => expect(box("signal-alert-macdx-all-1h").checked).toBe(true));
    for (const c of call.mock.calls) {
      const b = c[0] as { charts?: Array<{ interval: string }>; interval?: string };
      for (const iv of [...(b.charts ?? []).map((x) => x.interval), ...(b.interval ? [b.interval] : [])]) expect(iv).toBe("1h");
    }
    cleanup();
    render(<SignalAlertSettings call={async () => withMacdx()} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect([...screen.getByTestId("signal-alerts-grid").querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([en.alerts.pairHeader, "1h"]);
    const introEn = screen.getByTestId("signal-alerts-indicator-intro").textContent!;
    expect(introEn).toBe(en.alerts.indicatorIntro.macdx);
    expect(introEn).toContain("When, during a bar, the blue line reaches 100% of the top of the MACD pane of the newest 120 bars");
    expect(introEn).toContain("It is sent the moment that is seen, without waiting for the bar to close (from the bars that open at 21:00 UTC on 20 December 2026, 6:00 on 21 December Japan time; bars that opened before that were judged at their close).");
    expect(introEn).toContain("When the bar closes, the blue line may no longer be at the edge (how often has not been measured).");
    expect(introEn).toContain("1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD) only (the owner chose the timeframe).");
    expect(introEn).toContain("the present rule (100%, sent the moment it is reached during the bar) has not been measured on any pair or timeframe. Not measured on gold.");
    for (const no of ["30-minute", "60 hours", "When a bar closes with"]) expect(introEn, no).not.toContain(no);
    expect(introEn).not.toMatch(/will come back|always comes back|comes back/i);
  });

  // v55: none of v54's words (gold on 30-minute bars; the fade judged at the bar's close) is on the screen: each of V55's
  // swaps' v54 side is in no text, its v55 side in the text V55 put it in, once (the three FAQ answers, the card's lead,
  // the two intros, macdxNotes [0], [1], [2], [3], [5], [7], [8], [11], [12], [13], stockmacdNotes [0], [1], [2], [3] and
  // [5]); put back (view54), the texts are v54's; and what is not measured is said to be not measured
  it("v55: none of v54's words (gold on 30-minute bars, the fade judged at the bar's close) is on the screen, ja and en: each of V55's swaps made, the touch rule's words, and that it has not been measured", () => {
    for (const [d, lang] of [[ja, "ja"], [en, "en"]] as const) {
      const faq = (q: string) => d.lp.faqs.find((f: { q: string }) => f.q === q)!.a;
      const where: Array<[string, readonly Swap[]]> = [
        [d.alerts.intro("a@b.c"), V55_TEXT.intro[lang]],
        [d.alerts.indicatorIntro.macdx, V55_TEXT.macdx[lang]],
        [d.alerts.indicatorIntro.stockmacd, V55_TEXT.stockmacd[lang]],
        ...Object.entries(V55_FAQ[lang]).map(([q, swaps]) => [faq(q), swaps] as [string, readonly Swap[]]),
        ...Object.entries(V55_MACDX_NOTES).map(([k, sw]) => [d.alerts.macdxNotes[Number(k)], sw[lang]] as [string, readonly Swap[]]),
        ...Object.entries(V55_STOCK_NOTES).map(([k, sw]) => [d.alerts.stockmacdNotes[Number(k)], sw[lang]] as [string, readonly Swap[]]),
      ];
      expect(where).toHaveLength(21);
      for (const [t, swaps] of where) {
        // (a v54 side may share a short tail with a sentence v55 kept, so each is held through the text put back: v54's
        // side once more there than here)
        const back = back43(t, swaps);
        for (const [was, now] of swaps) {
          expect(was, now.slice(0, 40)).not.toBe(now);
          expect(t.split(now).length - 1, now.slice(0, 40)).toBe(1);
          if (!now.includes(was)) expect(back.split(was).length - t.split(was).length, was.slice(0, 40)).toBeGreaterThanOrEqual(1);
        }
      }
      const all = [d.alerts.intro("a@b.c"), d.alerts.indicatorIntro.macdx, d.alerts.indicatorIntro.stockmacd, ...d.alerts.macdxNotes, ...d.alerts.stockmacdNotes, ...d.lp.faqs.map((f: { a: string }) => f.a)].join("\n");
      // gold is not on 30-minute bars now: 「30分足」 / "30-minute" only in the history sentences, [0]'s (gold's days of
      // 2 to 7 December, v48 and v49; of 11 to 18 December, v54, in V55's second swap of [0]) and the shares' [0] (each
      // share's own chart before 2026-12-11)
      const HIST = lang === "ja"
        ? ["金は、2026年12月2日〈UTC〉から12月7日〈UTC〉まで30分足で判定していました", "それまでは銘柄ごとに5分足・15分足・30分足・1時間足でした"]
        : ["Gold was judged on 30-minute bars from 2 Decembe", "5-minute, 15-minute, 30-minute or 1-hour bars"];
      const all0 = [V55_MACDX_NOTES[0][lang][1][1], ...HIST].reduce((x, k) => {
        expect(x.split(k).length - 1, k.slice(0, 40)).toBe(1);
        return x.split(k).join("");
      }, all);
      expect(all0).not.toMatch(lang === "ja" ? /30分足/ : /30-minute/);
      if (lang === "ja") {
        expect(all).toContain("足の確定を待たず");
        expect(d.alerts.macdxNotes[0]).toContain("足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（この形は測っていません）。");
        expect(d.alerts.macdxNotes[0]).toContain("1時間足に戻した後のこの決まりも測っていません");
        expect(d.alerts.indicatorIntro.macdx).toContain("金では測っていません。");
        expect(d.alerts.stockmacdNotes[0]).toContain("2026年12月21日〈現地の日付〉の取引の足から");
        for (const no of ["必ず戻", "戻ってく", "戻るはず", "戻ります"]) expect(all, no).not.toContain(no);
      } else {
        expect(all).toContain("without waiting for the bar to close");
        expect(d.alerts.macdxNotes[0]).toContain("without waiting for the bar to close (this has not been measured)");
        expect(d.alerts.macdxNotes[0]).toContain("this rule on gold's 1-hour bars has not been measured either");
        expect(d.alerts.indicatorIntro.macdx).toContain("Not measured on gold.");
        expect(all).not.toMatch(/will come back|always comes back/i);
      }
      // put back, v54's texts
      const d54 = view54(d, lang);
      expect(d54.alerts.macdxNotes[0]).toBe(V54_NOTE0[lang]);
      expect(d54.alerts.indicatorIntro.macdx).not.toBe(d.alerts.indicatorIntro.macdx);
    }
  });

  // v46 to v50's block (each pair on its own chart, three columns), as a v50 server sends it in the release's minutes
  // before the function is deployed: the app draws it as before (its code is v41's; v51 changed the server's block
  // only), each pair a box on its own chart and "—" on the others, every "—" titled with the fade's own key
  // (indicatorHourOnly speaks of the symbols GMO Coin does not carry, and would be wrong here), ja and en
  it("against v50's block (5分, 15分 and 1時間, each pair on its own chart) draws v50's grid: a box on each pair's own chart and \"—\" titled as the fade's own on the others, ja and en", async () => {
    const v50 = settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V50, limited: MACDX_LIMITED_V50 } } });
    render(<SignalAlertSettings call={async () => v50} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "5分", "15分", "1時間"]);
    expect(grid.querySelectorAll("tbody tr")).toHaveLength(1 + MACDH_PAIRS.length);
    // four pairs a box under 5分 and "—" under 15分 and 1時間; EUR/JPY (v46) a box under 15分; gold a box under 1時間
    for (const p of MACDH_PAIRS) {
      const on = MACDX_LIMITED_V50[p][0];
      expect(box(`signal-alert-macdx-${p}-${on}`).tagName, p).toBe("INPUT");
      expect(screen.queryByTestId(`signal-alert-macdx-${p}-${on}-none`), p).toBeNull();
      for (const off of MACDX_COLS_V50.filter((iv) => iv !== on)) {
        expect(screen.queryByTestId(`signal-alert-macdx-${p}-${off}`), `${p} ${off}`).toBeNull();
        const none = screen.getByTestId(`signal-alert-macdx-${p}-${off}-none`);
        expect(none.textContent, `${p} ${off}`).toBe("—");
        expect(none.getAttribute("title"), `${p} ${off}`).toBe(MACDX_OTHER_CHART_JA);
      }
    }
    for (const p of MACDX_ON_5_V50) expect(screen.getByTestId(`signal-alert-macdx-${p}-5min`)).toBeTruthy();
    for (const p of MACDX_ON_15_V50) expect(screen.getByTestId(`signal-alert-macdx-${p}-15min`)).toBeTruthy();
    for (const p of MACDX_ON_1H_V50) expect(screen.getByTestId(`signal-alert-macdx-${p}-1h`)).toBeTruthy();
    // six boxes and twelve "—" cells in the pairs' rows, besides the all-symbols row's three boxes
    expect(grid.querySelectorAll("tbody input")).toHaveLength(3 + MACDH_PAIRS.length);
    const nones = [...grid.querySelectorAll("[data-testid$='-none']")];
    expect(nones).toHaveLength(2 * MACDH_PAIRS.length);
    for (const n of nones) expect(n.getAttribute("title")).toBe(ja.alerts.macdxOtherChart);
    expect(ja.alerts.macdxOtherChart).toBe(MACDX_OTHER_CHART_JA);
    expect(nones.some((n) => n.getAttribute("title") === ja.alerts.indicatorHourOnly)).toBe(false);
    // the all-symbols row: a box under each timeframe
    for (const iv of MACDX_COLS_V50) expect(box(`signal-alert-macdx-all-${iv}`).tagName, iv).toBe("INPUT");
    // the 15分 column (v41 and v42's, v46's again) holds EUR/JPY's box only
    expect(screen.queryByTestId("signal-alert-macdx-USD/JPY-15min")).toBeNull();
    cleanup();
    render(<SignalAlertSettings call={async () => v50} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const gridEn = screen.getByTestId("signal-alerts-grid");
    expect([...gridEn.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([en.alerts.pairHeader, en.alerts.intervals["5min"], en.alerts.intervals["15min"], en.alerts.intervals["1h"]]);
    expect(en.alerts.intervals["5min"]).toBe("5m");
    expect(en.alerts.intervals["15min"]).toBe("15m");
    const nonesEn = [...gridEn.querySelectorAll("[data-testid$='-none']")];
    expect(nonesEn.map((n) => n.getAttribute("data-testid"))).toEqual(MACDH_PAIRS.flatMap((p) => MACDX_COLS_V50.filter((iv) => iv !== MACDX_LIMITED_V50[p][0]).map((iv) => `signal-alert-macdx-${p}-${iv}-none`)));
    for (const n of nonesEn) expect(n.getAttribute("title")).toBe(MACDX_OTHER_CHART_EN);
    expect(en.alerts.macdxOtherChart).toBe(MACDX_OTHER_CHART_EN);
  });

  // research/macdfade15min-prod-spec.md section 5: the new key, ja and en, as the spec writes it (its lines joined: ja with
  // nothing between, en with a space)
  // v52: the key as section 5 wrote it (v41 to v51's) with 「1つの」 / "the one" dropped (V52.otherChart), gold being
  // judged on two timeframes. v53: section 5's again (gold on one timeframe again); v52's kept as MACDX_OTHER_CHART_*_V52
  it("the \"—\" title's new key is section 5's text, word for word, ja and en", () => {
    const spec = readFileSync("research/macdfade15min-prod-spec.md", "utf8");
    const at = spec.indexOf("a new key `alerts.macdxOtherChart`");
    expect(at).toBeGreaterThan(0);
    const para = spec.slice(at, spec.indexOf("\n  - ", at));
    expect(para.replace(/\n +/g, "")).toContain(`ja 「${ja.alerts.macdxOtherChart}」`);
    expect(para.replace(/\n +/g, " ")).toContain(`en "${en.alerts.macdxOtherChart}"`);
    expect(ja.alerts.macdxOtherChart).toBe(MACDX_OTHER_CHART_JA);
    expect(en.alerts.macdxOtherChart).toBe(MACDX_OTHER_CHART_EN);
  });

  // research/macdfade15min-prod-spec.md 6.3 step 2: the grid PR goes before the function; against v40 it draws v40's one
  // 1時間 column, as today; and an old bundle that does not read `limited` is not this one
  it("against v40's block (no `limited`, the six on 1 hour) draws v40's one 1時間 column with six boxes and no \"—\"", async () => {
    render(<SignalAlertSettings call={async () => settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: ["1h"] } } })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "1時間"]);
    for (const p of MACDH_PAIRS) expect(box(`signal-alert-macdx-${p}-1h`).tagName, p).toBe("INPUT");
    expect(grid.querySelector("[data-testid$='-none']")).toBeNull();
    expect(grid.querySelectorAll("tbody input")).toHaveLength(1 + MACDH_PAIRS.length);
  });

  // with no `limited` and both timeframes the app draws the cross product (as any bundle before this change would
  // against the per-pair v41: section 5, "an old bundle draws the 12 boxes")
  // (v51: the server's own columns are one, MACDH_INTERVALS ["1h"], whose block with no `limited` is v40's, drawn above;
  // the cross product over several columns is held on v50's three)
  it("with no `limited` and every timeframe (v46 to v50: three), draws the cross product: eighteen boxes, no \"—\"", async () => {
    render(<SignalAlertSettings call={async () => settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V50 } } })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect(MACDX_COLS_V50).toEqual(["5min", "15min", "1h"]);
    for (const p of MACDH_PAIRS) for (const iv of MACDX_COLS_V50) expect(box(`signal-alert-macdx-${p}-${iv}`).tagName, `${p} ${iv}`).toBe("INPUT");
    expect(grid.querySelector("[data-testid$='-none']")).toBeNull();
    expect(grid.querySelectorAll("tbody input")).toHaveLength(3 + 3 * MACDH_PAIRS.length);
    // v51's columns (v53's too) with no `limited`: six boxes under 1時間 and the all-symbols row's one, as v40's
    cleanup();
    render(<SignalAlertSettings call={async () => settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V51 } } })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid51 = screen.getByTestId("signal-alerts-grid");
    expect([...grid51.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "1時間"]);
    for (const p of MACDH_PAIRS) expect(box(`signal-alert-macdx-${p}-1h`).tagName, p).toBe("INPUT");
    expect(grid51.querySelector("[data-testid$='-none']")).toBeNull();
    expect(grid51.querySelectorAll("tbody input")).toHaveLength(1 + MACDH_PAIRS.length);
    // v52's columns (15分 and 1時間) with no `limited`: the cross product, twelve boxes and the all-symbols row's two
    cleanup();
    render(<SignalAlertSettings call={async () => settings({ indicator: { ...indicator, macdx: { pairs: MACDH_PAIRS, intervals: MACDX_COLS_V52 } } })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    const grid52 = screen.getByTestId("signal-alerts-grid");
    expect([...grid52.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual([ja.alerts.pairHeader, "15分", "1時間"]);
    for (const p of MACDH_PAIRS) for (const iv of ["15min", "1h"]) expect(box(`signal-alert-macdx-${p}-${iv}`).tagName, `${p} ${iv}`).toBe("INPUT");
    expect(grid52.querySelector("[data-testid$='-none']")).toBeNull();
    expect(grid52.querySelectorAll("tbody input")).toHaveLength(2 + 2 * MACDH_PAIRS.length);
  });

  // section 5: "The `stockmacd` grid is unchanged (one 15分 column)"; v42 (research/allstocks-prod-spec.md 6.3, section
  // 9): its header is 「銘柄」 / "Stock" (not 「通貨ペア」), still no "—"
  it("leaves the stock MACD's grid as it was: one 15分 column, a box a share, no \"—\"; v42: its header 「銘柄」 / \"Stock\"", async () => {
    const stockIndicator = { ...indicator, rules: ["qtrend", "ultra", "macdx", "stockmacd"], stockmacd: { pairs: ["AAPL", "7203.T"], intervals: ["15min"] } };
    render(<SignalAlertSettings call={async () => settings({ indicator: stockIndicator })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    const grid = screen.getByTestId("signal-alerts-grid");
    expect([...grid.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual(["銘柄", "15分"]);
    expect(ja.alerts.stockmacdHeader).toBe("銘柄");
    expect(box("signal-alert-stockmacd-AAPL-15min").tagName).toBe("INPUT");
    expect(box("signal-alert-stockmacd-7203.T-15min").tagName).toBe("INPUT");
    expect(grid.querySelector("[data-testid$='-none']")).toBeNull();
    cleanup();
    render(<SignalAlertSettings call={async () => settings({ indicator: stockIndicator })} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    const gridEn = screen.getByTestId("signal-alerts-grid");
    expect([...gridEn.querySelectorAll("thead th")].map((e) => e.textContent)).toEqual(["Stock", en.alerts.intervals["15min"]]);
    expect(gridEn.querySelector("[data-testid$='-none']")).toBeNull();
    // (the other rules keep 「通貨ペア」 / "Pair")
    expect([ja.alerts.pairHeader, en.alerts.pairHeader]).toEqual(["通貨ペア", "Pair"]);
  });

  it("shows RSI + SAR's record on its own tab only: not under the MACD tab, nor ULTRA's or Q-Trend's (a fixture that has a record, so the check can fail)", async () => {
    const big = { n: 40, wins: 14, losses: 24, expired: 2, open: 0, winRate: 0.35, meanR: -0.1, ciR: 0.4, sumR: -4 };
    const performance = { days: 365, mine: big, all: big, costly: big, byTf: {}, backtest: null, gainz: null };
    render(<SignalAlertSettings call={async () => withMacdx({ performance })} />);
    // RSI + SAR first: its record is there
    expect(await screen.findByTestId("signal-alerts-record")).toBeTruthy();
    for (const k of ["macdx", "ultra", "qtrend"]) {
      fireEvent.click(screen.getByTestId(`signal-alerts-rule-${k}`));
      expect(screen.queryByTestId("signal-alerts-record"), k).toBeNull();
    }
    fireEvent.click(screen.getByTestId("signal-alerts-rule-rsi_sar"));
    expect(screen.getByTestId("signal-alerts-record")).toBeTruthy();
  });

  it("against a server that sends no charts for the rule, says so instead of drawing an empty table (the other tabs still work)", async () => {
    render(<SignalAlertSettings call={async () => settings({ indicator: { ...indicator, macdx: undefined } })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect(screen.getByTestId("signal-alerts-macdx-unavailable").textContent).toContain("まだ使えません");
    expect(screen.queryByTestId("signal-alerts-grid")).toBeNull();
    // the others are as they were
    fireEvent.click(screen.getByTestId("signal-alerts-rule-ultra"));
    expect(screen.queryByTestId("signal-alerts-macdx-unavailable")).toBeNull();
    expect(screen.getByTestId("signal-alert-ultra-USD/JPY-5min")).toBeTruthy();
    // and a server that sends the rule an empty list is told the same
    cleanup();
    render(<SignalAlertSettings call={async () => settings({ indicator: { ...indicator, macdx: { pairs: [], intervals: ["5min"] } } })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect(screen.getByTestId("signal-alerts-macdx-unavailable")).toBeTruthy();
  });

  it("the MACD pane's note on the chart names the fade, the card's intro names all five kinds, and the FAQ says of the fade what section 5 does", async () => {
    // (v55: v54's texts, the screen's with V55's swaps put back, view54: the checks below hold them; v55's own are pinned in
    // "v55: the screen's own texts")
    const ja54 = view54(ja, "ja");
    const en54 = view54(en, "en");
    expect(ja.chart.macd.note).not.toContain("サインの判定には使っていません");
    expect(ja.chart.macd.note).toContain("メール通知の「MACD の逆張り」と「株の MACD」だけが、この MACD（12・26・9）を使います。");
    expect(en.chart.macd.note).not.toContain("no signal uses it");
    expect(en.chart.macd.note).toContain("only the \"MACD fade\" and \"Stock MACD\" email alerts do.");
    expect(ja.chart.macd.note).not.toContain("MACD の流れ");
    expect(en.chart.macd.note).not.toContain("MACD ride");
    expect(ja54.alerts.intro("a@b.c")).toContain("・ULTRA・MACD の逆張り・流動性狩り＋EMAクロス）");
    expect(ja54.alerts.introNoEmail).toContain("・ULTRA・MACD の逆張り・流動性狩り＋EMAクロス）");
    expect(en54.alerts.intro("a@b.c")).toContain("ULTRA, MACD fade or Liquidity sweep + EMA cross)");
    expect(en54.alerts.introNoEmail).toContain("ULTRA, MACD fade or Liquidity sweep + EMA cross)");
    // v43: the five pairs are judged at the reads 0, 1 and 3 minutes after the 5-minute close, gold between 1 and 30
    // minutes after the 1-hour close, and how long the fade's mail takes to arrive is not measured (v41 per pair: USD/JPY
    // and AUD/USD at 0, 1 and 3 minutes after the 15-minute close, EUR/JPY, AUD/JPY and EUR/USD at 0, 3 and 5 minutes
    // after the 1-hour close); the lead's arrival time (「足が確定してから数分で届きます」 / "It arrives a few minutes after
    // the bar closes"), never measured, is gone. v51: the five pairs at the reads 0, 3 and 5 minutes after the 1-hour
    // close (gmoIntervalsDue's 1-hour reads, pinned to the function in the notes' test below), gold as v50. v52: and
    // gold between 1 and 15 minutes after the 15-minute close. v53 (the owner, 2026-12-11: 「金の15分足取り消して」):
    // v51's words again, gold's 1-hour window alone. v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」): gold
    // between 1 and 20 minutes after the 30-minute close (v48's words, V54.timing)
    expect(ja54.alerts.intro("a@b.c")).toContain("足が確定した後の読み込みで判定して送ります（MACD の逆張りは、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、金は30分足の確定の1分後から20分後までの間に判定して送ります。実際に何分で届くかは測っていません）。");
    expect(en54.alerts.intro("a@b.c")).toContain("It is judged and sent at a read after the bar closes (the MACD fade is judged and sent on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 1-hour close and 3 and 5 minutes after, and on gold between 1 and 20 minutes after the 30-minute close; how long it takes to arrive has not been measured).");
    for (const [d, lang] of [[ja54, "ja"], [en54, "en"]] as const) {
      expect(d.alerts.intro("a@b.c")).toContain(V54.timing[lang][0][1]);
      expect(d.alerts.intro("a@b.c")).not.toContain(V54.timing[lang][0][0]);
      expect(d.alerts.intro("a@b.c")).not.toContain(V52.timing[lang][0][1]);
      expect(d.alerts.intro("a@b.c")).not.toMatch(/15分足の確定の1分後|15-minute close/);
    }
    // (v50's words, the pairs on 5-minute and EUR/JPY on 15-minute bars, are gone)
    expect(ja54.alerts.intro("a@b.c")).not.toContain(V51.timing.ja[0][0]);
    expect(en54.alerts.intro("a@b.c")).not.toContain(V51.timing.en[0][0]);
    expect(ja54.alerts.intro("a@b.c")).not.toContain("数分で届きます");
    expect(en54.alerts.intro("a@b.c")).not.toContain("a few minutes");
    for (const t of [ja54.alerts.intro("a@b.c"), ja54.alerts.introNoEmail]) expect(t).not.toMatch(/MACD の流れ|2通目|96%/);
    for (const t of [en54.alerts.intro("a@b.c"), en54.alerts.introNoEmail]) expect(t).not.toMatch(/MACD ride|email 2|96%/);
    // the FAQ: the chart list and when the emails arrive name the fade (v9's email-2 parenthesis gone); its numbers are
    // in the settings' notes
    const faq = (d: typeof ja | typeof en) => d.lp.faqs.map((x: { q: string; a: string }) => `${x.q} ${x.a}`).join("\n");
    // (v51: the five pairs and gold on 1-hour bars; v52: and gold's 15-minute bars; v53: v51's again; v54: the five
    // pairs' 1-hour bars and gold's 30-minute bars)
    expect(faq(ja54)).toContain("MACD の逆張りのサインをドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足と、金の30分足から選べます。");
    expect(faq(en54)).toContain("and for the MACD fade signals on the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and the 30-minute bars of gold.");
    for (const [d, lang] of [[ja54, "ja"], [en54, "en"]] as const) {
      expect(faq(d)).not.toContain(V52.pairs[lang][0][1]);
      expect(faq(d)).not.toContain(V54.pairs[lang][0][0]);
    }
    expect(faq(ja54)).not.toContain(V51.pairs.ja[0][0]);
    expect(faq(en54)).not.toContain(V51.pairs.en[0][0]);
    // (v53, the owner, 2026-12-11: 「あとすべての判断1時間足にして」: every share at its 1-hour closes, not v44 to v52's
    // per-share charts; the Tokyo delay as measured on 2026-11-06 on the 1-hour reads, docs §8.141)
    expect(faq(ja54)).toContain(
      "足が確定した後の読み込みで判定して送ります（MACD の逆張りは、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、金は30分足の確定の1分後から20分後までの間に、株はどの銘柄も1時間足の確定の後の読み込みで判定して送ります。日本株は Yahoo の値段が約15分遅れて届くため、確定の15分ほど後です（2026-11-06 に、1時間足の読み込みで測りました）。MACD の逆張りが実際に何分で届くかは測っていません）。",
    );
    expect(faq(en54)).toContain(
      "It is judged and sent at a read after the bar closes (the MACD fade is judged and sent on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD at the reads right after the 1-hour close and 3 and 5 minutes after, on gold between 1 and 20 minutes after the 30-minute close, and on every stock at a read after each 1-hour close; Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come some 15 minutes after the close (measured on 2026-11-06, on the 1-hour reads); how long the MACD fade's emails take to arrive has not been measured).",
    );
    // the old leads are gone
    expect(faq(ja54)).not.toContain("足が確定してから数分で届きます");
    expect(faq(en54)).not.toContain("Within minutes of the bar closing");
    expect(faq(ja54)).toContain("Q-Trend・ULTRA・MACD の逆張り・流動性狩り＋EMAクロスは、この時間もメールします。");
    expect(faq(en54)).toContain("Q-Trend, ULTRA, MACD fade and liquidity sweep + EMA cross are emailed at those hours too.");
    // (v46: EUR/JPY's emails on 15-minute bars, a timeframe measured; v51: the five pairs' emails on 1-hour bars, the
    // numbers the earlier rule's, the emails' current rule not measured yet)
    expect(faq(ja54)).toContain("MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。5ペアのメールは1時間足で判定しますが、測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。");
    expect(faq(en54)).toContain("The MACD fade has its own numbers, measured on the five pairs only, on 15-minute and on 1-hour bars, in the settings' notes. Its emails on the five pairs are judged on 1-hour bars, but those numbers are the earlier rule's; the emails' current rule has not been measured yet.");
    expect(faq(ja54)).toContain(V51.win.ja[0][1]);
    expect(faq(en54)).toContain(V51.win.en[0][1]);
    expect(faq(ja54)).not.toContain(V51.win.ja[0][0]);
    expect(faq(en54)).not.toContain(V51.win.en[0][0]);
    // v43: the closes the fade is judged at, in 「他のツールと何が違いますか？」 (v46: EUR/JPY's 15-minute closes; v51: the
    // five pairs' and gold's 1-hour closes; v52: and gold's 15-minute closes; v53: v51's again; v54: the five pairs'
    // 1-hour closes and gold's 30-minute closes)
    expect(faq(ja54)).toContain("（MACD の逆張りも、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足、金は30分足の確定で判定します）");
    expect(faq(en54)).toContain("(the MACD fade too, at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute closes on gold)");
    expect(faq(ja54)).toContain(V54.other.ja[0][1]);
    expect(faq(en54)).toContain(V54.other.en[0][1]);
    for (const [d, lang] of [[ja54, "ja"], [en54, "en"]] as const) {
      expect(faq(d)).not.toContain(V52.other[lang][0][1]);
      expect(faq(d)).not.toContain(V54.other[lang][0][0]);
    }
    expect(faq(ja54)).not.toContain(V51.other.ja[0][0]);
    expect(faq(en54)).not.toContain(V51.other.en[0][0]);
    // (the sales page's honesty section, likewise: v51's words, not v50's; src/test/landing.test.tsx holds it whole)
    expect(ja54.lp.honestBody).toContain(V51.honest.ja[0][1]);
    expect(en54.lp.honestBody).toContain(V51.honest.en[0][1]);
    expect(ja54.lp.honestBody).not.toContain(V51.honest.ja[0][0]);
    expect(en54.lp.honestBody).not.toContain(V51.honest.en[0][0]);
    expect(faq(ja54)).not.toContain("ペアごとに15分足か1時間足の確定で判定します");
    expect(faq(en54)).not.toContain("at 15-minute or 1-hour closes, by pair");
    expect(faq(ja54)).toContain("金・株と、流動性狩り＋EMAクロスは、まだ測っていません");
    expect(faq(en54)).toContain("Gold, stocks and the liquidity sweep + EMA cross have not been measured.");
    // the sales page quotes no number (src/test/landing.test.tsx, which also pins its three texts on the fade word for
    // word): what the numbers cannot hide is said without one (〔adverse〕 of section 5, chosen per chart: on 15-minute
    // bars below no signal and below the other way, a pair's mean below zero, trades left open at a loss at the end of
    // the period)
    expect(faq(ja54)).toContain("15分足では、合図なしで入った時より、1回あたりの平均が低くありました。15分足では、同じ合図で逆向きに入った時より、1回あたりの平均が低くありました。5ペアのうち、1回あたりの平均がマイナスのペアがありました。測った期間の終わりに、含み損のまま残っていた取引がありました。");
    expect(faq(en54)).toContain("On 15-minute bars, its mean a trade was below entering with no signal. On 15-minute bars, its mean a trade was below entering the other way on the same signals. On some of the five pairs its mean a trade was below zero. At the end of the period measured, some trades were still open at an unrealised loss. ");
    for (const d of [ja, en]) {
      // neither v9's numbers nor the fade's: the four forbidden-number patterns of research/macdfade15min-prod-spec.md
      // 3.5 (both charts' runs of record, v40's run, the durations, the per-pair comparison, docs 8.155 and 8.156)
      // (but the plan's own price, 12,800 yen a month)
      const said = faq(d).replace(/月額12,800円|¥12,800 a month/, "");
      expect(said).not.toBe(faq(d));
      expect(said).not.toMatch(/801|800|429|96\s?%/);
      for (const p of FORBIDDEN_NUMBERS) expect(said, p.source.slice(0, 30)).not.toMatch(p);
      expect(faq(d)).not.toMatch(/MACD の流れ|MACD ride|2通目|email 2/);
      expect(faq(d)).not.toContain("山・谷");
      expect(faq(d)).not.toContain("peak/valley");
      expect(BACK_JA.test(faq(d))).toBe(false);
      expect(BACK_EN.test(faq(d))).toBe(false);
    }
  });

  // the MACD fade's notes (research/macdfade1h-prod-spec.md section 5, item by item, the same order; v41's per-pair
  // rewrites, research/macdfade15min-prod-spec.md section 5, pinned to that file in the describe below): each pair's
  // chart and when its closes are judged; gold's bars as v40's; the rule and the fade side; the zoom, pane-margin and
  // unrounded notes naming 96% only; the two measured paragraphs' notes' version (4.5) word for word, the 15-minute run's
  // then the 1-hour run's, then gold not measured; ULTRA's; no take-profit and no stop price, whose choices, nothing
  // recorded; the weekend; gold's quiet bars as v40's
  it("says in the notes what the one email is, when it is judged, the measured numbers of both charts (the notes' version of 4.5, five pairs only), and that it comes apart from ULTRA's", async () => {
    // (v55: v54's texts, the screen's with V55's swaps put back, view54: the checks below hold them; v55's own are pinned in
    // "v55: the screen's own texts")
    const ja54 = view54(ja, "ja");
    const en54 = view54(en, "en");
    render(<SignalAlertSettings call={async () => withMacdx()} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    // (v55: the screen shows v55's text; v54's, view54's, is held below)
    expect(screen.getByTestId("signal-alerts-notes").textContent).toBe(ja.alerts.macdxNotes.join(""));
    const notes = ja54.alerts.macdxNotes.join("");
    const items = ja54.alerts.macdxNotes;
    // v9's 16 items: 5 went (the notice, email 2, the catch-up, the band, v9's numbers), 2 came in their place; v41 per
    // pair adds the 1-hour run's paragraph after the 15-minute run's
    expect(items).toHaveLength(14);
    expect(en54.alerts.macdxNotes).toHaveLength(14);
    expect(ja.alerts.macdxNotes).toHaveLength(14);
    // rewritten (v43): each chart (the five pairs on 5 minutes, gold on 1 hour; v46: four pairs on 5 minutes, EUR/JPY
    // on 15), and when its closes are judged (the pairs at the reads 0, 1 and 3 minutes after each close, gold from 1
    // to 30 minutes after the close); how long the mail takes is not measured; and the charts before the move (v41's
    // 〔switch〕, 2026-11-20, among them; v46: EUR/JPY on 5 minutes before 2026-11-30)
    // v49: and the switch from 96% to 100% at its end
    // v50: gold on 1 hour again (its chart, its window, v48's switch in the past and v50's own sentence at the end)
    // v51: the five pairs on 1 hour too, read 0, 3 and 5 minutes after each hour; EUR/JPY's 15-minute days in the past;
    // v51's own sentence at the end, which says the 100% rule on their 1-hour bars is not measured either
    // v52: gold on 1 hour and 15 minutes, with its own sentence at the end (V52_NOTE0). v53 (the owner, 2026-12-11:
    // 「金の15分足取り消して」): v51's again, gold on 1 hour only, with v53's own sentence after v51's (V53_NOTE0_ADD),
    // which puts gold's 15-minute days in the past and says the 100% rule on them was not measured. v54 (the owner,
    // 2026-12-11: 「やっぱり金は30分足で判断して」): v53's with gold on 30 minutes only (its window 1 to 20 minutes), its
    // 1-hour days of 7 to 11 December in the past (V54_GOLD1H_WAS) and v54's own sentence at the end (V54_NOTE0_ADD),
    // which says the 100% rule on 30-minute bars is not measured either
    expect(items[0]).toBe(V54_NOTE0.ja);
    expect(items[0]).not.toBe(V53_NOTE0.ja);
    expect(items[0]).not.toBe(V52_NOTE0.ja);
    expect(items[0].endsWith(`${V51_NOTE0_ADD.ja}${V53_NOTE0_ADD.ja}${V54_NOTE0_ADD.ja}`)).toBe(true);
    expect(V54_NOTE0_ADD.ja).toContain("2026年12月11日〈UTC〉から、また30分足で判定しています");
    expect(V54_NOTE0_ADD.ja).toContain("1時間足のメールはやめました");
    expect(V54_NOTE0_ADD.ja).toContain("30分足に変えた後の100%の決まりも測っていません");
    expect(items[0]).toContain("金は、2026年12月7日〈UTC〉から12月11日〈UTC〉まで、また1時間足で判定していました（1時間足に戻した後の100%の決まりも測っていません）。");
    expect(items[0]).not.toContain(V50_NOTE0_ADD.ja);
    expect(V53_NOTE0_ADD.ja).toContain("15分足の100%の決まりは測っていません");
    expect(V53_NOTE0_ADD.ja).toContain("2026年12月10日〈UTC〉から12月11日〈UTC〉まで");
    expect(V53_NOTE0_ADD.ja).toContain("判定していました");
    expect(items[0]).not.toContain(V52_NOTE0_ADD.ja);
    expect(items[0]).not.toContain("15分足の確定の1分後");
    expect(items[0]).not.toBe(V50_NOTE0.ja);
    expect(items[0]).toContain(`（2026年11月18日から${SWITCH_JA}〈UTC〉までは1時間足）`);
    expect(items[0].startsWith("ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足だけで、金は30分足だけで判定します（")).toBe(true);
    expect(items[0]).toContain("足が確定した後、5ペアは確定の直後・3分後・5分後（毎時0分・3分・5分）の読み込みで、金は確定の1分後から20分後までの間に判定して送ります（実際に何分で届くかは測っていません）。");
    expect(items[0]).toContain(V51_EURJPY_WAS.ja[1]);
    expect(items[0]).not.toContain(V51_EURJPY_WAS.ja[0]);
    expect(items[0]).toContain(V51_NOTE0_ADD.ja);
    expect(V51_NOTE0_ADD.ja).toContain("1時間足に変えた後の100%の決まりも測っていません");
    // the minutes the note names are the function's 1-hour reads (indicators.ts gmoIntervalsDue): 0, 3 and 5 past each
    // hour, the reads 「確定の直後・3分後・5分後」 of the hour's close
    const hourReads = Array.from({ length: 60 }, (_, m) => m).filter((m) => gmoIntervalsDue(Date.UTC(2026, 11, 8, 10, m)).includes("1h"));
    expect(hourReads).toEqual([0, 3, 5]);
    expect(items[0]).toContain(`（毎時${hourReads.map((m) => `${m}分`).join("・")}）`);
    expect(en54.alerts.macdxNotes[0]).toContain(`(${hourReads.slice(0, -1).join(", ")} and ${hourReads.at(-1)} minutes past each hour)`);
    // gold's Twelve Data notes, v40's word for word (re-read until half an hour after the close). v48 and v49: gold's
    // 30-minute bars were Twelve Data's own series, kept by the server only, re-read until 20 minutes after the close;
    // v50: v40's words again. v54: v49's again (gold's own 30-minute series, the app's 30-minute gold chart made of
    // 15-minute bars, not checked to be the same; the server's kept 30-minute bars; 20 minutes)
    expect(items[1]).toContain("金の足は Twelve Data のものです（GMOコインに金がないため。");
    expect(items[1]).toContain("足は小数2桁に丸めた値で、MACD もその値で計算します");
    expect(items[1]).toContain("金の30分足は、Twelve Data の30分足をそのまま読みます（アプリの金の30分足のチャートは Twelve Data の15分足2本ずつから作っていて、同じ足になるはずですが、確かめていません）。");
    expect(items[1]).toContain("確定の1分後から判定します。足は、サーバーが前に読んで保存した30分足にその足があればそれを使い、なければ Twelve Data から読みます。");
    expect(items[1]).not.toContain("すでに保存されている足（チャートや、サーバーの前回までの確認が読んで保存したもの）");
    expect(items[1]).toContain("Twelve Data の1日の読み込み回数は、チャートや金のほかの通知と分け合っています。1日の上限に達した日は、足を読めずに、金のメールが出ないことがあります");
    expect(items[1]).toContain("読めたのに足がまだ無い時は、確定の約4分後にもう1回だけ読み、それでも無ければその足は送りません");
    expect(items[1]).toContain("読み込みそのものが失敗した時は、確定から20分まで、1〜3分おきに読み直します。確定から20分を過ぎた足は送りません。");
    expect(items[1]).not.toContain("確定から30分");
    expect(items[1]).not.toContain("次の足が確定するまで");
    expect(items[1]).toBe(fwd43(back43(items[1], V48.notes1.ja), V48.notes1.ja));
    expect(items[2]).toBe("金の足は、確定の直後（数秒後〜1分後）に読んだ足が、あとで読み直した足と同じかは、まだ確かめていません。金の30分足を、本番で確定の何秒後に送るかも、まだ見ていません。");
    // rewritten: the rule of 2.1-2.2 and the fade side; one email a bar, none more while the line stays, no skip; the price
    expect(items[3]).toBe(
      "確定した足で、青い線（MACD）が、その足までの新しい120本の MACD の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は売り、枠の下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった時は買いです（どちらも0の線から測ります。上の端で売り、下の端で買いの、逆張りの向きです）。" +
        "枠の上の端は、その120本の青い線・オレンジの線（シグナル）・棒（ヒストグラム）のうち一番高い値で、どれも0より上に無い時は0です。下の端は一番低い値で、どれも0より下に無い時は0です（チャートの MACD の枠と同じ決め方です）。" +
        "端がオレンジの線や棒で決まっている時は、青い線がその100%まで行かないと出ません。100%の所に届いたかは、青い線だけで見ます（オレンジの線と棒は、端を決めるのにだけ使います）。" +
        "MACD は、判定する足で終わる600本の足から計算し、一つ前の足の終わりも、同じ600本の中で見ます。オレンジの線とのクロスは待ちません。" +
        "メールは1つの足で1通だけです。青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。" +
        "入りの値段は、5ペアは、売りはその足の終値の売値、買いは買値で、金はその足の終値です（金には売値・買値の別はありません）。ほかのペアは選べません。",
    );
    // stay: the zoom note; the pane-margin and unrounded notes naming 100% only, the pane-margin note's last sentence the
    // closed bars'
    expect(items[4]).toBe("チャートを拡大・縮小すると MACD の枠の高さは変わりますが、メールはいつも新しい120本で決めます。チャートの MACD は、チャートが読んだ足から計算するので、メールの600本で出した値とわずかに違うことがあります。");
    expect(items[5]).toBe(
      "チャートは、MACD の枠を描く時に、上と下に枠の高さの8%ずつ余白を足しますが、メールの枠の端には、この余白を入れていません。そのため、画面で青い線が、描かれた枠の端から見て、メールの100%の所より内側に見えることがあります。また、チャートは作っている途中の足（まだ確定していない足）も入れて枠を決めます。メールは、確定した足までの新しい120本で決めます。",
    );
    expect(items[6]).toBe("青い線と100%の所は、丸めない値で比べます。チャートは MACD を丸めて見せる（円のペアは小数3桁、金は小数2桁）ので、100%の所のすぐ手前は、画面では届いて見えても出ないことがあります。");
    // in place of v9's numbers: the two measured paragraphs' notes' version (4.5), word for word as the function's shared
    // code builds them, [7] the 15-minute run's (44535888012) and [8] the 1-hour run's (44555599946), each with its
    // 〔mailedOn〕; then gold not measured (no number)
    // (v51: v51's 〔mailedOn〕, the five pairs' emails all on 1-hour bars; v43 to v50's gone)
    expect(items[7]).toBe(FADE_MEASURED_NOTES_V54["15min"].ja);
    expect(ja.alerts.macdxNotes[7]).toBe(FADE_MEASURED_NOTES["15min"].ja);
    expect(items[7]).toContain(`確定した15分足、スプレッド込み、docs §8.156）。${V51_MAILED_ON["15min"].ja}`);
    expect(items[7]).not.toContain(V43_MAILED_ON["15min"].ja);
    expect(items[7]).toContain("合図は6,006回、うち5,926回が+10 pips に届きました。80回は2026年11月10日 21:00（UTC）の時点でまだ届いておらず、その含み損益は合わせて-44,784.5 pips（マイナスが損）");
    expect(items[8]).toBe(FADE_MEASURED_NOTES_V54["1h"].ja);
    expect(ja.alerts.macdxNotes[8]).toBe(FADE_MEASURED_NOTES["1h"].ja);
    expect(items[8]).toContain(`確定した1時間足、スプレッド込み、docs §8.156）。${V51_MAILED_ON["1h"].ja}`);
    expect(items[8]).not.toContain(V43_MAILED_ON["1h"].ja);
    expect(items[8]).toContain("合図は1,490回、うち1,468回が+10 pips に届きました。22回は2026年11月10日 21:00（UTC）の時点でまだ届いておらず、その含み損益は合わせて-9,820.9 pips（マイナスが損）");
    for (const k of [7, 8]) {
      // v49: entered by the earlier 96% rule (the measured one), not the email's
      expect(items[k]).toContain("前の96%の決まりで足の終値で入り、");
      expect(items[k]).not.toContain("メールの決まりで");
      expect(items[k]).not.toContain("このメールの決まりで");
      expect(items[k]).not.toContain("このメールでは判定しないので");
    }
    expect(items[9]).toBe("金では測っていません（足は Twelve Data のもので、売値・買値の別はありません）。上の2つの数字（15分足と1時間足）は5ペアのもので、金には当てはまりません。");
    expect(items[9]).not.toMatch(/pips|回|%/);
    // stay: ULTRA's
    expect(items[10]).toBe("ULTRA のメールとは別に届きます。両方をオンにすると、同じ時刻に2通届くことがあります。");
    // rewritten: no take-profit and no stop price, how the rule is built and not advice; whose choices (v43: the
    // timeframes, named; the pane 120 bars of the timeframe, 10 hours on 5-minute bars, not named a choice; v51: the one
    // timeframe, the five pairs' and gold's 1-hour bars, and the pane the 1-hour chart's newest 120 bars, 120 hours);
    // nothing recorded
    expect(items[11]).toBe(`${NO_TP_JA}${OWNER_NOTES_JA}通知は注文の指示ではありません。届いたサインの成績（+10 pips に届いたかどうかも）は、記録も表示もしていません。`);
    // (v54: V54's swaps made on v51's, which V51's made on v50's)
    for (const [was, now] of V54.notes11.ja) {
      expect(items[11]).toContain(now);
      expect(items[11]).not.toContain(was);
    }
    for (const [was, now] of V51.notes11.ja) {
      expect(back43(items[11], V54.notes11.ja)).toContain(now);
      expect(items[11]).not.toContain(was);
    }
    // rewritten (v41, the fifth review): the weekend's last bar per chart on GMO's bars, the same in US summer and winter
    // time; gold's quiet bars v40's word for word (its 1-hour bars)
    expect(items[12]).toContain("金曜 21:00 UTC（日本時間 土曜 6:00）以後、日曜 22:00 UTC（日本時間 月曜 7:00）より前に確定する足は判定しない");
    // (v43: the 5-minute chart's last bar, seen on one US-summer Friday only; v51: the five pairs' 1-hour chart's,
    // 20:00-21:00 UTC on Friday in summer and winter time alike, v41's words for the pairs then on 1-hour bars)
    expect(items[12]).toContain("週末の前の最後の足は判定されません（GMO の足では、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）。");
    expect(items[12]).not.toContain(V51.notes12.ja[0][0]);
    expect(items[12]).not.toMatch(/5本|2本|5分足|15分足/);
    expect(items[13]).toContain("金は、毎日の休み（1時間）の足と、日曜に市場が開く前の足（日曜 22:00 UTC 以後に確定するもの）にも、Twelve Data がほとんど動かない足を返すので、それらの足は判定します");
    expect(items[13]).toContain("金曜の引け後の1本と、日曜の市場が開く前の数時間の足（日曜 22:00 UTC より前に確定するもの）は、判定はしませんが、MACD の計算と、新しい120本には入ります");
    // (v48 and v49: seen on gold's 1-hour bars, not on its 30-minute bars; v50: v40's words again; v54: v48's again)
    expect(items[13]).toContain("これは、保存された1時間足（2026年8月16日〜10月12日、米国の夏時間）で見たことで、金の30分足では見ていません。");
    expect(items[13]).not.toContain("これは、保存された足（");
    // what went: v9's two emails, the notice, the minute checks, the catch-up, the band, v9's numbers; and older rules'
    for (const no of ["90%", "1通目", "2通目", "知らせを", "毎分", "帯", "持ち続ける", "§8.150", "§8.149", "801回", "+0.19", "−323.6", "95%", "山・谷", "0.190", "ULTRA と同じ", "損切り・利確の目安", "損切りも目標もありません", "MACD の流れ"]) {
      expect(notes, no).not.toContain(no);
    }
    expectFadeGuards(notes, "ja", "the notes");
    // v53: none of V52's words in the notes it changed ([1] the 15-minute window, [2] the 15-minute alerts, [10] the
    // two mails at the full hour, [11] gold's 15-minute bars and their pane, [13] the 15-minute quiet bars), held on
    // v53's notes (v54: V54's swaps put back, view53); v54: V54's words in [1], [2], [11] and [13]
    const items53 = view53(ja, "ja").alerts.macdxNotes;
    for (const [k, key] of Object.entries(V52_NOTES)) {
      for (const [was, now] of V52[key].ja) {
        expect(items53[Number(k)], `${k} ${key}`).toContain(was);
        expect(items53[Number(k)], `${k} ${key}`).not.toContain(now);
        expect(items[Number(k)], `${k} ${key}`).not.toContain(now);
      }
    }
    for (const [k, key] of Object.entries(V54_NOTES)) {
      for (const [was, now] of V54[key].ja) {
        expect(items[Number(k)], `${k} ${key}`).toContain(now);
        expect(items[Number(k)], `${k} ${key}`).not.toContain(was);
      }
    }
  });

  // v41 per pair (research/macdfade15min-prod-spec.md section 5): the all-symbols row has a box under each timeframe, and
  // each ticks the pairs offered there (v43: the 5分 one the five pairs, the 1時間 one gold; v51: one box, 1時間, the
  // five pairs and gold together; v52: and a 15分 one, gold alone); never a chart the rule is not offered on (the
  // function refuses a set_many holding one, 3.2 item 6)
  it("v54's block (v55: a v54 server's): v54: the all-symbols row's two boxes: 30分 follows gold alone, 1時間 the five pairs (v51 and v53: one box, 1時間, the five pairs and gold together; v43 to v50: its 5分 box the five pairs, v46 to v50 the four, and its 1時間 box gold; v48 and v49: its 30分 box gold, as v54)", async () => {
    // a server that keeps what it is sent
    let subs: Array<{ pair: string; interval: string; rule: string }> = [];
    const call = vi.fn(async (body: Record<string, unknown>) => {
      if (body.action === "set_many") {
        const charts = body.charts as Array<{ pair: string; interval: string }>;
        subs = subs.filter((s) => !charts.some((c) => c.pair === s.pair && c.interval === s.interval));
        if (body.on) subs = [...subs, ...charts.map((c) => ({ ...c, rule: "macdx" }))];
      }
      return withMacdx54({ subscriptions: subs });
    });
    const sets = () => call.mock.calls.filter((c) => c[0].action === "set_many").map((c) => c[0] as { on: boolean; charts: Array<{ pair: string; interval: string }> });
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    // the row's two boxes (no 5分 or 15分 box), clear: nothing followed
    for (const iv of ["5min", "15min"]) expect(screen.queryByTestId(`signal-alert-macdx-all-${iv}`), iv).toBeNull();
    for (const iv of MACDX_COLS_V54) {
      expect(box(`signal-alert-macdx-all-${iv}`).checked, iv).toBe(false);
      expect(box(`signal-alert-macdx-all-${iv}`).indeterminate, iv).toBe(false);
    }
    // the 1時間 box: the five pairs, each on its 1-hour chart, in the table's order (not gold)
    fireEvent.click(box("signal-alert-macdx-all-1h"));
    await waitFor(() => expect(call).toHaveBeenCalledWith(expect.objectContaining({ action: "set_many", rule: "macdx", on: true, lang: "ja" })));
    expect(sets()).toHaveLength(1);
    expect(sets()[0].charts).toEqual(MACDX_ON_1H_V54.map((pair) => ({ pair, interval: "1h" })));
    expect(sets()[0].charts).toHaveLength(5);
    await waitFor(() => expect(box("signal-alert-macdx-all-1h").checked).toBe(true));
    expect(box("signal-alert-macdx-all-1h").indeterminate).toBe(false);
    for (const p of MACDX_ON_1H_V54) expect(box(`signal-alert-macdx-${p}-1h`).checked, p).toBe(true);
    expect(box("signal-alert-macdx-XAU/USD-30min").checked).toBe(false);
    expect(box("signal-alert-macdx-all-30min").checked).toBe(false);
    // the 30分 box: gold alone, on its 30-minute chart
    fireEvent.click(box("signal-alert-macdx-all-30min"));
    await waitFor(() => expect(sets()).toHaveLength(2));
    expect(sets()[1]).toMatchObject({ on: true, charts: [{ pair: "XAU/USD", interval: "30min" }] });
    await waitFor(() => expect(box("signal-alert-macdx-all-30min").checked).toBe(true));
    expect(box("signal-alert-macdx-XAU/USD-30min").checked).toBe(true);
    // untick the 1時間 box: the five off together, gold stays
    fireEvent.click(box("signal-alert-macdx-all-1h"));
    await waitFor(() => expect(sets()).toHaveLength(3));
    expect(sets()[2].on).toBe(false);
    expect(sets()[2].charts).toEqual(sets()[0].charts);
    await waitFor(() => expect(box("signal-alert-macdx-all-1h").checked).toBe(false));
    expect(box("signal-alert-macdx-all-1h").indeterminate).toBe(false);
    for (const p of MACDX_ON_1H_V54) expect(box(`signal-alert-macdx-${p}-1h`).checked, p).toBe(false);
    expect(box("signal-alert-macdx-XAU/USD-30min").checked).toBe(true);
    expect(subs).toEqual([{ pair: "XAU/USD", interval: "30min", rule: "macdx" }]);
    // every chart sent is a pair's own (no gold '1h', no pair '30min')
    for (const s of sets()) for (const c of s.charts) expect(MACDX_LIMITED_V54[c.pair], `${c.pair} ${c.interval}`).toEqual([c.interval]);
  });

  // #345: the owner already follows the five pairs when gold is added (docs §8.118). v41 per pair: gold shared the
  // 1時間 column with EUR/JPY, AUD/JPY and EUR/USD, so that column's box stood part-ticked. v43 to v50: gold was alone
  // on 1時間 and the five on 5分 (v46 to v50: EUR/JPY on 15分), so the 5分 box was ticked and the 1時間 box was not (not
  // part-ticked). v51 to v53: gold shared 1時間 with all five, so with the five ticked and gold not, that box stood
  // part-ticked. v54: gold alone on 30分, the five on 1時間 (as v48 and v49 had gold alone on 30分): the 1時間 box ticked,
  // the 30分 one clear (not part-ticked); a click on it ticks gold, and takes none of the five off
  it("v54's block (v55: a v54 server's): v54: with the five pairs ticked on their 1-hour charts and gold not, the 1時間 all-symbols box is ticked and the 30分 one is clear, not part-ticked (gold alone there; v51 to v53: the 1時間 box part-ticked, gold sharing it); a click on the 30分 one ticks gold, the five stay", async () => {
    const five = MACDH_PAIRS.filter((p) => p !== "XAU/USD");
    expect(five).toHaveLength(5);
    const mine = five.map((pair) => ({ ...chartOf54(pair), rule: "macdx" }));
    // (v51 to v54: all five on 1 hour; v46 to v50: EUR/JPY on 15 minutes, the other four on 5)
    expect(mine.filter((r) => r.interval !== "1h")).toEqual([]);
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set_many"
        ? withMacdx54({ subscriptions: [...mine, { pair: "XAU/USD", interval: "30min", rule: "macdx" }] })
        : withMacdx54({ subscriptions: mine })
    );
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect(box("signal-alert-macdx-all-1h").checked).toBe(true);
    expect(box("signal-alert-macdx-all-1h").indeterminate).toBe(false);
    const before = box("signal-alert-macdx-all-30min");
    expect(before.checked).toBe(false);
    expect(before.indeterminate).toBe(false);
    for (const p of five) expect(box(`signal-alert-macdx-${p}-1h`).checked, p).toBe(true);
    expect(box("signal-alert-macdx-XAU/USD-30min").checked).toBe(false);
    fireEvent.click(before);
    await waitFor(() => expect(call).toHaveBeenCalledWith(expect.objectContaining({ action: "set_many", rule: "macdx", on: true, lang: "ja" })));
    const sent = call.mock.calls.find((c) => c[0].action === "set_many")![0] as { charts: Array<{ pair: string; interval: string }> };
    // the column's one (gold), on its own chart
    expect(sent.charts).toEqual([{ pair: "XAU/USD", interval: "30min" }]);
    await waitFor(() => expect(box("signal-alert-macdx-XAU/USD-30min").checked).toBe(true));
    const after = box("signal-alert-macdx-all-30min");
    expect(after.checked).toBe(true);
    expect(after.indeterminate).toBe(false);
    expect(box("signal-alert-macdx-all-1h").checked).toBe(true);
    for (const p of five) expect(box(`signal-alert-macdx-${p}-1h`).checked, p).toBe(true);
  });

  it("v54's block (v55: a v54 server's): gold's own tick saves under the MACD rule on 30 minutes (v54, as v48 and v49; v50 to v53: on 1 hour; its own chart), gold's 1時間 cell a \"—\" titled with the fade's own key, and ULTRA's gold ticks are another rule's", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set" ? withMacdx54({ subscriptions: [{ pair: "XAU/USD", interval: "30min", rule: "macdx" }] }) : withMacdx54()
    );
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    // (v43 to v50: a "—" under 5分 in gold's row; v51 to v53: no "—"; v54: a "—" under 1時間)
    expect(screen.queryByTestId("signal-alert-macdx-XAU/USD-5min-none")).toBeNull();
    expect(screen.queryByTestId("signal-alert-macdx-XAU/USD-5min")).toBeNull();
    expect(screen.queryByTestId("signal-alert-macdx-XAU/USD-1h")).toBeNull();
    expect(screen.getByTestId("signal-alert-macdx-XAU/USD-1h-none").textContent).toBe("—");
    expect(screen.getByTestId("signal-alert-macdx-XAU/USD-1h-none").getAttribute("title")).toBe(MACDX_OTHER_CHART_JA);
    fireEvent.click(screen.getByTestId("signal-alert-macdx-XAU/USD-30min"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "XAU/USD", interval: "30min", on: true, rule: "macdx", lang: "ja" }));
    await waitFor(() => expect((screen.getByTestId("signal-alert-macdx-XAU/USD-30min") as HTMLInputElement).checked).toBe(true));
    // ULTRA's tick on gold's 1-hour chart is its own (and ULTRA offers gold no 30-minute chart)
    fireEvent.click(screen.getByTestId("signal-alerts-rule-ultra"));
    expect((screen.getByTestId("signal-alert-ultra-XAU/USD-1h") as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByTestId("signal-alert-ultra-XAU/USD-30min")).toBeNull();
  });

  it("v54's block (v55: a v54 server's): without Pro gold cannot be newly ticked under the MACD rule (nor the all-symbols row), but a tick already there can be taken off (v54: gold alone on 30分, so its ticked row makes the 30分 all-symbols box full, and a full box can be taken off as a tick can, as in v43 to v50; v51 to v53: the part-ticked 1時間 box off)", async () => {
    render(
      <SignalAlertSettings
        call={async () => withMacdx54({ allowed: false, subscriptions: [{ pair: "XAU/USD", interval: "30min", rule: "macdx" }] })}
      />
    );
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect(screen.getByTestId("signal-alerts-pro-only")).toBeTruthy();
    expect(box("signal-alert-macdx-XAU/USD-30min").checked).toBe(true);
    expect(box("signal-alert-macdx-XAU/USD-30min").disabled).toBe(false);
    // (v43: the five pairs on 5分; v46: EUR/JPY on 15分; v51 to v54: the five on 1時間): none of the five can be newly
    // ticked, nor their column's all-symbols box
    for (const p of MACDX_ON_1H_V54) {
      expect(box(`signal-alert-macdx-${p}-1h`).checked, p).toBe(false);
      expect(box(`signal-alert-macdx-${p}-1h`).disabled, p).toBe(true);
    }
    expect(box("signal-alert-macdx-all-1h").checked).toBe(false);
    expect(box("signal-alert-macdx-all-1h").disabled).toBe(true);
    expect(box("signal-alert-macdx-all-30min").checked).toBe(true);
    expect(box("signal-alert-macdx-all-30min").indeterminate).toBe(false);
    expect(box("signal-alert-macdx-all-30min").disabled).toBe(false);
  });

  it("v54's block (v55: a v54 server's): without Pro, with the five pairs ticked on their own charts and gold not, gold cannot be newly ticked and the 30分 all-symbols box (v48, v49 and v54; v43 to v47 and v50: the 1時間 one; v51 to v53: the part-ticked 1時間 one) is off, while the five ticks and the full 1時間 box can be taken off (v43 to v50: the full 5分 box)", async () => {
    const five = ["USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"];
    render(<SignalAlertSettings call={async () => withMacdx54({ allowed: false, subscriptions: five.map((pair) => ({ ...chartOf54(pair), rule: "macdx" })) })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect(screen.getByTestId("signal-alerts-pro-only")).toBeTruthy();
    expect(box("signal-alert-macdx-XAU/USD-30min").checked).toBe(false);
    expect(box("signal-alert-macdx-XAU/USD-30min").disabled).toBe(true);
    expect(box("signal-alert-macdx-all-30min").checked).toBe(false);
    expect(box("signal-alert-macdx-all-30min").disabled).toBe(true);
    // v54: the 1時間 box holds the five alone: full, and can be taken off without Pro; there is no 5分 or 15分 box (v43
    // to v50: the five ticked filled them)
    expect(box("signal-alert-macdx-all-1h").checked).toBe(true);
    expect(box("signal-alert-macdx-all-1h").indeterminate).toBe(false);
    expect(box("signal-alert-macdx-all-1h").disabled).toBe(false);
    for (const iv of ["5min", "15min"]) expect(screen.queryByTestId(`signal-alert-macdx-all-${iv}`), iv).toBeNull();
    for (const pair of five) {
      const { interval } = chartOf54(pair);
      expect(interval, pair).toBe("1h");
      expect(box(`signal-alert-macdx-${pair}-${interval}`).checked, pair).toBe(true);
      expect(box(`signal-alert-macdx-${pair}-${interval}`).disabled, pair).toBe(false);
    }
  });

  it("names a MACD alert in the recent list, whatever the rule id's tail", async () => {
    const alerts = [
          // #324: the 1-hour rule's id (v25), and the 5-minute rule's (v23–v24) on the rows mailed before
          { id: "m2", kind: "signal", rule: "macdx_12_26_9_w600_1h_lv8.5p_v2", pair: "USD/JPY", interval: "1h", side: "BUY", closed_at: "2026-10-12T14:00:00.000Z", entry: 158.4, stop: 158.27, target: 158.44, status: "sent", created_at: "2026-10-12T14:00:20.000Z" },
          { id: "m1", kind: "signal", rule: "macdx_12_26_9_w600_n288_k4_2_v1", pair: "USD/JPY", interval: "5min", side: "SELL", closed_at: "2026-10-11T02:50:00.000Z", entry: 157.209, stop: 157.339, target: 157.169, status: "sent", created_at: "2026-10-11T02:50:20.000Z" },
    ];
    render(<SignalAlertSettings call={async () => withMacdx({ alerts })} />);
    const rows = await screen.findAllByTestId("signal-alert-row");
    // (#397: a MACD row that is not a ride's is tagged as an earlier rule's, not as the ride)
    expect(rows[0].textContent).toContain("USD/JPY 1時間 買い（MACD・前の決まり）");
    expect(rows[0].textContent).toContain("目安 158.400 / 損切り 158.270 / 利確 158.440");
    expect(rows[1].textContent).toContain("USD/JPY 5分 売り（MACD・前の決まり）");
    expect(rows[1].textContent).toContain("目安 157.209 / 損切り 157.339 / 利確 157.169");
    // an old row has no ride kind
    expect(withMacdx({ alerts }).alerts.map((r) => r.ride)).toEqual([null, null]);
  });

  // #397 (docs §8.150): the three mails of the MACD ride, told apart by the full rule id the server sends
  const rideRows = [
    { id: "r-in", kind: "signal", rule: "macdx_12_26_9_w600_1h_ride90to96of120_in_v9", pair: "USD/JPY", interval: "1h", side: "BUY", closed_at: "2026-11-12T01:00:00.000Z", entry: 158.4, stop: null, target: null, status: "sent", created_at: "2026-11-12T01:00:20.000Z" },
    { id: "r-at", kind: "signal", rule: "macdx_12_26_9_w600_1h_ride90to96of120_at_v9", pair: "USD/JPY", interval: "1h", side: "SELL", closed_at: "2026-11-12T02:00:00.000Z", entry: 158.2, stop: null, target: null, status: "sent", created_at: "2026-11-12T02:00:20.000Z" },
    { id: "r-out", kind: "signal", rule: "macdx_12_26_9_w600_1h_ride90to96of120_out_v9", pair: "USD/JPY", interval: "1h", side: "BUY", closed_at: "2026-11-12T03:10:00.000Z", entry: 158.4, stop: null, target: 158.9, status: "sent", created_at: "2026-11-12T03:10:05.000Z" },
    { id: "r-out-sell", kind: "signal", rule: "macdx_12_26_9_w600_1h_ride90to96of120_out_v9", pair: "EUR/JPY", interval: "1h", side: "SELL", closed_at: "2026-11-12T03:11:00.000Z", entry: 171.2, stop: null, target: 171.5, status: "sent", created_at: "2026-11-12T03:11:05.000Z" },
    { id: "r-old", kind: "signal", rule: "macdx_12_26_9_w600_1h_z95of120_v8", pair: "USD/JPY", interval: "1h", side: "SELL", closed_at: "2026-11-11T01:00:00.000Z", entry: 158.0, stop: 158.13, target: 157.96, status: "sent", created_at: "2026-11-11T01:00:20.000Z" },
  ];

  it("#397 tells the ride's three mails apart in the recent list: the entry as an entry, email 2 and the notice in a neutral colour", async () => {
    render(<SignalAlertSettings call={async () => withMacdx({ alerts: rideRows })} />);
    const rows = await screen.findAllByTestId("signal-alert-row");
    expect(rows).toHaveLength(5);
    const label = (i: number) => rows[i].querySelector("span:not(.font-mono)") as HTMLElement;
    // email 1: an entry as before (green for a BUY), with the new label and no stop, so no plan line
    expect(rows[0].textContent).toContain("USD/JPY 1時間 買い（MACD の流れ）");
    expect(label(0).className).toContain("text-success");
    expect(rows[0].textContent).not.toContain("目安");
    expect(rows[0].textContent).not.toContain("損切り");
    // the notice: neutral, not a side
    expect(rows[1].textContent).toContain("USD/JPY 1時間 知らせ（もう96%）（MACD の流れ）");
    expect(rows[1].textContent).not.toContain("売り（");
    expect(label(1).className).toContain("text-foreground");
    expect(label(1).className).not.toContain("text-destructive");
    expect(rows[1].textContent).not.toContain("目安");
    // email 2: neutral, named for its side, with the first email's price and the price when seen
    expect(rows[2].textContent).toContain("USD/JPY 1時間 96%に届いた（買いの分）（MACD の流れ）");
    expect(label(2).className).toContain("text-foreground");
    expect(label(2).className).not.toContain("text-success");
    expect(rows[2].querySelector("[data-testid='signal-alert-ride-prices']")!.textContent).toBe("1通目の値段 158.400 / 見えた時の値段 158.900");
    expect(rows[2].textContent).not.toContain("利確");
    expect(rows[3].textContent).toContain("EUR/JPY 1時間 96%に届いた（売りの分）（MACD の流れ）");
    expect(label(3).className).not.toContain("text-destructive");
    expect(rows[3].querySelector("[data-testid='signal-alert-ride-prices']")!.textContent).toBe("1通目の値段 171.200 / 見えた時の値段 171.500");
    // an old v8 row (the 95% email's) keeps its side in colour and its plan line, under a tag that does not call it
    // the ride (that email had a stop and a target, and its side was the other way round)
    expect(rows[4].textContent).toContain("USD/JPY 1時間 売り（MACD・前の決まり）");
    expect(rows[4].textContent).not.toContain("MACD の流れ");
    expect(label(4).className).toContain("text-destructive");
    expect(rows[4].textContent).toContain("目安 158.000 / 損切り 158.130 / 利確 157.960");
    expect(rows[4].querySelector("[data-testid='signal-alert-ride-prices']")).toBeNull();
    // the kind, read from the id
    expect(withMacdx({ alerts: rideRows }).alerts.map((r) => r.ride)).toEqual(["in", "at", "out", "out", null]);
  });

  it("#397 does the same for the share's ride mails (their own ids), and a sell of a SELL-side ride is red only as an entry", async () => {
    const stockRows = [
      { id: "s-in", kind: "signal", rule: "stockmacd_12_26_9_w600_1h_ride90to96of120_in_v2", pair: "NVDA", interval: "1h", side: "SELL", closed_at: "2026-11-12T15:30:00.000Z", entry: 180.12, stop: null, target: null, status: "sent", created_at: "2026-11-12T15:30:40.000Z" },
      { id: "s-at", kind: "signal", rule: "stockmacd_12_26_9_w600_1h_ride90to96of120_at_v2", pair: "NVDA", interval: "1h", side: "BUY", closed_at: "2026-11-12T16:30:00.000Z", entry: 181, stop: null, target: null, status: "sent", created_at: "2026-11-12T16:30:40.000Z" },
      { id: "s-out", kind: "signal", rule: "stockmacd_12_26_9_w600_1h_ride90to96of120_out_v2", pair: "NVDA", interval: "1h", side: "SELL", closed_at: "2026-11-12T17:30:00.000Z", entry: 180.12, stop: null, target: 178.5, status: "sent", created_at: "2026-11-12T17:30:40.000Z" },
    ];
    render(<SignalAlertSettings call={async () => withMacdx({ alerts: stockRows })} />);
    const rows = await screen.findAllByTestId("signal-alert-row");
    const label = (i: number) => rows[i].querySelector("span:not(.font-mono)") as HTMLElement;
    expect(rows[0].textContent).toContain("NVDA 1時間 売り（株の MACD）");
    expect(label(0).className).toContain("text-destructive");
    expect(rows[1].textContent).toContain("NVDA 1時間 知らせ（もう96%）（株の MACD）");
    expect(label(1).className).toContain("text-foreground");
    expect(rows[2].textContent).toContain("NVDA 1時間 96%に届いた（売りの分）（株の MACD）");
    expect(label(2).className).toContain("text-foreground");
    expect(rows[2].querySelector("[data-testid='signal-alert-ride-prices']")!.textContent).toMatch(/^1通目の値段 .*180.* \/ 見えた時の値段 .*178\.5/);
    expect(withMacdx({ alerts: stockRows }).alerts.map((r) => [r.rule, r.ride])).toEqual([["stockmacd", "in"], ["stockmacd", "at"], ["stockmacd", "out"]]);
  });

  // the MACD fade (research/macdfade1h-prod-spec.md section 5): one email a bar, an entry with the price in only (no
  // take-profit or stop price), its id "…_1h_fade96of120_in_v11" (the shares' "…_v4", 3.7); tagged as the fade, a share's
  // as the stock MACD's fade (not as a v9 share email 1, whose side was the other way round), its side in its colour,
  // and the plan line 「入り 〔entry〕 / 利確・損切りなし」. v9's and older rows read as before (the tests above)
  const fadeRows = [
    { id: "f-pair", kind: "signal", rule: "macdx_12_26_9_w600_1h_fade96of120_in_v11", pair: "USD/JPY", interval: "1h", side: "SELL", closed_at: "2026-11-18T02:00:00.000Z", entry: 158.412, stop: null, target: null, status: "sent", created_at: "2026-11-18T02:05:02.000Z" },
    { id: "f-gold", kind: "signal", rule: "macdx_12_26_9_w600_1h_fade96of120_in_v11", pair: "XAU/USD", interval: "1h", side: "BUY", closed_at: "2026-11-18T03:00:00.000Z", entry: 4139.89, stop: null, target: null, status: "sent", created_at: "2026-11-18T03:01:20.000Z" },
    { id: "f-share", kind: "signal", rule: "stockmacd_12_26_9_w600_1h_fade96of120_in_v4", pair: "NVDA", interval: "1h", side: "SELL", closed_at: "2026-11-18T15:30:00.000Z", entry: 180.12, stop: null, target: null, status: "sent", created_at: "2026-11-18T15:30:40.000Z" },
    { id: "v9-share-in", kind: "signal", rule: "stockmacd_12_26_9_w600_1h_ride90to96of120_in_v2", pair: "NVDA", interval: "1h", side: "BUY", closed_at: "2026-11-12T15:30:00.000Z", entry: 181, stop: null, target: null, status: "sent", created_at: "2026-11-12T15:30:40.000Z" },
    { id: "v9-in", kind: "signal", rule: "macdx_12_26_9_w600_1h_ride90to96of120_in_v9", pair: "USD/JPY", interval: "1h", side: "BUY", closed_at: "2026-11-12T01:00:00.000Z", entry: 158.4, stop: null, target: null, status: "sent", created_at: "2026-11-12T01:00:20.000Z" },
    { id: "v8", kind: "signal", rule: "macdx_12_26_9_w600_1h_z95of120_v8", pair: "USD/JPY", interval: "1h", side: "SELL", closed_at: "2026-11-11T01:00:00.000Z", entry: 158.0, stop: 158.13, target: 157.96, status: "sent", created_at: "2026-11-11T01:00:20.000Z" },
  ];
  // research/macdfade96-spec.md 6.1's two patterns (no text says a price will come back), as 4.1 runs them
  const BACK_JA = /(必ず|いずれ|きっと|そのうち|やがて)[^。]{0,8}戻|戻ってく|戻ってき|戻るはず|戻ります/;
  const BACK_EN =
    /\b(always|will|surely|certainly|eventually)\s+(come|comes|go|goes)\s+back\b|\b(always|will|surely|certainly|eventually)\s+(return|returns|recover|recovers)\b|\bcomes?\s+back\s+(eventually|in\s+the\s+end)\b/i;
  // the screen's texts on the fade (research/macdfade15min-prod-spec.md section 5): no take-profit and no stop price, how
  // the rule is built, not advice (4.3 item 6, the notes' and intros' sentence), and whose choices these are (v41 per
  // pair: each pair's timeframe and the 15-minute MACD pane of the newest 120 bars; v43: the timeframes, the pane
  // stated as 120 bars of the timeframe, 10 hours on 5-minute bars, and not as a choice; in the intro and in the notes
  // [11], which names the timeframes; the shares' 4.4 item 10, judging shares on 15-minute bars, with no 「も」 / "too")
  const NO_TP_JA = "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。";
  const NO_TP_EN = "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop.";
  // v51: the one timeframe (the five pairs' and gold's 1-hour bars) and the pane the 1-hour chart's newest 120 bars, 120
  // hours (V51.intro and V51.notes11 hold v50's words, the 5-minute and 15-minute panes, as the swaps' other sides).
  // v52: the notes' timeframes with gold's 15-minute bars too, and the pane of each timeframe (V52_PANE: 120 hours on
  // 1-hour bars, 30 hours on gold's 15-minute bars). v54: the five pairs' 1-hour bars and gold's 30-minute bars (en: "the
  // timeframes" again), and the pane of each timeframe (V54_PANE: 120 hours on 1-hour bars, 60 hours on gold's 30-minute
  // bars); v53's (v51's) are the same with V54's swaps put back
  const OWNER_INTRO_JA =
    "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、その時間足の新しい120本（1時間足は120本 × 1時間 = 120時間、金の30分足は120本 × 30分 = 60時間）で、アプリのその時間足のチャートの枠と同じです。";
  const OWNER_INTRO_EN =
    "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, the timeframes, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the timeframe (on 1-hour bars, 120 × 1 hour = 120 hours; on gold's 30-minute bars, 120 × 30 minutes = 60 hours), the same as the app's chart's on that timeframe.";
  const OWNER_NOTES_JA =
    "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・時間足（5ペアは1時間足、金は30分足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、その時間足の新しい120本（1時間足は120本 × 1時間 = 120時間、金の30分足は120本 × 30分 = 60時間）で、アプリのその時間足のチャートの枠と同じです。";
  const OWNER_NOTES_EN =
    "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, the timeframes (1-hour bars for the five pairs, 30-minute bars for gold), the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the timeframe (on 1-hour bars, 120 × 1 hour = 120 hours; on gold's 30-minute bars, 120 × 30 minutes = 60 hours), the same as the app's chart's on that timeframe.";
  const STOCK_OWNER_JA =
    "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・株を15分足で判定すること・MACD の枠を15分足の新しい120本にすること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。この枠は、アプリの15分足のチャートの枠と同じです。";
  const STOCK_OWNER_EN =
    "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging shares on 15-minute bars, the MACD pane of the newest 120 15-minute bars, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. That pane is the same as the app's 15-minute chart's.";
  // v43's (V43S.notes3: 4063.T's 1-hour bars named, and its pane)
  const STOCK_OWNER_JA_V43 = fwd43(STOCK_OWNER_JA, V43S.notes3.ja);
  const STOCK_OWNER_EN_V43 = fwd43(STOCK_OWNER_EN, V43S.notes3.en);
  // 4.1: 「利確」 / "take profit" only in the sentences it allows, each written out here (the no-take-profit sentence, the
  // owner's choices in the intro, the notes and the shares' notes, the two measured paragraphs of 4.5, the plan line's
  // words), stripped before none is looked for; 「利確の目安」 / "take-profit level" never; and the two patterns find nothing
  // v55 (the owner, 2026-12-17: sending during the bar, not waiting for its close; gold on 1-hour bars again): the
  // intro's, the notes' and the shares' owner sentences name sending during the bar in place of 「足の確定で判定すること」 /
  // "judging at the bar's close"; v54's three are SENTENCES_JA_WAS's now (in the v54 texts the describes hold)
  const SENTENCES_JA = [
    "利確の値段も損切りの値段もありません。",
    "100%・足の確定を待たず足の途中で届いた時点で送ること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
    // (v51: the notes' one timeframe; v52: and gold's 15-minute bars; v53: v51's again; v54: the five pairs' 1-hour bars,
    // gold's 30-minute bars; v55: the five pairs and gold on 1-hour bars again)
    "100%・足の確定を待たず足の途中で届いた時点で送ること・時間足（5ペアと金は1時間足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
    // (v53, the owner, 2026-12-11: 「あとすべての判断1時間足にして」: every share on 1-hour bars, in a sentence of its
    // own after this one; v55: with the day sending during the bar was chosen, not measured; the mail's item 10 word for
    // word)
    "100%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（2026-12-17。測っていません）・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
  ];
  // allowed sentences no screen text holds any more, kept for the texts of before (STOCK_OWNER_JA_V43 below): the
  // shares' owner sentence of v43 to v52 (v43: 4063.T's 1-hour bars named in it; v44 and v45: the other eleven's); v54:
  // the notes' owner sentence of v51 and v53 (the five pairs and gold on 1-hour bars)
  const SENTENCES_JA_WAS = [
    // (v54's three)
    "100%・足の確定で判定すること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
    "100%・足の確定で判定すること・時間足（5ペアは1時間足、金は30分足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
    "100%・足の確定で判定すること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
    "100%・足の確定で判定すること・時間足（5ペアと金は1時間足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
    "100%・足の確定で判定すること・株を15分足で判定すること（信越化学工業は1時間足。2026-11-27。任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足。2026-11-29）・MACD の枠を15分足の新しい120本にすること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。",
  ];
  const SENTENCES_EN = [
    "There is no take-profit price and no stop price.",
    // (v51: "the timeframe", one, in the intro and in the notes; v54: "the timeframes", two, again; v55: "the timeframe"
    // again; v54's are SENTENCES_EN_WAS's)
    "100%, sending the moment it is reached during the bar (not waiting for the close), the timeframe, the fade side and stating no take-profit or stop price are the app owner's choices.",
    "100%, sending the moment it is reached during the bar (not waiting for the close), the timeframe (1-hour bars for the five pairs and gold), the fade side and stating no take-profit or stop price are the app owner's choices.",
    // (v53: every share on 1-hour bars, in a sentence of its own after this one; v55: with sending during the bar,
    // 2026-12-17, not measured; v43 to v52's and v54's are SENTENCES_EN_WAS's)
    "100%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (2026-12-17; not measured), the fade side (shares included) and stating no take-profit or stop price are the app owner's choices.",
  ];
  const SENTENCES_EN_WAS = [
    // (v54's three)
    "100%, judging at the bar's close, the timeframes, the fade side and stating no take-profit or stop price are the app owner's choices.",
    "100%, judging at the bar's close, the timeframes (1-hour bars for the five pairs, 30-minute bars for gold), the fade side and stating no take-profit or stop price are the app owner's choices.",
    "100%, judging at the bar's close, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices.",
    "100%, judging at the bar's close, the timeframe, the fade side and stating no take-profit or stop price are the app owner's choices.",
    "100%, judging at the bar's close, the timeframe (1-hour bars for the five pairs and gold), the fade side and stating no take-profit or stop price are the app owner's choices.",
    "100%, judging at the bar's close, judging shares on 15-minute bars (Shin-Etsu Chemical on 1-hour bars, 2026-11-27; Nintendo, Tokyo Electron, Keyence, Tesla and Meta on 1-hour bars, Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft on 30-minute bars and Honda Motor, Mitsubishi Corporation and Fast Retailing on 5-minute bars, 2026-11-29), the MACD pane of the newest 120 15-minute bars, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices.",
  ];
  // (v55: and v54's two measured paragraphs, in the v54 texts the describes hold)
  const ALLOWED_JA = [...SENTENCES_JA, ...SENTENCES_JA_WAS, FADE_MEASURED_NOTES["15min"].ja, FADE_MEASURED_NOTES["1h"].ja, FADE_MEASURED_NOTES_V54["15min"].ja, FADE_MEASURED_NOTES_V54["1h"].ja, "利確・損切りなし"];
  const ALLOWED_EN = [...SENTENCES_EN, ...SENTENCES_EN_WAS, FADE_MEASURED_NOTES["15min"].en, FADE_MEASURED_NOTES["1h"].en, FADE_MEASURED_NOTES_V54["15min"].en, FADE_MEASURED_NOTES_V54["1h"].en, "no take profit, no stop"];
  const expectFadeGuards = (t: string, lang: "ja" | "en", what: string) => {
    expect(BACK_JA.test(t), what).toBe(false);
    expect(BACK_EN.test(t), what).toBe(false);
    if (lang === "ja") {
      expect(t, what).not.toContain("利確の目安");
      expect(ALLOWED_JA.reduce((rest, a) => rest.split(a).join(""), t), what).not.toContain("利確");
    } else {
      expect(t.toLowerCase(), what).not.toContain("take-profit level");
      expect(ALLOWED_EN.reduce((rest, a) => rest.split(a).join(""), t), what).not.toMatch(/take.?profit/i);
    }
  };
  // the allowed sentences are in the texts as written (so the strip above takes out what it says)
  it("4.1's allowed sentences are the screen's own, and the guards catch a sentence they do not allow", () => {
    for (const tf of ["15min", "1h"] as const) {
      expect(ja.alerts.macdxNotes).toContain(FADE_MEASURED_NOTES[tf].ja);
      expect(en.alerts.macdxNotes).toContain(FADE_MEASURED_NOTES[tf].en);
    }
    for (const a of SENTENCES_JA) expect(`${ja.alerts.indicatorIntro.macdx}${ja.alerts.macdxNotes.join("")}${ja.alerts.stockmacdNotes.join("")}`, a).toContain(a);
    for (const a of SENTENCES_EN) expect(`${en.alerts.indicatorIntro.macdx} ${en.alerts.macdxNotes.join(" ")} ${en.alerts.stockmacdNotes.join(" ")}`, a).toContain(a);
    expect(ja.alerts.fadePlan("1")).toContain(ALLOWED_JA[ALLOWED_JA.length - 1]);
    expect(en.alerts.fadePlan("1")).toContain(ALLOWED_EN[ALLOWED_EN.length - 1]);
    expect(() => expectFadeGuards(`${NO_TP_JA}利確は10 pipsです。`, "ja", "planted")).toThrow();
    expect(() => expectFadeGuards(`${NO_TP_JA}利確の目安`, "ja", "planted")).toThrow();
    expect(() => expectFadeGuards("どうせ必ず戻ってくる", "ja", "planted")).toThrow();
    expect(() => expectFadeGuards(`${NO_TP_EN} Take profit at 10 pips.`, "en", "planted")).toThrow();
    expect(() => expectFadeGuards("the price will come back", "en", "planted")).toThrow();
    expect(() => expectFadeGuards(`${NO_TP_JA}${OWNER_INTRO_JA}${OWNER_NOTES_JA}${STOCK_OWNER_JA_V43}`, "ja", "clean")).not.toThrow();
    expect(() => expectFadeGuards(`${NO_TP_EN} ${OWNER_INTRO_EN} ${OWNER_NOTES_EN} ${STOCK_OWNER_EN_V43}`, "en", "clean")).not.toThrow();
    // (v53: the shares' note [3] as it is now, every share on 1-hour bars; no screen text holds the sentences of before)
    expect(() => expectFadeGuards(ja.alerts.stockmacdNotes[3], "ja", "clean")).not.toThrow();
    expect(() => expectFadeGuards(en.alerts.stockmacdNotes[3], "en", "clean")).not.toThrow();
    for (const a of SENTENCES_JA_WAS) expect(`${ja.alerts.indicatorIntro.macdx}${ja.alerts.macdxNotes.join("")}${ja.alerts.stockmacdNotes.join("")}`, a).not.toContain(a);
    for (const a of SENTENCES_EN_WAS) expect(`${en.alerts.indicatorIntro.macdx} ${en.alerts.macdxNotes.join(" ")} ${en.alerts.stockmacdNotes.join(" ")}`, a).not.toContain(a);
  });

  it("the MACD fade's rows: a pair's, gold's and a share's, each an entry in its side's colour, tagged as the fade, with the price in and no take-profit or stop, in Japanese and English", async () => {
    const read = withMacdx({ alerts: fadeRows }).alerts;
    // the fade is read from the id (its level 96); a ride's and an older row's are not the fade's, and a fade row is no ride's
    expect(read.map((r) => [r.rule, r.ride, r.rideOutPct, r.fade])).toEqual([
      ["macdx", null, null, { pct: 96 }],
      ["macdx", null, null, { pct: 96 }],
      ["stockmacd", null, null, { pct: 96 }],
      ["stockmacd", "in", 96, null],
      ["macdx", "in", 96, null],
      ["macdx", null, null, null],
    ]);
    expect(read.map((r) => [r.interval, r.closedAt, r.entry, r.stop, r.target])).toEqual([
      ["1h", "2026-11-18T02:00:00.000Z", 158.412, null, null],
      ["1h", "2026-11-18T03:00:00.000Z", 4139.89, null, null],
      ["1h", "2026-11-18T15:30:00.000Z", 180.12, null, null],
      ["1h", "2026-11-12T15:30:00.000Z", 181, null, null],
      ["1h", "2026-11-12T01:00:00.000Z", 158.4, null, null],
      ["1h", "2026-11-11T01:00:00.000Z", 158.0, 158.13, 157.96],
    ]);
    // the v9 rows' and the earlier rule's tests above hold for every other id
    for (const r of [...rideRows, { ...rideRows[0], rule: "macdx_12_26_9_w600_1h_touch90to95of120_in_v10" }, { ...rideRows[0], rule: "stockmacd_12_26_9_w600_1h_z95of120_v1" }]) {
      expect(withMacdx({ alerts: [r] }).alerts[0].fade, r.rule).toBeNull();
    }
    const { unmount } = render(<SignalAlertSettings call={async () => withMacdx({ alerts: fadeRows })} />);
    let rows = await screen.findAllByTestId("signal-alert-row");
    expect(rows).toHaveLength(6);
    const label = (i: number) => rows[i].querySelector("span:not(.font-mono)") as HTMLElement;
    const time = (i: number) => rows[i].querySelector("span.font-mono") as HTMLElement;
    const plan = (i: number) => rows[i].querySelector("[data-testid='signal-alert-fade-plan']");
    // a pair's: SELL in red, the bar's close as the time (JST), the 1-hour timeframe from its interval
    expect(label(0).textContent).toBe("USD/JPY 1時間 売り（MACD の逆張り）");
    expect(label(0).className).toContain("text-destructive");
    expect(time(0).textContent).toBe("11-18 11:00");
    expect(plan(0)!.textContent).toBe("入り 158.412 / 利確・損切りなし");
    // gold's: BUY in green
    expect(label(1).textContent).toBe("XAU/USD 1時間 買い（MACD の逆張り）");
    expect(label(1).className).toContain("text-success");
    expect(time(1).textContent).toBe("11-18 12:00");
    expect(plan(1)!.textContent).toBe("入り 4139.89 / 利確・損切りなし");
    // a share's: tagged as the stock MACD's fade, not as a v9 share email 1
    expect(label(2).textContent).toBe("NVDA 1時間 売り（株の MACD・逆張り）");
    expect(label(2).className).toContain("text-destructive");
    expect(time(2).textContent).toBe("11-19 00:30");
    expect(plan(2)!.textContent).toBe("入り 180.12 / 利確・損切りなし");
    // v9's rows keep their tags, and no fade plan line; the earlier rule's row its own plan line
    expect(label(3).textContent).toBe("NVDA 1時間 買い（株の MACD）");
    expect(label(4).textContent).toBe("USD/JPY 1時間 買い（MACD の流れ）");
    expect(label(5).textContent).toBe("USD/JPY 1時間 売り（MACD・前の決まり）");
    expect(rows[5].textContent).toContain("目安 158.000 / 損切り 158.130 / 利確 157.960");
    for (const i of [3, 4, 5]) expect(plan(i), String(i)).toBeNull();
    for (const i of [0, 1, 2]) {
      const t = rows[i].textContent!;
      // no price is labelled a take-profit or a stop: 「利確」 and 「損切り」 only in the plan line's 「利確・損切りなし」
      expect(t.replace("利確・損切りなし", ""), String(i)).not.toMatch(/利確|損切り|目安/);
      expect(t, String(i)).not.toContain("MACD の流れ");
      expect(t, String(i)).not.toContain("前の決まり");
      expect(rows[i].querySelector("[data-testid='signal-alert-ride-prices']"), String(i)).toBeNull();
      expect(BACK_JA.test(t), String(i)).toBe(false);
    }
    unmount();
    render(<SignalAlertSettings call={async () => withMacdx({ alerts: fadeRows })} />, "en");
    rows = await screen.findAllByTestId("signal-alert-row");
    expect(label(0).textContent).toBe("USD/JPY 1h Sell (MACD fade)");
    expect(plan(0)!.textContent).toBe("In 158.412 / no take profit, no stop");
    expect(label(1).textContent).toBe("XAU/USD 1h Buy (MACD fade)");
    expect(plan(1)!.textContent).toBe("In 4139.89 / no take profit, no stop");
    expect(label(2).textContent).toBe("NVDA 1h Sell (Stock MACD fade)");
    expect(plan(2)!.textContent).toBe("In 180.12 / no take profit, no stop");
    expect(label(3).textContent).toBe("NVDA 1h Buy (Stock MACD)");
    expect(label(4).textContent).toBe("USD/JPY 1h Buy (MACD ride)");
    for (const i of [0, 1, 2]) {
      const t = rows[i].textContent!;
      expect(t.replace("no take profit, no stop", "").toLowerCase(), String(i)).not.toMatch(/take.profit|stop|target/);
      expect(t, String(i)).not.toContain("MACD ride");
      expect(BACK_EN.test(t), String(i)).toBe(false);
    }
    // the two new texts themselves
    for (const [d, tag] of [[ja, "（MACD の逆張り）"], [en, " (MACD fade)"]] as const) expect(d.alerts.ruleTagFade.macdx).toBe(tag);
    expect(ja.alerts.ruleTagFade.stockmacd).toBe("（株の MACD・逆張り）");
    expect(en.alerts.ruleTagFade.stockmacd).toBe(" (Stock MACD fade)");
    expect(ja.alerts.fadePlan("1")).not.toContain("利確の目安");
    expect(en.alerts.fadePlan("1").toLowerCase()).not.toContain("take-profit level");
  });

  it("is in English too", async () => {
    // (v55: v54's texts, the screen's with V55's swaps put back, view54: the checks below hold them; v55's own are pinned in
    // "v55: the screen's own texts")
    const ja54 = view54(ja, "ja");
    const en54 = view54(en, "en");
    render(<SignalAlertSettings call={async () => withMacdx()} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-macdx"));
    expect(screen.getByTestId("signal-alerts-rule-macdx").textContent).toBe("MACD fade");
    // (v55: the screen shows v55's text; v54's, view54's, is held below)
    expect(screen.getByTestId("signal-alerts-indicator-intro").textContent).toBe(en.alerts.indicatorIntro.macdx);
    const intro = en54.alerts.indicatorIntro.macdx;
    expect(intro).toContain("A fade signal from the MACD(12, 26, 9) blue line.");
    expect(intro).toContain(
      "When a bar closes with the blue line at 100% or more of the top of the MACD pane of the newest 120 bars (the highest of the blue line, the orange line and the bars), measured from the zero line, and it was below 100% at the close of the bar before, a SELL; at 100% or more of the bottom (the lowest) and below 100% at the close of the bar before, a BUY (the fade side: a SELL at the top, a BUY at the bottom).",
    );
    expect(intro).toContain("One email a bar, with the price in (on the five pairs the bar's bid close for a SELL and its ask close for a BUY; on gold the bar's close).");
    expect(intro).toContain("No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more.");
    expect(intro).toContain("A later signal on the same chart and side is sent too, whatever came before it.");
    expect(intro).toContain(NO_TP_EN);
    // (v51: the five pairs and gold on 1-hour bars, the one timeframe; v52: and gold's 15-minute bars; v53: v51's again,
    // none of V52's words; v54: the five pairs' 1-hour bars and gold's 30-minute bars, the timeframes, each one's pane,
    // V54's swaps made on v51's)
    expect(intro).toContain("1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute bars of gold (XAU/USD) only (the owner chose the timeframes).");
    for (const [was, now] of V54.intro.en) {
      expect(intro).toContain(now);
      expect(intro).not.toContain(was);
    }
    // (V51's "the timeframes" is v54's word again: v51's text holds none of v50's words once V54's are put back)
    for (const [was, now] of V51.intro.en) {
      expect(back43(intro, V54.intro.en)).toContain(now);
      expect(back43(intro, V54.intro.en)).not.toContain(was);
    }
    expect(intro).toContain(OWNER_INTRO_EN);
    expect(chartWordsLeft54(intro, "en")).toEqual([]);
    // v49
    expect(intro).toContain(V49_INTRO_MEASURED.en[1]);
    for (const no of ["90%", "Email 1", "Email 2", "email 2", "notice", "every minute", "with the flow", "MACD ride", "95%", "ULTRA", "peak", "valley", "0.190", "target"]) expect(intro, no).not.toContain(no);
    expectFadeGuards(intro, "en", "the intro (en)");
    expect(screen.getByTestId("signal-alerts-notes").textContent).toBe(en.alerts.macdxNotes.join(""));
    const notes = en54.alerts.macdxNotes.join("");
    const items = en54.alerts.macdxNotes;
    // (v51: the five pairs on 1-hour bars too, read 0, 3 and 5 minutes past each hour; EUR/JPY's 15-minute days in the
    // past; v51's own sentence at the end; v52: gold on 15 minutes too, V52_NOTE0; v53: v51's with v53's own sentence
    // after it, gold's 15-minute days of v52 in the past, not measured; v54: gold on 30 minutes only, its window 1 to 20
    // minutes, its 1-hour days of 7 to 11 December in the past, v54's own sentence at the end, not measured)
    expect(items[0]).toBe(V54_NOTE0.en);
    expect(items[0]).not.toBe(V53_NOTE0.en);
    expect(items[0]).not.toBe(V52_NOTE0.en);
    expect(items[0].endsWith(`${V51_NOTE0_ADD.en}${V53_NOTE0_ADD.en}${V54_NOTE0_ADD.en}`)).toBe(true);
    expect(V54_NOTE0_ADD.en).toContain("Gold is judged on 30-minute bars again from 11 December 2026 UTC (its 1-hour emails stopped; the 100% rule on 30-minute bars has not been measured either).");
    expect(items[0]).toContain("Gold was judged on 1-hour bars again from 7 December to 11 December 2026 UTC; the 100% rule on 1-hour bars has not been measured either.");
    expect(items[0]).not.toContain(V50_NOTE0_ADD.en);
    expect(V53_NOTE0_ADD.en).toContain("from 10 December to 11 December 2026 UTC (the 15-minute bars were dropped; the 100% rule on its 15-minute bars has not been measured).");
    expect(items[0]).not.toContain(V52_NOTE0_ADD.en);
    expect(items[0]).not.toBe(V50_NOTE0.en);
    expect(items[0]).toContain(`(on 1-hour bars from 18 November 2026 to ${SWITCH_EN} UTC)`);
    expect(items[0].startsWith("Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD, and on the 30-minute chart only for gold (")).toBe(true);
    expect(items[0]).toContain("After the bar closes it is judged and sent: the five pairs at the reads right after the close and 3 and 5 minutes after (0, 3 and 5 minutes past each hour), gold between 1 and 20 minutes after the close (how long it takes to arrive has not been measured).");
    expect(items[0]).toContain(V51_EURJPY_WAS.en[1]);
    expect(items[0]).not.toContain(V51_EURJPY_WAS.en[0]);
    expect(items[0]).toContain(V51_NOTE0_ADD.en);
    expect(V51_NOTE0_ADD.en).toContain("the 100% rule on their 1-hour bars has not been measured either.");
    expect(items[1]).toContain("Gold's bars are Twelve Data's (GMO Coin does not carry gold;");
    // (v48 and v49: 20 minutes, Twelve Data's 30-minute series; v50: v40's words again; v54: v49's again)
    expect(items[1]).toContain("If the read itself fails, it is tried again every one to three minutes until 20 minutes after the close. A bar more than 20 minutes after its close is not sent.");
    expect(items[1]).toContain("Gold's 30-minute bars are Twelve Data's own 30-minute series (the app's 30-minute gold chart is made of Twelve Data's 15-minute bars, two to a bar: they should be the same bars, but that has not been checked).");
    expect(items[1]).toContain("The bar is taken from the 30-minute bars the server read and kept before if they have it, otherwise it is read from Twelve Data.");
    expect(items[1]).not.toContain("half an hour");
    expect(items[1]).not.toContain("until the next bar closes");
    expect(items[2]).toContain("Whether a bar read soon after its close (a few seconds to a minute) is the same as one read again later has not been checked");
    expect(items[2]).toContain("gold's 30-minute alert");
    expect(items[2]).not.toContain("gold's 1-hour alert");
    expect(items[3]).toBe(
      "Sent at a closed bar where the blue line (MACD) is at 100% or more of the top of the MACD pane of the newest 120 bars up to that bar and was below 100% at the close of the bar before (a SELL), or at 100% or more of the pane's bottom and below 100% at the close of the bar before (a BUY); both are measured from the zero line (the fade side: a SELL at the top, a BUY at the bottom). " +
        "The pane's top is the highest of those 120 bars' blue line, orange line (signal) and bars (histogram), or 0 if none is above 0; the bottom is the lowest, or 0 if none is below 0 (as the chart's MACD pane decides it). " +
        "Where the orange line or the bars set the edge, the blue line has to get to 100% of that. Whether it has reached 100% is judged on the blue line alone (the orange line and the bars only set the edge). " +
        "MACD is worked out from the 600 bars ending at the bar judged, and the close of the bar before is read within the same 600 bars. A cross with the orange line is not waited for. " +
        "One email a bar. No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more. A later signal on the same chart and side is sent too, whatever came before it. " +
        "The price in is, on the five pairs, the bar's bid close for a SELL and its ask close for a BUY, and on gold the bar's close (gold has no separate bid and ask). No other pair can be chosen.",
    );
    expect(items[4]).toBe("Zooming the chart in or out changes the height of its MACD pane, but the email always goes by the newest 120 bars. The chart works MACD out from the bars it has read, so it can differ a little from the email's, worked out on 600 bars.");
    expect(items[5]).toBe(
      "The chart adds a margin of 8% of the pane's height above and below as it draws the MACD pane; the email's edges do not include it, so the blue line on the screen can look inside the email's 100% mark, seen from the drawn edge. The chart also takes the bar still forming (not closed yet) into its pane. The email goes by the newest 120 bars up to the closed bar.",
    );
    expect(items[6]).toBe("The blue line and the 100% mark are compared unrounded. The chart shows MACD rounded (to 3 decimals on the yen pairs, to 2 on gold), so just short of the mark it can look reached on the chart while nothing is sent.");
    expect(items[7]).toBe(FADE_MEASURED_NOTES_V54["15min"].en);
    expect(items[8]).toBe(FADE_MEASURED_NOTES_V54["1h"].en);
    expect(en.alerts.macdxNotes[7]).toBe(FADE_MEASURED_NOTES["15min"].en);
    expect(en.alerts.macdxNotes[8]).toBe(FADE_MEASURED_NOTES["1h"].en);
    // (v51's 〔mailedOn〕; v43 to v50's gone)
    expect(items[7]).toContain(`docs §8.156). ${V51_MAILED_ON["15min"].en} `);
    expect(items[8]).toContain(`docs §8.156). ${V51_MAILED_ON["1h"].en} `);
    expect(items[7]).not.toContain(V43_MAILED_ON["15min"].en);
    expect(items[8]).not.toContain(V43_MAILED_ON["1h"].en);
    for (const k of [7, 8]) {
      // v49: entered by the earlier 96% rule (the measured one), not the email's
      expect(items[k]).toContain("Entered by the earlier 96% rule at the bar's close");
      expect(items[k]).not.toContain("the email's rule");
      expect(items[k]).toContain("The measurement re-reads GMO's past bars;");
      expect(items[k]).not.toContain("this email's rule");
    }
    expect(items[9]).toBe("Not measured on gold (its bars are Twelve Data's, with no separate bid and ask). The numbers above (on 15-minute and on 1-hour bars) are the five pairs' and do not apply to gold.");
    expect(items[10]).toBe("It arrives apart from ULTRA's emails: with both on, two emails can come at the same time.");
    expect(items[11]).toBe(`${NO_TP_EN} ${OWNER_NOTES_EN} An alert is not an instruction to trade. The alerts' results (whether one reached +10 pips included) are not recorded or shown.`);
    for (const [was, now] of V54.notes11.en) {
      expect(items[11]).toContain(now);
      expect(items[11]).not.toContain(was);
    }
    for (const [was, now] of V51.notes11.en) {
      expect(back43(items[11], V54.notes11.en)).toContain(now);
      expect(items[11]).not.toContain(was);
    }
    expect(items[12]).toContain("The time over the weekend when nothing is judged is drawn wide: a bar that closes at or after Friday 21:00 UTC");
    // (v51: the five pairs' 1-hour chart's last bar, the same in summer and winter time)
    expect(items[12]).toContain("(on GMO's bars: on the 1-hour chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted).");
    expect(items[12]).not.toContain(V51.notes12.en[0][0]);
    expect(items[12]).not.toMatch(/5-minute|15-minute/);
    expect(items[13]).toContain("are not judged, but they count in MACD and in the newest 120 bars.");
    // (v54: v48's words again: seen on gold's stored 1-hour bars, not on its 30-minute bars)
    expect(items[13]).toContain("This is what the stored 1-hour bars of 16 August to 12 October 2026 (US summer time) show (gold's 30-minute bars have not been looked at);");
    for (const no of ["90%", "Email 1", "Email 2", "email 1", "email 2", "notice", "every minute", "minute by minute", "band", "§8.150", "§8.149", "801", "+0.19", "95%", "peak", "valley", "0.190", "There is no stop and no target", "MACD ride"]) {
      expect(notes, no).not.toContain(no);
    }
    expectFadeGuards(notes, "en", "the notes (en)");
    // v53: none of V52's words in the intro or in the notes it changed (held on v53's texts, view53: V54's swaps put
    // back); v54: none of them on the screen either
    const en53 = view53(en, "en");
    for (const [was, now] of V52.intro.en) {
      expect(en53.alerts.indicatorIntro.macdx).toContain(was);
      expect(en53.alerts.indicatorIntro.macdx).not.toContain(now);
      expect(intro).not.toContain(now);
    }
    for (const [k, key] of Object.entries(V52_NOTES)) {
      for (const [was, now] of V52[key].en) {
        expect(en53.alerts.macdxNotes[Number(k)], `${k} ${key}`).toContain(was);
        expect(en53.alerts.macdxNotes[Number(k)], `${k} ${key}`).not.toContain(now);
        expect(items[Number(k)], `${k} ${key}`).not.toContain(now);
      }
    }
  });

  // the shares' tab (research/macdfade15min-prod-spec.md section 5): the same fade, one email a bar, judged at each
  // 15-minute close; not measured; the shares, the list of 15-minute closes with the Tokyo delay (measured on the 1-hour
  // reads), the weekend and the US half day, "not an order"
  it("the stock MACD tab describes the fade's one email judged at each 1-hour close of every share (v53; v41 to v52: at each 15-minute close, from v43 some shares on charts of their own), says it is not measured, and keeps the Tokyo delay's note (measured on the 1-hour reads)", async () => {
    // (v55: v54's texts, the screen's with V55's swaps put back, view54: the checks below hold them; v55's own are pinned in
    // "v55: the screen's own texts")
    const ja54 = view54(ja, "ja");
    const en54 = view54(en, "en");
    // v53 (the owner, 2026-12-11: 「あとすべての判断1時間足にして」, not measured first): the tab's texts are V53S's v53
    // sides word for word (every share on 1-hour bars, no share named on a chart of its own, the owner's choice of
    // 2026-12-11 not measured); with V53S put back (view51) they are v51's (and v52's), which the checks after the
    // screen's own hold as v41 to v52 held them
    const was = { ja: view51(jaNow, "ja"), en: view51(enNow, "en") };
    const SHARES_JA = ["信越化学工業", "任天堂", "東京エレクトロン", "キーエンス", "テスラ", "メタ", "三菱UFJフィナンシャル・グループ", "トヨタ自動車", "マイクロソフト", "ホンダ", "三菱商事", "ファーストリテイリング"];
    const SHARES_EN = ["Shin-Etsu Chemical", "Nintendo", "Tokyo Electron", "Keyence", "Tesla", "Meta", "Mitsubishi UFJ Financial Group", "Toyota Motor", "Microsoft", "Honda Motor", "Mitsubishi Corporation", "Fast Retailing"];
    // [0]'s history sentence, the only place another timeframe is named (each share's own chart before 2026-12-11)
    const HIST_JA = "（それまでは銘柄ごとに5分足・15分足・30分足・1時間足でした。1時間足に変えた後の100%の決まりも測っていません）";
    const HIST_EN = "(before that each stock was on a chart of its own: 5-minute, 15-minute, 30-minute or 1-hour bars)";
    const stockIndicator = { ...indicator, rules: ["qtrend", "ultra", "stockmacd"], stockmacd: { pairs: ["AAPL", "7203.T"], intervals: ["15min"] } };
    render(<SignalAlertSettings call={async () => settings({ indicator: stockIndicator })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    expect(screen.getByTestId("signal-alerts-rule-stockmacd").textContent).toBe("株の MACD");
    // (v55: the screen shows v55's text; v54's, view54's, is held below)
    expect(screen.getByTestId("signal-alerts-indicator-intro").textContent).toBe(ja.alerts.indicatorIntro.stockmacd);
    const intro = ja54.alerts.indicatorIntro.stockmacd;
    expect(intro).toBe(V53S.intro.ja[1]);
    expect(intro).toContain("米国株と日本株の1時間足で（どの銘柄も1時間足です。時間足は、オーナーが選びました）、FX と同じ「MACD の逆張り」のメールを送ります（1つの足で1通だけ）。1時間足が確定した時に、");
    expect(intro).toContain("株では測っていません（すべての株を1時間足で判定することも、測っていません）。");
    expect(intro).not.toMatch(/(?<!1)5分足|15分足|30分足/);
    for (const name of SHARES_JA) expect(intro, name).not.toContain(name);
    // (v41 to v52's, put back: v43: 4063.T on 1-hour bars, the intro's one 1-hour word)
    const introWas = was.ja.alerts.indicatorIntro.stockmacd;
    expect(introWas).toContain("米国株と日本株の15分足（信越化学工業〈4063.T〉・任天堂〈7974.T〉・東京エレクトロン〈8035.T〉・キーエンス〈6861.T〉・テスラ〈TSLA〉・メタ〈META〉は1時間足、三菱UFJフィナンシャル・グループ〈8306.T〉・トヨタ自動車〈7203.T〉・マイクロソフト〈MSFT〉は30分足、ホンダ〈7267.T〉・三菱商事〈8058.T〉・ファーストリテイリング〈9983.T〉は5分足）で、FX と同じ「MACD の逆張り」のメールを送ります（1つの足で1通だけ）。足が確定した時に、");
    expect(introWas.split("1時間足").length - 1).toBe(1);
    expect(intro).toContain("一つ前の足の終わりでは100%に届いていなかった時は売り（株の売りは空売りです）");
    expect(intro).toContain("入りの値段は、その足の終値です。青い線が100%以上にいる間は、次のメールは送りません。同じ株・同じ向きに前の合図があっても、次の合図は送ります。");
    expect(intro).toContain(NO_TP_JA);
    expect(introWas).toContain("株では測っていません。");
    for (const no of ["90%", "1通目", "2通目", "知らせ", "毎分", "MACD の流れ", "目標", "メールに損切り・利確の目安は入りません"]) expect(intro, no).not.toContain(no);
    expectFadeGuards(intro, "ja", "the stock intro");
    expect(screen.getByTestId("signal-alerts-notes").textContent).toBe(ja.alerts.stockmacdNotes.join(""));
    const notes = ja54.alerts.stockmacdNotes.join("");
    expect(ja54.alerts.stockmacdNotes).toHaveLength(7);
    expect(en54.alerts.stockmacdNotes).toHaveLength(7);
    // v53: [0], [1], [2], [3] and [5] are V53S's v53 sides; [4] and [6] as before
    const now = ja54.alerts.stockmacdNotes;
    for (const [k, key] of Object.entries(V53S_NOTES)) expect(now[Number(k)], key).toBe(V53S[key].ja[1]);
    expect(now[0]).toContain("の1時間足で判定します（どの銘柄も1時間足です。2026-12-11 にオーナーが決めました）。");
    expect(now[0]).toContain("表の「15分」の列のチェックは、その株を通知するかどうかを選ぶもので、メールはどの株も1時間足で判定します。");
    expect(now[0]).toContain(`株は、2026年12月11日〈UTC〉から、どの銘柄も1時間足で判定しています${HIST_JA}。`);
    expect(now[1]).toContain("見るのは1時間足の確定ごとです（どの銘柄も同じです）。");
    // [2]: a year of Yahoo's 1-hour bars; the closes are stocks.ts CLOSES_1H's (New York's, Tokyo's), the 45 minutes
    // STOCK_FRESH_MS; the Tokyo delay as measured on the 1-hour reads; the new reads not seen yet
    const hhmm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
    expect(now[2]).toContain("1時間足は Yahoo から1年分を読みます。確定足が600本（1日7本で、約86取引日分）に届かない株（上場して間もない株など）は、届くまで判定しません（コードから数えたもので、どの株が届かないかは見ていません）。");
    expect(now[2]).toContain(`米国株はニューヨークの ${CLOSES_1H.us.map(hhmm).join("・")} に足が確定し`);
    expect(now[2]).toContain(`日本株は東京の ${CLOSES_1H.jp.map(hhmm).join("・")} に足が確定し`);
    expect(STOCK_FRESH_MS).toBe(45 * 60_000);
    expect(now[2]).toContain("確定から45分を過ぎた足は送りません。");
    expect(now[2]).toContain("東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。");
    expect(now[2].split("今の作りでは、まだ見ていません").length - 1).toBe(2);
    // (v55: v54's owner sentence, SENTENCES_JA_WAS's; the screen's [3] names sending during the bar, SENTENCES_JA's last)
    expect(ja.alerts.stockmacdNotes[3]).toContain(SENTENCES_JA[SENTENCES_JA.length - 1]);
    expect(now[3]).toBe(`${NO_TP_JA}この決まりは Sextant 独自のもので、公開されているインジケーターではありません。${SENTENCES_JA_WAS[2]}すべての株を1時間足で判定することも、アプリのオーナーが決めたものです（2026-12-11。測っていません）。MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。取引時間の最後の足の終値は、次の取引時間の始まりまで売買できないことがあります（測っていません）。`);
    expect(now[5]).toContain("どの米国株でも 13:00 を1時間足の確定の時刻として読み込み、13:00 の読み込みで判定します。");
    // no other timeframe but in [0]'s history sentence; no share named on a chart of its own
    expect(now.join("\n").split(HIST_JA).join("")).not.toMatch(/(?<!1)5分足|15分足|30分足/);
    for (const name of SHARES_JA) expect(now.join("\n"), name).not.toContain(name);
    // (v41 to v52's, put back)
    const items = was.ja.alerts.stockmacdNotes;
    expect(items[1]).toBe(
      "決まりは FX の「MACD の逆張り」と同じで、見るのは15分足（信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足）の確定ごとです。" +
        "その足で終わる確定足600本から計算した MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で売り、下の端の100%以上にいて、一つ前の足の終わりでは100%に届いていなかった足で買いです（逆張りの向きです。株の売りは空売りで、メールにもそう書きます）。" +
        "メールは1つの足で1通だけで、入りの値段はその足の終値です。青い線が100%以上にいる間は、次のメールは送りません。一度100%より下で確定し、また100%以上で確定した時に、次のメールを送ります。同じ株・同じ向きに前の合図があっても、次の合図は送ります。" +
        "届いた時の値段は、メールに書いた終値と違うことがあります（その差は測っていません）。",
    );
    expect(items[3]).toBe(`${NO_TP_JA}${STOCK_OWNER_JA_V43}取引時間の最後の足の終値は、次の取引時間の始まりまで売買できないことがあります（測っていません）。`);
    expect(items[4]).toBe("株では測っていません。5ペアで測った数字は、株には当てはまりません。損切りをしないので、含み損のまま残る取引が出ることがあります。その株に誰もチェックを入れていない間は、見ていません。");
    // v41: the shares on the 15-minute chart; the list of 15-minute closes (with Tokyo's 11:30 bar, never mailed, the
    // Tokyo delay, measured on the 1-hour reads, and "not checked" for the inbox; 〔closing〕 empty: spec 3.3 item 6's
    // condition does not hold today); the weekend and the US half day; "not an order"
    // v42 (research/allstocks-prod-spec.md 6.4): [0] any share Yahoo's search finds, at most 50 for all users together.
    // v43: [0] and [2] with V43S's swaps (4063.T on 1-hour bars, its closes)
    expect(items[0]).toBe(fwd43(V42_NOTE0_JA, V43S.notes0.ja));
    expect(back43(items[2], V43S.notes2.ja)).toBe(
      "足と値段は Yahoo Finance の公開データで、チャートの株の足と同じです（公式の配信ではないため、止まることがあります）。足が確定してから送ります。米国株はニューヨークの 9:45〜16:00 の15分ごと、日本株は 9:15〜11:30 と 12:45〜15:30 の15分ごとに足が確定し、Yahoo の最後の約定の時刻がそれを過ぎたら判定します。確定から45分を過ぎた足は送りません。日本株の前場の引け（11:30）の値段は、Yahoo では1本の足（11:30〜11:45）になり、チャートと MACD の600本に入りますが、その足ではメールを送りません。その足を判定できるのは 12:45 からの午後の読み込みで、確定から45分を過ぎているためです（コードから数えたもので、昼休みの間の Yahoo の答えは、まだ見ていません）。東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、日本株のメールは足が確定してから15分ほど後に判定して送ります（15分足で実際に何分後になるかは、まだ測っていません）。米国株は、1時間足の時に、確定の数秒後に送っていました（2026-11-05 の2通。15分足では、まだ見ていません）。受信箱に届くまでの時間は確かめていません。",
    );
    expect(back43(items[5], V43S.notes5.ja)).toBe("週末と、足が無い日（祝日など）は判定しません。米国の取引が早く終わる日は、最後の足（終わりの15分）も、ほかの足と同じく確定の後の読み込みで判定します（本物の早く終わる日では、まだ見ていません）。");
    expect(items[6]).toBe("通知は注文の指示ではありません。届いたサインの勝ち負けの記録は付けていません。");
    // docs §8.133's numbers belong to an earlier rule; v9's two emails are gone
    for (const no of ["1,696回", "99.36%", "−1,837.40%", "1,709通", "95%", "90%", "山・谷", "1通目", "2通目", "損切りも目標もありません", "損切り・利確の目安は付けていません", "MACD の流れ"]) expect(notes, no).not.toContain(no);
    expectFadeGuards(notes, "ja", "the stock notes");
    cleanup();
    render(<SignalAlertSettings call={async () => settings({ indicator: stockIndicator })} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    expect(screen.getByTestId("signal-alerts-rule-stockmacd").textContent).toBe("Stock MACD");
    expect(screen.getByTestId("signal-alerts-indicator-intro").textContent).toBe(en.alerts.indicatorIntro.stockmacd);
    const introEn = en54.alerts.indicatorIntro.stockmacd;
    expect(introEn).toBe(V53S.intro.en[1]);
    expect(introEn).toContain("The MACD fade (the same email as on the currency pairs, one a bar) on US and Japanese stocks' 1-hour charts (every stock on its 1-hour chart; the owner chose the timeframe). When a 1-hour bar closes with");
    expect(introEn).toContain("Not measured on stocks (judging every stock on 1-hour bars has not been measured either).");
    expect(introEn).not.toMatch(/(?<!1)5-minute|15-minute|30-minute/);
    for (const name of SHARES_EN) expect(introEn, name).not.toContain(name);
    const introEnWas = was.en.alerts.indicatorIntro.stockmacd;
    expect(introEnWas).toContain("The MACD fade (the same email as on the currency pairs, one a bar) on US and Japanese stocks' 15-minute charts (the 1-hour chart for Shin-Etsu Chemical, 4063.T, Nintendo, 7974.T, Tokyo Electron, 8035.T, Keyence, 6861.T, Tesla, TSLA, and Meta, META, the 30-minute chart for Mitsubishi UFJ Financial Group, 8306.T, Toyota Motor, 7203.T, and Microsoft, MSFT, and the 5-minute chart for Honda Motor, 7267.T, Mitsubishi Corporation, 8058.T, and Fast Retailing, 9983.T). When a bar closes with");
    expect(introEnWas.split("1-hour").length - 1).toBe(1);
    expect(introEn).toContain("and it was below 100% at the close of the bar before, a SELL (a SELL on a stock is a short sale)");
    expect(introEn).toContain("The price in is the bar's close. No further email while the blue line stays at 100% or more. A later signal on the same stock and side is sent too, whatever came before it.");
    expect(introEn).toContain(NO_TP_EN);
    expect(introEnWas).toContain("Not measured on stocks.");
    for (const no of ["90%", "Email 1", "Email 2", "notice", "every minute", "MACD ride", "target"]) expect(introEn, no).not.toContain(no);
    expectFadeGuards(introEn, "en", "the stock intro (en)");
    expect(screen.getByTestId("signal-alerts-notes").textContent).toBe(en.alerts.stockmacdNotes.join(""));
    const notesEn = en54.alerts.stockmacdNotes.join("");
    const nowEn = en54.alerts.stockmacdNotes;
    for (const [k, key] of Object.entries(V53S_NOTES)) expect(nowEn[Number(k)], key).toBe(V53S[key].en[1]);
    expect(nowEn[0]).toContain("every stock is judged on its 1-hour chart (the owner's choice, 2026-12-11). The tick in the table's \"15m\" column chooses whether a stock is alerted; its emails are judged on 1-hour bars, whatever the stock.");
    expect(nowEn[0]).toContain(`Every stock is judged on 1-hour bars from 11 December 2026 UTC ${HIST_EN}; the 100% rule on 1-hour bars has not been measured either.`);
    expect(nowEn[1]).toContain("a stock is looked at at each 1-hour close (every stock alike).");
    expect(nowEn[3]).toContain("Judging every stock on 1-hour bars is the app owner's choice too (2026-12-11; not measured). The MACD pane is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's pane.");
    expect(nowEn[2]).toContain("measured on 2026-11-06, on the 1-hour reads");
    expect(nowEn.join("\n").split(HIST_EN).join("")).not.toMatch(/(?<!1)5-minute|15-minute|30-minute/);
    for (const name of SHARES_EN) expect(nowEn.join("\n"), name).not.toContain(name);
    const itemsEn = was.en.alerts.stockmacdNotes;
    expect(itemsEn[0]).toBe(fwd43(V42_NOTE0_EN, V43S.notes0.en));
    expect(itemsEn[1]).toBe(
      "The rule is the same as the currency pairs' MACD fade; a stock is looked at at each 15-minute close (Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta at each 1-hour close, Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft at each 30-minute close, Honda Motor, Mitsubishi Corporation and Fast Retailing at each 5-minute close). " +
        "The MACD(12, 26, 9) blue line, computed on the 600 closed bars ending at the bar, is at 100% or more of the top of the newest 120 bars' pane and was below 100% at the close of the bar before: a SELL; at 100% or more of its bottom and below 100% at the close of the bar before: a BUY (the fade side; a SELL on a stock is a short sale, and the email says so). " +
        "One email a bar, with the bar's close as the price in. No further email while the blue line stays at 100% or more; the next comes after a close below 100% and then a close at 100% or more. A later signal on the same stock and side is sent too, whatever came before it. " +
        "The price when it arrives may differ from the close in the email (the difference has not been measured).",
    );
    expect(itemsEn[3]).toBe(`${NO_TP_EN} ${STOCK_OWNER_EN_V43} The close of a session's last bar may not be tradable until the next session opens (not measured).`);
    expect(itemsEn[4]).toBe("Not measured on stocks. The numbers measured on the five pairs do not apply to stocks. With no stop, some trades can stay open at an unrealised loss. While nobody has a stock ticked it is not watched.");
    expect(back43(itemsEn[2], V43S.notes2.en)).toBe(
      "The bars and the price are Yahoo Finance's public data, the same as the app's stock chart (not an official feed; it may stop). Mailed once the bar has closed: US bars close every 15 minutes from 9:45 to 16:00 New York time, Japanese ones every 15 minutes from 9:15 to 11:30 and from 12:45 to 15:30 Tokyo time; a bar is judged once Yahoo's last trade is past its close. A bar that closed more than 45 minutes ago is not mailed. Tokyo's morning closing price (11:30) is a bar of its own on Yahoo (11:30 to 11:45); it is in the chart and in the MACD's 600 bars, but no email is sent on that bar. It can be judged only at the afternoon's reads, from 12:45, more than 45 minutes after it closed (counted from the code; Yahoo's answer during the lunch break has not been seen yet). Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so Japanese stocks' emails are judged and sent some 15 minutes after the bar closed (how many minutes on 15-minute bars has not been measured yet); US stocks' were sent a few seconds after the close on 1-hour bars (the two on 2026-11-05; not yet seen on 15-minute bars). How long they take to reach the inbox has not been checked.",
    );
    expect(back43(itemsEn[5], V43S.notes5.en)).toBe("Not judged at weekends or on a day with no bars (a holiday). On a US half day the last bar (the last 15 minutes) is judged at a read after its close like any other (not yet seen on a real half day).");
    for (const no of ["1,696", "99.36%", "1,837.40%", "95%", "90%", "peak", "valley", "Email 1", "Email 2", "There is no stop and no target", "MACD ride"]) expect(notesEn, no).not.toContain(no);
    expectFadeGuards(notesEn, "en", "the stock notes (en)");
  });
});

// #291: the owner's video's way (liquidity sweep + EMA cross), on its own chart (gold, 1 minute)
describe("#291 the video's way in the email-alert card", () => {
  const twelve = INDICATOR_PAIRS.filter((p) => indicatorIntervalsFor(p).length < INDICATOR_INTERVALS.length);
  const indicator = {
    rules: ["qtrend", "ultra", "macdx", "sweepx"],
    pairs: INDICATOR_PAIRS,
    intervals: INDICATOR_INTERVALS,
    limited: Object.fromEntries(twelve.map((p) => [p, indicatorIntervalsFor(p)])),
    macdx: { pairs: MACDH_PAIRS, intervals: MACDH_INTERVALS, limited: MACDX_LIMITED },
    sweepx: { pairs: SWEEPX_PAIRS, intervals: SWEEPX_INTERVALS },
  };
  const withSweepx = (over: Record<string, unknown> = {}) => settings({ indicator, ...over });

  it("reads its one chart (gold, 1 minute), and offers nothing when the server sends none", () => {
    const s = withSweepx({ subscriptions: [{ pair: "XAU/USD", interval: "1min", rule: "sweepx" }, { pair: "XAU/USD", interval: "15min", rule: "ultra" }] });
    expect(s.indicator!.sweepx).toEqual({ pairs: ["XAU/USD"], intervals: ["1min"] });
    expect(s.subscriptions.map((x) => x.rule)).toEqual(["sweepx", "ultra"]);
    expect(indicatorChartOffered(s, "XAU/USD", "1min", "sweepx")).toBe(true);
    for (const [pair, iv] of [["XAU/USD", "5min"], ["XAU/USD", "15min"], ["USD/JPY", "1min"], ["USD/JPY", "5min"]]) {
      expect(indicatorChartOffered(s, pair, iv, "sweepx"), `${pair} ${iv}`).toBe(false);
    }
    // the others' are as they were: no rule but this one has gold's 1-minute chart
    expect(indicatorChartOffered(s, "XAU/USD", "15min", "ultra")).toBe(true);
    expect(indicatorChartOffered(s, "XAU/USD", "1min", "ultra")).toBe(false);
    expect(indicatorChartOffered(s, "XAU/USD", "1min", "macdx")).toBe(false);
    // a server that does not send it yet (older than v24): nothing offered for the rule, the others still are
    const old = settings({ indicator: { ...indicator, sweepx: undefined } });
    expect(old.indicator!.sweepx).toBeNull();
    expect(indicatorChartOffered(old, "XAU/USD", "1min", "sweepx")).toBe(false);
    // (v51: the MACD fade's pairs on their 1-hour chart; v43 to v50: USD/JPY on 5 minutes)
    expect(indicatorChartOffered(old, "USD/JPY", "1h", "macdx")).toBe(true);
    expect(indicatorChartOffered(old, "USD/JPY", "5min", "macdx")).toBe(false);
  });

  it("has its own tab with one tick (gold, 1 minute), no all-symbols row, and saves the tick under its own rule", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) =>
      body.action === "set" ? withSweepx({ subscriptions: [{ pair: "XAU/USD", interval: "1min", rule: "sweepx" }] }) : withSweepx()
    );
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-sweepx"));
    expect(screen.getByTestId("signal-alerts-rule-sweepx").textContent).toBe("流動性狩り＋EMAクロス");
    const intro = screen.getByTestId("signal-alerts-indicator-intro").textContent!;
    expect(intro).toContain("EMA20 が EMA80 を上に抜けたら買い");
    expect(intro).toContain("金の1分足だけです");
    expect(intro).toContain("まだ測っていません");
    const grid = screen.getByTestId("signal-alerts-grid");
    expect(grid.querySelectorAll("thead th")).toHaveLength(2);
    expect(grid.querySelectorAll("thead th")[1].textContent).toBe("1分");
    expect(grid.querySelectorAll("tbody tr")).toHaveLength(1);
    expect(screen.queryByTestId("signal-alerts-all-row")).toBeNull();
    expect(screen.queryByTestId("signal-alert-sweepx-all-1min")).toBeNull();
    expect(grid.querySelector("[data-testid$='-none']")).toBeNull();
    expect(screen.getAllByRole("checkbox").filter((el) => grid.contains(el))).toHaveLength(1);
    fireEvent.click(screen.getByTestId("signal-alert-sweepx-XAU/USD-1min"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "XAU/USD", interval: "1min", on: true, rule: "sweepx", lang: "ja" }));
    await waitFor(() => expect((screen.getByTestId("signal-alert-sweepx-XAU/USD-1min") as HTMLInputElement).checked).toBe(true));
    // the other rules' tables keep their all-symbols rows, and have no 1-minute column
    for (const k of ["ultra", "macdx"]) {
      fireEvent.click(screen.getByTestId(`signal-alerts-rule-${k}`));
      expect(screen.getByTestId("signal-alerts-all-row"), k).toBeTruthy();
      expect(screen.queryByTestId(`signal-alert-${k}-XAU/USD-1min`), k).toBeNull();
    }
    // no record is kept of these signals
    fireEvent.click(screen.getByTestId("signal-alerts-rule-sweepx"));
    expect(screen.queryByTestId("signal-alerts-record")).toBeNull();
  });

  it("its notes say what its bars are, when it is sent, and that it has not been measured", async () => {
    render(<SignalAlertSettings call={async () => withSweepx()} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-sweepx"));
    const notes = screen.getByTestId("signal-alerts-notes").textContent!;
    expect(notes).toContain("Swissquote の金の価格をサーバーが約3秒ごとに記録して作った1分足");
    expect(notes).toContain("確定から2分を過ぎた足は送りません");
    expect(notes).toContain("実際に何秒で届くかは、まだ確かめていません");
    expect(notes).toContain("1日100通");
    expect(notes).toContain("この決まりの勝率と1回あたりの損益は、まだ測っていません");
    // the hours it is not judged, and a winter Friday's last hour told as it
    // is: gold trades on, nothing is recorded or judged
    expect(notes).toContain("金曜 21:00〜日曜 22:00 UTC〈日本時間 土曜 6:00〜月曜 7:00〉）は、記録も判定もしません");
    expect(notes).toContain("閉まる直前の1本も、ほかの足と同じく、閉まった5秒後から判定して送ります");
    expect(notes).toContain("毎日の休みと夏時間の週末では、そのメールは、市場が開くまで注文できない時間に届きます");
    expect(notes).toContain("米国の冬時間（11月初め〜3月半ば）の金曜は、金は 22:00 UTC（日本時間 土曜 7:00）まで取引していますが、21:00 UTC からの1時間は記録も判定もしません");
    expect(en.alerts.sweepxNotes.at(-1)).toContain("In US winter time (early November to mid-March) gold trades on Fridays until 22:00 UTC, but its hour from 21:00 UTC is neither recorded nor judged.");
    // not the MACD rule's, nor Q-Trend's and ULTRA's
    expect(notes).not.toContain("GMOコインの通貨ペアだけで判定します");
    expect(notes).not.toContain("Twelve Data の無料枠");
    // the card's intro names all six kinds
    expect(ja.alerts.intro("a@b.c")).toContain("流動性狩り＋EMAクロス");
    expect(ja.alerts.introNoEmail).toContain("流動性狩り＋EMAクロス");
    expect(en.alerts.intro("a@b.c")).toContain("Liquidity sweep + EMA cross");
    expect(en.alerts.introNoEmail).toContain("Liquidity sweep + EMA cross");
  });

  it("against a server that sends no chart for the rule, says so instead of drawing an empty table", async () => {
    render(<SignalAlertSettings call={async () => settings({ indicator: { ...indicator, sweepx: undefined } })} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-sweepx"));
    expect(screen.getByTestId("signal-alerts-sweepx-unavailable").textContent).toContain("まだ使えません");
    expect(screen.queryByTestId("signal-alerts-grid")).toBeNull();
    fireEvent.click(screen.getByTestId("signal-alerts-rule-macdx"));
    expect(screen.queryByTestId("signal-alerts-sweepx-unavailable")).toBeNull();
    // (v51: USD/JPY's MACD fade box under 1時間; v43 to v50: under 5分)
    expect(screen.getByTestId("signal-alert-macdx-USD/JPY-1h")).toBeTruthy();
  });

  it("names its alert in the recent list, with its stop and first target", async () => {
    const call = vi.fn(async () =>
      withSweepx({
        alerts: [
          { id: "s1", kind: "signal", rule: SWEEPX_RULE_ID, pair: "XAU/USD", interval: "1min", side: "BUY", closed_at: "2026-10-12T01:23:00.000Z", entry: 4021.35, stop: 4019.85, target: 4022.85, status: "sent", created_at: "2026-10-12T01:24:06.000Z" },
        ],
      })
    );
    render(<SignalAlertSettings call={call} />);
    const rows = await screen.findAllByTestId("signal-alert-row");
    expect(rows[0].textContent).toContain("XAU/USD 1分 買い（流動性狩り＋EMAクロス）");
    expect(rows[0].textContent).toContain("目安 4021.35 / 損切り 4019.85 / 利確 4022.85");
  });

  it("is in English too", async () => {
    render(<SignalAlertSettings call={async () => withSweepx()} />, "en");
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-sweepx"));
    expect(screen.getByTestId("signal-alerts-rule-sweepx").textContent).toBe("Liquidity sweep + EMA cross");
    expect(screen.getByTestId("signal-alerts-indicator-intro").textContent).toContain("On gold's 1-minute chart only");
    expect(screen.getByTestId("signal-alerts-grid").querySelectorAll("thead th")[1].textContent).toBe("1m");
    const notes = screen.getByTestId("signal-alerts-notes").textContent!;
    expect(notes).toContain("recorded by the server every 3 seconds or so");
    expect(notes).toContain("have not been measured");
  });
});

// v41 per pair (research/macdfade15min-prod-spec.md section 5): every text section 5 writes out whole is the screen's,
// word for word, ja and en (v43: the texts that name the fade's charts with V43's swaps put back, back43; macdxNotes [0]
// is v43's own, V48_NOTE0 since v46; v51: V51's swaps put back first, then V43's; [0] V51_NOTE0) (〔switch〕 is the date of v41's first answer, written in step 4's PR as FUNCTION_VERSION's
// date is, and read here from FUNCTION_VERSION; 〔closing〕 is empty: spec 3.3 item 6's closing-price condition does not
// hold today, src/test/stockmacd-alerts.test.tsx); v40's kept items word for word, copied from 9ca2054; what it changes in
// part is pinned as it says; each pair's chart named as section 5 names it (the per-pair pin); and the forbidden-number
// patterns are the spec's
describe("v41 the screen's texts on the fade, word for word against research/macdfade15min-prod-spec.md section 5", () => {
  // v49: the texts with v48's words put back (back49), held to the spec files as before; the current texts are pinned
  // in the describes above. v52: v51's texts (V52's swaps put back, view51) with v48's words put back. v53: v51's texts
  // ([0] put back to v51's, view51; the others are v51's as they are) with v48's words put back
  const ja51 = view51(jaNow, "ja");
  const en51 = view51(enNow, "en");
  const ja = view48(ja51, "ja");
  const en = view48(en51, "en");
  it("v49: the put-back texts are the current ones but for 「100%」 / \"100%\", [0]'s switch sentence and the intro's not-measured sentence (v52: the current ones with V52's swaps put back, v51's; v53: the current ones with [0] v51's, v51's; v54: the current ones with V54's swaps put back, v53's, then [0] v51's)", () => {
    // (v52: the screen's [0] was v52's; with V52's swaps put back, v51's. v53: v53's, v51's with v53's sentence after
    // it; the other texts on the fade are v51's as they are. v54: v54's, V54_NOTE0; with V54's swaps put back, view53,
    // the texts are v53's)
    // (v55: the screen's [0] is v55's; with V55's swaps put back, view54, v54's)
    expect(view54(jaNow, "ja").alerts.macdxNotes[0]).toBe(V54_NOTE0.ja);
    expect(view54(enNow, "en").alerts.macdxNotes[0]).toBe(V54_NOTE0.en);
    expect(jaNow.alerts.macdxNotes[0]).not.toBe(V54_NOTE0.ja);
    expect(view53(jaNow, "ja").alerts.macdxNotes[0]).toBe(V53_NOTE0.ja);
    expect(view53(enNow, "en").alerts.macdxNotes[0]).toBe(V53_NOTE0.en);
    for (const [now, lang] of [[ja51, "ja"], [en51, "en"]] as const) {
      const d = view53(lang === "ja" ? jaNow : enNow, lang);
      expect(now.alerts.macdxNotes.slice(1), lang).toEqual(d.alerts.macdxNotes.slice(1));
      expect(now.alerts.indicatorIntro.macdx, lang).toBe(d.alerts.indicatorIntro.macdx);
      expect(now.alerts.macdxOtherChart, lang).toBe(d.alerts.macdxOtherChart);
      expect(now.alerts.intro("a@b.c"), lang).toBe(d.alerts.intro("a@b.c"));
      // (the FAQ: only 「メールはいつ届きますか？」 put back, its shares' part; v52 put back three)
      expect(now.lp.faqs.filter((f: { a: string }, k: number) => f.a !== d.lp.faqs[k].a), lang).toHaveLength(1);
    }
    for (const [now, was, lang] of [[ja51, ja, "ja"], [en51, en, "en"]] as const) {
      // (v50: [0] ends with v50's sentence, after v49's; v51: and v51's, after v50's)
      expect(now.alerts.macdxNotes[0]).toBe(V51_NOTE0[lang]);
      expect(was.alerts.macdxNotes[0]).toBe(swapOnce(now.alerts.macdxNotes[0], V49_NOTE0_ADD[lang], "").split("100%").join("96%"));
      expect(was.alerts.indicatorIntro.macdx.split("96%").join("100%").replace(V49_INTRO_MEASURED[lang][0], V49_INTRO_MEASURED[lang][1])).toBe(now.alerts.indicatorIntro.macdx);
      for (const k of [7, 8]) expect(was.alerts.macdxNotes[k]).toBe(now.alerts.macdxNotes[k]);
      // no "100%" left but in [7] and [8]
      for (const t of [...was.alerts.macdxNotes.filter((_, k) => k !== 7 && k !== 8), was.alerts.indicatorIntro.macdx, was.alerts.indicatorIntro.stockmacd, ...was.alerts.stockmacdNotes]) expect(t).not.toContain("100%");
    }
  });
  const spec = readFileSync("research/macdfade15min-prod-spec.md", "utf8");
  // the spec's lines joined: ja with nothing between, en with a space (as src/test/landing.test.tsx reads it)
  const specJa = spec.replace(/\n +/g, "");
  const specEn = spec.replace(/\n +/g, " ");
  const inJa = (t: string) => expect(specJa, t.slice(0, 60)).toContain(`「${t}」`);
  const inEn = (t: string) => expect(specEn, t.slice(0, 60)).toContain(`"${t}"`);

  it("the card intro (its lead too), ja and en (v43: the fade's timing swapped back to v41's; v48 and v49: gold's first; v50: gold's v40's words again, no swap; v51: the pairs' timing swapped back to v50's first)", () => {
    inJa(back43(back43(ja.alerts.intro("${email}"), V51.timing.ja), V43.timing.ja));
    inEn(back43(back43(en.alerts.intro("${email}"), V51.timing.en), V43.timing.en));
    // (v51: v41's words for EUR/JPY, AUD/JPY and EUR/USD on 1-hour bars, the reads 0, 3 and 5 minutes after the close, are
    // v51's words for the five pairs)
    expect(specJa).toContain("ユーロ/円・豪ドル/円・ユーロ/ドルは1時間足の確定の直後・3分後・5分後の読み込みで、");
    expect(V51.timing.ja[0][1]).toContain("は1時間足の確定の直後・3分後・5分後の読み込みで、");
    expect(specEn).toContain("on EUR/JPY, AUD/JPY and EUR/USD at the reads right after the 1-hour close and 3 and 5 minutes after, ");
    expect(V51.timing.en[0][1]).toContain(" at the reads right after the 1-hour close and 3 and 5 minutes after, ");
  });

  it("macdxNotes: 14 items; [9] whole, ja and en; [11] and [12] with v43's swaps put back; [0] v43's own (v41's 〔switch〕 date in its last sentence); [1], [2] and [13] v40's word for word; [7] and [8] the two runs' notes' version", () => {
    expect(ja.alerts.macdxNotes).toHaveLength(14);
    expect(en.alerts.macdxNotes).toHaveLength(14);
    // v43: [0] rewritten whole (the five pairs on 5 minutes, gold on 1 hour, the charts before the move; v46: EUR/JPY on
    // 15 minutes)
    // (v50: V50_NOTE0 with v49's sentence and its 100% put back; v51: V51_NOTE0)
    expect(ja.alerts.macdxNotes[0]).toBe(back49(V51_NOTE0.ja, "ja"));
    expect(en.alerts.macdxNotes[0]).toBe(back49(V51_NOTE0.en, "en"));
    inJa(ja.alerts.macdxNotes[9]);
    inEn(en.alerts.macdxNotes[9]);
    // (v51: V51's swaps put back first, giving v50's words, then V43's)
    inJa(back43(back43(ja.alerts.macdxNotes[11], V51.notes11.ja), V43.notes11.ja));
    inEn(back43(back43(en.alerts.macdxNotes[11], V51.notes11.en), V43.notes11.en));
    inJa(back43(back43(ja.alerts.macdxNotes[12], V51.notes12.ja), V43.notes12.ja));
    inEn(back43(back43(en.alerts.macdxNotes[12], V51.notes12.en), V43.notes12.en));
    // v51's [12] is v41's words for EUR/JPY, AUD/JPY and EUR/USD on 1-hour bars (the bar 20:00-21:00 UTC on Friday, the
    // same in summer and winter time), said of the five pairs
    expect(specJa).toContain("ユーロ/円・豪ドル/円・ユーロ/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）。");
    expect(ja.alerts.macdxNotes[12]).toContain("ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）。");
    expect(specEn).toContain("on the 1-hour chart of EUR/JPY, AUD/JPY and EUR/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted).");
    expect(en.alerts.macdxNotes[12]).toContain("on the 1-hour chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted).");
    // 〔switch〕: v41's first answer's date, in section 5's form (no mark left), now in [0]'s sentence on the charts before
    expect(SWITCH_JA).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
    expect(SWITCH_EN).toMatch(/^\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/);
    expect(ja.alerts.macdxNotes[0]).toContain(`ドル/円・豪ドル/ドルは15分足（2026年11月18日から${SWITCH_JA}〈UTC〉までは1時間足）で、`);
    expect(en.alerts.macdxNotes[0]).toContain(`USD/JPY and AUD/USD were judged on 15-minute bars (on 1-hour bars from 18 November 2026 to ${SWITCH_EN} UTC)`);
    for (const t of [...ja.alerts.macdxNotes, ...en.alerts.macdxNotes]) expect(t).not.toContain("〔switch〕");
    // v40's items kept word for word (9ca2054 src/lib/i18n/ja.ts:2141, :2142, :2152; en.ts:2036, :2037, :2047); v48: [1]
    // and [2] with V48's swaps put back; v50: v40's words again, no swap
    expect(ja.alerts.macdxNotes[1]).toBe("金の足は Twelve Data のものです（GMOコインに金がないため。Twelve Data の1日の読み込み回数は、チャートや金のほかの通知と分け合っています。1日の上限に達した日は、足を読めずに、金のメールが出ないことがあります）。足は小数2桁に丸めた値で、MACD もその値で計算します。確定の1分後から判定します。足は、すでに保存されている足（チャートや、サーバーの前回までの確認が読んで保存したもの）にその足があればそれを使い（金のチャートを開いていると、確定の数秒後に保存されることがあります）、なければ Twelve Data から読みます。読めたのに足がまだ無い時は、確定の約4分後にもう1回だけ読み、それでも無ければその足は送りません。読み込みそのものが失敗した時は、確定から30分まで、1〜3分おきに読み直します。確定から30分を過ぎた足は送りません。");
    expect(ja.alerts.macdxNotes[2]).toBe("金の足は、確定の直後（数秒後〜1分後）に読んだ足が、あとで読み直した足と同じかは、まだ確かめていません。金の1時間足を、本番で確定の何秒後に送るかも、まだ見ていません。");
    expect(ja.alerts.macdxNotes[13]).toBe("金は、毎日の休み（1時間）の足と、日曜に市場が開く前の足（日曜 22:00 UTC 以後に確定するもの）にも、Twelve Data がほとんど動かない足を返すので、それらの足は判定します（合図が出れば送ります）。金曜の引け後の1本と、日曜の市場が開く前の数時間の足（日曜 22:00 UTC より前に確定するもの）は、判定はしませんが、MACD の計算と、新しい120本には入ります。これは、保存された足（2026年8月16日〜10月12日、米国の夏時間）で見たことです。冬時間（11月1日から）の足と、祝日の足の動きは、まだ見ていません（祝日だけの決まりもありません）。毎日の休みの頭に確定する足（米国の夏時間は 21:00 UTC、日本時間 6:00）のメールは、休みの間に届きます。休みの間に注文が通るかは、確かめていません。");
    expect(en.alerts.macdxNotes[1]).toBe("Gold's bars are Twelve Data's (GMO Coin does not carry gold; Twelve Data's daily allowance of reads is shared with the chart and gold's other alerts, and on a day it runs out the bar cannot be read and no gold email may come). The bars are rounded to 2 decimals and MACD is worked out on those. Judging starts a minute after the close. The bar is taken from the bars already stored (read and kept by the chart or by the server's earlier checks) if they have it (a gold chart left open may have kept it a few seconds after the close), otherwise it is read from Twelve Data. If the read works but the bar is not there yet, it is read once more about four minutes after the close, and if it is still not there the bar is not sent. If the read itself fails, it is tried again every one to three minutes until half an hour after the close. A bar more than half an hour after its close is not sent.");
    expect(en.alerts.macdxNotes[2]).toBe("Whether a bar read soon after its close (a few seconds to a minute) is the same as one read again later has not been checked, and how many seconds after the close gold's 1-hour alert is sent has not been seen in production yet.");
    expect(en.alerts.macdxNotes[13]).toBe("On gold, Twelve Data returns a bar that barely moves for the daily break (one hour) and for the hour before the market opens on Sunday (a bar that closes from 22:00 UTC on Sunday), and those bars are judged (a signal is sent if one fires). The bar after Friday's close and the bars of the hours before Sunday's open (those that close before 22:00 UTC on Sunday) are not judged, but they count in MACD and in the newest 120 bars. This is what the stored bars of 16 August to 12 October 2026 (US summer time) show; winter-time bars (from 1 November) and the bars of holidays have not been looked at yet (there is no rule for holidays either). The email for a bar that closes at the start of the daily break (21:00 UTC, 6:00 Japan time, in US summer time) arrives during the break; whether an order goes through during the break has not been checked.");
    // the two measured paragraphs: the 15-minute run's, then the 1-hour run's (4.5)
    // (v55: v54's, the record this describe holds; the screen's are the module's, v55's)
    for (const [k, tf] of [[7, "15min"], [8, "1h"]] as const) {
      expect(ja.alerts.macdxNotes[k]).toBe(FADE_MEASURED_NOTES_V54[tf].ja);
      expect(en.alerts.macdxNotes[k]).toBe(FADE_MEASURED_NOTES_V54[tf].en);
    }
  });

  it("stockmacdNotes [2] (〔closing〕 empty), [3] and [5]'s sentence; [0] and [1] changed as section 5 says (v43: [0] to [3] with V43S's swaps put back)", () => {
    const j2 = specJa.match(/「(足と値段は Yahoo Finance の公開データで、チャートの株の足と同じです[^」]*)」/)![1];
    expect(back43(ja.alerts.stockmacdNotes[2], V43S.notes2.ja)).toBe(j2.replace("〔closing〕", ""));
    const e2 = specEn.match(/"(The bars and the price are Yahoo Finance's public data, the same as the app's stock chart[^"]*)"/)![1];
    expect(back43(en.alerts.stockmacdNotes[2], V43S.notes2.en)).toBe(e2.replace("〔closing〕", ""));
    inJa(back43(ja.alerts.stockmacdNotes[3], V43S.notes3.ja));
    inEn(back43(en.alerts.stockmacdNotes[3], V43S.notes3.en));
    expect(specJa).toContain("「米国の取引が早く終わる日は、最後の足（終わりの15分）も、ほかの足と同じく確定の後の読み込みで判定します（本物の早く終わる日では、まだ見ていません）。」");
    expect(back43(ja.alerts.stockmacdNotes[5], V43S.notes5.ja)).toContain("米国の取引が早く終わる日は、最後の足（終わりの15分）も、ほかの足と同じく確定の後の読み込みで判定します（本物の早く終わる日では、まだ見ていません）。");
    expect(back43(en.alerts.stockmacdNotes[5], V43S.notes5.en)).toContain("On a US half day the last bar (the last 15 minutes) is judged at a read after its close like any other (not yet seen on a real half day).");
    // v42 (research/allstocks-prod-spec.md 6.4): [0] replaced; word for word against that spec in its own describe below
    expect(back43(ja.alerts.stockmacdNotes[0], V43S.notes0.ja)).toBe(V42_NOTE0_JA);
    expect(back43(en.alerts.stockmacdNotes[0], V43S.notes0.en)).toBe(V42_NOTE0_EN);
    expect(ja.alerts.stockmacdNotes[0]).not.toContain("の15分足だけで判定します");
    expect(en.alerts.stockmacdNotes[0]).not.toContain("Judged on the 15-minute chart of 8 US stocks");
    expect(back43(ja.alerts.stockmacdNotes[1], V43S.notes1.ja)).toContain("見るのは15分足の確定ごとです");
    expect(specEn).toContain("\"The rule is the same as the currency pairs' MACD fade; a stock is looked at at each 15-minute close.\"");
    expect(back43(en.alerts.stockmacdNotes[1], V43S.notes1.en).startsWith("The rule is the same as the currency pairs' MACD fade; a stock is looked at at each 15-minute close. ")).toBe(true);
    // v43's own: [1] names 4063.T's 1-hour closes
    expect(ja.alerts.stockmacdNotes[1]).toContain("見るのは15分足（信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足）の確定ごとです");
    expect(en.alerts.stockmacdNotes[1].startsWith("The rule is the same as the currency pairs' MACD fade; a stock is looked at at each 15-minute close (Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta at each 1-hour close, Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft at each 30-minute close, Honda Motor, Mitsubishi Corporation and Fast Retailing at each 5-minute close). ")).toBe(true);
    // the owner's sentence of 4.4 item 10, with no 「も」 / "too" (the third review)
    expect(ja.alerts.stockmacdNotes[3]).not.toContain("株も");
    expect(en.alerts.stockmacdNotes[3]).not.toContain("15-minute bars too");
  });

  it("the FAQ's 「メールはいつ届きますか？」 whole and its chart list, the stock data note, the intros' 15-minute words, ja and en (v43: the fade's charts swapped back to v41's; v51: V51's swaps put back first)", () => {
    const answer = (d: typeof ja | typeof en, q: string) => d.lp.faqs.find((f: { q: string; a: string }) => f.q === q)!.a;
    inJa(back43(back43(back43(answer(ja, "メールはいつ届きますか？"), V43S.faq.ja), V51.timing.ja), V43.timing.ja));
    inEn(back43(back43(back43(answer(en, "When do the emails arrive?"), V43S.faq.en), V51.timing.en), V43.timing.en));
    inJa(V43.pairs.ja[0][0]);
    inEn(V43.pairs.en[0][0]);
    // (v51: the list is v51's; v50's, V43.pairs' v43 side, is gone)
    expect(answer(ja, "どの通貨ペアに対応していますか？")).toContain(V51.pairs.ja[0][1]);
    expect(answer(en, "Which currency pairs are covered?")).toContain(V51.pairs.en[0][1]);
    expect(answer(ja, "どの通貨ペアに対応していますか？")).not.toContain(V43.pairs.ja[0][1]);
    expect(answer(en, "Which currency pairs are covered?")).not.toContain(V43.pairs.en[0][1]);
    expect(back43(answer(ja, "どの通貨ペアに対応していますか？"), V51.pairs.ja)).toContain(V43.pairs.ja[0][1]);
    expect(back43(answer(en, "Which currency pairs are covered?"), V51.pairs.en)).toContain(V43.pairs.en[0][1]);
    expect(back43(back43(answer(ja, "どの通貨ペアに対応していますか？"), V51.pairs.ja), V43.pairs.ja)).toContain(V43.pairs.ja[0][0]);
    expect(back43(back43(answer(en, "Which currency pairs are covered?"), V51.pairs.en), V43.pairs.en)).toContain(V43.pairs.en[0][0]);
    // v42 (research/allstocks-prod-spec.md 6.5): the stock data note's last parenthesis (v43: V43S's swap put back)
    expect(back43(ja.live.stockNote, V43S.stockNote.ja).endsWith("「株の MACD」で選べます（Yahoo の検索で見つかる株の15分足。使う人全員で合わせて50銘柄まで）。")).toBe(true);
    expect(back43(en.live.stockNote, V43S.stockNote.en).endsWith("→ Stock MACD (the 15-minute chart of a stock Yahoo's search finds; up to 50 stocks for all users together).")).toBe(true);
    expect(ja.live.stockNote.endsWith("「株の MACD」で選べます（Yahoo の検索で見つかる株の15分足。信越化学工業・任天堂・東京エレクトロン・キーエンス・テスラ・メタは1時間足、三菱UFJフィナンシャル・グループ・トヨタ自動車・マイクロソフトは30分足、ホンダ・三菱商事・ファーストリテイリングは5分足。使う人全員で合わせて50銘柄まで）。")).toBe(true);
    expect(en.live.stockNote.endsWith("→ Stock MACD (the 15-minute chart of a stock Yahoo's search finds, the 1-hour chart for Shin-Etsu Chemical, Nintendo, Tokyo Electron, Keyence, Tesla and Meta, the 30-minute chart for Mitsubishi UFJ Financial Group, Toyota Motor and Microsoft and the 5-minute chart for Honda Motor, Mitsubishi Corporation and Fast Retailing; up to 50 stocks for all users together).")).toBe(true);
    expect(JSON.stringify(ja)).not.toContain("（決まった22銘柄の15分足だけ）");
    expect(JSON.stringify(en)).not.toContain("(the 22 listed stocks' 15-minute charts only)");
    // indicatorIntro.macdx after section 5's four replacements (v41's: v43's swaps put back): 「15分足」 / "15-minute"
    // three times (USD/JPY's and AUD/USD's chart, the owner's 15-minute pane, the 15-minute run), each pair's own chart
    // named. v43's own: once (the 15-minute run, named with the 1-hour one). v51: V51's swaps put back first (v50's text)
    const introJa50 = back43(ja.alerts.indicatorIntro.macdx, V51.intro.ja);
    const introEn50 = back43(en.alerts.indicatorIntro.macdx, V51.intro.en);
    const introJa41 = back43(introJa50, V43.intro.ja);
    const introEn41 = back43(introEn50, V43.intro.en);
    expect(introJa41.split("15分足").length - 1).toBe(3);
    expect(introEn41.split("15-minute").length - 1).toBe(3);
    // v46 to v50: four (EUR/JPY's chart, the 15-minute pane's hours, the 15-minute run named with the 1-hour one, and
    // EUR/JPY's mails judged on a timeframe measured)
    expect(introJa50.split("15分足").length - 1).toBe(4);
    expect(introEn50.split("15-minute").length - 1).toBe(4);
    // v51 (v51's own text, ja51 / en51, V52's swaps put back: the text with v48's words put back holds v48's not-measured
    // sentence, V49_INTRO_MEASURED's first side, which names the four pairs' 5-minute and EUR/JPY's 15-minute bars): once
    // (the 15-minute run, named with the 1-hour one), and no 「5分足」 / "5-minute"
    expect(ja51.alerts.indicatorIntro.macdx.split("15分足").length - 1).toBe(1);
    expect(en51.alerts.indicatorIntro.macdx.split("15-minute").length - 1).toBe(1);
    expect(ja51.alerts.indicatorIntro.macdx).toContain("5ペアを15分足と1時間足で測った数字");
    expect(en51.alerts.indicatorIntro.macdx).toContain("measured on the five pairs on 15-minute and on 1-hour bars");
    // v52 (the screen's own text then): five (the 15-minute run, and four times gold's 15-minute bars: its chart, the two
    // charts judged apart, its pane, not measured on it). v53: v51's again, once. v54 (the screen's own text then, v55's
    // with V55's swaps put back, jaNow54 / enNow54): v51's with V54's swaps (the five pairs' 1-hour bars, gold's 30-minute
    // bars, each one's pane), once. v55 (the screen's own, jaNow / enNow): v54's with V55's swaps, once too
    const jaNow54 = view54(jaNow, "ja");
    const enNow54 = view54(enNow, "en");
    expect(back43(jaNow.alerts.indicatorIntro.macdx, V55_TEXT.macdx.ja)).toBe(jaNow54.alerts.indicatorIntro.macdx);
    expect(jaNow.alerts.indicatorIntro.macdx.split("15分足").length - 1).toBe(1);
    expect(enNow.alerts.indicatorIntro.macdx.split("15-minute").length - 1).toBe(1);
    for (const t of [jaNow.alerts.indicatorIntro.macdx]) expect(t).not.toMatch(/(?<!1)5分足|30分足/);
    for (const t of [enNow.alerts.indicatorIntro.macdx]) expect(t).not.toMatch(/(?<!1)5-minute|30-minute/);
    expect(jaNow54.alerts.indicatorIntro.macdx).not.toBe(ja51.alerts.indicatorIntro.macdx);
    expect(enNow54.alerts.indicatorIntro.macdx).not.toBe(en51.alerts.indicatorIntro.macdx);
    expect(back43(jaNow54.alerts.indicatorIntro.macdx, V54.intro.ja)).toBe(ja51.alerts.indicatorIntro.macdx);
    expect(back43(enNow54.alerts.indicatorIntro.macdx, V54.intro.en)).toBe(en51.alerts.indicatorIntro.macdx);
    expect(jaNow54.alerts.indicatorIntro.macdx.split("15分足").length - 1).toBe(1);
    expect(enNow54.alerts.indicatorIntro.macdx.split("15-minute").length - 1).toBe(1);
    expect(jaNow54.alerts.indicatorIntro.macdx).toContain("5ペアを15分足と1時間足で測った数字");
    expect(enNow54.alerts.indicatorIntro.macdx).toContain("measured on the five pairs on 15-minute and on 1-hour bars");
    for (const t of [jaNow54.alerts.indicatorIntro.macdx, ja51.alerts.indicatorIntro.macdx]) expect(t).not.toMatch(/(?<!1)5分足/);
    for (const t of [enNow54.alerts.indicatorIntro.macdx, en51.alerts.indicatorIntro.macdx]) expect(t).not.toMatch(/(?<!1)5-minute/);
    // (with v48's words put back: v51's 1-hour chart and pane, and v48's not-measured sentence)
    expect(ja.alerts.indicatorIntro.macdx).toBe(back49(ja51.alerts.indicatorIntro.macdx, "ja"));
    expect(ja.alerts.indicatorIntro.macdx).toContain(V49_INTRO_MEASURED.ja[0]);
    for (const [o, n] of [["15分足の MACD(12・26・9)の青い線を使った、逆張りのサインです。15分足が確定した時に、", "MACD(12・26・9)の青い線を使った、逆張りのサインです。足が確定した時に、"], ["ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の15分足だけです。", "ドル/円・豪ドル/ドルの15分足と、ユーロ/円・豪ドル/円・ユーロ/ドルと金（XAU/USD）の1時間足だけです（時間足は、ペアごとにオーナーが選びました）。"], ["96%・足の確定で判定すること・メールを15分足で判定すること・MACD の枠を15分足の新しい120本にすること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。この枠は、アプリの15分足のチャートの枠と同じです。", "96%・足の確定で判定すること・ペアごとの時間足・15分足の MACD の枠を新しい120本にすること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい120本）は、アプリのその時間足のチャートの枠と同じです。"], ["5ペアで測った数字は下の注に、金では測っていません。", "5ペアを15分足と1時間足で測った数字は下の注に、金では測っていません。"]] as Array<[string, string]>) {
      expect(introJa41).not.toContain(o);
      expect(introJa41).toContain(n);
      inJa(o);
      inJa(n);
    }
    for (const [o, n] of [["A fade signal from the 15-minute chart's MACD(12, 26, 9) blue line. When a 15-minute bar closes with", "A fade signal from the MACD(12, 26, 9) blue line. When a bar closes with"], ["15-minute bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD) only.", "15-minute bars of USD/JPY and AUD/USD and 1-hour bars of EUR/JPY, AUD/JPY, EUR/USD and gold (XAU/USD) only (the owner chose each pair's timeframe)."], ["96%, judging at the bar's close, judging the email on 15-minute bars, the MACD pane of the newest 120 15-minute bars, the fade side and stating no take-profit or stop price are the app owner's choices. That pane is the same as the app's 15-minute chart's.", "96%, judging at the bar's close, each pair's timeframe, the 15-minute MACD pane of the newest 120 bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest 120 bars) is the same as the app's chart's on that timeframe."], ["Measured on the five pairs (see the notes below); not measured on gold.", "Measured on the five pairs on 15-minute and on 1-hour bars (see the notes below); not measured on gold."]] as Array<[string, string]>) {
      expect(introEn41).not.toContain(o);
      expect(introEn41).toContain(n);
      inEn(o);
      inEn(n);
    }
    expect(introJa41).toContain(OWNER_JA_V41);
    expect(introEn41).toContain(OWNER_EN_V41);
    // v43: the owner's sentence is v43's (OWNER_INTRO_*), not v41's. v51: v51's (OWNER_INTRO_*_V51: the one timeframe,
    // the 1-hour pane), and v43 to v50's only with V51's swaps put back
    expect(ja.alerts.indicatorIntro.macdx).not.toContain(OWNER_JA_V41);
    expect(en.alerts.indicatorIntro.macdx).not.toContain(OWNER_EN_V41);
    expect(ja.alerts.indicatorIntro.macdx).not.toContain(OWNER_INTRO_JA_V43);
    expect(en.alerts.indicatorIntro.macdx).not.toContain(OWNER_INTRO_EN_V43);
    expect(introJa50).toContain(OWNER_INTRO_JA_V43);
    expect(introEn50).toContain(OWNER_INTRO_EN_V43);
    expect(ja.alerts.indicatorIntro.macdx).toContain(OWNER_INTRO_JA_V51);
    expect(en.alerts.indicatorIntro.macdx).toContain(OWNER_INTRO_EN_V51);
    // the stock intro: v41's two 「15分足」 / "15-minute" (V43S's swaps put back); v43's one, beside 4063.T's 1-hour chart
    expect(back43(ja.alerts.indicatorIntro.stockmacd, V43S.intro.ja).split("15分足").length - 1).toBe(2);
    expect(back43(en.alerts.indicatorIntro.stockmacd, V43S.intro.en).split("15-minute").length - 1).toBe(2);
    expect(ja.alerts.indicatorIntro.stockmacd.split("15分足").length - 1).toBe(1);
    expect(en.alerts.indicatorIntro.stockmacd.split("15-minute").length - 1).toBe(1);
  });

  it("v43: each pair's own chart: 「5分足」 / \"5-minute\" only beside the five pairs (v46: the four), 「1時間足」 / \"1-hour\" only beside gold, no 「15分足」 / \"15-minute\" (v46: but beside EUR/JPY) but where the measured runs or the charts before the move are named; v51: every pair and gold on 1-hour bars, no 「5分足」, 「15分足」 or 「30分足」 / \"5-minute\", \"15-minute\" or \"30-minute\" but where the measured runs or the charts before v51 are named; the shares' texts 15-minute but for their two 1-hour reads", () => {
    // the fade's intro and notes (the two measured paragraphs are their runs', pinned above)
    const fade = (d: typeof ja | typeof en) => [d.alerts.indicatorIntro.macdx, ...d.alerts.macdxNotes.filter((_, k) => k !== 7 && k !== 8)];
    // v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」): v54's pin on the screen's own texts (jaNow / enNow):
    // no 5-minute or 15-minute chart of the fade's, every 30-minute one gold's. v53 (the owner, 2026-12-11: 「金の15分足
    // 取り消して」): v51's pin again on v53's texts (view53: V54's swaps put back), [0]'s v53 sentence (gold's 15-minute
    // days of v52 in the past) taken out too: no pair and no gold on a chart other than the 1-hour one. (v52's pin, gold's
    // 15-minute bars let through, holds on v53's texts too)
    // (v55: v54's pin on v54's texts, view54; the screen's own texts, v55's, gold on 1-hour bars again: v53's pin, below)
    const ja54 = view54(jaNow, "ja");
    const en54 = view54(enNow, "en");
    const ja53 = view53(jaNow, "ja");
    const en53 = view53(enNow, "en");
    for (const t of fade(ja54)) expect(chartWordsLeft54(t, "ja"), t.slice(0, 40)).toEqual([]);
    for (const t of fade(en54)) expect(chartWordsLeft54(t, "en"), t.slice(0, 40)).toEqual([]);
    // v55 (the owner, 2026-12-17: 「金は1時間足で判断して」): v53's pin on the screen's own texts: no pair and no gold on a
    // chart other than the 1-hour one, once [0]'s v55 sentences (V55's second swap of [0]: gold's 30-minute days of 11 to
    // 18 December in the past, then the touch rule and gold's 1-hour bars again) are taken out
    const out55 = (t: string, lang: "ja" | "en") => t.split(V55_MACDX_NOTES[0][lang][1][1]).join("");
    for (const lang of ["ja", "en"] as const) {
      const d = lang === "ja" ? jaNow : enNow;
      expect(d.alerts.macdxNotes[0].split(V55_MACDX_NOTES[0][lang][1][1]).length - 1).toBe(1);
      for (const t of fade(d)) expect(chartWordsLeft53(out55(t, lang), lang), t.slice(0, 40)).toEqual([]);
      // (the sentence taken out names gold's 30-minute bars only as past days, and says the 1-hour bars again)
      expect(V55_MACDX_NOTES[0][lang][1][1]).toContain(lang === "ja" ? "12月18日〈UTC〉まで、また30分足で判定していました" : "from 11 December to 18 December 2026 UTC");
      // v54's texts, as v54 wrote them, fail it (gold's 30-minute bars named as its chart)
      expect(chartWordsLeft53((lang === "ja" ? ja54 : en54).alerts.indicatorIntro.macdx, lang)).not.toEqual([]);
    }
    for (const t of fade(ja53)) expect(chartWordsLeft53(t, "ja"), t.slice(0, 40)).toEqual([]);
    for (const t of fade(en53)) expect(chartWordsLeft53(t, "en"), t.slice(0, 40)).toEqual([]);
    for (const t of fade(ja53)) expect(chartWordsLeft52(t, "ja"), t.slice(0, 40)).toEqual([]);
    for (const t of fade(en53)) expect(chartWordsLeft52(t, "en"), t.slice(0, 40)).toEqual([]);
    // the texts v54 changed (the intro, [0], [1], [2], [11] and [13]) fail v53's pin (gold's 30-minute bars named), so
    // that pin would catch a v54 text in v53's place. (v54's pin does not look at 「1時間足」 / "1-hour", so v53's texts,
    // gold on 1-hour bars, are kept off the screen by the test "v54: none of v53's words", not by this pin)
    for (const [d, lang] of [[ja54, "ja"], [en54, "en"]] as const) {
      const changed54 = [d.alerts.indicatorIntro.macdx, ...[0, 1, 2, 11, 13].map((k) => d.alerts.macdxNotes[k])];
      for (const t of changed54) expect(chartWordsLeft53(t, lang), t.slice(0, 40)).not.toEqual([]);
      expect(chartWordsLeft54(V54_NOTE0[lang], lang)).toEqual([]);
      // (v54's pin catches a v52 text: gold's 15-minute bars named)
      expect(chartWordsLeft54(V52_NOTE0[lang], lang)).not.toEqual([]);
    }
    // the texts v52 changed (the intro, [1], [2], [10], [11] and [13]) pass v51's pin on v53's texts; as v52 wrote them
    // (V52's swaps put forward) they fail it (gold's 15-minute bars named), so the pin catches a v52 text left on the
    // screen; v52's [0] fails v53's pin, v53's [0] passes it
    for (const [d, lang] of [[ja53, "ja"], [en53, "en"]] as const) {
      const changed: Array<[string, readonly Swap[]]> = [[d.alerts.indicatorIntro.macdx, V52.intro[lang]], ...Object.entries(V52_NOTES).map(([k, key]) => [d.alerts.macdxNotes[Number(k)], V52[key][lang]] as [string, readonly Swap[]])];
      for (const [t, swaps] of changed) {
        expect(chartWordsLeft51(t, lang), t.slice(0, 40)).toEqual([]);
        expect(chartWordsLeft51(fwd43(t, swaps), lang), t.slice(0, 40)).not.toEqual([]);
      }
      expect(chartWordsLeft53(V52_NOTE0[lang], lang)).not.toEqual([]);
      expect(chartWordsLeft53(V53_NOTE0[lang], lang)).toEqual([]);
    }
    // v51: v51's pin on v51's texts (ja51 / en51, V52's swaps put back; with v48's words put back, the intro holds v48's
    // not-measured sentence, which names the four pairs' 5-minute and EUR/JPY's 15-minute bars, V49_INTRO_MEASURED)
    for (const t of fade(ja51)) expect(chartWordsLeft51(t, "ja"), t.slice(0, 40)).toEqual([]);
    for (const t of fade(en51)) expect(chartWordsLeft51(t, "en"), t.slice(0, 40)).toEqual([]);
    // and on the texts with v48's words put back, but for that sentence
    for (const t of fade(ja)) expect(chartWordsLeft51(t.split(V49_INTRO_MEASURED.ja[0]).join(""), "ja"), t.slice(0, 40)).toEqual([]);
    for (const t of fade(en)) expect(chartWordsLeft51(t.split(V49_INTRO_MEASURED.en[0]).join(""), "en"), t.slice(0, 40)).toEqual([]);
    // the same texts with V51's swaps put back are v50's, which v43 to v50's pin (chartWordsLeft) lets through, and v51's
    // pin does not (they name the four pairs' 5-minute and EUR/JPY's 15-minute bars as their charts)
    const fade50 = (d: typeof ja | typeof en, lang: "ja" | "en") => [
      back43(d.alerts.indicatorIntro.macdx, V51.intro[lang]),
      back49(V50_NOTE0[lang], lang),
      ...d.alerts.macdxNotes.map((t, k) => (k === 11 ? back43(t, V51.notes11[lang]) : k === 12 ? back43(t, V51.notes12[lang]) : t)).filter((_, k) => k !== 0 && k !== 7 && k !== 8),
    ];
    for (const [d, lang] of [[ja, "ja"], [en, "en"]] as const) {
      const was = fade50(d, lang);
      expect(was).toHaveLength(fade(d).length);
      for (const t of was) expect(chartWordsLeft(t, lang), t.slice(0, 40)).toEqual([]);
      // the intro, [0], [11] and [12] (the four texts of the tab v51 changed) fail v51's pin as v50 wrote them
      const changed = [back43(d.alerts.indicatorIntro.macdx, V51.intro[lang]), back49(V50_NOTE0[lang], lang), back43(d.alerts.macdxNotes[11], V51.notes11[lang]), back43(d.alerts.macdxNotes[12], V51.notes12[lang])];
      for (const t of changed) {
        expect(was, t.slice(0, 40)).toContain(t);
        expect(chartWordsLeft51(t, lang), t.slice(0, 40)).not.toEqual([]);
      }
    }
    // the measured paragraphs: [7] the 15-minute run's, [8] the 1-hour run's, each with v51's 〔mailedOn〕 (v43 to v50's
    // gone)
    expect(ja.alerts.macdxNotes[7]).toContain("確定した15分足、");
    expect(ja.alerts.macdxNotes[8]).toContain("確定した1時間足、");
    expect(en.alerts.macdxNotes[7]).toContain("15-minute bars that closed from");
    expect(en.alerts.macdxNotes[8]).toContain("1-hour bars that closed from");
    for (const [k, tf] of [[7, "15min"], [8, "1h"]] as const) {
      expect(ja.alerts.macdxNotes[k]).toContain(V51_MAILED_ON[tf].ja);
      expect(en.alerts.macdxNotes[k]).toContain(V51_MAILED_ON[tf].en);
      expect(ja.alerts.macdxNotes[k]).not.toContain(V43_MAILED_ON[tf].ja);
      expect(en.alerts.macdxNotes[k]).not.toContain(V43_MAILED_ON[tf].en);
    }
    // v51's pin catches what it is for: a pair or gold on a 5-minute, 15-minute or 30-minute chart (v41's per-pair
    // texts, v43 to v50's, v48's gold), and lets v51's own sentences and the passages it takes out through
    for (const t of [
      "ドル/円・豪ドル/ドルの15分足と、ユーロ/円・豪ドル/円・ユーロ/ドルと金（XAU/USD）の1時間足だけです。",
      "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足と、ユーロ/円の15分足と、金（XAU/USD）の1時間足だけです。",
      "ドル/円の15分足だけです。",
      "ユーロ/円の15分足だけです。",
      "金の5分足だけです。",
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金の5分足だけで判定します。",
      "金の1時間足と5ペアの15分足です。",
      "ユーロ/円の5分足だけです。",
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足だけです。",
      "金の30分足だけです。",
      "ドル/円の30分足だけです。",
      "5ペアを15分足で測った数字です。",
    ])
      expect(chartWordsLeft51(t, "ja"), t).not.toEqual([]);
    for (const t of [
      "15-minute bars of USD/JPY and AUD/USD and 1-hour bars of EUR/JPY, AUD/JPY, EUR/USD and gold (XAU/USD) only.",
      "5-minute bars of USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute bars of EUR/JPY and 1-hour bars of gold (XAU/USD) only.",
      "Judged on the 15-minute chart only for EUR/JPY.",
      "Judged on the 5-minute chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold only.",
      "Judged on the 5-minute chart only for gold.",
      "Measured on the five pairs on 15-minute bars.",
      "5-minute bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD only.",
      "Judged on the 30-minute chart only for gold.",
      "30-minute bars of AUD/USD and gold only.",
    ])
      expect(chartWordsLeft51(t, "en"), t).not.toEqual([]);
    for (const t of [
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足だけです（時間足は、オーナーが選びました）。",
      "ユーロ/円の1時間足だけです。",
      "5ペアの1時間足だけです。",
      "5ペアを15分足と1時間足で測った数字が下の注にあります。",
      V51_NOTE0_HISTORY.ja,
      V51_NOTE0_ADD.ja,
    ])
      expect(chartWordsLeft51(t, "ja"), t).toEqual([]);
    for (const t of [
      "1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD) only (the owner chose the timeframe).",
      "Judged on the 1-hour chart only for EUR/JPY.",
      "The numbers measured on the five pairs on 15-minute and on 1-hour bars (see the notes below) are the earlier rule's.",
      V51_NOTE0_HISTORY.en,
      V51_NOTE0_ADD.en,
    ])
      expect(chartWordsLeft51(t, "en"), t).toEqual([]);
    // v52's pin catches what it is for: a pair on 15-minute bars (the five pairs', EUR/JPY's), gold or a pair on 5-minute
    // or 30-minute bars; and lets gold's 15-minute bars and the passages it takes out through
    for (const t of [
      "ドル/円の15分足だけです。",
      "ユーロ/円の15分足だけです。",
      "金の1時間足と5ペアの15分足です。",
      "金の1時間足と、ドル/円の15分足です。",
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金の15分足だけで判定します。",
      "金の5分足だけです。",
      "金の30分足だけです。",
      "ドル/円の30分足だけです。",
      "5ペアを15分足で測った数字です。",
      "15分足は確定から15分まで読み直します。",
      "金曜の引け後の足（15分足では4本）は判定しません。",
    ])
      expect(chartWordsLeft52(t, "ja"), t).not.toEqual([]);
    for (const t of [
      "15-minute bars of EUR/JPY only.",
      "Judged on the 15-minute chart only for EUR/JPY.",
      "1-hour bars of gold, and 15-minute bars of USD/JPY.",
      "Judged on the 15-minute chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold only.",
      "Measured on the five pairs on 15-minute bars.",
      "Judged on the 5-minute chart only for gold.",
      "Judged on the 30-minute chart only for gold.",
      "A 15-minute bar is re-read for 15 minutes.",
    ])
      expect(chartWordsLeft52(t, "en"), t).not.toEqual([]);
    for (const t of [
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足と、金の15分足だけです。",
      "金は1時間足と15分足で判定します。",
      "時間足（5ペアと金は1時間足、金は15分足も）",
      // (「金曜」 is no gold: the gold named before it is)
      "金は、毎日の休み（1時間。15分足では4本）の足を判定します。金曜の引け後の足（1時間足では1本、15分足では4本）は判定しません。",
      "5ペアを15分足と1時間足で測った数字が下の注にあります。",
      V52_NOTE0.ja,
      V52_NOTE0_ADD.ja,
    ])
      expect(chartWordsLeft52(t, "ja"), t).toEqual([]);
    for (const t of [
      "1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD), and gold's 15-minute bars, only.",
      "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD, and on the 1-hour and the 15-minute chart for gold.",
      "the timeframe (1-hour bars for the five pairs and gold, and 15-minute bars for gold too)",
      "The numbers measured on the five pairs on 15-minute and on 1-hour bars (see the notes below) are the earlier rule's.",
      V52_NOTE0.en,
      V52_NOTE0_ADD.en,
    ])
      expect(chartWordsLeft52(t, "en"), t).toEqual([]);
    // v43 to v50's pin (chartWordsLeft), kept as it was: it catches what it caught: v41's per-pair texts, a pair on
    // 15-minute or 1-hour bars, gold on 5-minute bars, the five pairs and gold on one chart
    for (const t of [
      "ドル/円・豪ドル/ドルの15分足と、ユーロ/円・豪ドル/円・ユーロ/ドルと金（XAU/USD）の1時間足だけです。",
      "ドル/円の15分足だけです。",
      "ユーロ/円の1時間足だけです。",
      "金の5分足だけです。",
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金の5分足だけで判定します。",
      "5ペアの1時間足だけです。",
      "金の1時間足と5ペアの15分足です。",
      // v46: EUR/JPY on 5-minute bars, or a pair other than EUR/JPY on 15-minute bars
      "ユーロ/円の5分足だけです。",
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足だけです。",
      "ユーロ/円・豪ドル/円の15分足だけです。",
      // v48: gold on 1-hour bars, or a pair on 30-minute bars; v50: gold on 30-minute bars, or a pair on them
      "金の30分足だけです。",
      "金（XAU/USD）の30分足だけです。",
      "ドル/円の30分足だけです。",
      "ユーロ/ドルと金の30分足だけです。",
    ])
      expect(chartWordsLeft(t, "ja"), t).not.toEqual([]);
    for (const t of [
      "15-minute bars of USD/JPY and AUD/USD and 1-hour bars of EUR/JPY, AUD/JPY, EUR/USD and gold (XAU/USD) only.",
      "Judged on the 1-hour chart only for EUR/JPY.",
      "Judged on the 5-minute chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold only.",
      "Judged on the 5-minute chart only for gold.",
      "Measured on the five pairs on 15-minute bars.",
      // v46
      "Judged on the 5-minute chart only for EUR/JPY.",
      "5-minute bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD only.",
      "15-minute bars of EUR/JPY and AUD/JPY only.",
      // v48; v50: gold on 30-minute bars
      "Judged on the 30-minute chart only for gold.",
      "30-minute bars of gold (XAU/USD) only.",
      "Judged on the 30-minute chart only for EUR/USD.",
      "30-minute bars of AUD/USD and gold only.",
    ])
      expect(chartWordsLeft(t, "en"), t).not.toEqual([]);
    // and lets v43's own sentences through (v46's since then, v48's, then v50's)
    expect(chartWordsLeft("ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの5分足と、ユーロ/円の15分足と、金（XAU/USD）の1時間足だけです。", "ja")).toEqual([]);
    expect(chartWordsLeft("5-minute bars of USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute bars of EUR/JPY and 1-hour bars of gold (XAU/USD) only.", "en")).toEqual([]);
    // the shares' intro and notes: only 15-minute bars, but for the two 1-hour reads section 5 keeps (the Tokyo delay
    // measured on the 1-hour reads, the US mails sent a few seconds after the close on 1-hour bars) and, v43, the third
    // (the Tokyo bars judged some 15 minutes after the close on 1-hour bars, 2026-11-06), and 4063.T's own: every other
    // 「1時間足」 / "1-hour" in a sentence that names Shin-Etsu Chemical
    const strip = (t: string, keep: string[]) => keep.reduce((x, k) => x.split(k).join(""), t);
    // (v44: or that names Nintendo, also judged on 1-hour bars)
    // v45: or that names one of the five on 1-hour bars (names: the shares judged on that chart)
    const hourLeft = (t: string, sep: RegExp, word: string, ...names: string[]) => t.split(sep).filter((x) => x.includes(word) && !names.some((n) => x.includes(n)));
    const H1_JA = ["信越化学工業", "任天堂", "東京エレクトロン", "キーエンス", "テスラ", "メタ"];
    const H1_EN = ["Shin-Etsu Chemical", "Nintendo", "Tokyo Electron", "Keyence", "Tesla", "Meta"];
    const jaShares = strip([ja.alerts.indicatorIntro.stockmacd, ...ja.alerts.stockmacdNotes].join("\n"), ["1時間足の読み込みで測りました", "1時間足の時に、確定の数秒後に送っていました", "1時間足では、2026-11-06 に、確定の約15分後に判定していました"]);
    expect(hourLeft(jaShares, /。|\n/, "1時間足", ...H1_JA)).toEqual([]);
    // (the intro, [0], [1] and [2] once each, [3] four times: the owner's choice twice, 4063.T's and, v44, 7974.T's, the
    // pane, the app's chart)
    // (v45: and [2] once more, Tesla's 1-hour closes; and [5] twice, Tesla's and Meta's half-day bar, the review of
    // 2026-11-29; v47: three times, the early closes of US_EARLY_CLOSES read at 13:00 as a 1-hour close)
    expect(jaShares.split("1時間足").length - 1).toBe(12);
    const enShares = strip([en.alerts.indicatorIntro.stockmacd, ...en.alerts.stockmacdNotes].join("\n"), ["on the 1-hour reads", "after the close on 1-hour bars", "on 1-hour bars they were judged some 15 minutes after the close on 2026-11-06"]);
    expect(hourLeft(enShares, /\. |\n/, "1-hour", ...H1_EN)).toEqual([]);
    // v45: 「30分足」 / "30-minute" in the shares' texts only in a sentence that names one of the three on 30-minute bars
    expect(hourLeft(jaShares, /。|\n/, "30分足", "三菱UFJフィナンシャル・グループ", "トヨタ自動車", "マイクロソフト")).toEqual([]);
    expect(hourLeft(enShares, /\. |\n/, "30-minute", "Mitsubishi UFJ Financial Group", "Toyota Motor", "Microsoft")).toEqual([]);
    expect(hourLeft("ソニーグループは30分足で判定します。", /。|\n/, "30分足", "三菱UFJフィナンシャル・グループ", "トヨタ自動車", "マイクロソフト")).not.toEqual([]);
    // (v47: 12, [5] three times as in ja)
    expect(enShares.split("1-hour").length - 1).toBe(12);
    // v44: 「5分足」 / "5-minute" in the shares' texts only in a sentence that names Honda Motor (「5分足」 not inside
    // 「15分足」)
    const fiveLeft = (t: string, sep: RegExp, word: RegExp, name: string) => t.split(sep).filter((x) => word.test(x) && !x.includes(name));
    expect(fiveLeft(jaShares, /。|\n/, /(?<!1)5分足/, "ホンダ")).toEqual([]);
    expect(fiveLeft(enShares, /\. |\n/, /(?<!1)5-minute/, "Honda Motor")).toEqual([]);
    // (the intro, [0] and [1] once each, [2] six times, [3] three times: the owner's choice, the pane, the app's chart)
    // (v45: and [2] once more, Fast Retailing's 5-minute rows not seen)
    expect(jaShares.match(/(?<!1)5分足/g)).toHaveLength(13);
    expect(fiveLeft("トヨタ自動車は5分足で判定します。", /。|\n/, /(?<!1)5分足/, "ホンダ")).not.toEqual([]);
    expect(fiveLeft("トヨタ自動車は15分足で判定します。", /。|\n/, /(?<!1)5分足/, "ホンダ")).toEqual([]);
    // with V43S's swaps put back, v41's and v42's texts: no 1-hour word but the two reads
    const before = (d: typeof ja | typeof en, lang: "ja" | "en") =>
      [back43(d.alerts.indicatorIntro.stockmacd, V43S.intro[lang]), ...d.alerts.stockmacdNotes.map((t, k) => (k <= 3 || k === 5 ? back43(t, V43S[`notes${k}` as "notes0"][lang]) : t))].join("\n");
    expect(strip(before(ja, "ja"), ["1時間足の読み込みで測りました", "1時間足の時に、確定の数秒後に送っていました"])).not.toContain("1時間足");
    expect(strip(before(en, "en"), ["on the 1-hour reads", "after the close on 1-hour bars"])).not.toContain("1-hour");
    // the check catches a share on 1-hour bars that names no 4063.T
    expect(hourLeft("トヨタ自動車は1時間足で判定します。", /。|\n/, "1時間足", "信越化学工業")).not.toEqual([]);
    expect(hourLeft("Toyota Motor is judged on the 1-hour chart. ", /\. |\n/, "1-hour", "Shin-Etsu Chemical")).not.toEqual([]);
    // v43's pane, stated in the intro and the notes [11] (120 bars of the timeframe; on 5-minute bars, 10 hours), and not
    // v41's owner's 15-minute pane. v51: the 1-hour chart's pane, 120 × 1 hour = 120 hours (V51_PANE), in both; v43 to
    // v50's 5-minute and 15-minute panes in neither
    for (const t of [ja.alerts.indicatorIntro.macdx, ja.alerts.macdxNotes[11]]) {
      expect(t).toContain("（120本 × 1時間 = 120時間）");
      expect(t).toContain(V51_PANE.ja[1]);
      expect(t).not.toContain("（5分足では120本 × 5分 = 10時間、15分足では120本 × 15分 = 30時間）");
    }
    for (const t of [en.alerts.indicatorIntro.macdx, en.alerts.macdxNotes[11]]) {
      expect(t).toContain("(120 × 1 hour = 120 hours)");
      expect(t).toContain(V51_PANE.en[1]);
      expect(t).not.toContain("(on 5-minute bars, 120 × 5 minutes = 10 hours; on 15-minute bars, 120 × 15 minutes = 30 hours)");
    }
    for (const t of [ja.alerts.indicatorIntro.macdx, ...ja.alerts.macdxNotes]) expect(t).not.toContain("15分足の MACD の枠を新しい120本にすること");
    for (const t of [en.alerts.indicatorIntro.macdx, ...en.alerts.macdxNotes]) expect(t).not.toContain("the 15-minute MACD pane of the newest 120 bars");
    // v52: the screen's own intro and notes [11]: the pane of each timeframe (V52_PANE: 120 hours on 1-hour bars, 30
    // hours on gold's 15-minute bars). v53: v51's 1-hour pane alone again (view53's texts). v54 (the screen's own): the
    // pane of each timeframe again (V54_PANE: 120 hours on 1-hour bars, 60 hours on gold's 30-minute bars), and neither
    // v51's 1-hour pane alone nor v52's
    for (const t of [ja53.alerts.indicatorIntro.macdx, ja53.alerts.macdxNotes[11]]) {
      expect(t).toContain(V52_PANE.ja[0]);
      expect(t).not.toContain(V52_PANE.ja[1]);
      expect(t).not.toContain("金の15分足は120本 × 15分 = 30時間");
    }
    for (const t of [en53.alerts.indicatorIntro.macdx, en53.alerts.macdxNotes[11]]) {
      expect(t).toContain(V52_PANE.en[0]);
      expect(t).not.toContain(V52_PANE.en[1]);
      expect(t).not.toContain("on gold's 15-minute bars, 120 × 15 minutes = 30 hours");
    }
    // (v55: v54's, view54's record; the screen's own below)
    for (const t of [ja54.alerts.indicatorIntro.macdx, ja54.alerts.macdxNotes[11]]) {
      expect(t).toContain(V54_PANE.ja[1]);
      expect(t).toContain("金の30分足は120本 × 30分 = 60時間");
      expect(t).not.toContain(V54_PANE.ja[0]);
      expect(t).not.toContain(V52_PANE.ja[1]);
    }
    for (const t of [en54.alerts.indicatorIntro.macdx, en54.alerts.macdxNotes[11]]) {
      expect(t).toContain(V54_PANE.en[1]);
      expect(t).toContain("on gold's 30-minute bars, 120 × 30 minutes = 60 hours");
      expect(t).not.toContain(V54_PANE.en[0]);
      expect(t).not.toContain(V52_PANE.en[1]);
    }
    // v55 (the screen's own): the 1-hour chart's pane alone, every pair and gold on 1-hour bars; no 30-minute pane, no
    // 15-minute one
    for (const t of [jaNow.alerts.indicatorIntro.macdx, jaNow.alerts.macdxNotes[11]]) {
      expect(t).toContain("120本 × 1時間 = 120時間");
      expect(t).not.toContain(V54_PANE.ja[1]);
      expect(t).not.toContain("金の30分足は120本 × 30分 = 60時間");
      expect(t).not.toContain(V52_PANE.ja[1]);
    }
    for (const t of [enNow.alerts.indicatorIntro.macdx, enNow.alerts.macdxNotes[11]]) {
      expect(t).toContain("120 × 1 hour = 120 hours");
      expect(t).not.toContain(V54_PANE.en[1]);
      expect(t).not.toContain("on gold's 30-minute bars, 120 × 30 minutes = 60 hours");
      expect(t).not.toContain(V52_PANE.en[1]);
    }
    expect(ja.alerts.stockmacdNotes[2]).toContain("1時間足の読み込みで測りました");
    expect(ja.alerts.stockmacdNotes[2]).toContain("1時間足の時に、確定の数秒後に送っていました");
    expect(en.alerts.stockmacdNotes[2]).toContain("on the 1-hour reads");
    expect(en.alerts.stockmacdNotes[2]).toContain("after the close on 1-hour bars");
  });

  it("the forbidden-number patterns are the four of research/macdfade15min-prod-spec.md 3.5, and they catch the numbers they are for", () => {
    expect(FORBIDDEN_NUMBERS).toHaveLength(4);
    for (const p of FORBIDDEN_NUMBERS) expect(spec, p.source.slice(0, 30)).toContain(`\`/${p.source}/\``);
    // each finds the numbers the notes print, so it would catch them on the sales page
    for (const tf of ["15min", "1h"] as const) {
      expect(FORBIDDEN_NUMBERS.some((p) => p.test(FADE_MEASURED_NOTES[tf].ja)), tf).toBe(true);
      expect(FORBIDDEN_NUMBERS.some((p) => p.test(FADE_MEASURED_NOTES[tf].en)), tf).toBe(true);
    }
    expect(FORBIDDEN_NUMBERS[2].test("約545日")).toBe(true);
    expect(FORBIDDEN_NUMBERS[2].test("617 days")).toBe(true);
    expect(FORBIDDEN_NUMBERS[3].test("99.18")).toBe(true);
    // none in the sales page's texts, ja and en (the FAQ among them)
    for (const d of [ja, en]) for (const p of FORBIDDEN_NUMBERS) expect(JSON.stringify(d.lp), p.source.slice(0, 30)).not.toMatch(p);
  });

  it("v43's 5-minute fade rows read as fade rows, their timeframe 「5分」 / \"5m\" from their interval (no app code changes), and gold's 1-hour ones (v11) as before", async () => {
    const rows = [
      { id: "f5-pair", kind: "signal", rule: "macdx_12_26_9_w600_5min_fade96of120_in_v13", pair: "EUR/JPY", interval: "5min", side: "BUY", closed_at: "2026-11-30T01:05:00.000Z", entry: 181.234, stop: null, target: null, status: "sent", created_at: "2026-11-30T01:05:02.000Z" },
      { id: "f1h-gold", kind: "signal", rule: "macdx_12_26_9_w600_1h_fade96of120_in_v11", pair: "XAU/USD", interval: "1h", side: "SELL", closed_at: "2026-11-30T01:00:00.000Z", entry: 4150.12, stop: null, target: null, status: "sent", created_at: "2026-11-30T01:01:10.000Z" },
    ];
    const s = settings({ alerts: rows });
    expect(s.alerts.map((r) => [r.rule, r.interval, r.fade])).toEqual([
      ["macdx", "5min", { pct: 96 }],
      ["macdx", "1h", { pct: 96 }],
    ]);
    render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />);
    const shown = await screen.findAllByTestId("signal-alert-row");
    expect(shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent)).toEqual([
      "EUR/JPY 5分 買い（MACD の逆張り）",
      "XAU/USD 1時間 売り（MACD の逆張り）",
    ]);
  });

  // v51: the five pairs' mails under the '1h' id macdx_12_26_9_w600_1h_fade100of120_in_v15, which gold's rows held since
  // v50 (indicators.ts MACDH_FADE_VERSION_OF); a row's pair tells them apart. v49 and v50's 5-minute and 15-minute rows
  // of the pairs (the same v15 tag) still read as they were written
  it("v51: the pairs' 1-hour fade rows under the v15 id (gold's since v50) read as fade rows at 100%, 「1時間」 / \"1h\" from their interval, each named by its pair; v49 and v50's 5-minute and 15-minute rows read as before (no app code changes)", async () => {
    const rows = [
      { id: "f51-usdjpy", kind: "signal", rule: "macdx_12_26_9_w600_1h_fade100of120_in_v15", pair: "USD/JPY", interval: "1h", side: "SELL", closed_at: "2026-12-08T10:00:00.000Z", entry: 155.123, stop: null, target: null, status: "sent", created_at: "2026-12-08T10:00:20.000Z" },
      { id: "f51-gold", kind: "signal", rule: "macdx_12_26_9_w600_1h_fade100of120_in_v15", pair: "XAU/USD", interval: "1h", side: "BUY", closed_at: "2026-12-08T09:00:00.000Z", entry: 4150.12, stop: null, target: null, status: "sent", created_at: "2026-12-08T09:01:10.000Z" },
      { id: "f50-audusd", kind: "signal", rule: "macdx_12_26_9_w600_5min_fade100of120_in_v15", pair: "AUD/USD", interval: "5min", side: "BUY", closed_at: "2026-12-08T08:05:00.000Z", entry: 0.65432, stop: null, target: null, status: "sent", created_at: "2026-12-08T08:05:02.000Z" },
      { id: "f50-eurjpy", kind: "signal", rule: "macdx_12_26_9_w600_15min_fade100of120_in_v15", pair: "EUR/JPY", interval: "15min", side: "SELL", closed_at: "2026-12-08T07:15:00.000Z", entry: 181.234, stop: null, target: null, status: "sent", created_at: "2026-12-08T07:15:02.000Z" },
    ];
    const s = settings({ alerts: rows });
    expect(s.alerts.map((r) => [r.rule, r.pair, r.interval, r.fade])).toEqual([
      ["macdx", "USD/JPY", "1h", { pct: 100 }],
      ["macdx", "XAU/USD", "1h", { pct: 100 }],
      ["macdx", "AUD/USD", "5min", { pct: 100 }],
      ["macdx", "EUR/JPY", "15min", { pct: 100 }],
    ]);
    const { unmount } = render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />);
    let shown = await screen.findAllByTestId("signal-alert-row");
    expect(shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent)).toEqual([
      "USD/JPY 1時間 売り（MACD の逆張り）",
      "XAU/USD 1時間 買い（MACD の逆張り）",
      "AUD/USD 5分 買い（MACD の逆張り）",
      "EUR/JPY 15分 売り（MACD の逆張り）",
    ]);
    expect(shown[0].querySelector("[data-testid='signal-alert-fade-plan']")!.textContent).toBe("入り 155.123 / 利確・損切りなし");
    unmount();
    render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />, "en");
    shown = await screen.findAllByTestId("signal-alert-row");
    expect(shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent)).toEqual([
      "USD/JPY 1h Sell (MACD fade)",
      "XAU/USD 1h Buy (MACD fade)",
      "AUD/USD 5m Buy (MACD fade)",
      "EUR/JPY 15m Sell (MACD fade)",
    ]);
  });

  it("v52: gold's 15-minute fade rows under the '15min' v15 id (EUR/JPY's in v49 and v50) read as fade rows at 100%, 「15分」 / \"15m\" from their interval, named by their pair, beside gold's 1-hour rows (no app code changes)", async () => {
    const rows = [
      { id: "f52-gold15", kind: "signal", rule: "macdx_12_26_9_w600_15min_fade100of120_in_v15", pair: "XAU/USD", interval: "15min", side: "SELL", closed_at: "2026-12-10T10:15:00.000Z", entry: 4210.55, stop: null, target: null, status: "sent", created_at: "2026-12-10T10:16:05.000Z" },
      { id: "f52-gold1h", kind: "signal", rule: "macdx_12_26_9_w600_1h_fade100of120_in_v15", pair: "XAU/USD", interval: "1h", side: "BUY", closed_at: "2026-12-10T10:00:00.000Z", entry: 4205.1, stop: null, target: null, status: "sent", created_at: "2026-12-10T10:01:10.000Z" },
      { id: "f50-eurjpy", kind: "signal", rule: "macdx_12_26_9_w600_15min_fade100of120_in_v15", pair: "EUR/JPY", interval: "15min", side: "SELL", closed_at: "2026-12-08T07:15:00.000Z", entry: 181.234, stop: null, target: null, status: "sent", created_at: "2026-12-08T07:15:02.000Z" },
    ];
    const s = settings({ alerts: rows });
    expect(s.alerts.map((r) => [r.rule, r.pair, r.interval, r.fade])).toEqual([
      ["macdx", "XAU/USD", "15min", { pct: 100 }],
      ["macdx", "XAU/USD", "1h", { pct: 100 }],
      ["macdx", "EUR/JPY", "15min", { pct: 100 }],
    ]);
    const { unmount } = render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />);
    let shown = await screen.findAllByTestId("signal-alert-row");
    expect(shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent)).toEqual([
      "XAU/USD 15分 売り（MACD の逆張り）",
      "XAU/USD 1時間 買い（MACD の逆張り）",
      "EUR/JPY 15分 売り（MACD の逆張り）",
    ]);
    expect(shown[0].querySelector("[data-testid='signal-alert-fade-plan']")!.textContent).toBe("入り 4210.55 / 利確・損切りなし");
    unmount();
    render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />, "en");
    shown = await screen.findAllByTestId("signal-alert-row");
    expect(shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent)).toEqual([
      "XAU/USD 15m Sell (MACD fade)",
      "XAU/USD 1h Buy (MACD fade)",
      "EUR/JPY 15m Sell (MACD fade)",
    ]);
  });

  it("v41's 15-minute fade rows read as fade rows, their timeframe 「15分」 / \"15m\" from their interval (no app code changes); v40's 1-hour ones still read as fade rows", async () => {
    const rows = [
      { id: "f15-pair", kind: "signal", rule: "macdx_12_26_9_w600_15min_fade96of120_in_v12", pair: "USD/JPY", interval: "15min", side: "SELL", closed_at: "2026-11-23T13:15:00.000Z", entry: 158.412, stop: null, target: null, status: "sent", created_at: "2026-11-23T13:15:02.000Z" },
      { id: "f15-share", kind: "signal", rule: "stockmacd_12_26_9_w600_15min_fade96of120_in_v5", pair: "NVDA", interval: "15min", side: "BUY", closed_at: "2026-11-23T15:00:00.000Z", entry: 180.12, stop: null, target: null, status: "sent", created_at: "2026-11-23T15:00:40.000Z" },
      { id: "f1h-pair", kind: "signal", rule: "macdx_12_26_9_w600_1h_fade96of120_in_v11", pair: "USD/JPY", interval: "1h", side: "BUY", closed_at: "2026-11-23T12:00:00.000Z", entry: 158.2, stop: null, target: null, status: "sent", created_at: "2026-11-23T12:00:20.000Z" },
    ];
    const s = settings({ alerts: rows });
    expect(s.alerts.map((r) => [r.rule, r.interval, r.fade])).toEqual([
      ["macdx", "15min", { pct: 96 }],
      ["stockmacd", "15min", { pct: 96 }],
      ["macdx", "1h", { pct: 96 }],
    ]);
    render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />);
    const shown = await screen.findAllByTestId("signal-alert-row");
    expect(shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent)).toEqual([
      "USD/JPY 15分 売り（MACD の逆張り）",
      "NVDA 15分 買い（株の MACD・逆張り）",
      "USD/JPY 1時間 買い（MACD の逆張り）",
    ]);
  });

  it("v45's 30-minute share rows (v8) read 「30分」 / \"30m\" from their interval, as the 5-minute (v7) and 1-hour (v6) share rows read theirs", async () => {
    const rows = [
      { id: "s30-tokyo", kind: "signal", rule: "stockmacd_12_26_9_w600_30min_fade96of120_in_v8", pair: "8306.T", interval: "30min", side: "BUY", closed_at: "2026-11-30T01:00:00.000Z", entry: 2001.5, stop: null, target: null, status: "sent", created_at: "2026-11-30T01:15:40.000Z" },
      { id: "s30-ny", kind: "signal", rule: "stockmacd_12_26_9_w600_30min_fade96of120_in_v8", pair: "MSFT", interval: "30min", side: "SELL", closed_at: "2026-11-30T15:30:00.000Z", entry: 401.25, stop: null, target: null, status: "sent", created_at: "2026-11-30T15:30:40.000Z" },
      { id: "s5", kind: "signal", rule: "stockmacd_12_26_9_w600_5min_fade96of120_in_v7", pair: "9983.T", interval: "5min", side: "SELL", closed_at: "2026-11-30T00:35:00.000Z", entry: 50010, stop: null, target: null, status: "sent", created_at: "2026-11-30T00:50:40.000Z" },
      { id: "s1h", kind: "signal", rule: "stockmacd_12_26_9_w600_1h_fade96of120_in_v6", pair: "TSLA", interval: "1h", side: "BUY", closed_at: "2026-11-30T15:30:00.000Z", entry: 350.5, stop: null, target: null, status: "sent", created_at: "2026-11-30T15:30:40.000Z" },
    ];
    const s = settings({ alerts: rows });
    expect(s.alerts.map((r) => [r.rule, r.interval, r.fade])).toEqual([
      ["stockmacd", "30min", { pct: 96 }],
      ["stockmacd", "30min", { pct: 96 }],
      ["stockmacd", "5min", { pct: 96 }],
      ["stockmacd", "1h", { pct: 96 }],
    ]);
    const { unmount } = render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />);
    let shown = await screen.findAllByTestId("signal-alert-row");
    expect(shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent)).toEqual([
      "8306.T 30分 買い（株の MACD・逆張り）",
      "MSFT 30分 売り（株の MACD・逆張り）",
      "9983.T 5分 売り（株の MACD・逆張り）",
      "TSLA 1時間 買い（株の MACD・逆張り）",
    ]);
    // no row shows the interval as it is stored
    for (const r of shown) expect(r.textContent).not.toContain("30min");
    expect(ja.alerts.intervals["30min"]).toBe("30分");
    unmount();
    render(<SignalAlertSettings call={async () => settings({ alerts: rows })} />, "en");
    shown = await screen.findAllByTestId("signal-alert-row");
    const labels = shown.map((r) => (r.querySelector("span:not(.font-mono)") as HTMLElement).textContent ?? "");
    expect(labels.map((t) => t.split(" ").slice(0, 2).join(" "))).toEqual(["8306.T 30m", "MSFT 30m", "9983.T 5m", "TSLA 1h"]);
    expect(en.alerts.intervals["30min"]).toBe("30m");
  });
});
// the intro's owner sentence (section 5's third replacement, after the sentence before it)
const OWNER_JA_V41 =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。96%・足の確定で判定すること・ペアごとの時間足・15分足の MACD の枠を新しい120本にすること・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠（新しい120本）は、アプリのその時間足のチャートの枠と同じです。";
const OWNER_EN_V41 =
  "This rule is Sextant's own, not a published indicator. 96%, judging at the bar's close, each pair's timeframe, the 15-minute MACD pane of the newest 120 bars, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane (the newest 120 bars) is the same as the app's chart's on that timeframe.";
// v43's (the timeframes the owner's; the pane stated as 120 bars of the timeframe, 10 hours on 5-minute bars, not as a
// choice of the owner's)
const OWNER_INTRO_JA_V43 =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。96%・足の確定で判定すること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、その時間足の新しい120本（5分足では120本 × 5分 = 10時間、15分足では120本 × 15分 = 30時間）で、アプリのその時間足のチャートの枠と同じです。";
const OWNER_INTRO_EN_V43 =
  "This rule is Sextant's own, not a published indicator. 96%, judging at the bar's close, the timeframes, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the timeframe (on 5-minute bars, 120 × 5 minutes = 10 hours; on 15-minute bars, 120 × 15 minutes = 30 hours), the same as the app's chart's on that timeframe.";
// v51's (the one timeframe, the five pairs' and gold's 1-hour bars; the pane the 1-hour chart's newest 120 bars, 120
// hours), at 96% as the texts with v48's words put back read (view48)
const OWNER_INTRO_JA_V51 =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。96%・足の確定で判定すること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、1時間足の新しい120本（120本 × 1時間 = 120時間）で、アプリの1時間足のチャートの枠と同じです。";
const OWNER_INTRO_EN_V51 =
  "This rule is Sextant's own, not a published indicator. 96%, judging at the bar's close, the timeframe, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 1-hour chart (120 × 1 hour = 120 hours), the same as the app's 1-hour chart's pane.";

// v42 (research/allstocks-prod-spec.md 6.4, 6.5): the stock MACD tab's new and changed texts and the chart's one
// sentence, word for word against that file: a ja text as 「…」 there, an en text as its JSON string there (the spec
// writes the inner quotes of notes [0] as \"), a text with a number as its template there (`…${n}…`)
describe("v42 the stock MACD tab's texts, word for word against research/allstocks-prod-spec.md 6.4 and 6.5", () => {
  // v53: the shares' texts with V53S's swaps put back (view51), v51's (and v52's): every share on 1-hour bars rewrote
  // them; the screen's own are pinned in the test "v53: the shares' texts" below and in src/test/stockmacd-alerts.test.tsx
  const ja = view51(jaNow, "ja");
  const en = view51(enNow, "en");
  const spec = readFileSync("research/allstocks-prod-spec.md", "utf8");
  const specOne = spec.replace(/\n +/g, " ");
  const T = (s: string) => s as unknown as number;
  it("the plain texts, ja and en", () => {
    const keys = ["stockmacdSearchLabel", "stockmacdNoHits", "stockmacdHeader", "stockmacdAllRow", "stockmacdCountUnread", "stockmacdNotFound", "stockmacdCheckFailed"] as const;
    for (const k of keys) {
      expect(spec, k).toContain(`「${ja.alerts[k]}」`);
      expect(spec, k).toContain(JSON.stringify(en.alerts[k]));
    }
    // (v43: V43S's swap put back)
    expect(spec).toContain(`「${back43(ja.alerts.stockmacdNotes[0], V43S.notes0.ja)}」`);
    expect(spec).toContain(JSON.stringify(back43(en.alerts.stockmacdNotes[0], V43S.notes0.en)));
    expect([back43(ja.alerts.stockmacdNotes[0], V43S.notes0.ja), back43(en.alerts.stockmacdNotes[0], V43S.notes0.en)]).toEqual([V42_NOTE0_JA, V42_NOTE0_EN]);
    // [1]-[6] unchanged (7 in all)
    expect([ja.alerts.stockmacdNotes.length, en.alerts.stockmacdNotes.length]).toEqual([7, 7]);
  });

  it("the texts with a number, as their templates, ja and en; and filled in", () => {
    const tpl = [
      ja.alerts.stockmacdCount(T("${n}"), T("${cap}")), en.alerts.stockmacdCount(T("${n}"), T("${cap}")),
      ja.alerts.stockmacdFull(T("${cap}")), en.alerts.stockmacdFull(T("${cap}")),
      ja.alerts.stockmacdCapRefused(T("${cap}")), en.alerts.stockmacdCapRefused(T("${cap}")),
      ja.alerts.stockmacdStale("${day}"), en.alerts.stockmacdStale("${day}"),
      ja.alerts.stockmacdShortBars(T("${n}")), en.alerts.stockmacdShortBars(T("${n}")),
    ];
    for (const x of tpl) expect(spec, x).toContain("`" + x + "`");
    expect(ja.alerts.stockmacdCount(48, 50)).toBe("通知している株（使う人全員の合計）: 48/50銘柄");
    expect(en.alerts.stockmacdCount(48, 50)).toBe("Stocks alerted (all users together): 48 of 50");
    expect(ja.alerts.stockmacdShortBars(412)).toBe("Yahoo から読めた15分足が412本で、600本に届くまで判定しません");
    expect(en.alerts.stockmacdShortBars(412)).toBe("412 15-minute bars could be read from Yahoo; not judged until there are 600");
  });

  it("the chart's stock note: only its last parenthesis changed (6.5)", () => {
    expect(spec).toContain("「（決まった22銘柄の15分足だけ）」 → 「（Yahoo の検索で見つかる株の15分足。使う人全員で合わせて50銘柄まで）」");
    expect(specOne).toContain("\"(the 22 listed stocks' 15-minute charts only)\" → \"(the 15-minute chart of a stock Yahoo's search finds; up to 50 stocks for all users together)\"");
    expect(back43(ja.live.stockNote, V43S.stockNote.ja)).toContain("（Yahoo の検索で見つかる株の15分足。使う人全員で合わせて50銘柄まで）");
    expect(back43(en.live.stockNote, V43S.stockNote.en)).toContain("(the 15-minute chart of a stock Yahoo's search finds; up to 50 stocks for all users together)");
    // the rest as before: the way to the tab stays (src/test/stocks.test.tsx reads it on the chart)
    expect(ja.live.stockNote).toContain("株のメール通知は、「設定」→「メール通知」の「株の MACD」で選べます（");
    expect(en.live.stockNote).toContain("Stock emails can be chosen under Settings → Email alerts → Stock MACD (");
  });
});
