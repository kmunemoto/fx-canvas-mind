"""prompt-v18 from prompt-v17 (README v18.5): the five pairs on their 1-hour chart (signal-alerts v51), and the v17 review's fixes 1 and 3
(the key 20261207 gold30-v15 reading; step 5's interval by chart). Each replacement found exactly the counted number of times.
usage: python3 -I mkprompt18.py IN OUT"""
import sys

src, out = sys.argv[1:3]
s = open(src, encoding="utf-8").read()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f"{n} x {old[:90]!r} (want {count})")
    s = s.replace(old, new)


# 1. the header
rep("〈v17。signal-alerts v50。日の鍵 20261207 が金の切り替えの日。決まりは100%のまま〉。ほかの時間足は下の v13〜v15 のまま。",
    "〈v17。signal-alerts v50。日の鍵 20261207 が金の切り替えの日。決まりは100%のまま〉。5ペア（USD/JPY・EUR/JPY・AUD/JPY・EUR/USD・AUD/USD）は、2026-12-08 10:00 UTC（1796724000000）に始まる1時間足から、5ペアとも1時間足で判定する〈v18。signal-alerts v51。日の鍵 20261208 が5ペアの切り替えの日。決まりは100%のまま〉。株と、それより前の日の時間足は、下の v13〜v15 のとおり。")

# 2. the rules: the v18 bullet first
rep("見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17）:\n",
    "見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160・§8.161、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18）:\n"
    "・v18（5ペアを1時間足に。signal-alerts v51。オーナーの「FX の通貨の判断を全部1時間足に変更して」〈2026-12-08〉。測らずに入れた）: 5ペアとも、2026-12-08 10:00 UTC（1796724000000）に始まる1時間足から、1時間足で判定する。"
    "決まりは v16 と同じ100%で、足が1時間足（新しい120本は120時間）。入りの値段はその足の終値の売値（売り）・買値（買い）。足は GMO の1時間足（本番が日のファイルを読み、終わった日のファイルを public.gmo_kline_files の '1hour' に置く。"
    "v40〜v42 が EUR/JPY・AUD/JPY・EUR/USD を読んだのと同じ読み方）。足の確定の直後と3分後・5分後に読まれる（毎時0分・3分・5分）。"
    "ルール ID macdx_12_26_9_w600_1h_fade100of120_in_v15（interval 1h。金の1時間足〈v17〉と同じ ID で、行の pair で分かれる。5ペアのこの ID の行は、v51 より前には無い）。"
    "購読は5ペアの '1h' の macdx の行（EUR/JPY・AUD/JPY・EUR/USD は v40〜v42 から残っていた行、USD/JPY・AUD/USD は v51 を出した時に足した行。'5min'・'15min' の行は残っていて、v51 は読まない。食い違いではない）。"
    "数え直しは pairs1h-v18.min.sql（約2.7万字。pairs1h-v11 の文の銘柄の表を5ペアにし、0.96 を 1 に、ID・RUN の名前・始まりの時刻を v51 のものにし、ほかの macdx の行をどの足でも数えるようにしたもの。README v18）。"
    "v50 が判定した最後の足は、4ペアの5分足が 2026-12-08 10:25 UTC に始まる足（10:30 に確定）、EUR/JPY の15分足が 10:15 UTC に始まる足（10:30 に確定）。"
    "日の鍵 20261208（5ペアの切り替えの日）だけは pairs4-v15.min.sql・eurjpy15-v15.min.sql・pairs1h-v18.min.sql を送る（下の「5ペアを1時間足にした日の読み方」）。日の鍵 20261209 からは、ペアは pairs1h-v18 だけを送る。"
    "5ペアの1時間足の100%の決まりは、まだ何も測っていない（メールにも画面にもそう書いてある）。\n")

# 3. which statements for which day (the rules' list)
rep("START_MS が 1796677200000 以上（日の鍵 20261208 以後。v17）なら pairs4-v15・eurjpy15-v15・gold1h-v17・stocks-v16。",
    "START_MS が 1796763600000 以上（日の鍵 20261209 以後。v18）なら pairs1h-v18・gold1h-v17・stocks-v16。"
    "1796677200000 以上 1796763600000 未満（日の鍵 20261208。v17 の金で、5ペアの切り替えの日）なら pairs4-v15・eurjpy15-v15・pairs1h-v18・gold1h-v17・stocks-v16。")

