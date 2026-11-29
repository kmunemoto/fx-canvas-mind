#!/usr/bin/env python3
"""Local test bench of morning-check v13 (README.md v13.4): rows changed on purpose (scen12.py on 5-minute bars, the five pairs, the new RUN counts and the shares each on its
own chart). Each scenario changes rows inside a transaction, runs one statement (pairs-v13 or stocks-v13) for one GMO day, checks its answer, and rolls back. The data folder
must already be loaded (check13.py --load). Made-up prices and rows only.
The statements are run as they are in the files (only {{START_MS}} / {{END_MS}} replaced); a scenario that moves the go-live writes another number in place of the five
rows' constant (1795986000000::bigint, or MC_LIVE_MS).
Some scenarios need cases in the data (the first seed): an entry in the weekend window (p35, p36), an entry on a Friday bar opened 20:45 or 20:50 UTC (p37: it closes
before 21:00, so production judges it), entries on the first v13 day, key 20261130, and on the day before, key 20261127 (p17, p18). They FAIL, not skip, without them: pick
a first seed that has them (run13.sh's default; README.md v13.4 says which seeds do). p38 and p39 (the Sunday side of the weekend window) make their own bars, and p40 to
p45 (the mails' closed_at and send time) change the rows of an ok entry: they need no other case.

usage: python3 -I scen13.py DATADIR [--db NAME] [--pairs FILE] [--stocks FILE] [--only NAME] [--kind pairs|stocks] [--show] [--jobs N]
Prints one line per scenario (PASS / FAIL and why) and the count; with --show also the LINE / SUMMARY rows each scenario is about. Exit 1 on any FAIL.
--jobs: how many scenarios run at once (default 4; each in its own transaction, rolled back, so they do not see each other's rows).
"""
import concurrent.futures
import datetime as dt
import json
import os
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
pdir = args[0]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres"))
DB = opt("--db", "mc13p")
UTC = dt.timezone.utc
M5 = 300000
M15 = 900000
HOUR = 3600000
DAY = 86400000
ms_of = lambda *a: int(dt.datetime(*a, tzinfo=UTC).timestamp() * 1000)
LIVE = int(os.environ.get("MC_LIVE_MS", "1795986000000"))
LIVE_TEXT = f"{LIVE}::bigint"
TEXT = {"pairs": open(opt("--pairs", os.path.join(HERE, "..", "pairs-v13.min.sql")), encoding="utf-8").read(),
        "stocks": open(opt("--stocks", os.path.join(HERE, "..", "stocks-v13.min.sql")), encoding="utf-8").read()}
RULE = "macdx_12_26_9_w600_5min_fade96of120_in_v13"
RULE_V12 = "macdx_12_26_9_w600_15min_fade96of120_in_v12"
RULE_V11 = "macdx_12_26_9_w600_1h_fade96of120_in_v11"
SRULE = "stockmacd_12_26_9_w600_15min_fade96of120_in_v5"
SRULE_1H = "stockmacd_12_26_9_w600_1h_fade96of120_in_v6"
SRULE_5MIN = "stockmacd_12_26_9_w600_5min_fade96of120_in_v7"  # signal-alerts v44: 7267.T and 8058.T on '5min'
SRULE_30MIN = "stockmacd_12_26_9_w600_30min_fade96of120_in_v8"  # signal-alerts v45: 8306.T, 7203.T and MSFT on '30min'
SRULE_V40 = "stockmacd_12_26_9_w600_1h_fade96of120_in_v4"
FIVE = {"USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD"}
fmt = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%d %H:%M")
iso = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
utc = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC)
SHOW = "--show" in args


def day_of(ms):
    """the GMO day [start, end) holding a bar opened at ms"""
    t = utc(ms)
    s = t.replace(hour=21, minute=0, second=0, microsecond=0)
    if t < s:
        s -= dt.timedelta(days=1)
    s = int(s.timestamp() * 1000)
    return s, s + DAY


key_of = lambda ms: utc(ms + 3 * HOUR).strftime("%Y%m%d")


def run(kind, change, s, e, live=None):
    text = TEXT[kind].replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(e))
    if live is not None:
        if text.count(LIVE_TEXT) != 5:
            return None, f"the go-live constant {LIVE_TEXT} occurs {text.count(LIVE_TEXT)} times, not 5"
        text = text.replace(LIVE_TEXT, f"{live}::bigint")
    r = subprocess.run(BASE + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1", "-At", "-F", "\x1f"], input="begin;\n" + change + "\n" + text + ";\nrollback;\n",
                       capture_output=True, text=True)
    if r.returncode:
        return None, r.stderr[:500]
    out = []
    for ln in r.stdout.strip().split("\n"):
        if ln:
            rt, inst, bar, side, verdict, data = ln.split("\x1f")
            out.append({"rt": rt, "inst": inst, "bar": bar, "side": side, "verdict": verdict, "data": json.loads(data)})
    return out, None


ex = json.load(open(f"{pdir}/expect.json", encoding="utf-8"))
wd = lambda x: utc(x["bar"]).weekday()
kwd = lambda x: dt.datetime.strptime(key_of(x["bar"]), "%Y%m%d").weekday()
okp = [x for x in ex if x["verdict"] == "ok" and x["bar"] >= LIVE + 2 * DAY]
# P: a pair with one follower, on a Tuesday to Friday key (so that the key before it is a weekday's), well after go-live; PB / PS: a BUY / a SELL of such a pair
P = next(x for x in okp if x["pair"] != "USD/JPY" and 1 <= kwd(x) <= 4)
PB = next(x for x in okp if x["pair"] != "USD/JPY" and x["side"] == "BUY")
PS = next(x for x in okp if x["pair"] != "USD/JPY" and x["side"] == "SELL")
U = next(x for x in okp if x["pair"] == "USD/JPY")  # two followers
# an entry before go-live (not mailed: before_go_live)
PL = next(x for x in ex if x["verdict"] == "not_mailable" and x["why"] == "before_go_live" and x["pair"] != "USD/JPY")
# an entry on a bar that closes in the weekend window (Friday from 21:00 UTC), closing before 22:00, if the data has one (go-live moved before it when it is earlier)
PW = next((x for x in ex if "weekend_window" in x["why"] and utc(x["bar"] + M5).hour == 21), None)
# an entry on a Friday bar opened 20:45 or 20:50 UTC (it closes at 20:50 / 20:55, before the weekend gate: production judges it), if the data has one
PF = next((x for x in ex if wd(x) == 4 and (utc(x["bar"]).hour, utc(x["bar"]).minute) in ((20, 45), (20, 50))), None)
entries = {(x["pair"], x["bar"]) for x in ex}
FIRST_S, FIRST_E = LIVE, LIVE + DAY  # the first v13 GMO day, key 20261130
PREV_S, PREV_E = LIVE - 3 * DAY, LIVE - 2 * DAY  # the GMO day before it, key 20261127 (v42's Friday)


def where(x, rule=RULE):
    return f"pair = '{x['pair']}' and bar_time = '{iso(x['bar'])}' and rule = '{rule}'"


def line(out, x, side=None):
    for r in out:
        if r["rt"] == "LINE" and r["inst"] == x["pair"] and r["bar"] == fmt(x["bar"]) and r["side"] == (side or x["side"]):
            return r
    return None


def summary(out, inst):
    for r in out:
        if r["rt"] == "SUMMARY" and r["inst"] == inst:
            return r
    return None


def att(out, inst):
    return (summary(out, inst) or {"data": {}})["data"].get("attention") or ""


other = lambda side: "BUY" if side == "SELL" else "SELL"
tasks = []


def scen(name, kind, x, change, check, **kw):
    """queues one scenario; they run at the end, --jobs at a time, and are told in this order"""
    if opt("--only") and opt("--only") != name.split(" ")[0]:
        return
    if opt("--kind") and opt("--kind") != kind:
        return
    tasks.append(lambda: scen_run(name, kind, x, change, check, **kw))


