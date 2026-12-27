import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render as rtlRender, screen, waitFor, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { LocaleProvider } from "../lib/i18n";
import { readFileSync, readdirSync } from "node:fs";
import { ja } from "../lib/i18n/ja";
import { en } from "../lib/i18n/en";
import { FADE_MEASURED, type FadeMeasured } from "../../supabase/functions/_shared/macd-fade-measured";

const rpc = vi.fn();
vi.mock("@/lib/supabase", () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ signIn: vi.fn(), signUp: vi.fn(), user: null, profile: null }),
  AuthProvider: ({ children }: { children: ReactNode }) => children,
}));

import Landing from "../pages/Landing";
import Login from "../pages/Login";
import Pricing from "../pages/Pricing";
import Contact from "../pages/Contact";
import App from "../App";

const render = (ui: ReactElement, path = "/", locale: "ja" | "en" = "ja") =>
  rtlRender(
    <LocaleProvider initial={locale}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </LocaleProvider>,
  );

beforeEach(() => {
  rpc.mockReset();
  rpc.mockResolvedValue({ data: null, error: null });
});

describe("landing page", () => {
  it("#139: sells the chart and the emails — the analysis's learning loop is gone, and so is its RPC", () => {
    render(<Landing />);
    expect(screen.getByTestId("lp-honest").textContent).toContain(ja.lp.honestTitle);
    expect(rpc).not.toHaveBeenCalled();
    expect(screen.queryByTestId("rulebook-live")).toBeNull();
  });

  it("two plans — Free starts the signup, Pro carries its plan to it; no Light or Standard (docs §8.173)", () => {
    render(<Landing />);
    expect(screen.getAllByText(ja.lp.choosePlan)).toHaveLength(1);
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("Pro")).toBeInTheDocument();
    expect(screen.queryByText("Light")).toBeNull();
    expect(screen.queryByText("Standard")).toBeNull();
  });
});

describe("the landing page's promises match the product", () => {
  for (const [name, d] of [["ja", ja], ["en", en]] as const) {
    it(`${name}: never quotes a win rate anywhere on the page`, () => {
      // The whole point of the honesty section is that no number is claimed
      // on the sales page. A percentage in the copy would contradict it on
      // the same screen.
      const copy = JSON.stringify({ ...d.lp, faqs: d.lp.faqs, honestBody: d.lp.honestBody });
      const percentages = copy.match(/\d+(\.\d+)?\s?%/g) ?? [];
      expect(percentages).toEqual([]);
    });

    it(`${name}: #139: promises no analysis, which came off the screen`, () => {
      const copy = JSON.stringify({ lp: d.lp, pricing: d.pricing.features, index: [d.index.upgradeTitle, d.index.upgradeBody, d.index.disclaimer] });
      expect(copy).not.toMatch(name === "ja" ? /分析|AI/ : /analys|\bAI\b/i);
    });
  }
});

// The sales page's three texts on the MACD fade (research/macdfade15min-prod-spec.md section 5, v41: each pair on its own
// chart, USD/JPY and AUD/USD on 15-minute bars, EUR/JPY, AUD/JPY, EUR/USD and gold on 1-hour bars; research/
// macdfade1h-prod-spec.md section 5 was v40's; v43: the five pairs on 5-minute bars, gold on 1-hour bars, the three
// texts v41's with the changes listed below), word for word, ja and en, with 〔adverse〕 chosen per chart from the
// measured numbers the code holds (_shared/macd-fade-measured.ts FADE_MEASURED["15min"] and FADE_MEASURED["1h"]): no
// percent and no measured number (the tests above, and the four forbidden-number patterns of the spec's 3.5), the fade
// named first with why it is left out of the break-even comparison, and what the numbers cannot hide said without one.
//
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

