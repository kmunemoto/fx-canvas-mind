"""prompt-v20 from prompt-v19 (README v20.5): signal-alerts v53 (2026-12-11, the owner: 「金の15分足取り消して、あとすべての判断1時間足にして。」; gold's
15-minute MACD fade stopped, every share judged on its 1-hour chart) and v54 (the same day: 「やっぱり金は30分足で判断して」; gold judged on its 30-minute
chart only, gold's 1-hour fade stopped), both not measured first: the four v20 statements (gold1h-v20, gold15-v20, gold30-v20, stocks-v20) in step 2's list and
in the day sets (V21_FROM, key 20261211, the switch day: pairs1h-v18, gold1h-v20, gold15-v20, gold30-v20, stocks-v20; V22_FROM, key 20261212 and later:
pairs1h-v18, gold30-v20, stocks-v20; the keys before 20261211 send what prompt-v19 sends), their RUN rows, their readings and the switch day's (after_end,
before_go_live, the shares' switch STOCK_SW at 03:50:00 UTC), step 3's order and (d)'s watched groups, step 4's bar lengths, step 5's intervals, the report's gold lines
(three on key 20261211, 「金（30分足）」 from key 20261212), the shares' line, the fixed sentences of a statement not sent, the Saturday reading and what is not
measured; a v20 rule at the top; the shares' map (the v13 to v15 bullet, the opening sentence, step 4) bounded at STOCK_SW. Everything else stays byte for
byte. Each replacement found exactly the counted number of times; a count that does not match stops it and writes nothing.
usage: python3 -I mkprompt20.py IN OUT"""
import sys

src, out = sys.argv[1:3]
s = open(src, encoding="utf-8").read()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f"{n} x {old[:90]!r} (want {count})")
    s = s.replace(old, new)


# 1. the opening sentence: v20 after v19
rep("〈v19。signal-alerts v52。日の鍵 20261210 から金は1時間足と15分足の2つ。決まりは100%のまま〉。株と、それより前の日の時間足は、下の v13〜v15 のとおり。",
    "〈v19。signal-alerts v52。日の鍵 20261210 から金は1時間足と15分足の2つ。決まりは100%のまま〉。"
    "2026-12-11 に、金の15分足は 03:30 UTC に確定した足までで止め、株はどの銘柄も 03:42 UTC から1時間足で判定し〈v20。signal-alerts v53。照合では 03:50:00 UTC（1796961000000）から後に書かれた株の行を1時間足の行として読む〉、"
    "金は 13:00 UTC（1796994000000）に始まる30分足から30分足だけで判定して、1時間足は 13:00 UTC に確定した足までで止めた〈v20。signal-alerts v54。日の鍵 20261211 が切り替えの日。決まりは100%のまま〉。"
    "株の 2026-12-11 03:50:00 UTC より前に書かれた行の時間足と、それより前の日の時間足は、下の v13〜v15 のとおり。")