def scen_run(name, kind, x, change, check, **kw):
    """runs one scenario: (name, passed, why, the lines --show prints)"""
    shown = []
    s, e = day_of(x["bar"]) if x else (kw.pop("s"), kw.pop("e"))
    out, err = run(kind, change, s, e, **kw)
    if out is None:
        return name, False, "psql: " + err, shown
    insts = {x["pair"]} if x else {r["inst"] for r in out if r["rt"] != "RUN"}
    for r in out:
        if r["rt"] == "LINE" and r["inst"] in insts and (x is None or r["bar"] == fmt(x["bar"])):
            keep = {k: r["data"][k] for k in ("chart", "mail_rows", "entry", "paid", "close", "entry_diff_ticks", "other_side", "stop_or_target_rows", "entries", "why") if k in r["data"]}
            shown.append(f"  [{name}] LINE {r['inst']} {r['bar']} {r['side']} {r['verdict']} {json.dumps(keep)}")
        if r["rt"] == "SUMMARY" and r["inst"] in insts:
            shown.append(f"  [{name}] SUMMARY {r['inst']} {r['verdict']} attention={r['data'].get('attention')}")
        if r["rt"] == "RUN":
            shown.append(f"  [{name}] RUN {json.dumps({k: v for k, v in r['data'].items() if 'rows' in k or 'subscri' in k or 'shares' in k or k == 'charts'})}")
    try:
        why = check(out)
    except Exception as ex_:  # a missing line or key is a failure, said as such
        why = f"{type(ex_).__name__}: {ex_}"
    return name, why is None, why or "", shown


def expect_line(x, verdict, side=None, **keys):
    def check(out):
        r = line(out, x, side)
        if r is None:
            return "no LINE"
        if r["verdict"] != verdict:
            return f"verdict {r['verdict']} (want {verdict}); why {r['data'].get('why')}"
        for k, v in keys.items():
            got = r["data"].get(k)
            if callable(v):
                if not v(got):
                    return f"{k} = {got!r}"
            elif got != v:
                return f"{k} = {got!r} (want {v!r})"
        return None
    return check


def both(*checks):
    def check(out):
        for c in checks:
            w = c(out)
            if w:
                return w
        return None
    return check


def attention_has(inst, *parts, lacks=()):
    def check(out):
        a = att(out, inst)
        miss = [p for p in parts if p not in a]
        extra = [p for p in lacks if p in a]
        v = summary(out, inst)["verdict"]
        if miss or extra or v != "CHECK":
            return f"SUMMARY {v}, attention {a!r} (want {parts}, without {lacks})"
        return None
    return check


def summary_ok(inst):
    def check(out):
        r = summary(out, inst)
        return None if r["verdict"] == "OK" else f"SUMMARY {r['verdict']} {r['data'].get('attention')}"
    return check


def summary_has(inst, **keys):
    def check(out):
        d = summary(out, inst)["data"]
        bad = {k: d.get(k) for k, v in keys.items() if d.get(k) != v}
        return None if not bad else f"SUMMARY {inst} {bad} (want {keys})"
    return check


def run_has(**keys):
    def check(out):
        d = next(r for r in out if r["rt"] == "RUN")["data"]
        bad = {k: d.get(k) for k, v in keys.items() if d.get(k) != v}
        return None if not bad else f"RUN {bad} (want {keys})"
    return check


def only_insts(want):
    """the SUMMARY and LINE rows of the answer are of these instruments only"""
    def check(out):
        got = {r["inst"] for r in out if r["rt"] != "RUN"}
        return None if got == want else f"instruments {sorted(got)} (want {sorted(want)})"
    return check


def no_case(name, why):
    """a scenario the data folder cannot give: told as a FAIL, not skipped"""
    if opt("--only") and opt("--only") != name.split(" ")[0]:
        return
    if opt("--kind") and opt("--kind") != "pairs":
        return
    tasks.append(lambda: (name, False, why + ": run the bench with a first seed that has it (README.md v13.4; run13.sh's default seed)", []))


def copy_row(x, **cols):
    """a second row of x's mail with some columns changed (who u9 unless given)"""
    names = ["kind", "pair", "interval", "bar_time", "closed_at", "side", "entry", "stop", "target", "rule", "status", "sent_at", "who"]
    vals = [cols.get(n, "'u9'" if n == "who" else n) for n in names]
    return f"insert into public.signal_alerts ({', '.join(names)}) select {', '.join(str(v) for v in vals)} from public.signal_alerts where {where(x)} limit 1;"


def row(pair, bar, interval, rule, side="SELL", entry=1, length=None):
    """a macdx row of `pair` on `interval` of the bar opened at `bar`"""
    length = length or {"5min": M5, "15min": M15, "1h": HOUR}[interval]
    return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at) values ('signal', '{pair}', '{interval}', "
            f"'{iso(bar)}', '{iso(bar + length)}', '{side}', {entry}, '{rule}', 'sent', '{iso(bar + length + 2000)}');")


def mail(x, entry=None):
    """the mail production would have left for x, one row"""
    return row(x["pair"], x["bar"], "5min", RULE, side=x["side"], entry=repr(x["price"] if entry is None else entry))


def file_rows(sym, key, keep_sql, side=None):
    """the 5-minute day file of `sym` and `key` (both sides, or `side`) with its rows filtered by keep_sql (a condition on x, the row, and o, its place)"""
    sides = f" and price_type = '{side}'" if side else ""
    return (f"update public.gmo_kline_files set body = jsonb_set(body, '{{data}}', coalesce((select jsonb_agg(x order by o) from jsonb_array_elements(body -> 'data') with ordinality e(x, o) "
            f"where {keep_sql}), '[]'::jsonb)) where symbol = '{sym}' and interval = '5min' and date_key = '{key}'{sides};")


sym_of = lambda pair: pair.replace("/", "_")

# ---- the pairs (P: a pair with one follower; U: USD/JPY, two followers) ----
scen("p00 control: a fade entry the mail matches (the ask / bid close, no stop or target)", "pairs", P, "",
     both(expect_line(P, "ok", entry_diff_ticks=0, paid=P["price"], close=P["close"]), summary_ok(P["pair"]), summary_has(P["pair"], go_live_utc=fmt(LIVE)),
          run_has(sql="pairs.sql v13", rule=RULE, go_live_utc=fmt(LIVE), macdx_rows_not_5min=0, macdx_5min_rows_other_pairs=0, other_macdx_5min_rule_rows=0), only_insts(FIVE)))
scen("p01 missing: the row deleted", "pairs", P, f"delete from public.signal_alerts where {where(P)};", both(expect_line(P, "missing"), attention_has(P["pair"], "missing=1")))
scen("p02 wrong side: the row says the other side", "pairs", P, f"update public.signal_alerts set side = '{other(P['side'])}' where {where(P)};",
     both(expect_line(P, "missing"), expect_line(P, "extra", side=other(P["side"]), why=lambda w: w and "OPPOSITE" in w), attention_has(P["pair"], "missing=1", "extra=1")))
scen("p03 wrong price: a BUY at the mid close (not the ask close)", "pairs", PB, f"update public.signal_alerts set entry = {PB['close']!r} where {where(PB)};",
     both(expect_line(PB, "ok", entry_diff_ticks=lambda v: v is not None and v < 0), attention_has(PB["pair"], "entry_differs=1")))
scen("p04 wrong price: a SELL at the mid close (not the bid close)", "pairs", PS, f"update public.signal_alerts set entry = {PS['close']!r} where {where(PS)};",
     both(expect_line(PS, "ok", entry_diff_ticks=lambda v: v is not None and v > 0), attention_has(PS["pair"], "entry_differs=1")))
side_close = lambda x, pt: (f"(select (x ->> 'close')::float8 from public.gmo_kline_files f, jsonb_array_elements(f.body -> 'data') x where f.symbol = '{sym_of(x['pair'])}' "
                            f"and f.price_type = '{pt}' and f.interval = '5min' and x ->> 'openTime' = '{x['bar']}')")
