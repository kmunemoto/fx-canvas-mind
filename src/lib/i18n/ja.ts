// Japanese is the source of truth for the dictionary shape: `Dict = typeof ja`,
// and every other locale is typed as `Dict`, so adding a key here turns every
// untranslated locale into a compile error rather than a silent fallback.
// That matters more than usual here — a missing string in a trading UI is a
// blank where a price or a direction should be.

// signal-alerts v43: the charts a share's stock MACD email is judged on, as their bar word
const STOCK_CHART_WORD_JA: Record<string, string> = { "5min": "5分足", "15min": "15分足", "30min": "30分足", "1h": "1時間足" };

export const ja = {
  localeName: "日本語",
  // Used for Intl date/number formatting, and sent to the analyze function so
  // the model writes its analysis in the same language the UI is in.
  intlLocale: "ja-JP",

  common: {
    appName: "Sextant",
    cancel: "キャンセル",
    close: "閉じる",
    processing: "処理中...",
    error: "エラー",
    language: "言語",
    dash: "—",
  },

  header: {
    upgrade: "プランをアップグレード",
    changePlan: "プランを変更",
    cancelPending: "(解約予定)",
    signOut: "ログアウト",
    settings: "設定",
  },

  control: {
    intervals: { "1min": "1分足", "2min": "2分足", "3min": "3分足", "4min": "4分足", "5min": "5分足", "10min": "10分足", "15min": "15分足", "30min": "30分足", "1h": "1時間足", "2h": "2時間足", "4h": "4時間足", "8h": "8時間足", "1day": "日足", "1week": "週足", "1month": "月足" },
    // #111: スプレッドだけで失う割合（§8.21 の実測、毎回入った場合）
    cost: (tf: string, share: number | null) =>
      share === null
        ? tf === "1min"
          ? "1分足はスプレッドの負担が最も大きくなります（割合は未測定）。"
          : "日足はスプレッドの負担が最も小さい側です（数字は未測定）。"
        : `${tf}はスプレッドだけで損切り幅の約${Math.round(share * 100)}%を毎回失います（過去の測定）。${share >= 0.1 ? "4時間足・日足の方が負担は小さくなります。" : ""}`,
    analyze: "分析開始",
    analyzing: "分析中...",
    stages: {
      idle: "",
      fetching: "データ取得中...",
      analyzing: "AI分析中...",
      generating_judgment: "総合判断中...",
    },
    remainingToday: (n: number) => `本日の残り: ${n}回`,
    includeFundamental: "経済ニュース・指標も考慮する",
    subscribeToAnalyze: "プランに申し込んで分析する",
    paidFeature: "分析機能は有料プラン専用です",
    fundamentalHelp: "詳細",
    fundamentalOn: "ONで最新ニュース・経済指標を統合分析（精度向上・時間増）",
    fundamentalOff: "OFFでテクニカル指標のみで判断（高速・シンプル）",
    tooltipOn: "ON: 最新ニュース・経済指標を統合分析（精度向上・時間増）",
    tooltipOff: "OFF: テクニカル指標のみで判断（高速・シンプル）",
  },

  stages: {
    banner: "SIGNAL ANALYSIS IN PROGRESS",
    caption: "マルチタイムフレームの構造・レベル・トレンドを解析しています…",
  },

  // The big English word is the trader idiom and stays; the gloss beside it is
  // what stops a reader taking SHORT for a buy.
  direction: {
    label: "DIRECTION",
    BUY: { word: "LONG", gloss: "買い" },
    SELL: { word: "SHORT", gloss: "売り" },
    WAIT: { word: "WAIT", gloss: "様子見" },
    confidence: "確信度スコア",
    // リングは 0〜100 で描かれるが、このシステムがその目盛りを全部使ったことは
    // 一度もない。66 を「90 も出せる目盛りの中の 66」と読ませないために、
    // 実測レンジを数字の真下に添える。固定文にはしない——
    // confidence_calibration() の span.traded から組み立てる（#68）。
    confidenceObserved: (lo: number, hi: number, n: number) =>
      `あなたの記録での実測レンジ ${lo}〜${hi}（約定${n}件）`,
  },

  result: {
    tradePlan: "トレードプラン",
    entry: "エントリー",
    stopLoss: "損切り",
    riskReward: "R:R比",
    tp1: "利確 TP1",
    tp2: "利確 TP2",
    tp3: "利確 TP3",
    // 損切り・TP1 までの距離。ATR は取得データに無いこともあるので省略可
    // (#128: amount は単位込み — "62 pips"、金は "$12.34")
    distance: (amount: string, atr: number | null) =>
      atr === null ? amount : `${amount}・ATR ${atr}倍`,
    // #111: 数量の目安。資金は持たないので、1万通貨あたりの損失だけ
    lossPer10k: (money: string) => `1万通貨で損切りなら ${money} の損失`,
    // #128: 金は1オンスあたり
    lossPerOz: (money: string) => `1オンスで損切りなら ${money} の損失`,
    evidenceNotGold: "この検証は FX の通貨ペアのものです。金（XAU/USD）では測っていません。",
    // 狙う取引期間（#91）。これまでこの画面は時刻を1つも出していなかった
    // （すぐ上のヘッダーが現在時刻を秒まで刻んでいる横で）。「1時間足」は
    // 1時間後を予測するという意味ではなく、実測の保有本数の中央値は
    // 15分/1時間/4時間/日足で 1.05 / 1.67 / 1.26 / 2.82 本 — つまり本数で
    // 見るとほぼ時間足によらない。だから期間は本数で宣言する。
    horizon: {
      label: "狙う期間",
      bars: (tfLabel: string, bars: number, span: string) =>
        `${tfLabel}で${bars}本（市場が開いている時間で${span}）`,
      // 日足で「約120時間」と書いても読めないので、長い期間は日で言う。
      // 数の丸めは辞書側に置く（画面側で足すと言語ごとにずれる）。
      span: {
        minutes: (n: number) => `約${n}分`,
        hours: (n: number) => `約${n}時間`,
        days: (n: number) => `約${n}日`,
      },
      // 市場時間で歩いた終端。30分刻みで求めているので「おおよそ」と書く。
      endsAt: (when: string) => `おおよそ ${when} まで`,
      // ここが一番誤解されやすい。実測: 決着した53件を24本で打ち切ると
      // 2件が落ちて、その2件は**どちらも勝ち**だった。期限ではない。
      notACutoff: "本数は期限ではありません。決着するまで採点は続きます。",
      // TP1 と TP2/TP3 の役割の違い。期間はプランの水準の置き方を変える。
      tpRoles: "TP1 はこの期間内に届くことを狙う水準です。TP2・TP3 はその先の伸びで、期間内に届く前提ではありません。",
      // 期間の記録が無い行。117件の既存行は意図的に遡って埋めていない。
      absent: "この分析には狙う期間が記録されていません。",
      // 1分足（#98）だけに出す。価格を読んでから画面に出るまで実測で中央値
      // 約50秒かかり、1分足ではその間にほぼ1本進む。エントリー価格は「その
      // 時点の現在値」であって、表示された瞬間に約定できる価格ではない。
      staleness: (time: string, seconds: number) =>
        `価格を読んだのは ${time}（表示時点で約${seconds}秒前）。1分足ではその間に相場が動いています。エントリー価格と今の価格の差を確かめてから判断してください。`,
    },
    // あなた自身の記録での、同方向の連敗。9/9〜9/15 の SELL 9 連敗は、9 件目が
    // 出たときに画面のどこにも「前の 8 件は負けた」と書いていなかった。
    // AI はこの数字を見ていない（プランはこれで変わらない）。
    streak: {
      warn: (word: string, n: number, from: string, to: string) =>
        `あなたの記録では、${word} の直近 ${n} 件はすべて負けています（${from} 〜 ${to}）`,
      note: "AI はこの連敗を見ていません。このプランはそれとは別に出ています。",
    },
    evidence: "根拠",
    showAll: (n: number) => `すべて表示（${n}件）`,
    showLess: "折りたたむ",
    // AI の自己採点。何も較正していない数字なので、カードではなく一列のチップ
    ratings: {
      label: "AIの自己評価",
      technical: "テクニカル",
      fundamental: "ファンダ",
      risk: "リスク",
      volatility: "ボラ",
    },
    inferenceChip: "推測",
    inferenceNote: "板情報・出来高・建玉・約定履歴は取得していません。「推測」と付いた記述は値動きからの解釈であって、観測した事実ではありません。",
    // 反対方向のケース（#96）。AI が signal を決める前に、逆の方向の最強の
    // ケースを書く。9/8〜9/15 は SELL 62 件・BUY 1 件で、AI が BUY を提案した
    // 回は 0 だった——反対のケースを書く場所が無かった。
    counterCase: {
      title: "反対のケース",
      who: (word: string, gloss: string) => `${word}（${gloss}）なら:`,
      trigger: "乗り換える条件",
      note: "AI が判断と逆の方向について書いた最強のケースです（v68 以降は任意で、売買の判定には使っていません）。",
    },
    detail: "詳細分析",
    marketContext: "相場環境と水準",
    warnings: "注意",
    // 見送り（WAIT）の理由。entry_check から読むので、警告文の位置や文言には依存しない
    waitReason: {
      label: "見送りの理由",
      // AI 自身が WAIT と答え、その確信度が公開の下限に届かなかった回。サーバー
      // が覆したわけではないので、history.gate.reasons.low_confidence は使わない
      ownLowConfidence: "AI自身の確信度が公開の下限に届かなかったため、エントリー・損切り・利確は出していません",
      // サーバーが却下した回の2行目。AI が出していた方向を残す
      refused: (word: string, gloss: string) => `${word}（${gloss}）の提案はサーバー側で却下され、WAITとして公開されました`,
      // 却下の根拠になった実測値。文言だけでは「近すぎる」がどれだけ近いのか分からない
      atrMultiple: (n: number) => `ATR ${n}倍`,
      confidence: (score: number, floor: number) => `確信度 ${score}／下限 ${floor}`,
      // 却下した上位足と、その足が読んだ方向・水準。水準が無い（並びだけで
      // 読んだ）ときは足と方向だけ。
      structure: (tf: string, up: boolean, level: string | null) =>
        level === null
          ? `${tf} は${up ? "上" : "下"}向き（直近2スイングの並び）`
          : `${tf} は ${level} を終値で${up ? "上" : "下"}に抜けたまま`,
      // 却下の根拠になった転換の証拠の数と閾値。up はエントリー足が「上」へ
      // 転換中（＝SELL を止めた）という意味。
      turn: (up: boolean, score: number, block: number) =>
        `エントリー足に${up ? "上" : "下"}向きの転換の証拠 ${score}件（閾値 ${block}）`,
      // 却下した時刻（日本時間）と、この時間帯とほかの時間帯の実測勝率。
      // 測っていない時間足（1分足）は時刻だけ。
      costly: (jstHour: number, inside: number | null, outside: number | null) =>
        inside === null || outside === null
          ? `日本時間 ${jstHour}時台`
          : `日本時間 ${jstHour}時台・この時間帯の勝率 ${inside}%／ほか ${outside}%`,
    },
    riskLevels: { LOW: "低", MEDIUM: "中", HIGH: "高" },
    sentiments: { BULLISH: "強気", NEUTRAL: "中立", BEARISH: "弱気" },
    volatilityLevels: { Low: "低", Medium: "中", High: "高" },
  },

  // 「相場環境と水準」の行ラベル。値の側（Trend Day / Up など）はサーバーの定型英語のまま
  context: {
    mode: "相場モード",
    structure: "構造",
    smartMoney: "スマートマネー",
    strength: "勢い",
    session: "セッション",
    direction: "方向",
    continuity: "継続性",
    summary: "要約",
    levels: "主要な水準",
    resistance: "レジスタンス",
    support: "サポート",
    stopHunt: "ストップ狩りゾーン",
  },

  // 折りたたみ行の開閉ラベル
  disclosure: {
    open: "開く",
    close: "閉じる",
  },

  chart: {
    title: "プライスチャート",
    recentBars: (pair: string, n: number) => `${pair} 直近${n}本`,
    ariaLabel: (pair: string) => `${pair} のローソク足チャートとトレードプラン水準`,
    // Marks a level the model named rather than one the server measured.
    citedMark: "(AI)",
    legend: "破線=サーバ計算の水準 / 点線=AIが挙げた水準 / 帯=現在価格の雲",
    hiddenLevels: (n: number) => `表示範囲の外に ${n}件`,
    // #99: the bounce marks and the trend lines
    signalLegend: "BUY・SELL=RSI(9) が25/75から戻り、SAR が同じ側にある確定足（✓勝ち ✗負け …判定中）。点線=そのサインの損切り（赤）と利確（緑）。点=パラボリックSAR（緑=価格の下・赤=価格の上）",
    // #112
    gainzLegend: "枠だけの GA=GA型サイン（包み足・実体が大きい・RSI 40・5本前との比較。損切り ATR×1、利確はその2倍）",
    rsiLabel: "RSI(9)",
    trend: { lows: "安値線", highs: "高値線" },
    // The label on the flag: the side, then how it came out
    outcomeMark: { win: "✓", loss: "✗", ambiguous: "?", expired: "–", open: "…" },
    // #115: the live chart's positions and SAR band
    exitMark: { win: "TP", loss: "SL", ambiguous: "?", expired: "期限", open: "" } as Record<string, string>,
    positionLegend: (boxes: boolean, cloud: boolean): string =>
      [
        boxes ? "箱=サインの建玉（緑=エントリー〜利確、赤=エントリー〜損切り）を決着した足まで。破線=エントリーから決着したところ（判定中は今の価格）まで、×=決着（TP=利確・SL=損切り・期限=48本で決着せず）。縦線=サインの足" : "",
        cloud ? "帯=パラボリックSAR から価格と反対側へ ATR×1 の幅（緑=価格の下・赤=価格の上）" : "",
      ].filter((x) => x !== "").join("。"),
    // #116: zoom, pan and full screen
    zoomIn: "拡大（表示する足を減らす）",
    zoomOut: "縮小（表示する足を増やす）",
    zoomReset: "全体を表示",
    fullscreen: "全画面で表示",
    exitFullscreen: "全画面を閉じる",
    fullscreenOn: "チャートを全画面で表示しています",
    zoomShown: (shown: number, total: number) => `${shown}/${total}本`,
    zoomHint: "ピンチ・ホイールで拡大縮小、左右にドラッグで過去へ移動、↺ で全体。価格の目盛りは表示中の足に合わせます",
    // #117: the strips under the price, and the stochastic's settings
    indicators: "インジケーター",
    stoch: {
      name: "ストキャス",
      settings: "ストキャスティクスの設定",
      kLength: "%K の期間",
      kSmoothing: "%K の平滑化",
      dSmoothing: "%D の平滑化",
      reset: "既定（14・1・3）に戻す",
      note: "TradingView の「ストキャスティクス」と同じ計算（%K=直近の高値・安値の中での終値の位置、%D=%K の移動平均、80/20）。#132 で総当たりして前半で1位だった 21・5・3、70/30 は、後半で元の設定より悪かった（勝率28.7%、元の設定は29.1%）ため元に戻しました。表示のみで、サインの判定には使っていません。",
    },
    // #200: the three moving averages' numbers and kinds
    ma: {
      settings: "移動平均線の設定",
      line: (n: number) => `線${n}`,
      period: "数字（期間）",
      type: "種類",
      typeNames: { EMA: "EMA（指数）", SMA: "SMA（単純）" } as Record<string, string>,
      presets: "よく使う数字",
      range: (max: number) => `1〜${max} の整数`,
      reset: "初期設定（EMA 50・200・20）に戻す",
      colorNames: ["オレンジ", "紫", "水色"] as ReadonlyArray<string>,
      named: (label: string, color: string) => `${label}（${color}）`,
    },
    // #140: the indicators, a paid feature
    lockedHint: "Light プランで使えます",
    lockedNote: "🔒 のインジケーターは Light プラン（月額2,980円）で使えます。売買サインと RSI・パラボリックSAR は無料で表示できます。",
    // #201: on the moving averages' own chart (no signals, RSI or SAR on it)
    maLockedNote: "🔒 の移動平均線・流動性狩り＋EMAクロスの印・水平の帯③・トレンドライン①②④は Light プラン（月額2,980円）で使えます。",
    // #135: Bollinger %b and RCI, TradingView's built-ins
    pctB: {
      name: (length: number, mult: number) => `BB %b ${length} ${mult}`,
      note: "ボリンジャーバンド %b（TradingView の標準インジケーターと同じ計算・初期設定）: 20本の平均±2標準偏差の帯の中で、終値がどこにあるか。1=上のバンド、0.5=平均、0=下のバンドで、帯の外に出ると1より上・0より下になります。ストキャスと同じく「最近の値幅の上の方か下の方か」の目安で、1を超えても反転の合図ではありません（TradingView のヘルプも、強いトレンド中は価格が帯に沿って進む「バンドウォーク」と説明しています）。表示のみで、サインの判定には使っていません。",
    },
    // #396: CCI, Williams %R and the moving-average deviation rate
    cci: {
      name: (length: number) => `CCI ${length}`,
      note: "CCI（コモディティ・チャネル・インデックス、TradingView の標準インジケーターと同じ計算・初期設定）: 典型価格（高値・安値・終値の平均）が、直近20本の平均からどれだけ離れたかを、ふだんの離れ方（平均からの差の絶対値の平均）の0.015倍で割ったもの。+100 より上で買われすぎ、−100 より下で売られすぎと見るのが一般的ですが、強いトレンドの間はその外に居続けることがあります。表示のみで、サインの判定には使っていません。過去のデータでの検証はしていません。",
    },
    willR: {
      name: (length: number) => `Williams %R ${length}`,
      note: "ウィリアムズ %R（TradingView の標準インジケーター「Williams Percent Range」と同じ計算・初期設定）: 直近14本の高値・安値の幅の中で、終値がどこにあるかを −100〜0 で表したもの。0=14本の一番高い所、−100=一番安い所。−20 より上で買われすぎ、−80 より下で売られすぎと見るのが一般的ですが、強いトレンドの間はその外に居続けることがあります（ストキャスの %K を −100〜0 にしたものと同じ考え方）。表示のみで、サインの判定には使っていません。過去のデータでの検証はしていません。",
    },
    maDev: {
      name: (length: number) => `乖離率 SMA ${length}`,
      note: "移動平均乖離率: 終値が、直近25本の単純移動平均から何%離れているか（（終値 − 平均）÷ 平均 × 100）。25本は日本のチャートでよく使われる数字です。どれだけ離れたら行き過ぎかは、通貨ペアと時間足で変わるため（ペアと時間足ごとには測っていません）、決まった線は引かず、0 の線だけを引いています。表示のみで、サインの判定には使っていません。過去のデータで数えたのは、日足で平均から大きく下がった時に買い、平均に戻ったら売る形だけです（株と、FX の6ペアと金）。東証の株の分の数字は、東証の株の日足のチャートの下、「この方法は当たるのか」にあります。ほかの使い方と時間足は検証していません。",
    },
    rci: {
      name: (length: number) => `RCI ${length}`,
      note: "RCI（順位相関指数、TradingView の標準インジケーターと同じ計算・初期設定）: 直近10本の終値の順位と、時間の順番との相関×100。+100=10本の終値が1本ごとに高くなっていた、−100=1本ごとに安くなっていた、0付近=向きがそろっていない。黄色の線は RCI の14本平均。位置ではなく「どれだけ一方向に動いてきたか」の目安で、±80 を超えても反転の合図ではありません。表示のみで、サインの判定には使っていません。",
    },
    // #118: full screen's sheets and the background
    settingsTitle: "チャート設定",
    background: "背景",
    themeNames: { dark: "黒", light: "白" },
    themeLight: "白背景にする",
    themeDark: "黒背景にする",
    zoomTitle: "表示範囲",
    closeSheet: "閉じる",
    vsPrevBar: "前の足比",
    priceNow: "現在値",
    // #119: the list of what the chart draws, and the SPECTRA-style line
    overlayNames: {
      signals: "売買サイン",
      positions: "建玉の箱",
      sarCloud: "SAR の帯",
      sarDots: "パラボリックSAR",
      trendLines: "高値線・安値線",
      kalman: (atr: number, factor: number) => `SPECTRA型 ${atr} ${factor}`,
      supertrend: (period: number, mult: number) => `SuperTrend ${period} ${mult}`,
      utBot: (key: number, atr: number) => `UT Bot ${key} ${atr}`,
      // #176
      zlTema: (fast: number, slow: number) => `Zero-lag TEMA ${fast} ${slow}`,
      fvgProfile: "FVG Crossfire + Volume Profile",
      zoneShift: (length: number) => `Zone Shift ${length}`,
      dow: "ダウ理論",
      gainzPro: "Pro型（点数）",
      // #200: each moving average by its kind and number (EMA 50)
      ma: (type: string, period: number) => `${type} ${period}`,
      // #145
      qTrend: (period: number, atr: number, mult: number) => `Q-Trend ${period} ${atr} ${mult}`,
      qtBlsh: "Q-Trend × BLSH（3つの確認）",
      // #150
      autoTrend: "トレンドライン",
      maCross: (fast: string, slow: string) => `GC・DC（${fast}×${slow}）`,
      ichimoku: (conv: number, base: number, span2: number) => `一目均衡表 ${conv} ${base} ${span2}`,
      // #151
      ultra: (gold: boolean): string => (gold ? "ULTRA（RSI 14・SL $13・TP $4/10/16）" : "ULTRA（RSI 14・SL 13・TP 4/10/16 pips）"),
      // #291
      sweepx: "流動性狩り＋EMAクロス（EMA20×80）",
      // #385
      amdPo3: "AMD Po3（WillyAlgoTrader）",
      // #387
      emaReturn: "EMAクロス＋リターンムーブ（EMA20×200）",
      // #392
      analog: "似た相場の予測（20本先）",
      srZones: "水平の帯③（何度も止まった所）",
      trendGuide: "トレンドライン①②と④（自動）",
      // #395
      spike: "急騰・急落（1時間足）",
      // docs §8.172
      dev25: "25日平均−20%の線と合図",
    },
    // #131: the Pro-style score
    gainzProTitle: (side: "BUY" | "SELL", score: number, rank: number) =>
      `Pro型 ${side === "BUY" ? "買い" : "売り"} · 点数 ${score}/100（直近50本の点数の${rank}%より上）`,
    gainzProNote: (bars: number | null, status: "loading" | "ready" | "error") =>
      "Pro型（点数方式）: GainzAlgo Suite の「Pro」の公開説明（足の形・値動きの大きさ・勢い・トレンドを点数にして順位で正規化し、相場に合わせたしきい値を超えたらサイン）を、このアプリが独自に式にしたもの。GainzAlgo のコードは非公開なので、同じサインにはなりません。" +
      "陰線→陽線の確定足（売りは陽線→陰線）で、①足の形（終値の位置×実体の割合）②RSI(14) の加速 ③値幅の広がり（真の値幅÷直前の ATR(14)）④EMA(50) の10本の傾き（買いは上向きほど高い）を、それぞれ直近50本の中の順位にして平均し、その点数が直近50本の上位5%に入った足に P（下に買い、上に売り）。" +
      (status === "loading"
        ? "計算に要る過去の足（約160本）を読み込み中です。"
        : status === "error"
          ? "過去の足を読めなかったため表示していません（次の足で読み直します）。"
          : `計算に使った足: ${bars ?? 0}本。`) +
      "順位を取る本数は #132 で総当たりし、過去のチャートの前半（2024-01〜2025-06）で勝率が最も高かった50本（元は100本）。後半（2025-07〜、11ペア・15分/1時間/4時間、損切り ATR×1・利確2倍、スプレッド込み）: 43,752回・勝率29.5%（損益ゼロは33.3%）・1回あたり −0.114R（100本のとき 43,665回・29.3%・−0.118R）で、ランダムに入った場合と差がありませんでした。" +
      "表示のみで、サインの判定・メールには使っていません。",
    // #129: Dow theory — the timeframes' short names, its levels and marks
    dowTfShort: { "4h": "4H", "1h": "1H", "15min": "15M", "5min": "5M" } as Record<string, string>,
    dowLevel: { pushLow: "押し安値", pullHigh: "戻り高値", high: "高値", low: "安値" },
    dowBroken: { pushLow: "（1回割れ）", pullHigh: "（1回抜け）" },
    dowBreak1: "①",
    dowConfirm: "確定",
    dowCancel: "取消",
    dowEventTitle: (kind: "update" | "break1" | "confirm" | "cancel", dir: "up" | "down", level: string) =>
      kind === "break1"
        ? `1回目: 終値が${dir === "down" ? "押し安値" : "戻り高値"} ${level} を${dir === "down" ? "下" : "上"}に抜けた（転換の兆し・未確定）`
        : kind === "confirm"
          ? `2回目: ${dir === "down" ? "下降" : "上昇"}への転換が確定（終値が ${level} を${dir === "down" ? "下" : "上"}に抜けた）`
          : kind === "cancel"
            ? `取消: 確定する前に終値が元の${dir === "up" ? "高値" : "安値"} ${level} を超えた（${dir === "up" ? "上昇" : "下降"}が続行）`
            : `${dir === "up" ? "高値" : "安値"}更新 ${level}`,
    dowNote: (status: "loading" | "ready" | "error", hasCurrent: boolean, higher: string[]) =>
      "ダウ理論（Instagram の動画〈The5ers Japan〉で紹介されたインジケーターを、話している内容から作ったもの。本人のコードは公開されておらず、元のインタビューも読めなかったため、同じ判定になるとは限りません）: " +
      "山と谷=左右4本の足より高い高値・低い安値（4本後に確定し、後から変わりません）。HH=高値の切り上げ・HL=安値の切り上げ・LH=高値の切り下げ・LL=安値の切り下げで、山と谷を細い線でつないで表示。" +
      "終値が直前の山を上に抜けたら上昇（高値更新中）で、その前の谷が押し安値（緑の線）。下降はその逆で戻り高値（赤の線）。" +
      "終値が押し安値を割ったら①（1回目=転換の兆し）。その後に谷→それより低い山（戻り高値の切り下げ）ができ、終値がその谷を割ったら「確定」（2回目で下降への転換が確定。動画の「もう1回タッチしたら確定」を、オーナーが選んだこの読み方にしています）。確定する前に終値が元の上昇の高値を超えたら「取消」。下降から上昇への転換も同じ。" +
      (higher.length > 0 ? `点線=上位足（${higher.join("・")}）の押し安値・戻り高値（太い点線）と直近の山・谷。` : "") +
      (hasCurrent ? "" : "この時間足は判定の対象外です（4時間・1時間・15分・5分のみ）。") +
      (status === "loading" ? "読み込み中です。" : status === "error" ? "読めませんでした（1分後に読み直します）。" : "") +
      "確定した足の終値だけで判定します。" +
      "山と谷の左右の本数は #132 で総当たりし、過去のチャートの前半（2024-01〜2025-06）で確定の勝率が最も高かった4本（元は5本）。後半（2025-07〜、11ペア・15分/1時間/4時間、損切り ATR×1・利確2倍、スプレッド込み）で確定（2回目）で入ると 2,460回・勝率29.4%（損益ゼロは33.3%）・1回あたり −0.117R（5本のとき 2,059回・28.6%・−0.139R）で、ランダムに入った場合との差は誤差の範囲。5本のときの測定では、1回目や高値・安値の更新で入っても、上位足と同じ向きに限っても同じでした。" +
      "表示が出ている間に入った場合も #179 で測りました（GMO の12ペア、2024-01-01〜2026-10-01、5分ごとに数え、ATR の幅で予想の向きに先に届いたら当たり）。どの時間足・どの表示でも当たりは45〜51%で、同じ時刻にランダムに入った場合（48〜52%）と差は誤差の範囲でした（前半・後半の両方でランダムをはっきり上回った組は24のうち0）。4H・1H が下降で15M・5M が逆向きの形も、当たり50.2%（ランダム49.0%）で同じです。スプレッドを払って売買すると（損切り・利確とも ATR×1）、勝率は30〜45%、1回あたり −0.11〜−0.70R で、どの組もマイナスでした。" +
      "表示のみで、サインの判定・メールには使っていません。",
    // #124
    zoneShiftNote: (bars: number | null, status: "loading" | "ready" | "error") =>
      "Zone Shift（ChartPrime の公開コード〈MPL 2.0〉を移植）: 中央線=EMA(100) と HMA(60) の平均（点線）、上下の線=中央線±直近200本の値幅（高値−安値）の平均。" +
      "確定足の安値が上の線を上に抜けたら上昇トレンド（足をライム色に）、高値が下の線を下に抜けたら下降トレンド（青に）。トレンドが始まった足の安値（高値）を点線の水平線で表示し、その線を終値かひげがトレンドの向きに抜け直したら◆（再テスト。前の◆から6本以上あいたときだけ）。" +
      (status === "loading"
        ? "200本の平均に足りる過去の足を読み込み中です。"
        : status === "error"
          ? "過去の足を読めなかったため表示していません（次の足で読み直します）。"
          : `計算に使った足: ${bars ?? 0}本（画面より前の足を含む）。`) +
      "過去のチャート（11ペア・15分/1時間/4時間、損切り ATR×1・利確2倍、スプレッド込み、2025-07以降）: 転換で入ると 5,687回・勝率29.7%（損益ゼロは33.3%）・1回あたり −0.109R、◆で入ると 9,028回・30.4%・−0.085R。どちらもランダムに入った場合との差は誤差の範囲（1時間足だけ少し良いが、それでもほぼ0）。#132 で総当たりして前半で1位だった Length 75・再テストの間隔10本は、後半で元の設定より悪かった（勝率29.2%、元の設定は29.9%）ため元に戻しました。" +
      "表示のみで、サインの判定・メールには使っていません。",
    // #123: the two Flux Charts ports, shown as one indicator
    fvgProfileNote: (bars: number) =>
      `FVG Crossfire ＋ Weighted Volume Profile（どちらも Flux Charts の公開コード〈MPL 2.0〉を移植し、1つにまとめて表示）。` +
      "【箱】未充填のフェアバリューギャップ（3本の足の間の空白。幅が価格の0.05%以上のもの）の上に逆向きの新しいギャップが重なった帯だけを表示。緑=買い側・赤=売り側（新しいギャップの向き）。逆向きのギャップがまた重なると反転し、重なった部分だけに狭まる。★=形成と反転の回数、▲▼=帯から離れた後に戻ってきた足（再テスト）、薄い斜めの帯=元のギャップ、薄い箱=終値が反対側を抜けて終わった帯。確定足だけで判定。チャートに出ている足（リアルタイムは120本）の中だけで探すので、元の3,000本より帯は少なめ。" +
      `【左の横棒】直近${bars}本${bars < 200 ? "（チャートにある全部。元は200本）" : ""}の値幅を30段に分け、各段を通った足の数。緑=陽線・赤=陰線、長いほど多い。黄色の線=いちばん多い段（POC）。元は足ごとの出来高で数えますが、GMO の FX の足には出来高がないため、1本=1として数えています（価格がそこに留まった時間の目安で、出来高ではありません）。ローソク足の下に半透明で描画（元は足の上に不透明な箱）。` +
      "ギャップの最小幅（価格の0.05%）は #132 で総当たりし、▲▼（再テスト）で入ったときの勝率が過去のチャートの前半（2024-01〜2025-06）で最も高かったもの（元の既定は0＝すべて。埋まり判定の遅れ3本は、2本・3本で結果が同じだったのでそのまま）。後半（2025-07〜、11ペア・15分/1時間/4時間、損切り ATR×1・利確2倍、スプレッド込み）: 5,287回・勝率31.4%（損益ゼロは33.3%）・1回あたり −0.057R（元の設定 22,085回・29.0%・−0.128R）。ランダムに入った場合との差 +0.042R は誤差の範囲（95%の幅 −0.005〜+0.089R）。" +
      "表示のみで、サインの判定・メールには使っていません。",
    // #145: the two indicators of the owner's video, and its combination
    qTrendNote:
      "Q-Trend（tarasenko_ が TradingView に公開したコード〈MPL 2.0〉を移植。動画と同じ既定の設定: 期間200・ATR 14・倍率1）: 直近200本の終値の最高値と最安値の中間から始まる線（トレンドライン）。終値が「線＋ATR(14)」を上に抜けると線を ATR 1つ分上げて BUY、「線−ATR」を下に抜けると下げて SELL（同じ向きが続く間は最初の1回だけ）。その足か直前4本のどれかが200本の値幅の下1/8で始まっていた買い（売りは上1/8）は STRONG。線とローソク足はサインの色（買いのあと緑、それ以外は赤。UT Bot がオンならそちらの色）。確定足だけで判定。線は計算を始めた足からの積み重ねで決まるため、ここでは画面より前に読んだ足のうち、決まった時刻（200本分の時間ごと）の足から計算します。チャートを開き直しても過去の印は変わらず、変わるのはその時刻が次に移るとき（1時間足なら約8日に1回）だけです。TradingView とは始まりが違うので、線の位置が少しずれることがあります。損切り・利確: Q-Trend にはもともとないため、ULTRA と同じ数字を付けています（#156。その足の終値で入り、損切り13・TP1 4・TP2 10・TP3 16。FX は pips、金はドル〈#192〉）。最新のサインについて点線（緑=エントリー、赤=損切り、青=利確）を引き、決着していなければ右端に「Q」の付いた価格の札を出します（ULTRA の札と重ならないように並べます）。ULTRA と同じく、損切りか TP3 まで追い、同じ足で両方に届いたら損切りに数えます。GMO の FX（2024年1月〜2026年9月、スプレッド込み。メールで送られるサインを、その足の終値で入った場合）を損切り13 pips・TP1 4 pips で測ると、損切りより先に TP1 に届いたのは 5分足 70.3%・15分足 70.5%・1時間足 72.6%・4時間足 73.6%・日足 50.8% でした（損益ゼロには76%より上、スプレッドの分さらに上が要ります）。TP1 か損切りで全部決済すると（5日たっても決着しなければその時点で決済）、1回あたり平均で 2.03・1.90・1.46・1.07・8.88 pips の負けです（日足は、確定する 21:00 UTC のスプレッドが広いため）。金は Dukascopy の値（Twelve Data と同じ区切りの足、スプレッド込み）で、TP1 4ドル・損切り13ドルで測ると、損切りより先に TP1 に届いたのは 5分足 74.3%・15分足 74.3%・1時間足 75.3%・4時間足 73.9%・日足 78.0% でした（損益ゼロには76%より上、スプレッドの分さらに上が要ります）。1回あたり平均で 0.66・0.65・0.50・0.68・0.19 ドルの負けです。金以外の Twelve Data の銘柄は測っていません。1分・2分・3分・4分・10分・30分足、2時間・8時間足、週足・月足は測っていません。メール通知（設定で選んだチャート）にも使い、メールにも同じ損切り・利確を書いています。",
    qtBlshNote:
      "Q-Trend × BLSH（動画の「3つの確認（triple confirmation）」）: ① Q-Trend のサイン（買いのあと・売りのあと）② BLSH の線の色（買いは黄、売りは青）③ BLSH の面の色（買いは緑、売りは赤）の3つがそろった最初の確定足に「3✓ BUY」「3✓ SELL」。動画のとおり、サインのあとでそろったらそこで印を付け（「ヒストグラムが赤になったらすぐエントリー」）、そろわないまま次のサインが出たら、その買い・売りは動画の言う「フェイク」として印を付けません。Q-Trend のサインから次のサインまでに1回だけ。動画の説明をそのまま式にしたもので、過去の検証はまだしていません（アプリでこれまで測った単独のサインは、スプレッドを払うとランダムに入った場合と差がありませんでした）。表示のみで、サインの判定・メールには使っていません。",
    qtBlshTitle: (side: "BUY" | "SELL") => `Q-Trend × BLSH の3つの確認: ${side === "BUY" ? "買い" : "売り"}`,
    blsh: {
      name: "BLSH",
      note: "BLSH（Buy Low Sell High Composite、zacmcc が TradingView に公開したコードを移植）: RSI(14)（25〜75）、EMA(5)−EMA(35) と MACD のヒストグラム（どちらも ±ATR(9)×2 の幅）、MFI(14)（25〜75）をそれぞれ −1〜+1 にそろえて足し、4で割ったもの。0より上は緑、0以下は赤の面。線は同じ幅にそろえた MACD のシグナル線で、MACD がシグナル以上なら黄、下なら青（動画の色。元は緑と赤）。作者の説明は「とても赤いときに買い、とても緑のときに売り」。GMO の FX の足には出来高がないため、MFI は1本=1として計算しています（14本のうち上がった足の典型価格の割合の目安）。元の交差の点は描いていません（動画にも出ていません）。過去の検証はまだしていません。表示のみで、サインの判定・メールには使っていません。",
    },
    // #150: the trend tools of the owner's note
    autoTrendNote:
      "トレンドライン: 上昇中は安値同士、下降中は高値同士を結んだ線。ダウ理論と同じ山・谷（左右4本より高い・安い足、4本あとに分かる）のうち、直近の「切り上がった2つの谷」を結ぶ線（緑）と、直近の「切り下がった2つの山」を結ぶ線（赤）を右へ延ばします。終値が線をはっきり割ったら（ヒゲではなく終値）そこで線を止め、「割れ」「抜け」と書きます。流れが変わりつつある目安です。確定足だけで判定。過去の検証はまだしていません。表示のみで、サインの判定・メールには使っていません。",
    maCrossNote: (fast: string, slow: string, none: boolean, samePeriod: boolean) =>
      none
        ? "GC・DC: 線1と線2が同じ移動平均なので、交差はありません（線1か線2の数字・種類を変えると出ます）。"
        : (samePeriod
          ? `GC・DC: 線1と線2は同じ数字なので、先に動く EMA（${fast}）を速い方、${slow} を遅い方とし、速い方が遅い方を下から上に抜けた確定足に GC（ゴールデンクロス）、上から下に抜けた確定足に DC（デッドクロス）。`
          : `GC・DC: 線1と線2のうち短い方（${fast}）が長い方（${slow}）を下から上に抜けた確定足に GC（ゴールデンクロス）、上から下に抜けた確定足に DC（デッドクロス）。`) +
          "線1と線2の並びを入れ替えても同じ印になります。線が表示されていなくても印は出ます。移動平均の交差なので、流れが変わったあとで遅れて出ます。過去の検証はまだしていません。表示のみで、サインの判定・メールには使っていません。",
    ichimokuNote:
      "一目均衡表（TradingView の標準インジケーターと同じ計算・初期設定 9・26・52、ずらし26）: 転換線（青、9本の高値と安値の中間）、基準線（濃い赤、26本）、先行スパン1・2（転換線と基準線の平均、52本の中間）を25本先にずらして描いた「雲」（先行1が上なら緑、下なら赤）、遅行スパン（緑、終値を25本前にずらした線）。価格が雲より上なら上昇優勢、下なら下落優勢、中なら様子見の目安で、チャートの左上に「雲の上・中・下」を出します。このチャートは最新の足より右に余白がないため、25本先の雲（未来の部分）は描いていません。過去の検証はまだしていません。表示のみで、サインの判定・メールには使っていません。",
    ichimokuSide: { above: "雲の上（上昇優勢）", inside: "雲の中", below: "雲の下（下落優勢）" } as Record<string, string>,
    trendBreak: { up: "割れ", down: "抜け" },
    // #393: the owner's ③
    srZonesNote: (pivot: number, gap: number, maxWidth: number, minTouches: number, maxZones: number) =>
      `水平の帯（青）＝③: 値段が何度も止まった所。画面に出ている確定足から、ダウ理論と同じ山・谷（左右${pivot}本より高い・安い足、${pivot}本あとに分かる）を集めます。` +
      `値段の順に並べ、隣との差が「画面の足の値幅の平均（真の値幅）」×${gap} 以内なら同じ組にし（幅がその×${maxWidth} を超える組は、一番大きいすき間で分けます）、山か谷が${minTouches}つ以上ある組を帯にします（山と谷を一緒に数えます。下で支えた所が、後で上の壁になることがあるため）。` +
      `数が多い順に${maxZones}つまで。帯は最初に止まった足から右へ延ばし、「③ 値段の幅（回数）」を書きます。画面を動かした時や、新しい足が確定して画面が進んだ時は、そこに出ている足で引き直します。` +
      "確定足だけで判定。過去の検証はまだしていません。表示のみで、サインの判定・メールには使っていません。",
    srZoneLabel: (lo: string, hi: string, touches: number) => `③ ${lo === hi ? lo : `${lo}〜${hi}`}（${touches}回）`,
    // #394: the owner's ① ② ④
    // #395: a sharp rise or fall of the 1-hour bar
    spikeLabel: (up: boolean, x: string, forming: boolean) => `${up ? "急騰" : "急落"} ${x}倍${forming ? "（途中）" : ""}`,
    spikeTitle: (up: boolean, open: string, extreme: string, move: string, r: string, x: string, forming: boolean) =>
      `${up ? "急騰" : "急落"}${forming ? "（作られている途中の足。確定までに戻ることがあります）" : ""}: 始値 ${open} → ${up ? "高値" : "安値"} ${extreme}（${up ? "+" : "−"}${move}）。ふだんの1時間の値幅 ${r}（前の確定足120本の高値−安値の平均）の${x}倍`,
    spikeNote: (k: number, bars: number, hourly: boolean, history: "loading" | "ready" | "error" | null = null) =>
      (hourly ? "" : "1時間足のチャートで出します（この時間足には出しません）。") +
      (hourly && history === "loading" ? "前の足を読み込み中です（確定足の印はまだ出ていません）。" : "") +
      (hourly && history === "error" ? "前の足を読めませんでした（チャートの足だけで見ているので、確定足の印は出ていません）。" : "") +
      `急騰・急落（1時間足）: 1時間足の高値が始値から、ふだんの1時間の値幅（その足の前の確定足${bars}本の「高値 − 安値」の平均）の${k}倍以上上がった足に「急騰」、安値が${k}倍以上下がった足に「急落」。作られている途中の足も、その時までの高値・安値で見ます（「途中」と付けます。確定までに戻ることがあります）。` +
      "前の足が足りない所には付けません。設定 → メール通知の「急騰・急落」で、5ペアと金の1時間足を、届いたその分にメールで受け取れます。売買の合図ではありません。このあと値段がどう動いたかは測っていません。",
    // docs §8.172: the owner's 25-day-average method on a Tokyo share's daily
    // chart (src/lib/dev25.ts; every number comes ready to print)
    dev25: {
      line: "買いの線",
      // (`what`: how far the price is over it; of "then", the day it is of)
      legend: (line: string, state: "gap" | "under" | "signal" | "then" | null, what: string) =>
        `買いの線 ${line}${state === "gap" ? `（あと${what}%）` : state === "under" ? "（いま線の下）" : state === "signal" ? "（買いの合図）" : state === "then" ? `（${what} の時点）` : ""}`,
      meanName: "25日平均",
      mean: (mean: string) => `25日平均 ${mean}`,
      paid: (paid: string) => `買った値段（計算）${paid}`,
      paidShort: (paid: string) => `買値 ${paid}`,
      marks: { buy: "買いの合図", odd: "データの乱れ？", back: "まだ損", sell: "売りの合図", kept: "売らず", passed: "合図・買わず" },
      markTitles: {
        buy: (d: string, close: string, avg: string, under: string) =>
          `買いの合図（${d}）: 終値 ${close}円は、25日平均 ${avg}円の${under}%下です。この計算では、次の営業日の始値で買います。`,
        odd: (d: string) =>
          `データの乱れ？（${d}）: 終値は買いの線以下ですが、計算に使う25日の間に、値段が大きく飛んだ日があります。株式分割などの直し漏れかもしれないので、買いの合図とは見ないでください。`,
        back: (d: string, close: string, paid: string) =>
          `まだ損（${d}）: 25日平均に戻った最初の日です。でも、終値 ${close}円は買った値段（計算）${paid}円より下なので、売りません。`,
        sell: (d: string, close: string, avg: string, paid: string) =>
          `売りの合図（${d}）: 終値 ${close}円は、25日平均 ${avg}円以上で、買った値段（計算）${paid}円以上です。この計算では、次の営業日の始値で売ります。`,
        kept: (d: string, open: string, paid: string) =>
          `売らず（${d}）: 前の営業日に売りの合図が出ましたが、始値 ${open}円が買った値段（計算）${paid}円より下だったので、売らずに持ち続けます。`,
        passed: (d: string) => `合図・買わず（${d}）: 終値がまた線以下になりましたが、もう持っている計算なので、買い足しません。`,
      },
      elsewhere: "25日平均−20%の線と合図は、日足のチャートで出します（この時間足には出しません）。",
      unread: "25日平均−20%の線と合図は、いま計算を受け取れていないので、出していません。",
      note:
        "25日平均−20%の線と合図（東証の株の日足だけ）: 「買いの線」は、25日平均（その日も入れた終値25本の平均）の20%下です。「あと○%」は、いまの値段と、いまの線との差です。平均にはいまの値段も入るので、値段が下がると線も少し下がります（あと20%の時は、約20.7%下がると線に届きます）。" +
        "前の日の終値が線より上で、その日の終値が線以下になった日に「買いの合図」を付け、次の営業日の始値で買ったとして数えます。そのあと、終値が25日平均以上で、買った値段以上にもなった日に「売りの合図」を付け、次の営業日の始値で売ったとして数えます（その始値が買った値段より下なら「売らず」に持ち続けます）。" +
        "平均に戻っても買った値段より下の時は、最初の1回だけ「まだ損」と書きます。持っている間に、終値がまた線以下に下がった日は「合図・買わず」です（買い足しません）。損切りはしません。" +
        "印は終値で決めるので、その日の取引が終わってから付きます（値段が約15分遅れるので 15:50ごろ。引けで値段が付かなかった株は 16:30ごろ）。「売らず」だけは始値で決めるので、朝に付きます。25日平均の細い線は、買いの合図から売りの合図までの間だけ引きます。" +
        "点線は、この計算の「買った値段」です（場所がせまい時は「買値」と書き、置ける所が無い時は名前を書きません。持っている間は左上にも出ます）。あなたの取引ではありません。表示のみで、注文もメールも出しません。いまの様子・過去の合図の一覧・東証の420銘柄で数えた結果は、日足のチャートの下にあります。",

      // the panel under the chart
      title: "25日平均−20%の合図どおりに売買した時の計算",
      whose: "過去の日足にこの決まりを当てはめた計算で、あなたの取引ではありません。「買った値段」は、買いの合図の次の営業日の始値です。注文もメールも出しません。",
      failed: "この計算を受け取れませんでした。「合図なし」という意味ではありません。次にチャートを読み直す時に、もう一度受け取ります。",
      priceAt: (at: string) => `${at} の値段`,
      priceOf: (d: string, closed: boolean) => (closed ? `${d} の終値` : `${d} の日足の値段`),
      asOf: (price: string, to: string | null) => `${price}で計算しています（日本株の値段は約15分遅れます）。${to === null ? "" : `判定が済んでいるのは、${to} の終値までです。`}`,
      heldFor: (days: number) => `買ってから${days}営業日`,
      deepest: (deep: string | null) => (deep === null ? "途中の含み損なし" : `途中のいちばん深い含み損 ${deep}%`),
      // (`when`: null while the numbers are of the price now; else what they are of, `priceOf`)
      says: {
        short: (n: number) => `日足がまだ ${n}本しかないので、判定できません（26本目から判定します）。`,
        none: (when: string | null, line: string, avg: string, now: string, gap: string) =>
          `${when === null ? "いまは" : `${when}では、`}合図なし。買いの線は ${line}円（25日平均 ${avg}円の20%下）で、${when ?? "いま"}の ${now}円から、あと${gap}%です。`,
        today: (d: string) => `${d} の分は、東証の終値（15:30）が届いてから判定します（15:50ごろ。引けで値段が付かなかった時は 16:30ごろ。上の「次の足の確定」は待ちません）。`,
        maybeBuy: (when: string | null, now: string, line: string, d: string) =>
          `${when ?? "いま"}の ${now}円は、買いの線 ${line}円以下です。${d} の終値も線以下なら、買いの合図になります。取引が終わってから判定します（15:50ごろ。引けで値段が付かなかった時は 16:30ごろ）。`,
        waiting: (when: string | null, now: string, line: string) =>
          `${when ?? "いま"}の ${now}円は買いの線 ${line}円以下ですが、買いの合図ではありません。合図は、前の日の終値が線より上で、その日の終値が線以下になった日だけに出ます。`,
        // (`gone`: the open that carries it out has gone by, only its bar is not here yet; `next`: that day, where it is known)
        bought: (d: string, close: string, avg: string, under: string, gone: boolean, next: string | null) =>
          `${d} の終値で、買いの合図が出ました。終値 ${close}円は、25日平均 ${avg}円の${under}%下です。この計算では、${next === null ? "次の営業日" : `${next} `}の始値で${gone ? "買ったことになります" : "買います"}。買うことをすすめるものではありません。`,
        boughtOdd: (d: string, jump: string) =>
          `${d} の終値は買いの線以下ですが、計算に使う25日の間に、値段が大きく飛んだ日（${jump}）があります。株式分割などの直し漏れかもしれないので、買いの合図とは見ないでください。`,
        fell: (move: string) => `この日は、前の日から ${move}% 動いています。株式分割の直し漏れのこともあるので、分割の知らせがないか確かめてください。`,
        held: (when: string | null, d: string, paid: string, since: string, now: string, sign: "loss" | "gain" | "even", pl: string, deepest: string) =>
          `持っている計算です（${d} の始値 ${paid}円で買い、${since}）。${when ?? "いま"} ${now}円で、${sign === "loss" ? "含み損" : sign === "gain" ? "含み益" : "損益"} ${pl}%。${deepest}。`,
        heldLoss: (when: string | null, avg: string) => `売りの合図は、終値が「25日平均（${when === null ? "いま" : "この時"} ${avg}円）以上」で「買った値段以上」になった日に出ます。その日が来るとは限りません。`,
        heldGain: (when: string | null, avg: string) => `買った値段以上ですが、まだ25日平均（${when === null ? "いま" : "この時"} ${avg}円）より下なので、売りの合図は出ていません。`,
        heldBack: (when: string | null, avg: string) =>
          `25日平均（${when === null ? "いま" : "この時"} ${avg}円）には戻りましたが、買った値段より下なので「まだ損」です。終値が買った値段以上になるまで、売りの合図は出ません。その日が来るとは限りません。`,
        maybeSell: (when: string | null, now: string, avg: string, d: string) =>
          `${when ?? "いま"}の ${now}円は、25日平均（${when === null ? "いま" : "この時"} ${avg}円）以上で、買った値段以上です。${d} の終値もそうなら、売りの合図になります。取引が終わってから判定します（15:50ごろ。引けで値段が付かなかった時は 16:30ごろ）。`,
        heldUnder: (when: string | null, line: string) => `${when ?? "いまの値段"}は買いの線（${line}円）以下ですが、もう持っている計算なので、買い足しません。`,
        selling: (d: string, close: string, avg: string, paid: string, gone: boolean, next: string | null) =>
          `${d} の終値で、売りの合図が出ました。終値 ${close}円は、25日平均 ${avg}円以上で、買った値段（計算）${paid}円以上です。この計算では、${next === null ? "次の営業日" : `${next} `}の始値で${gone ? "売ったことになります。その始値が買った値段より下だった時は" : "売ります。その始値が買った値段より下なら"}、売らずに持ち続けます。`,
        soldToday: (d: string, price: string, pl: string, days: number) => `${d} の始値 ${price}円で売った計算です（${pl}%、${days}営業日）。`,
        keptToday: (sig: string, d: string, open: string) => `${sig} に売りの合図が出ましたが、${d} の始値 ${open}円が買った値段より下だったので、売りませんでした。`,
        odd: (jump: string | null) =>
          `計算に使う25日の間に、値段が大きく飛んだ日${jump === null ? "" : `（${jump}）`}があるので、いまは買いの線も25日平均も出していません。株式分割などの直し漏れか、本当の急な動きかは分かりません。`,
      },
      heldOdd: (jump: string) => `※ この計算には、値段が大きく飛んだ日（${jump}）が入っています。株式分割などの直し漏れかもしれません。`,
      opening: "今日の始値は仮の値です（あとで直ることがあります）。",
      missing: (d: string, when: string | null) =>
        `${d} の日足が、まだそろっていません。${when === null ? "そろってから、計算に入れます。" : `そろうまでは、${when}までの計算です（いまの値段は、まだ入れていません）。`}`,
      unsure: (d: string) => `${d} は、15:30の値段を確かめられなかったので、16:30に時刻で区切って、最後に届いた値段で判定しました。終値は、あとで変わることがあります。`,

      listTitle: (from: string, to: string, whole: boolean) => `${whole ? "過去10年の合図" : "過去の合図"}（${from}〜${to} の日足）`,
      listNote:
        "損では売らない数え方なので、売れた分は必ず利益か0%になります。この方法が当たるという意味ではないので、勝率は出しません。値段は、あとの株式分割に合わせて直したもので、その日に見た値段と違うことがあります。",
      cut: (from: string) => `いまは ${from} からの日足しか読めていません。それより前に買って、まだ売れていない分があるかは分かりません。`,
      buyRow: (sig: string, d: string, paid: string) => `買いの合図 ${sig} → ${d} の始値 ${paid}円`,
      sellRow: (sig: string, d: string, price: string) => `売りの合図 ${sig} → ${d} の始値 ${price}円`,
      heldRow: (when: string | null, now: string) => `まだ持っている（${when ?? "いま"} ${now}円）`,
      sum: (pl: string, days: number, deepest: string) => `${pl}%・${days}営業日・${deepest}`,
      heldSum: (when: string | null, pl: string, since: string, deepest: string) => `${when === null ? "いま" : `${when}で`} ${pl}%・${since}・${deepest}`,
      older: "10年より前に買った分です。",
      backRow: (d: string, close: string, pl: string) => `${d} に25日平均へ戻った時は、まだ損（終値 ${close}円、${pl}%）`,
      passedRow: (days: string[]) => `持っている間の合図 ${days.length}回（${days.join("、")}）は、買わず`,
      refusedRow: (sig: string, d: string, open: string) => `${sig} の売りの合図は、${d} の始値 ${open}円が買った値段より下だったので、売らず`,
      oddRow: (jump: string) =>
        `※ 1日で値段が大きく飛んだ日（${jump}。前の日から45%を超える下げか、80%を超える上げ）を含みます。株式分割や併合の直し漏れか、本当の急な動きかは分かりません。合計では、分けて書きます。`,
      thinRow: "※ 買った日か売った日に、出来高が無いか、1日じゅう値段が1つでした。本当は、その値段で買えなかった（売れなかった）かもしれません。",
      more: (n: number) => `ほかの${n}回も見る`,
      less: "新しい3回だけにする",
      totals: (when: string | null, n: number, sold: number, held: number, mean: string, deep: string, longest: number, passed: number): string[] => [
        `合わせて ${n}回（売れた ${sold}回・まだ持っている ${held}回）`,
        `1回あたり ${mean}%${held > 0 ? `（まだ持っている分も、${when ?? "いまの値段"}で入れた数字）` : ""}`,
        `途中のいちばん深い含み損 ${deep}%`,
        `いちばん長く持ったのは ${longest}営業日${held > 0 ? "（まだ持っている分も入れて）" : ""}`,
        ...(passed > 0 ? [`持っている間に出て、買わなかった合図 ${passed}回`] : []),
      ],
      totalsNote: "手数料・税金・配当は入れていません。回数が少ないので、これからの目安にはなりません。",
      thinTotals: (n: number, all: number) => `上の ${all}回のうち ${n}回は、本当は買えなかった（売れなかった）かもしれません（※の付いた分）。`,
      // (`alone`: there are no others, so no figures above it)
      oddTotals: (when: string | null, n: number, sold: number, held: number, now: string | null, alone: boolean) => {
        const how = `（売れた ${sold}回・まだ持っている ${held}回${now === null ? "" : `、${when === null ? "いま" : `${when}で`} ${now}%`}）`;
        return alone
          ? `値段が大きく飛んだ日を含む ${n}回だけです${how}。株式分割などの直し漏れかもしれないので、合計は出しません。`
          : `ほかに、値段が大きく飛んだ日を含む ${n}回があります${how}。上の数字には入れていません。`;
      },
      // the day's own signal is no trade before the next open
      pending: (d: string, gone: boolean, next: string | null) =>
        `${d} の分は、${next === null ? "次の営業日" : `${next} `}の始値で買ったとして、${gone ? "その日の日足がそろってから" : "そのあと"}この一覧に入ります。`,
      noneYet: (from: string, to: string, other: boolean) =>
        `${from}〜${to} の間に、${other ? "ほかの" : ""}買いの合図は1回も出ていません。東証の420銘柄で数えた時は、1銘柄で3年に1回ほどでした。`,
      studyTitle: "この方法は当たるのか（東証の420銘柄で数えた結果）",
      study: [
        "東証の番号からくじ引きした420銘柄を、2000年〜2026年12月24日の日足で、このチャートと同じ決まりで数えました（この銘柄の数字ではありません）。",
        "買ったのは 2,192回。2,123回は売れて（利益 2,072回、ちょうど0% 51回）、69回は2026年12月24日にまだ売れずに持ったままでした（その日の値段で平均 −54.7%、最悪 −99.5%）。",
        "まだ持っている分もその日の値段で入れると、利益の割合は 94.5%、1回あたり +11.3% です。",
        "でも、94.5% は「当たる」という意味ではありません。同じ株の毎日の動きの順番をばらばらにした、でたらめな値動きで数えても 94.6% でした（1回あたりは +5.2%）。損では売らない決まりだから、高くなる数字です。",
        "1回あたりの利益は、でたらめより大きい数字です。でも、この方法に力がある証明にはなりません。倒産などで今は無い会社が入っていないので、実際より良く見えています。",
        "途中の含み損は、10回に1回が −38.6% より深く、いちばん深いもので −99.6% でした（日足の安値で見たもの）。",
        "売れるまでの長さは、20営業日までに 60.4%、1年までに 93.7%、5年までに 96.3%。その日までに 6,662営業日（約27年）たっても、売れていないものもありました。",
        "2020年までに買った 1,705回のうち 32回（約2%）は、その日もまだ売れていませんでした（平均 約−69%）。",
        "1日で値段が大きく飛んだ日（前の日から45%を超える下げか、80%を超える上げ）を含む 45回は、外して数えました。うち5回はその日もまだ持っていて、平均 −58.5% でした。",
        "手数料・税金・配当は入れていません。先のことは分かりません。",
      ],
    },
    trendGuideNote: (pivot: number, minBars: number) =>
      "①②④（自動）: 画面に出ている確定足から引きます。一番高い高値が一番安い安値より後なら上げ、そうでなければ下げと見ます（1本の足が両方なら下げ。同じ値段が2つあれば後の方）。" +
      `下げの時、① は一番高い高値から、安値まで続く山（左右${pivot}本より高い足。${pivot}本あとに確定）のどれもがその下に収まる、一番ゆるい下げの線（一番突き出た山に接する線）。山でない足は線の上に出ることがあります。高値から安値までに確定した山が1つも無い時（まっすぐな下げなど）は、①②を引きません。` +
      `② は、① が接した山より後の一番高い山から同じように引いた線で、① より急な時だけ（最後の下げの線）。その山が安値の${pivot}本前より後なら引きません。` +
      "一番安い安値の足から数えて、終値が初めて線より上にある足に「①を上抜け」「②を上抜け」（その足も含めます）。あとの足がもっと安い安値をつけると、抜けの印は消え、その安値から数え直します（安値の足そのものに付いた印は、次の数本で消えることが多い）。④ は一番安い安値（下げの終わり）で、そのあと最初に安値を切り上げた谷が確定したら、④ とその谷を結ぶ上昇の線を引き、終値がその線を下に抜けた足に「④の線を下抜け」。" +
      "その谷が確定するまでは、仮の線を点線で引きます。④ のあとで、安値が前の足より下がり、そのあと安値が上がった足（谷。確定は待ちません）のうち、④ から一番ゆるく上がる谷と ④ を結ぶ線です（どの谷も線の下に出ません）。終値が仮の線を下に抜けた足に「④の仮の線を下抜け」。あとで谷が変わると、仮の線も抜けの印も変わります。④ のあと値段が一度も下がっていない間は、仮の線も引きません。" +
      "上げの時は、高値と安値を入れ替えた同じ作りです。" +
      `③ は「水平の帯③（何度も止まった所）」の青い帯です。足が${minBars}本より少ない画面では描きません。画面を動かした時や、新しい足が確定して画面が進んだ時は、そこに出ている足で引き直すので、①の起点が画面の外に出ると①も変わります。` +
      "確定足だけで判定。線の抜けで売買した時の成績は、1時間足（5ペア・金・株12銘柄）で一度だけ数え、勝てる形は確かめられませんでした（2026年12月）。表示のみで、サインの判定・メールには使っていません。",
    trendGuideBreak: (n: string, up: boolean, counter = false, provisional = false) =>
      `${n}${counter ? (provisional ? "の仮の線" : "の線") : ""}を${up ? "上" : "下"}抜け`,
    trendGuideExtreme: (low: boolean, price: string) => `④ ${low ? "安値" : "高値"} ${price}`,
    // the line from ④ not drawn yet (the second line of ④'s label)
    trendGuideWaiting: (low: boolean): string => (low ? "（上昇の線は次の押し安値ができてから）" : "（下降の線は次の戻り高値ができてから）"),
    // only ④'s provisional line drawn (dotted) so far
    trendGuideProvisional: (low: boolean): string => (low ? "（点線は仮。押し安値が確定したら実線）" : "（点線は仮。戻り高値が確定したら実線）"),
    srZoneTitle: (lo: string, hi: string, highs: number, lows: number, dates: ReadonlyArray<string>) =>
      `水平の帯 ${lo}〜${hi}: 山 ${highs}回・谷 ${lows}回（${dates.join("、")}）`,
    // #151: the owner's video's ULTRA EN, rebuilt from what the video shows
    ultraNote:
      "ULTRA（動画の「ULTRA EN」〈TradingView の F-INVEST〉を、動画に映っている設定と印から作ったもの。招待制で、作者の公開スクリプトは0本〈Telegram で配布〉のためコードは読めず、同じサインになるとは限りません）: " +
      "RSI(14) が70以上から70を下に抜けた確定足に Sell、30以下から30を上に抜けた確定足に Buy（動画の設定は RSI 14・買われすぎ70・売られすぎ30・トレードモード「Trend-f…」。動画のチャートでは天井の少しあとに Sell、底の少しあとに Buy が出ているので、このアプリでは「行き過ぎから戻り始めた所で入る」と読みました）。" +
      "その足の終値で入り、損切り13・利確 TP1 4・TP2 10・TP3 16（#192。F-INVEST のもう一つの動画〈上位版「F-INVEST PREMIUM」、金〉のチャートに引かれた線の幅に合わせました。その動画の設定画面は損切り15・TP3 15ですが、チャートの線は損切りが約13・TP3 が16です。サインの出し方はこの動画のままで、上位版の絞り込みは作っていません）。金はドルで、FX ペアは同じ数字を pips として使います（動画は金だけで、金の10ドルをそのまま価格にするとドル円では10円になるため、これはこのアプリの決め事です）。最初の動画の数値は損切り10・TP1 5・TP2 10・TP3 15（4327.154 の売りに損切り 4337.154・TP1 4322.154）で、その後このアプリでは FX を損切り30〈#166〉・TP1 20・TP2 40・TP3 60 pips〈#173〉、金を損切り10・TP1 30・TP2 60・TP3 90 ドル〈#168〉にしていました。" +
      "届いた足に ★TP1〜★TP3、TP1 より先に損切りに届いた足に小さな×。最新のサインの箱（緑=エントリー、赤=損切りまで、青=利確まで。決着していなければ最新の足の右に余白を空けて価格を表示、決着したら薄く）と、チャートの上の行（読み込んだ足の中で TP1・TP2・TP3・損切りに届いた回数と、合計〈TP1＋損切り〉に対する割合。勝率は TP1 の割合で、動画の表と同じ数え方）。" +
      "同じ足で損切りと利確の両方に届いたら損切りに数え、TP1 のあとに損切りに届いたらそこで終わり（損切りには数えません）。どのサインも前のサインと関係なく、損切りか TP3 まで追います。動画の MACD（オフ）と平均足 MACD の欄は作っていません。" +
      "動画の「80% WIN RATE」（金。上位版の動画の表では TP1 が80〜82%）に対し、このアプリで GMO の FX（2024年1月〜2026年9月、スプレッド込み。メールで送られるサインを、その足の終値で入った場合）を損切り13 pips・TP1 4 pips で測ると、損切りより先に TP1 に届いたのは 5分足 71.9%・15分足 72.0%・1時間足 72.8%・4時間足 74.5%・日足 53.0% でした。損切り13 は TP1 の3.25倍の幅なので、値動きに偏りがなければ、でたらめに入っても約76%は損切りより先に TP1 に届く数え方で、スプレッドを払うとそれより下がります。TP1 か損切りで全部決済すると（5日たっても決着しなければその時点で決済）、1回あたり平均で 1.62・1.51・1.60・0.94・8.79 pips の負けです。金は Dukascopy の値（Twelve Data と同じ区切りの足、スプレッド込み）で、TP1 4ドル・損切り13ドルで測ると、損切りより先に TP1 に届いたのは 5分足 73.0%・15分足 73.6%・1時間足 72.1%・4時間足 72.5%・日足 42.3% でした（損益ゼロには76%より上、スプレッドの分さらに上が要ります）。1回あたり平均で 0.87・0.78・1.05・1.02・6.41 ドルの負けです。金以外の Twelve Data の銘柄は測っていません。1分・2分・3分・4分・10分・30分足、2時間・8時間足、週足・月足は測っていません。確定足だけで判定。メール通知（設定で選んだチャート）にも使っています。",
    ultraTable: { tp1: "TP1", tp2: "TP2", tp3: "TP3", sl: "損切り", total: "合計", winRate: "勝率" },
    ultraTitle: (side: "BUY" | "SELL", entry: string, sl: string, tps: string[]): string =>
      `ULTRA ${side === "BUY" ? "買い" : "売り"}: エントリー ${entry}・損切り ${sl}・TP1 ${tps[0]}・TP2 ${tps[1]}・TP3 ${tps[2]}`,
    ultraHit: (what: string, price: string): string => `ULTRA: ${what === "SL" ? "損切り" : what} ${price} に到達`,
    // #156: Q-Trend's newest signal with ULTRA's numbers
    qtPlanTitle: (side: "BUY" | "SELL", entry: string, sl: string, tps: string[]): string =>
      `Q-Trend ${side === "BUY" ? "買い" : "売り"}（損切り・利確は ULTRA と同じ数字）: エントリー ${entry}・損切り ${sl}・TP1 ${tps[0]}・TP2 ${tps[1]}・TP3 ${tps[2]}`,
    maCrossTitle: (side: "GC" | "DC", fast: string, slow: string): string =>
      side === "GC" ? `ゴールデンクロス（${fast} が ${slow} を上に抜けた）` : `デッドクロス（${fast} が ${slow} を下に抜けた）`,
    // #291: the owner's video's way on the moving averages' chart (docs §8.112)
    // (`status`: why no mark may be drawn — the bars before the chart still
    // read or not read, or fewer bars on the chart than `minBars`)
    sweepxNote: (gold: boolean, partial: boolean, status: "ready" | "loading" | "error" | "few", minBars: number): string =>
      "流動性狩り＋EMAクロス（Instagram の金のトレーダーの動画のやり方を、このアプリで決まりにしたもの。docs §8.112）: " +
      "EMA20 が EMA80 を下から上に抜けた確定足で、直前の下落（EMA20 が EMA80 を下に抜けた足から）の安値が、一つ前の波の谷（その前の下抜けから、直前の下抜けの1本前までの最安値）を下回っていたら BUY（前の安値を一度割った「流動性狩り」のあとのクロス）。SELL はその裏返し（前の高値を一度上抜いたあとの、EMA20 の下抜け）。" +
      `入る値はその足の終値、損切りは直近5本の安値の最安値より1 pip 下（SELL は高値の最高値より1 pip 上）、利確は15 pips と20 pips（${gold ? "金は1 pip を0.1ドルとして、1.5ドルと2.0ドル" : "円のペアは0.15円と0.20円、ほかのペアは0.0015と0.0020。金は1.5ドルと2.0ドル"}）。青の箱が利確2まで（点線が利確1）、灰色の箱が損切りまで、黄色の点線が割られた前の安値（高値）です。構造の崩壊（BOS）は待ちません（オーナーの選択）。` +
      "EMA の数字は 20 と 80 で固定です（上の移動平均線の数字を変えても、この印は変わりません）。各足は、その足までの確定足600本で判断します（メールと同じ。クロスは600本のうち241本目以降のものだけ数えます）" +
      (partial ? "。このチャートで600本に満たない所の印は、ある分だけで判断したもので、薄く描いています（メールは600本の所だけ）。" : "。") +
      "金の1分足では、この印と同じ判定でメールを送れます（設定 → メール通知 →「流動性狩り＋EMAクロス」）。この決まりの勝率と1回あたりの損益は、まだ測っていません。" +
      (status === "loading"
        ? "いまはチャートより前の足を読み込み中で、読み終わるまで印は出ません。"
        : status === "error"
          ? "チャートより前の足を読めなかったため、いまは印を出していません。"
          : status === "few"
            ? `このチャートは足が${minBars}本に満たないため、印は出ません（クロスは判断する足の241本目以降のものだけを数えるため）。`
            : ""),
    sweepxTitle: (side: "BUY" | "SELL", entry: string, sl: string, tps: string[], level: string, full: boolean): string =>
      `流動性狩り＋EMAクロス ${side === "BUY" ? "買い" : "売り"}: エントリー ${entry}・損切り ${sl}・利確1 ${tps[0]}・利確2 ${tps[1]}（割った前の${side === "BUY" ? "安値" : "高値"} ${level}）` +
      (full ? "" : "。600本に満たない足で判断した印です"),
    sweepxTaken: (side: "BUY" | "SELL"): string => (side === "BUY" ? "安値を割った" : "高値を抜いた"),
    // #387: the owner's video's EMA 20 / 200 way (docs §8.130) (`status` as
    // the video's way's above)
    emaReturnNote: (partial: boolean, status: "ready" | "loading" | "error" | "few", minBars: number): string =>
      "EMAクロス＋リターンムーブ（Instagram の動画〈GBP/JPY の15分足のスキャルピング〉のやり方を、このアプリで決まりにしたもの。docs §8.130）: " +
      "EMA20 が EMA200 を上に抜けたら（ゴールデンクロス）買いの形、下に抜けたら（デッドクロス）売りの形が始まります。クロスのあと、ローソク足が EMA200 に触れるのを待ちます（買いは安値が EMA200 以下）。触れたあとにできた山（左右3本より高い足）のうち、クロスからの最高値 A より低い一番高い山を B として、水平線（B の高値）と斜めの線（A と B を結ぶ線）を引きます。" +
      "終値が両方の線を上に抜けたら、抜けた足の次の1本目・2本目は数えずに、3本目からで安値が水平線まで戻った足（リターンムーブ）を待ち、その足の実体の上（始値と終値の高い方）を終値で抜けた足でエントリー（BUY）します。" +
      "損切りは斜めの線を抜けた足からエントリーまでの最安値、利確1は A（直近高値）、利確2は1波の値幅分（触れた所から B までの上げ幅を、B から抜けまでの最安値に足した値。エントリーより上にない時は出しません）。エントリーの前に A に届いたら見送り、終値が水平線の下に戻ったら抜けは失敗として線を引き直します。売りはその裏返しです。" +
      "動画は線を手で引いていて数字がないため、山の左右3本・損切りの位置などは、このアプリで決めたものです。" +
      "緑の線が EMA20、紫の点線が EMA200（いちばん新しい確定足の判断に使う600本で計算したもの。上の移動平均線とは別）、オレンジが斜めの線、黄色の点線が水平線、黄色の点がリターンムーブ、青の箱が利確1まで、灰色の箱が損切りまでです。形ができている途中は、その線と A（青の点線）を描きます。" +
      "各足は、その足までの確定足600本で判断します（メールと同じ。クロスは600本のうち401本目以降のものだけ数えるため、クロスからエントリーまで約200本を超える形には印が出ません）" +
      (partial ? "。このチャートで600本に満たない所の印は、ある分だけで判断したもので、薄く描いています（メールは600本の所だけ）。" : "。") +
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金の15分足では、この印と同じ判定でメールを送れます（設定 → メール通知 →「EMAクロス＋リターンムーブ」）。" +
      "金を除く5ペアの15分足の過去52週（2025年10月26日〜2026年10月29日）で測ると、エントリーは22回、損切りと利確1では11勝11敗（勝率50.0%）、平均で勝ち +18.2 pips・負け −16.7 pips、1回あたり +0.7 pips でした（スプレッドは引いていません。動画の言う勝率60%は、この回数では確かめられません）。損切りなしで利確1まで持つと、22回のうち20回が利確1に届き（平均 +21.4 pips、届くまでの足は中ほど35本・最長1,894本）、2回はまだ届いていません（含み損 −786.1 pips と −607.2 pips、18,594本と11,741本持っている）。この2回を最後の終値で数えると、合計 −964.7 pips、1回あたり −43.9 pips です。持っている間に逆へ動いた幅は、中ほど7.7 pips、最大861.2 pips でした。金と、ほかの銘柄・足では測っていません。" +
      (status === "loading"
        ? "いまはチャートより前の足を読み込み中で、読み終わるまで印は出ません。"
        : status === "error"
          ? "チャートより前の足を読めなかったため、いまは印を出していません。"
          : status === "few"
            ? `このチャートは足が${minBars}本に満たないため、印は出ません（クロスは判断する足の401本目以降のものだけを数えるため）。`
            : ""),
    emaReturnTitle: (side: "BUY" | "SELL", entry: string, stop: string, tp1: string, tp2: string | null, rr: string, neck: string, full: boolean): string =>
      `EMAクロス＋リターンムーブ ${side === "BUY" ? "買い" : "売り"}: エントリー ${entry}・損切り ${stop}・利確1 ${tp1}${tp2 === null ? "" : `・利確2 ${tp2}`}（利確1までと損切りまでの比 ${rr}、水平線 ${neck}）` +
      (full ? "" : "。600本に満たない足で判断した印です"),
    emaReturnState: (side: "BUY" | "SELL", phase: "touch" | "lines" | "retest" | "done", a: string, neck: string | null): string => {
      const buy = side === "BUY";
      const head = `いまの形: ${buy ? "買い" : "売り"}（${buy ? "ゴールデン" : "デッド"}クロスのあと）— `;
      const target = `（直近${buy ? "高値" : "安値"} A ${a}）`;
      if (phase === "touch") return `${head}ローソク足が EMA200 に触れるのを待っています${target}。`;
      if (phase === "lines")
        return neck === null
          ? `${head}EMA200 に触れました。${buy ? "山" : "谷"}ができるのを待っています${target}。`
          : `${head}水平線 ${neck} と斜めの線を終値で${buy ? "上" : "下"}に抜けるのを待っています${target}。`;
      if (phase === "retest") return `${head}線を抜けました。水平線 ${neck ?? ""} へのリターンムーブと、その足の実体を抜ける足を待っています${target}。`;
      return "";
    },
    // #392: the owner's video's similar-past forecast (docs §8.135). `status`:
    // the deep history still read ("loading"), or too few bars for the places
    analogNote: (status: "ready" | "loading" | "few", searched: number, window: number, horizon: number): string =>
      "似た相場の予測（Instagram の動画〈@KFX024、TradingView〉の「今と似た過去の相場を探して、その後どう動いたのかを分析して、この先の値動きを予測する」インジケーターを、このアプリで決まりにしたもの。動画は名前も計算のやり方も明かしていないので、同じ物ではありません。docs §8.135）: " +
      `いちばん新しい確定足までの直近20本の形（終値の動き方）に一番似ている過去の場所を、直近${window.toLocaleString("ja-JP")}本の中から10か所探し（場所どうしは20本以上離します）、それぞれのその後${horizon}本の動きを、いまの終値に当てはめて右に描きます。` +
      "灰色の点線が10か所の真ん中（中央値）、緑の線が10か所のうち一番上、赤の線が一番下です。動画の使い方は「灰色の線が上向きなら買いを考え、損切りは緑と赤の線を頼りに、利確は灰色の線を参考にする」です。" +
      "AI ではなく、似た形を探す計算です。過去に似た形のあとに似た動きが続くとは限りません。" +
      "2024年1月〜2026年10月の5ペア（ドル円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル。GMO の足、スプレッドは引いていません）で測ると、灰色の線の向き（20本先に上か下か）が当たったのは、15分足 50.8%・1時間足 51.5%・4時間足 50.7% で、いつも多かった方の向き（上）と言った場合の 52.4%・53.0%・54.7% より低く、20本先の値段の外れも「変わらない」と見た場合より大きいものでした。予測の力は見つかっていません。" +
      "動画の使い方（灰色の線の向きが変わった足の次の足で入り、利確は灰色の線の終わり、損切りは帯の外側）では、勝率は約93〜94% でも、1回あたりは 15分足 +0.02 pips・1時間足 +0.16 pips・4時間足 −0.12 pips でした（利確が近く損切りが遠いので、勝率が作りの上で高く出ます。15分足の平均の勝ちは +4.1 pips、負けは −33.4 pips）。金と株では測っていません。" +
      (status === "loading"
        ? "いまはチャートより前の足を読み込み中で、読み終わるまで描きません。"
        : status === "few"
          ? "足が少なく、似た場所を10か所探せないため、描いていません。"
          : searched < window
            ? `いま探した足は${searched.toLocaleString("ja-JP")}本です（決まりの${window.toLocaleString("ja-JP")}本より少ない）。`
            : ""),
    analogTitle: (mid: string, up: string, lo: string, horizon: number, near: ReadonlyArray<string>, places: number, searched: number): string =>
      `似た相場の予測（${horizon}本先）: 灰色（中心） ${mid}・緑（上） ${up}・赤（下） ${lo}。似ていた場所 ${places}か所` +
      (near.length > 0 ? `（似ていた順に ${near.join("、")} など）` : "") +
      `、探した足 ${searched.toLocaleString("ja-JP")}本`,
    macd: {
      name: (fast: number, slow: number, signal: number) => `MACD ${fast} ${slow} ${signal}`,
      note: "MACD（TradingView の標準インジケーターと同じ計算・初期設定 12・26・9）: 青の線＝EMA 12 − EMA 26、オレンジの線＝その9本 EMA（シグナル）、棒＝その差（ヒストグラム。0より上で増えていると濃い緑、減っていると薄い緑、0より下で減っていると濃い赤、増えていると薄い赤）。線が0より上なら上向き、シグナルを上に抜けると勢いが上向きに変わった目安です。チャートの印には使っていません。メール通知の「MACD の逆張り」と「株の MACD」だけが、この MACD（12・26・9）を使います。",
    },
    adx: {
      name: (di: number, adx: number) => `ADX ${di} ${adx}`,
      note: "ADX と DMI（TradingView の標準インジケーター「Directional Movement Index」と同じ計算・初期設定 14・14）: ピンクの線が ADX（トレンドの強さ。方向は表しません）、青が +DI（上への動き）、オレンジが −DI（下への動き）。ADX が25（点線）を超えるとトレンドが出ている目安で、そのとき +DI が上なら上昇、−DI が上なら下降のトレンドです。25未満は横ばいの目安。表示のみで、サインの判定には使っていません。",
    },
    // 2026-12-17 (the owner: 「出来高表示するやつ…チャートに」, then for the
    // pairs and gold, which have no volume: 「FX・金は代わりを出す」): the bars
    // under the price — a share's volume (Yahoo's), a pair's and gold's range
    volume: {
      name: (stock: boolean): string => (stock ? "出来高" : "値幅（高値−安値）"),
      note: (stock: boolean): string =>
        stock
          ? "出来高: 1本の足の間に売買された株数です。Yahoo Finance の公開データ（チャートの株の足と同じ）から読んでいます。棒の色は、その足の始値と終値で決めています（終値が始値以上なら緑、下なら赤）。棒の高さは、画面に見えている足の中で一番多い出来高に合わせています。Yahoo が出来高を出していない足には、棒を描きません。作られている途中の足（値段で始まった足も）には、出来高の棒を描きません。出来高は足を読んだ時の分しかなく、値段のようには増えないためです。日本株の値段は、実際より約15分遅れています（2026-11-06 に測りました）。出来高も同じ Yahoo の足から読むため、確定したばかりの足の出来高には、最後の約15分の分が、次に足を読むまで（多くは次の足の確定まで）入っていません。15分足では、いちばん新しい足の出来高がほとんど空のまま見えます（コードから見たもので、画面では確かめていません）。表示のみで、サインの判定には使っていません。"
          : "値幅（高値−安値）: 1本の足の高値から安値を引いた幅です。出来高ではありません。このアプリが FX と金の足を読んでいる GMO コインと Twelve Data からは出来高が来ないため（金の1分足は、サーバーが記録した Swissquote の値段から作った足で、これにも出来高はありません）、出来高の代わりに、この幅を同じ形の棒で出しています。棒の色は、その足の始値と終値で決めています（終値が始値以上なら緑、下なら赤）。棒の高さは、画面に見えている足の中で一番大きい幅に合わせています。数字は値段と同じ単位です（ドル/円なら円、金ならドル）。表示のみで、サインの判定には使っていません。",
    },
    // #143, #200: the three lines (each "EMA 50（オレンジ）"), and those of them
    // #142 did not measure (it measured SMA 25, 75, 200 and EMA 50, 200)
    emaNote: (
      lines: ReadonlyArray<string>,
      others: ReadonlyArray<string>,
      bars: number | null,
      status: "loading" | "ready" | "error" | "deepLoading" | "deepShort",
      short: ReadonlyArray<{ label: string; need: number } & ({ kind: "none" } | { kind: "short"; late: boolean; rough: "little" | "much" | null })>,
      canSet: boolean,
      deepFrom: number | null,
      // #201: whether the GC / DC are on this chart (not on the moving averages' own)
      crosses: boolean,
    ) =>
      `移動平均線 ${lines.join("・")}: 終値の移動平均（EMA は指数、SMA は単純。TradingView と同じ計算）。` +
      (canSet ? "数字と種類は、各線の ⚙ で選べます。" : "数字と種類は、インジケーターを使えるプランで各線の ⚙ から選べます。") +
      "終値が線より上なら上向き、下なら下向きの流れです。" +
      "#142 で31個のインジケーターを過去のチャート（11ペア・15分/1時間/4時間、2024-01〜2026-09）で比べたところ、画面の120本くらいの流れ（4時間足で約3〜4週間）は EMA 50 の上か下かが最もよく読め（後半 71.6%、ストキャスは 68.3%）、それより大きな流れ（4時間足で約2〜3か月）は200本の移動平均が最もよく読めました。" +
      "ただし読めるのはこれまでの流れで、その後48本の値動きが読みと同じ向きだったのは約半分です。4時間足だけで見ると、後半のストキャスとの差は見分けられませんでした。" +
      (others.length > 0 ? `#142 で測った移動平均は SMA 25・75・200 と EMA 50・200 だけで、${others.join("・")} は測っていません。` : "") +
      "EMA は最初の値（初めの期間ぶん〈n 本〉の足の平均）の影響が残るため、期間の約3倍の足がないと TradingView の値とずれます。" +
      (deepFrom !== null
        ? `${deepFrom}より長い線か、ふだん読む足では足りない線${crosses ? "（GC・DC に使う線を含む）" : ""}がオンの間は、画面より前の足を深く読みます（1時間足などは、最初に開くとき時間がかかります）。`
        : "") +
      (status === "loading"
        ? "画面より前の足を読み込み中です。"
        : status === "error"
          ? "画面より前の足を読めなかったため表示していません（次の足で読み直します）。"
          : (status === "deepLoading"
            ? "画面より前の足を深く読み込み中です（読み終わるまでは、ふだん読む足で引いています）。"
            : status === "deepShort"
              ? "画面より前の足を深く読み切れなかったため、ふだん読む足で引いています（次の足で読み直します）。"
              : "") +
            `計算に使った足: ${bars ?? 0}本（画面より前の足を含む）。` +
            short
              .map((x) => {
                if (x.kind === "none") return `${x.label}は${x.need}本の足が要りますが、計算に使えた足が${bars ?? 0}本のため引けません。`;
                const off = x.rough ? `TradingView の値と${x.rough === "much" ? "大きく" : "少し"}ずれることがあります` : "";
                return x.late
                  ? `${x.label}は画面より前の足が足りないため、画面の途中から引いています${off ? `（${off}）` : ""}。`
                  : `${x.label}は計算に使えた足が少ないため、${off}。`;
              })
              .join("")) +
      "表示のみで、サインの判定・メールには使っていません。",
    // #136
    supertrendNote:
      "SuperTrend（KivancOzbilgic が TradingView に公開したコードを移植）: 高値と安値の中間 ± ATR(10)×3 の線。上昇中は下の線（緑）、下降中は上の線（赤）を表示し、線は上昇中は上がるだけ・下降中は下がるだけです。終値が反対側の線を抜けたら向きが変わり、その足の線上に ● と Buy / Sell。線とローソク足の平均値（始値・高値・安値・終値の平均）の間を薄く塗ります。確定足だけで判定し、形成中の足には描きません。作者の説明にあるとおり、横ばいの相場ではうまくいきません。過去の検証はまだしていません（同じ仕組みをカルマンフィルターでならした SPECTRA型は、#120 でランダムに入った場合と差がありませんでした）。表示のみで、サインの判定・メールには使っていません。",
    // #385: WillyAlgoTrader's AMD Po3 with Live Edge Stats
    amdPo3Note: (total: number | null, status: "loading" | "ready" | "error", warm: number) =>
      "AMD Po3 with Live Edge Stats（WillyAlgoTrader が TradingView に公開したコード〈Pine v6、v2.4.0〉を移植、設定は既定のまま）: " +
      "値幅が縮んだところ（20本の高値・安値の幅が直近200本の中で下から25%以内、価格の0.15%以上）を「集積」の箱（青の破線）にします。境目は箱の中の山・谷（左右3本）です。" +
      "箱ができて12本以上たってから、上か下の境目を箱の幅の10%より外へ抜けたら「仕掛け」の候補（オレンジの箱）、6本以内に終値が箱の中へ戻ったら M（抜けた先端）と D ▲（買い）・D ▼（売り）を出し、その足の終値で基準の売買を始めます（緑の箱）。" +
      "損切り（赤の線）は抜けた先端から ATR14 の0.4倍外、目標（緑の破線）は抜けた幅の1.5倍の延長（先端を0、反対の境目を1として1.5）、入口は点線です。目標・損切り・64本の時間切れで終わり、結果を R（入口から損切りまでの幅を1とした損益）で ✓・✗・◌ と書きます（同じ足で両方に届いたら損切り、AMB ✗）。" +
      "戻らなかった・両側を抜けた・96本で抜けなかった時は、BREAKOUT・2-SIDE・NEWS BAR・EXPIRED で終わります。確定した足だけで判定します。下の表は元の表と同じ中身で、数は、このチャートで読めた足の中のものです（TradingView は、もっと長い過去で数えます）。勝率と損益は元の数え方のままで、このアプリで測ったものではありません。" +
      "元の上位足の向き・時間帯・流動性・深さの絞り込み（既定は使わない）は、ここにはありません。元は表をチャートの右上に重ねますが、ここではローソク足を隠さないようチャートの下に出します。" +
      (status === "loading"
        ? "画面より前の足を読み込み中です（そのあと描きます）。"
        : status === "error"
          ? "画面より前の足を読めなかったため表示していません（次の足で読み直します）。"
          : `読めた足: ${(total ?? 0).toLocaleString("ja-JP")}本（最初の${warm}本は準備のため判定しません）。`),
    // #176
    zlTemaTitle: (side: "BUY" | "SELL"): string =>
      side === "BUY" ? "Zero-lag TEMA の L（速い線が遅い線を上に抜けた）" : "Zero-lag TEMA の S（速い線が遅い線を下に抜けた）",
    zlTemaNote: (before: number | null, status: "loading" | "ready" | "error", settle: number, rough: number) =>
      "Zero-lag TEMA Crosses（loxx が TradingView に公開したコード〈Pine v5、MPL 2.0〉を移植、既定のまま: 終値、速い22・遅い144）: " +
      "終値の TEMA（3×(EMA1−EMA2)+EMA3）をもう一度 TEMA にした線を2本引きます。速い線が遅い線より上なら速い線とローソク足を緑、下なら赤にします（ローソク足はほかのインジケーターの色より優先）。遅い線は白（明るい背景では濃い色）。" +
      "速い線が遅い線を上に抜けた足に L（黄色の▲、足の下）、下に抜けた足に S（赤紫の▼、足の上）。確定した足だけで判定します。" +
      `遅い線は約${settle.toLocaleString("ja-JP")}本前からの足がないと TradingView の値とずれるため、オンの間は画面より前の足を深く読みます（1時間足などは、最初に開くとき時間がかかります）。EMA の始まりだけは元と違い最初の値から数えます（読める足の中で TradingView の値に早く近づくため）。` +
      (status === "loading"
        ? "画面より前の足を読み込み中です（線と印はそのあと描きます）。"
        : status === "error"
          ? "画面より前の足を読めなかったため表示していません（次の足で読み直します）。"
          : before !== null && before < settle
            ? (before === 0 ? "画面より前の足を1本も読めなかったため" : `画面より前の足が${before.toLocaleString("ja-JP")}本しか読めなかったため`) +
              `、遅い線と L・S が TradingView と${before < rough ? "大きく" : "少し"}ずれることがあります（約${settle.toLocaleString("ja-JP")}本で同じになります）。`
            : `画面より前の足: ${(before ?? 0).toLocaleString("ja-JP")}本。`) +
      "過去の検証はしていません。表示のみで、サインの判定・メール・成績には使っていません。",
    // #137
    utBotNote:
      "UT Bot Alerts（QuantNomad が TradingView に公開したコードを移植。元は Yo_adriiiiaan・HPotter の UT Bot）: 終値から ATR(10)×1 離れたところについてくる損切りの線（トレーリングストップ）を作り、終値がその線を上に抜けた足に Buy（足の下）、下に抜けた足に Sell（足の上）。ローソク足は、終値が線より上なら緑、下なら赤で塗ります（Zone Shift の色より優先）。元のとおり線そのものは描きません。Heikin Ashi の足で判定する設定（元は既定でオフ）は入れていません。確定足だけで判定し、形成中の足は塗りません。過去の検証はしていません。表示のみで、サインの判定・メールには使っていません。",
    kalmanNote:
      "SPECTRA型 = SentioEdge の SPECTRA の公開説明の処理順を再現したもの：高値と安値の中間と ATR(10) をカルマンフィルターで平滑 → スーパートレンド（ATR×3）→ RSI(14) が50の上（売りは下）のときだけ ▲▼。緑=上昇・赤=下降、雲=平滑した価格との間。Smart Trail（公開されていない）と出来高の分類（GMO の足に出来高が無い）は入っていません。確定足だけで印を付けます。過去の検証（11ペア・15分/1時間/4時間、損切り ATR×1・利確2倍、スプレッド込み、2025-07〜）: 7,164回・勝率29.4%（損益ゼロは33.3%）・1回あたり −0.116R で、ランダムに入った場合と差がありませんでした（1時間足は −0.031R・差 +0.05R だが誤差の範囲）。RSI のフィルターが外したのは約7,000回中1回だけでした。#132 で総当たりして前半で1位だった ATR 7・倍率1.5 は、後半で元の設定より悪かった（勝率29.2%、元の設定は29.4%）ため元に戻しました。サインの判定・メールには使っていません。",
    hide: "隠す",
    show: "表示する",
    foldList: "一覧をたたむ",
    // #144: as iSPEED FX lays its chart out
    notesTitle: "チャートの見方・インジケーターの説明",
    info: "説明",
    groups: {
      signals: "サインと建玉",
      trend: "トレンド系（チャートに重ねる）",
      oscillator: "オシレーター系（チャートの下）",
    },
    ohlc: (o: string, h: string, l: string, c: string) => `始 ${o} 高 ${h} 安 ${l} 終 ${c}`,
    priceAuto: "自動",
    priceAutoHint: "価格の目盛りを自動に戻す",
    // #201: the last sentence only on a chart that opens so
    gestureHint: (landscape: boolean) =>
      "長押しで十字カーソル（指を動かすと追従、もう一度タップで消える）。右の価格の目盛りを上下にドラッグで縦の拡大・縮小（「自動」で戻す）、下の時間の目盛りを左右にドラッグで横の拡大・縮小。" +
      (landscape ? "スマホを横にすると全画面で開きます。" : ""),
    tabsLabel: "時間足",
    // A timeframe the control bar does not offer (the higher rungs of a chain)
    tf: (tf: string) => tf,
    // #160: the drawing tools
    draw: {
      title: "描画ツール",
      open: "線を引く（描画ツール）",
      openShort: "描画",
      tools: {
        trend: "トレンドライン",
        ray: "レイ（片側に延長）",
        extended: "延長線（両側に延長）",
        hline: "水平線",
        hray: "水平レイ（右へ延長）",
        vline: "垂直線",
        channel: "平行チャネル",
        fib: "フィボナッチ・リトレースメント",
        fibTime: "フィボナッチ・タイムゾーン",
        fibFan: "フィボナッチ・ファン",
        fibArc: "フィボナッチ・アーク",
        rect: "長方形",
        text: "テキスト",
        arrowUp: "上向き矢印",
        arrowDown: "下向き矢印",
        measure: "値幅・期間の計測",
        long: "ロングポジション（買い）",
        short: "ショートポジション（売り）",
      } as Record<string, string>,
      short: {
        trend: "トレンド",
        ray: "レイ",
        extended: "延長線",
        hline: "水平線",
        hray: "水平レイ",
        vline: "垂直線",
        channel: "チャネル",
        fib: "リトレース",
        fibTime: "タイムゾーン",
        fibFan: "ファン",
        fibArc: "アーク",
        rect: "長方形",
        text: "文字",
        arrowUp: "上矢印",
        arrowDown: "下矢印",
        measure: "計測",
        long: "買い",
        short: "売り",
      } as Record<string, string>,
      pick: "描画ツールを選ぶ",
      pickShort: "ツール",
      groups: { lines: "線", fib: "フィボナッチ", marks: "図形・文字・計測" } as Record<string, string>,
      clearAsk: "このペアの線をすべて消しますか？",
      magnet: "マグネット（始値・高値・安値・終値に吸着）",
      magnetModes: { off: "オフ", weak: "弱", strong: "強" } as Record<string, string>,
      keep: "続けて描く（描いた後も同じツールのまま）",
      hideAll: "描いた線をすべて隠す",
      showAll: "描いた線を表示する",
      undo: "元に戻す",
      redo: "やり直す",
      clearAll: "このペアの線をすべて削除",
      clearYes: (n: number) => `${n}本すべて削除`,
      clearNo: "やめる",
      close: "描画ツールを閉じる",
      color: "色",
      width: "太さ",
      style: "線の種類",
      styles: { solid: "実線", dashed: "破線", dotted: "点線" } as Record<string, string>,
      text: "文字を編集",
      textPlaceholder: "文字を入力",
      defaultText: "テキスト",
      lock: "固定する（動かないように）",
      unlock: "固定を外す",
      copy: "複製",
      remove: "削除",
      deselect: "選択を外す",
      // what to do next
      hintStart: "「ツール」から線の種類を選び、チャートをタップ（またはドラッグ）して描きます。描いた線はタップで選ぶと、動かす・色・太さ・削除ができます。線はペアごとに保存され、どの時間足にも表示されます。",
      hintTool: (name: string, left: number, total: number) =>
        total === 1
          ? `${name}: 置きたい所をタップ（ドラッグで位置を合わせて離す）`
          : left === total
            ? `${name}: 1点目をタップ（そのままドラッグして離すと2点目まで引けます）`
            : `${name}: あと${left}点。次の点をタップ（ドラッグで合わせて離す）`,
      hintSelected: "線をドラッグで移動、丸い点をドラッグで端を移動。空いている所をタップで選択を外します。",
      hintHidden: "描いた線は隠しています（目のボタンで表示）",
      hintFull: (n: number) => `このペアに描けるのは${n}本までです。使わない線を消すと描けます。`,
      // a measure's two lines, and a position's labels
      measure: (move: string, dist: string, pct: string, bars: number, span: string) => [`${move}（${dist}・${pct}%）`, `${bars}本・${span}`],
      span: (d: number, h: number, m: number) => [d > 0 ? `${d}日` : "", h > 0 ? `${h}時間` : "", m > 0 ? `${m}分` : ""].filter((x) => x !== "").join("") || "0分",
      target: (price: string, dist: string) => `利確 ${price}（${dist}）`,
      stop: (price: string, dist: string) => `損切 ${price}（${dist}）`,
      ratio: (r: string) => `リスクリワード 1:${r}`,
    },
  },

  // #104: the RSI(14) × Parabolic SAR reading, the next-close prices at
  // which the rule fires, and the evidence the rule was adopted on
  rsiSar: {
    title: "RSI × パラボリックSAR",
    rule: "買い: RSI(9) が25以下から25を上に戻し、SAR が価格の下。売り: RSI が75以上から75を下に戻し、SAR が価格の上。どちらも確定足で判定します（RSI の本数と水準は #132 で総当たりし、過去のチャートで勝率が最も高かったもの。元は RSI(14)・30/70）。",
    nowTitle: "今の状態",
    rsi: (prev: string, now: string) => `RSI(9) ${prev} → ${now}`,
    sar: (level: string, below: boolean) => `パラボリックSAR ${level}（${below ? "価格の下＝買い側" : "価格の上＝売り側"}）`,
    fired: (side: string) => `最新の確定足で${side}のサインが出ています`,
    noSignal: "最新の確定足ではサインは出ていません",
    adviceTitle: "注文の目安（次の足の終値で判定）",
    sides: { BUY: "買い", SELL: "売り" },
    ready: {
      BUY: (price: string, dist: string) => `次の足が ${price} を上回って引けたら、買いの条件がそろいます（現在値から${dist}）。`,
      SELL: (price: string, dist: string) => `次の足が ${price} を下回って引けたら、売りの条件がそろいます（現在値から${dist}）。`,
    },
    holdSar: {
      BUY: (level: string) => `その足の安値が SAR ${level} を割らないことも必要です。`,
      SELL: (level: string) => `その足の高値が SAR ${level} を超えないことも必要です。`,
    },
    notReady: {
      BUY: (price: string, dist: string, sar: string) =>
        `まだ準備前です。まず終値が ${price} 以下で引けて RSI が25を割る必要があります（現在値から${dist}）。そのあと RSI が25を上に戻したとき、価格が SAR（今は ${sar}）より上にあれば買いです。`,
      SELL: (price: string, dist: string, sar: string) =>
        `まだ準備前です。まず終値が ${price} 以上で引けて RSI が75を超える必要があります（現在値から${dist}）。そのあと RSI が75を下に戻したとき、価格が SAR（今は ${sar}）より下にあれば売りです。`,
    },
    plan: (entry: string, stop: string, target: string) => `そのときのプラン: エントリー ${entry}・損切り ${stop}・利確 ${target}`,
    costlyNext: (jstHour: number) => `次の足は日本時間${jstHour}時台に確定します。この時間帯はスプレッドが開くため、条件がそろってもアプリは見送ります。`,
    adviceNote: "終値で判定するルールです。足の途中でその価格に触れただけでは条件はそろいません。条件は足ごとに変わるので、次の足が確定したら分析し直してください。",
    windowTitle: (bars: number) => `この${bars}本で出たサイン`,
    tally: (side: string, n: number, wins: number, losses: number) => `${side} ${n}回（勝ち${wins}・負け${losses}）`,
    method: (stopAtr: number, rr: number, horizon: number) =>
      `損切り ATR×${stopAtr}、利確はその${rr}倍、${horizon}本以内に判定。仲値で判定し、スプレッドは含めていません。`,
    evidenceTitle: "過去の検証",
    evidence: (period: string, pairs: number, win: number, n: number, breakeven: number) =>
      `${period}・${pairs}通貨ペア: 勝率 ${win}%（${n}回）。損益ゼロになる勝率は ${breakeven}% です。`,
    hit: (hit: number, n: number, blind: number) =>
      `値動きの向きの当たり（ATR 1本分、先に届いた方）: ${hit}%（${n}回）。毎回入った場合は ${blind}%。`,
    notMeasured: (tf: string) => `${tf}では検証していません。以下は15分足・1時間足・4時間足の合計です。`,
    belowBreakeven: "検証では、このルールの勝率は損益ゼロに届いていません。",
    unavailable: (reason: string) => `RSI と SAR を計算できませんでした（${reason}）`,
  },

  // #113: リアルタイムチャート（5通貨ペア）
  live: {
    title: "リアルタイムチャート",
    // #201: the moving averages' own chart, under the live chart
    maTitle: "移動平均線チャート",
    maNote: (allowed: boolean) =>
      "ローソク足と移動平均線、動画のやり方（流動性狩り＋EMAクロス）の印、それと水平の帯③とトレンドライン①②④（#393・#394）のチャートです（ほかのサインの印・下の帯・ほかのインジケーターは出しません）。ペアと時間足は、このチャートで別に選べます。" +
      (allowed
        ? "移動平均線3本の数字・種類、それと移動平均線・水平の帯③・トレンドライン①②④の表示のオンオフは、上のリアルタイムチャートと共通です（どちらで変えても両方に効きます）。"
        : "移動平均線・印・水平の帯③・トレンドライン①②④は、インジケーターを使えるプラン（Light 以上）で表示されます。") +
      "価格の取り方は上のチャートと同じです（GMOコインのペアは GMO の公開レート、ほかのペアと金は Twelve Data の足と Swissquote の価格。金の1分足は Swissquote の価格を約3秒ごとに記録して作った足）。移動平均線は表示のみです。流動性狩り＋EMAクロスの印は、金の1分足ではメール通知と同じ判定です（設定 → メール通知）。",
    connecting: "接続中…",
    updated: (clock: string) => `更新 ${clock}`,
    pairsLabel: "通貨ペア",
    intervalsLabel: "時間足",
    bidAsk: (bid: string, ask: string, spreadPips: string) => `売値 ${bid} / 買値 ${ask} / スプレッド ${spreadPips}pips`,
    // #127: gold's spread in dollars
    bidAskUsd: (bid: string, ask: string, spread: string) => `売値 ${bid} / 買値 ${ask} / スプレッド ${spread}ドル`,
    closed: "市場休止中（最後の価格）",
    loading: "チャートを読み込み中…",
    error: "チャートを読み込めませんでした。1分ごとに自動で読み直します。",
    maintenance: "GMOコインの価格配信がメンテナンス中のため、今はチャートを表示できません（週末などに行われます）。1分ごとに確認し、再開すると自動で表示します。",
    maintenanceShort: "配信メンテナンス中",
    // #114
    viewLabel: "表示するサイン",
    // #118: full screen's pair sheet and the timeframe button
    pairNames: {
      "USD/JPY": "米ドル／円",
      "EUR/USD": "ユーロ／米ドル",
      "GBP/USD": "英ポンド／米ドル",
      "EUR/JPY": "ユーロ／円",
      "GBP/JPY": "英ポンド／円",
      "XAU/USD": "金（米ドル／オンス）",
      // #153
      "AUD/JPY": "豪ドル／円",
      "AUD/USD": "豪ドル／米ドル",
      "MXN/JPY": "メキシコペソ／円",
      "NZD/JPY": "NZドル／円",
      "ZAR/JPY": "南アフリカランド／円",
      "CAD/JPY": "カナダドル／円",
      "CHF/JPY": "スイスフラン／円",
      "TRY/JPY": "トルコリラ／円",
      "NZD/USD": "NZドル／米ドル",
      "EUR/GBP": "ユーロ／英ポンド",
      "AUD/NZD": "豪ドル／NZドル",
      "HUF/JPY": "ハンガリーフォリント／円",
      "SEK/JPY": "スウェーデンクローナ／円",
      "NOK/SEK": "ノルウェークローネ／スウェーデンクローナ",
      "AUD/CAD": "豪ドル／カナダドル",
      "NZD/CAD": "NZドル／カナダドル",
      // #154
      "USD/CAD": "米ドル／カナダドル",
      "USD/CHF": "米ドル／スイスフラン",
      "GBP/CHF": "英ポンド／スイスフラン",
      "EUR/CHF": "ユーロ／スイスフラン",
      "AUD/CHF": "豪ドル／スイスフラン",
      "NZD/CHF": "NZドル／スイスフラン",
      "HKD/JPY": "香港ドル／円",
      "SGD/JPY": "シンガポールドル／円",
      "NOK/JPY": "ノルウェークローネ／円",
      "EUR/AUD": "ユーロ／豪ドル",
      "GBP/AUD": "英ポンド／豪ドル",
      "PLN/JPY": "ポーランドズロチ／円",
      "CZK/JPY": "チェココルナ／円",
      "CAD/CHF": "カナダドル／スイスフラン",
      "USD/HKD": "米ドル／香港ドル",
    } as Record<string, string>,
    // #153: the pair picker's groups and its button, and each pair as the
    // owner's broker (楽天FX) labels it in its own picker
    pairGroups: { fx: "FX", commodities: "商品（CFD）", usStocks: "米国株", jpStocks: "日本株" } as Record<string, string>,
    pairShort: {
      "USD/JPY": "ドル/円", "EUR/JPY": "ユーロ/円", "GBP/JPY": "ポンド/円", "AUD/JPY": "豪ドル/円",
      "EUR/USD": "ユーロ/ドル", "GBP/USD": "ポンド/ドル", "AUD/USD": "豪ドル/ドル", "MXN/JPY": "メキシコペソ/円",
      "NZD/JPY": "NZドル/円", "ZAR/JPY": "ランド/円", "CAD/JPY": "カナダドル/円", "CHF/JPY": "スイス/円",
      "TRY/JPY": "トルコリラ/円", "NZD/USD": "NZドル/ドル", "EUR/GBP": "ユーロ/ポンド", "AUD/NZD": "豪ドル/NZドル",
      "HUF/JPY": "フォリント/円", "SEK/JPY": "Sクローナ/円", "NOK/SEK": "Nクローネ/Sクローナ", "AUD/CAD": "豪ドル/カナダドル",
      "NZD/CAD": "NZドル/カナダドル", "XAU/USD": "金",
      // #154
      "USD/CAD": "ドル/カナダドル", "USD/CHF": "ドル/スイス", "GBP/CHF": "ポンド/スイス", "EUR/CHF": "ユーロ/スイス",
      "AUD/CHF": "豪ドル/スイス", "NZD/CHF": "NZドル/スイス", "HKD/JPY": "香港ドル/円", "SGD/JPY": "SGドル/円",
      "NOK/JPY": "Nクローネ/円", "EUR/AUD": "ユーロ/豪ドル", "GBP/AUD": "ポンド/豪ドル", "PLN/JPY": "ズロチ/円",
      "CZK/JPY": "チェココルナ/円", "CAD/CHF": "カナダドル/スイス", "USD/HKD": "ドル/香港ドル",
    } as Record<string, string>,
    pairGrid: "銘柄の一覧",
    // #154
    pairGridNote:
      "GMOコインにないペア（ドル/カナダドル・香港ドル/円など6ペア）の一覧の価格は Swissquote のもので、表示中のペア以外は1〜3分ほど前のものです。人民元/円は、無料で足を取れる配信が見つからないため、まだありません。",
    // #389: shares, from Yahoo
    stockGridNote: "株は Yahoo Finance から読みます。一覧に出る値段は、表示中の銘柄だけです。一覧にない株も、下の検索で探せます。",
    stockSearchLabel: "株の銘柄を探す",
    stockSearchPlaceholder: "例: AAPL、7203、sony、トヨタ",
    stockSearching: "探しています…",
    stockNoHits:
      "見つかりませんでした。Yahoo の検索は、ティッカー（AAPL）・4桁のコード（7203）・英語の名前（sony）で探せます。日本語の名前は、上の一覧の中だけから探します。",
    stockSearchError: "探せませんでした（Yahoo が答えませんでした）。少し後にもう一度お試しください。",
    stockMarkets: { us: "米国", jp: "東証" } as Record<string, string>,
    stockPrice: (price: string, market: "us" | "jp") => `値段 ${price}${market === "jp" ? "円" : "ドル"}（最後に約定した値段）`,
    intervalShort: { "1min": "1分", "2min": "2分", "3min": "3分", "4min": "4分", "5min": "5分", "10min": "10分", "15min": "15分", "30min": "30分", "1h": "1時間", "2h": "2時間", "4h": "4時間", "8h": "8時間", "1day": "日足", "1week": "週足", "1month": "月足" } as Record<string, string>,
    signalNames: { gainz: "GA型のサイン", rsi_sar: "RSI＋SAR のサイン", both: "GA型・RSI＋SAR のサイン" } as Record<string, string>,
    views: { gainz: "GA型（おすすめ）", rsi_sar: "RSI＋SAR", both: "両方" } as Record<string, string>,
    // #144: folded under the chart
    recommendedTitle: "基本の時間足（4時間足）について",
    recommended:
      "基本の時間足は4時間足です。4時間足はスプレッドが損切り幅に占める割合が小さく（15分足の約14%に対し約6%）、ランダムに入った場合の損も3つの時間足で一番小さくなります。GA型（#132 の設定）の4時間足は、前半 106回・勝率30.2%・1回あたり −0.094R、後半 102回・39.2%・+0.176R で、回数が少なく期間によってばらつきが大きいため、勝てる根拠ではありません。",
    gaLegend: "BUY・SELL=GA型のサイン（包み足・実体が大きい・RSI 40・5本前との比較、確定足で判定）。TP/SL=損切り ATR×1、利確はその2倍（✓勝ち ✗負け …判定中）。SAR の帯は流れの目安で、GA型の判定には使っていません",
    // #115: the RSI+SAR views' legend, where the position boxes stand in
    // for the dotted stop and target
    rsiSarLegend: "BUY・SELL=RSI(9) が25/75から戻り、SAR が同じ側にある確定足（✓勝ち ✗負け …判定中）。点=パラボリックSAR（緑=価格の下・赤=価格の上）",
    latestTitle: (rule: string) => `最新のサイン（${rule}）`,
    latestPlan: (entry: string, tp: string, sl: string) => `エントリー ${entry} / TP ${tp} / SL ${sl}`,
    outcome: { win: "結果: 利確に到達", loss: "結果: 損切りに到達", ambiguous: "結果: 同じ足で両方に到達（負け扱い）", expired: "結果: 48本で決着せず", open: "結果: 判定中" } as Record<string, string>,
    fallback: (maintenance: boolean, fetched: string) =>
      `${maintenance ? "GMOコインの価格配信がメンテナンス中" : "GMOコインの価格配信が読めない"}ため、別の配信（Twelve Data）の直近の足を表示しています（${fetched} 取得）。価格は動きません。GMO が戻ると自動で切り替わります。`,
    reopens: (at: string) => `市場の再開は ${at}（日本時間）の予定です。`,
    // #291
    recordedNote: "金の1分足は、Swissquote の金の価格をサーバーが約3秒ごとに記録して作った足です（金の1分足のメール通知と同じ足。記録を始める前の分は Twelve Data の1分足）。",
    ruleRsiSar: "RSI＋SAR",
    ruleGa: "GA型",
    sides: { BUY: "買い（BUY）", SELL: "売り（SELL）" },
    none: "最新の確定足ではサインなし",
    fresh: (what: string) => `新しいサイン: ${what}`,
    nextClose: (time: string, remain: string) => `次の足の確定 ${time}（あと ${remain}）`,
    // #181: a week's and a month's bar close days away
    remainDays: (days: number, hms: string) => `${days}日 ${hms}`,
    note: "価格は GMOコインの公開レート（買値と売値の中間）で、5秒ごとに更新します。サインは確定した足だけで判定するため、形成中の足が動いても印は変わりません。足が確定すると自動で読み直します。",
    // #129: Dow theory on four timeframes
    dowTitle: (tfs: string) => `ダウ理論（${tfs}）`,
    dowTfNames: { "4h": "4時間", "1h": "1時間", "15min": "15分", "5min": "5分" } as Record<string, string>,
    dowStates: {
      up: "上昇（高値更新中）",
      down: "下降（安値更新中）",
      toDown: "上昇→下降の兆し（押し安値を1回割った・未確定）",
      toUp: "下降→上昇の兆し（戻り高値を1回抜けた・未確定）",
      none: "判定なし（山と谷がまだ足りない）",
    },
    dowShort: { up: "上昇", down: "下降", toDown: "下降の兆し", toUp: "上昇の兆し", none: "—" },
    dowKey: (kind: "pushLow" | "pullHigh", price: string, broken: boolean) =>
      kind === "pushLow" ? `${broken ? "割った" : ""}押し安値 ${price}` : `${broken ? "抜けた" : ""}戻り高値 ${price}`,
    dowSince: (time: string) => `${time}〜`,
    dowLoading: "読み込み中…",
    dowError: "読めませんでした（1分後に読み直します）",
    dowTfError: "読めませんでした",
    dowHint: "1回目=兆し、2回目=確定（詳しくはチャートの下の説明）。表示のみで、売買サインには使っていません。",
    dowCompact: "ダウ",
    // #127; #291: gold's 1-minute bars recorded from Swissquote's prices (the email's too)
    goldNote:
      "金（XAU/USD、金スポットの米ドル建て）は GMOコインにないため、足は Twelve Data（足が確定するたびに読み直し）、動く価格は Swissquote の公開レート（売値と買値の中間、5秒ごと）です。ただし1分足は、Swissquote の価格をサーバーが約3秒ごとに記録して作った足です（金の1分足のメール通知と同じ足。記録を始める前の分は Twelve Data の1分足です。高値・安値は約3秒ごとの記録の中の値なので、ヒゲの先が欠けることがあります）。TradingView の「金CFD」とは提供元が違うので、数ドルずれることがあります。サインの印は表示します。メール通知は Q-Trend・ULTRA の印が対象で、15分足・1時間足・4時間足・日足から選べます。1分足は、移動平均線チャートの「流動性狩り＋EMAクロス」の印が対象です（GA型・RSI＋SAR は対象外。成績の記録は付けていません）。Twelve Data の無料枠（1日800回）を守るため、1日の読み込み回数に時間足ごとの上限があり、5分足と、2・3・4分足のもとになる1分足から先に上限に達します。2・3・4分足は Twelve Data の1分足、10分足は5分足、30分足は15分足、2時間足は1時間足、8時間足は4時間足を Twelve Data から読んでまとめた足で、読み込みの回数と上限はその足のものです。上限に達したあとや Twelve Data が読めないときは、Swissquote の価格から足を作って続けます（その旨を表示します。上限は日本時間の朝9時に戻ります）。",
    // #146, #147: gold's bars made from Swissquote's prices after Twelve Data's
    // last read; #154: a pair's GMO does not serve too (its prices recorded
    // only while its own chart is open)
    fromTicks: (name: string, tf: string, limited: boolean, from: string | null, ownChart: boolean) =>
      `${name}の${tf}は、${limited ? "きょうの Twelve Data の読み込み上限（日本時間の朝9時に戻ります）に達した" : "Twelve Data から読み直せなかった"}ため、${from ? `${from} からの足` : "このあとの足"}を Swissquote の価格（数秒ごと）から作っています。価格は${ownChart ? "このペアの" : ""}チャートが開かれている間だけ記録するので、誰も開いていなかった時間の足は抜けます。`,
    // #389 (signal-alerts v53: the stock emails on every share's 1-hour chart)
    stockNote:
      "株の足と値段は、Yahoo Finance の公開データから読んでいます（公式の API ではないため、止まったり断られたりすることがあります）。売値・買値はなく、最後に約定した値段を5秒ごとに読みます。取引時間（米国株はニューヨークの 9:30〜16:00、日本株は東京の 9:00〜11:30・12:30〜15:30）の外は動きません（時間外取引は読みません）。時間足は Yahoo にあるもの（1・2・5・15・30分足、1時間足、日足、週足、月足）だけで、1分足は5日分、2・5分足は1か月分、15・30分足は60日分までです。日本株の値段は、実際より約15分遅れています（2026-11-06 に測りました）。サインの印とインジケーターは表示しますが、株で勝てると確かめたものはありません（過去の値動きで数えたものには、東証の株の日足の「25日平均−20%の線と合図」と、株12銘柄の1時間足の「トレンドライン①②と④（自動）」の抜けがあります）。株のメール通知は、「設定」→「メール通知」の「株の MACD」で選べます（Yahoo の検索で見つかる株の1時間足。どの銘柄も1時間足で判定します。使う人全員で合わせて50銘柄まで）。",
    // #154
    twelveNote:
      "このペアは GMOコインにないため、足は Twelve Data（足が確定するたびに読み直し）、動く価格は Swissquote の公開レート（売値と買値の中間、5秒ごと）です。楽天FXとは提供元が違うので、価格が少しずれることがあります。サインの印は表示します。メール通知は Q-Trend・ULTRA の印が対象で、1時間足・4時間足・日足から選べます（GA型・RSI＋SAR は対象外。成績の記録は付けていません）。Twelve Data の無料枠（1日800回）は金と分け合い、1日の読み込み回数に時間足ごとの上限があります（1分足・5分足から先に達します）。2・3・4分足は1分足、10分足は5分足、30分足は15分足、2時間足は1時間足、8時間足は4時間足を Twelve Data から読んでまとめた足で、読み込みの回数と上限はその足のものです。上限に達したあとや Twelve Data が読めないときは、Swissquote の価格から足を作って続けます（その旨を表示します。上限は日本時間の朝9時に戻ります）。GMOコインにないペアや時間足を1分の間に続けていくつも開くと、読み込みの上限（1分に5回）に当たり、チャートが1分ほど後に出ることがあります。",
  },

  // #112: GainzAlgo V2 Alpha 型のサイン。RSI×SAR の横に出すだけで、売買判定には使わない
  gainz: {
    title: "GA型サイン（GainzAlgo V2 Alpha 型）",
    rule: "買い: 前の足が陰線、今の足が陽線でその始値より上で確定（包み足）・実体が足の値幅の7割超・RSI(14) が40未満・終値が5本前より安い。売りはその逆（RSI は60超）。確定足で判定します。",
    origin: "GainzAlgo Suite の画面の設定（0.5・50・5・1:2）に合わせて再現し、#132 で数字を総当たりして、過去のチャートの前半で勝率が最も高かった 0.7・40・5 に変えました（損切り・利確は同じ）。GainzAlgo の中身は公開されていないため、同じサインになるとは限りません。アプリの売買判定（RSI × SAR）には使っていません。",
    fired: (side: string) => `最新の確定足で${side}のサインが出ています`,
    noSignal: "最新の確定足ではサインは出ていません",
    sides: { BUY: "買い", SELL: "売り" },
    plan: (entry: string, stop: string, target: string) => `そのときのプラン: エントリー ${entry}・損切り ${stop}・利確 ${target}`,
    windowTitle: (bars: number) => `この${bars}本で出たサイン`,
    tally: (side: string, n: number, wins: number, losses: number) => `${side} ${n}回（勝ち${wins}・負け${losses}）`,
    method: (stopAtr: number, rr: number, horizon: number) =>
      `損切り ATR×${stopAtr}、利確はその${rr}倍、${horizon}本以内に判定。仲値で判定し、スプレッドは含めていません。`,
    evidenceTitle: "過去の検証（スプレッド込み）",
    evidence: (period: string, pairs: number, win: number, n: number, breakeven: number, meanR: string) =>
      `${period}・${pairs}通貨ペア: 勝率 ${win}%（${n}回）、1回あたり平均 ${meanR}R。損益ゼロになる勝率は ${breakeven}% です。`,
    notMeasured: (tf: string) => `${tf}では検証していません。以下は15分足・1時間足・4時間足の合計です。`,
    notMeasuredAll: "まだ検証していません。",
    verdict: (meanR: number): string =>
      meanR < 0
        ? "検証では、スプレッドを払うと1回あたりの損益がマイナスでした。"
        : "検証では1回あたりの損益がプラスでしたが、偶然の範囲かどうかは実際の記録で確かめてください。",
    unavailable: (reason: string) => `GA型サインを計算できませんでした（${reason}）`,
  },

  technical: {
    title: "取得データサマリー",
    currentRate: "現在レート",
    overbought: " (買われすぎ)",
    oversold: " (売られすぎ)",
    // #104: the only readings the analysis uses
    sar: "パラボリックSAR",
    sarSide: (below: boolean): string => (below ? "価格の下（買い側）" : "価格の上（売り側）"),
    atr: "ATR(14)・損切りと利確の幅の基準",
    closedNote: "RSI と SAR は確定足の値です",
    forming: "この足はまだ形成中",
  },

  history: {
    title: "シグナル履歴",
    winRate: "勝率",
    fillRate: "約定率",
    outcomes: {
      win: "WIN",
      loss: "LOSS",
      pending: "進行中",
      expired: "期限切れ",
      skipped: "—",
      untriggered: "未約定",
      ambiguous: "判定不能",
      rejected: "却下",
      // 「却下」と並べて出る別の出来事。AI自身がWAITと答えた行に「却下」を
      // 出していたため、サーバーが16件のプランを覆したように読めていた。
      declined: "AI見送り",
      // #104 (v68+): a WAIT because the RSI/SAR rule did not fire — no one declined
      ruleWait: "条件待ち",
    },
    scope: (n: number) => `直近${n}件`,
    // The statistics and the row list are two different populations on one
    // screen, so each says which it is.
    statsScope: (n: number) => `成績: 全期間 ${n}件の判断`,
    statsScopeContract: (n: number, contract: string) => `成績: 全期間 ${n}件の判断（${contract} の記録）`,
    statsFallback: (n: number) => `成績: 直近 ${n}件のみで集計（サーバ集計を取得できませんでした）`,
    otherContractRows: (n: number) => `別の契約で作られた ${n}件は、この集計に含めていません`,
    autoNote: "結果は実際の値動きで15分ごとに自動判定（TP1到達=WIN / SL到達=LOSS）",
    // 同方向の連敗（あなたの記録・決着した BUY/SELL だけ・期限切れは負け扱い）。
    // 3 件以上のときだけ出す: 2 件は同じ午後の言い直しであることが多い。
    streak: (word: string, n: number, from: string, to: string) =>
      `同方向の連敗: ${word} ${n} 件連続で負け（${from} 〜 ${to}・あなたの記録）`,
    winRateNote: "勝率はWIN/LOSS/期限切れで計算（未約定・判定不能は除外）。期限切れは「届かない利確を置いた」結果なので、勝率から外れる逃げ道にはしません。約定率はエントリー価格に実際に到達した割合",
    stats: {
      title: "内訳",
      byTimeframe: "時間足",
      byMode: "モード",
      byConfidence: "確信度",
      all: "全体",
      record: "勝敗",
      open: "進行中",
      untriggered: "未約定",
      other: "その他",
      unknownBand: "—",
      noClosed: "決着したシグナルはまだありません",
      confidenceBand: (lo: number, hi: number | null) => (hi === null ? `${lo}%以上` : `${lo}–${hi}%`),
      // The honest version of the win rate: how much it rests on
      measuring: (n: number, target: number) => `測定中（独立した決着 ${n}件 / 目安 ${target}件）`,
      ci: (lo: number, hi: number) => `95%区間 ${lo}–${hi}%`,
      clusters: (n: number) => `独立した局面 ${n}件`,
      expectancyLine: (expectancy: string, sum: string) => `期待値 ${expectancy}（合計 ${sum}）`,
      rColumn: "損益(R)",
      byRulebook: "ルール版",
      verdictRate: "採点できた割合",
      leakLine: (wait: number, untriggered: number, expired: number) =>
        `見送り ${wait}%・未約定 ${untriggered}%・期限切れ ${expired}%`,
      incoherentLine: (n: number) => `水準の矛盾 ${n}件`,
      legacyContract: (v: string) => `${v}（旧契約）`,
      mixedContracts: "エントリー契約が異なるプランが混在しているため、割合は表示しません。旧契約では約定しないまま採点されないプランがあり、新契約ではそれが起こりません。内訳の「ルール版」で分けて見てください。",
      rulebookNone: "ルール導入前",
      frictionNote: "R は計画リスク幅を1とした損益（WIN=TP1到達、LOSS=−1R）。スプレッド・スリッページは含まない理論値",
    },
    modes: { full: "ニュース込み", technical_only: "テクニカル", technical_fallback: "テクニカル(検索不可)" },
    // The entry gate: plans analyze refused because the market would not
    // have reached them, and what became of them in the shadows
    gate: {
      // 「サーバーが却下した」と「AI自身が見送った」は別の出来事。確信度の
      // 下限は AI 自身がWAITと答えた行にも rejection を書くので、この2文を
      // 1つの件数にまとめていた間、16件の自主的な見送りが「サーバーがAIの
      // 判断を覆した」と表示されていた（実際の却下は1件）。
      note: (n: number) => `AIの提案 ${n}件は「約定しない・割に合わない」としてサーバー側で却下し、WAITに変更しました。`,
      declinedNote: (n: number) => `見送りのうち ${n}件は、AI自身の判断か RSI・SAR の条件待ちです（サーバーによる却下ではありません）。`,
      shadowNote: (s: { untriggered: number; wins: number; losses: number; open: number }) =>
        `却下したプランをそのまま追跡した結果: 未約定 ${s.untriggered} / WIN ${s.wins} / LOSS ${s.losses} / 進行中 ${s.open}`,
      rejectedTitle: "サーバー側で却下したプラン",
      rejectedSummary: "AIの提案はサーバー側で却下され、WAITとして公開されました",
      declinedSummary: "AI自身が見送ると判断しました（サーバーによる却下ではありません）",
      ruleWaitSummary: "RSI・SAR の条件がそろわなかったので WAIT です（サーバーによる却下ではありません）",
      reasons: {
        too_far: "エントリーが現在値から離れすぎ（約定しない）",
        should_be_market: "トレンド継続中に戻りを待つ指値（約定しない）",
        stop_too_tight: "損切りが近すぎる（ノイズで刈られる）",
        poor_rr: "リスクリワードが割に合わない",
        target_out_of_reach: "利確が遠すぎて期限内に届かない",
        // 損切りの下限（ATR倍）と同じ要求を、エントリーの反対側にもする。
        // 2026-09-21 に損切り・利確とも ATR×0.6 を下限にした。
        target_too_close: "利確1が近すぎる（届いても読みが当たった証拠にならない）",
        market_closed: "市場が閉まっていた（成行で入れない）",
        // この見出しが出るのは、AIがBUY/SELLを出したうえで確信度が下限に
        // 届かなかった行だけ。AI自身がWAITと答えた行はここに来ない。
        low_confidence: "AIの確信度が下限に届かなかった",
        // この却下は entry.ts の2か所から出る。水準を突き合わせて逆向きだった
        // 行と、値が欠けていて突き合わせ自体ができなかった行。却下理由の文字列
        // だけではどちらか分からないので、「矛盾」と書くと後者について、誰も
        // 行っていない比較の結果を断定することになる。（このラベルのすぐ隣に
        // proposed_stop / proposed_tp1 が並ぶので、欠けていた行はそこで分かる。）
        incoherent: "エントリー・損切り・利確を筋の通ったプランとして読めなかった",
        // 上位足の終値ブレイクが逆向き。9/9〜9/15 の同方向 9 連敗のあとに足した
        // 歯止めで、上位足が直近高値を終値で抜けた**次の足**から効く。
        structure_conflict: "上位足の方向（終値ブレイク）に逆らっている",
        // エントリー足が転換中（逆向きの証拠が閾値以上・同方向の新しい終値ブレイク
        // 無し）なのに、その方向に乗る継続エントリーだった。9/14〜9/15 の日足
        // SELL がこれ（古い下抜け・MACDヒストの連続上昇・RSIの戻り）。
        turn_conflict: "エントリー足が転換中なのに、その方向に乗る継続エントリーだった",
        // #100: GMO の日替わり（日本時間 6〜7時ごろ）にスプレッドが中央値 12.5pips まで
        // 開くため、1分・15分・1時間足はその前後の時間帯にプランを出さない。
        costly_hours: "スプレッドが開く日替わり前後の時間帯だった",
      },
      proposed: "AIの提案",
      distance: "現在値との距離",
      riskReward: "リスクリワード",
      shadowResult: "却下プランの追跡結果",
      gateRight: "→ 却下は正しかった（エントリー価格に届かなかった）",
      gateWrong: "→ 却下は誤りだった（約定して利確に到達）",
      gateSaved: "→ 約定していれば損切りになっていた",
      gateOpen: "→ 追跡中",
      repaired: "AIの指値エントリーはトレンド継続中のため、現在値の成行に修正して公開しました",
    },
    // 見送り（WAIT）の検証。見送りは「間違えようのない答え」になりがちなので、
    // 見送った後に相場が何をしたかを必ず突き合わせる
    preview: { badge: "下見" },
    wait: {
      title: "見送りの検証",
      badge: "取れていた",
      summary: (judged: number, missed: number, rate: number) =>
        `見送りの検証: 判定済み ${judged}件のうち ${missed}件（${rate}%）は、このアプリ自身が許す最小のトレードなら勝てていました`,
      verdicts: {
        missed: "見送るべきではなかった（判断時点で想定した方向のトレードが勝っていた）",
        correct: "見送りは妥当だった（そのトレードは損切りに掛かったか、期間内に届かなかった）",
        pending: "検証期間が終わっていません",
        unknown: "検証に必要なデータがありません",
        no_call: "判断時点で方向が決まっていないため、採点していません",
      },
      direction: (dir: string, source: string) => `判断時点で想定した方向: ${dir}（${source}）`,
      directionSources: {
        proposed_signal: "AIが出したシグナルをサーバが却下",
        declared_direction: "AIが宣言した相場の方向",
        regime: "指標が示したトレンドの向き",
        none: "なし",
      },
      planNote: "この方向・損切り・利確は判断した時点で確定して保存したものです。値動きを見てから選んだものではありません",
      noCallNote: "判断時点で方向を示す材料がなかったため、この見送りは「当たり・外れ」のどちらにも数えていません",
      basis: "検証したトレード",
      basisNote: (risk: string, reward: string) =>
        `損切り幅 ${risk} / 利確幅 ${reward}（ゲートが許す最小の損切りと、リスクリワード下限を満たす最も近い利確）`,
      reachedAt: "利確到達",
      barsExamined: (n: number) => `検証した足 ${n}本`,
      horizon: (hours: number) => `検証期間 ${hours}時間（市場が開いている時間で計測）`,
      note: "見送りは採点されないと「常に見送る」が最善手になってしまうため、見送った後の値動きも同じ基準で検証しています",
    },
    // Why a settled plan went the way it did
    postmortem: {
      title: "なぜ外れたか（AIの検証）",
      titleWin: "なぜ当たったか（AIの検証）",
      pending: "原因分析は決着から数時間後に自動で行われます",
      candidateArm: "この回は候補版の腕（variant）で出した判断です。原因分析は共有ルールブックの学習に流れるので対照版だけで回します。この行は分析されません。",
      failed: "原因分析を実行できませんでした。次回の自動実行で再試行します",
      causes: {
        direction_wrong: "方向が逆だった",
        stop_too_tight: "損切りが近すぎた",
        entry_too_far: "エントリーが約定しなかった（旧契約）",
        entry_too_early: "成行で追いかけて即逆行（旧契約）",
        chased_move: "伸びきった動きに乗った",
        target_too_far: "利確が遠すぎた",
        regime_misread: "相場環境の読み違い",
        news_shock: "指標・イベントの急変動",
        plan_incoherent: "プランの水準が矛盾",
        good_call: "想定通り",
        lucky_win: "勝ったが危うかった",
        wait_missed_trade: "見送ったが取れていた",
        good_wait: "見送りは妥当だった",
        sound_call_lost: "動かせるレバーが無い負け",
        inconclusive: "判断材料が不足",
      },
      // The one verdict that is easy to read as something it does not say, so
      // the page spells out what it claims. Shown under the badge.
      causeNote: {
        sound_call_lost:
          "損切りを広げても、利確を近づけても、より良い値で入っても、決着まで検証したどの案も結果を変えませんでした。動かせるレバーはどれもこの結果を変えなかった、という意味であり、「読みが正しかった」という判定ではありません（検証できるのは判断より後の値動きだけです）",
      },
      lesson: "教訓",
      avoidable: "分析時点の情報で回避できた",
      unavoidable: "分析時点では回避が難しかった",
      confidence: (c: number) => `診断の確度 ${c}%`,
      counterfactual: "もし…だったら",
      cfMarket: "成行で入っていたら",
      cfStop15: "損切りを1.5倍に広げていたら",
      cfStop2: "損切りを2倍に広げていたら",
      cfTpHalf: "利確を半分にしていたら",
      cfMarketSameRisk: "成行で入り損切り幅を同じにしていたら",
      cfPullback: "0.5R 有利な値が付いていたか",
      cfRr: (rr: number) => `RR ${rr}`,
      cfNotViable: "採用不可（ゲート基準未満）",
      cfResult: { win: "WIN", loss: "LOSS", untriggered: "未約定", expired: "期限切れ", ambiguous: "判定不能", open: "未決着" },
      afterTp1: (bars: number) => `損切りの ${bars} 本後に TP1 へ到達`,
      beyondSl: (r: number) => `損切り後さらに ${r}R 逆行`,
      earlyAdverse: (r: number) => `約定直後の逆行 ${r}R`,
      // One line per raised danger flag, each a measurement of the winning
      // trade rather than a verdict on it
      danger: {
        deep_mae: (closestR: number) => `損切りまで残り ${closestR}R まで逆行`,
        mostly_underwater: (underwater: number, bars: number) => `保有 ${bars} 本のうち ${underwater} 本が含み損`,
        chop: (crossings: number) => `エントリー価格を ${crossings} 回またいだ`,
        spike_target: (reversedR: number) => `利確はヒゲだけで、その後 ${reversedR}R 戻した`,
        late_win: (percent: number) => `期限の ${percent}% を使って到達`,
      },
      thinNote: "決着後の値動きがまだ少ないため暫定診断です。値動きが揃い次第、自動で再診断します",
      thinFinalNote: "再診断でも決着後の値動きが少なく、暫定のままです（これ以上の自動再診断はありません）",
      revisedNote: "値動きが揃った後に再診断済み",
      ruleBlamed: (id: string) => `結果を招いたルール: ${id}`,
      ruleCredited: (id: string) => `貢献したルール: ${id}`,
      eventBar: (country: string, title: string) => `急変動した足で ${country} の指標発表: ${title}`,
      causeBreakdown: "外れた原因の内訳",
    },
    detail: {
      expand: "予想と実際を見る",
      collapse: "閉じる",
      plan: "AIの予想",
      actual: "実際の値動き",
      entry: "エントリー",
      stopLoss: "損切り (SL)",
      takeProfit1: "利確 (TP1)",
      priceAtSignal: "分析時の価格",
      orderTypeLabel: "注文タイプ",
      orderType: {
        market: "成行相当",
        limit: "指値（押し目/戻りを待つ）",
        stop: "逆指値（ブレイクを待つ）",
        unknown: "—",
      },
      priceFeedLabel: "値付けした板",
      priceFeed: {
        twelve_data: "Twelve Data 仲値",
        gmo: "GMO Coin 仲値（採点と同じ板）",
      },
      priceBasisLabel: "採点に使った板",
      priceBasis: {
        mid: "仲値（Bid/Askが取れず）",
        quotes: "GMO Coin の Bid/Ask",
      },
      filledAt: "約定",
      notFilled: "未約定",
      resolvedAt: "決着",
      mfe: "最大含み益",
      mae: "最大含み損",
      tpsHit: "到達した利確",
      none: "なし",
      pips: "pips",
      checkedAt: "最終判定",
      evalInterval: "判定足",
      refined: (interval: string | null) => (interval ? `${interval}足で精査済み` : "細かい足で精査済み"),
      noEvidence: "まだ判定データがありません。次回の自動判定（15分以内）をお待ちください。",
      refinePending: "判定に必要な細かい足を取得できなかったため、次回の自動判定で再試行します",
      possibleFill: "分析直後の足がエントリー価格に触れていますが、分析の前後どちらかは特定できません",
      reasons: {
        missed: "約定前にTP1へ到達（エントリーできず）",
        invalidated: "約定前に損切り水準へ到達（シナリオ崩れ）",
        no_fill: "有効期限内にエントリー価格へ届かず",
        incoherent: "プランの水準が矛盾しており判定できません",
        no_data: "判定に必要な値動きデータが得られませんでした",
      },
      summary: {
        win: (tp: string) => `TP1 ${tp} に到達`,
        loss: (sl: string) => `SL ${sl} に到達`,
        expired: (price: string) => `期限切れ（最終価格 ${price}）`,
        // 発生源が分かっている行では ambiguitySite の側を出す。この総称は
        // 「両方に到達」と断言してしまうが、現行契約で最も多いのは片方だけ
        // 触れた行なので、事実と食い違う。
        ambiguous: "値動きの順序を判定できませんでした",
        pending: "決着待ち",
        skipped: "WAIT（トレードプランなし）のため判定対象外",
      },
      // なぜ判定できなかったか。総称ではなく、実際に起きたことを言う
      ambiguitySite: {
        incoherent: "プランの損切りと利確の水準が矛盾しています",
        window_short: "シグナル時点までさかのぼる値動きを取得できませんでした",
        no_finer_data: "細かい足を繰り返し取得できず、順序を確かめられませんでした",
        signal_bar: "分析した足がすでに損切りか利確の水準に触れており、それがプラン作成の前か後かを特定できません",
        pre_fill: "約定していた可能性があるまま、エントリー期限が過ぎました",
        unfilled_touch: "約定していたかどうかが分からないまま、損切りか利確の水準に到達しました",
        fill_bar: "約定した足が損切りか利確の水準にも触れており、順序を特定できません",
        in_trade: "保有中の同じ足で損切りと利確の両方に触れ、順序を特定できません",
        feed_conflict: "細かい足が、粗い足に見えていた値動きを示しませんでした",
      },
      legacyNoEvidence: "旧バージョンの判定のため、値動きの記録はありません",
      chartHeading: "実際の値動き",
      chartSubtitle: (interval: string, n: number) => `判定足 ${interval} / ${n}本`,
      chartSubtitleCompressed: (interval: string, n: number) => `判定足 ${interval}（${n}点に圧縮表示）`,
      markers: { signal: "分析", fill: "約定", win: "TP1", loss: "SL", end: "終了" },
    },
  },

  // What the analyzer has learned from its own record (public.rulebook)
  rules: {
    title: "AIが学習したルール",
    version: (v: number) => `v${v}`,
    updated: (d: string) => `更新 ${d}`,
    empty: "まだ学習したルールはありません。シグナルの決着と原因分析が進むと自動で追加されます。",
    support: (n: number) => `実績${n}件`,
    verifying: "検証中",
    verifyingSupport: (n: number) => `検証中・実績${n}件`,
    kind: { constraint: "歯止め", heuristic: "指針" },
    showAll: (n: number) => `すべて表示（${n}件）`,
    showLess: "折りたたむ",
    note: "実際の値動きに基づく検証から自動生成されています。売買の判定は RSI とパラボリックSAR のルールで行うため、これらのルールは分析には使っていません（記録として表示しています）",
    supportNote: "実績＝そのルールの根拠になった独立した局面の数（同じ方向のプランは24時間以内なら1件。ただし前の取引が決着してから間が空いていれば別の局面として数える）。2件以下は「検証中」",
    cadence: "改訂は「新しい教訓が5件」または「前回から24時間経過」のときだけ行い、1回に追加・削除できるのは各2件まで。版ごとの成績を比べられるようにするため",
    // 学習は全アカウントの結果から行う。ルール横の「実績n件」は自分の履歴には
    // 無いプランを含むので、そう書いておかないと数が合わない
    sharedNote: "ルールは全ユーザーの分析結果をまとめて学習しています。各ルールの実績件数は、あなた自身の履歴だけの数ではありません",
    heldBack: (n: number) =>
      `現在の契約では実行できないルール${n}件は保留中です。原因または文言が「エントリー価格の置き方」を指しており、現在のAIはエントリー価格を選べません。根拠は保持され、方向・損切り幅・利確幅・見送りのいずれかを動かす形に書き直されれば復帰します`,
    priorEvidence: "旧契約の実績を含む",
    priorEvidenceNote: "このルールの根拠には、アナリストがエントリー価格を選んでいた旧契約時代のプランが含まれます",
    noneInForce: "現在の契約で有効なルールはまだありません。新しいプランが決着し検証されると、ここに追加されます",
    // ルールブックを改訂する AI が自分用に残す文。内部の識別子や、既に古くなった
    // 主張を含むことがあるので、ルールの下に最初に読む段落にはしない
    editorNote: "改訂AIのメモ",
    editorNoteCaption: "ルールブックを改訂するAIが自分用に残したメモです。内部用語を含むことがあり、現在の状態と合っていない場合があります。",
  },

  // Whether the automatic review loop is running (public.loop_health)
  loop: {
    title: "自動レビューの稼働状況",
    tracker: "勝敗判定",
    postmortem: "原因分析",
    every15: "15分ごと",
    last: (d: string) => `最終 ${d}`,
    lastLine: (d: string, ago: string) => `最終 ${d}（${ago}）`,
    ago: (m: number) => (m < 60 ? `${m}分前` : `${Math.floor(m / 60)}時間${m % 60}分前`),
    never: "未実行",
    stalled: "60分以上実行がありません（停止の可能性）",
    inactive: "スケジュールが無効になっています",
    openPlans: (n: number) => `進行中 ${n}件`,
    awaiting: (n: number) => `原因分析待ち ${n}件`,
    reviewed: (n: number) => `分析済み ${n}件`,
    rulebook: (v: number) => `ルールブック v${v}`,
    lessons: (n: number) => `教訓 ${n}件`,
    nextRevision: (n: number) => (n > 0 ? `次回改訂まで教訓あと${n}件（または前回改訂から24時間で）` : "次の原因分析で改訂"),
    candidateHeld: (decided: number, needed: number) =>
      `改訂案は作成済みです。現行版を試した独立した局面が${decided}/${needed}件になった時点で、成績を比べてから適用します`,
    waits: "原因分析は決着の1時間後（15分足）・2時間後（1時間足）・4時間後（4時間足）・8時間後（日足）に自動実行し、決着後の値動きが少ない場合は後で再診断します",
  },

  // 勝ち負けを1つにまとめず、方向・タイミング・置き場所を別々に出す画面。
  // 数字は public.separated_scores() の答えをそのまま描くだけで、
  // 画面側では何も計算しない（計算が2箇所にあると必ず食い違う）。
  scores: {
    title: "3つに分けた採点",
    definition: (v: number) => `採点定義 v${v}`,
    subtitle:
      "勝ち負けを1つの数字にまとめると、「向きは合っていたのに損切りの位置で負けた」と「そもそも向きが逆だった」が同じ『負け』になります。ここでは3つを分けて出します。",
    none: "サーバから採点を受け取れませんでした（この画面は手元の行から勝手に計算しません）",
    empty: "まだ採点できる取引がありません",
    noPair: "不明",
    noRate: "区間なし",
    span: (from: string, to: string) => `${from}〜${to}`,
    basis: (calls: number, pairs: string) => `土台: 全${calls}件の判断・通貨ペア ${pairs}`,
    basisSignals: (mix: string) => `内訳 ${mix}`,
    basisTrades: (trades: number, diagnosed: number, undiagnosed: number) =>
      `取引 ${trades}件（原因分析ずみ ${diagnosed}件・未分析 ${undiagnosed}件）`,
    // 採点の土台になった取引の件数。上の「原因分析ずみ」とは違う数字になりうる
    // ——発注方式が違う行は採点から外れるため。外れた件数は次の行で出す。
    basisGraded: (graded: number) => `このうち、下の採点の土台になったのは ${graded}件`,
    otherContract: (rows: number, list: string) =>
      `別の発注方式の行が ${rows}件（${list}）あり、下の採点には入っていません`,
    // 「通貨ペアは1つ、期間は約2週間」を固定文で書くのをやめ、実データから
    // 組み立てる。固定文は、2つ目の通貨ペアが増えた日・記録が2か月に伸びた日に、
    // すぐ上の行と矛盾したまま残りつづける（#83 と同じ形）。
    narrow: (pairs: number, days: number | null, topSignal: string | null, topShare: number | null) => {
      const parts = [`通貨ペア ${pairs}種`];
      if (days !== null) parts.push(`期間 ${days}日ぶん`);
      if (topSignal !== null && topShare !== null) parts.push(`${topSignal} が全体の ${topShare}%`);
      return `この採点が乗っている土台: ${parts.join(" / ")}。相場が変われば数字も変わります。`;
    },
    // 「材料が足りない」という判断も、固定文ではなく区間から出す。
    undecided:
      "どの採点も、95%区間がまだ「五分五分」をまたいでいます。うまくいっているとも、いっていないとも、まだ言えていません。",
    contractNote: (contract: string) => `現行の発注方式には採点できる取引がないため、${contract} の記録を表示しています`,
    direction: {
      label: "方向（向きは合っていたか）",
      // しきい値は画面に出す。「向きが合っていた」がどれだけ弱い条件で満たされるかは、
      // ラベルの字面からは分からない。
      hint: (deadR: number | null) =>
        `値動きがどちらへ行ったか、だけを見ます。「合っていた」と数えるのは、損切りを1R超えて走り続けず、かつプランが生きているあいだに${deadR === null ? "わずかでも" : `${deadR}R以上`}こちらへ来た行です（それだけの条件です）。損切りと利確のどちらが先に当たったかは見ません。負けた取引でも方向は正解でありえます——それを分けるのがこの行の目的です。`,
    },
    timing: {
      label: "タイミング（入った直後の逆行）",
      hint: (earlyR: number | null) =>
        `約定した直後の数本で、${earlyR === null ? "" : `${earlyR}R以上`}逆へ動かなかった取引の割合です。「入り方が間違っていた」という意味ではありません。流れに乗る入り方は、仕組み上かならず逆行を受けます。`,
    },
    placement: {
      label: "置き場所（損切りと利確の位置）",
      // 損切り側は「負けた取引でしか実際には検証されない」。ここを書かないと、
      // 勝ちが増えるだけで置き場所の点が上がるのに、画面は「検証ずみ」と読める。
      hint: "損切りを広げていたら、または利確を半分の距離にしていたら、結果が変わったか。ただし損切りの側が実際に検証されるのは負けた取引だけで、負けなかった取引は損切りの位置を調べないまま「問題なし」に数えられます（右の件数）。利確の側は毎回検証しています。置き場所は方向とタイミングの結果でもあります。",
    },
    // (d) 期間内決着（#91 step 2）。上の3つと違い、**どちらが良いとも言っていない**。
    // 伸びた勝ちは期間外に決着する。実測: 決着53件を24本で打ち切ると落ちる2件は
    // どちらも勝ちだった。だから色で塗らず、その旨を行に書く。
    pace: {
      label: "狙った期間の内に決着した割合",
      notAScore: "これは成績ではありません。大きいほど良い・小さいほど悪い、のどちらでもありません（伸びた勝ちは期間の外で決着します）。",
      hint: "分母は「決着していて、かつ狙う期間を宣言していた」取引だけです。上の3つとは母集団が違います（上の3つは診断が終わった行だけを見ます）。",
      noHorizon: (n: number) => `期間の記録が無い決着 ${n}件`,
      openPast: (n: number) => `期間を過ぎてまだ保有中 ${n}件`,
    },
    deepMae: {
      // この行だけ向きが逆。ラベル自体に書かないと、上の3つと同じ並びで
      // 「4つめの成績」に見える。
      label: "最大逆行が損切り目前まで届いた割合（数字が大きいほど悪い）",
      hint: (maeR: number | null) =>
        `損切りまでの距離の${maeR === null ? "大部分" : `${Math.round(maeR * 100)}%`}以上まで逆行した取引の割合です。上の3つと違い、この行は数字が大きいほど悪いという意味になります。測る窓も母数も上のタイミングとは違うので、足したり比べたりしないでください。`,
    },
    n: (hits: number, n: number) => `${hits}/${n}件`,
    ci: (lo: number, hi: number) => `95%区間 ${lo}〜${hi}%`,
    unscored: (n: number) => `採点できず ${n}件`,
    thin: "件数が少なく、区間が広いことに注意してください",
    denominators: "3つの母数（件数）はそれぞれ違います。同じ分母を分けたものではありません。",
    notADecomposition:
      "3つは独立していません。足しても勝率になりませんし、内訳でもありません。同じ取引を3つの角度から見ているだけです。",
    causesLabel: "原因の内訳（教訓テーブル）",
    // この内訳は上の3つとは母集団が違う。件数と、そのうち「待つ」の判断が
    // 何件かを必ず並べて出す。出さなければ「同じ取引の4つめの見方」に読める。
    causesTotal: (total: number, waits: number) =>
      `全 ${total}件。うち ${waits}件は「待つ」の判断で、上の3つの採点には1件も入っていません`,
    causeSplit: (direction: number, timing: number, placement: number, neither: number) =>
      `方向 ${direction} / タイミング ${timing} / 置き場所 ${placement} / どれでもない ${neither}`,
    causeStraddle: "「損切りが近すぎた」は置き場所に数えていますが、タイミングの話でもあります。この分類はきれいには分かれません。",
    ranPast: (n: number) => `損切りを超えて走った ${n}件`,
    neverCame: (n: number) => `一度もこちらへ来なかった ${n}件`,
    wrongPartial: (n: number) => `うち ${n}件は測定が片方欠けており、「合っていた」側には入りえない行`,
    stopBad: (n: number) => `損切りの位置に問題 ${n}件`,
    targetBad: (n: number) => `利確の位置に問題 ${n}件`,
    stopUntested: (n: number) => `うち ${n}件は負けなかったため損切りの位置を検証していない`,
  },

  // #68 の計器。確信度に補正を当てる「前に」、補正がそもそも定義できるのかを
  // 測る画面。数字は public.confidence_calibration() の答えをそのまま描くだけで、
  // この画面は補正を一切適用しない。
  //
  // 読み違えさせてはいけないものが2つある。識別力の 0.5 は「並べ替えていない」で
  // あって、0.5 未満は「逆向き」の証拠ではない（区間が 0.5 をまたいでいる限り、
  // 何も確かめられていない）。そして門の閾値は実測を見た後に書いたもので、
  // 事前登録ではない。どちらも数字と同じ場所に置く。
  calibration: {
    title: "確信度は補正できるのか",
    subtitle:
      "補正とは「モデルが80と言ったとき実際は55%しか勝たない」という対応づけを当てることです。そのためには、モデルの言う数字が動いていなければなりません。動いていなければ、補正は効かないのではなく定義できません。この画面は補正を一切適用せず、当てられるかどうかだけを測ります。",
    contract: (contract: string) => `発注方式 ${contract}`,
    unknown: "—",

    rangeTitle: "1. 実際に出た確信度の幅",
    // 「62〜70しか言っていない」を固定文ではなく実測から組み立てる。固定文は、
    // モデルが別の値を出しはじめた日に矛盾したまま残りつづける（#83 と同じ形）。
    tradedRange: (lo: number, hi: number, n: number) =>
      `このシステムが実際に取引したプラン${n}件で言った確信度は、${lo} から ${hi} までだけです。`,
    tradedShape: (distinct: number, width: number) =>
      `異なる値は${distinct}種類、端から端までの幅は${width}しかありません。`,
    rangeUnknown: "約定したプランの確信度の幅を読み取れませんでした。",
    allRange: (lo: number, hi: number, n: number, distinct: number) =>
      `待ちも含めた全${n}件では ${lo}〜${hi}（${distinct}種類）`,
    waitRange: (lo: number, hi: number, n: number, distinct: number) =>
      `「待つ」の判断${n}件では ${lo}〜${hi}（${distinct}種類）`,
    gaugeNote:
      "確信度のゲージは 0〜100 の目盛りで描かれます。この記録の中で実際に使われたのは、そのうち上の範囲だけです。",
    // 幅そのものは事実。「対応が決まらない」は解釈なので、門が求める帯の
    // 数から導いた条件を満たしたときだけ出す。定数の断定は、データが変わった
    // 瞬間に下の表と矛盾する（#83）。
    roomFact: (width: number) =>
      `補正は「言った数字」と「実際の勝率」の対応づけです。言った数字が実際に動いた幅は${width}です。`,
    roomNarrow: (needSpan: number) =>
      `この幅では、門が求める帯（5点刻み、${needSpan}点ぶん）を並べられません。当てられる対応がありません。`,

    valuesTitle: "2. 言った値ごとの決着",
    valuesNote:
      "粗い帯にまとめず、実際に出た値そのものを並べています。まとめると、値がほとんど動いていないという肝心のことが見えなくなります。",
    colConfidence: "確信度",
    colN: "決着",
    colRate: "勝率",
    ciPercent: (lo: number, hi: number) => `95%区間 ${lo}〜${hi}%`,
    valueN: (settled: number, wins: number, losses: number) => `${settled}件（勝${wins}・負${losses}）`,
    valueRate: (rate: number, wins: number, settled: number) => `${rate}%（${wins}/${settled}）`,
    // 件数の少なさは行そのものに書く。1件の行が、100件の行と同じ大きさの
    // パーセントで並んでいるのが、この表のいちばん危ないところ。
    valueThin: (settled: number) => `この行はわずか${settled}件の結果です`,
    noValues: "決着した取引がまだ1件もなく、値ごとの勝率は出せていません。",

    bandsTitle: "5刻みの帯（下の門はこの帯で判定します）",
    bandLabel: (lo: number, hi: number) => `${lo}〜${hi}`,
    bandThin: (minN: number) => `${minN}件に届いていません`,

    discTitle: "3. 識別力（数字が勝ち負けを並べ替えているか）",
    discMeaning: (auc: number) =>
      `勝った取引と負けた取引を1件ずつ取り出したとき、勝ったほうの確信度が高かった割合は ${auc} です（同点は0.5と数えます）。0.5 は「この数字は勝ち負けをまったく並べ替えていない」という意味です。`,
    discPairs: (pairs: number, nWin: number, nLoss: number) =>
      `勝ち${nWin}件 × 負け${nLoss}件 = ${pairs}ペアすべてで数えています。`,
    discCi: (lo: number, hi: number) => `95%区間 ${lo}〜${hi}`,
    discTies: (share: number) => `同点のペアが全体の${share}%`,
    // 近似であることは、区間と必ず同じ場所に置く。別の行に書けば、区間だけが
    // 引用されて数字が独り歩きする。
    discApproximate:
      "この区間は正規近似（Hanley-McNeil）による概算です。同点が多いほど粗くなります。",
    discNothing:
      "区間が 0.5 を含んでいます。つまり、何も確かめられていません。数字が 0.5 を下回っていることは「確信度が逆向きに効いている」証拠ではありません——区間が広く、偶然と区別がついていないだけです。",
    // 区間が読めなかったときに「区間が 0.5 を含む」とは書けない。無い測定の
    // 性質を述べることになる。
    discNoInterval:
      "区間が出ていないので、どちらとも確かめられていません。",
    discEstablished: "区間は 0.5 を含んでいません。",
    discNone: "勝ちと負けのペアが作れず、識別力は出せていません。",

    gateTitle: "4. 補正を当ててよい条件",
    gateNotApplied:
      "確信度への補正は、現在いっさい適用していません。この画面は当ててよいかどうかだけを測っています。",
    gateApplied: "注意: 補正が適用されています。",
    gateNeed: (bands: number, minN: number, settled: number) =>
      `必要: 5刻みの帯が${bands}つ以上あり、そのどれもが${minN}件以上決着していること。決着の合計が${settled}件以上あること。`,
    gateHave: (bands: number, settled: number) =>
      `現在: 条件を満たす帯は${bands}つ、決着は合計${settled}件。`,
    gateUnmet: "条件はまだ満たされていません。満たされるまで補正は当てません。",
    gateMet: "条件は満たされています（当てるかどうかは、これとは別の判断です）。",
    // 閾値をいつ決めたかは、閾値そのものと同じくらい重要な事実である。
    gateAfterTheFact:
      "この条件は実測を見た「後」に書いたものです。事前登録ではありません。数字を見てから閾値を決めれば、閾値は都合よく置けます。docs/NOISE_FLOOR_PREREGISTRATION.md のような事前登録と同じ扱いをしないでください。",
    gatePreregistered: "この条件は数字を見る前に登録されたものです。",
  },

  // 記録を書いたのは誰か。成績の集計キーには発注方式とルールブックの版しか
  // 入っておらず、どのモデルが答えたかは入っていない。つまりモデルを入れ替え
  // れば、二人の分析者の成績が一本の勝率に溶け、あとから分けることはできない。
  // この画面はその一点だけを、記録のすぐ隣で見張る。
  //
  // 読み違えさせてはいけないものが1つある。モデルが記録されていない行は
  // 「記録が無い」のであって「いつもの方だった」ではない。埋めることは
  // できないので、名前のあるモデルの件数に混ぜてはならない。
  modelMix: {
    title: "この記録を書いた分析者",
    contract: (contract: string) => `発注方式 ${contract}`,
    unknown: "—",
    scope: (calls: number) => `対象は分析${calls}件`,
    // 普通の状態。警告ではなく事実として、1行で。
    // 「単独で」と言えるのは、記録の無い決着がゼロのときだけ。1件でもあれば
    // 下の singlePlusGap に切り替える。
    single: (model: string, settled: number) =>
      `この記録は ${model} が単独で書いています（決着した取引${settled}件）。`,
    // 名前のあるモデルが1つでも、書き手の分からない決着が混ざっているとき。
    // ここで「単独で」と書くと、勝率の母数に入っている取引を1つのモデルの
    // 成績として読ませることになる。このパネルが防ぐべきものそのもの。
    singlePlusGap: (model: string, settled: number, gap: number) =>
      `決着した取引のうち${settled}件は ${model} が書いています。` +
      `ただし別に${gap}件、書いたモデルが記録されていない決着があり、それも勝率に入っています。` +
      `したがってこの勝率を ${model} の成績として読むことはできません。`,
    // この画面が存在する理由そのもの。
    pooled: (models: number) =>
      `この勝率は${models}種類のモデルの成績が混ざったものです。どれか1つの成績としては読めません。`,
    pooledNote: "決着した取引を持つモデルが複数あります。内訳は以下のとおりです。",
    // 混ざっているという事実だけが来て、内訳が来なかったとき。
    // 「内訳は以下のとおり」と書いた下に何も無い、という形を作らない。
    pooledNoSplit: "決着した取引を持つモデルが複数あります。内訳は返ってきていません。",
    row: (settled: number, calls: number) => `決着${settled}件 / 呼び出し${calls}件`,
    rowSettledOnly: (settled: number) => `決着${settled}件`,
    none: "決着した取引がまだなく、勝率を書いたモデルはまだありません。",
    noCalls: "この発注方式の分析はまだ1件もありません。",
    // 「まだ1件も無い」と「読み取れなかった」は別のこと。読めなかったものを
    // 「無い」と書けば、それは測っていない事実を測ったことにする。
    notReadable: "この記録を書いたモデルは読み取れませんでした。",
    unrecorded: (rows: number) => `${rows}件は、どのモデルが書いたかが記録されていません。`,
    unrecordedSettled: (settled: number) => `うち${settled}件は決着済みで、勝率に入っています。`,
    // 行数が読めず、決着数だけが読めたとき。勝率に効いているのは決着数のほうなので、
    // 行数が無いことを理由にこの注意書きごと消してはいけない。
    unrecordedSettledOnly: (settled: number) =>
      `${settled}件の決着した取引は、どのモデルが書いたかが記録されていないまま勝率に入っています。`,
    unrecordedNote:
      "これは記録が欠けているという意味であって、既定のモデルが使われたという意味ではありません。あとから埋めることはできません。",
  },

  // その回の分析が参照したルールと、今の相場との照合結果（サーバ実測）。
  ruleFit: {
    title: "適用されたルール",
    summary: (matched: number, total: number) => `${total}件を提示し、うち${matched}件が今の相場に該当。`,
    heldBack: (n: number) => `文字数の都合で${n}件を省略（今の相場から遠いものから）。`,
    verdicts: {
      match: "該当",
      off: "別局面",
      unknown: "照合不可",
    },
    axes: {
      adx: "ADX",
      rsi: "RSI",
      stretch: "SMA20乖離",
      bb_pos: "BB内の位置",
      htf_adx: "上位足ADX",
    },
    missed: (axes: string[]) => `外れた軸: ${axes.join("・")}`,
    evidence: (cases: number, cited: number) =>
      cases === cited
        ? `根拠${cited}件すべての当時の値と比較。`
        : `根拠${cited}件のうち${cases}件しか当時の値が残っておらず、その範囲との比較。`,
    claimed: "AI申告",
    claimedNote:
      "「AI申告」は、AI自身がこの回で使ったと述べたルールで、サーバが測ったものではありません（申告が無い回はこの印も出ません）。",
    claimedNone:
      "AI自身は、この回はどのルールも使わなかったと述べています（サーバの判定は上のとおりで、これとは別です）。",
    ruleGone: (id: string) => `（${id}：本文を取得できませんでした）`,
    note:
      "「該当」判定は、そのルールの根拠になった過去の局面の実測値（ADX・RSI・SMA20乖離のATR倍・BB内の位置・上位足ADX）と現在値をサーバが機械的に比べた結果です。ルール本文の主張ではありません。ルールは全アカウントの記録から学習されているため、根拠の件数にはあなたの履歴に無いものも含まれます。",
  },

  analysisMode: {
    label: "分析モード:",
    full: "フル分析（テクニカル+ファンダメンタル）",
    technical_only: "テクニカル分析のみ",
    technical_fallback: "テクニカルのみ（ニュース検索が利用できませんでした）",
  },

  // 為替が閉まっている間の読み。エラーではなく、結果の性質。
  // 同じ入力に同じ答えを返したときの表示（#90）。古い答えを新しい答えの顔で
  // 出さないための一画面。
  reuse: {
    // 「前回」と書かない。引くのは「同じ鍵の最新の行」であって、直前の分析とは
    // 限らない（間に別のペアを回していれば、それが「前回」である）。
    title: "同じ入力の回が既にあったので、その分析結果をそのまま出しています",
    body:
      "相場データ・学習ルール・設定が、その回と一字一句同じでした" +
      "（この再利用はニュース検索を使っていない回だけに出ます。使った回は、検索した中身が同じとは言えないので再利用しません）。" +
      "同じ入力でもう一度分析しても、AIの判定はぶれるだけで新しい材料は出ません" +
      "（同一入力の再生で48回中10回、売り↔見送りが割れました）。",
    analyzedAt: (at: string) => `この結果は ${at} の分析です。`,
    clockNote: "違うのは時刻だけです。時間帯やイベントまでの距離の読みは、その時刻のものです。",
    // 返金は best-effort なので、戻ったときだけ「消費していない」と言う。
    creditReturned: "分析回数は消費していません。",
    creditNotReturned: "この回のために消費した分析回数を戻せませんでした。残り回数は1減っています。",
    forceButton: "それでも新しく分析する（回数を消費します）",
  },

  preview: {
    title: "下見（相場は閉まっています）",
    body:
      "直近の終値までを読んだ結果です。入る値段が存在しないので、エントリー・損切り・利確は出していません。" +
      "この回は履歴に残りますが、勝率・期待R・ルールの学習には一切数えません。",
    opensAt: (at: Date) =>
      `次に分析がプランを出せるのは ${at.toLocaleString("ja-JP", {
        month: "numeric",
        day: "numeric",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      })} 以降です。`,
  },

  // 保有中の判断（#89）。新規判断（BUY/SELL/WAIT）とは別枠。WAIT は「今から新しく
  // 入るのは見送り」であって「決済しろ」ではない、というのがこの節の全部。
  position: {
    registerButton: "エントリー登録（この価格で入った）",
    registerTitle: "エントリー登録",
    registerHint: "このプランで実際に入った値段と時刻を登録すると、次回の分析から「保有中の判断」が別枠で出ます。元のプランは書き換えません。",
    fillPrice: "約定価格",
    fillTime: "約定時刻（任意）",
    fillTimeHint: "未入力なら登録した時刻を記録します",
    // 入力はブラウザの時計で解釈される。画面の時刻表示は全部日本時間なので、
    // 何が記録されるのかをそのまま見せる。
    timePreview: (at: string) => `記録される時刻: ${at}`,
    registerSubmit: "登録する",
    registering: "登録中…",
    registered: "建玉を登録しました",
    registeredChip: "建玉登録済み",
    closedAlready: (price: string, at: string) => `決済済み ${price}（${at}）`,
    alreadyOpen: (price: string) => `この建玉は登録済みでした（記録されている約定価格 ${price}）`,
    registerPrevious: "前回のプランを保有中なら登録",
    registerErrors: {
      not_signed_in: "ログインが必要です",
      entry_price_must_be_positive: "約定価格は 0 より大きい数で入力してください",
      analysis_not_found: "そのプランが見つかりません（自分の分析だけ登録できます）",
      plan_is_not_a_trade: "WAIT のプランには建玉を登録できません",
      plan_is_a_preview: "下見（休場中の読み）には建玉を登録できません",
      plan_is_a_shadow: "却下されたプランの追跡行には登録できません",
      plan_has_no_levels: "このプランには損切り・TP1 の記録が無く、保有中の評価ができません",
      fill_outside_plan: "約定価格が損切りと TP1 の間にありません。プランの水準で評価できる建玉ではありません",
      opened_before_plan: "約定時刻がプランの作成より前です",
      opened_in_future: "約定時刻が未来です",
      time_unreadable: "時刻を読み取れません",
      position_not_open: "その建玉は開いていません（決済済み、または自分のものではありません）",
      close_price_must_be_positive: "決済価格は 0 より大きい数で入力してください",
      close_reason_invalid: "決済理由が不正です",
      closed_before_open: "決済時刻が建玉より前です",
      closed_in_future: "決済時刻が未来です",
      // #92（保有中の建玉を直接登録する経路）の拒否。プラン経由とは別の RPC なので、
      // 文言も別に持つ — プランの水準ではなく**利用者自身の水準**を断っている。
      pair_invalid: "通貨ペアの書式が不正です（例: USD/JPY）",
      interval_invalid: "対応していない時間足です（15分・1時間・4時間・日足のいずれか）",
      direction_invalid: "売り・買いのどちらかを選んでください",
      stop_loss_must_be_positive: "損切りは 0 より大きい数で入力してください",
      take_profit_1_must_be_positive: "利確 TP1 は 0 より大きい数で入力してください",
      levels_incoherent: "水準の向きが合っていません。買いなら 損切り < 約定 < TP1、売りなら TP1 < 約定 < 損切り です",
      targets_out_of_order: "利確の順番が合っていません（TP2 を飛ばして TP3 だけ、も受け付けません）",
      generic: "登録できませんでした。時間をおいて再試行してください",
    },
    openTitle: "保有中の建玉",
    // #92: アプリのプランから入ったのではない建玉を登録する。プラン経由の
    // エントリー登録とは別の入口・別の RPC で、水準は利用者自身のものを受け取る。
    own: {
      button: "持っている建玉を登録",
      title: "すでに持っている建玉",
      hint: "アプリのプランから入ったものでなくても登録できます。損切りと利確は**あなたが置いたもの**を入れてください。次回の分析から、この水準で「保有中の判断」が出ます。",
      notCounted: "この建玉はアプリの成績には入りません。アプリが出した判断ではないためです。",
      whyLevels: "損切りと利確が必須なのは、これが無いと含み R も損切り接触も計算できず、保有中の判断が何も言えないからです。",
      pair: "通貨ペア",
      interval: "見直す足",
      direction: "売買",
      buy: "買い",
      sell: "売り",
      fillPrice: "約定価格",
      stopLoss: "損切り",
      tp1: "利確 TP1",
      tp2: "利確 TP2（任意）",
      tp3: "利確 TP3（任意）",
      fillTime: "約定時刻（任意）",
      fillTimeHint: "未入力なら登録した時刻を記録します。古い約定でもかまいません",
      submit: "登録する",
      cancel: "やめる",
      registered: "保有中の建玉を登録しました",
    },
    openedAt: "建玉",
    openedAtRegistered: "登録時刻で記録",
    planTimeframe: "分析足",
    // 紐づくプランが無い建玉では「分析足」がプランの足を指さないので、言い方を分ける。
    ownTimeframe: "見直す足",
    // プランに紐づかない建玉（#92）向けの言い換え。水準も根拠も利用者のものなので、
    // 「元のプランの〜」と書くとその行が嘘になる。
    heldSubtitleOwn: "登録済みの建玉を、あなたが登録した水準で評価しています。元になったプランはありません。新規判断とは別です。",
    closeButton: "決済した",
    // 決済を記録したあとの保有中カード。判定はそのまま残すが、「今の保有中の
    // 判断」ではなくなったことを見出しで言う。
    closedChip: (price: string, at: string) => `決済済み ${price}（${at}）`,
    verdictBeforeClose: "決済前の判定",
    closeTitle: "決済を記録",
    closePrice: "決済価格",
    closeTime: "決済時刻（任意）",
    closeTimeHint: "未入力なら記録した時刻を使います",
    closeReason: "理由",
    closeReasons: { manual: "手動", stop: "損切り", target: "利確", other: "その他" },
    closeSubmit: "記録する",
    closing: "記録中…",
    closed: "決済を記録しました",
    cancel: "やめる",
    latestVerdict: "最新の判定",
    verdictAt: (at: string) => `${at} 時点`,
    noVerdictSinceRegistration: "登録後の分析はまだありません（このペアを分析すると判定が出ます）",
    // 登録後に分析は走ったが、この建玉は評価されなかった／建玉を読めなかった。
    // どちらも「分析がまだ無い」ではない。
    verdictNotCovered: "最新の分析は別の建玉（最新の 1 件）を評価しました",
    verdictLookupFailed: "最新の分析は建玉を参照できませんでした",
    noVerdictInRecent: (n: number) => `直近${n}件に判定なし`,
    verdictStale: "以後は未評価",
    otherOpen: (n: number) => `他に ${n} 件の建玉あり（この判定は最新の 1 件のみ）`,
    intervalDiffers: (registered: string, now: string) => `登録時の分析足は ${registered}、今回の分析は ${now}`,
    heldTitle: "保有中の判断",
    heldSubtitle: "登録済みの建玉を、元のプランの根拠と水準で評価しています。新規判断とは別です。",
    verdicts: {
      hold: "継続",
      caution: "警戒",
      exit_condition_met: "撤退条件成立",
      undecidable: "判定できない",
    },
    verdictGloss: {
      hold: "根拠は維持されており、撤退条件は成立していません",
      caution: "根拠が弱まった、または不利な事実があります。撤退条件は成立していません",
      exit_condition_met: "プラン自身の撤退条件に達しています",
      undecidable: "材料が足りない、または元の根拠を評価できません",
    },
    // プランに紐づかない建玉（#92）向け。上の文は「根拠」＝元のプランの根拠を
    // 指しており、プランが無い行では**維持される根拠が存在しない**。
    // 「元になったプランはありません」の 3 行下で「根拠は維持されており」と
    // 書くのは、同じカードの中での自己矛盾である。
    verdictGlossOwn: {
      hold: "あなたが登録した撤退条件は成立していません",
      caution: "不利な事実があります。あなたが登録した撤退条件は成立していません",
      exit_condition_met: "あなたが登録した撤退条件に達しています",
      undecidable: "材料が足りず、判定できません",
    },
    decidedByAnalyst: "AI の判定",
    decidedByServerTouch: (at: string, feed: string, forming: boolean) =>
      `サーバー計測: 損切り水準に接触（${feed}・${at} の足${forming ? "・形成中" : ""}）`,
    decidedByServerTracker: (outcome: string, basis: string, at: string) =>
      `判定システムの結果: ${outcome}（${basis}・${at}）`,
    decidedByIncoherent: (verdict: string, thesis: string) =>
      `AI の答えが矛盾しているため判定できません（AI の答え: ${verdict}／根拠は${thesis}）`,
    analystUnavailable: (reason: string) => `AI の判定は取得できませんでした（${reason}）`,
    failReasons: {
      time_budget: "時間切れ",
      api: "AI 呼び出しに失敗",
      parse: "AI の答えを読めず",
      lookup: "参照を取得できず",
      no_model: "モデル未設定",
      finalise: "判定の組み立てに失敗",
      unknown: "不明",
    },
    suppressed: {
      settled_before_open: (at: string) =>
        `判定システムは損切り（loss）としていますが、その決着（${at}）は建玉より前なので撤退条件には使っていません`,
      // 登録時刻を建玉時刻にしている建玉。決着が登録より前でも、実際の約定が
      // その前か後かは記録が無いので分からない——「約定より前」とは言えない。
      settled_before_registration: (at: string) =>
        `判定システムは損切り（loss）としていますが、その決着（${at}）は登録より前です。実際の約定時刻は記録されていないため、撤退条件には使っていません`,
      registered_after_settlement: "決着後に登録された建玉なので、判定システムの結果は撤退条件に使っていません",
    },
    facts: {
      title: "サーバー計測",
      // 値が付いた時刻を必ず添える。下見（休場中）の回では「現在値」は
      // 金曜の終値であって、いまの値段ではない。
      price: "現在値",
      priceAt: (price: string, at: string) => `${price}（${at}）`,
      open: "含み",
      hypothetical: "プランの価格で入っていた場合（仮定）",
      toStop: "損切りまで",
      toTp1: "TP1まで",
      beyond: "越え済み",
      stopTouch: "損切り接触",
      tp1Touch: "TP1到達",
      touched: (at: string, forming: boolean) => `あり（${at} の足${forming ? "・形成中" : ""}）`,
      notTouched: (asOf: string, n: number) => `なし（${asOf} まで・${n} 本）`,
      notMeasured: {
        no_anchor: "未計測（基準時刻なし）",
        series_starts_after_anchor: "未計測（取得した足が建玉時刻に届かない）",
        no_bars_since_anchor: "未計測（建玉後の足がまだ無い）",
      },
      // 同じ 3 状態を、建玉が無い参照（前回の判断）向けに言い直したもの。
      // 基準は約定ではなく前回の値付け時刻なので、「建玉」と書いたら
      // 存在しなかったポジションの話になる。
      notMeasuredPriced: {
        no_anchor: "未計測（基準時刻なし）",
        series_starts_after_anchor: "未計測（取得した足が前回の価格時刻に届かない）",
        no_bars_since_anchor: "未計測（前回の価格時刻以降の足がまだ無い）",
      },
      midOnly: "仲値のみ。決済側の Bid/Ask では未計測",
      feed: { twelve_data: "仲値・Twelve Data", gmo: "仲値・GMO Coin" },
      feedDiffers: "損切り接触は今回の足で測定しています。元のプランは別の板で価格付けされていました（差は最大 0.15 ATR）",
      tracker: "判定システム",
      trackerBasis: { quotes: "Bid/Ask 判定", mid: "仲値判定", none: "板の記録なし" },
      trackerPending: "未判定",
      // プラン行を引けなかった回。判定システムには聞いていないので「未判定」
      // ではない（聞いた結果まだ決着していない、という意味になる）。
      trackerUnknown: "プラン行を取得できず",
      // 障害ではなく、そもそも決着させるプランが無い（#92）。
      trackerNoPlan: "紐づくプランなし",
      basisNote: "仲値での損切り接触は撤退条件として扱います。仲値で接触なし・TP1 到達は仲値上の事実で、判定システムの Bid/Ask 判定はその横に別に出します。",
    },
    thesis: {
      heldLabel: "元のプランの根拠",
      // 「プランが無い＝判定できない」ではない。根拠はあなたが登録した方向と
      // 水準そのもので、AI はその方向を今の相場が支持しているかを見る。
      noPlan: "元になったプランはありません。あなたが登録した方向・損切り・TP1 を根拠として、今の相場がその方向を支持しているかを判定します",
      previousLabel: "前回の根拠",
      byAnalyst: "AI の見立て",
      status: { intact: "維持", weakened: "弱化", broken: "崩壊", unknown: "不明" },
      unavailable: "取得できず",
    },
    whatChanged: "変わったこと",
    reasons: "理由",
    watch: "見張るもの",
    notAnInstruction: (signal: string) =>
      `下の新規判断（${signal}）は「今から新しく入るか」の判断で、保有中のポジションを決済する指示ではありません。`,
    reversedNote: (held: string, fresh: string) =>
      `新規判断は保有中（${held}）とは反対方向（${fresh}）です。これは上の保有中の評価を変えるものではなく、別の判断です。`,
    stopReached: (basis: string) => `前回のプランの損切り水準には既に達しています（${basis}）`,
    changeTitle: "前回からの変化",
    changeHeader: (prev: string, cur: string) => `前回 ${prev} → 今回 ${cur}`,
    withConfidence: (signal: string, confidence: number | null) =>
      confidence === null ? signal : `${signal} ${confidence}%`,
    kinds: {
      sameTrade: (dir: string) => `AI は今回も ${dir} と判断しています`,
      sameWait: "前回も今回も AI 自身が見送りです",
      reversed: (prev: string, cur: string) => `AI は方向を ${prev} → ${cur} に変えました`,
      tradeToWait: "AI は今回、新規エントリーを見送りました（AI 自身の判断）",
      waitToTrade: (cur: string) => `前回は見送り、今回は ${cur} です`,
      unclear: "前回の提案シグナルが記録されていないため、比較できません",
    },
    refusedNow: (reason: string) => `ただし今回はサーバーが公開を見送りました（${reason}）`,
    refusedThen: (reason: string) => `前回はサーバーが公開を見送っていました（${reason}）`,
    gateRr: (rr: number) => `今回のゲート計測: RR 1:${rr}`,
    gateNone: "今回は新規プランが出ていないため、ゲートの計測はありません",
    previousLevelsRefused: "前回の水準は AI が提案し、サーバーが公開を見送ったものです",
    previousWasWait: "前回は見送り（水準なし）",
    // 水準が読めなかった回。AI 自身の見送りではないので「見送り」とは書かない。
    previousLevelsUnrecorded: "前回の水準は揃って記録されていません",
    noiseNote: "同じ入力でも AI の判定は割れることがあります。見出しは、名前の付いた計測事実が裏付けるときだけ信頼してください。",
  },

  index: {
    emptyLine1: "「分析開始」をクリックすると",
    emptyLine2: "マルチタイムフレームのデータ取得＋AI分析を行います",
    upgradeTitle: "売買サインをメールで受け取る",
    upgradeBody: "Light プラン（月額2,980円）で、インジケーターと、GA型・RSI＋SAR のサインのメール通知が使えます",
    upgradeCta: "アップグレード",
    limitTitle: "本日の分析上限に達しました",
    limitBody: "より多くの分析を行うにはプランをアップグレードしてください",
    disclaimer:
      "本アプリのチャート・売買サイン・メール通知は参考情報であり、投資助言ではありません。FX取引にはリスクが伴い、投資元本を超える損失が発生する可能性があります。取引の最終判断は必ずご自身の責任で行ってください。",
  },

  errors: {
    loginRequired: "ログインが必要です",
    limitReached: "本日の分析上限に達しました",
    limitReachedBody: "プランをアップグレードしてください",
    adminNotDeployed: "Admin Mode未反映",
    adminNotDeployedBody: "analyze Edge Function を再デプロイすると管理者バイパスが有効になります",
    noResult: "分析結果が取得できませんでした。もう一度お試しください。",
    network: "analyze に接続できませんでした。関数のデプロイ状態またはCORS設定を確認してください。",
    generic: "分析処理でエラーが発生しました",
    wallClock: "分析に時間がかかりすぎて中断されました。「経済ニュース・指標も考慮する」をOFFにすると速くなります。",
    server: (status: number) => `サーバーエラー (${status})`,
    render: "表示エラーが発生しました",
    renderBody: "ページを再読み込みして、もう一度お試しください。",
    signIn: "メールアドレスまたはパスワードが正しくありません",
    signInOther: (m: string) => `ログインエラー: ${m}`,
  },

  password: {
    tooShort: (n: number) => `パスワードは${n}文字以上で入力してください`,
    needsBoth: "パスワードには英字と数字を両方含めてください",
    alreadyRegistered: "このメールアドレスは既に登録されています",
    leaked: "このパスワードは過去に漏洩したものとして知られています。別のパスワードを設定してください",
    weak: "パスワードに英字と数字（設定によっては記号）を混ぜてください",
    signUpOther: (m: string) => `登録エラー: ${m}`,
  },

  login: {
    // ソーシャルログイン
    orContinueWith: "または",
    withGoogle: "Google で続ける",
    withApple: "Apple で続ける",
    providerOff: "この方法でのログインは現在ご利用いただけません。メールアドレスとパスワードでお試しください。",
    providerFailed: (detail: string) => `ログインを開始できませんでした: ${detail}`,
    socialNote: "既存のアカウントと同じメールアドレスなら、同じアカウントにログインします。",
    createAccount: "アカウントを作成",
    signInToStart: "ログインして開始",
    email: "メールアドレス",
    password: "パスワード",
    passwordPlaceholder: (n: number) => `${n}文字以上・英字と数字を含む`,
    confirmPassword: "パスワード確認",
    confirmPlaceholder: "もう一度入力",
    submitSignUp: "アカウント作成",
    submitSignIn: "ログイン",
    haveAccount: "既にアカウントをお持ちですか？",
    noAccount: "アカウントをお持ちでないですか？",
    bothRequired: "メールアドレスとパスワードを入力してください",
    mismatch: "パスワードが一致しません",
    created: "アカウントを作成しました。リダイレクトしています...",
    genericError: "エラーが発生しました",
    consentBefore: "アカウント作成により、",
    consentMiddle: "と",
    consentAfter: "に同意したものとみなされます。",
    disclaimer: "本アプリのチャート・売買サイン・メール通知は参考情報であり、投資助言ではありません。",
  },

  settings: {
    title: "設定",
    saved: "設定を保存しました",
    planSection: "プラン情報",
    currentPlan: "現在のプラン",
    adminNote: "管理者アカウントのため、サブスクリプションなしで全機能を無制限にご利用いただけます。",
    nextBilling: "次回更新日",
    cancelDate: "解約予定日",
    cancelPendingUntil: (d: string) => `解約予定（${d} まで利用可能）`,
    cancelDone: "解約手続き済み",
    cancelPlan: "プランを解約する",
    upgrade: "プランをアップグレード",
    pair: "取引通貨ペア",
    cancelTitle: "プランを解約しますか？",
    cancelBody: (plan: string) => `${plan}プランを解約します。期間終了日までは現在のプランを引き続きご利用いただけます。`,
    cancelBody2: "期間終了後は自動的にFreeプランへ切り替わります。",
    cancelConfirm: "解約する",
    cancelFailed: "解約に失敗しました",
    cancelSucceeded: "解約手続きが完了しました",
    cancelUsableUntil: (d: string) => `${d} までご利用いただけます`,
  },

  pricing: {
    back: "ダッシュボードに戻る",
    title: "料金プラン",
    subtitle: "チャートは無料。インジケーターと売買サインのメール通知は Light プランで",
    current: (p: string) => `現在のプラン: ${p}`,
    adminNote: "管理者アカウントのため、お申し込みなしで全機能を無制限にご利用いただけます",
    recommended: "おすすめ",
    inUse: "ご利用中",
    subscribe: "申し込む",
    perMonth: "/月",
    adminToastTitle: "管理者アカウントです",
    adminToastBody: "サブスクリプションなしで全機能をご利用いただけます",
    // #139: the chart for everyone, the emails with Light (Standard and Pro,
    // which sold the analysis, are no longer offered)
    features: {
      free: ["リアルタイムチャート（円の17通貨ペア・ユーロ/ドル・豪ドル/ドル・ドル/カナダドル・金、1分足〜月足の15種類）", "GA型・RSI＋SAR のサインをチャートに表示"],
      // #140: the indicators are Light's
      light: ["無料の内容すべて", "インジケーター（ストキャス・ボリンジャー %b・RCI・SuperTrend・UT Bot・ダウ理論など）", "売買サインのメール通知（GA型・RSI＋SAR、通貨ペアと時間足を選べる）", "通知したサインの成績の記録"],
    },
    freeIncluded: "登録だけで使えます",
  },

  lp: {
    nav: { features: "機能", pricing: "料金", faq: "よくある質問" },
    // The headline wraps a highlighted phrase, so it is stored as the pieces
    // around it rather than as one string containing markup.
    // #139: the analysis came off; the page sells the chart and the emails
    heroBefore: "サインの成績を、",
    heroHighlight: "隠さない",
    heroAfter: "。",
    heroLine2: "リアルタイムチャートと、売買サインのメール通知。",
    subtitleBefore: "チャートに描く売買サインは",
    subtitleCount: "GA型 と RSI＋パラボリックSAR",
    subtitleAfter: "の2種類。確定した足だけで判定し、後から消えたり動いたりしません。過去のチャートでの成績と、通知したサインの実際の成績を、勝てていないものもそのまま表示します。",
    noCard: "アカウント作成は無料。チャートは無料で使えます。インジケーターとメール通知は Light プラン（月額2,980円）",
    painTitle: "こんな悩み、ありませんか？",
    pains: ["複数の指標を見るのが大変", "サインが出たことに気づけない", "サインが当たっているのか、誰も検証しない"],
    featuresTitle: "Sextantでできること",
    features: [
      { title: "リアルタイムチャート", desc: "円の17通貨ペア・ユーロ/ドル・豪ドル/ドル・ドル/カナダドルと金（XAU/USD）を1分足〜月足の15種類で。価格は数秒ごとに動きます。Light プランでは、ストキャス・ボリンジャー %b・RCI・SuperTrend・UT Bot・ダウ理論などのインジケーターを切り替えて表示できます" },
      { title: "売買サインのメール通知", desc: "選んだ通貨ペア・時間足で GA型 か RSI＋SAR のサインが確定足で出たら、数分でメールが届きます（Light プラン）" },
      { title: "成績を隠さない", desc: "通知したサインが損切りと利確のどちらに先に届いたかを自動で記録し、過去のチャートでの検証結果と並べて表示します。勝てていない数字もそのまま出します" },
    ],
    stepsTitle: "3ステップで使える",
    steps: [
      { title: "アカウント作成", sub: "30秒で完了" },
      { title: "チャートを開く", sub: "無料で使えます" },
      { title: "インジケーターとメール通知", sub: "Light プラン 月額2,980円" },
    ],
    pricingTitle: "シンプルな料金プラン",
    pricingDetails: "料金詳細を見る",
    choosePlan: "このプランで始める",
    honestTitle: "勝率をうたわない理由",
    honestBody: "MACD の逆張り（5ペアで測定）は、損切りをしない決まりで、損益ゼロに必要な勝率がないため、勝率では比べません。測ったのは15分足と1時間足で、5ペアのメールは1時間足で判定します。ただし、測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。それ以外のアプリのサインは、過去のチャート（11通貨ペア・スプレッド込み）での検証で、どれも損益ゼロに必要な勝率に届いていません。MACD の逆張りは、損切りをしないので、含み損のまま残る取引が出ることがあり、合図なしで入った時より良いとは示せていません。15分足では、合図なしで入った時より、1回あたりの平均が低くありました。15分足では、同じ合図で逆向きに入った時より、1回あたりの平均が低くありました。5ペアのうち、1回あたりの平均がマイナスのペアがありました。測った期間の終わりに、含み損のまま残っていた取引がありました。サインは注文の指示ではなく、判断の材料です。通知したサインの実際の成績は、成績を記録している決まりについて、件数とともにアプリ内にそのまま表示します。MACD の逆張りの成績は、記録も表示もしていません。",
    faqTitle: "よくある質問",
    faqs: [
      { q: "Sextantとは何ですか？", a: "FXのリアルタイムチャートと、売買サインのメール通知のサービスです。GA型と RSI＋パラボリックSAR の2種類のサインを確定した足で判定し、チャートに描きます。" },
      { q: "他のツールと何が違いますか？", a: "サインの成績を隠さない点です。過去のチャートでの検証結果と、成績を記録している決まりについては、通知したサインが実際に損切りと利確のどちらに先に届いたかを、勝てていない場合もそのまま表示します。MACD の逆張りは、利確と損切りの値段を書かない決まりで、その成績は記録も表示もしていません。MACD の逆張りのほかの売買のサインは、確定した足で判定し、後から消えたり動いたりしません。MACD の逆張り（ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル・金の1時間足と、株の1時間足）は、2026年12月20日 21:00〈UTC〉（日本時間 12月21日 6:00）に始まる足から、足の確定を待たず、足の途中で青い線が枠の端に届いた時点でメールを送ります（この形は測っていません）。足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。" },
      { q: "勝率はどのくらいですか？", a: "MACD の逆張りは、損切りをしない決まりで、損益ゼロに必要な勝率というものがないため、勝率では比べません。それ以外の、過去のチャート（スプレッド込み）で測ったサインは、どれも損益ゼロに必要な勝率に届いていません。数字はアプリ内の説明に載せています。MACD の逆張りは、5ペアを15分足と1時間足で測った数字が設定の注にあります。5ペアのメールは1時間足で判定しますが、測ったのは前の決まりで、今のメールの決まりは、まだ測っていません。損切りをしないので、含み損のまま残る取引が出ることがあり、合図なしで入った時より良いとは示せていません。15分足では、合図なしで入った時より、1回あたりの平均が低くありました。15分足では、同じ合図で逆向きに入った時より、1回あたりの平均が低くありました。5ペアのうち、1回あたりの平均がマイナスのペアがありました。測った期間の終わりに、含み損のまま残っていた取引がありました。損切りをしないのはこの決まりの作りで、損切りをしないことを勧めるものではありません。金・株と、流動性狩り＋EMAクロスは、まだ測っていません。勝てる根拠として使わないでください。" },
      { q: "投資助言サービスですか？", a: "いいえ。本サービスはチャートと売買サインの情報提供であり、投資助言・代理業には該当しません。売買の最終判断とその結果はお客様ご自身に帰属します。" },
      { q: "どの通貨ペアに対応していますか？", a: "円の通貨ペア17銘柄（USD/JPY・EUR/JPY・GBP/JPY・AUD/JPY など）とユーロ/ドル（EUR/USD）・豪ドル/ドル（AUD/USD）・ドル/カナダドル（USD/CAD）、金（XAU/USD）です。メール通知は、Q-Trend・ULTRA のサインをこの全銘柄の5分足〜日足から（GMOコインにない銘柄は1時間足〜日足。金は15分足も）、GA型・RSI＋SAR のサインを USD/JPY・EUR/USD・EUR/JPY・GBP/JPY・AUD/USD・AUD/JPY の15分足・1時間足・4時間足・日足から、MACD の逆張りのサインをドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドル・金の1時間足から選べます。" },
      { q: "無料で使えますか？", a: "はい。アカウントを作成すれば、リアルタイムチャートと売買サインの表示は無料で使えます。インジケーターと売買サインのメール通知は Light プラン（月額2,980円）でご利用いただけます。" },
      { q: "メールはいつ届きますか？", a: "足が確定した後の読み込みで判定して送ります（MACD の逆張りは別です。2026年12月20日 21:00〈UTC〉〈日本時間 12月21日 6:00〉に始まる足から、足の確定を待たず、足の途中で青い線が枠の端に届いた時点で送ります。この形は測っていません。ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は毎分の読み込みで、金の1時間足はサーバーが毎分記録している Swissquote の値段で、株の1時間足は取引時間の間の毎分の読み込みで見ます。読み込みと読み込みの間に届いて、そのまま足が確定した時は、確定の後の読み込み〈5ペアは確定の直後・3分後・5分後、金は確定の1分後から30分後まで、株は確定の後の読み込み〉で送ります。日本株は Yahoo の値段が約15分遅れて届くため、値段が動いてから15分ほど後です〈2026-11-06 に、1時間足の読み込みで測りました〉。MACD の逆張りが実際に何分で届くかは測っていません）。RSI＋SAR・GA型の15分足・1時間足で日本時間 2:00〜8:59 に確定したサインは、過去の検証で損失が大きかったためメールしません（アプリの履歴には残ります）。Q-Trend・ULTRA・MACD の逆張り・流動性狩り＋EMAクロスは、この時間もメールします。" },
      { q: "どのようなテクニカル指標を使用していますか？", a: "売買サインは2種類です。GA型（包み足・実体が大きい・RSI(14)・5本前との比較）と、RSI(9) とパラボリックSAR(0.02, 0.2)（RSI が25または75から戻り、SAR が同じ側）。損切りと利確の幅には ATR(14) を使います。Light プランでは、チャートにほかに、ストキャス・ボリンジャー %b・RCI・SuperTrend・UT Bot・ダウ理論などを表示できます（表示のみで、サインには使っていません）。" },
      { q: "解約はいつでもできますか？", a: "はい、マイページからいつでも解約可能です。解約後も契約期間終了まではご利用いただけます。" },
    ],
    ctaTitle: "今すぐ始めましょう",
    ctaBody: "アカウント作成は30秒で完了します",
    shareTitle: "Sextantを広める",
    shareBody: "このツールを友人やフォロワーにシェアして、賢いトレードを広めましょう",
    shareText: "サインの成績を隠さないFXチャートを見つけました。リアルタイムチャートは無料、売買サインのメール通知つき。 #FX #トレード",
    aria: { nav: "メインナビゲーション", hero: "ヒーロー", pain: "ユーザーの悩み", features: "機能紹介", steps: "利用ステップ", pricing: "料金プラン", honest: "勝率をうたわない理由", faq: "よくある質問", cta: "登録CTA", share: "SNSシェア", footerNav: "フッターナビゲーション" },
  },
  landing: {
    login: "ログイン",
    startFree: "始める",
    terms: "利用規約",
    privacy: "プライバシーポリシー",
    tokushoho: "特定商取引法に基づく表記",
    contact: "お問い合わせ",
    footerNote: "本サービスは投資助言ではありません。FX取引にはリスクが伴います。",
    // Share strings for the landing page's own SNS buttons. They lived under
    // `blog` until the blog was removed; the buttons are the landing page's,
    // so the keys moved here rather than being deleted with it.
    share: {
      shareX: "Xでシェア",
      shareLine: "LINEで共有",
      copyLink: "リンクをコピー",
      copied: "コピー済み",
      copiedToast: "リンクをコピーしました",
      copyFailed: "コピーに失敗しました",
    },
  },

  contact: {
    title: "お問い合わせ",
    intro: "ご質問、ご要望、不具合の報告などがございましたら、以下のフォームよりお気軽にお問い合わせください。3営業日以内にご返信いたします。",
    mail: "メール: support@fx-tactical-analyzer.com",
    name: "お名前",
    namePlaceholder: "山田 太郎",
    email: "メールアドレス",
    subject: "件名",
    subjectPlaceholder: "お問い合わせ内容の件名",
    message: "お問い合わせ内容",
    messagePlaceholder: "お問い合わせ内容を入力してください",
    send: "送信する",
    sending: "送信中...",
    sentTitle: "送信完了",
    sentBody: "お問い合わせを受け付けました。3営業日以内にご返信いたします。",
  },

  // #105: email alerts for the RSI + Parabolic SAR signal
  alerts: {
    title: "メール通知（売買サイン）",
    intro: (email: string) =>
      `チェックしたチャートで、下で選んだ種類（RSI＋SAR・GA型・Q-Trend・ULTRA・MACD の逆張り・流動性狩り＋EMAクロス）の買い（BUY）・売り（SELL）のサインが出たら、${email} にメールでお知らせします。足が確定した後の読み込みで判定して送ります（MACD の逆張りは別です。2026年12月20日 21:00〈UTC〉〈日本時間 12月21日 6:00〉に始まる足から、足の確定を待たず、足の途中で青い線が端の100%に届いた時点で送ります。この形は測っていません。ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は毎分の読み込みで、金の1時間足はサーバーが毎分記録している Swissquote の値段で見ます。読み込みと読み込みの間に届いて、そのまま足が確定した時は、確定の後の読み込み〈5ペアは確定の直後・3分後・5分後、金は確定の1分後から30分後まで〉で送ります。実際に何分で届くかは測っていません）。`,
    introNoEmail:
      "チェックしたチャートで、下で選んだ種類（RSI＋SAR・GA型・Q-Trend・ULTRA・MACD の逆張り・流動性狩り＋EMAクロス）の買い（BUY）・売り（SELL）のサインが出たら、ログイン中のメールアドレスにお知らせします。",
    proOnly: "メール通知は Light プラン（月額2,980円）の機能です。",
    notConfigured: "メールの送信設定がまだ済んでいません。サインは下の履歴に記録されますが、今はメールが届きません。",
    loading: "読み込み中…",
    loadFailed: "通知の設定を読み込めませんでした",
    saveFailed: "保存できませんでした",
    pairHeader: "通貨ペア",
    intervals: { "1min": "1分", "5min": "5分", "15min": "15分", "30min": "30分", "1h": "1時間", "4h": "4時間", "1day": "日足" } as Record<string, string>,
    // #112: どちらのルールの通知か。#155: Q-Trend と ULTRA も。#291: 動画のやり方（金の1分足）も
    ruleTabs: { rsi_sar: "RSI＋SAR", gainz: "GA型", qtrend: "Q-Trend", ultra: "ULTRA", macdx: "MACD の逆張り", sweepx: "流動性狩り＋EMAクロス", amdpo3: "AMD Po3", emarm: "EMAクロス＋リターンムーブ", stockmacd: "株の MACD", spike: "急騰・急落" } as Record<string, string>,
    ruleTabsLabel: "通知するサインの種類",
    gainzIntro:
      "GA型は GainzAlgo V2 Alpha 型のサインです（包み足・実体が大きい・RSI 40・5本前との比較、損切り ATR×1・利確はその2倍）。GainzAlgo Suite の画面の設定に合わせた再現を、#132 で過去のチャートで勝率が最も高かった数字（実体7割・RSI 40・5本前）に変えたもので、中身は公開されていないため同じサインになるとは限りません。",
    gainzNotes: [
      "過去の検証（2025-07〜2026-09・11通貨ペア・スプレッド込み、#132 の設定）では勝率 30.1%、1回あたり平均 −0.093R で、損益ゼロに必要な勝率（33.3%）に届いていません。ランダムに入った場合との差は誤差の範囲でした。",
      "15分足で1ペアあたり2〜3日に1回ほど出ます（#132 の設定で、以前の約6分の1）。",
      "15分足・1時間足で日本時間 2:00〜8:59 に確定したサインはメールしません（履歴には残ります）。",
    ],
    ruleTag: { rsi_sar: "", gainz: "（GA型）", qtrend: "（Q-Trend）", ultra: "（ULTRA）", macdx: "（MACD の流れ）", sweepx: "（流動性狩り＋EMAクロス）", amdpo3: "（AMD Po3）", emarm: "（EMAクロス＋リターンムーブ）", stockmacd: "（株の MACD）", spike: "（急騰・急落）" } as Record<string, string>,
    // #397: 「MACD の流れ」の前のメール（95%の決まりなど）の行
    ruleTagEarlier: { macdx: "（MACD・前の決まり）", stockmacd: "（株の MACD・前の決まり）" } as Record<string, string>,
    // #155
    strongTag: "・STRONG",
    indicatorIntro: {
      qtrend: "Q-Trend（tarasenko_ の公開コードを移植、設定 200・14・1）の BUY・SELL・STRONG のサインです。リアルタイムチャートに出る印と同じものが届きます。",
      ultra: "ULTRA（F-INVEST の動画の設定と印から作ったもの）の Buy ☆・Sell ☆ のサインです。リアルタイムチャートに出る印と同じもので、メールに損切り（FX は13pips、金は13ドル）と利確1〜3（FX は 4・10・16pips、金は 4・10・16ドル）の目安が入ります。",
      // v55 (signal-alerts v55, the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。
      // 足確定してからじゃなくて、すべてそれに変えて。」, not measured first, as CLAUDE.md says): sent during the bar, the
      // moment the blue line is seen at the pane's edge (100%), from the bars that open at 2026-12-20 21:00 UTC
      // (FADE_TOUCH_FROM_MS), the bar before having closed not at that edge; the price in the price when seen
      macdx: "MACD(12・26・9)の青い線を使った、逆張りのサインです。足の途中で、青い線が、新しい120本の MACD の枠の上の端（青い線・オレンジの線・棒のうち一番高い所）の100%（0の線から測って）に届き、一つ前の足の終わり（確定）では100%に届いていなかった時は売り（SELL）、下の端（一番低い所）の100%に届き、一つ前の足の終わりでは100%に届いていなかった時は買い（BUY）です（上の端で売り、下の端で買いの、逆張りの向きです）。足の確定を待たず、届いたのを見た時点で送ります（2026年12月20日 21:00〈UTC〉、日本時間 12月21日 6:00 に始まる足から。それより前に始まった足は、足の確定で判定していました）。足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。メールは1つの足で1通だけで、入りの値段（見た時の値段。5ペアは、売りはその時の売値、買いは買値。金はその時の値段。確定の後の読み込みで送る時は、その足の終値〈5ペアは売値・買値の終値〉）を書きます。一つ前の足が100%以上で確定した足では、メールは送りません。一つ前の足が100%より下で確定していれば、その足でまた100%に届いた時に、次のメールを送ります。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足だけです（時間足は、オーナーが選びました）。この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定を待たず足の途中で届いた時点で送ること・時間足・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、1時間足の新しい120本（120本 × 1時間 = 120時間）で、アプリの1時間足のチャートの枠と同じです。チャートには印を出しません。5ペアを15分足と1時間足で測った数字が下の注にありますが、前の96%の決まり（足の確定で判定）のもので、今の決まり（100%・足の途中で届いた時点で送る）は、どのペア・時間足でも測っていません。金では測っていません。",
      // #291
      // #385
      amdpo3: "AMD Po3 with Live Edge Stats（WillyAlgoTrader が TradingView に公開したコードを移植、設定は既定のまま）の D ▲（買い）・D ▼（売り）です。値幅が縮んだ範囲の上か下を一度抜けて、6本以内に終値が範囲の中へ戻った足（仕掛けの確定）で、その足の終値から元のインジケーターの基準の売買が始まる時に送ります（元の DIST の通知と同じ時）。チャートの「AMD Po3」に出る D と同じもので、メールに元の損切り（抜けた先端から ATR14 の0.4倍外）と目標（抜けた幅の1.5倍の延長）、R:R が入ります。この決まりの勝率と1回あたりの損益は、まだ測っていません。",
      // #387
      emarm: "Instagram の動画（GBP/JPY の15分足のスキャルピング）のやり方を、このアプリで決まりにしたサインです（EMAクロス＋リターンムーブ）。EMA20 が EMA200 を上に抜けたあと、ローソク足が EMA200 に触れ、そのあとの山で引いた水平線と斜めの線を終値で上に抜け、抜けた足の3本目からの水平線へのリターンムーブのあと、その足の実体を終値で上に抜けた足で買い（売りはその裏返し）です。ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の15分足だけです。チャートの「EMAクロス＋リターンムーブ」に出る印と同じもので、メールに損切り（斜めの線を抜けた足からの最安値・最高値）と利確1（直近高値・安値）・利確2（1波の値幅分）の目安が入ります。5ペアの15分足の過去52週で測ると、エントリーは22回、損切りと利確1で11勝11敗（勝率50.0%）、1回あたり +0.7 pips（スプレッドは引いていません）でした。金は測っていません。",
      // #395
      spike: "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金（XAU/USD）の1時間足が急に動いた時に送ります。1時間足の高値が始値から、ふだんの1時間の値幅（その足の前の確定足120本の「高値 − 安値」の平均）の3倍以上上がったら急騰、安値が3倍以上下がったら急落です。足の途中でも、届いたその分に送ります（1本の足、1つの向きにつき1通）。売買の合図ではありません。チャートの「急騰・急落（1時間足）」も同じ決まりで印を付けます（チャートの足は作り方が少し違うため、境目の足では食い違うことがあります。金の作られている途中の足は、画面が最初に受け取った値段から始まるため、確定するまでは印がメールと違うことがあります）。",
      // #391 (signal-alerts v53, the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured
      // first: every share on its 1-hour chart, v40's words for it; signal-alerts v55, the owner, 2026-12-17: 「メールの判断、
      // 足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」, not measured first: sent
      // during the 1-hour bar the moment the line is seen at the edge, from the bars of 21 December 2026, local date
      // (FADE_TOUCH_FROM_MS 2026-12-20 21:00 UTC is in the weekend, after New York's 18 December close and before Tokyo's
      // 21 December open), priced at Yahoo's price then)
      stockmacd: "米国株と日本株の1時間足で（どの銘柄も1時間足です。時間足は、オーナーが選びました）、FX と同じ「MACD の逆張り」のメールを送ります（1つの足で1通だけ）。1時間足の途中で、MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%に届き、一つ前の足の終わり（確定）では100%に届いていなかった時は売り（株の売りは空売りです）、下の端の100%に届き、一つ前の足の終わりでは100%に届いていなかった時は買いです（逆張りの向きです）。足の確定を待たず、届いたのを見た時点で送ります（日本株・米国株とも、2026年12月21日〈現地の日付〉の取引の足から。それより前の足は、足の確定で判定していました。日本株は Yahoo の値段が約15分遅れて届くため、そのぶん遅れます）。入りの値段は、見た時の Yahoo の値段です（確定の後の読み込みで送る時は、その足の終値）。一つ前の足が100%以上で確定した足では、メールは送りません。同じ株・同じ向きに前の合図があっても、次の合図は送ります。利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。株では測っていません（足の途中で届いた時点で送ることも、すべての株を1時間足で判定することも、測っていません）。",
      sweepx: "Instagram の金のトレーダーの動画のやり方を、このアプリで決まりにしたサインです（流動性狩り → EMAクロス）。一つ前の波の安値を一度割ったあと EMA20 が EMA80 を上に抜けたら買い、前の高値を一度抜いたあと EMA20 が EMA80 を下に抜けたら売りです。金の1分足だけです。移動平均線チャートに出る印と同じもので、メールに損切り（直近5本の安値・高値より0.1ドル外）と利確1・2（1.5ドル・2.0ドル）の目安が入ります。この決まりの勝率と1回あたりの損益は、まだ測っていません。",
    } as Record<string, string>,
    // #275: shown instead of the table when the server sends no charts for the rule
    macdxUnavailable: "この通知は、まだ使えません（更新の途中のことがあります）。少し待ってから、開き直してください。",
    // #275: the MACD peak-and-valley rule's notes (its own charts: GMO's currency pairs;
    // #324: on 1 hour, the owner's levels, from signal-alerts v25; #339: each pair's own level, v26;
    // #345: and gold's, v27; #353: from v28 the blue line at 90% of the top or bottom of the newest 120 bars' MACD pane,
    // docs §8.119; #362: 95% from v30, docs §8.122; #384: on 15 minutes from v31, docs §8.127; #386: on 1 hour again from v33,
    // docs §8.129; the MACD fade on 1-hour closes from signal-alerts v40, research/macdfade1h-prod-spec.md section 5; from
    // v41 on each pair's own chart (USD/JPY and AUD/USD on 15-minute closes; EUR/JPY, AUD/JPY, EUR/USD and gold on 1-hour
    // closes), research/macdfade15min-prod-spec.md section 5: its items stay, are rewritten or are added as section 5
    // lists; the two measured paragraphs, [7] (the 15-minute run) and [8] (the 1-hour run), are
    // supabase/functions/_shared/macd-fade-measured.ts's FADE_MEASURED_NOTES["15min"].ja and FADE_MEASURED_NOTES["1h"].ja
    // written out, pinned to them by src/test/signal-alert-settings.test.tsx; from signal-alerts v43 the five pairs on
    // 5-minute closes and gold on 1-hour closes (the owner, 2026-11-26 and 2026-11-27): [0], [11] and [12] rewritten
    // for it, [7] and [8] with v43's 〔mailedOn〕 (nothing measured on 5-minute bars), the others as they were; from
    // signal-alerts v48 gold on 30-minute closes, Twelve Data's own series (the owner, 2026-12-02, not measured first):
    // [0], [1], [2] and [11] rewritten for it; from signal-alerts v50 gold on 1-hour closes again (the owner,
    // 2026-12-07, not measured first): [1], [2], [11] and [13] v47's words again (at v49's 100%), [0] saying when;
    // from signal-alerts v51 the five pairs on 1-hour closes too, read right after the close and 3 and 5 minutes after
    // (the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」, not measured first): [0], [11] and [12]
    // rewritten for it (v42's words for the pairs then on 1-hour bars; [0] saying when), [7] and [8] with v51's
    // 〔mailedOn〕 (all five on 1-hour bars), the others as they were; from signal-alerts v52 gold on 15-minute closes
    // too, its 1-hour kept (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first): [0], [1], [2],
    // [11] and [13] rewritten for both charts ([13] with v31's 15-minute facts again, docs §8.127; [0] saying when, the
    // 15-minute window 1 to 15 minutes after the close, twelveCloseDue), and a sentence added to [10] (two mails can come
    // at the full hour), the others as they were; from signal-alerts v53 gold on 1-hour closes only again, its
    // 15-minute chart cancelled (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first, as
    // CLAUDE.md says for a change of the emails' timeframe): [1], [2], [10], [11] and [13] v51's words again, [0] v51's
    // with a sentence added (gold judged on 15-minute bars too from 10 to 11 December 2026 UTC, dropped), the others as
    // they were; from signal-alerts v54 gold on 30-minute closes only again, Twelve Data's own series, its 1-hour emails
    // stopped (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first, as CLAUDE.md says for a change
    // of the emails' timeframe): [1], [2] and [13] v49's words again (v48's 30-minute facts at v49's 100%; the app's
    // 30-minute gold chart still made of Twelve Data's 15-minute bars, two to a bar, live-chart TWELVE_BUILT, read on
    // 2026-12-11), [0] v53's for the five pairs and v49's for gold, its 1-hour sentence of 7 December put in the past
    // (to 11 December) and a sentence added (gold on 30-minute bars again from 11 December 2026 UTC), [11] the
    // timeframes and each one's pane (v52's way of writing two), the others as they were; from signal-alerts v55 the
    // email sent DURING the bar, the moment the blue line is seen at the pane's edge (100%: the bar's high so far for
    // the top, its low so far for the bottom), the bar before having closed not at it, without waiting for the close
    // (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。足確定してからじゃ
    // なくて、すべてそれに変えて。」, not measured first, as CLAUDE.md says; _shared/macd-fade-touch.ts, bars that open at
    // or after FADE_TOUCH_FROM_MS, 2026-12-20 21:00 UTC): [0] the reads (every minute; the reads after the close for a
    // touch between two reads) and a sentence added (from the bars that open at 21:00 UTC on 20 December 2026), [1] and
    // [2] gold's closed bars (Twelve Data, the state) and its forming bar (the minutes recorded from Swissquote), [3] the
    // rule (the high or low so far, both sides at once no mail, the re-arm by the bar before's close, the price when
    // seen), [5] the forming bar in the email's pane at its high or low so far, [11] the owner's choices, [12] the
    // weekend (the last bar before it judged while it forms, the week's first pair bar only after its close: counted
    // from the code), [13] gold's bars with no Swissquote minutes judged after their close; [7] and [8] are
    // FADE_MEASURED_NOTES as before, the others as they were); and, before v55's release, gold on 1-hour closes again
    // (the owner, 2026-12-17: 「金は1時間足で判断して」, not measured first, as CLAUDE.md says; indicators.ts
    // MACDH_INTERVAL_OF): [0] gold's forming 1-hour bar, its 30-minute sentence of 11 December put in the past (to 18
    // December, the week's last bars before the switch) and a sentence added (gold on 1-hour bars again from the bars
    // that open at 21:00 UTC on 20 December 2026), [1] gold's 1-hour bars (Twelve Data's, as the app's 1-hour chart's; the window 30 minutes; the state
    // fallback's one look at the stored bars past it), [11] the timeframes (1-hour for the five pairs and gold), [13]
    // v53's words on the stored 1-hour bars; [12] the five pairs' first bar of the week judged while it forms (index.ts
    // fadeStateMade, the state fallback); [7] and [8] FADE_MEASURED_NOTES again, word for word, their last sentence
    // saying the earlier rule, judged at the close, judged no weekend-pause bar in any pair's email
    macdxNotes: [
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金は、1時間足だけで判定します（オーナーが選んだ5ペアと、あとから足した金。どの時間足で判定するかも、オーナーが選びました）。足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（この形は測っていません）。5ペアは毎分、GMO の1時間足の最新のファイル（売値と買値）を読んで、作られている途中の足を見ます。金は毎分、サーバーが Swissquote の金の価格から記録している1分足で、作られている途中の1時間足を見ます。読み込みと読み込みの間に届いて、そのまま足が確定した時は、確定の後の読み込み（5ペアは確定の直後・3分後・5分後〈毎時0分・3分・5分〉、金は確定の1分後から30分後まで）で、確定した足の高値・安値で見て送ります（実際に何分で届くかは測っていません）。届いた時の値段は、メールに書いた値段と違うことがあります（その差は測っていません）。5ペアを5分足に移す前は、ドル/円・豪ドル/ドルは15分足（2026年11月18日から2026年11月20日〈UTC〉までは1時間足）で、ユーロ/円・豪ドル/円・ユーロ/ドルは1時間足で、メールを判定していました。ユーロ/円は、2026年11月30日〈UTC〉から12月8日〈UTC〉まで15分足で判定していました（それまでは5分足でした）。金は、2026年12月2日〈UTC〉から12月7日〈UTC〉まで30分足で判定していました（それまでは1時間足でした）。2026年12月6日〈UTC〉に、メールの判断を96%から100%（青い線が枠の端そのものになった足）に変えました（100%の決まりは測っていません）。金は、2026年12月7日〈UTC〉から12月11日〈UTC〉まで、また1時間足で判定していました（1時間足に戻した後の100%の決まりも測っていません）。5ペアは、2026年12月8日〈UTC〉から1時間足で判定しています（ドル/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルは、それまで5分足でした。1時間足に変えた後の100%の決まりも測っていません）。金は、2026年12月10日〈UTC〉から12月11日〈UTC〉まで、1時間足に加えて15分足でも判定していました（15分足はやめました。15分足の100%の決まりは測っていません）。金は、2026年12月11日〈UTC〉から12月18日〈UTC〉まで、また30分足で判定していました（その間、1時間足のメールはやめていました。30分足に変えた後の100%の決まりも測っていません）。2026年12月20日 21:00〈UTC〉（日本時間 12月21日 6:00）に始まる足から、5ペアも金も、足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（それより前に始まった足は、足の確定で判定していました。この形は測っていません）。金は、この時から、また1時間足で判定します（30分足のメールはやめました。オーナーが 2026-12-17 に決めました。1時間足に戻した後のこの決まりも測っていません）。",
      "金の足は Twelve Data のものです（GMOコインに金がないため。Twelve Data の1日の読み込み回数は、チャートや金のほかの通知と分け合っています。1日の上限に達した日は、足を読めずに、金のメールが出ないことがあります）。足は小数2桁に丸めた値で、MACD もその値で計算します。金の1時間足は、Twelve Data の1時間足で、アプリの金の1時間足のチャートと同じ足です。MACD の計算に使う確定した足は、確定の1分後から読みます。足は、すでに保存されている足（チャートや、サーバーの前回までの確認が読んで保存したもの）にその足があればそれを使い、なければ Twelve Data から読みます。読めたのに足がまだ無い時は、確定の約4分後にもう1回だけ読み、それでも無ければ、その足の確定の後の判定はしません。読み込みそのものが失敗した時は、確定から30分まで、1〜3分おきに読み直します。確定した足が読めるまでは、次の足（作られている途中の足）は判定しません（読めた後は、その足の始まりからの高値・安値で見るので、その間に届いた動きも見ます）。確定から30分までに確定した足が読めなかった時は、その足の確定の後の判定はしません。次の足は、確定から31分・41分・51分に、保存されている足（チャートが Twelve Data から読んで保存したものなど）を見て、確定したばかりの足までそろっていれば、そこから判定します（そろっていなければ、その時は判定せず、次の時刻にまた見ます。51分でもそろっていなければ、その足は足の途中では判定しません。データベースから読む量を抑えるため、見る時刻を決めています）。作られている途中の足は、サーバーが Swissquote の金の価格を毎分記録した1分足（中値）から作ります（Twelve Data の読み込みは増えません）。読み込みと読み込みの間に届いて、そのまま確定した足は、確定の後に Twelve Data の足の高値・安値で見て送ります（確定から30分を過ぎた足では、しません）。",
      "金の確定した足を、確定の直後（数秒後〜1分後）に読んだ足が、あとで読み直した足と同じかは、まだ確かめていません。作られている途中の足（Swissquote の価格から作った足）の高値・安値と値段が、確定した Twelve Data の足とどのくらい違うかも、確かめていません（毎分の記録は約3秒ごとの価格からなので、ヒゲの先が欠けることがあります）。1分足の記録が遅れた・止まった時は、記録のある分までで判定し、入りの値段はその最後の分の終値です（その時に、記録がどのくらい新しいかは確かめていません）。足の途中で届いてから何秒後に送るかは、本番でまだ見ていません。",
      "足の途中で、青い線（MACD）が、その足までの新しい120本の MACD の枠の上の端の100%に届き、一つ前の足の終わり（確定）では100%に届いていなかった時は売り、枠の下の端の100%に届き、一つ前の足の終わりでは100%に届いていなかった時は買いです（どちらも0の線から測ります。上の端で売り、下の端で買いの、逆張りの向きです）。届いたかは、その足のそれまでの高値（下の端は、それまでの安値）をその足の終値とした時の青い線で見ます（値段が高いほど青い線も高くなるので、その足のそれまでのどこかの値段で届いたかどうかと同じです）。その時までの高値と安値で、上と下の両方に同時に届いていた時（値幅がとても大きい足）は、送りません。先に片方に届いて送った後に、もう片方にも届いた時は、2通目は送りません（先のメールはそのままです）。枠の上の端は、その120本の青い線・オレンジの線（シグナル）・棒（ヒストグラム）のうち一番高い値で、どれも0より上に無い時は0です。下の端は一番低い値で、どれも0より下に無い時は0です（チャートの MACD の枠と同じ決め方です）。端がオレンジの線や棒で決まっている時は、青い線がその100%まで行かないと出ません。100%の所に届いたかは、青い線だけで見ます（オレンジの線と棒は、端を決めるのにだけ使います）。MACD は、判定する足の前の確定した599本と、その足（作られている途中なら、それまでの高値か安値）の600本から計算し、一つ前の足の終わりも、同じ600本の中で見ます。オレンジの線とのクロスは待ちません。メールは1つの足で1通だけです（上と下のどちらか1つだけ）。一つ前の足が100%以上で確定した足では、メールは送りません。一つ前の足が100%より下で確定していれば、その足でまた100%に届いた時に、次のメールを送ります（足の途中で届いて、100%より下で確定した足の次の足も、また送ることがあります）。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。入りの値段は、見た時の値段で、5ペアは、売りはその時の売値、買いは買値（GMO の1時間足の最新のファイルの、その足の値。数秒古いことがあります）、金は Swissquote の価格から記録した最新の1分足の終値です（金には売値・買値の別はありません）。確定の後の読み込みで送る時は、5ペアはその足の終値の売値・買値、金はその足（Twelve Data）の終値です。ほかのペアは選べません。",
      "チャートを拡大・縮小すると MACD の枠の高さは変わりますが、メールはいつも新しい120本で決めます。チャートの MACD は、チャートが読んだ足から計算するので、メールの600本で出した値とわずかに違うことがあります。",
      "チャートは、MACD の枠を描く時に、上と下に枠の高さの8%ずつ余白を足しますが、メールの枠の端には、この余白を入れていません。そのため、画面で青い線が、描かれた枠の端から見て、メールの100%の所より内側に見えることがあります。また、チャートは作っている途中の足（まだ確定していない足）を、その時の値段で枠に入れます。メールは、作っている途中の足を、それまでの高値（下の端は、それまでの安値）で枠に入れて決めます。そのため、画面で青い線が端に見えない時にも、メールが届くことがあります。",
      "青い線と100%の所は、丸めない値で比べます。チャートは MACD を丸めて見せる（円のペアは小数3桁、金は小数2桁）ので、100%の所のすぐ手前は、画面では届いて見えても出ないことがあります。",
      "測った数字（5ペア、2024年1月1日 0:00（UTC）以後、2026年11月10日 21:00（UTC）より前に確定した15分足、スプレッド込み、docs §8.156）。この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、足の確定を待たずに、足の途中で青い線が端の100%に届いた時点で送っています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを15分足で測ったもので、1時間足で測ったものではありません。足の途中で100%に届いた時点で送る決まりは、まだ測っていません。過去の GMO の足を読み直して測ったもので、メールの読み込みが失敗した時などは入っていません（その回数は測っていません）。前の96%の決まりで足の終値で入り、+10 pips で利確・損切りなしで持ったとして測りました（オーナーの持ち方です。メールには利確の値段を書いていません）: 合図は6,006回、うち5,926回が+10 pips に届きました。80回は2026年11月10日 21:00（UTC）の時点でまだ届いておらず、その含み損益は合わせて-44,784.5 pips（マイナスが損）、いちばん悪いもので-1,913.4 pips、いちばん長いもので約666日持ったままでした（その後は追っていません）。1回あたり平均+2.41 pips（届いていないものは、その時の含み損益で数えました）。途中の含み損は中央値11.9 pips、最大2,975.8 pips。+10 pips に届くまでの時間は中央値約2時間、10回に1回は約4日より長く、いちばん長いもので約545日でした。足の終値で入るので指値ではなく、入らなかった注文はありません（週末の止まっている時間に確定した足のもの〈下〉を除き、この決まりの合図は、そのペアのメールをこの時間足で判定するかどうかに関わらず、すべて入ったとして数えました）。損切りをしないので、+10 pips に届く割合は作りの上で高く出ます。同じ合図で逆向き（上で買い・下で売り）に入ると1回あたり+3.19 pips、合図なしで5ペアの15分足ごとの最初の1分に（週末の止まっている時間に確定した足を除く。買いと売りを1回ずつ）入ると+3.32 pips でした（合図なしは、同じ持ち方〈+10 pips で利確・損切りなし〉ですが、足の終値ではなく15分足の最初の1分に入ったもので、同じ入りではありません）。合図なしとの差（この決まり − 合図なし）は1回あたり-0.91 pips で、合図なしで入った時より低くありました。値動きに傾きのない作り物の値段10本で同じように測った差は-0.80〜+2.24 pips で、この差はその幅より下（合図なしより悪い側）でした。逆向きとの差は-0.78 pips で、10本の幅（-2.25〜+5.70 pips）の中でした（偶然で出る幅の中なので、逆向きより良いとも悪いとも言えません）。10本の幅の外には偶然だけでも11回に約2回は出るので、幅の外に出たことも確かめ〈検定〉ではありません（作り物の値段は GMO のものではありません）。ペアごとの1回あたりの平均は、ドル/円+2.67 pips（合図なしでは+5.69 pips）・ユーロ/円+1.29 pips（+3.41 pips）・豪ドル/円-0.82 pips（-0.30 pips）・ユーロ/ドル+3.86 pips（+2.60 pips）・豪ドル/ドル+4.94 pips（+5.18 pips）でした。ペアごとの合図なしとの差は、偶然で出る差より大きいとは示せていません（値動きに傾きのない作り物の値段10本の幅の外には、偶然だけでも11回に約2回は出ます）。平均がマイナスだったペア: 豪ドル/円（-0.82 pips）。ほかに3回、週末の止まっている時間に確定した足に合図がありましたが、その足は、前の決まり（足の確定で判定）では、どのペアのメールでも判定しなかったので、上の数字に入れていません。",
      "測った数字（5ペア、2024年1月1日 0:00（UTC）以後、2026年11月10日 21:00（UTC）より前に確定した1時間足、スプレッド込み、docs §8.156）。この5ペアのメールは、今はドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルが1時間足で、足の確定を待たずに、足の途中で青い線が端の100%に届いた時点で送っています。この段落の数字は、どのペアの分も、すべて前の96%の決まりを1時間足で測ったものです。足の途中で100%に届いた時点で送る決まりは、まだ測っていません。過去の GMO の足を読み直して測ったもので、メールの読み込みが失敗した時などは入っていません（その回数は測っていません）。前の96%の決まりで足の終値で入り、+10 pips で利確・損切りなしで持ったとして測りました（オーナーの持ち方です。メールには利確の値段を書いていません）: 合図は1,490回、うち1,468回が+10 pips に届きました。22回は2026年11月10日 21:00（UTC）の時点でまだ届いておらず、その含み損益は合わせて-9,820.9 pips（マイナスが損）、いちばん悪いもので-1,733.2 pips、いちばん長いもので約617日持ったままでした（その後は追っていません）。1回あたり平均+3.26 pips（届いていないものは、その時の含み損益で数えました）。途中の含み損は中央値10.7 pips、最大2,243.6 pips。+10 pips に届くまでの時間は中央値約2時間、10回に1回は約3日より長く、いちばん長いもので約477日でした。足の終値で入るので指値ではなく、入らなかった注文はありません（週末の止まっている時間に確定した足のもの〈下〉を除き、この決まりの合図は、そのペアのメールをこの時間足で判定するかどうかに関わらず、すべて入ったとして数えました）。損切りをしないので、+10 pips に届く割合は作りの上で高く出ます。同じ合図で逆向き（上で買い・下で売り）に入ると1回あたり-2.08 pips、合図なしで5ペアの1時間足ごとの最初の1分に（週末の止まっている時間に確定した足を除く。買いと売りを1回ずつ）入ると+3.21 pips でした（合図なしは、同じ持ち方〈+10 pips で利確・損切りなし〉ですが、足の終値ではなく1時間足の最初の1分に入ったもので、同じ入りではありません）。合図なしとの差も、逆向きとの差も、値動きに傾きのない作り物の値段10本で同じように測った差の幅の中でした（偶然で出る幅の中なので、どちらより良いとも言えません。作り物の値段は GMO のものではなく、10本で分かるのは幅だけで、確かめ〈検定〉ではありません）。ペアごとの1回あたりの平均は、ドル/円-0.26 pips（合図なしでは+5.74 pips）・ユーロ/円+4.30 pips（+3.28 pips）・豪ドル/円+4.44 pips（-0.75 pips）・ユーロ/ドル+3.11 pips（+2.61 pips）・豪ドル/ドル+4.42 pips（+5.16 pips）でした。ペアごとの合図なしとの差は、偶然で出る差より大きいとは示せていません（値動きに傾きのない作り物の値段10本の幅の外には、偶然だけでも11回に約2回は出ます）。平均がマイナスだったペア: ドル/円（-0.26 pips）。ほかに11回、週末の止まっている時間に確定した足に合図がありましたが、その足は、前の決まり（足の確定で判定）では、どのペアのメールでも判定しなかったので、上の数字に入れていません。",
      "金では測っていません（足は Twelve Data のもので、売値・買値の別はありません）。上の2つの数字（15分足と1時間足）は5ペアのもので、金には当てはまりません。",
      "ULTRA のメールとは別に届きます。両方をオンにすると、同じ時刻に2通届くことがあります。",
      "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定を待たず足の途中で届いた時点で送ること・時間足（5ペアと金は1時間足）・逆張りの向き・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。MACD の枠は、1時間足の新しい120本（120本 × 1時間 = 120時間）で、アプリの1時間足のチャートの枠と同じです。通知は注文の指示ではありません。届いたサインの成績（+10 pips に届いたかどうかも）は、記録も表示もしていません。",
      "週末は、判定しない時間を広めに取っています。金曜 21:00 UTC（日本時間 土曜 6:00）から日曜 22:00 UTC（日本時間 月曜 7:00）までは、判定しません。週末の前の最後の足（GMO の足では、ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルの1時間足は金曜 20:00〜21:00 UTC の足で、米国の夏時間も冬時間も同じです。金の足は数えていません）は、足の途中（金曜 21:00 UTC より前）には判定しますが、確定の後の読み込みはしないので、最後の読み込みの後に届いた動きでは送りません。5ペアの週の最初の足（日曜 22:00 UTC に始まる1時間足）は、その前に確定した足が金曜の最後の足なので、その足までの確定した足で判定の元を作り、足の途中から判定します（判定の元は、日曜 22:00 UTC の読み込みで作ります。その読み込みと3分後・5分後の読み込みがどれもできなかった時は、6分・16分・26分・36分・46分・56分の確認で読み直して作ります。データベースから読む量を抑えるため、読み直す時刻を決めています）。ほかの時間に、確定の後の読み込みがどれもできなかった足の次の足も、同じように読み直して、判定の元を作ります（どれもコードから数えたもので、本番ではまだ見ていません）。",
      "金は、毎日の休み（1時間）の足と、日曜に市場が開く前の足（日曜 22:00 UTC 以後に確定するもの）にも、Twelve Data がほとんど動かない足を返すので、それらの足は判定します（合図が出れば送ります）。Swissquote の価格を記録していない間（毎日の休みなど）の足は、足の途中では判定せず、確定の後の読み込みで、Twelve Data の足で判定します。金曜の引け後の1本と、日曜の市場が開く前の数時間の足（日曜 22:00 UTC より前に確定するもの）は、判定はしませんが、MACD の計算と、新しい120本には入ります。これは、保存された1時間足（2026年8月16日〜10月12日、米国の夏時間）で見たことです。冬時間（11月1日から）の足と、祝日の足の動きは、まだ見ていません（祝日だけの決まりもありません）。毎日の休みの頭に確定する足（米国の夏時間は 21:00 UTC、日本時間 6:00）は、足の途中で届いた時はその時に送りますが、確定の後の読み込みで送る時は、そのメールは休みの間に届きます。休みの間に注文が通るかは、確かめていません。",
    ],
    // #291: the video's way's notes (its own chart: gold, 1 minute)
    sweepxNotes: [
      "金の1分足だけで判定します。足は、Swissquote の金の価格をサーバーが約3秒ごとに記録して作った1分足です（チャートの金の1分足と同じ。記録を始める前の分は Twelve Data の1分足）。高値・安値は約3秒ごとの記録の中の値なので、ヒゲの先が欠けることがあります（どのくらい欠けるかは、まだ測っていません）。",
      "足が確定した5秒後から判定して送ります（実際に何秒で届くかは、まだ確かめていません）。確定から2分を過ぎた足は送りません。",
      "1分足なので、1日に何通も届くことがあります（1日に何通になるかは、まだ数えていません）。メールの送信サービス（Resend）が無料プランなら、1日100通・月3,000通を超えた分は「送信失敗」になります（ほかの通知と合わせた数です）。",
      "この決まりの勝率と1回あたりの損益は、まだ測っていません。動画には、作者の EMA の数字と時間足が出ていません。EMA20・EMA80 はオーナーが選んだ数字で、判断する範囲（確定足600本）・損切りの置き方などはこのアプリで決めたものです。通知は注文の指示ではありません。届いたサインの勝ち負けの記録は付けていません。",
      "金の市場が閉まっている時間（毎日の休み1時間と、週末。週末は広めに、金曜 21:00〜日曜 22:00 UTC〈日本時間 土曜 6:00〜月曜 7:00〉）は、記録も判定もしません。閉まる直前の1本も、ほかの足と同じく、閉まった5秒後から判定して送ります（毎日の休みと夏時間の週末では、そのメールは、市場が開くまで注文できない時間に届きます）。米国の冬時間（11月初め〜3月半ば）の金曜は、金は 22:00 UTC（日本時間 土曜 7:00）まで取引していますが、21:00 UTC からの1時間は記録も判定もしません。",
    ],
    // #385: AMD Po3's notes (Q-Trend's and ULTRA's charts; docs §8.128)
    amdpo3Notes: [
      "Q-Trend・ULTRA と同じ銘柄・時間足を選べます。リアルタイムチャートと同じ足（GMOコインの銘柄は確定した600本。ただし日足は今年と去年の足だけで、1月は約280本、10月で約470本。GMOコインにない銘柄は Twelve Data の保存された足で、約700〜1,400本）を、チャートの「AMD Po3」と同じコードで判定します。",
      "範囲（集積）ができるかどうかは、その前の足で決まります。チャートはもっと長い過去（最大で約1,500本）から計算するので、メールとチャートの D が違うことがありえます。作り物の値動き80本では、600本で判定した D は、全部の足で計算した D と、1,527回すべてで同じでした。450本では1,595回のうち4回、300本では1,740回のうち264回が、片方にしかないか、値が違いました（実際の足では、まだ数えていません）。GMOコインの日足は、足が少ない年の初めほど違いやすくなります。",
      "D が出た足が確定してから送ります（GMOコインの銘柄は確定から十数秒ほど、GMOコインにない銘柄は最大30分ほど遅れることがあります）。確定から時間がたちすぎた足（5分足は10分、15分足は20分、それより長い足は30分）は送りません。",
      "元のインジケーターの設定は既定のままです（上位足の向き・時間帯・流動性・深さの絞り込みは使いません）。元は15分足向けに作られていますが、ほかの時間足でも判定します。",
      "チャートの表の「Target rate」「Avg R」は、そのチャートで読めた足の中で数えたもので、このメールの勝率ではありません。この決まりの勝率と1回あたりの損益は、まだ測っていません。損切りなしで持った場合も測っていません。通知は注文の指示ではありません。届いたサインの勝ち負けの記録は付けていません。",
      "市場が閉まっている時間（週末など）は判定しません。5分足・15分足を全銘柄でオンにすると、メールの送信サービスの無料プラン（1日100通・月3,000通）を超えることがあり、超えた分は「送信失敗」になります。",
    ],
    // #387: the EMA 20 / 200 way's notes (its own charts: the six's 15 minutes; docs §8.130)
    emarmNotes: [
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金の15分足だけで判定します（オーナーが選んだもの。動画は GBP/JPY の15分足です）。チャートと同じ足（5ペアは GMOコインの中値、金は Twelve Data の足）で、その足までの確定足600本で判定します。",
      "クロスは600本のうち401本目以降のものだけを数えるため、クロスからエントリーまで約200本（15分足で約50時間）を超える形では送りません。5ペアの15分足の過去52週を、もっと長い過去から続けて判定すると30回のエントリーがあり、600本での判定と同じだったのは21回、600本での判定にだけあったのが1回、長い過去から続けた判定にだけあったのが9回でした（そのうち7回は、クロスからエントリーまで200本を超えていたもの）。",
      "足が確定してから送ります（5ペアは確定の0・1・3分後の読み込みで判定します。金は Twelve Data の読み込みを分けて行うため、遅れることがあります）。確定から20分を過ぎた足は送りません。5ペアは、確定の0・1・3分後の読み込みがどれもできなかった足を、あとから送ることはしません（次の足では、判断に使う600本が1本ずれるため）。実際に何秒で届くかは、まだ確かめていません。",
      "測った結果（5ペアの15分足、2025年10月26日〜2026年10月29日、GMO の中値、スプレッドは引いていません）: エントリー22回。損切りと利確1では11勝11敗（勝率50.0%）、平均で勝ち +18.2 pips・負け −16.7 pips、1回あたり +0.7 pips。損切りなしで利確1まで持つと、22回のうち20回が届き（平均 +21.4 pips、届くまでの足は中ほど35本・最長1,894本）、2回はまだ届いていません（含み損 −786.1 pips と −607.2 pips、18,594本と11,741本持っている）。この2回を最後の終値で数えると、合計 −964.7 pips、1回あたり −43.9 pips です。持っている間に逆へ動いた幅は、中ほど7.7 pips、最大861.2 pips でした。回数が少なく、動画の言う勝率60%は確かめられません。金は測っていません。",
      "動画は線を手で引いているため、山・谷（左右3本）・数えない2本・損切りの位置・利確2の取り方は、このアプリで決めたものです。通知は注文の指示ではありません。届いたサインの勝ち負けの記録は付けていません。",
      "市場が閉まっている時間（週末など）は判定しません。",
    ],
    // #395: a sharp rise or fall's notes (its own charts: the six's 1 hour; docs §8.138)
    spikeNotes: [
      "ドル/円・ユーロ/円・豪ドル/円・ユーロ/ドル・豪ドル/ドルと金の1時間足だけで見ます（オーナーが選んだもの）。5ペアは GMOコインの中値で、チャートと同じ丸め方です。金のふだんの値幅は Twelve Data の1時間足、その時間の値段は Swissquote の値段を毎分記録したものです（チャートの金の作られている途中の足は、その画面が最初に受け取った値段から始まるため、確定するまでは、動きの大きさに関わらず印がメールと違うことがあります〈印が出ない、倍数が違う、メールに無い印が出る〉。確定足は Twelve Data の足なので、境目の足では食い違うことがあります）。",
      "巡回は毎分です。作られている途中の1時間足を毎分読み、高値（安値）が始値からふだんの値幅の3倍に届いていたら、その分に送ります。確定の直前に届いた動きは、確定から10分以内に送ります。実際に何秒で届くかは、まだ確かめていません。",
      "足の途中で見た値なので、確定までに値段が戻ることがあります。一度届いた足は、戻っても急騰（急落）です。",
      "過去の回数（データベースの5ペアの1時間足、2026年7月19日〜11月4日、約15.4週）: 急騰36回・急落116回、合わせて週に約10回でした。金（Twelve Data の1時間足、2026年9月14日〜11月5日、約7.4週）は急騰2回・急落6回でした。急騰・急落のあと値段がどう動いたか（続くか戻るか、勝率）は測っていません。",
      "通知は注文の指示ではありません。市場が閉まっている時間（週末など）は判定しません。金の毎日の最初の1時間（日本時間の朝8時台、夏は7時台）も判定しません。毎分の値段の記録が、取引の再開から約5分後に始まり、その時間の始値が分からないためです。",
    ],
    // #391: the MACD email on shares' notes (its own charts: the 22 shares' 15 minutes from v41, research/macdfade15min-prod-spec.md section 5; 1 hour before, docs §8.134;
    // v42, research/allstocks-prod-spec.md 6.4: [0] any share Yahoo's search finds, at most 50 for all users together;
    // signal-alerts v53, the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first: every share
    // on its 1-hour chart, its follow still the '15min' column's tick: [0], [1], [2], [3] and [5] rewritten for it,
    // v40's words for the 1-hour chart where they hold, [0] saying when and the charts before, [3] the mail's item 10,
    // [5] v47's 13:00 for every New York share; the others as they were;
    // signal-alerts v55, the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべて
    // それに変えて。」, not measured first: the email sent during the 1-hour bar the moment the line is seen at the edge
    // (stocks.ts stockTouchDue, stockTouchOf: read every minute of the session and 30 minutes after each segment, the
    // newest closed bar caught up while fresh), from the bars of 21 December 2026, local date (FADE_TOUCH_FROM_MS): [0] a
    // sentence added (from when), [1] the rule (the high or low so far, both sides no mail, the re-arm, the price when
    // seen), [2] the reads, [3] the owner's choices and the session's last bar, [5] the 13:00 days read as the code does;
    // the others as they were; before v55's release, the tail after each segment 30 minutes, not 20, STOCK_TOUCH_TAIL_MS,
    // so that Tokyo's 11:00 and 15:00 bars, some 15.5 minutes late on Yahoo, get some 15 minutes of reads after their
    // close: [2] and [5] say 30, and [2]'s counted reads a weekday are at most some 390 a Tokyo share and 420 a New York
    // share)
    stockmacdNotes: [
      "Yahoo の検索で見つかる米国株と日本株（Yahoo が株として出す、米国の取引所と東証の銘柄）の1時間足で判定します（どの銘柄も1時間足です。2026-12-11 にオーナーが決めました）。表の「15分」の列のチェックは、その株を通知するかどうかを選ぶもので、メールはどの株も1時間足で判定します。上の「通知する株を探す」で探して足せます。通知する株は、使う人全員で合わせて50銘柄までです（同じ株は、何人がチェックしても1銘柄と数えます）。はじめから表に出している22銘柄（米国株8・日本株14）は、前の決まりで過去の数字を測った銘柄です。今の決まりは、株では測っていません。株は、2026年12月11日〈UTC〉から、どの銘柄も1時間足で判定しています（それまでは銘柄ごとに5分足・15分足・30分足・1時間足でした。1時間足に変えた後の100%の決まりも測っていません）。日本株・米国株とも、2026年12月21日〈現地の日付〉の取引の足から、足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（それより前の足は、足の確定で判定していました。この形は測っていません）。",
      "決まりは FX の「MACD の逆張り」と同じで、1時間足の途中で見ます（どの銘柄も同じです）。その足の前の確定足599本と、その足（それまでの高値か安値）から計算した MACD(12・26・9)の青い線が、新しい120本の枠の上の端の100%に届き、一つ前の足の終わり（確定）では100%に届いていなかった足で売り、下の端の100%に届き、一つ前の足の終わりでは100%に届いていなかった足で買いです（逆張りの向きです。株の売りは空売りで、メールにもそう書きます）。届いたかは、その足のそれまでの高値（下の端は、それまでの安値）をその足の終値とした時の青い線で見ます。その時までの高値と安値で、上と下の両方に同時に届いていた時は、送りません。先に片方に届いて送った後に、もう片方にも届いた時は、2通目は送りません（先のメールはそのままです）。メールは1つの足で1通だけで、入りの値段は見た時の Yahoo の値段（その足のそれまでの終値）です。読み込みと読み込みの間に届いて、そのまま確定した足は、確定の後の読み込みで、確定した足の高値・安値で見て送り、入りの値段はその足の終値です。一つ前の足が100%以上で確定した足では、メールは送りません。一つ前の足が100%より下で確定していれば、その足でまた100%に届いた時に、次のメールを送ります。同じ株・同じ向きに前の合図があっても、次の合図は送ります。届いた時の値段は、メールに書いた値段と違うことがあります（その差は測っていません）。足が確定した時には、青い線がもう端にいないこともあります（どのくらいあるかは測っていません）。",
      "足と値段は Yahoo Finance の公開データで、チャートの株の足と同じです（公式の配信ではないため、止まることがあります）。1時間足は Yahoo から1年分を読みます。確定足が600本（1日7本で、約86取引日分）に届かない株（上場して間もない株など）は、届くまで判定しません（コードから数えたもので、どの株が届かないかは見ていません）。取引時間の間（日本株は東京の 9:00〜11:30 と 12:30〜15:30、米国株はニューヨークの 9:30〜16:00）と、それぞれが終わってから30分の間、毎分 Yahoo を読んで、作られている途中の足を見ます（1つの株は50秒に1回まで。株が多い時は、読むのが次の分になることがあります）。米国株はニューヨークの 10:30・11:30・12:30・13:30・14:30・15:30・16:00 に足が確定し（15:30 の足は 16:00 までです）、日本株は東京の 10:00・11:00・11:30・13:00・14:00・15:00・15:30 に足が確定します（11:00 の足は昼休みの 11:30 まで、12:00 と書かれた足は 12:30〜13:00、15:00 の足は大引けの 15:30 までです）。Yahoo の最後の約定の時刻がその足の中にある間を、作られている途中の足として見ます。読み込みと読み込みの間に届いて、そのまま確定した足は、確定の後の読み込みで送ります。確定から45分を過ぎた足は、確定の後の読み込みでは送りません。東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、日本株のメールは、値段が動いてから15分ほど後に送ります（今の作りでは、まだ見ていません）。米国株は、前に1時間足で判定していた時に、確定の数秒後に送っていました（2026-11-05 の2通。今の作りでは、まだ見ていません）。受信箱に届くまでの時間は確かめていません。株を毎分読むので、Yahoo を読む回数は前より多くなります（平日に1つの株で、多くて日本株は約390回、米国株は約420回。コードから数えたもので、読み込みにかかる時間は測っていません）。",
      "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（2026-12-17。測っていません）・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。すべての株を1時間足で判定することも、アプリのオーナーが決めたものです（2026-12-11。測っていません）。MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。取引時間の最後の足を、確定の後の読み込みで送った時は、その値段で次の取引時間の始まりまで売買できないことがあります（測っていません）。日本株は値段が約15分遅れて届くため、取引時間の最後の15分ほどに届いた動きのメールは、取引時間が終わった後に届きます。",
      "株では測っていません。5ペアで測った数字は、株には当てはまりません。損切りをしないので、含み損のまま残る取引が出ることがあります。その株に誰もチェックを入れていない間は、見ていません。",
      "週末と、足が無い日（祝日など）は判定しません。米国の取引が 13:00 に早く終わる日は、最後の1時間足は 12:30〜13:00 です。取引所（NYSE）が発表した早く終わる日（2026年12月24日・2027年11月26日・2028年11月24日）は、どの米国株でも、13:00 までを取引時間として毎分読み、13:00 を最後の足の確定の時刻として、その30分後まで確定の後の読み込みをします。ほかに 13:00 に終わる日があれば、いつもの日と同じく 16:00 まで（とその30分後まで）読みます。その日の最後の足（12:30〜13:00）が、確定の後の読み込みで判定されるかは、確かめていません（どちらもコードから数えたもので、本物の早く終わる日では、まだ見ていません）。",
      "通知は注文の指示ではありません。届いたサインの勝ち負けの記録は付けていません。",
    ],
    // v42 (research/allstocks-prod-spec.md 3.3, 6.3, 6.4): the stock MACD tab's search, its count of the shares followed
    // (all users together) against the cap, its refusals, the table's header and "all" row, and a followed share's notes
    stockmacdSearchLabel: "通知する株を探す",
    stockmacdNoHits:
      "見つかりませんでした。Yahoo の検索は、ティッカー（AAPL）・4桁のコード（7203）・英語の名前（sony）で探せます。日本語の名前は、はじめから表に出している22銘柄の中だけから探します。",
    stockmacdHeader: "銘柄",
    stockmacdAllRow: "表の銘柄すべて",
    stockmacdCount: (n: number, cap: number) => `通知している株（使う人全員の合計）: ${n}/${cap}銘柄`,
    stockmacdCountUnread: "通知している株の数（使う人全員の合計）を、いま読めませんでした。",
    stockmacdFull: (cap: number) => `全員の合計が${cap}銘柄に達しています。まだだれも通知していない株は、足せません。`,
    stockmacdCapRefused: (cap: number) => `足すと全員の合計が${cap}銘柄を超えるため、足せませんでした。`,
    stockmacdNotFound: "Yahoo の検索で、この株を確かめられませんでした。足せるのは、Yahoo が株として出す、米国の取引所と東証の銘柄だけです。",
    stockmacdCheckFailed: "Yahoo が答えなかったため、この株を確かめられませんでした。少し後にもう一度お試しください。",
    // (day: the date, in Japan time, of the newest bar the app read, YYYY-MM-DD)
    stockmacdStale: (day: string) => `アプリが Yahoo から読めた一番新しい足は ${day}（日本時間）のものです`,
    // signal-alerts v43: by the share's own chart (iv: its chart, "15min" or "1h"; 4063.T's is "1h"; v44: 7267.T's
    // "5min"; v53: every share's "1h")
    stockmacdShortBars: (n: number, iv = "15min") => `Yahoo から読めた${STOCK_CHART_WORD_JA[iv] ?? iv}が${n}本で、600本に届くまで判定しません`,
    // signal-alerts v43: beside a share whose emails are judged on another chart than the column's (4063.T: 1-hour bars;
    // v44: 7267.T: 5-minute bars; its tick in the column is the follow; v53: every share, on 1-hour bars)
    stockmacdChartNote: (iv: string) => `メールは${STOCK_CHART_WORD_JA[iv] ?? iv}で判定します`,
    allPairs: "すべての銘柄",
    indicatorHourOnly: "GMOコインにない銘柄は、1時間足・4時間足・日足だけです（金は15分足も）",
    // v41 per pair (research/macdfade15min-prod-spec.md section 5): the title of the MACD fade's "—" cell, a pair on
    // the other chart (indicatorHourOnly speaks of the symbols GMO Coin does not carry); v43: unchanged (the five pairs'
    // "—" under 1時間, gold's under 5分); v51: every pair and gold on 1時間, the only column, so no "—" is drawn (kept);
    // v52: gold on 15分 and 1時間, the five pairs' "—" under 15分 again, and 「1つの」 dropped (gold has two timeframes);
    // v53: every pair and gold on 1時間 again (gold's 15分 cancelled), the only column, so no "—" is drawn, and
    // 「1つの」 again (kept); v54: gold on 30分 only, the five pairs on 1時間 only, so the "—" is drawn again (gold's
    // under 1時間, the five pairs' under 30分), each pair on one timeframe (「1つの」 kept); v55: every pair and gold on
    // 1時間 again (gold's 30分 cancelled), the only column, so no "—" is drawn (kept)
    macdxOtherChart: "このペアは、この時間足では判定しません（ペアごとに、オーナーが選んだ1つの時間足だけで判定します）",
    indicatorNotes: [
      "リアルタイムチャートと同じ足・同じ計算で判定します。GMOコインの銘柄は、足が確定してから十数秒ほどで送ります（確定の直後に読めなかったときは、数分後の読み直しで送ります）。GMOコインにない銘柄は、Twelve Data の読み込みを分けて行うため最大30分ほど遅れることがあります。",
      "GMOコインにない7銘柄（ドル/カナダドル・香港ドル/円などの6ペアと金）は、Twelve Data の無料枠（1日800回、チャートと共有）で足を読むため、1時間足・4時間足・日足だけです。金は15分足も選べます（15分ごとに1〜2回読みます）。",
      "5分足・15分足を全銘柄でオンにすると、1日に数百通になることがあります。メールの送信サービス（Resend）の無料プランは1日100通・月3,000通までで、超えた分は「送信失敗」になります。",
      "過去の足で測った成績（GMO の FX と金）は、メールとチャートの説明に書いています（金以外の Twelve Data の銘柄は測っていません）。通知は注文の指示ではありません。届いたサインの勝ち負けの記録は付けていません。",
      "市場が閉まっている時間（週末など）は判定しません。",
    ],
    notes: [
      "15分足はスプレッドだけで損切り幅の約14%を毎回失います。4時間足（約6%）・日足の方が負担は小さくなります。",
      "15分足・1時間足で日本時間 2:00〜8:59 に確定したサインは、過去の検証で損失が大きかったためメールしません（履歴には残ります）。",
      "日足は過去の検証をしていません。",
      "価格は GMOコインの公開レート（Bid/Ask）で判定します。",
      "このルールの過去の勝率は、損益ゼロに必要な水準（40%）に届いていません。通知は注文の指示ではありません。",
    ],
    test: "テストメールを送る",
    testSent: "テストメールを送りました",
    testNotConfigured: "送信設定がまだのため、テストメールは送られませんでした",
    testFailed: "テストメールを送れませんでした",
    testCooldown: "テストメールは5分に1回までです",
    recentTitle: "最近の通知",
    none: "まだ通知はありません",
    testRow: "テストメール",
    status: {
      pending: "送信中",
      sent: "送信済み",
      failed: "送信失敗",
      not_configured: "未送信（送信設定なし）",
      skipped: "メールなし",
    } as Record<string, string>,
    skipReasons: { costly_hours: "メールなし（損失の大きい時間帯）" } as Record<string, string>,
    sides: { BUY: "買い", SELL: "売り" } as Record<string, string>,
    // #395: a sharp rise's or fall's row (not a side to trade)
    spikeUp: "急騰",
    spikeDown: "急落",
    plan: (entry: string, stop: string, target: string) => `目安 ${entry} / 損切り ${stop} / 利確 ${target}`,
    // 「MACD の逆張り」（確定・96%。v40 は1時間足、research/macdfade1h-prod-spec.md 5。v41 はペアごとの時間足〈ドル/円・豪ドル/ドルは15分足、ユーロ/円・豪ドル/円・ユーロ/ドルと金は1時間足、株は15分足〉、research/macdfade15min-prod-spec.md 5。v43 は5ペアが5分足、金は1時間足）の行: 印と、入りの値段だけの行
    // （利確・損切りの値段は書かない）。ruleTag の「（MACD の流れ）」「（株の MACD）」は v9 の行のために残す
    ruleTagFade: { macdx: "（MACD の逆張り）", stockmacd: "（株の MACD・逆張り）" } as Record<string, string>,
    fadePlan: (entry: string) => `入り ${entry} / 利確・損切りなし`,
    // #397: the MACD ride's second email and its notice, in the recent list (docs §8.150)
    // v10: the level is the row's own (v9 96%, v10 95%), read from its id
    rideOut: {
      BUY: (pct: number) => `${pct}%に届いた（買いの分）`,
      SELL: (pct: number) => `${pct}%に届いた（売りの分）`,
    } as Record<string, (pct: number) => string>,
    rideAt: (pct: number) => `知らせ（もう${pct}%）`,
    ridePrices: (first: string, seen: string) => `1通目の値段 ${first} / 見えた時の値段 ${seen}`,
    // #108: the live record of what each signal did afterwards
    record: {
      title: "通知の成績（その後の実際の値動きで自動記録）",
      titleFor: (rule: string) => `${rule}の通知の成績（その後の実際の値動きで自動記録）`,
      rNoteGainz: "R は損切り幅を1とした損益です。GA型は +2R なら損切り幅の2倍の利益、−1R なら損切り幅ぶんの損です。",
      mine: "あなたに届いた通知",
      all: "全6ペアのサイン（メールする時間帯のもの）",
      none: "まだ決着したサインはありません",
      line: (n: number, w: number, l: number, e: number) => `${n}回：勝ち${w}・負け${l}・期限切れ${e}`,
      stats: (win: string, mean: string) => `勝率 ${win} ／ 1回あたり平均 ${mean}`,
      ci: (half: string) => `（誤差の幅 ±${half}）`,
      open: (n: number) => `決着待ち ${n}回`,
      backtest: (period: string, win: string, mean: string, be: string) =>
        `過去のチャートでの見込み（${period}）：勝率 ${win}・平均 ${mean}。損益ゼロに必要な勝率は ${be}。`,
      rNote: "R は損切り幅を1とした損益です。+1.5R なら損切り幅の1.5倍の利益、−1R なら損切り幅ぶんの損です。",
      small: "30回に届くまでは偶然の影響が大きいので、良くても悪くても、まだ判断しないでください。",
      method:
        "サインの足の終値で入った（買いは ask、売りは bid）として、メールの損切りと利確のどちらに先に届いたかで決着させています。48本で決着しなければその時点で決済、同じ足で両方に届いたら負けとして数えます。",
    },
    outcome: {
      win: "勝ち",
      loss: "負け",
      ambiguous: "負け（同じ足で両方に到達）",
      expired: "期限切れ",
      no_data: "判定不能",
    } as Record<string, string>,
    pendingResult: "決着待ち",
  },

  // Terms / Privacy / 特定商取引法 are Japanese legal documents. A machine
  // translation presented as the operative text would be a liability, so the
  // Japanese stands and non-Japanese readers get told why.
  legal: {
    japaneseAuthoritative: "",
  },
};

// Deliberately NOT `as const`: the literal types it produces would force every
// other locale to repeat the Japanese strings verbatim. Widened strings still
// require every KEY, which is the guarantee we actually want.
export type Dict = typeof ja;