# 2. the rules: the v20 bullet first
rep("見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160・§8.161・§8.163、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18・v19）:\n",
    "見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160・§8.161・§8.163・§8.164・§8.165、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18・v19・v20）:\n"
    "・v20（金の15分足をやめ、株はすべて1時間足に〈signal-alerts v53〉。金は30分足だけに〈signal-alerts v54〉。オーナーの「金の15分足取り消して、あとすべての判断1時間足にして。」"
    "（v53）と「やっぱり金は30分足で判断して」（v54）〈どちらも 2026-12-11〉。どちらも測らずに入れた）: "
    "v52 の最後の答えは 2026-12-11 03:41:00 UTC、v53 の最初の答えは 03:42:00 UTC。v53 は金の15分足を判定しない（v52 が最後に判定した金の15分足は 03:15 UTC に始まる足で、03:30 UTC に確定）。"
    "株は、どの銘柄も1時間足で判定する（ルール ID stockmacd_12_26_9_w600_1h_fade100of120_in_v9、interval 1h。購読は '15min' の stockmacd の行のまま。"
    "v52 の株の最後の読みは 03:35 と 03:40 UTC の確定が期日のもの〈5分足の株〉、v53 の株の最初の判定は 04:00 UTC の確定が期日のもの〈東証の 12:00 の1時間足〉。"
    "照合では、2026-12-11 03:50:00 UTC〈STOCK_SW、1796961000000〉より前に書かれた株の行は v52 の銘柄ごとの時間足、後に書かれた行は1時間足として読む。"
    "STOCK_SW は、v52 の最後の答え 03:41:00 UTC の9分後で、v53 が株の行を書けるいちばん早い 04:00 UTC より前"
    "〈v52 の 03:41 の株の巡回は、始まってから29秒まで Yahoo の読み込みを始め、1つの読み込みは最大5秒で巡回の30秒を超えず、読んだ後に行を書く。巡回そのものも 03:41:00 より遅れて始まりうるので、03:41:30 UTC より後〈03:41:35〜03:41:40 ごろと見ている。測っていない〉にも v52 の行が書かれうる。"
    "v53 の1時間足は、東証では日本時間 11:30 の次の確定が 13:00〈04:00 UTC〉で、米国はまだ開いていない〉）。"
    "v53 の最後の答えは 13:21:00 UTC、v54 の最初の答えは 13:22:00 UTC。"
    "v54 は金を Twelve Data の30分足だけで判定する（本番の巡回が live_chart_fallback の XAU/USD の '30min' の行を読み、足が無ければ Twelve Data から読んでその行に置く。"
    "確定の1分後から20分後まで判定する。ルール ID macdx_12_26_9_w600_30min_fade100of120_in_v15、interval 30min。v48・v49 と同じ ID。購読は金の '30min' の macdx の行）。"
    "金の1時間足は判定しない（v53 が最後に判定した金の1時間足は 12:00 UTC に始まる足で、13:00 UTC に確定）。"
    "v54 が最初に判定した金の30分足は 13:00 UTC に始まる足（13:31〜13:48 UTC に判定）。12:30 UTC に始まる30分足は v54 は判定していないが、v53 の 12:00 の1時間足に含まれる（抜けも重なりも無い）。"
    "5ペアは1時間足のまま（pairs1h-v18。変わらない）。"
    "数え直しは、日の鍵 20261211（切り替えの日）は pairs1h-v18・gold1h-v20・gold15-v20・gold30-v20・stocks-v20、日の鍵 20261212 からは pairs1h-v18・gold30-v20・stocks-v20"
    "（gold1h-v20 は gold1h-v17 に、その時間足の判定をやめた時刻〈chart_end_utc〉を足し、v54 の30分足の v15 の行を「ほかの行」に数えないようにしたもの。"
    "gold15-v20 は gold15-v19 に chart_end_utc を足したもの。gold30-v20 は gold30-v15 の始まりの時刻を v54 のものにし、"
    "金の1時間足の v15 の行を「ほかの行」に数えないようにしたもの。stocks-v20 は stocks-v16 で、行ごとの足を行が書かれた時刻で選ぶもの。README v20）。"
    "読み方は、下の「v20 の切り替えの日〈日の鍵 20261211〉の読み方」「金の30分足〈gold30-v20〉の読み方」「株〈stocks-v20〉の読み方」。"
    "金を30分足だけにした形も、株をすべて1時間足にした形も、測らずに入れた（勝率などは、この照合でも測らない）。\n")

# 2b. the shares' bullet of v13 to v15 (the map): true for the rows written before STOCK_SW
rep("・株（日の鍵 20261130 から。signal-alerts v45）",
    "・株（日の鍵 20261130 から、2026-12-11 03:50:00 UTC より前に書かれた行まで。signal-alerts v45〜v52）")

# 3. the v19 and v17 rules' sentences on gold's sends: true up to key 20261210 (from key 20261211 v20)
rep("日の鍵 20261210 からは、金は gold1h-v17.min.sql と gold15-v19.min.sql の両方を送る（下の「金の15分足〈gold15-v19〉の読み方」）。",
    "日の鍵 20261210 は、金は gold1h-v17.min.sql と gold15-v19.min.sql の両方を送る（下の「金の15分足〈gold15-v19〉の読み方」。日の鍵 20261211 からは v20）。")
rep("日の鍵 20261208・20261209 は gold1h-v17 だけを送る（日の鍵 20261210 からは gold15-v19.min.sql も送る。v19）。",
    "日の鍵 20261208・20261209 は gold1h-v17 だけを送る（日の鍵 20261210 は gold15-v19.min.sql も送る。v19。日の鍵 20261211 からは v20）。")

# 4. which statements for which day (the rules' list)
rep("START_MS が 1796850000000 以上（日の鍵 20261210 以後。v19）なら pairs1h-v18・gold1h-v17・gold15-v19・stocks-v16。",
    "START_MS が 1797022800000 以上（日の鍵 20261212 以後。v20）なら pairs1h-v18・gold30-v20・stocks-v20。"
    "1796936400000 以上 1797022800000 未満（日の鍵 20261211。v20 の切り替えの日）なら pairs1h-v18・gold1h-v20・gold15-v20・gold30-v20・stocks-v20。"
    "1796850000000 以上 1796936400000 未満（日の鍵 20261210。v19）なら pairs1h-v18・gold1h-v17・gold15-v19・stocks-v16。")