scen("p05 bid and ask swapped: a BUY at the bid close of the 5-minute file", "pairs", PB, f"update public.signal_alerts set entry = {side_close(PB, 'BID')} where {where(PB)};",
     both(expect_line(PB, "ok", entry_diff_ticks=lambda v: v is not None and v <= -2), attention_has(PB["pair"], "entry_differs=1")))
scen("p05b bid and ask swapped: a SELL at the ask close of the 5-minute file", "pairs", PS, f"update public.signal_alerts set entry = {side_close(PS, 'ASK')} where {where(PS)};",
     both(expect_line(PS, "ok", entry_diff_ticks=lambda v: v is not None and v >= 2), attention_has(PS["pair"], "entry_differs=1")))
scen("p06 both sides in one bar: a row of the other side in the entry's bar", "pairs", P, copy_row(P, side=f"'{other(P['side'])}'"),
     both(expect_line(P, "ok", other_side=True, why=lambda w: w and "other_side" in w),
          expect_line(P, "extra", side=other(P["side"]), other_side=True, why=lambda w: w and "OPPOSITE" in w and "other_side" in w),
          attention_has(P["pair"], "other_side=1", "extra=1")))
scen("p07 a row with a stop", "pairs", P, f"update public.signal_alerts set stop = entry - 0.1 where {where(P)};",
     both(expect_line(P, "ok", stop_or_target_rows=1, why=lambda w: w and "stop_or_target" in w), attention_has(P["pair"], "stop_or_target=1")))
scen("p08 a row with a target", "pairs", P, f"update public.signal_alerts set target = entry + 0.1 where {where(P)};",
     both(expect_line(P, "ok", stop_or_target_rows=1), attention_has(P["pair"], "stop_or_target=1")))
scen("p09 a bar before live_ms, no mail: not_mailable before_go_live (the sim's own line)", "pairs", PL, "", both(expect_line(PL, "not_mailable", why="before_go_live")))
scen("p10 a bar before live_ms, mailed anyway", "pairs", PL, mail(PL), expect_line(PL, "ok", why="mailed although before_go_live", entry_diff_ticks=0))
scen("p11 go-live one bar after the entry, mail there", "pairs", P, "", expect_line(P, "ok", why="mailed although before_go_live"), live=P["bar"] + M5)
scen("p12 go-live one bar after the entry, no mail", "pairs", P, f"delete from public.signal_alerts where {where(P)};", expect_line(P, "not_mailable", why="before_go_live"),
     live=P["bar"] + M5)
scen("p13 go-live at the entry's bar: due", "pairs", P, f"delete from public.signal_alerts where {where(P)};", expect_line(P, "missing"), live=P["bar"])
scen("p14 not_sent: status failed", "pairs", P, f"update public.signal_alerts set status = 'failed' where {where(P)};",
     both(expect_line(P, "not_sent", mail_status="failed"), attention_has(P["pair"], "not_sent_rows=1")))
scen("p15 dup: a second row for one follower", "pairs", P, copy_row(P), both(expect_line(P, "dup", mail_rows=2), attention_has(P["pair"], "dup=1")))
nb = next(b for b in range(P["bar"] + M5, P["bar"] + 900 * M5, M5) if (P["pair"], b) not in entries and utc(b).weekday() < 4 and utc(b).hour not in (20, 21, 22))
NB = dict(P, bar=nb)
scen("p16 extra: a row at a bar with no entry", "pairs", NB, row(P["pair"], nb, "5min", RULE),
     both(expect_line(NB, "extra", side="SELL", why=lambda w: w and "recount" in w), attention_has(P["pair"], "extra=1")))


# ---- the first v13 day and the day before (the go-live constant as it is in the file) ----
def day_lines(verdict, why_has, need_lines=True):
    def check(out):
        ls = [r for r in out if r["rt"] == "LINE"]
        bad = [(r["inst"], r["bar"], r["verdict"], r["data"].get("why")) for r in ls if r["verdict"] != verdict or (why_has and why_has not in (r["data"].get("why") or ""))
               or (not why_has and r["data"].get("why") is not None)]
        if need_lines and not ls:
            return "no LINE on the day (the data's day has no entry: pick a first seed that has one)"
        return None if not bad else f"bad lines {bad[:6]}"
    return check


def all_summaries(verdict, **keys):
    def check(out):
        ss = [r for r in out if r["rt"] == "SUMMARY"]
        bad = [(r["inst"], r["verdict"], r["data"].get("attention")) for r in ss if r["verdict"] != verdict or any(r["data"].get(k) != v for k, v in keys.items())]
        return None if len(ss) == 5 and not bad else f"SUMMARY {[(r['inst'], r['verdict'], r['data'].get('attention')) for r in ss]}"
    return check


scen("p17 the first v13 GMO day (key 20261130, START_MS = live_ms): every entry ok (none before_go_live), the five SUMMARY OK", "pairs", None, "",
     both(day_lines("ok", None), all_summaries("OK", go_live_utc=fmt(LIVE)), run_has(keys="20261130..20261130", go_live_utc=fmt(LIVE))), s=FIRST_S, e=FIRST_E)
scen("p18 the GMO day before it (key 20261127, v42's): every entry not_mailable before_go_live", "pairs", None, "",
     both(day_lines("not_mailable", "before_go_live"), all_summaries("OK")), s=PREV_S, e=PREV_E)
# ---- the RUN row's counts (README.md v13.3) ----
scen("p19 a '15min' macdx row of the pair (v12's id) in the day: RUN macdx_rows_not_5min 1, the pair's SUMMARY other_macdx_1h_rule_rows=1", "pairs", P,
     row(P["pair"], P["bar"] - P["bar"] % M15, "15min", RULE_V12),
     both(expect_line(P, "ok"), run_has(macdx_rows_not_5min=1, macdx_5min_rows_other_pairs=0, other_macdx_5min_rule_rows=0), attention_has(P["pair"], "other_macdx_1h_rule_rows=1")))
scen("p20 a '1h' macdx row of EUR/USD (v11's id) in the day: RUN macdx_rows_not_5min 1", "pairs", P, row("EUR/USD", P["bar"] - P["bar"] % HOUR, "1h", RULE_V11),
     both(expect_line(P, "ok"), run_has(macdx_rows_not_5min=1, macdx_5min_rows_other_pairs=0, other_macdx_5min_rule_rows=0), attention_has("EUR/USD", "other_macdx_1h_rule_rows=1")))
scen("p21 the mail on '15min' under the v13 id (the wrong chart): missing, RUN macdx_rows_not_5min 1", "pairs", P, f"update public.signal_alerts set interval = '15min' where {where(P)};",
     both(expect_line(P, "missing"), run_has(macdx_rows_not_5min=1, other_macdx_5min_rule_rows=0), attention_has(P["pair"], "missing=1", "other_macdx_1h_rule_rows=1")))
scen("p22 the mail on '5min' under v12's id (the wrong id): missing, RUN other_macdx_5min_rule_rows 1", "pairs", P, f"update public.signal_alerts set rule = '{RULE_V12}' where {where(P)};",
     both(expect_line(P, "missing"), run_has(macdx_rows_not_5min=0, other_macdx_5min_rule_rows=1), attention_has(P["pair"], "missing=1", "other_macdx_1h_rule_rows=1")))
scen("p23 a '5min' macdx row of gold (v11's id) and one of GBP/JPY (the v13 id) in the day: RUN macdx_5min_rows_other_pairs 2, the five unaffected", "pairs", P,
     row("XAU/USD", P["bar"], "5min", RULE_V11) + row("GBP/JPY", P["bar"], "5min", RULE),
     both(expect_line(P, "ok"), run_has(macdx_rows_not_5min=0, macdx_5min_rows_other_pairs=2, other_macdx_5min_rule_rows=0), summary_ok(P["pair"]), only_insts(FIVE)))
