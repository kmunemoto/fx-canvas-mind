"""prompt-v19 from prompt-v18 (README v19.5): gold's MACD fade judged and mailed on its 15-minute chart beside its 1-hour chart (signal-alerts v52, the owner
2026-12-10: 「金の命令の判断15分足も追加して」, not measured first): gold15-v19 in step 2's list and in the day sets from key 20261210 (V20_FROM), its RUN row,
its reading (and the reading of key 20261210), its place in step 3's order and in (d), its bar length, step 5's interval, and the report's lines; the note that one stray gold '1h' row
(not the '1h' v15 id) is counted by two or three of the counts (gold15-v19's other rows and 1-hour rows after the end, gold1h-v17's other rows), so the report writes it
once; and the v17 rule's sentence on gold's sends (gold1h-v17 alone on keys 20261208 and 20261209 only). Everything else stays byte for byte. Each replacement found exactly the counted number of times; a count that does not match stops it and writes nothing.
usage: python3 -I mkprompt19.py IN OUT"""
import sys

src, out = sys.argv[1:3]
s = open(src, encoding="utf-8").read()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f"{n} x {old[:90]!r} (want {count})")
    s = s.replace(old, new)


# 1. the opening sentence: v19 after v18
rep("〈v18。signal-alerts v51。日の鍵 20261208 が5ペアの切り替えの日。決まりは100%のまま〉。株と、それより前の日の時間足は、下の v13〜v15 のとおり。",
    "〈v18。signal-alerts v51。日の鍵 20261208 が5ペアの切り替えの日。決まりは100%のまま〉。"
    "金は、1時間足はそのままで、2026-12-10 09:30 UTC（1796895000000）に始まる15分足から、15分足でも判定する〈v19。signal-alerts v52。日の鍵 20261210 から金は1時間足と15分足の2つ。決まりは100%のまま〉。"
    "株と、それより前の日の時間足は、下の v13〜v15 のとおり。")

# 2. the rules: the v19 bullet first
rep("見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160・§8.161、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18）:\n",
    "見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160・§8.161・§8.163、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18・v19）:\n"
    "・v19（金の15分足を足した。signal-alerts v52。オーナーの「金の命令の判断15分足も追加して」〈2026-12-10〉。測らずに入れた）: 金は、1時間足（v17）はそのままで、2026-12-10 09:30 UTC（1796895000000）に始まる15分足から、15分足でも判定する"
    "（1時間足と15分足で別々に判定し、別々にメールを送る）。決まりは v16 と同じ100%で、足が15分足（新しい120本は30時間）。入りの値段はその足の終値。"
    "足は Twelve Data の15分足（本番の巡回が live_chart_fallback の XAU/USD の '15min' の行を読み、足が無ければ Twelve Data から読んでその行に置く）。"
    "確定の1分後から、次の足の確定まで判定する（いちばん新しい確定足だけ。確定の1分後〜14分後）。"
    "ルール ID macdx_12_26_9_w600_15min_fade100of120_in_v15（interval 15min。EUR/JPY の15分足〈v16・v17〉と同じ ID で、行の pair で分かれる）。"
    "購読は金の '15min' の macdx の行（金の '1h' の macdx の行は gold1h-v17 が数える。v52 は両方を読む）。"
    "数え直しは gold15-v19.min.sql（約2.5万字。金の15分足の文 gold-v12 の 0.96 を 1 に、ID・RUN の名前・始まりの時刻を v52 のものにし、金の1時間足の v15 の行を「ほかの行」に数えないようにしたもの。README v19）。"
    "v51 の最後の答えは 2026-12-10 09:53:00 UTC、v52 の最初の答えは 09:54:00 UTC（09:30 UTC に始まる金の15分足を判定した）。"
    "日の鍵 20261210 からは、金は gold1h-v17.min.sql と gold15-v19.min.sql の両方を送る（下の「金の15分足〈gold15-v19〉の読み方」）。"
    "金の15分足の100%の決まりは、まだ何も測っていない（メールにも画面にもそう書いてある）。\n")

# 2b. the v17 rule's sentence on gold's sends: true for keys 20261208 and 20261209 only (from key 20261210 gold15-v19 is sent too)
rep("日の鍵 20261208 からは gold1h-v17 だけを送る。",
    "日の鍵 20261208・20261209 は gold1h-v17 だけを送る（日の鍵 20261210 からは gold15-v19.min.sql も送る。v19）。")