# 5. the v16 reading's heading: where v20's readings are
rep("日の鍵 20261210 からの金の15分足は v19 の gold15-v19。下の「金の15分足〈gold15-v19〉の読み方」。",
    "日の鍵 20261210 からの金の15分足は v19 の gold15-v19。下の「金の15分足〈gold15-v19〉の読み方」。"
    "日の鍵 20261211 からは v20。下の「v20 の切り替えの日〈日の鍵 20261211〉の読み方」「金の30分足〈gold30-v20〉の読み方」「株〈stocks-v20〉の読み方」。")

# 6. the headings of gold1h-v17's and gold15-v19's readings: their v20 statements on key 20261211
rep("金の1時間足（gold1h-v17。日の鍵 20261207 から）の読み方（README v17）:",
    "金の1時間足（gold1h-v17。日の鍵 20261207 から 20261210 まで。日の鍵 20261211 は gold1h-v20 をこのとおりに読み、違う点は下の「v20 の切り替えの日〈日の鍵 20261211〉の読み方」）の読み方（README v17）:")
rep("金の15分足（gold15-v19。日の鍵 20261210 から）の読み方（README v19）:",
    "金の15分足（gold15-v19。日の鍵 20261210。日の鍵 20261211 は gold15-v20 をこのとおりに読み、違う点は下の「v20 の切り替えの日〈日の鍵 20261211〉の読み方」）の読み方（README v19）:")