# ---- the files (README.md v13.1: which files hold a day and its history) ----
K = key_of(P["bar"])
Kd = dt.datetime.strptime(K, "%Y%m%d").date()
kback = lambda n: (Kd - dt.timedelta(days=n)).strftime("%Y%m%d")
far = next(n for n in (7, 6, 8) if (Kd - dt.timedelta(days=n)).weekday() != 6)
scen(f"p24 the 5-minute files of the key before P's ({kback(1)}) missing: history_files_missing=2 (production's walk reads it)", "pairs", P,
     f"delete from public.gmo_kline_files where symbol = '{sym_of(P['pair'])}' and interval = '5min' and date_key = '{kback(1)}';",
     attention_has(P["pair"], "history_files_missing=2"))
scen(f"p25 the 5-minute files of a key the walk never reaches ({kback(far)}, K-{far}) missing: not counted, OK", "pairs", P,
     f"delete from public.gmo_kline_files where symbol = '{sym_of(P['pair'])}' and interval = '5min' and date_key = '{kback(far)}';",
     both(summary_ok(P["pair"]), expect_line(P, "ok")))
s0, _ = day_of(P["bar"])
hole = [s0 + 60 * 60000 + i * M5 for i in range(3)] if utc(s0).weekday() != 6 else [s0 + 120 * 60000 + i * M5 for i in range(3)]
scen("p26 three 5-minute bars cut out of the day's files: day_hours_missing=3 (5-minute steps)", "pairs", P,
     file_rows(sym_of(P["pair"]), K, "x ->> 'openTime' not in (" + ", ".join(f"'{h}'" for h in hole) + ")"),
     attention_has(P["pair"], "day_hours_missing=3"))
MON = next(x for x in okp if kwd(x) == 0)  # an entry on a Monday key: its file starts at Sunday 22:00
MK = key_of(MON["bar"])
sun = int(dt.datetime.strptime(MK, "%Y%m%d").replace(tzinfo=UTC).timestamp() * 1000) - 3 * HOUR  # Sunday 21:00 UTC
add_sun = lambda side: (f"update public.gmo_kline_files set body = jsonb_set(body, '{{data}}', jsonb_build_array(jsonb_set(body -> 'data' -> 0, '{{openTime}}', to_jsonb('{sun - 2 * M5}'::text)), "
                        f"jsonb_set(body -> 'data' -> 0, '{{openTime}}', to_jsonb('{sun - M5}'::text))) || (body -> 'data')) where symbol = '{sym_of(MON['pair'])}' and interval = '5min' "
                        f"and date_key = '{MK}' and price_type = '{side}';")
scen("p27 Sunday 20:50 and 20:55 bars put into a Monday key's files: closure_dropped=2 (the market shut for the whole 5-minute bar)", "pairs", MON, add_sun("BID") + add_sun("ASK"),
     attention_has(MON["pair"], "closure_dropped=2", "rows_outside_key_day(day roll moved?)=4"))
hb = [s0 + 90 * 60000, s0 + 100 * 60000]
scen("p28 an ASK row and a BID row cut out of the day's files: merge_dropped=2 (a bar with no ask, a bar with no bid)", "pairs", P,
     file_rows(sym_of(P["pair"]), K, f"x ->> 'openTime' <> '{hb[0]}'", side="ASK") + file_rows(sym_of(P["pair"]), K, f"x ->> 'openTime' <> '{hb[1]}'", side="BID"),
     attention_has(P["pair"], "merge_dropped=2", "day_hours_missing=2"))
scen("p29 a BID row twice in the day's file: duplicate_bars=1", "pairs", P,
     f"update public.gmo_kline_files set body = jsonb_set(body, '{{data}}', (body -> 'data') || jsonb_build_array(body -> 'data' -> 5)) where symbol = '{sym_of(P['pair'])}' "
     f"and interval = '5min' and date_key = '{K}' and price_type = 'BID';",
     attention_has(P["pair"], "duplicate_bars=1"))
# ---- the subscriptions (the '5min' rows; the old '15min' / '1h' rows are not v43's) ----
scen("p30 no '5min' subscription, mail there", "pairs", P, f"delete from public.signal_alert_subscriptions where pair = '{P['pair']}' and interval = '5min';",
     both(expect_line(P, "ok", why="mailed although no_subscription"), attention_has(P["pair"], "no_subscription_row")))
scen("p31 no '5min' subscription, no mail", "pairs", P,
     f"delete from public.signal_alert_subscriptions where pair = '{P['pair']}' and interval = '5min'; delete from public.signal_alerts where {where(P)};",
     expect_line(P, "not_mailable", why="no_subscription"))
scen("p32 only the old '15min' / '1h' rows of the follower: no subscription for v13", "pairs", P,
     f"delete from public.signal_alert_subscriptions where pair = '{P['pair']}' and interval = '5min';"
     f"insert into public.signal_alert_subscriptions (who, pair, interval, rule) values ('u1', '{P['pair']}', '15min', 'macdx'), ('u1', '{P['pair']}', '1h', 'macdx');",
     both(expect_line(P, "ok", why="mailed although no_subscription"), attention_has(P["pair"], "no_subscription_row")))
scen("p33 USD/JPY: one of two followers' rows deleted (one row is enough: a limit)", "pairs", U, f"delete from public.signal_alerts where {where(U)} and who = 'u2';",
     both(expect_line(U, "ok", mail_rows=1), summary_ok("USD/JPY")))
scen("p34 USD/JPY: both rows, two followers: ok", "pairs", U, "", both(expect_line(U, "ok", mail_rows=2), summary_ok("USD/JPY")))
# ---- the weekend window (the close time open + 5 min: Friday from 21:00 UTC is never judged) ----
if PW:
    live_w = PW["bar"] - M5 if PW["bar"] < LIVE else None
    scen("p35 a bar that closes in the weekend window (Friday 21:00 to 21:55 UTC), mailed anyway: ok, said", "pairs", PW, mail(PW),
         expect_line(PW, "ok", why="mailed although weekend_window"), live=live_w)
    scen("p36 the same bar, no mail: not_mailable weekend_window", "pairs", PW, f"delete from public.signal_alerts where {where(PW)};",
         expect_line(PW, "not_mailable", why="weekend_window"), live=live_w)
else:
    no_case("p35 a bar that closes in the weekend window, mailed anyway: ok, said", "the data has no entry on a bar that closes Friday 21:00 to 21:55 UTC")
    no_case("p36 the same bar, no mail: not_mailable weekend_window", "the data has no entry on a bar that closes Friday 21:00 to 21:55 UTC")
if PF:
    scen("p37 a Friday bar opened 20:45 or 20:50 UTC (closes before 21:00), go-live before it, no mail: missing (judged by production, not weekend_window)", "pairs", PF,
         f"delete from public.signal_alerts where {where(PF)};", expect_line(PF, "missing"), live=PF["bar"] - M5)
else:
    no_case("p37 a Friday bar opened 20:45 or 20:50 UTC (closes before 21:00), go-live before it, no mail: missing", "the data has no entry on a Friday bar opened 20:45 or 20:50 UTC")
# the Sunday side of the weekend window (README.md v13.1: production does not judge while isPossiblyClosed, Sunday before 22:00 UTC; isMarketClosed, the closure test of
# usableBars, keeps Sunday bars from 21:00). The bench's winter hours have no Sunday bar before 22:00, so twelve made-up bars opened Sunday 21:00 to 21:55 UTC are put at
# the start of a Monday key's BID and ASK files of one pair (MON's), from the last close c0 of the Saturday key before it: a drop of j at one bar and a rise to c0 + j at the
# next make the MACD line a new top one bar after the rise (a SELL entry there; j, a fifth of the price, is far above the walk's MACD). No mail row is written for them.
SUN_J = 0.2