# 4. the v16 reading: the switch day of the pairs
rep("日の鍵 20261207 以後の日（v16。日の鍵 20261208 からの金は v17 の gold1h-v17。下の「金の1時間足〈gold1h-v17〉の読み方」）の読み方（README v16）:",
    "日の鍵 20261207 以後の日（v16。日の鍵 20261208 からの金は v17 の gold1h-v17。下の「金の1時間足〈gold1h-v17〉の読み方」。"
    "日の鍵 20261208 からの5ペアの1時間足は v18 の pairs1h-v18。下の「5ペアの1時間足〈pairs1h-v18〉の読み方」。pairs4-v15・eurjpy15-v15 は日の鍵 20261208 まで）の読み方（README v16）:")
rep("v49 は 96% の ID を書かないので、日の鍵 20261207 以後は、どれも 0 でなければ見つけたこととして書く。",
    "v49 は 96% の ID を書かないので、日の鍵 20261207 以後は、どれも 0 でなければ見つけたこととして書く（ただし、日の鍵 20261208 の pairs4-v15・eurjpy15-v15 は、下の「5ペアを1時間足にした日の読み方」のとおり）。")
rep("（0 でなければ見つけたこととして書く。ただし、日の鍵 20261207 の gold30-v15 の macdx_1h_rows_after_end_1h は、下の「金の1時間足に戻した日の読み方」のとおり）。",
    "（0 でなければ見つけたこととして書く。ただし、日の鍵 20261207 の gold30-v15 の macdx_1h_rows_after_end_1h は、下の「金の1時間足に戻した日の読み方」のとおり。日の鍵 20261208 の eurjpy15-v15 の macdx_1h_rows_after_end_1h は、下の「5ペアを1時間足にした日の読み方」のとおり）。")

# 5. the v17 review's fix 1: key 20261207's gold30-v15 (STALE_ROW, but the lines before the switch are recounted)
rep("v50 は金の '30min' の保存足を書かないので、gold30-v15 はその日 STALE_ROW（保存足 '30min' がその日の最後の足まで届いていない）になると考えている（確かめてはいない）。そのときは「金の30分足（切り替えの前）は、保存足が切り替えで止まったので数え直せていない（確認できず）」と書く。",
    "v50 は金の '30min' の保存足を書かないので（その行は 2026-12-07 15:01 UTC に読まれたのが最後で、いちばん新しい足は 14:30 UTC に始まる足。README v17.4）、gold30-v15 の金の SUMMARY はその日 STALE_ROW（保存足 '30min' がその日の最後の足まで届いていない）になる（attention に judgeable_hours_without_a_bar・last_day_bar_not_at_day_end が出る）。"
    "ただし LINE は SUMMARY の verdict によらず出るので、14:30 UTC に始まる足までの30分足（切り替えの前）は数え直されていて、その LINE はほかの日と同じに読む。"
    "切り替えの後（15:00 UTC 以後に始まる30分足）は保存足が無く LINE が出ないので、その合図の数は数えられない。そのときは、上の1行を「切り替えの後の金の30分足の合図: 数えられない（v50 で1時間足に戻したので、30分足の保存足が止まった。30分足のメールは出ないのが決まりどおり）」と書く（0件と書かない）。"
    "この日の gold30-v15 の STALE_ROW は、「切り替えの前の30分足は数え直した。切り替えの後は保存足が無く数え直せない」と書く。")
rep("、その後に「切り替えの後の金の30分足の合図: ◯件（v50 で1時間足に戻したので、30分足のメールは出ないのが決まりどおり）」の1行を書く。",
    "、その後に、上の「金の1時間足に戻した日の読み方」の「切り替えの後の金の30分足の合図」の1行を書く（保存足が止まっていれば「数えられない」）。")