# 7. the readings of v20 (before gold30-v14's)
rep("\n金の30分足（gold30-v14。日の鍵 20261202 から）の読み方（README v15）:\n",
    "\nv20 の切り替えの日（日の鍵 20261211）の読み方（README v20）: v52 の最後の答えは 2026-12-11 03:41:00 UTC、v53 の最初の答えは 03:42:00 UTC。"
    "v53 の最後の答えは 13:21:00 UTC、v54 の最初の答えは 13:22:00 UTC。LINE は SUMMARY の verdict によらず出る。\n"
    "　(1) gold15-v20（金の15分足）: gold15-v19 と同じに読む。v52 が最後に判定した金の15分足は 03:15 UTC に始まる足（03:30 UTC に確定）。"
    "それより後に確定する15分足（03:30 UTC 以後に始まる足）の合図は not_mailable after_end になる（v53 で金の15分足の判定をやめたので、メールが出ないのが決まりどおり。missing ではない）。"
    "RUN の chart_end_utc は 2026-12-11 03:30 のはず（go_live_utc と end_1h_utc は 2026-12-10 09:30 のまま。違えば、そのまま書く）。"
    "保存足 '15min' は、03:41 UTC より後は signal-alerts が更新しない（live-chart のチャートの読み込みで更新されるかは分からない。確かめていない）。"
    "gold15-v20 は STALE_ROW を、03:15 UTC に始まる足（自分が数え直す最後の足）まで保存足が届いているかで決めるので、保存足が止まっていても、それだけでは STALE_ROW にならない"
    "（judgeable_hours_without_a_bar と last_day_bar_not_at_day_end も 03:15 UTC の足までで数える）。"
    "保存足が止まっていれば 03:30 UTC 以後の足は無く、その LINE も無いので、切り替えの後の15分足の合図の数は数えられない（0件と書かない）。"
    "保存足が更新されていれば、切り替えの後の足も数え直され、その合図は not_mailable after_end の LINE になる。\n"
    "　(2) gold1h-v20（金の1時間足）: gold1h-v17 と同じに読む。v53 が最後に判定した金の1時間足は 12:00 UTC に始まる足（13:00 UTC に確定）。"
    "13:00 UTC 以後に始まる1時間足の合図は not_mailable after_end（v54 で金の1時間足の判定をやめたので、決まりどおり。missing ではない）。"
    "RUN の go_live_utc は 2026-12-07 14:00、chart_end_utc は 2026-12-11 13:00 のはず。STALE_ROW などは (1) と同じに、12:00 UTC に始まる足までで決める。"
    "other_macdx_1h_rule_rows は、金の '30min' の行のうち30分足の v15 の ID の行（v54 の行。gold30-v20 が数え直す）を数えない（ほかの ID の '30min' の行は数える）。"
    "金の '15min' の行も数えない（gold15-v20 が数える）。\n"
    "　(3) gold30-v20（金の30分足）: 下の「金の30分足〈gold30-v20〉の読み方」のとおり。この日は、13:00 UTC より前に始まる30分足の合図は not_mailable before_go_live（v54 より前。"
    "12:30 UTC に始まる30分足は v53 の 12:00 の1時間足に含まれる。抜けも重なりも無いので switch_gap_bars・switch_overlap_bars は 0）。\n"
    "　(4) stocks-v20（株）: 下の「株〈stocks-v20〉の読み方」のとおり。03:50:00 UTC より前に書かれた株の行は前の表の足、後に書かれた行は1時間足で、どちらも食い違いではない（03:50:00 UTC は v52 が行を書けた最後と v53 が株の行を書けた最初のあいだ。上の v20 の決まり）。\n"
    "　(5) 金の3つの文は、互いの v15 の行を「ほかの行」に数えない（gold15-v20 は '1h' の1時間足の v15 の行と '30min' の行を、gold1h-v20 は '30min' の30分足の v15 の行と '15min' の行を、"
    "gold30-v20 は '1h' の1時間足の v15 の行と '15min' の行を数えない）。どれかの other_macdx_1h_rule_rows が 0 でなければ、ほかの ID の行なので、見つけたこととして書く。"
    "同じ行が2つか3つの文の数に入る（ほかの ID の '1h' の行は、gold1h-v20・gold15-v20・gold30-v20 の other_macdx_1h_rule_rows と、gold15-v20 の macdx_1h_rows_after_end_1h〈この日は全部〉に入り、"
    "13:00 UTC より後に確定したものは gold30-v20 の macdx_1h_rows_after_end_1h にも入る〈1行が4つか5つの数に入る〉。"
    "ほかの ID の '30min' の行は、gold1h-v20 と gold30-v20 の other_macdx_1h_rule_rows に入る。ほかの ID の '15min' の行は、gold15-v20 の other_macdx_1h_rule_rows だけに入る。"
    "1時間足の v15 の ID の '1h' の行で 13:00 UTC より後に確定したものは、gold30-v20 の macdx_1h_rows_after_end_1h と、gold1h-v20 の LINE〈extra、または ok で mailed although after_end〉の両方に出る〈同じ1行〉）。"
    "報告では数を足し合わせず、同じ行は1つの見つけたこととして、入った数の名前と値をすべて添えて書く。\n"
    "\n金の30分足（gold30-v20。日の鍵 20261211 から）の読み方（README v20）:\n"
    "・答えの形は gold30-v15 と同じ（下の gold30-v14 の読み方。SUMMARY は1行〈XAU/USD〉。go_live_utc・end_1h_utc・switch_gap_bars・switch_overlap_bars・macdx_1h_rows_after_end_1h がある）。"
    "go_live_utc と end_1h_utc は、どちらも 2026-12-11 13:00 のはず（go_live_utc は v54 が最初に判定した30分足の始まり、end_1h_utc は v53 が最後に判定した金の1時間足の確定。違えば、そのまま書く）。"
    "決まりは100%（v16 の読み方のとおり）。\n"
    "・switch_gap_bars と switch_overlap_bars は、どの日も 0 のはず（0 でなければ見つけたこととして書く）。"
    "macdx_1h_rows_after_end_1h（金の '1h' の macdx の行で、ID を問わず、2026-12-11 13:00 UTC より後に確定したもの）は、どの日も 0 でなければ見つけたこととして書く（v54 は金の1時間足を判定しない）。\n"
    "・other_macdx_1h_rule_rows（金の '1h'・'30min' の macdx の行のうち、'30min' の30分足の v15 の ID の行でも、'1h' の1時間足の v15 の ID の行でもないもの。96% の ID の行も入る。名前は前の版のまま）は、"
    "どの日も 0 でなければ見つけたこととして書く。金の1時間足の v15 の行（v50〜v53 の行。日の鍵 20261211 の 13:00 UTC までに確定した足の行は gold1h-v20 が数え直す）は、この数に入らない"
    "（13:00 UTC より後に確定した '1h' の行は、上の macdx_1h_rows_after_end_1h に入る）。金の '15min' の行は、gold30-v20 は数えない"
    "（日の鍵 20261211 は gold15-v20 が数える。日の鍵 20261212 からは、手順3 (d) で「照合の外のメール」として見る）。\n"
    "・gold30-v20 の購読は金の '30min' の macdx の行だけを数える。確定から送るまでの秒数（lag）は、約1分〜20分の間のはず（v54 では本番ではまだ見ていない。数字はそのまま書く）。"
    "日の鍵 20261211 だけは、13:00 UTC より前に始まる30分足の合図が not_mailable before_go_live になる（ふつう）。\n"
    "\n株（stocks-v20。日の鍵 20261211 から）の読み方（README v20）:\n"
    "・答えの形は stocks-v16 と同じ（上の stocks-v13 の読み方）。違うのは、行ごとの「その株の足」を、行が書かれた時刻（created_at。本番がその足を判定した run の時刻）で決めること: "
    "2026-12-11 03:50:00 UTC より前に書かれた行は、前の表の足（4063.T・6861.T・7974.T・8035.T・META・TSLA は1時間足、7203.T・8306.T・MSFT は30分足、7267.T・8058.T・9983.T は5分足、ほかは15分足）と"
    "その足の ID・いちばん長い足、後に書かれた行は、どの株も1時間足（stockmacd_12_26_9_w600_1h_fade100of120_in_v9、1時間まで）。"
    "interval_not_its_chart・rule_not_its_chart・closed_at_not_within_its_bar は、その時刻の足に合わない行を数える（0 でなければ見つけたこととして書く）。\n"
    "・SUMMARY の chart は、その日の行が判定された足を並べたもの（日の鍵 20261211 は、前の表の足の行と1時間足の行の両方があれば「15min,1h」「1h,5min」のように並ぶ。"
    "日の鍵 20261212 からは 1h のはず。ほかの ID の行だけの株は、その日の終わりの足）。LINE の chart は、その足の行が判定された足。\n"
    "・RUN の charts は前の表のまま（stocks-v16 と同じ）、switch_utc は 2026-12-11 03:50:00、chart_after_switch は 1h のはず（違えば、そのまま書く）。\n"
    "・確定から送るまでの秒数（lag）: 東証の1時間足は約15分（Yahoo の遅れ。2026-11-06 に1時間足で測った）、米国株は数秒〜数分。v53 の1時間足では、本番ではまだ見ていない（数字はそのまま書く）。\n"
    "\n金の30分足（gold30-v14。日の鍵 20261202 から）の読み方（README v15）:\n")

