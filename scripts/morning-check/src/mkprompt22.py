"""prompt-v22 from prompt-v21 (README v22): the shares' statement stocks-v22 in place of stocks-v21 for every day that prompt-v21 sent it (from key 20261221), and the
reading of what it tells anew: one bar's rows under more than one bar_time (bar_times_differ), a row whose bar_time is not its bar's open (bar_time_not_its_open), and
dup by the bar. The reason (docs DOCS): on 2026-12-21 signal-alerts v55 mailed AMZN's bar of 14:30 UTC twice, under bar_time 14:30:00 and 14:30:41, and stocks-v21 called
both rows ok; signal-alerts v56 (2026-12-22, the owner's 「よいです」) writes the bar's own open. Everything else stays byte for byte: the pairs' and gold's statements and
readings, every earlier day, step 1. Each replacement is found exactly the counted number of times; a count that does not match stops it and writes nothing.
The two times below were read by the main session on 2026-12-22 from the function's own log (function_edge_logs: the last answer of deployment 64, v55, 13:11:03 UTC and
the first of deployment 65, v56, 13:12:02 UTC, every one 200).
usage: python3 -I mkprompt22.py IN OUT"""
import sys

V55_LAST = "2026-12-22 13:11"   # UTC, the minute of v55's last answer
V56_FIRST = "2026-12-22 13:12"  # UTC, the minute of v56's first answer
DOCS = "§8.168"                 # the docs section of v56 (its heading must be on origin/main before the install)

src, out = sys.argv[1:3]
s = open(src, encoding="utf-8").read()


def rep(old, new, want=1):
    global s
    n = s.count(old)
    if n != want:
        sys.exit(f"mkprompt22: {old[:90]!r} found {n} times, want {want}")
    s = s.replace(old, new)


# 1. the statement's name, wherever prompt-v21 has it (the list and the sets of step 2, the readings, step 5 and the report), and its RUN name
rep("stocks-v21", "stocks-v22", 27)
rep("stocks.sql v21", "stocks.sql v22", 4)

# 2. the list of rules: docs and README, and a rule of its own below v21's
rep("§8.165・§8.167、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18・v19・v20・v21）:",
    f"§8.165・§8.167・{DOCS}、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18・v19・v20・v21・v22）:")
rep("stocks-v22 は株の行どうしの確かめ。README v21）", "stocks-v22 は株の行どうしの確かめ〈すぐ下の v22〉。README v21・v22）")
rep("\n・v20（金の15分足をやめ、株はすべて1時間足に〈signal-alerts v53〉。",
    f"\n・v22（株の1本の足に2通出た誤りの直し。signal-alerts v56。オーナーの「よいです」〈2026-12-22〉）: 2026-12-21 の米国の取引で、AMZN の 14:30 UTC に始まる足に2通のメールが出た"
    "（signal_alerts の2行の bar_time が 14:30:00 と 14:30:41）。足の最初の数分に、Yahoo の答えにその足の行がまだ無く、最後の値段の点（その取引の時刻の印）だけがある時、"
    "v55 がその点を別の足と読んだため（行とコードからの推定。その時の Yahoo の答えは残っていない）。v56 は、いちばん新しい足の bar_time を、その株の1時間足の始まり"
    "（東証は毎正時、米国は毎時30分。UTC でも同じ）にそろえる。判定の決まり・ルール ID（v10）・5ペア・金は v55 のまま。"
    f"v55 の最後の答えは {V55_LAST} UTC、v56 の最初の答えは {V56_FIRST} UTC（どちらも本番の関数のログから読んだ値）。なので、東証の 2026-12-22 の足までは v55、"
    "米国の 2026-12-22 の足（14:30 UTC に始まる足）からは v56 が判定する。株の行どうしの確かめは、stocks-v21 に代わる stocks-v22（日の鍵 20261221 から）: "
    "行を、bar_time そのものではなく、bar_time の入っている足（その足の始まり）でまとめるので、1本の足の2通が分かる。5ペアと金の文は v21 のまま。何も測っていない。"
    "\n・v20（金の15分足をやめ、株はすべて1時間足に〈signal-alerts v53〉。")