# 6. the reading of pairs1h-v18 and of the pairs' switch day (before gold30-v14's)
rep("\n金の30分足（gold30-v14。日の鍵 20261202 から）の読み方（README v15）:\n",
    "\n5ペアの1時間足（pairs1h-v18。日の鍵 20261208 から）の読み方（README v18）:\n"
    "・答えの形は pairs1h-v11 と同じ（SUMMARY は5行〈USD/JPY・EUR/JPY・AUD/JPY・EUR/USD・AUD/USD〉。RUN にほかの数は無い。switch_ の値と end_1h_utc は無い）。"
    "RUN の go_live_utc は 2026-12-08 10:00 のはず（違えば、そのまま書く）。決まりは100%（v16 の読み方のとおり、band_bars は青い線が枠の端そのものだった足の数、mark は端そのもの）。\n"
    "・other_macdx_1h_rule_rows（その銘柄の macdx の行で、interval 1h の v15 の ID でないもの。足は問わない。名前は前の版のまま）は、日の鍵 20261209 以後は 0 でなければ見つけたこととして書く（切り替えの日は下のとおり）。\n"
    "・pairs1h-v18 の購読は5ペアの '1h' の macdx の行だけを数える（'5min'・'15min' の行は v51 が読まず、数えない）。"
    "確定から送るまでの秒数（lag）は、数秒〜約5分のはず（足の確定の直後・3分後・5分後の読みで判定するため。本番ではまだ見ていない。数字はそのまま書く）。\n"
    "・pairs1h-v18 の history_files_missing と NO_DATA は、pairs-v13 の読み方（上の v13 の点と、手順3 の後の「土曜の朝」「火〜金曜の朝に FX のペアが NO_DATA のとき」）と同じに読む（ファイルは1時間足。no_data_why は「no BID/ASK 1hour file ...」）。\n"
    "・5ペアを1時間足にした日（日の鍵 20261208）の読み方（README v18.1）: v50 が判定した最後の足は、4ペア（USD/JPY・AUD/JPY・EUR/USD・AUD/USD）の5分足が 2026-12-08 10:25 UTC に始まる足、EUR/JPY の15分足が 10:15 UTC に始まる足（どちらも 10:30 UTC に確定）。"
    "v51 が最初に判定した1時間足は、5ペアとも 10:00 UTC に始まる足（11:00 UTC に確定）。10:00〜10:30 UTC は、v50 の5分足・15分足と v51 の1時間足の両方で判定された。\n"
    "　(1) pairs4-v15 の LINE のうち bar_open_utc が 2026-12-08 10:30 以後の5分足の行と、eurjpy15-v15 の LINE のうち bar_open_utc が 2026-12-08 10:30 以後の15分足の行は、v51 が4ペアの5分足と EUR/JPY の15分足をもう判定しないためのもので、食い違いではない（missing になり、そのためその銘柄の SUMMARY は CHECK になる）。"
    "その数を「切り替えの後の4ペアの5分足と EUR/JPY の15分足の合図: ◯件（v51 で1時間足に移したので、5分足・15分足のメールは出ないのが決まりどおり）」と1行で書き、足りない（missing）には数えない。それより前に始まる5分足・15分足の行は、ほかの日と同じに読む。"
    "SUMMARY の数は1日の全部を数えているので、報告の4ペアの5分足・EUR/JPY の15分足の行（手順6）の合図（expected_fires）と足りない（missing）は、SUMMARY の数をそのまま写さず、その銘柄の bar_open_utc が 2026-12-08 10:30 以後の missing の LINE の数を引いて書く"
    "（メール・一致・出せない・余分は SUMMARY のまま。10:30 以後に missing でない LINE〈ok・extra など〉があれば、v51 が5分足・15分足の行を書いたことになるので、見つけたこととして書く）。\n"
    "　(2) v51 は4ペアの5分足と EUR/JPY の15分足を読まないので、その日の5分足・15分足の日のファイルは、表に入っていないことがある（入るのは、ほかの読み込みがその足の日のファイルを取った時だけ。確かめていない）。"
    "そのときの pairs4-v15・eurjpy15-v15 の「no BID/ASK 5min file ...」「no BID/ASK 15min file ...」の NO_DATA は想定外と書かず、「v51 がその足をもう読まないので、ファイルが入っていない（確認できず）」と書き、その銘柄のその日の、切り替えの前の5分足・15分足のメールは数え直していない（あとで数え直す日は無い）と書く。"
    "そのときは、(1) の切り替えの後の合図の数も「数えられない」と書く（0件と書かない）。\n"
    "　(3) pairs1h-v18 の、2026-12-08 10:00 UTC より前に始まる1時間足の合図は not_mailable before_go_live になる（ふつう）。\n"
    "　(4) その日だけは、次の数は相手の文が数え直す行も数えるので、相手の数と同じなら見つけたことにしない（違えば、両方の数を書く）: "
    "pairs1h-v18 の各銘柄の other_macdx_1h_rule_rows（その銘柄の v50 の5分足・15分足の行も数える）＝ 4ペアは pairs4-v15 のその銘柄の mail_rows、EUR/JPY は eurjpy15-v15 の mail_rows（相手の文が NO_DATA でも、その SUMMARY の mail_rows は数えてある。答えが無い時は、手順3 (d) のその銘柄の 5min・15min の mail_rows）。"
    "pairs4-v15 の各銘柄の other_macdx_1h_rule_rows（その銘柄の v51 の1時間足の行も数える）＝ pairs1h-v18 のその銘柄の mail_rows。pairs4-v15 の RUN の macdx_rows_not_5min（4ペアの5分足でない行）＝ pairs1h-v18 の4ペアの mail_rows の合計。"
    "eurjpy15-v15 の other_macdx_1h_rule_rows と macdx_1h_rows_after_end_1h（EUR/JPY の v51 の1時間足の行も数える）＝ どちらも pairs1h-v18 の EUR/JPY の mail_rows。\n"
    "\n金の30分足（gold30-v14。日の鍵 20261202 から）の読み方（README v15）:\n")