def sun_bars(rows):
    """the twelve Sunday 21:00 to 21:55 bars of MON's pair and key MK as BID and ASK rows: rows = 12 multipliers of j around c0 (0 = c0)"""
    sym, d = sym_of(MON["pair"]), (3 if MON["pair"].endswith("JPY") else 5)
    sat = (dt.datetime.strptime(MK, "%Y%m%d") - dt.timedelta(days=2)).strftime("%Y%m%d")
    last = {}
    for ln in open(f"{pdir}/files.tsv", encoding="utf-8"):
        s_, side, iv, key, body = ln.rstrip("\n").split("\t")
        if s_ == sym and iv == "5min" and key == sat:
            last[side] = float(json.loads(body)["data"][-1]["close"])
    c0, spread = last["BID"], round(last["ASK"] - last["BID"], d)
    out = {"BID": [], "ASK": []}
    prev = c0
    for i, k in enumerate(rows):
        c = round(c0 + k * SUN_J * c0, d)
        for side, add in (("BID", 0.0), ("ASK", spread)):
            o, cl = prev + add, c + add
            out[side].append({"openTime": str(sun + i * M5), "open": f"{o:.{d}f}", "high": f"{max(o, cl):.{d}f}", "low": f"{min(o, cl):.{d}f}", "close": f"{cl:.{d}f}"})
        prev = c
    return "".join(f"update public.gmo_kline_files set body = jsonb_set(body, '{{data}}', '{json.dumps(out[side])}'::jsonb || (body -> 'data')) where symbol = '{sym}' "
                   f"and interval = '5min' and date_key = '{MK}' and price_type = '{side}';" for side in ("BID", "ASK"))


def sun_lines(opens, verdict, why):
    """MON's pair has at least one LINE on the Sunday bars opened at `opens` (UTC hh:mm), and every such LINE has this verdict and why"""
    want = {f"{utc(sun).strftime('%Y-%m-%d')} {hm}" for hm in opens}

    def check(out):
        ls = [r for r in out if r["rt"] == "LINE" and r["inst"] == MON["pair"] and r["bar"] in want]
        bad = [(r["bar"], r["side"], r["verdict"], r["data"].get("why")) for r in ls if r["verdict"] != verdict or r["data"].get("why") != why]
        if not ls:
            return f"no LINE of {MON['pair']} on the Sunday bars {sorted(want)} (the made-up bars gave no entry there)"
        return None if not bad else f"lines {bad}"
    return check


SUN_DAY = day_of(sun)
scen("p38 made-up Sunday bars opened 21:00 to 21:55 UTC in a Monday key's files (usable: isMarketClosed keeps Sunday from 21:00), the entries on bars opened 21:00 to 21:50 "
     "(closing in the weekend window, isPossiblyClosed Sunday before 22:00), no mail: not_mailable weekend_window", "pairs", None, sun_bars([-1] + [1] * 11),
     sun_lines([f"21:{m:02d}" for m in range(0, 55, 5)], "not_mailable", "weekend_window"), s=SUN_DAY[0], e=SUN_DAY[1])
scen("p39 the same with the rise at 21:50: the entry on the bar opened 21:55 (closing at 22:00, judged), no mail: missing (not weekend_window)", "pairs", None,
     sun_bars([0] * 9 + [-1, 1, 1]), sun_lines(["21:55"], "missing", "no row in signal_alerts for an expected entry that production could mail"), s=SUN_DAY[0], e=SUN_DAY[1])
# ---- the mails' close and send times (README.md v13.3: closed_at the open + 5 min; sent_at within the close's 10 minutes, freshFor("5min")) ----
sent_at = lambda secs: f"update public.signal_alerts set sent_at = bar_time + interval '5 minutes' + interval '{secs} seconds' where {where(P)};"
scen("p40 the mail sent 30 minutes after its close: ok, sent_outside_window (lag 1800 s)", "pairs", P, sent_at(1800),
     both(expect_line(P, "ok", sent_outside_window_rows=1, lag_max_s=1800.0, why=lambda w: w and "sent_outside_window" in w),
          attention_has(P["pair"], "sent_outside_window=1", lacks=("closed_at_not_bar_close",)), summary_has(P["pair"], sent_outside_window=1, closed_at_not_bar_close=0)))
scen("p41 the mail sent before its close (open + 1 min): ok, sent_outside_window (lag -240 s)", "pairs", P,
     f"update public.signal_alerts set sent_at = bar_time + interval '1 minute' where {where(P)};",
     both(expect_line(P, "ok", sent_outside_window_rows=1, lag_min_s=-240.0), attention_has(P["pair"], "sent_outside_window=1", lacks=("closed_at_not_bar_close",))))
scen("p42 closed_at the open + 15 minutes (a 15-minute close), sent 2 s after it: closed_at_not_bar_close and sent_outside_window (602 s after the close; the lag from the "
     "row's own closed_at says 2 s)", "pairs", P,
     f"update public.signal_alerts set closed_at = bar_time + interval '15 minutes', sent_at = bar_time + interval '15 minutes' + interval '2 seconds' where {where(P)};",
     both(expect_line(P, "ok", closed_at_not_bar_close_rows=1, sent_outside_window_rows=1, lag_max_s=2.0, why=lambda w: w and "closed_at_not_bar_close" in w),
          attention_has(P["pair"], "closed_at_not_bar_close=1", "sent_outside_window=1"), summary_has(P["pair"], closed_at_not_bar_close=1, sent_outside_window=1)))
scen("p43 closed_at the open + 10 minutes, sent 2 s after it (302 s after the close, inside the window): closed_at_not_bar_close only", "pairs", P,
     f"update public.signal_alerts set closed_at = bar_time + interval '10 minutes', sent_at = bar_time + interval '10 minutes' + interval '2 seconds' where {where(P)};",
     both(expect_line(P, "ok", closed_at_not_bar_close_rows=1, sent_outside_window_rows=None), attention_has(P["pair"], "closed_at_not_bar_close=1", lacks=("sent_outside_window",))))
scen("p44 the mail sent exactly 10 minutes after its close (the window's end, equality in): ok, OK", "pairs", P, sent_at(600),
     both(expect_line(P, "ok", why=None, sent_outside_window_rows=None, lag_max_s=600.0), summary_ok(P["pair"])))
scen("p45 the mail sent 10 minutes and 1 second after its close: sent_outside_window", "pairs", P, sent_at(601),
     both(expect_line(P, "ok", sent_outside_window_rows=1), attention_has(P["pair"], "sent_outside_window=1")))

# ---- the shares (no recount: rows only), each on its own chart (signal-alerts v44): 4063.T and 7974.T on '1h' (v6), 7267.T and 8058.T on '5min' (v7),
# the others on '15min' (v5) ----
S0 = ms_of(2026, 12, 2, 14, 30)  # a New York share's 15-minute bar on a weekday of the bench: 2026-12-02 09:30 New York
SS, SE = day_of(S0)
SH = {"pair": "AAPL", "bar": S0, "side": "SELL"}


def srow(side="SELL", entry=231.45, who="u1", bar=S0, closed=None, interval="15min", status="sent", stop="null", target="null", rule=SRULE, pair="AAPL", lag=61000):
    closed = bar + {"5min": M5, "15min": M15, "30min": 2 * M15, "1h": HOUR}.get(interval, M15) if closed is None else closed
    return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, sent_at, who) values "
            f"('signal', '{pair}', '{interval}', '{iso(bar)}', '{iso(closed)}', '{side}', {entry}, {stop}, {target}, '{rule}', '{status}', '{iso(closed + lag)}', '{who}');")


def subs(pair, n=2, interval="15min"):
    return "insert into public.signal_alert_subscriptions (who, pair, interval, rule) values " + ", ".join(f"('u{i + 1}', '{pair}', '{interval}', 'stockmacd')" for i in range(n)) + ";"


SUBS = subs("AAPL")
CLEAN = SUBS + srow() + srow(who="u2")
scen("s00 control: two followers, one side, one entry, no stop or target, on '15min' under v5", "stocks", None, CLEAN,
     both(expect_line(SH, "ok", mail_rows=2, entries=1, subscriptions=2, chart="15min"), summary_ok("AAPL"), summary_has("AAPL", chart="15min"),
          run_has(sql="stocks.sql v13", rule=SRULE, rule_1h=SRULE_1H, rule_5min=SRULE_5MIN, charts="4063.T:1h,6861.T:1h,7203.T:30min,7267.T:5min,7974.T:1h,8035.T:1h,8058.T:5min,8306.T:30min,9983.T:5min,META:1h,MSFT:30min,TSLA:1h", shares_followed_15min=1, subscriptions_15min=2, stockmacd_subscriptions_not_15min=0)),
     s=SS, e=SE)