# 8. step 2 (1): the names, the day sets
rep("「文」を、手順3 の順の文の名前（pairs1h-v18・pairs4-v15・",
    "「文」を、手順3 の順の文の名前（gold30-v20・stocks-v20・gold1h-v20・gold15-v20・pairs1h-v18・pairs4-v15・")
rep("NAMES = ('pairs1h-v18', 'pairs4-v15',", "NAMES = ('gold30-v20', 'stocks-v20', 'gold1h-v20', 'gold15-v20', 'pairs1h-v18', 'pairs4-v15',")
rep("\nS = int(s)\n",
    "\nV21_FROM = 1796936400000  # v20 (signal-alerts v53・v54、金の15分足と1時間足をやめ金は30分足、株はすべて1時間足) の切り替えの日 = 2026-12-10 21:00 UTC（日の鍵 20261211。"
    "金は gold1h-v20・gold15-v20・gold30-v20、株は stocks-v20）\n"
    "V22_FROM = 1797022800000  # v20 の切り替えの日の次の日 = 2026-12-11 21:00 UTC（日の鍵 20261212。金は gold30-v20 だけ、株は stocks-v20）\n"
    "S = int(s)\n")
rep("else: send = ('pairs1h-v18', 'gold1h-v17', 'gold15-v19', 'stocks-v16')\n",
    "elif S < V21_FROM: send = ('pairs1h-v18', 'gold1h-v17', 'gold15-v19', 'stocks-v16')\n"
    "elif S < V22_FROM: send = ('pairs1h-v18', 'gold1h-v20', 'gold15-v20', 'gold30-v20', 'stocks-v20')\n"
    "else: send = ('pairs1h-v18', 'gold30-v20', 'stocks-v20')\n")

# 9. step 2 (3): the RUN rows
rep("gold15-v19 は gold15.sql v19、stocks-v16 は stocks.sql v16、",
    "gold15-v19 は gold15.sql v19、gold1h-v20 は gold1h.sql v20、gold15-v20 は gold15.sql v20、gold30-v20 は gold30.sql v20、stocks-v16 は stocks.sql v16、stocks-v20 は stocks.sql v20、")
rep("gold15-v19 は 2026-12-10 09:30（end_1h_utc も 2026-12-10 09:30）のはず（違えば、そのまま書く）。",
    "gold15-v19 は 2026-12-10 09:30（end_1h_utc も 2026-12-10 09:30）、gold1h-v20 は 2026-12-07 14:00（chart_end_utc は 2026-12-11 13:00）、"
    "gold15-v20 は 2026-12-10 09:30（end_1h_utc も 2026-12-10 09:30、chart_end_utc は 2026-12-11 03:30）、gold30-v20 は 2026-12-11 13:00（end_1h_utc も 2026-12-11 13:00）のはず（違えば、そのまま書く）。")
rep("charts は stocks-v13 と同じのはず。stocks-v13 の RUN は、",
    "charts は stocks-v13 と同じのはず。stocks-v20 の RUN は、rule・rule_1h・rule_5min・rule_30min・charts が stocks-v16 と同じ（charts は切り替えの前の表）で、"
    "switch_utc が 2026-12-11 03:50:00、chart_after_switch が 1h のはず。stocks-v13 の RUN は、")