# 7. step 2 (1): the names and the day sets
rep("「文」を、手順3 の順の文の名前（pairs4-v15・eurjpy15-v15・gold1h-v17・",
    "「文」を、手順3 の順の文の名前（pairs1h-v18・pairs4-v15・eurjpy15-v15・gold1h-v17・")
rep("NAMES = ('pairs4-v15', 'eurjpy15-v15', 'gold1h-v17',",
    "NAMES = ('pairs1h-v18', 'pairs4-v15', 'eurjpy15-v15', 'gold1h-v17',")
rep("V18_FROM = 1796677200000  # v17 (signal-alerts v50、金を1時間足に戻した) の切り替えの日の次の日 = 2026-12-07 21:00 UTC（日の鍵 20261208。金は gold1h-v17 だけ）\n",
    "V18_FROM = 1796677200000  # v17 (signal-alerts v50、金を1時間足に戻した) の切り替えの日の次の日 = 2026-12-07 21:00 UTC（日の鍵 20261208。金は gold1h-v17 だけ。5ペアの切り替えの日）\n"
    "V19_FROM = 1796763600000  # v18 (signal-alerts v51、5ペアを1時間足に) の切り替えの日の次の日 = 2026-12-08 21:00 UTC（日の鍵 20261209。ペアは pairs1h-v18 だけ）\n")
rep("else: send = ('pairs4-v15', 'eurjpy15-v15', 'gold1h-v17', 'stocks-v16')\n",
    "elif S < V19_FROM: send = ('pairs4-v15', 'eurjpy15-v15', 'pairs1h-v18', 'gold1h-v17', 'stocks-v16')\n"
    "else: send = ('pairs1h-v18', 'gold1h-v17', 'stocks-v16')\n")

# 8. step 2 (3): the RUN row
rep("sql が ① の文に合うもの（pairs4-v15 は pairs4.sql v15、",
    "sql が ① の文に合うもの（pairs1h-v18 は pairs1h.sql v18、pairs4-v15 は pairs4.sql v15、")
rep("gold1h-v17 は 2026-12-07 14:00 のはず（違えば、そのまま書く）。stocks-v16 の RUN は",
    "gold1h-v17 は 2026-12-07 14:00、pairs1h-v18 は 2026-12-08 10:00 のはず（違えば、そのまま書く）。stocks-v16 の RUN は")

# 9. step 3: the order
rep("・日の鍵 20261208 以後（v17）: (a) 4ペアの5分足（pairs4-v15）→ (a3) EUR/JPY の15分足（eurjpy15-v15）→ (b) 金の1時間足（gold1h-v17）→ (s) 株（stocks-v16）。\n",
    "・日の鍵 20261209 以後（v18）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v17）→ (s) 株（stocks-v16）。\n"
    "・日の鍵 20261208（v17 の金。5ペアの切り替えの日）: (a) 4ペアの5分足（pairs4-v15）→ (a3) EUR/JPY の15分足（eurjpy15-v15）→ (a4) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v17）→ (s) 株（stocks-v16）。\n")
rep("「先週金曜」は日の鍵 20261204〈96% の日〉）。",
    "「先週金曜」は日の鍵 20261204〈96% の日〉。火曜 12/15 の「先週金曜」は日の鍵 20261211〈v18 の日〉）。")