# 3. which statements for which day (the rules' list)
rep("START_MS が 1796763600000 以上（日の鍵 20261209 以後。v18）なら pairs1h-v18・gold1h-v17・stocks-v16。",
    "START_MS が 1796850000000 以上（日の鍵 20261210 以後。v19）なら pairs1h-v18・gold1h-v17・gold15-v19・stocks-v16。"
    "1796763600000 以上 1796850000000 未満（日の鍵 20261209。v18）なら pairs1h-v18・gold1h-v17・stocks-v16。")

# 4. the v16 reading's heading: where gold15-v19's reading is
rep("下の「5ペアの1時間足〈pairs1h-v18〉の読み方」。",
    "下の「5ペアの1時間足〈pairs1h-v18〉の読み方」。日の鍵 20261210 からの金の15分足は v19 の gold15-v19。下の「金の15分足〈gold15-v19〉の読み方」。")

# 5. the reading of gold15-v19 and of key 20261210 (before gold30-v14's)
rep("\n金の30分足（gold30-v14。日の鍵 20261202 から）の読み方（README v15）:\n",
    "\n金の15分足（gold15-v19。日の鍵 20261210 から）の読み方（README v19）:\n"
    "・答えの形は gold30-v14 と同じ（SUMMARY は1行〈XAU/USD〉。go_live_utc・end_1h_utc・switch_gap_bars・switch_overlap_bars・macdx_1h_rows_after_end_1h がある。RUN にほかの数は無い）。"
    "go_live_utc と end_1h_utc は、どちらも 2026-12-10 09:30 のはず（end_1h_utc は gold-v12 の名前のままで、ここでは始まりの時刻と同じ値。金の1時間足は v52 でも判定していて、終わっていない。違えば、そのまま書く）。"
    "決まりは100%（v16 の読み方のとおり、band_bars は青い線が枠の端そのものだった足の数、mark は端そのもの）。\n"
    "・switch_gap_bars と switch_overlap_bars は、どの日も 0 のはず（end_1h_utc が go_live_utc と同じなので。0 でなければ見つけたこととして書く）。\n"
    "・other_macdx_1h_rule_rows（金の '1h'・'15min' の macdx の行のうち、'15min' の15分足の v15 の ID の行でも、'1h' の1時間足の v15 の ID の行〈gold1h-v17 が数え直す行〉でもないもの。96% の ID の行も入る。名前は前の版のまま）と、"
    "macdx_1h_rows_after_end_1h（金の '1h' の macdx の行のうち、1時間足の v15 の ID でなく、2026-12-10 09:30 UTC より後に確定したもの）は、どの日も 0 でなければ見つけたこととして書く。"
    "金は1時間足と15分足の両方で判定するので、金の1時間足の v15 の行は、どちらの数にも入らない（食い違いではない）。金の '30min' の行は、gold15-v19 は数えない（gold1h-v17 の other_macdx_1h_rule_rows が数える）。"
    "金の '1h' の macdx の行で1時間足の v15 の ID でないものは、gold15-v19 の other_macdx_1h_rule_rows と gold1h-v17 の other_macdx_1h_rule_rows の両方に入り、"
    "そのうち 2026-12-10 09:30 UTC より後に確定したもの（日の鍵 20261211 からは全部）は gold15-v19 の macdx_1h_rows_after_end_1h にも入る（同じ行を2つか3つの数で数える）。"
    "報告では数を足し合わせず、同じ行は1つの見つけたこととして、入った数の名前と値を添えて書く。\n"
    "・gold15-v19 の購読は金の '15min' の macdx の行だけを数える（'1h' の行は gold1h-v17 が数える）。"
    "確定から送るまでの秒数（lag）は、約1分〜14分の間のはず（確定の1分後から次の足の確定までの読みで判定するため。本番ではまだ見ていない。数字はそのまま書く）。\n"
    "・金の15分足を足した日（日の鍵 20261210）の読み方: v51 の最後の答えは 2026-12-10 09:53:00 UTC、v52 の最初の答えは 09:54:00 UTC で、v52 が最初に判定した金の15分足は 09:30 UTC に始まる足（09:45 UTC に確定）。"
    "gold15-v19 の、2026-12-10 09:30 UTC より前に始まる15分足の合図は not_mailable before_go_live になる（ふつう。v51 は金の15分足を判定していない）。"
    "金の1時間足（gold1h-v17）と5ペアの1時間足（pairs1h-v18）は、この日もほかの日と同じに読む（金の15分足の行は interval '15min' なので、gold1h-v17 の other_macdx_1h_rule_rows〈'1h'・'30min' の行だけを数える〉にも、pairs1h-v18〈5ペアの行だけを数える〉にも入らない）。"
    "金の1時間足は止めていないので、この日は切り替えの日ではなく、gold15-v19 の switch_gap_bars・switch_overlap_bars もこの日から 0 のはず。\n"
    "\n金の30分足（gold30-v14。日の鍵 20261202 から）の読み方（README v15）:\n")