# 10. step 3: the order, Tuesday 12/15, (d)'s watched groups
rep("・日の鍵 20261210 以後（v19）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v17）→ (b3) 金の15分足（gold15-v19）→ (s) 株（stocks-v16）。\n",
    "・日の鍵 20261212 以後（v20）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の30分足（gold30-v20）→ (s) 株（stocks-v20）。\n"
    "・日の鍵 20261211（v20 の切り替えの日）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v20）→ (b3) 金の15分足（gold15-v20）→ (b4) 金の30分足（gold30-v20）→ (s) 株（stocks-v20）。\n"
    "・日の鍵 20261210（v19）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v17）→ (b3) 金の15分足（gold15-v19）→ (s) 株（stocks-v16）。\n")
rep("火曜 12/15 の「先週金曜」は日の鍵 20261211〈v19 の日〉）。", "火曜 12/15 の「先週金曜」は日の鍵 20261211〈v20 の切り替えの日〉）。")
rep("XAU/USD の interval 30min・macdx_12_26_9_w600_30min_fade100of120_in_v15（日の鍵 20261207 の、2026-12-07 15:00 UTC までに確定した足だけ）",
    "XAU/USD の interval 30min・macdx_12_26_9_w600_30min_fade100of120_in_v15（日の鍵 20261207 の、2026-12-07 15:00 UTC までに確定した足と、2026-12-11 13:00 UTC に始まる足から〈v20〉）")
rep("XAU/USD の interval 1h・macdx_12_26_9_w600_1h_fade100of120_in_v15（2026-12-07 14:00 UTC に始まる足から）",
    "XAU/USD の interval 1h・macdx_12_26_9_w600_1h_fade100of120_in_v15（2026-12-07 14:00 UTC に始まる足から、2026-12-11 13:00 UTC に確定した足まで）")
rep("XAU/USD の interval 15min・macdx_12_26_9_w600_15min_fade100of120_in_v15（2026-12-10 09:30 UTC に始まる足から。",
    "XAU/USD の interval 15min・macdx_12_26_9_w600_15min_fade100of120_in_v15（2026-12-10 09:30 UTC に始まる足から、2026-12-11 03:30 UTC に確定した足まで。")
rep("ほかの株の interval 15min・stockmacd_12_26_9_w600_15min_fade100of120_in_v9（96% の ID の行は、照合の外のメールとして書く）",
    "ほかの株の interval 15min・stockmacd_12_26_9_w600_15min_fade100of120_in_v9（ここまでの株の組は、日の鍵 20261210 までと、日の鍵 20261211 の 03:50:00 UTC より前に書かれた行。"
    "日の鍵 20261211 の 03:50:00 UTC 以後に書かれた行と、日の鍵 20261212 からは、どの株も interval 1h・stockmacd_12_26_9_w600_1h_fade100of120_in_v9〈v20〉。"
    "この問い合わせは書かれた時刻を読まないので、日の鍵 20261211 は、株の組の時刻の分け方は stocks-v20 で確かめる。96% の ID の行は、照合の外のメールとして書く）")

# 11. Saturday mornings: the last judgeable bars (30 minutes; key 20261211)
rep("（最後に判定できる足は、1時間足は金曜 19:00 UTC、15分足は金曜 20:30 UTC に始まる足）。",
    "（最後に判定できる足は、1時間足は金曜 19:00 UTC、15分足は金曜 20:30 UTC、30分足は金曜 20:00 UTC に始まる足。"
    "日の鍵 20261211〈金曜 2026-12-11〉は、1時間足は 12:00 UTC、15分足は 03:15 UTC に始まる足まで。v20）。")

# 12. step 4: bar lengths, SUMMARY rows, the fields, the lag, the reasons
rep("gold15-v19 は15分後、gold30-v14・gold30-v15 は30分後、pairs1h-v11・pairs1h-v18・gold-v11・gold1h-v17 は1時間後",
    "gold15-v19・gold15-v20 は15分後、gold30-v14・gold30-v15・gold30-v20 は30分後、pairs1h-v11・pairs1h-v18・gold-v11・gold1h-v17・gold1h-v20 は1時間後")
rep("金は gold-v11 も gold30-v14 も gold30-v15 も gold1h-v17 も gold15-v19 も1行",
    "金は gold-v11 も gold30-v14 も gold30-v15 も gold1h-v17 も gold15-v19 も gold1h-v20 も gold15-v20 も gold30-v20 も1行")
rep("pairs-v12・eurjpy15-v12・gold30-v14・gold15-v19 だけ: macdx_1h_rows_after_end_1h, go_live_utc, end_1h_utc, switch_gap_bars, switch_overlap_bars。",
    "pairs-v12・eurjpy15-v12・gold30-v14・gold15-v19（と、それを元にした gold30-v15・gold15-v20・gold30-v20）だけ: macdx_1h_rows_after_end_1h, go_live_utc, end_1h_utc, switch_gap_bars, switch_overlap_bars。"
    "gold1h-v20・gold15-v20 の RUN には chart_end_utc もある（本番がその時間足の判定をやめた時刻。それより後に確定する足は after_end）。")