# 10. step 3 (d): the rows the check covers
rep("見ている組は、日の鍵 20261207 以後の日（v16）: USD/JPY・AUD/JPY・EUR/USD・AUD/USD の interval 5min・macdx_12_26_9_w600_5min_fade100of120_in_v15、EUR/JPY の interval 15min・macdx_12_26_9_w600_15min_fade100of120_in_v15、",
    "見ている組は、日の鍵 20261207 以後の日（v16）: USD/JPY・AUD/JPY・EUR/USD・AUD/USD の interval 5min・macdx_12_26_9_w600_5min_fade100of120_in_v15 と、EUR/JPY の interval 15min・macdx_12_26_9_w600_15min_fade100of120_in_v15（どちらも日の鍵 20261208 は 2026-12-08 10:30 UTC より前に始まる足だけ。日の鍵 20261209 からは無いはず）、"
    "USD/JPY・EUR/JPY・AUD/JPY・EUR/USD・AUD/USD の interval 1h・macdx_12_26_9_w600_1h_fade100of120_in_v15（2026-12-08 10:00 UTC に始まる足から）、")

# 11. Saturday mornings
rep("なので pairs4-v15・eurjpy15-v15・pairs4-v13・",
    "なので pairs1h-v18・pairs4-v15・eurjpy15-v15・pairs4-v13・")

# 12. step 4
rep("pairs1h-v11・gold-v11・gold1h-v17 は1時間後。日本時間は +9時間）。",
    "pairs1h-v11・pairs1h-v18・gold-v11・gold1h-v17 は1時間後。日本時間は +9時間）。")
rep("pairs1h-v11 は3行、金は",
    "pairs1h-v11 は3行、pairs1h-v18 は5行、金は")
rep("lag_min_s・lag_max_s（確定から送るまでの秒数。ペアは数秒、金は約1分がふつう）",
    "lag_min_s・lag_max_s（確定から送るまでの秒数。ペアの5分足・15分足は数秒、ペアの1時間足〈pairs1h-v18〉は数秒〜約5分〈本番ではまだ見ていない〉、金は約1分がふつう）")
rep("gold1h-v17 は 2026-12-07 14:00 UTC より前に始まる足／no_subscription",
    "gold1h-v17 は 2026-12-07 14:00 UTC、pairs1h-v18 は 2026-12-08 10:00 UTC より前に始まる足／no_subscription")

# 13. step 5: the interval by chart (the v17 review's fix 3)
rep("IV を、EUR/JPY は 2026-11-30 14:45 UTC 以後に始まる足なら '15min'（v46）、ほかは 日の鍵 20261130 以後は5ペアが '5min'、日の鍵 20261127 までは USD/JPY・AUD/USD が '15min'、ほかのペアは '1h'、金は 2026-12-07 14:00 UTC 以後に始まる足なら '1h'（v50）、2026-12-02 09:30 UTC 以後でそれより前に始まる足なら '30min'（v48・v49）、それより前は '1h' に。",
    "IV を、調べる足の時間足（その足を数え直した文の足）に。ペアは5分足なら '5min'、15分足なら '15min'、1時間足なら '1h'（5ペアの1時間足〈v51〉は 2026-12-08 10:00 UTC に始まる足から。4ペアの5分足と EUR/JPY の15分足〈v50〉は 10:30 UTC より前に始まる足まで。その間の足はどちらの記録にもある）。"
    "金は1時間足（gold-v11・gold1h-v17 の足）なら '1h'、30分足（gold30-v14・gold30-v15 の足）なら '30min'（2026-12-07 14:00 UTC と 14:30 UTC に始まる30分足は v49 の '30min'、14:00 UTC に始まる1時間足は v50 の '1h'）。")

# 14. step 6: the report
rep("金の切り替えの日〈日の鍵 20261202・20261207〉は25行まで。",
    "金の切り替えの日〈日の鍵 20261202・20261207〉と5ペアの切り替えの日〈日の鍵 20261208〉は25行まで。")
rep("例: 日の鍵 20261208 以後は pairs4.sql v15・eurjpy15.sql v15・gold1h.sql v17・stocks.sql v16。",
    "例: 日の鍵 20261209 以後は pairs1h.sql v18・gold1h.sql v17・stocks.sql v16。日の鍵 20261208 は pairs4.sql v15・eurjpy15.sql v15・pairs1h.sql v18・gold1h.sql v17・stocks.sql v16。")
