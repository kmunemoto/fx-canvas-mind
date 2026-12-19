// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」,
// not measured first, as CLAUDE.md says): the MACD fade judged WHILE the bar forms. Its email goes the moment the MACD
// line is seen at the pane's edge (100%) during the bar, without waiting for the bar to close: every fade email in
// force (the five pairs on GMO's 1-hour bars, gold on Twelve Data's 1-hour bars, every share on Yahoo's 1-hour bars;
// gold was on its 30-minute bars as v55 was first built, and moved to its 1-hour bars before the release by the owner's
// 2026-12-17 「金は1時間足で判断して」, not measured first). Nothing of this rule has been measured: the numbers of
// record (macd-fade-measured.ts) are the 96% close rule's.
//
// THE TOUCH RULE, for bar n of a fade chart (its bars oldest first, as the chart draws them):
//   C       the newest 599 CLOSED bars' closes before n (the closes the close rule, macd-fade.ts closeEntryAt, uses
//           for the bars before n)
//   H, L    bar n's high and low so far (while it forms; its final ones once it has closed), rounded as the closes are
//   Zp      zoneAt(macd(C), 598): the bar before n at its close, read in bar n's window. The EMAs are causal, so it is
//           bit for bit closeZonesAt's zp of the window [...C, x] whatever x is: it does not depend on bar n's prices
//   Zh, Zl  the zone at index 599 of macd([...C, H]) and of macd([...C, L])
//   entry   top (a SELL): Zh at FADE_SHARE on the top and Zp not; bottom (a BUY): Zl at FADE_SHARE on the bottom and Zp
//           not (atShare as macd-fade.ts: top > 0 && m >= s * top; bottom < 0 && m <= s * bottom)
//   both    the two at once (a very wide bar): NO entry, and `both` says so (never thrown)
// With H = L = the bar's close this is closeEntryAt / fadeCloseEntryAt bit for bit (the close rule). The line m, the
// signal line g = A9 * m + (1 - A9) * sig and the histogram h = (1 - A9) * (m - sig) each rise strictly with the
// newest close x (macd-ride.ts rideLineAt), so "at the top with x = H" holds exactly when "at the top for some price
// the bar reached so far" does (the bottom with L alike): the rule is "the line reached the pane's edge at some
// moment of the bar so far, after the bar before CLOSED not at that edge" (a mid's high or low is the mid of the bid's
// and the ask's, which may never have been one moment's mid: the rule takes it as it is). Re-arm is unchanged: the
// bar before's close not at the edge, so a bar that touched the edge during the bar and closed off it lets the next
// bar mail again. One mail a bar a side a follower (the claim's key), one side a bar (index.ts mailRide).
//
// The STATE of a bar (fadeStateOf): all of C that is needed — macd-ride.ts's RideState (EMA 12, EMA 26 and the signal
// line at the bar before, and the pane's edges over the 119 bars before) and Zp's two at-the-edge flags at FADE_SHARE —
// so that the run can judge the forming bar each minute from one small row (public.macd_fade_state) and the bar's
// high and low so far, without reading 600 bars a minute. touchEntryFromState is touchEntryAt bit for bit
// (src/test/macd-fade-touch.test.ts). The state keeps Zp's flags only, not Zp's numbers, so an entry here carries no
// zp (TouchEntry; the email never showed it).
//
// Pure: no clock, no I/O. FADE_TOUCH_FROM_MS is a constant the run compares the bars' opens with.

import { macd } from "./macd.ts";
import { LEVEL_WINDOW, zoneAt } from "./macd-level.ts";
import { closeZonesAt, FADE_SHARE, fadeSideOf, type FadeEntry, type FadeZone, type FadeZoneSide } from "./macd-fade.ts";
import { atShare, rideLineAt, rideStateFrom, rideStateOf, type RideState } from "./macd-ride.ts";