rep("金は約1分がふつう〈金の15分足〈gold15-v19〉は約1分〜14分のはず。本番ではまだ見ていない〉",
    "金は約1分がふつう〈金の15分足〈gold15-v19・gold15-v20〉は約1分〜14分のはず。本番ではまだ見ていない。金の30分足〈gold30-v20〉は約1分〜20分のはず。v54 では本番ではまだ見ていない〉")
rep("gold15-v19 は 2026-12-10 09:30 UTC より前に始まる足／no_subscription／",
    "gold15-v19 は 2026-12-10 09:30 UTC、gold30-v20 は 2026-12-11 13:00 UTC より前に始まる足／"
    "after_end＝gold1h-v20・gold15-v20 で、本番がその時間足の判定をやめた後に確定する足〈gold1h-v20 は 2026-12-11 13:00 UTC、gold15-v20 は 2026-12-11 03:30 UTC より後に確定する足。"
    "メールが出ないのが決まりどおりで、missing ではない〉／no_subscription／")

# 12b. step 4's shares paragraph: where stocks-v20's charts are
rep("stocks-v12 は15分足）: 足を保存していないので",
    "stocks-v12 は15分足。stocks-v20 は、上の「株〈stocks-v20〉の読み方」のとおり〈2026-12-11 03:50:00 UTC から後に書かれた行は、どの株も1時間足。"
    "SUMMARY の chart は、その日の行が判定された足を並べたもの〉）: 足を保存していないので")

# 13. step 5: the interval of net._http_response for gold's charts
rep("金は1時間足（gold-v11・gold1h-v17 の足）なら '1h'、15分足（gold15-v19 の足。2026-12-10 09:30 UTC に始まる足から。金の1時間足とは別の記録で、interval で分かれる）なら '15min'、"
    "30分足（gold30-v14・gold30-v15 の足）なら '30min'（2026-12-07 14:00 UTC と 14:30 UTC に始まる30分足は v49 の '30min'、14:00 UTC に始まる1時間足は v50 の '1h'）。",
    "金は1時間足（gold-v11・gold1h-v17・gold1h-v20 の足）なら '1h'、15分足（gold15-v19・gold15-v20 の足。2026-12-10 09:30 UTC に始まる足から 2026-12-11 03:30 UTC に確定した足まで。"
    "金の1時間足とは別の記録で、interval で分かれる）なら '15min'、30分足（gold30-v14・gold30-v15・gold30-v20 の足）なら '30min'"
    "（2026-12-07 14:00 UTC と 14:30 UTC に始まる30分足は v49 の '30min'、14:00 UTC に始まる1時間足は v50 の '1h'。"
    "2026-12-11 は、13:00 UTC に確定した1時間足までが v53 の '1h'、13:00 UTC に始まる30分足からが v54 の '30min'）。")

# 14. step 6: the line limit, the statements used, the gold lines, the other-rows lines, the shares' line, the fixed sentences, what is not measured
rep("ふつうの日は16行まで（日の鍵 20261210 からは、金の15分足の2行を足して18行まで）、",
    "ふつうの日は16行まで（日の鍵 20261210 は、金の15分足の2行を足して18行まで）、")
rep("と5ペアの切り替えの日〈日の鍵 20261208〉は25行まで。",
    "と5ペアの切り替えの日〈日の鍵 20261208〉と金と株の切り替えの日〈日の鍵 20261211。それを「先週金曜」として読む火曜 12/15 も。先週金曜の分は、その日の金の3行と株の切り替えを、別々の行に書いてよい〉は25行まで。")
rep("例: 日の鍵 20261210 以後は pairs1h.sql v18・gold1h.sql v17・gold15.sql v19・stocks.sql v16。",
    "例: 日の鍵 20261212 以後は pairs1h.sql v18・gold30.sql v20・stocks.sql v20。"
    "日の鍵 20261211 は pairs1h.sql v18・gold1h.sql v20・gold15.sql v20・gold30.sql v20・stocks.sql v20。"
    "日の鍵 20261210 は pairs1h.sql v18・gold1h.sql v17・gold15.sql v19・stocks.sql v16。")