scen("s01 both sides in one bar (other_side)", "stocks", None, CLEAN + srow(side="BUY", who="u3"),
     both(expect_line(SH, "check", side="BUY,SELL", why=lambda w: w and "other_side" in w), attention_has("AAPL", "other_side=1")), s=SS, e=SE)
scen("s02 two entries in one bar (entries_differ)", "stocks", None, SUBS + srow() + srow(who="u2", entry=231.47),
     both(expect_line(SH, "check", entries=2, why=lambda w: w and "entries_differ" in w), attention_has("AAPL", "entries_differ=1")), s=SS, e=SE)
scen("s03 a row with a target (stop_or_target)", "stocks", None, SUBS + srow() + srow(who="u2", target=232),
     both(expect_line(SH, "check", stop_or_target_rows=1), attention_has("AAPL", "stop_or_target=1")), s=SS, e=SE)
scen("s04 a row with a stop (stop_or_target)", "stocks", None, SUBS + srow() + srow(who="u2", stop=230),
     both(expect_line(SH, "check", stop_or_target_rows=1), attention_has("AAPL", "stop_or_target=1")), s=SS, e=SE)
scen("s05 another share's row on '1h' under v5: interval_not_its_chart", "stocks", None, SUBS + srow() + srow(who="u2", interval="1h", closed=S0 + M15),
     both(expect_line(SH, "check", interval_not_its_chart_rows=1, why=lambda w: w and "interval_not_its_chart" in w and "rule_not_its_chart" not in w),
          attention_has("AAPL", "interval_not_its_chart=1")), s=SS, e=SE)
