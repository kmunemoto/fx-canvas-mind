import { useMemo, useState } from "react";
import { useT } from "@/lib/i18n";
import { formatJst } from "@/lib/candleTime";
import {
  DEV25, dev25Now, dev25Results, dev25Says, dev25Totals, gapOf, longDay, shortDay, signed, tokyoDay, underOf, yen, yenLine, yenMean,
  type Dev25Candle, type Dev25Read, type Dev25Result, type Dev25Say,
} from "@/lib/dev25";

// docs §8.172: the owner's 25-day-average method under a Tokyo share's daily
// chart — what it stands at now, every signal of the last ten years with what
// it made, how deep it went and how long it took (those still held with the
// rest), and what the count on 420 shares says of it. Every number of 「いま」 is
// worked out at the price of the chart's newest candle.
const SHOWN = 3;
// a day down by this much may be a split not adjusted for
const FELL = -0.2;

interface Props {
  // null: the function did not answer it
  dev25: Dev25Read | null;
  candles: ReadonlyArray<Dev25Candle>;
  // when the newest candle's price is from, where the ticker made it (null: the
  // candle is as the function answered it)
  pricedAt: number | null;
}

const Dev25Panel = ({ dev25, candles, pricedAt }: Props) => {
  const w = useT().chart.dev25;
  const [all, setAll] = useState(false);
  const last = candles[candles.length - 1];
  const now = useMemo(
    () => (dev25 ? dev25Now(dev25, candles) : null),
    // the newest candle and the one before it are all it reads of them
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dev25, last?.datetime, last?.close, last?.low, candles.length],
  );
  if (!dev25 || !now) {
    return (
      <div className="rounded-lg border border-border p-2 space-y-0.5" data-testid="live-dev25">
        <p className="text-[10px] text-muted-foreground">{w.title}</p>
        <p className="text-xs" data-testid="live-dev25-failed">{w.failed}</p>
      </div>
    );
  }
  const r = dev25;
  const results = dev25Results(r, now);
  const totals = dev25Totals(results);
  const newest = results[results.length - 1] ?? null;
  const held = newest?.held ? newest : null;
  // (a day of another year with its year)
  const dayOf = (d: string) => (d.slice(0, 4) === now.day.slice(0, 4) ? shortDay(d) : longDay(d));
  const deepest = (x: Dev25Result) => w.deepest(signed(x.deepest) === "0.0" ? null : signed(x.deepest));
  const [price, line, avg] = [yen(now.price), now.line === null ? "—" : yenLine(now.line), now.mean === null ? "—" : yenMean(now.mean, now.price)];
  const order = r.order;
  // what the numbers are of, where it is not the price now; and whether the open
  // that carries the order out has gone by, only its bar not being here yet: its
  // day is not whole, or a price of a day after the order's has come
  const when = now.behind ? w.priceOf(dayOf(now.day), now.judged) : null;
  const next = order !== null && r.missing !== null && r.missing > order.signal.day ? r.missing : null;
  const gone = next !== null || (order !== null && pricedAt !== null && tokyoDay(pricedAt) > order.signal.day);
  const say = (k: Dev25Say): string => {
    const s = w.says;
    switch (k) {
      case "short": return s.short(r.days);
      case "none": return s.none(when, line, avg, price, now.gap === null ? "—" : gapOf(now.gap));
      case "today": return s.today(dayOf(now.day));
      case "maybeBuy": return s.maybeBuy(when, price, line, dayOf(now.day));
      case "waiting": return s.waiting(when, price, line);
      case "bought": {
        if (!order) return "";
        const d = dayOf(order.signal.day);
        const fell = order.move <= FELL ? s.fell(signed(order.move)) : "";
        return r.order_odd !== null
          ? s.boughtOdd(d, longDay(r.order_odd))
          : `${s.bought(d, yen(order.signal.close), yenMean(order.signal.mean, order.signal.close), underOf(order.signal), gone, next && dayOf(next))}${fell}`;
      }
      case "selling": return order ? s.selling(dayOf(order.signal.day), yen(order.signal.close), yenMean(order.signal.mean, order.signal.close), held ? yen(held.trade.paid) : "—", gone, next && dayOf(next)) : "";
      case "held": {
        if (!held) return "";
        const pl = signed(held.gain);
        const t = held.trade;
        return `${s.held(when, dayOf(t.bought), yen(t.paid), w.heldFor(t.days), price, pl === "0.0" ? "even" : held.gain < 0 ? "loss" : "gain", pl, deepest(held))}${t.odd === null ? "" : w.heldOdd(longDay(t.odd))}`;
      }
      case "heldLoss": return s.heldLoss(when, avg);
      case "heldGain": return s.heldGain(when, avg);
      case "heldBack": return s.heldBack(when, avg);
      case "maybeSell": return s.maybeSell(when, price, avg, dayOf(now.day));
      case "heldUnder": return s.heldUnder(when, line);
      case "soldToday": return newest?.trade.sold ? s.soldToday(dayOf(newest.trade.sold), yen(newest.price), signed(newest.gain), newest.trade.days) : "";
      case "keptToday": {
        const x = held?.trade.refused[held.trade.refused.length - 1];
        return x ? s.keptToday(dayOf(x.signal.day), dayOf(x.day), yen(x.open)) : "";
      }
      case "odd": return s.odd(now.odd === null ? null : longDay(now.odd));
    }
  };
  const says = dev25Says(r, now);
  const today = r.today !== null && newest !== null && (newest.trade.bought === r.today || newest.trade.sold === r.today || newest.trade.refused.some((x) => x.day === r.today));
  // the time of the price it is worked out at: the ticker's or the answer's,
  // whichever is of that day; without one, that day's close (of a day not begun,
  // the last price before it)
  const theirs = r.priced_at === null ? null : Date.parse(r.priced_at);
  const at = [pricedAt, theirs].find((x) => x !== null && tokyoDay(x) === now.day) ?? (!now.judged && theirs !== null && tokyoDay(theirs) < now.day ? theirs : null);
  const priceSaid = at === null ? w.priceOf(dayOf(now.day), now.judged) : w.priceAt(formatJst(at, "ja-JP", { withTime: true, withYear: false }));
  const from = r.from > r.list_from ? r.from : r.list_from;
  const to = r.to ?? now.day;
  const rows = [...results].reverse();
  const shown = all ? rows : rows.slice(0, SHOWN);
  const oddOnes = totals.odd.sold + totals.odd.held;

  return (
    <section className="rounded-lg border border-border p-2 space-y-1.5" data-testid="live-dev25">
      <p className="text-[10px] text-muted-foreground">{w.title}</p>
      <div className="space-y-0.5 text-xs" data-testid="live-dev25-now">
        {r.missing !== null && <p data-testid="live-dev25-missing">{w.missing(dayOf(r.missing), when)}</p>}
        {says.map((k) => <p key={k} data-testid={`live-dev25-say-${k}`}>{say(k)}</p>)}
        {today && <p>{w.opening}</p>}
        {!r.sure && r.to !== null && <p>{w.unsure(dayOf(r.to))}</p>}
      </div>
      <p className="text-[10px] text-muted-foreground" data-testid="live-dev25-asof">{w.asOf(priceSaid, r.to === null ? null : dayOf(r.to))}</p>
      <p className="text-[10px] text-muted-foreground" data-testid="live-dev25-whose">{w.whose}</p>

      {r.days >= DEV25.days && (
        <h4 className="pt-1 text-[11px] font-semibold text-foreground">{w.listTitle(longDay(from), longDay(to), r.from <= r.list_from)}</h4>
      )}
      {r.cut && <p className="text-[11px] text-warning" data-testid="live-dev25-cut">{w.cut(longDay(r.from))}</p>}
      {order?.side === "buy" && <p className="text-xs" data-testid="live-dev25-pending">{w.pending(longDay(order.signal.day), gone, next && longDay(next))}</p>}
      {rows.length === 0 ? (
        r.days >= DEV25.days && <p className="text-xs" data-testid="live-dev25-none">{w.noneYet(longDay(from), longDay(to), order?.side === "buy")}</p>
      ) : (
        <>
          <div className="space-y-0.5 text-xs" data-testid="live-dev25-totals">
            {totals.mean !== null && totals.deepest !== null && totals.longest !== null &&
              w.totals(when, totals.sold + totals.held, totals.sold, totals.held, signed(totals.mean), signed(totals.deepest), totals.longest, totals.passed).map((s) => <p key={s}>{s}</p>)}
            {totals.thin > 0 && <p>{w.thinTotals(totals.thin, totals.sold + totals.held)}</p>}
            {oddOnes > 0 && <p>{w.oddTotals(when, oddOnes, totals.odd.sold, totals.odd.held, totals.odd.now === null ? null : signed(totals.odd.now), totals.mean === null)}</p>}
          </div>
          <p className="text-[10px] text-muted-foreground" data-testid="live-dev25-listnote">{w.totalsNote}{w.listNote}</p>
          <ul className="divide-y divide-border rounded-lg border border-border" data-testid="live-dev25-list">
            {shown.map((x) => {
              const t = x.trade;
              return (
                <li key={t.bought} className="space-y-0.5 px-2 py-1 text-[11px]" data-testid="live-dev25-row" data-held={x.held ? "true" : "false"}>
                  <p>{w.buyRow(longDay(t.signal.day), longDay(t.bought), yen(t.paid))}</p>
                  <p>{t.sale !== null && t.sold !== null ? w.sellRow(longDay(t.sale.day), longDay(t.sold), yen(x.price)) : w.heldRow(when, yen(x.price))}</p>
                  <p className="font-semibold">{x.held ? w.heldSum(when, signed(x.gain), w.heldFor(t.days), deepest(x)) : w.sum(signed(x.gain), t.days, deepest(x))}</p>
                  {x.older && <p className="text-muted-foreground">{w.older}</p>}
                  {t.back && <p className="text-muted-foreground">{w.backRow(longDay(t.back.day), yen(t.back.close), signed(t.back.close / t.paid - 1))}</p>}
                  {t.refused.map((f) => <p key={f.day} className="text-muted-foreground">{w.refusedRow(longDay(f.signal.day), longDay(f.day), yen(f.open))}</p>)}
                  {t.passed.length > 0 && <p className="text-muted-foreground">{w.passedRow(t.passed.map((p) => longDay(p.day)))}</p>}
                  {t.thin && <p className="text-muted-foreground">{w.thinRow}</p>}
                  {t.odd !== null && <p className="text-muted-foreground">{w.oddRow(longDay(t.odd))}</p>}
                </li>
              );
            })}
          </ul>
          {rows.length > SHOWN && (
            <button
              type="button"
              onClick={() => setAll(!all)}
              aria-expanded={all}
              className="rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
              data-testid="live-dev25-more"
            >
              {all ? w.less : w.more(rows.length - SHOWN)}
            </button>
          )}
        </>
      )}
      <details data-testid="live-dev25-study">
        <summary className="cursor-pointer text-[11px] text-muted-foreground hover:text-foreground">{w.studyTitle}</summary>
        <ul className="list-disc space-y-0.5 pl-4 pt-1 text-[11px] text-muted-foreground">
          {w.study.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </details>
    </section>
  );
};

export default Dev25Panel;