rep("金も同じ形で1行（日の鍵 20261210 からは「金（1時間足）」〈gold1h-v17〉と「金（15分足）」〈gold15-v19〉の2行",
    "金も同じ形で1行（日の鍵 20261212 からは「金（30分足）」〈gold30-v20〉。"
    "日の鍵 20261211〈v20 の切り替えの日〉は「金（1時間足。2026-12-11 13:00 UTC までに確定した足）」〈gold1h-v20〉・「金（15分足。2026-12-11 03:30 UTC までに確定した足）」〈gold15-v20〉・"
    "「金（30分足。2026-12-11 13:00 UTC に始まる足から）」〈gold30-v20〉の3行〈1時間足と15分足の、判定をやめた後に確定する足の合図は「仕組み上出せない〈after_end。切り替えの後で、"
    "メールが出ないのが決まりどおり〉」に入れ、足りない（missing）には数えない。保存足が止まって数えられなければ、そう書く〈上の「v20 の切り替えの日の読み方」(1)〉。"
    "30分足の 13:00 UTC より前に始まる足の合図は「仕組み上出せない〈before_go_live〉」に入る〉。"
    "日の鍵 20261210 は「金（1時間足）」〈gold1h-v17〉と「金（15分足）」〈gold15-v19〉の2行")
rep("日の鍵 20261208 からは、gold1h-v17 の SUMMARY の other_macdx_1h_rule_rows が 0 なら「金の1時間足: ほかの ID の行・30分足の行: なし」と1行。",
    "日の鍵 20261208 から 20261210 までは、gold1h-v17 の SUMMARY の other_macdx_1h_rule_rows が 0 なら「金の1時間足: ほかの ID の行・30分足の行: なし」と1行"
    "（日の鍵 20261211 は gold1h-v20 で「金の1時間足: ほかの ID の行: なし」。v54 の30分足の v15 の行は数えない）。")
rep("日の鍵 20261210 からは、gold15-v19 の SUMMARY の other_macdx_1h_rule_rows・",
    "日の鍵 20261210 は gold15-v19、日の鍵 20261211 は gold15-v20 の SUMMARY の other_macdx_1h_rule_rows・")
rep("gold30-v14（日の鍵 20261207 は gold30-v15）の SUMMARY の macdx_1h_rows_after_end_1h",
    "gold30-v14（日の鍵 20261207 は gold30-v15、日の鍵 20261211 からは gold30-v20）の SUMMARY の macdx_1h_rows_after_end_1h")
rep("（日の鍵 20261207 は、上の「金の1時間足に戻した日の読み方」のとおり）。日の鍵 20261208 から",
    "（日の鍵 20261207 は、上の「金の1時間足に戻した日の読み方」のとおり。gold30-v20 の「切り替えの後」は 2026-12-11 13:00 UTC の後）。日の鍵 20261208 から")
rep("株: 行どうしの確かめの結果を1〜2行（メールのあった株・その足〈1時間足・30分足・5分足の株は、その足〉・",
    "株: 行どうしの確かめの結果を1〜2行（メールのあった株・その足〈1時間足・30分足・5分足の株は、その足。日の鍵 20261211 からは stocks-v20 で、"
    "2026-12-11 03:50:00 UTC から後に書かれた行はどの株も1時間足。日の鍵 20261211 は、その前に書かれた行は前の表の足〉・")
rep("gold1h-v17 を送るはずの日（日の鍵 20261207 から）に送らなかった日は、",
    "gold1h-v17 を送るはずの日（日の鍵 20261207 から 20261210 まで）に送らなかった日は、")
rep("gold15-v19 を送るはずの日（日の鍵 20261210 から）に送らなかった日は、次の文をそのまま書く。「金の新しい形（15分足・確定100%・逆張り）の判定は数え直していません」。",
    "gold15-v19 を送るはずの日（日の鍵 20261210）に送らなかった日は、次の文をそのまま書く。「金の新しい形（15分足・確定100%・逆張り）の判定は数え直していません」。"
    "gold30-v20 を送るはずの日（日の鍵 20261211 から）に送らなかった日は、次の文をそのまま書く。「金の新しい形（30分足・確定100%・逆張り）の判定は数え直していません」。"
    "gold1h-v20 を送るはずの日（日の鍵 20261211）に送らなかった日は、次の文をそのまま書く。「金の1時間足（2026-12-11 13:00 UTC までに確定した足）の判定は数え直していません」。"
    "gold15-v20 を送るはずの日（日の鍵 20261211）に送らなかった日は、次の文をそのまま書く。「金の15分足（2026-12-11 03:30 UTC までに確定した足）の判定は数え直していません」。"
    "stocks-v20 を送るはずの日（日の鍵 20261211 から）に送らなかった日は、次の文をそのまま書く。「株の行どうしの確かめ（すべて1時間足にした後の形）はしていません」。")
rep("金の15分足を足した後も、何も測っていない）。",
    "金の15分足を足した後も、金の15分足をやめて株をすべて1時間足にした後も、金を30分足だけにした後も、何も測っていない）。")

with open(out, "w", encoding="utf-8") as f:
    f.write(s)
print(f"wrote {out}: {len(s)} characters")