describe("the sales page's texts on the MACD fade (research/macdfade15min-prod-spec.md section 5)", () => {
  const ADVERSE = {
    ja: "15分足では、合図なしで入った時より、1回あたりの平均が低くありました。15分足では、同じ合図で逆向きに入った時より、1回あたりの平均が低くありました。5ペアのうち、1回あたりの平均がマイナスのペアがありました。測った期間の終わりに、含み損のまま残っていた取引がありました。",
    en: "On 15-minute bars, its mean a trade was below entering with no signal. On 15-minute bars, its mean a trade was below entering the other way on the same signals. On some of the five pairs its mean a trade was below zero. At the end of the period measured, some trades were still open at an unrealised loss.",
  };
  const FAQ_WIN = {
    ja: "MACD の逆張りは、損切りをしない決まりで、損益ゼロに必要な勝率というものがないため、勝率では比べません。それ以外の、過去のチャート（スプレッド込み）で測ったサインは、どれも損益ゼロに必要な勝率に届いていません。数字はアプリ内の説明に載せています。MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。損切りをしないので、含み損のまま残る取引が出ることがあり、合図なしで入った時より良いとは示せていません。15分足では、合図なしで入った時より、1回あたりの平均が低くありました。15分足では、同じ合図で逆向きに入った時より、1回あたりの平均が低くありました。5ペアのうち、1回あたりの平均がマイナスのペアがありました。測った期間の終わりに、含み損のまま残っていた取引がありました。損切りをしないのはこの決まりの作りで、損切りをしないことを勧めるものではありません。金・株と、流動性狩り＋EMAクロスは、まだ測っていません。勝てる根拠として使わないでください。",
    en: "The MACD fade has no stop by design, so it has no break-even win rate and is not compared by one. Of the other signals measured on past charts (spread paid), none reached the win rate needed to break even. The numbers are in the app's notes. The MACD fade has its own numbers, measured on the five pairs only, on 15-minute and on 1-hour bars, in the settings' notes. With no stop, some trades can stay open at an unrealised loss, and it has not been shown to do better than entering with no signal. On 15-minute bars, its mean a trade was below entering with no signal. On 15-minute bars, its mean a trade was below entering the other way on the same signals. On some of the five pairs its mean a trade was below zero. At the end of the period measured, some trades were still open at an unrealised loss. Having no stop is how this rule is built; it is not advice to hold without a stop. Gold, stocks and the liquidity sweep + EMA cross have not been measured. Please do not take them as a reason to expect to win.",
  };
  const HONEST = {
    ja: "MACD の逆張り（5ペアで測定）は、損切りをしない決まりで、損益ゼロに必要な勝率がないため、勝率では比べません。それ以外のアプリのサインは、過去のチャート（11通貨ペア・スプレッド込み）での検証で、どれも損益ゼロに必要な勝率に届いていません。MACD の逆張りは、損切りをしないので、含み損のまま残る取引が出ることがあり、合図なしで入った時より良いとは示せていません。15分足では、合図なしで入った時より、1回あたりの平均が低くありました。15分足では、同じ合図で逆向きに入った時より、1回あたりの平均が低くありました。5ペアのうち、1回あたりの平均がマイナスのペアがありました。測った期間の終わりに、含み損のまま残っていた取引がありました。サインは注文の指示ではなく、判断の材料です。通知したサインの実際の成績は、成績を記録している決まりについて、件数とともにアプリ内にそのまま表示します。MACD の逆張りの成績は、記録も表示もしていません。",
    en: "The MACD fade (measured on five pairs) has no stop by design, so it has no break-even win rate and is not compared by one. Of the app's other signals, none reached the win rate needed to break even on past charts (11 pairs, spread paid). With no stop, some MACD fade trades can stay open at an unrealised loss, and it has not been shown to do better than entering with no signal. On 15-minute bars, its mean a trade was below entering with no signal. On 15-minute bars, its mean a trade was below entering the other way on the same signals. On some of the five pairs its mean a trade was below zero. At the end of the period measured, some trades were still open at an unrealised loss. A signal is not an order to trade; it is something to weigh. For the rules whose results are recorded, the real record of the signals emailed is shown in the app, with how many there were. The MACD fade's results are not recorded or shown.",
  };
  const OTHER = {
    ja: "サインの成績を隠さない点です。過去のチャートでの検証結果と、成績を記録している決まりについては、通知したサインが実際に損切りと利確のどちらに先に届いたかを、勝てていない場合もそのまま表示します。MACD の逆張りは、利確と損切りの値段を書かない決まりで、その成績は記録も表示もしていません。売買のサインは確定した足で判定し（MACD の逆張りも、ペアごとに15分足か1時間足の確定で判定します）、後から消えたり動いたりしません。",
    en: "It does not hide the record. How each rule did on past charts, and, for the rules whose results are recorded, whether each signal emailed reached its stop or its target first, are shown as they are, losing ones included. The MACD fade states no take-profit or stop price, and its results are not recorded or shown. Trade signals are judged on closed bars (the MACD fade too, at 15-minute or 1-hour closes, by pair) and never vanish or move afterwards.",
  };
  const answer = (d: typeof ja | typeof en, q: string) => d.lp.faqs.find((f: { q: string; a: string }) => f.q === q)!.a;
  // v43 (signal-alerts v43; the owner, 2026-11-26 and 2026-11-27): the five pairs' fade emails on 5-minute bars, gold's on
  // 1-hour bars. The three texts are section 5's above (v41's, held against the spec file below) with these changes,
  // each found once: where the fade is judged (OTHER), and that the numbers were measured on 15-minute and 1-hour bars,
  // not on the 5-minute bars the five pairs' emails are judged on (FAQ_WIN, HONEST). No spec file holds v43's
  const once = (t: string, from: string, to: string) => {
    expect(t.split(from).length - 1, from.slice(0, 40)).toBe(1);
    return t.replace(from, to);
  };
  const FAQ_WIN_43 = {
    ja: once(FAQ_WIN.ja, "MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。", "MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。5ペアのメールを判定する5分足では、測っていません。"),
    en: once(FAQ_WIN.en, "in the settings' notes. ", "in the settings' notes. Its emails on the five pairs are judged on 5-minute bars, where it has not been measured. "),
  };
  const HONEST_43 = {
    ja: once(HONEST.ja, "勝率では比べません。", "勝率では比べません。測ったのは15分足と1時間足で、5ペアのメールを判定する5分足では測っていません。"),
    en: once(HONEST.en, "and is not compared by one. ", "and is not compared by one. It was measured on 15-minute and 1-hour bars; its emails on the five pairs are judged on 5-minute bars, where it has not been measured. "),
  };
  const OTHER_43 = {
    ja: once(OTHER.ja, "（MACD の逆張りも、ペアごとに15分足か1時間足の確定で判定します）", "（MACD の逆張りも、5ペアは5分足、金は1時間足の確定で判定します）"),
    en: once(OTHER.en, "(the MACD fade too, at 15-minute or 1-hour closes, by pair)", "(the MACD fade too, at 5-minute closes on the five pairs and 1-hour closes on gold)"),
  };
  // v46 (signal-alerts v46; the owner, 2026-11-30: 「ユーロ円は15分足」): EUR/JPY's emails on 15-minute bars (a timeframe
  // measured), the other four pairs' on 5-minute bars. v43's three texts with these changes, each found once
  const FAQ_WIN_46 = {
    ja: once(FAQ_WIN_43.ja, "5ペアのメールを判定する5分足では、測っていません。", "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルのメールを判定する5分足では、測っていません（ユーロ/円のメールは、測った15分足で判定します）。"),
    en: once(FAQ_WIN_43.en, "Its emails on the five pairs are judged on 5-minute bars, where it has not been measured. ", "Its emails on USD/JPY, AUD/JPY, EUR/USD and AUD/USD are judged on 5-minute bars, where it has not been measured (those on EUR/JPY on 15-minute bars, where it was). "),
  };
  const HONEST_46 = {
    ja: once(HONEST_43.ja, "5ペアのメールを判定する5分足では測っていません。", "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルのメールを判定する5分足では測っていません（ユーロ/円のメールは、測った15分足で判定します）。"),
    en: once(HONEST_43.en, "its emails on the five pairs are judged on 5-minute bars, where it has not been measured. ", "its emails on USD/JPY, AUD/JPY, EUR/USD and AUD/USD are judged on 5-minute bars, where it has not been measured (those on EUR/JPY on 15-minute bars, where it was). "),
  };
  const OTHER_46 = {
    ja: once(OTHER_43.ja, "（MACD の逆張りも、5ペアは5分足、金は1時間足の確定で判定します）", "（MACD の逆張りも、ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足、ユーロ/円は15分足、金は1時間足の確定で判定します）"),
    en: once(OTHER_43.en, "(the MACD fade too, at 5-minute closes on the five pairs and 1-hour closes on gold)", "(the MACD fade too, at 5-minute closes on USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute closes on EUR/JPY and 1-hour closes on gold)"),
  };
  // v48 (signal-alerts v48; the owner, 2026-12-02: 「金は30分足で判断して」): gold's emails on 30-minute bars (not
  // measured on gold, as before). v46's text with this change, found once; the other two texts name no gold chart
  const OTHER_48 = {
    ja: once(OTHER_46.ja, "金は1時間足の確定で判定します）", "金は30分足の確定で判定します）"),
    en: once(OTHER_46.en, "and 1-hour closes on gold)", "and 30-minute closes on gold)"),
  };

  // v51 (signal-alerts v51; the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」, not measured first, as
  // CLAUDE.md says for a change of the emails' timeframe): the five pairs' emails on 1-hour bars, as gold's. v46's three
  // texts with these changes, each found once: where the fade is judged (OTHER: the five pairs and gold at 1-hour
  // closes), and that the five pairs' emails are judged on 1-hour bars while what was measured (on 15-minute and 1-hour
  // bars) is the earlier rule, the emails' current rule not measured yet (FAQ_WIN, HONEST). No percent and no measured
  // number, as before (the tests above and 4.1's below)
  const FAQ_WIN_51 = {
    ja: once(FAQ_WIN_46.ja, "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルのメールを判定する5分足では、測っていません（ユーロ/円のメールは、測った15分足で判定します）。", "5ペアのメールは1時間足で判定しますが、測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。"),
    en: once(FAQ_WIN_46.en, "Its emails on USD/JPY, AUD/JPY, EUR/USD and AUD/USD are judged on 5-minute bars, where it has not been measured (those on EUR/JPY on 15-minute bars, where it was). ", "Its emails on the five pairs are judged on 1-hour bars, but those numbers are the earlier rule's; the emails' current rule has not been measured yet. "),
  };
  const HONEST_51 = {
    ja: once(HONEST_46.ja, "ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルのメールを判定する5分足では測っていません（ユーロ/円のメールは、測った15分足で判定します）。", "5ペアのメールは1時間足で判定します。ただし、測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。"),
    en: once(HONEST_46.en, "; its emails on USD/JPY, AUD/JPY, EUR/USD and AUD/USD are judged on 5-minute bars, where it has not been measured (those on EUR/JPY on 15-minute bars, where it was). ", ", and its emails on the five pairs are judged on 1-hour bars; but what was measured is the earlier rule, and the emails' current rule has not been measured yet. "),
  };
  const OTHER_51 = {
    ja: once(OTHER_46.ja, "（MACD の逆張りも、ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは5分足、ユーロ/円は15分足、金は1時間足の確定で判定します）", "（MACD の逆張りも、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は1時間足の確定で判定します）"),
    en: once(OTHER_46.en, "(the MACD fade too, at 5-minute closes on USD/JPY, AUD/JPY, EUR/USD and AUD/USD, 15-minute closes on EUR/JPY and 1-hour closes on gold)", "(the MACD fade too, at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold)"),
  };

  // v52 (signal-alerts v52; the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first, as CLAUDE.md
  // says for a change of the emails' timeframe): gold's emails on its 15-minute bars too, its 1-hour bars kept. v51's
  // OTHER with that change, found once (OTHER_51 kept as a record, no longer the page's); FAQ_WIN and HONEST name no
  // gold chart and stay v51's
  const OTHER_52 = {
    ja: once(OTHER_51.ja, "金は1時間足の確定で判定します）", "金は1時間足の確定で、金は15分足の確定でも判定します）"),
    en: once(OTHER_51.en, "AUD/USD and gold)", "AUD/USD and gold, and at 15-minute closes on gold too)"),
  };

  // v54 (signal-alerts v54; the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first, as CLAUDE.md
  // says for a change of the emails' timeframe): gold's emails on its 30-minute bars only, the five pairs' on 1-hour bars
  // as v51 to v53. v51's OTHER with that change, found once (OTHER_51 kept as a record, no longer the page's); FAQ_WIN and
  // HONEST name no gold chart and stay v51's
  const OTHER_54 = {
    ja: once(OTHER_51.ja, "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は1時間足の確定で判定します）", "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足、金は30分足の確定で判定します）"),
    en: once(OTHER_51.en, "at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold)", "at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute closes on gold)"),
  };
  // v55 (signal-alerts v55; the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメール
  // ちょうだい。…すべてそれに変えて。」 and 「金は1時間足で判断して」, not measured first): the fade is emailed during the bar
  // (the touch rule), on the five pairs', gold's and the shares' 1-hour bars, so the sentence on closed bars names the
  // other signals only and the fade has two sentences of its own (from the bars that open at 21:00 UTC on 20 December
  // 2026, the week's start, the release having missed 21:00 UTC on 17 December; the blue line may be off the edge at
  // the close, not measured). v54's OTHER with that change, found once (OTHER_54 kept as a record, no longer the page's)
  const OTHER_55 = {
    ja: once(
      OTHER_54.ja,
      "売買のサインは確定した足で判定し（MACD の逆張りも、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足、金は30分足の確定で判定します）、後から消えたり動いたりしません。",
      "MACD の逆張りのほかの売買のサインは、確定した足で判定し、後から消えたり動いたりしません。MACD の逆張り（ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル・金の1時間足と、株の1時間足）は、2026年12月20日 21:00〈UTC〉（日本時間 12月21日 6:00）に始まる足から、足の確定を待たず、足の途中で青い線が枠の端に届いた時点でメールを送ります（この形は測っていません）。足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。",
    ),
    en: once(
      OTHER_54.en,
      "Trade signals are judged on closed bars (the MACD fade too, at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute closes on gold) and never vanish or move afterwards.",
      "Trade signals other than the MACD fade are judged on closed bars and never vanish or move afterwards. The MACD fade (the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold, and stocks' 1-hour bars) is emailed, from the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), the moment the blue line is seen at the pane's edge during the bar, without waiting for the bar to close (this has not been measured). When the bar closes, the blue line may no longer be at the edge (how often has not been measured).",
    ),
  };

  // v50 (signal-alerts v50; the owner, 2026-12-07: 「金の判断して1時間足にして」): gold's emails on 1-hour bars again, so
  // the text was v46's again (OTHER_46), and v48's (OTHER_48) gone. v51: the three texts are v51's (FAQ_WIN_51,
  // HONEST_51, OTHER_51); v46's (v50's) are gone. v52: OTHER is v52's (OTHER_52), v51's gone; FAQ_WIN and HONEST v51's.
  // v53 (signal-alerts v53; the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not
  // measured first): gold's 15-minute bars cancelled, so OTHER is v51's again (OTHER_51) and v52's (OTHER_52) gone;
  // FAQ_WIN and HONEST v51's, as in v52. v54 (signal-alerts v54; the owner, 2026-12-11: 「やっぱり金は30分足で判断して」,
  // not measured first): gold's emails on its 30-minute bars only, so OTHER is v54's (OTHER_54) and v51's (v53's) gone;
  // FAQ_WIN and HONEST v51's, as in v52 and v53. v55 (signal-alerts v55; the owner, 2026-12-17: the fade emailed during
  // the bar, gold on 1-hour bars again, not measured first): OTHER is v55's (OTHER_55) and v54's gone; FAQ_WIN and HONEST
  // v51's, as in v52 to v54
  it("are word for word section 5's with v43's changes (and v46's; v48's, then v50's back to v46's; v51's; v52's, then v53's back to v51's; v54's; v55's), with the 〔adverse〕 chosen", () => {
    expect(answer(ja, "勝率はどのくらいですか？")).toBe(FAQ_WIN_51.ja);
    expect(answer(en, "What is the win rate?")).toBe(FAQ_WIN_51.en);
    expect(ja.lp.honestBody).toBe(HONEST_51.ja);
    expect(en.lp.honestBody).toBe(HONEST_51.en);
    expect(answer(ja, "他のツールと何が違いますか？")).toBe(OTHER_55.ja);
    expect(answer(en, "How is it different from other tools?")).toBe(OTHER_55.en);
    // v55: v54's OTHER (the fade at closes, gold at 30-minute closes) is not the page's any more; no 30-minute bar named
    expect(answer(ja, "他のツールと何が違いますか？")).not.toBe(OTHER_54.ja);
    expect(answer(en, "How is it different from other tools?")).not.toBe(OTHER_54.en);
    expect(answer(ja, "他のツールと何が違いますか？")).not.toContain("30分足");
    expect(answer(en, "How is it different from other tools?")).not.toContain("30-minute");
    expect(answer(ja, "他のツールと何が違いますか？")).toContain("（どのくらいあるかは測っていません）");
    expect(answer(en, "How is it different from other tools?")).toContain("(how often has not been measured)");
    // v54: v51's and v53's OTHER (gold at 1-hour closes) is not the page's any more
    expect(answer(ja, "他のツールと何が違いますか？")).not.toBe(OTHER_51.ja);
    expect(answer(en, "How is it different from other tools?")).not.toBe(OTHER_51.en);
    expect(answer(ja, "他のツールと何が違いますか？")).not.toContain("と金は1時間足");
    expect(answer(en, "How is it different from other tools?")).not.toContain("AUD/USD and gold)");
    // v53: v52's OTHER (gold at 15-minute closes too) is not the page's any more
    expect(answer(ja, "他のツールと何が違いますか？")).not.toBe(OTHER_52.ja);
    expect(answer(en, "How is it different from other tools?")).not.toBe(OTHER_52.en);
    expect(answer(ja, "他のツールと何が違いますか？")).not.toContain("金は15分足");
    expect(answer(en, "How is it different from other tools?")).not.toContain("15-minute closes on gold");
    // v50's (v46's) and v48's are not the page's any more
    expect(answer(ja, "勝率はどのくらいですか？")).not.toBe(FAQ_WIN_46.ja);
    expect(answer(en, "What is the win rate?")).not.toBe(FAQ_WIN_46.en);
    expect(ja.lp.honestBody).not.toBe(HONEST_46.ja);
    expect(en.lp.honestBody).not.toBe(HONEST_46.en);
    for (const old of [OTHER_46, OTHER_48]) {
      expect(answer(ja, "他のツールと何が違いますか？")).not.toBe(old.ja);
      expect(answer(en, "How is it different from other tools?")).not.toBe(old.en);
    }
    for (const t of [FAQ_WIN.ja, HONEST.ja, FAQ_WIN_43.ja, HONEST_43.ja, FAQ_WIN_46.ja, HONEST_46.ja, FAQ_WIN_51.ja, HONEST_51.ja]) expect(t).toContain(ADVERSE.ja);
    for (const t of [FAQ_WIN.en, HONEST.en, FAQ_WIN_43.en, HONEST_43.en, FAQ_WIN_46.en, HONEST_46.en, FAQ_WIN_51.en, HONEST_51.en]) expect(t).toContain(`${ADVERSE.en} `);
    // v41's per-pair words are gone from them
    for (const t of [OTHER_46.ja, OTHER_51.ja, OTHER_52.ja]) expect(t).not.toContain("ペアごとに15分足か1時間足");
    for (const t of [OTHER_46.en, OTHER_51.en, OTHER_52.en]) expect(t).not.toContain("by pair");
    // v46: no text says the five pairs' emails are all judged on 5-minute bars (v51's and v52's neither)
    for (const t of [FAQ_WIN_46.ja, HONEST_46.ja, OTHER_46.ja, FAQ_WIN_51.ja, HONEST_51.ja, OTHER_51.ja, OTHER_52.ja]) expect(t).not.toMatch(/5ペアのメールを判定する5分足|5ペアは5分足/);
    for (const t of [FAQ_WIN_46.en, HONEST_46.en, OTHER_46.en, FAQ_WIN_51.en, HONEST_51.en, OTHER_51.en, OTHER_52.en]) expect(t).not.toMatch(/emails on the five pairs are judged on 5-minute|5-minute closes on the five pairs/);
    // v51: no pair and no gold on a 5-minute, 15-minute or 30-minute chart (the 15-minute bars named are the measured
    // run's: 「15分足と1時間足」 / "15-minute and (on) 1-hour bars", and 〔adverse〕's 「15分足では、」 / "On 15-minute bars, ").
    // v52: gold on its 15-minute chart too (OTHER_52's 「金は15分足の確定でも」 / "15-minute closes on gold too", taken
    // out with the run's words below); no pair on it. 「5分足」 / "5-minute" are matched only where no "1" is before
    // them (up to v51 /5分足/ and /5-minute/ also matched 「15分足」 and "15-minute", which no v51 text had left)
    const runOut = (t: string) =>
      [ADVERSE.ja, `${ADVERSE.en} `, "15分足と1時間足", "on 15-minute and 1-hour bars", "on 15-minute and on 1-hour bars"].reduce((x, k) => x.split(k).join(""), t);
    const goldOut = (t: string) => ["金は15分足の確定でも", "at 15-minute closes on gold too"].reduce((x, k) => x.split(k).join(""), runOut(t));
    for (const t of [FAQ_WIN_51.ja, HONEST_51.ja, OTHER_51.ja, OTHER_52.ja]) expect(runOut(t), t.slice(0, 40)).not.toMatch(/(?<!1)5分足|30分足/);
    for (const t of [FAQ_WIN_51.en, HONEST_51.en, OTHER_51.en, OTHER_52.en]) expect(runOut(t), t.slice(0, 40)).not.toMatch(/(?<!1)5-minute|30-minute/);
    // v52: 「15分足」 / "15-minute" only beside gold (none left once gold's words and the run's are taken out)
    for (const t of [FAQ_WIN_51.ja, HONEST_51.ja, OTHER_52.ja]) expect(goldOut(t), t.slice(0, 40)).not.toContain("15分足");
    for (const t of [FAQ_WIN_51.en, HONEST_51.en, OTHER_52.en]) expect(goldOut(t), t.slice(0, 40)).not.toContain("15-minute");
    expect(runOut(OTHER_52.ja)).toContain("金は15分足の確定でも判定します");
    expect(runOut(OTHER_52.en)).toContain("at 15-minute closes on gold too");
    // (the check finds what it is for: v50's texts name the four pairs' 5-minute and EUR/JPY's 15-minute bars)
    for (const t of [FAQ_WIN_46.ja, HONEST_46.ja, OTHER_46.ja]) expect(runOut(t)).toMatch(/(?<!1)5分足/);
    for (const t of [FAQ_WIN_46.en, HONEST_46.en, OTHER_46.en]) expect(runOut(t)).toMatch(/(?<!1)5-minute/);
    // (and the "1" before it is all that is let through: 「15分足」 / "15-minute" alone do not match)
    expect("ユーロ/円は15分足").not.toMatch(/(?<!1)5分足/);
    expect("15-minute closes").not.toMatch(/(?<!1)5-minute/);
    // (and 「15分足」 beside a pair is caught: v50's OTHER names EUR/JPY's)
    expect(goldOut(OTHER_46.ja)).toContain("15分足");
    expect(goldOut(OTHER_46.en)).toContain("15-minute");
    // v51: the five pairs' emails named on 1-hour bars, and the emails' current rule said not to be measured (CLAUDE.md:
    // what is not measured is said to be not measured)
    for (const t of [FAQ_WIN_51.ja, HONEST_51.ja]) {
      expect(t).toContain("5ペアのメールは1時間足で判定します");
      expect(t).toContain("測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。");
    }
    for (const t of [FAQ_WIN_51.en, HONEST_51.en]) {
      expect(t).toContain("emails on the five pairs are judged on 1-hour bars");
      expect(t).toContain("the emails' current rule has not been measured yet.");
    }
    expect(OTHER_51.ja).toContain("ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は1時間足の確定で判定します");
    expect(OTHER_51.en).toContain("at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold");
    // v52: the five pairs and gold at 1-hour closes as v51, and gold at 15-minute closes too
    expect(OTHER_52.ja).toContain("ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は1時間足の確定で、金は15分足の確定でも判定します");
    expect(OTHER_52.en).toContain("at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold, and at 15-minute closes on gold too");
    // v54: the five pairs at 1-hour closes and gold at 30-minute closes; 「30分足」 / "30-minute" beside gold alone, and no
    // 5-minute or 15-minute word but the run's (none in OTHER); nothing of v48's text (the pairs then on 5 and 15 minutes)
    expect(OTHER_54.ja).toContain("ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは1時間足、金は30分足の確定で判定します");
    expect(OTHER_54.en).toContain("at 1-hour closes on USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD and 30-minute closes on gold");
    expect(runOut(OTHER_54.ja).split("金は30分足").join("")).not.toMatch(/(?<!1)5分足|15分足|30分足/);
    expect(runOut(OTHER_54.en).split("30-minute closes on gold").join("")).not.toMatch(/(?<!1)5-minute|15-minute|30-minute/);
    expect(OTHER_54.ja).not.toBe(OTHER_48.ja);
    expect(OTHER_54.en).not.toBe(OTHER_48.en);
  });

  it("the honesty section on the page shows its text (v51's)", () => {
    render(<Landing />);
    expect(screen.getByTestId("lp-honest").textContent).toContain(HONEST_51.ja);
    expect(screen.getByTestId("lp-honest").textContent).not.toContain(HONEST_46.ja);
  });

  it("the honesty section on the page shows its text in English too (v51's)", () => {
    render(<Landing />, "/", "en");
    expect(screen.getByTestId("lp-honest").textContent).toContain(HONEST_51.en);
    expect(screen.getByTestId("lp-honest").textContent).not.toContain(HONEST_46.en);
  });

  it("〔adverse〕 is research/macdfade1h-prod-spec.md section 5's clauses, in its order, evaluated on each chart's run: met on both as written, on one with its chart in front, on neither left out", () => {
    const clausesOf = (m: FadeMeasured): Array<[boolean, string, string]> => {
      const mean = m.fade.pipsMean!;
      return [
        [mean < 0, "測った期間では、1回あたりの平均はマイナスでした。", "Over the period measured, its mean a trade was below zero."],
        [mean < m.baseMean!, "合図なしで入った時より、1回あたりの平均が低くありました。", "Its mean a trade was below entering with no signal."],
        [mean < m.flowMean!, "同じ合図で逆向きに入った時より、1回あたりの平均が低くありました。", "Its mean a trade was below entering the other way on the same signals."],
        [m.pairs.some((p) => p.mean! < 0), "5ペアのうち、1回あたりの平均がマイナスのペアがありました。", "On some of the five pairs its mean a trade was below zero."],
        [m.fade.open > 0 && m.fade.openPipsWorst! < 0, "測った期間の終わりに、含み損のまま残っていた取引がありました。", "At the end of the period measured, some trades were still open at an unrealised loss."],
      ];
    };
    const c15 = clausesOf(FADE_MEASURED["15min"]);
    const c1h = clausesOf(FADE_MEASURED["1h"]);
    // section 5's table: 15min (run 44535888012) +2.41 against 0, +3.32 and +3.19, AUD/JPY −0.82, 80 open with the worst
    // −1,913.4; 1h (run 44555599946) +3.26 against 0, +3.21 and −2.08, USD/JPY −0.26, 22 open with the worst −1,733.2
    expect(c15.map((c) => c[0])).toEqual([false, true, true, true, true]);
    expect(c1h.map((c) => c[0])).toEqual([false, false, false, true, true]);
    const chosen = (lang: "ja" | "en") =>
      c15
        .map(([on15, cja, cen], i) => {
          const on1h = c1h[i][0];
          const c = lang === "ja" ? cja : cen;
          if (on15 && on1h) return c;
          if (!on15 && !on1h) return null;
          if (lang === "ja") return `${on15 ? "15分足では、" : "1時間足では、"}${c}`;
          return `${on15 ? "On 15-minute bars, " : "On 1-hour bars, "}${c[0].toLowerCase()}${c.slice(1)}`;
        })
        .filter((c): c is string => c !== null);
    expect(chosen("ja").join("")).toBe(ADVERSE.ja);
    expect(chosen("en").join(" ")).toBe(ADVERSE.en);
    // the clauses as section 5 writes them (its lines joined), in both specs
    for (const file of ["research/macdfade15min-prod-spec.md", "research/macdfade1h-prod-spec.md"]) {
      const spec = readFileSync(file, "utf8");
      const specJa = spec.replace(/\n +/g, "");
      const specEn = spec.replace(/\n +/g, " ");
      for (const c of c15) {
        expect(specJa, `${file}: ${c[1]}`).toContain(`「${c[1]}」`);
        expect(specEn, `${file}: ${c[2]}`).toContain(`"${c[2]}"`);
      }
    }
  });

  it("are section 5's own texts: with 〔adverse〕 put back, each is in research/macdfade15min-prod-spec.md (its lines joined)", () => {
    const spec = readFileSync("research/macdfade15min-prod-spec.md", "utf8");
    const specJa = spec.replace(/\n +/g, "");
    const specEn = spec.replace(/\n +/g, " ");
    expect(specJa).toContain(`「${FAQ_WIN.ja.replace(ADVERSE.ja, "〔adverse〕")}」`);
    expect(specJa).toContain(`「${HONEST.ja.replace(ADVERSE.ja, "〔adverse〕")}」`);
    expect(specJa).toContain(`「${OTHER.ja}」`);
    expect(specEn).toContain(`"${FAQ_WIN.en.replace(`${ADVERSE.en} `, "〔adverse〕")}"`);
    expect(specEn).toContain(`"${HONEST.en.replace(`${ADVERSE.en} `, "〔adverse〕")}"`);
    expect(specEn).toContain(`"${OTHER.en}"`);
  });

  it("the 〔adverse〕 chosen is research/macdfade15min-prod-spec.md section 5's, per chart", () => {
    const spec = readFileSync("research/macdfade15min-prod-spec.md", "utf8");
    const specJa = spec.replace(/\n +/g, "");
    const specEn = spec.replace(/\n +/g, " ");
    expect(specJa).toContain(`〔adverse〕 = ja「${ADVERSE.ja}」`);
    expect(specEn).toContain(`en "${ADVERSE.en}"`);
  });

  it("4.1: no measured number; 「利確」 / \"take profit\" only where 4.1 allows; no text says a price will come back", () => {
    const BACK_JA = /(必ず|いずれ|きっと|そのうち|やがて)[^。]{0,8}戻|戻ってく|戻ってき|戻るはず|戻ります/;
    const BACK_EN =
      /\b(always|will|surely|certainly|eventually)\s+(come|comes|go|goes)\s+back\b|\b(always|will|surely|certainly|eventually)\s+(return|returns|recover|recovers)\b|\bcomes?\s+back\s+(eventually|in\s+the\s+end)\b/i;
    // (v51: and v51's three, ja and en; v52: and v52's OTHER; v54: and v54's OTHER)
    for (const t of [FAQ_WIN.ja, HONEST.ja, OTHER.ja, FAQ_WIN.en, HONEST.en, OTHER.en, FAQ_WIN_43.ja, HONEST_43.ja, OTHER_43.ja, FAQ_WIN_43.en, HONEST_43.en, OTHER_43.en, FAQ_WIN_46.ja, HONEST_46.ja, OTHER_46.ja, FAQ_WIN_46.en, HONEST_46.en, OTHER_46.en, FAQ_WIN_51.ja, HONEST_51.ja, OTHER_51.ja, FAQ_WIN_51.en, HONEST_51.en, OTHER_51.en, OTHER_52.ja, OTHER_52.en, OTHER_54.ja, OTHER_54.en]) {
      // no percent; the four forbidden-number patterns (both charts' runs, v40's, the durations, the per-pair comparison)
      expect(t).not.toMatch(/\d+(\.\d+)?\s?%/);
      for (const p of FORBIDDEN_NUMBERS) expect(t, p.source.slice(0, 30)).not.toMatch(p);
      expect(BACK_JA.test(t), t).toBe(false);
      expect(BACK_EN.test(t), t).toBe(false);
    }
    // the whole sales page, ja and en (the FAQ among them): none of the four, and they are the spec's
    for (const d of [ja, en]) for (const p of FORBIDDEN_NUMBERS) expect(JSON.stringify(d.lp), p.source.slice(0, 30)).not.toMatch(p);
    const spec = readFileSync("research/macdfade15min-prod-spec.md", "utf8");
    expect(FORBIDDEN_NUMBERS).toHaveLength(4);
    for (const p of FORBIDDEN_NUMBERS) expect(spec, p.source.slice(0, 30)).toContain(`\`/${p.source}/\``);
    // ja: the fade's 「利確と損切りの値段を書かない決まり」 (4.1) and the other rules' 「損切りと利確のどちらに先に届いたか」 (not
    // this rule's) are the only 「利確」
    const ja3 = [FAQ_WIN.ja, HONEST.ja, OTHER.ja].join("\n");
    expect(ja3).not.toContain("利確の目安");
    expect(ja3.split("MACD の逆張りは、利確と損切りの値段を書かない決まりで、").join("").split("実際に損切りと利確のどちらに先に届いたか").join("")).not.toContain("利確");
    const en3 = [FAQ_WIN.en, HONEST.en, OTHER.en].join("\n");
    expect(en3.toLowerCase()).not.toContain("take-profit level");
    expect(en3.split("The MACD fade states no take-profit or stop price,").join("")).not.toMatch(/take.?profit/i);
  });
});