// The switch: v55 judges (by the touch rule) only the bars whose OPEN is at or after this moment, on every fade chart
// (the five pairs, gold, the shares). A bar that opened before it is never judged by v55 (v54 judged it at its close).
// 2026-12-20 21:00 UTC (2026-12-21 6:00 JST), the start of GMO's day key 20261221: a Sunday, the start of the week.
// v55 was to switch at 2026-12-17 21:00 UTC (the start of the day key 20261218), and its release missed that time; the
// owner chose the week's start instead (2026-12-18), v55 released over the weekend while the markets are closed (the
// pairs reopen on Sunday at 22:00 UTC, gold at 23:00, Tokyo on Monday at 00:00, New York at 14:30; US winter time),
// so that no bar that would be judged opens between the release and the switch (no GMO bar of the pairs, no session's
// bar of the shares; the sweep that judges gold reads nothing before Sunday 22:00 UTC, index.ts isPossiblyClosed).
// Gold's Twelve Data series is not gold's trading hours: Twelve Data returns a 1-hour bar for every hour from Sunday
// 17:00 UTC (live-chart logic.ts parseTwelveData keeps them, market-hours.ts SUNDAY_PREOPEN_UTC_HOUR), the hours
// before gold's open and its daily break included (seen on the stored bars of US summer time, 2026-08-16 to 10-12;
// winter's not looked at). Its bars of Sunday 17:00 to 20:00 UTC open before the switch and are never judged (they
// close, and the 30 minutes after each close end, while the sweep is shut). Its bars of Sunday 21:00 and 22:00 UTC
// open at and after the switch and are the first gold bars v55 judges, though gold is shut for both (it opens at
// 23:00 UTC in winter): at their close only, by the close's catch-up on their final high and low (index.ts
// fadeAtClose; 22:01 to 22:30 and 23:01 to 23:30 UTC), no minute's check seeing them while they form (the sweep is
// shut before 22:00 and no gold minute is recorded while gold is shut). Before v55 the close rule judged gold's Sunday
// bars that close from 22:00 UTC at their close too. Gold's first bar of trading, Sunday 23:00 UTC, is the first
// judged while it forms
export const FADE_TOUCH_FROM_MS = Date.UTC(2026, 11, 20, 21, 0, 0);

// The closes before the bar: the newest LEVEL_WINDOW - 1 (599)
export const TOUCH_CLOSES = LEVEL_WINDOW - 1;

// An entry of the touch rule: the pane's side the line reached and the fade side of it, the zone where it reached it
// (Zh on the top, Zl on the bottom: the line and the pane's edges with the bar's high or low as its close) and the
// line's share of that edge there. macd-fade.ts's FadeEntry without zp (the state keeps Zp's flags only)
export type TouchEntry = Pick<FadeEntry, "zside" | "side" | "z" | "share0">;

export interface TouchResult {
  // the entry, null when there is none (or nothing could be judged)
  entry: TouchEntry | null;
  // the line at the edge on both sides at once with the bar's high and low (no entry then)
  both: boolean;
}

const NONE: TouchResult = { entry: null, both: false };

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// The newest TOUCH_CLOSES of `closes`; null when there are fewer or one of them is no finite number
const closesBeforeOf = (closes: ReadonlyArray<number>): number[] | null => {
  if (closes.length < TOUCH_CLOSES) return null;
  const w = closes.slice(closes.length - TOUCH_CLOSES);
  for (const c of w) if (!isNum(c)) return null;
  return w;
};

// The entry from the zones at the high (zh) and the low (zl) and Zp's flags (the bar before at the edge, top and bottom)
const entryOf = (zh: FadeZone, zl: FadeZone, zpTop: boolean, zpBottom: boolean, s: number): TouchResult => {
  const top = atShare(zh, "top", s) && !zpTop;
  const bottom = atShare(zl, "bottom", s) && !zpBottom;
  if (top && bottom) return { entry: null, both: true };
  if (!top && !bottom) return NONE;
  const zside: FadeZoneSide = top ? "top" : "bottom";
  const z = top ? zh : zl;
  return { entry: { zside, side: fadeSideOf(zside), z, share0: zside === "top" ? z.m / z.top : z.m / z.bottom }, both: false };
};