# 6. step 2 (1): the names and the day sets
rep("pairs4-v15・eurjpy15-v15・gold1h-v17・gold30-v15・stocks-v16・pairs4-v13",
    "pairs4-v15・eurjpy15-v15・gold1h-v17・gold15-v19・gold30-v15・stocks-v16・pairs4-v13")
rep("'gold1h-v17', 'gold30-v15',",
    "'gold1h-v17', 'gold15-v19', 'gold30-v15',")
rep("V19_FROM = 1796763600000  # v18 (signal-alerts v51、5ペアを1時間足に) の切り替えの日の次の日 = 2026-12-08 21:00 UTC（日の鍵 20261209。ペアは pairs1h-v18 だけ）\n",
    "V19_FROM = 1796763600000  # v18 (signal-alerts v51、5ペアを1時間足に) の切り替えの日の次の日 = 2026-12-08 21:00 UTC（日の鍵 20261209。ペアは pairs1h-v18 だけ）\n"
    "V20_FROM = 1796850000000  # v19 (signal-alerts v52、金の15分足を足した) の最初の GMO の日 = 2026-12-09 21:00 UTC（日の鍵 20261210。金は gold1h-v17 と gold15-v19。金の15分足は 2026-12-10 09:30 UTC に始まる足から）\n")
rep("else: send = ('pairs1h-v18', 'gold1h-v17', 'stocks-v16')\n",
    "elif S < V20_FROM: send = ('pairs1h-v18', 'gold1h-v17', 'stocks-v16')\n"
    "else: send = ('pairs1h-v18', 'gold1h-v17', 'gold15-v19', 'stocks-v16')\n")

# 7. step 2 (3): the RUN row
rep("gold1h-v17 は gold1h.sql v17、",
    "gold1h-v17 は gold1h.sql v17、gold15-v19 は gold15.sql v19、")
rep("pairs1h-v18 は 2026-12-08 10:00 のはず（違えば、そのまま書く）。",
    "pairs1h-v18 は 2026-12-08 10:00、gold15-v19 は 2026-12-10 09:30（end_1h_utc も 2026-12-10 09:30）のはず（違えば、そのまま書く）。")

# 8. step 3: the order
rep("・日の鍵 20261209 以後（v18）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v17）→ (s) 株（stocks-v16）。\n",
    "・日の鍵 20261210 以後（v19）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v17）→ (b3) 金の15分足（gold15-v19）→ (s) 株（stocks-v16）。\n"
    "・日の鍵 20261209（v18）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の1時間足（gold1h-v17）→ (s) 株（stocks-v16）。\n")
rep("火曜 12/15 の「先週金曜」は日の鍵 20261211〈v18 の日〉",
    "火曜 12/15 の「先週金曜」は日の鍵 20261211〈v19 の日〉")

# 9. step 3 (d): the rows the check covers
rep("XAU/USD の interval 1h・macdx_12_26_9_w600_1h_fade100of120_in_v15（2026-12-07 14:00 UTC に始まる足から）、",
    "XAU/USD の interval 1h・macdx_12_26_9_w600_1h_fade100of120_in_v15（2026-12-07 14:00 UTC に始まる足から）、"
    "XAU/USD の interval 15min・macdx_12_26_9_w600_15min_fade100of120_in_v15（2026-12-10 09:30 UTC に始まる足から。EUR/JPY の15分足と同じ ID で、pair で分かれる）、")

# 10. Saturday mornings: gold's last judged bar on a Friday
rep("（最後に判定できる足は金曜 19:00 UTC に始まる足）",
    "（最後に判定できる足は、1時間足は金曜 19:00 UTC、15分足は金曜 20:30 UTC に始まる足）")