describe("signup entry points", () => {
  it("opens the signup form when the landing page sends ?tab=signup", () => {
    render(<Login />, "/login?tab=signup");
    // The confirm-password field only exists on the signup form
    expect(screen.getByLabelText(ja.login.confirmPassword)).toBeInTheDocument();
  });

  it("still defaults to signing in for a bare /login", () => {
    render(<Login />, "/login");
    expect(screen.queryByLabelText(ja.login.confirmPassword)).toBeNull();
  });

  it("carries the plan picked on the landing page through to pricing", () => {
    render(<Pricing />, "/pricing?plan=pro");
    expect(screen.getByTestId("chosen-plan").textContent).toContain("Pro");
  });

  it("pricing offers Free and Pro only", () => {
    render(<Pricing />, "/pricing");
    expect(screen.getByTestId("pricing-free").textContent).toBe(ja.pricing.freeIncluded);
    expect(screen.getAllByText(ja.pricing.subscribe)).toHaveLength(1);
    expect(screen.queryByText("Light")).toBeNull();
    expect(screen.queryByText("Standard")).toBeNull();
  });

  it("marks nothing when no plan was picked", () => {
    render(<Pricing />, "/pricing");
    expect(screen.queryByTestId("chosen-plan")).toBeNull();
  });
});