// The touch rule on bar n from the closed closes before it (`closesBefore`, oldest first; of more, the newest 599 are
// taken) and its high and low so far, at share s (above 0, at most 1; the emails' FADE_SHARE). No entry on fewer than
// 599 closes, a close, high or low that is no finite number, or a MACD with a gap. The zones are closeZonesAt's on the
// windows [...C, H] and [...C, L], so with H = L = the bar's close this is closeEntryAt on [...C, close]
export const touchEntryAt = (closesBefore: ReadonlyArray<number>, high: number, low: number, s: number = FADE_SHARE): TouchResult => {
  if (!(s > 0 && s <= 1)) throw new RangeError(`touchEntryAt: share ${s}: above 0 and at most 1`);
  if (!isNum(high) || !isNum(low)) return NONE;
  const c = closesBeforeOf(closesBefore);
  if (c === null) return NONE;
  const h = closeZonesAt([...c, high]);
  const l = closeZonesAt([...c, low]);
  if (h === null || l === null) return NONE;
  // h.zp and l.zp are the same numbers (Zp does not depend on the newest close)
  return entryOf(h.z, l.z, atShare(h.zp, "top", s), atShare(h.zp, "bottom", s), s);
};

// The state of a bar (public.macd_fade_state's numbers): macd-ride.ts's RideState of the 599 closed closes before it,
// and whether the bar before was at the pane's edge (FADE_SHARE) at its close, top and bottom (Zp's flags)
export interface FadeState extends RideState {
  zpTop: boolean;
  zpBottom: boolean;
}

// The state of the bar that comes after `closesBefore` (the closed closes before it, oldest first; of more, the newest
// 599 are taken): at a bar's close, the state of the bar now forming. Null on fewer than 599, a close that is no
// finite number, or a MACD with a gap
export const fadeStateOf = (closesBefore: ReadonlyArray<number>): FadeState | null => {
  const c = closesBeforeOf(closesBefore);
  if (c === null) return null;
  const ride = rideStateOf(c);
  const zp = zoneAt(macd(c), TOUCH_CLOSES - 1);
  if (ride === null || zp === null) return null;
  const z: FadeZone = { m: zp.m, top: zp.top, bottom: zp.bottom };
  return { ...ride, zpTop: atShare(z, "top", FADE_SHARE), zpBottom: atShare(z, "bottom", FADE_SHARE) };
};

// A state as a row of public.macd_fade_state (its number and flag columns; the keys and times are the run's)
export const fadeStateRow = (s: FadeState): { e12: number; e26: number; sig: number; top119: number; bottom119: number; zp_top: boolean; zp_bottom: boolean } => ({
  e12: s.e12,
  e26: s.e26,
  sig: s.sig,
  top119: s.top119,
  bottom119: s.bottom119,
  zp_top: s.zpTop,
  zp_bottom: s.zpBottom,
});

// A state read back from a row of public.macd_fade_state (snake case columns): null when one of the five numbers is no
// finite number, an edge is on the wrong side of zero (macd-ride.ts rideStateFrom), or a flag is no boolean
export const fadeStateFrom = (row: unknown): FadeState | null => {
  const ride = rideStateFrom(row);
  if (ride === null) return null;
  const { zp_top, zp_bottom } = row as Record<string, unknown>;
  if (typeof zp_top !== "boolean" || typeof zp_bottom !== "boolean") return null;
  return { ...ride, zpTop: zp_top, zpBottom: zp_bottom };
};

// The touch rule on the state's bar with its high and low so far, at FADE_SHARE (the state's flags are at it):
// touchEntryAt on the closes the state was made from, bit for bit (macd-ride.ts rideLineAt is zoneAt at index 599 of
// the window rebuilt with the price). No entry when the high or the low is no finite number
export const touchEntryFromState = (state: FadeState, high: number, low: number): TouchResult => {
  if (!isNum(high) || !isNum(low)) return NONE;
  return entryOf(rideLineAt(state, high), rideLineAt(state, low), state.zpTop, state.zpBottom, FADE_SHARE);
};