rep("\n（日の鍵 20261127 までの日は、USD/JPY・AUD/USD を15分足、",
    "\n（日の鍵 20261209 からは、5ペアを1時間足〈pairs1h-v18〉として、USD/JPY（1時間足）・EUR/JPY（1時間足）・AUD/JPY（1時間足）・EUR/USD（1時間足）・AUD/USD（1時間足）を同じ形で1行ずつ書く。"
    "1時間足は合図が少ないので、合図があれば1件ずつ、売り/買い・◯/◯ ◯:◯◯ の足〈日本時間〉・確定から◯.◯秒・入りの値段。"
    "5ペアの切り替えの日〈日の鍵 20261208〉だけは、4ペアの5分足〈pairs4-v15。2026-12-08 10:30 UTC より前に始まる足〉と EUR/JPY の15分足〈eurjpy15-v15。同じ〉を上の形で書き〈合図と足りないの数は、上の「5ペアを1時間足にした日の読み方」(1) のとおり、切り替えの後の missing の LINE を引いた数〉、"
    "続けて5ペアの1時間足〈pairs1h-v18。2026-12-08 10:00 UTC に始まる足から〉を書き〈合図の無い銘柄は「合図0件」とまとめてよい〉、"
    "その後に「切り替えの後の4ペアの5分足と EUR/JPY の15分足の合図」の1行を書く〈上の「5ペアを1時間足にした日の読み方」のとおり〉。）\n"
    "（日の鍵 20261127 までの日は、USD/JPY・AUD/USD を15分足、")
rep("pairs-v13（日の鍵 20261201 からは pairs4-v13、日の鍵 20261207 からは pairs4-v15）の RUN の3つの数",
    "pairs-v13（日の鍵 20261201 からは pairs4-v13、日の鍵 20261207・20261208 は pairs4-v15。日の鍵 20261209 からは送らない）の RUN の3つの数")
rep("（切り替えの日の macdx_rows_not_5min は、手順の「切り替えの日の読み方」のとおり）。eurjpy15-v12（日の鍵 20261207 からは eurjpy15-v15）の RUN",
    "（切り替えの日の macdx_rows_not_5min は、手順の「切り替えの日の読み方」と「5ペアを1時間足にした日の読み方」のとおり）。eurjpy15-v12（日の鍵 20261207・20261208 は eurjpy15-v15。日の鍵 20261209 からは送らない）の RUN")
rep("日の鍵 20261208 からは、gold1h-v17 の SUMMARY の other_macdx_1h_rule_rows が 0 なら「金の1時間足: ほかの ID の行・30分足の行: なし」と1行。",
    "日の鍵 20261208 からは、gold1h-v17 の SUMMARY の other_macdx_1h_rule_rows が 0 なら「金の1時間足: ほかの ID の行・30分足の行: なし」と1行。"
    "日の鍵 20261209 からは、pairs1h-v18 の SUMMARY の other_macdx_1h_rule_rows が5ペアとも 0 なら「5ペアの1時間足: ほかの ID の行・5分足や15分足の行: なし」と1行（日の鍵 20261208 は、上の「5ペアを1時間足にした日の読み方」のとおり）。")
rep("「金の新しい形（1時間足・確定100%・逆張り）の判定は数え直していません」。\n",
    "「金の新しい形（1時間足・確定100%・逆張り）の判定は数え直していません」。"
    "pairs1h-v18 を送るはずの日（日の鍵 20261208 から）に送らなかった日は、次の文をそのまま書く。「5ペアの新しい形（1時間足・確定100%・逆張り）の判定は数え直していません」。\n")
rep("（日の鍵 20261207 からの100%の決まりも、金の1時間足に戻した後も、何も測っていない）",
    "（日の鍵 20261207 からの100%の決まりも、金の1時間足に戻した後も、5ペアを1時間足にした後も、何も測っていない）")

for left in ("日の鍵 20261208 以後（v17）", "日の鍵 20261208 以後は pairs4"):
    if left in s:
        sys.exit(f"left: {left!r}")
with open(out, "w", encoding="utf-8") as o:
    o.write(s)
print(f"wrote {out}: {len(s)} characters")