// The price is written by hand in seven files. What a card is charged is the
// payment service's own price (STRIPE_PRICE_PRO), which nothing here can read.
describe("the Pro plan's price", () => {
  const html = ["index.html", "public/404.html"];
  const code = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("test/"))
    .map((f) => `src/${f}`);
  const monthly = /月額([\d,]+)円|¥([\d,]+)(?: a month|\/month|\/月)|\bprice: "¥([\d,]+)"|"price": "(\d+)"/g;

  it("is 12,800 yen in every place that says one", () => {
    const said = [...html, ...code].flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(monthly)].map((m) => ({ file, yen: m.slice(1).find(Boolean)!.replace(/,/g, "") })),
    ).filter(({ yen }) => yen !== "0"); // the Free cards
    expect(said.filter(({ yen }) => yen !== "12800")).toEqual([]);
    expect([...new Set(said.map(({ file }) => file))].sort()).toEqual([
      "index.html",
      "public/404.html",
      "src/lib/i18n/en.ts",
      "src/lib/i18n/ja.ts",
      "src/pages/Landing.tsx",
      "src/pages/Pricing.tsx",
      "src/pages/Tokushoho.tsx",
    ]);
  });

  it("no place still sells Light: the legal notice alone names it, as ended", () => {
    const named = [...html, ...code].filter((file) => /Light ?(?:プラン|plan)/.test(readFileSync(file, "utf8")));
    expect(named).toEqual(["src/pages/Tokushoho.tsx"]);
  });

  it("is on both pages' cards", () => {
    for (const page of [<Landing />, <Pricing />]) {
      const { unmount } = render(page);
      expect(screen.getByText("¥12,800")).toBeInTheDocument();
      unmount();
    }
  });

  it("search engines are told of Pro alone, and the page's own answer on what is free", () => {
    for (const file of html) {
      const data = [...readFileSync(file, "utf8").matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      expect(data.find((d) => d.offers).offers.map((o: { name: string }) => o.name)).toEqual(["Proプラン"]);
      const { a } = ja.lp.faqs.find(({ q }) => q === "無料で使えますか？")!;
      expect(data.find((d) => d.mainEntity).mainEntity.find((q: { name: string }) => q.name === "無料で使えますか？").acceptedAnswer.text).toBe(a);
    }
  });
});