scen("s06 another share's row on '1h' under the 1-hour id v6 (closed an hour after): interval_not_its_chart, rule_not_its_chart, closed_at_not_within_its_bar", "stocks", None,
     SUBS + srow() + srow(who="u2", interval="1h", rule=SRULE_1H),
     both(expect_line(SH, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1, closed_at_not_within_its_bar_rows=1),
          attention_has("AAPL", "interval_not_its_chart=1", "rule_not_its_chart=1", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
scen("s07 another share's row on '15min' under v6: rule_not_its_chart", "stocks", None, SUBS + srow() + srow(who="u2", rule=SRULE_1H),
     both(expect_line(SH, "check", rule_not_its_chart_rows=1, why=lambda w: w and "rule_not_its_chart" in w and "interval_not_its_chart" not in w),
          attention_has("AAPL", "rule_not_its_chart=1")), s=SS, e=SE)
scen("s08 closed_at 16 minutes after the open: closed_at_not_within_its_bar (15 minutes)", "stocks", None, SUBS + srow() + srow(who="u2", closed=S0 + 16 * 60000),
     both(expect_line(SH, "check", closed_at_not_within_its_bar_rows=1), attention_has("AAPL", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
S1 = ms_of(2026, 12, 2, 20, 45)  # New York's 15:45 bar, the session's last (closes 16:00 New York = 21:00 UTC)
scen("s09 New York's last bar (15:45, closed at 16:00): ok", "stocks", None, SUBS + srow(bar=S1) + srow(bar=S1, who="u2"),
     both(expect_line(dict(SH, bar=S1), "ok", mail_rows=2), summary_ok("AAPL")), s=SS, e=SE)
S2 = ms_of(2026, 12, 2, 2, 15)  # a Tokyo bar: 11:15 JST (the morning session's last, closed 11:30), judged about 16 minutes later (Yahoo's delay)
T0 = {"pair": "9432.T", "bar": S2, "side": "BUY"}  # v45: NTT (7203.T is on '30min' since v45)
scen("s10 a Tokyo share's 11:15 bar mailed 16 minutes after its close: ok (the lag is told, not judged)", "stocks", None,
     subs("9432.T", 1) + srow(pair="9432.T", bar=S2, side="BUY", entry=150.5, lag=16 * 60000),
     both(expect_line(T0, "ok", mail_rows=1, lag_min_s=960.0, chart="15min"), summary_ok("9432.T")), s=SS, e=SE)
scen("s11 not_sent", "stocks", None, SUBS + srow() + srow(who="u2", status="failed"),
     both(expect_line(SH, "check", why="not_sent"), attention_has("AAPL", "not_sent_rows=1")), s=SS, e=SE)
scen("s12 dup", "stocks", None, CLEAN + srow(who="u3"), both(expect_line(SH, "check", why="dup"), attention_has("AAPL", "dup=1")), s=SS, e=SE)
scen("s13 a row of v40's 1-hour id (v4) of the share in the day: counted, never compared", "stocks", None,
     CLEAN + srow(rule=SRULE_V40, interval="1h", bar=S0 - HOUR, closed=S0),
     both(expect_line(SH, "ok"), attention_has("AAPL", "other_stockmacd_rule_rows=1")), s=SS, e=SE)
scen("s14 a row, nobody follows", "stocks", None, srow(), both(expect_line(SH, "ok", subscriptions=0), attention_has("AAPL", "no_subscription_row")), s=SS, e=SE)
scen("s15 the followers' '1h' rows only (their '15min' rows missing): no_subscription_row, and the RUN row counts them as not on '15min'", "stocks", None,
     subs("AAPL", 2, "1h") + srow() + srow(who="u2"),
     both(attention_has("AAPL", "no_subscription_row"), run_has(shares_followed_15min=0, subscriptions_15min=0, stockmacd_subscriptions_not_15min=2)), s=SS, e=SE)
scen("s16 a row of the day before: not in this day", "stocks", None, SUBS + srow(bar=SS - M15),
     lambda out: None if not [r for r in out if r["rt"] != "RUN"] else f"rows {[(r['rt'], r['inst'], r['bar']) for r in out]}", s=SS, e=SE)
# 4063.T (Shin-Etsu Chemical) on its 1-hour chart: followed by its '15min' rows (its follow), mailed on '1h' under v6, closed an hour (or half an hour) after the open
J0 = ms_of(2026, 12, 2, 1, 0)  # the bar opened 10:00 JST, closed 11:00 JST; judged some 15 minutes later (Yahoo's Tokyo delay, docs 8.141)
JS = {"pair": "4063.T", "bar": J0, "side": "BUY"}
JSUBS = subs("4063.T")
jrow = lambda **kw: srow(pair="4063.T", bar=kw.pop("bar", J0), side="BUY", entry=kw.pop("entry", 1000.5), interval=kw.pop("interval", "1h"), rule=kw.pop("rule", SRULE_1H),
                         lag=kw.pop("lag", 15 * 60000 + 2000), **kw)
scen("s17 4063.T: two followers by their '15min' rows, a '1h' row each under v6, closed an hour after the open: ok (its follow is expected, not a finding)", "stocks", None,
     JSUBS + jrow() + jrow(who="u2"),
     both(expect_line(JS, "ok", mail_rows=2, subscriptions=2, chart="1h"), summary_ok("4063.T"), summary_has("4063.T", chart="1h", subscriptions=2),
          run_has(charts="4063.T:1h,6861.T:1h,7203.T:30min,7267.T:5min,7974.T:1h,8035.T:1h,8058.T:5min,8306.T:30min,9983.T:5min,META:1h,MSFT:30min,TSLA:1h", shares_followed_15min=1, subscriptions_15min=2, stockmacd_subscriptions_not_15min=0)), s=SS, e=SE)
J1 = ms_of(2026, 12, 2, 2, 0)  # the 11:00 JST bar, ended at the lunch break 11:30 (half an hour)
scen("s18 4063.T's 11:00 JST bar, closed at 11:30 (a half bar): ok", "stocks", None, JSUBS + jrow(bar=J1, closed=J1 + 30 * 60000) + jrow(bar=J1, closed=J1 + 30 * 60000, who="u2"),
     both(expect_line(dict(JS, bar=J1), "ok", mail_rows=2), summary_ok("4063.T")), s=SS, e=SE)
scen("s19 4063.T: a row on '15min' under v5 (v42's form) from the first v13 day on: interval_not_its_chart and rule_not_its_chart", "stocks", None,
     JSUBS + jrow() + jrow(who="u2", interval="15min", rule=SRULE, closed=J0 + M15),
     both(expect_line(JS, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1), attention_has("4063.T", "interval_not_its_chart=1", "rule_not_its_chart=1")),
     s=SS, e=SE)
scen("s20 4063.T: a row on '1h' under v5: rule_not_its_chart", "stocks", None, JSUBS + jrow() + jrow(who="u2", rule=SRULE),
     both(expect_line(JS, "check", rule_not_its_chart_rows=1, why=lambda w: w and "rule_not_its_chart" in w and "interval_not_its_chart" not in w),
          attention_has("4063.T", "rule_not_its_chart=1")), s=SS, e=SE)
scen("s21 4063.T: a row on '15min' under v6: interval_not_its_chart", "stocks", None, JSUBS + jrow() + jrow(who="u2", interval="15min", closed=J0 + HOUR),
     both(expect_line(JS, "check", interval_not_its_chart_rows=1, why=lambda w: w and "interval_not_its_chart" in w and "rule_not_its_chart" not in w),
          attention_has("4063.T", "interval_not_its_chart=1")), s=SS, e=SE)
scen("s22 4063.T: closed_at 61 minutes after the open: closed_at_not_within_its_bar (1 hour)", "stocks", None, JSUBS + jrow() + jrow(who="u2", closed=J0 + 61 * 60000),
     both(expect_line(JS, "check", closed_at_not_within_its_bar_rows=1), attention_has("4063.T", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
scen("s23 4063.T beside AAPL in one day: each read on its own chart, both ok", "stocks", None, JSUBS + jrow() + jrow(who="u2") + CLEAN,
     both(expect_line(JS, "ok", chart="1h"), expect_line(SH, "ok", chart="15min"), summary_ok("4063.T"), summary_ok("AAPL"), run_has(shares_followed_15min=2, subscriptions_15min=4)),
     s=SS, e=SE)

# signal-alerts v44 (the owner, 2026-11-29): Honda (7267.T) and Mitsubishi Corporation (8058.T) on their 5-minute chart under v7, Nintendo (7974.T) on its 1-hour chart
# under v6; each followed by its '15min' rows (its follow). Made-up entries (no real price). stockBarEnd on '5min': 5 minutes after the open, 10 for Tokyo's 15:20 bar
K0 = ms_of(2026, 12, 2, 4, 30)  # 7267.T's bar opened 13:30 JST, closed 13:35 JST; judged some 15 minutes later (Yahoo's Tokyo delay; not measured on 5-minute bars)
KS = {"pair": "7267.T", "bar": K0, "side": "SELL"}
KSUBS = subs("7267.T")
krow = lambda **kw: srow(pair=kw.pop("pair", "7267.T"), bar=kw.pop("bar", K0), side="SELL", entry=kw.pop("entry", 1000.5), interval=kw.pop("interval", "5min"),
                         rule=kw.pop("rule", SRULE_5MIN), lag=kw.pop("lag", 15 * 60000 + 2000), **kw)
scen("s24 7267.T: two followers by their '15min' rows, a '5min' row each under v7, closed 5 minutes after the open: ok (its follow is expected, not a finding)", "stocks", None,
     KSUBS + krow() + krow(who="u2"),
     both(expect_line(KS, "ok", mail_rows=2, subscriptions=2, chart="5min"), summary_ok("7267.T"), summary_has("7267.T", chart="5min", subscriptions=2),
          run_has(rule_5min=SRULE_5MIN, charts="4063.T:1h,6861.T:1h,7203.T:30min,7267.T:5min,7974.T:1h,8035.T:1h,8058.T:5min,8306.T:30min,9983.T:5min,META:1h,MSFT:30min,TSLA:1h", shares_followed_15min=1, subscriptions_15min=2, stockmacd_subscriptions_not_15min=0)), s=SS, e=SE)
K1 = ms_of(2026, 12, 2, 6, 20)  # 7267.T's 15:20 JST bar, the session's last, ended at the closing auction 15:30 (10 minutes)
scen("s25 7267.T's 15:20 JST bar, closed at 15:30 (10 minutes): ok", "stocks", None, KSUBS + krow(bar=K1, closed=K1 + 10 * 60000) + krow(bar=K1, closed=K1 + 10 * 60000, who="u2"),
     both(expect_line(dict(KS, bar=K1), "ok", mail_rows=2), summary_ok("7267.T")), s=SS, e=SE)
scen("s26 7267.T: closed_at 11 minutes after the open: closed_at_not_within_its_bar (10 minutes)", "stocks", None, KSUBS + krow() + krow(who="u2", closed=K0 + 11 * 60000),
     both(expect_line(KS, "check", closed_at_not_within_its_bar_rows=1), attention_has("7267.T", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
scen("s27 7267.T: a row on '15min' under v5, closed 5 minutes after the open: interval_not_its_chart and rule_not_its_chart (not closed_at)", "stocks", None,
     KSUBS + krow() + krow(who="u2", interval="15min", rule=SRULE, closed=K0 + M5),
     both(expect_line(KS, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1), attention_has("7267.T", "interval_not_its_chart=1", "rule_not_its_chart=1")),
     s=SS, e=SE)
scen("s28 7267.T: a row on '5min' under v5: rule_not_its_chart", "stocks", None, KSUBS + krow() + krow(who="u2", rule=SRULE),
     both(expect_line(KS, "check", rule_not_its_chart_rows=1, why=lambda w: w and "rule_not_its_chart" in w and "interval_not_its_chart" not in w),
          attention_has("7267.T", "rule_not_its_chart=1")), s=SS, e=SE)
MS = {"pair": "8058.T", "bar": K0, "side": "SELL"}
scen("s29 8058.T: a row on '5min' under the 1-hour id v6: rule_not_its_chart", "stocks", None, subs("8058.T") + krow(pair="8058.T") + krow(pair="8058.T", who="u2", rule=SRULE_1H),
     both(expect_line(MS, "check", rule_not_its_chart_rows=1, chart="5min", why=lambda w: w and "rule_not_its_chart" in w and "interval_not_its_chart" not in w),
          attention_has("8058.T", "rule_not_its_chart=1")), s=SS, e=SE)
scen("s30 8058.T: a row on '1h' under v6 closed an hour after: interval_not_its_chart, rule_not_its_chart, closed_at_not_within_its_bar", "stocks", None,
     subs("8058.T") + krow(pair="8058.T") + krow(pair="8058.T", who="u2", interval="1h", rule=SRULE_1H, closed=K0 + HOUR),
     both(expect_line(MS, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1, closed_at_not_within_its_bar_rows=1),
          attention_has("8058.T", "interval_not_its_chart=1", "rule_not_its_chart=1", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
NS = {"pair": "7974.T", "bar": J0, "side": "BUY"}
nrow = lambda **kw: srow(pair="7974.T", bar=kw.pop("bar", J0), side="BUY", entry=kw.pop("entry", 1000.5), interval=kw.pop("interval", "1h"), rule=kw.pop("rule", SRULE_1H),
                         lag=kw.pop("lag", 15 * 60000 + 2000), **kw)
scen("s31 7974.T: two followers by their '15min' rows, a '1h' row each under v6, closed an hour after the open: ok", "stocks", None,
     subs("7974.T") + nrow() + nrow(who="u2"),
     both(expect_line(NS, "ok", mail_rows=2, subscriptions=2, chart="1h"), summary_ok("7974.T"), summary_has("7974.T", chart="1h", subscriptions=2)), s=SS, e=SE)
scen("s32 7974.T: a row on '15min' under v5 (v42's form): interval_not_its_chart and rule_not_its_chart", "stocks", None,
     subs("7974.T") + nrow() + nrow(who="u2", interval="15min", rule=SRULE, closed=J0 + M15),
     both(expect_line(NS, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1), attention_has("7974.T", "interval_not_its_chart=1", "rule_not_its_chart=1")),
     s=SS, e=SE)
scen("s33 7974.T: a row on '5min' under v7 (the 5-minute shares' form): interval_not_its_chart and rule_not_its_chart", "stocks", None,
     subs("7974.T") + nrow() + nrow(who="u2", interval="5min", rule=SRULE_5MIN, closed=J0 + M5),
     both(expect_line(NS, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1), attention_has("7974.T", "interval_not_its_chart=1", "rule_not_its_chart=1")),
     s=SS, e=SE)
scen("s34 another share's row on '5min' under v7: interval_not_its_chart and rule_not_its_chart", "stocks", None,
     SUBS + srow() + srow(who="u2", interval="5min", rule=SRULE_5MIN),
     both(expect_line(SH, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1), attention_has("AAPL", "interval_not_its_chart=1", "rule_not_its_chart=1")),
     s=SS, e=SE)
scen("s35 the four and AAPL in one day: each read on its own chart, all ok", "stocks", None,
     JSUBS + jrow() + jrow(who="u2") + KSUBS + krow() + krow(who="u2") + subs("8058.T") + krow(pair="8058.T") + krow(pair="8058.T", who="u2")
     + subs("7974.T") + nrow() + nrow(who="u2") + CLEAN,
     both(expect_line(JS, "ok", chart="1h"), expect_line(KS, "ok", chart="5min"), expect_line(MS, "ok", chart="5min"), expect_line(NS, "ok", chart="1h"),
          expect_line(SH, "ok", chart="15min"), summary_ok("4063.T"), summary_ok("7267.T"), summary_ok("8058.T"), summary_ok("7974.T"), summary_ok("AAPL"),
          run_has(shares_followed_15min=5, subscriptions_15min=10, lines=5)), s=SS, e=SE)

scen("s36 7267.T: a row in v42's and v43's form (on '15min' under v5, closed 15 minutes after the open): all three labels", "stocks", None,
     KSUBS + krow() + krow(who="u2", interval="15min", rule=SRULE, closed=K0 + M15),
     both(expect_line(KS, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1, closed_at_not_within_its_bar_rows=1),
          attention_has("7267.T", "interval_not_its_chart=1", "rule_not_its_chart=1", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
scen("s37 8058.T: closed_at 11 minutes after the open: closed_at_not_within_its_bar (10 minutes)", "stocks", None,
     subs("8058.T") + krow(pair="8058.T") + krow(pair="8058.T", who="u2", closed=K0 + 11 * 60000),
     both(expect_line(MS, "check", closed_at_not_within_its_bar_rows=1, why=lambda w: w and "closed_at_not_within_its_bar" in w and "interval_not_its_chart" not in w),
          attention_has("8058.T", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
scen("s38 7974.T: closed_at 61 minutes after the open: closed_at_not_within_its_bar (1 hour)", "stocks", None,
     subs("7974.T") + nrow() + nrow(who="u2", closed=J0 + 61 * 60000),
     both(expect_line(NS, "check", closed_at_not_within_its_bar_rows=1, why=lambda w: w and "closed_at_not_within_its_bar" in w and "interval_not_its_chart" not in w),
          attention_has("7974.T", "closed_at_not_within_its_bar=1")), s=SS, e=SE)

# signal-alerts v45 (the owner, 2026-11-29): Mitsubishi UFJ Financial Group (8306.T), Toyota Motor (7203.T) and Microsoft (MSFT) on their 30-minute chart under v8,
# each followed by its '15min' rows. Made-up entries (no real price). stockBarEnd on '30min': 30 minutes after the open (Tokyo's 11:30 auction bar to 12:00)
U0 = ms_of(2026, 12, 2, 4, 30)  # 8306.T's bar opened 13:30 JST, closed 14:00 JST
US_ = {"pair": "8306.T", "bar": U0, "side": "BUY"}
urow = lambda **kw: srow(pair=kw.pop("pair", "8306.T"), bar=kw.pop("bar", U0), side="BUY", entry=kw.pop("entry", 1000.5), interval=kw.pop("interval", "30min"),
                         rule=kw.pop("rule", SRULE_30MIN), lag=kw.pop("lag", 15 * 60000 + 2000), **kw)
scen("s39 8306.T: two followers by their '15min' rows, a '30min' row each under v8, closed 30 minutes after the open: ok", "stocks", None,
     subs("8306.T") + urow() + urow(who="u2"),
     both(expect_line(US_, "ok", mail_rows=2, subscriptions=2, chart="30min"), summary_ok("8306.T"), summary_has("8306.T", chart="30min", subscriptions=2),
          run_has(rule_30min=SRULE_30MIN)), s=SS, e=SE)
U1 = ms_of(2026, 12, 2, 2, 30)  # 8306.T's 11:30 JST auction bar, to 12:00
scen("s40 8306.T's 11:30 JST auction bar, closed at 12:00 (30 minutes): ok", "stocks", None, subs("8306.T") + urow(bar=U1) + urow(bar=U1, who="u2"),
     both(expect_line(dict(US_, bar=U1), "ok", mail_rows=2), summary_ok("8306.T")), s=SS, e=SE)
scen("s41 8306.T: closed_at 31 minutes after the open: closed_at_not_within_its_bar (30 minutes)", "stocks", None,
     subs("8306.T") + urow() + urow(who="u2", closed=U0 + 31 * 60000),
     both(expect_line(US_, "check", closed_at_not_within_its_bar_rows=1, why=lambda w: w and "closed_at_not_within_its_bar" in w and "interval_not_its_chart" not in w),
          attention_has("8306.T", "closed_at_not_within_its_bar=1")), s=SS, e=SE)
scen("s42 8306.T: a row in v44's form (on '15min' under v5, closed 15 minutes after the open): interval_not_its_chart and rule_not_its_chart", "stocks", None,
     subs("8306.T") + urow() + urow(who="u2", interval="15min", rule=SRULE, closed=U0 + M15),
     both(expect_line(US_, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1), attention_has("8306.T", "interval_not_its_chart=1", "rule_not_its_chart=1")),
     s=SS, e=SE)
YS = {"pair": "7203.T", "bar": U0, "side": "BUY"}
scen("s43 7203.T: a row on '30min' under v6 (the 1-hour id): rule_not_its_chart", "stocks", None, subs("7203.T") + urow(pair="7203.T") + urow(pair="7203.T", who="u2", rule=SRULE_1H),
     both(expect_line(YS, "check", rule_not_its_chart_rows=1, chart="30min", why=lambda w: w and "rule_not_its_chart" in w and "interval_not_its_chart" not in w),
          attention_has("7203.T", "rule_not_its_chart=1")), s=SS, e=SE)
MF = {"pair": "MSFT", "bar": S0, "side": "BUY"}
scen("s44 MSFT: two followers, a '30min' row each under v8 on New York's 9:30 bar, closed at 10:00: ok", "stocks", None,
     subs("MSFT") + urow(pair="MSFT", bar=S0, lag=61000) + urow(pair="MSFT", bar=S0, who="u2", lag=61000),
     both(expect_line(MF, "ok", mail_rows=2, chart="30min"), summary_ok("MSFT")), s=SS, e=SE)
scen("s45 another share's row on '30min' under v8: interval_not_its_chart and rule_not_its_chart", "stocks", None,
     SUBS + srow() + srow(who="u2", interval="30min", rule=SRULE_30MIN, closed=S0 + M15),
     both(expect_line(SH, "check", interval_not_its_chart_rows=1, rule_not_its_chart_rows=1), attention_has("AAPL", "interval_not_its_chart=1", "rule_not_its_chart=1")),
     s=SS, e=SE)

with concurrent.futures.ThreadPoolExecutor(max_workers=int(opt("--jobs", "4"))) as pool:
    results = list(pool.map(lambda t: t(), tasks))
npass = sum(1 for _, okk, _, _ in results if okk)
for name, okk, why, shown in results:
    if SHOW:
        print("\n".join(shown))
    print(("PASS " if okk else "FAIL ") + name + ("" if okk else ": " + why))
print(f"scenarios {len(results)}, passed {npass}, failed {len(results) - npass}")
sys.exit(0 if npass == len(results) else 1)