# 3. the reading of the shares' statement: its new counts, the lines by the bar, and what they mean by the version that judged the bar
rep("window_after_end_s が 2700、us_early_closes、recounted が false のはず。",
    "window_after_end_s が 2700、us_early_closes、bar_opens_utc が「Tokyo HH:00, New York HH:30」、recounted が false のはず。")
rep("その株の market_time と forming を見て、そのまま書く）, before_touch_rule, rows_in_bar・rows_after_end",
    "その株の market_time と forming を見て、そのまま書く）, before_touch_rule, bar_times_differ（行の bar_time が2つ以上ある足の数）, bar_time_not_its_open（bar_time が足の始まりでない行の数）, "
    "rows_in_bar・rows_after_end")
rep("LINE は足ごとに ok か check（why に理由）、seen・moments（見た時刻の数）。interval_not_its_chart・closed_at_outside_window・entries_differ・before_touch_rule・other_stockmacd_rule_rows は、"
    "0 でなければ見つけたこととして書く",
    "LINE は足ごとに1行（v22: その足に入る行を、bar_time が違っても1つにまとめる。bar_open_utc はその足の始まり）で ok か check（why に理由）、seen・moments（見た時刻の数）。"
    "bar_times_utc は、始まりでない bar_time のある足だけに出る、その足の行の bar_time（秒まで）。"
    "why の dup（SUMMARY の duplicates）は、1本の足の行の数が購読の数より多いこと（同じ人に2通）。"
    "dup・bar_times_differ・bar_time_not_its_open は、0 でなければ必ず書く: v56 が判定した足（米国の 2026-12-22 14:30 UTC に始まる足から。東証は 2026-12-23 の足から）に出たら、"
    "「v56 の直しが効いていない可能性」として、報告のいちばん先に、銘柄・足・2通の時刻（bar_times_utc と seen_min_s・seen_max_s）を書く。"
    "東証の 2026-12-22 の足（日の鍵 20261222）に出たら、v55 の同じ誤りとして書く（v56 で直した）。日の鍵 20261221 を読む時の AMZN の 14:30 UTC の足は、分かっていること"
    "（dup・bar_times_differ・bar_time_not_its_open がそれぞれ1）で、それと書く。"
    "interval_not_its_chart・closed_at_outside_window・entries_differ・before_touch_rule・other_stockmacd_rule_rows は、0 でなければ見つけたこととして書く")

# 4. step 5: the same query for a row under a time that is not its bar's open
rep("株（stocks-v22）の closed_at_outside_window の行は、次の形で見る（SYM を株の記号に。値段は出さない）:",
    "株（stocks-v22）の closed_at_outside_window・bar_times_differ・bar_time_not_its_open・dup の行は、次の形で見る（SYM を株の記号に。値段は出さない）:")
rep("forming はその読み込みで途中だった足の始まり、market_time は Yahoo の最後の値の時刻。",
    "forming はその読み込みで途中だった足の始まり、market_time は Yahoo の最後の値の時刻。v56 からの forming は、いつも足の始まり（東証は毎正時、米国は毎時30分）のはず（違えば、そのまま書く）。")

# 5. the report: the shares' line, and one line more on the first day with v56's bars
rep("見てから送るまで◯.◯秒、check の行があれば理由）。毎日、次の文をそのまま書く。「株は足が保存されていないので、",
    "見てから送るまで◯.◯秒、check の行があれば理由。1本の足に2通〈dup〉・足の始まりでない時刻の行〈bar_time_not_its_open〉があれば、必ずその足と数）。毎日、次の文をそのまま書く。「株は足が保存されていないので、")
rep("送るはずの文を送らなかった日（日の鍵 20261221 から。",
    "日の鍵 20261222（v56 の最初の日。それを「前日」として読む水曜 12/23。この日は17行まで）だけは、1行足す: 「株の1本の足に2通出た誤りの直し（v56）は 12/22 13:12 UTC〈日本時間 22:12〉から。"
    "その後の米国の株の足で、1本の足に2通は◯件」（stocks-v22 の、米国の銘柄の duplicates の合計。株の行が無ければ「その日は米国の株のメールが無く、まだ確かめられていない」）。\n"
    "送るはずの文を送らなかった日（日の鍵 20261221 から。")

with open(out, "w", encoding="utf-8") as f:
    f.write(s)
print(f"wrote {out}: {len(s)} characters")