// The top page's link led to /legal, a form never filled in (the name, the
// address and the telephone number still blanks), while the filled page stood at
// /tokushoho. The form is gone and its address leads to the filled page.
describe("the notice under the Specified Commercial Transactions Act", () => {
  // jsdom has no scrollTo
  const scrollTo = vi.spyOn(window, "scrollTo");
  beforeEach(() => { scrollTo.mockReset().mockImplementation(() => {}); });
  afterEach(() => window.history.pushState({}, "", "/"));

  const isFilledIn = () => {
    const row = (label: string) => screen.getByText(label, { selector: "span" }).nextElementSibling!.textContent!;
    expect(window.location.pathname).toBe("/tokushoho");
    expect(row("販売事業者").trim()).not.toBe("");
    expect(row("所在地")).toMatch(/〒\d{3}-\d{4} \S+/);
    expect(row("電話番号")).toMatch(/^0\d{1,3}-\d{2,4}-\d{4}/);
    expect(document.body.textContent).not.toMatch(/（代表者名）|を記載）/);
  };

  it("pressed at the foot of the top page, the filled-in one opens, from its top; the browser's back leaves the place alone", async () => {
    window.history.pushState({}, "", "/");
    rtlRender(<App />);
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("link", { name: /^(特定商取引法に基づく表記|Commercial Transactions Act notice)$/ }));
    isFilledIn();
    expect(scrollTo.mock.calls).toEqual([[0, 0]]);
    window.history.back();
    await waitFor(() => expect(screen.getByTestId("lp-honest")).toBeInTheDocument());
    expect(window.location.pathname).toBe("/");
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("its old address leads to the filled-in one", () => {
    window.history.pushState({}, "", "/legal");
    rtlRender(<App />);
    isFilledIn();
  });

  it("no link in the app and no line for search engines names the old address", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.startsWith("test/")).map((f) => `src/${f}`);
    expect(files.length).toBeGreaterThan(50);
    expect(files.filter((f) => /(?:to=|href=|navigate\()\{?["'`]\/legal\b/.test(readFileSync(f, "utf8")))).toEqual([]);
    const places = [...readFileSync("public/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
    expect(places).toEqual(["/", "/pricing", "/terms", "/privacy", "/tokushoho"]);
  });
});

// The form on this page said "sent" and sent nothing anywhere, from 2026-04-16
// to 2026-12-27; beside it stood an address no other page gave (docs §8.175).
describe("the contact page", () => {
  const address = /\["メールアドレス", "([^"]+)"\]/.exec(readFileSync("src/pages/Tokushoho.tsx", "utf8"))![1];

  it.each([["ja", ja], ["en", en]] as const)("%s: gives the legal notice's address to write to, and no form", (locale, d) => {
    render(<Contact />, "/contact", locale);
    const page = within(screen.getByRole("main"));
    expect(page.getByRole("link", { name: address })).toHaveAttribute("href", `mailto:${address}`);
    expect(page.getByText(d.contact.intro)).toBeInTheDocument();
    expect(d.contact.intro).not.toMatch(/フォーム|\bform\b/i);
    expect(page.queryByRole("textbox")).toBeNull();
    expect(page.queryByRole("button")).toBeNull();
    expect(document.querySelector("form")).toBeNull();
  });

  it("every public place gives that one address", () => {
    const files = ["index.html", "public/404.html", "src/lib/i18n/ja.ts", "src/lib/i18n/en.ts", ...["src/pages", "src/components"].flatMap((d) => readdirSync(d, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${d}/${f}`))];
    const given = files.flatMap((f) => (readFileSync(f, "utf8").match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []).filter((a) => !a.endsWith("example.com")).map((a) => [f, a]));
    expect([...new Set(given.map(([f]) => f))].sort()).toEqual(["index.html", "public/404.html", "src/components/LandingFooter.tsx", "src/pages/Contact.tsx", "src/pages/Privacy.tsx", "src/pages/Tokushoho.tsx"]);
    expect([...new Set(given.map(([, a]) => a))]).toEqual([address]);
  });
});
