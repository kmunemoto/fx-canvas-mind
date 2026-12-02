-- v48 (docs §8.158; the owner, 2026-12-02: 「金は30分足で判断して」, not measured
-- first): gold's MACD fade on its 30-minute chart (signal-alerts v48,
-- indicators.ts MACDH_INTERVAL_OF, GOLD_MACDH_CHART). A follow of it is a
-- 'macdx' row on ('XAU/USD', '30min'), which the interval check did not allow
-- (20261011120000_gold_minutes_all_day.sql: '1min', '5min', '15min', '1h',
-- '4h' and '1day' only).
--
-- The check gains '30min'; nothing else changes and no row is changed. The
-- function says which chart a rule may be followed on (indicators.ts
-- isIndicatorChartFor: '30min' is gold's MACD fade's only); the check here
-- only bounds what can be stored.
--
-- Applied before the function (docs §10: migration → functions → screen). The
-- '30min' twin of each gold '1h' 'macdx' row is added after it, by hand,
-- before the function's release; the '1h' rows stay.

alter table public.signal_alert_subscriptions drop constraint if exists signal_alert_subscriptions_interval_check;
alter table public.signal_alert_subscriptions add constraint signal_alert_subscriptions_interval_check
  check ("interval" = any (array['1min', '5min', '15min', '30min', '1h', '4h', '1day']));