# 11. step 4
rep("pairs-v12 は15分後、",
    "pairs-v12 は15分後、gold15-v19 は15分後、")
rep("金は gold-v11 も gold30-v14 も gold30-v15 も gold1h-v17 も1行",
    "金は gold-v11 も gold30-v14 も gold30-v15 も gold1h-v17 も gold15-v19 も1行")
rep("金は約1分がふつう）",
    "金は約1分がふつう〈金の15分足〈gold15-v19〉は約1分〜14分のはず。本番ではまだ見ていない〉）")
rep("pairs-v12・eurjpy15-v12・gold30-v14 だけ:",
    "pairs-v12・eurjpy15-v12・gold30-v14・gold15-v19 だけ:")
rep("pairs1h-v18 は 2026-12-08 10:00 UTC より前に始まる足",
    "pairs1h-v18 は 2026-12-08 10:00 UTC、gold15-v19 は 2026-12-10 09:30 UTC より前に始まる足")

# 12. step 5: the interval of gold's 15-minute bars, and the stored row
rep("30分足（gold30-v14・gold30-v15 の足）なら '30min'（",
    "15分足（gold15-v19 の足。2026-12-10 09:30 UTC に始まる足から。金の1時間足とは別の記録で、interval で分かれる）なら '15min'、30分足（gold30-v14・gold30-v15 の足）なら '30min'（")
rep("（1時間足は '1h' の行、30分足は '30min' の行）",
    "（1時間足は '1h' の行、30分足は '30min' の行、15分足は '15min' の行）")

# 13. step 6: the report
rep("ふつうの日は16行まで、",
    "ふつうの日は16行まで（日の鍵 20261210 からは、金の15分足の2行を足して18行まで）、")
rep("例: 日の鍵 20261209 以後は pairs1h.sql v18・gold1h.sql v17・stocks.sql v16。",
    "例: 日の鍵 20261210 以後は pairs1h.sql v18・gold1h.sql v17・gold15.sql v19・stocks.sql v16。日の鍵 20261209 は pairs1h.sql v18・gold1h.sql v17・stocks.sql v16。")
rep("（日の鍵 20261208 からは「金（1時間足）」〈gold1h-v17〉、",
    "（日の鍵 20261210 からは「金（1時間足）」〈gold1h-v17〉と「金（15分足）」〈gold15-v19〉の2行〈日の鍵 20261210 は、2026-12-10 09:30 UTC より前に始まる15分足の合図が「仕組み上出せない〈before_go_live〉」に入る〉、"
    "日の鍵 20261208・20261209 は「金（1時間足）」〈gold1h-v17〉、")
rep("「金の1時間足: ほかの ID の行・30分足の行: なし」と1行。",
    "「金の1時間足: ほかの ID の行・30分足の行: なし」と1行。"
    "日の鍵 20261210 からは、gold15-v19 の SUMMARY の other_macdx_1h_rule_rows・macdx_1h_rows_after_end_1h・switch_gap_bars・switch_overlap_bars が 0 なら「金の15分足: ほかの ID の行・1時間足のほかの ID の行: なし」と1行"
    "（金の1時間足の v15 の行は数えないので、金の1時間足のメールがあっても 0 のはず）。")
rep("「5ペアの新しい形（1時間足・確定100%・逆張り）の判定は数え直していません」。\n",
    "「5ペアの新しい形（1時間足・確定100%・逆張り）の判定は数え直していません」。"
    "gold15-v19 を送るはずの日（日の鍵 20261210 から）に送らなかった日は、次の文をそのまま書く。「金の新しい形（15分足・確定100%・逆張り）の判定は数え直していません」。\n")
rep("5ペアを1時間足にした後も、何も測っていない）",
    "5ペアを1時間足にした後も、金の15分足を足した後も、何も測っていない）")

for left in ("（日の鍵 20261209 以後。v18）", "・日の鍵 20261209 以後（v18）", "例: 日の鍵 20261209 以後は", "20261211〈v18 の日〉", "else: send = ('pairs1h-v18', 'gold1h-v17', 'stocks-v16')",
             "日の鍵 20261208 からは gold1h-v17 だけを送る"):
    if left in s:
        sys.exit(f"left: {left!r}")
with open(out, "w", encoding="utf-8") as o:
    o.write(s)
print(f"wrote {out}: {len(s)} characters")
