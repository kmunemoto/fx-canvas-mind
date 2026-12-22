"""prompt-v22 from prompt-v21 (README v22): the shares' statement stocks-v22 in place of stocks-v21 for every day that prompt-v21 sent it (from key 20261221), and the
reading of what it tells anew: one bar's rows under more than one bar_time (bar_times_differ), a row whose bar_time is not its bar's open (bar_time_not_its_open), and
dup by the bar. The reason (docs DOCS): on 2026-12-21 signal-alerts v55 mailed AMZN's bar of 14:30 UTC twice, under bar_time 14:30:00 and 14:30:41, and stocks-v21 called
both rows ok; signal-alerts v56 (2026-12-22, the owner's 「よいです」) writes the bar's own open. Everything else stays byte for byte: the pairs' and gold's statements and
readings, every earlier day, step 1. Each replacement is found exactly the counted number of times; a count that does not match stops it and writes nothing.
The two times below were read by the main session on 2026-12-22 from the function's own log (function_edge_logs: the last answer of deployment 64, v55, 13:11:03 UTC and
the first of deployment 65, v56, 13:12:02 UTC).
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
    "bar_times_utc は、始まりでない bar_time のある足だけに出る、その足の行の bar_time（秒まで。メールの時刻ではない）。"
    "why の dup（SUMMARY の duplicates は、その足の数）は、1本の足の行の数が購読の数より多いこと（同じ人に2通。購読の数は照合の時の数なので、メールの後に購読をやめた人がいる時も出る）。"
    "dup・bar_times_differ・bar_time_not_its_open は、0 でなければ必ず、銘柄・足・行の数・見た時刻（足の始まり＋seen_min_s 秒と、足の始まり＋seen_max_s 秒）・bar_times_utc（出ていれば）を書き、"
    "手順5 の、その足の最初の20分の読み込みも見る。v56 が判定した足（米国の 2026-12-22 14:30 UTC に始まる足から。東証は 2026-12-23 の足から）に bar_times_differ か bar_time_not_its_open が出たら、"
    "「v56 の直しが効いていない可能性」として、報告のいちばん先に書く。dup だけなら「同じ足に2通の可能性」として、同じくいちばん先に書く。"
    "東証の 2026-12-22 の足（日の鍵 20261222）に出たら、v55 の同じ誤りとして書く（直しは v56 に入れた。効いたかは、v56 が判定した足で見る）。日の鍵 20261221 を読む時の AMZN の 14:30 UTC の足は、分かっていること"
    "（dup・bar_times_differ・bar_time_not_its_open がそれぞれ1）で、それと書く。"
    "interval_not_its_chart・closed_at_outside_window・entries_differ・before_touch_rule・other_stockmacd_rule_rows は、0 でなければ見つけたこととして書く")

# 4. step 4: the seconds from seen to sent, read for the shares on key 20261221 (its five v10 rows, of four bars: 2.0 to 5.7 s)
rep("stocks-v22 は、本番が届きを見てから送るまでの秒数。数秒のはず。本番ではまだ見ていない〉",
    "stocks-v22 は、本番が届きを見てから送るまでの秒数。数秒のはず。株は日の鍵 20261221 の本番の行で 2.0〜5.7 秒だった。5ペアと金は、日の鍵 20261221 ではメールが0通で、まだ見ていない〉")

# 5. step 5: a query of its own for a bar mailed twice or under another time (what goes wrong does so in the bar's first minutes; v21's query above it, for
#    closed_at_outside_window, gives the share's newest 20 reads only)
rep("取引が無く足が途中のままだった（決まりどおりの可能性。そう書く）。記録が無ければ「記録が消えた（約6時間）可能性。原因不明」と書く。\n",
    "取引が無く足が途中のままだった（決まりどおりの可能性。そう書く）。記録が無ければ「記録が消えた（約6時間）可能性。原因不明」と書く。\n"
    "株（stocks-v22）の dup・bar_times_differ・bar_time_not_its_open の行は、上の問い合わせではなく、その足の最初の20分の読み込みを、次の形で見る（SYM を株の記号に、BAR をその LINE の bar_open_utc に〈2か所〉。値段は出さない）:\n"
    "with r as materialized (select created, content from net._http_response where content like '%\"mode\":\"stocks\"%' and created >= 'BAR+00'::timestamptz and created < 'BAR+00'::timestamptz + interval '20 minutes' "
    "order by created limit 60) select to_char(r.created at time zone 'UTC', 'MM-DD HH24:MI:SS') as read_utc, e->>'market_time' as market_time, e->>'forming' as forming, "
    "(e->'touch'->>'high') = (e->'touch'->>'low') as one_price, e->'signals' as sigs from r, jsonb_array_elements(r.content::jsonb->'reads') e where e->>'pair' = 'SYM' and e->>'forming' is not null order by r.created limit 20\n"
    "forming が足の始まり（東証は毎正時、米国は毎時30分）でない読み込みがあれば、最後の値段の点の時刻（market_time）を足の始まりと読んでいる（v55 の誤りの形。v56 では無いはず。あれば、その読み込みの時刻と forming を書く）。"
    "one_price が true なら、その読み込みでは足を1つの値段だけで見ていた。始まりのずれは足の最初の数分にしか出ない。"
    "00:16 UTC の実行で記録が残っているのは、おおよそ 18:20 UTC より後だけ（米国の足なら 18:30 UTC に始まる足から。東証の足の記録は残っていない）。それより前の足や、記録が無い時は「記録が消えた（約6時間）。原因不明」と書く。\n")

# 6. the report: the shares' line, and one line more on the first day with v56's bars
rep("見てから送るまで◯.◯秒、check の行があれば理由）。毎日、次の文をそのまま書く。「株は足が保存されていないので、",
    "見てから送るまで◯.◯秒、check の行があれば理由。1本の足に2通〈dup〉・足の始まりでない時刻の行〈bar_time_not_its_open〉があれば、必ずその足と数）。毎日、次の文をそのまま書く。「株は足が保存されていないので、")
rep("送るはずの文を送らなかった日（日の鍵 20261221 から。",
    "日の鍵 20261222（v56 の最初の日。それを「前日」として読む水曜 12/23。この日は17行まで）だけは、1行足す: 「株の1本の足に2通出た誤りの直し（v56）は 12/22 13:12 UTC〈日本時間 22:12〉から。"
    "米国の株でメールのあった足◯本のうち、1本の足に2通は◯本」（stocks-v22 の、米国の銘柄〈.T で終わらない記号〉の SUMMARY の bars の合計と、duplicates の合計）。"
    "米国の銘柄の SUMMARY が1つも無ければ（株の行が無い日も、東証の行だけの日も）、2つ目の文を「米国の株のメールが無く、直しが効いたかはまだ確かめられていない」にする。"
    "stocks-v22 の答えが無ければ、「直しが効いたかは確認できず」にする。\n"
    "送るはずの文を送らなかった日（日の鍵 20261221 から。")

with open(out, "w", encoding="utf-8") as f:
    f.write(s)
print(f"wrote {out}: {len(s)} characters")
