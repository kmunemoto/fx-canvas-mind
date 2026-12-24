
#variable_conflict use_column
declare
  k text;
  s bigint;
  e bigint;
  c bigint;
  total bigint := 1;
  errs integer := 0;
  st text;
  msg text;
begin
  return query select null::text, 'morning'::text, 0::bigint, 'MORNING'::text, null::text, null::text, null::text, 'info'::text,
    json_build_object('version', 'v23', 'keys', array_to_string(p_keys, ','), 'db_now_utc', to_char(now() at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
      'sql_md5', (select md5(q.prosrc) from pg_catalog.pg_proc q where q.oid = 'mc.morning(text[])'::regprocedure),
      'sql_chars', (select length(q.prosrc) from pg_catalog.pg_proc q where q.oid = 'mc.morning(text[])'::regprocedure));
  foreach k in array p_keys loop
    -- the key's GMO day: it starts at 21:00 UTC of the day before
    begin
      s := null;
      if k ~ '^[0-9]{8}$' and k >= '20261222' then
        if to_char(to_date(k, 'YYYYMMDD'), 'YYYYMMDD') = k then
          s := extract(epoch from to_date(k, 'YYYYMMDD'))::bigint * 1000 - 10800000;
        end if;
      end if;
    exception when others then
      s := null;
    end;
    if s is null then
      return query select k, 'morning'::text, 0::bigint, 'REFUSED'::text, null::text, null::text, null::text, 'REFUSED'::text,
        json_build_object('why', 'not a GMO day key from 20261222 on (YYYYMMDD); the keys before are read by routine/prompt-v22.txt');
      total := total + 1;
      errs := errs + 1;
      continue;
    end if;
    e := s + 86400000;
    begin
      return query select k, 'pairs1h-v21'::text, x.n, x.row_type, x.instrument, x.bar_open_utc, x.side, x.verdict, x.data
        from mc.pairs1h_v21(s, e) with ordinality x(row_type, instrument, bar_open_utc, side, verdict, data, n) order by x.n;
      get diagnostics c = row_count;
      total := total + c;
    exception when others then
      get stacked diagnostics st = returned_sqlstate, msg = message_text;
      return query select k, 'pairs1h-v21'::text, 0::bigint, 'ERROR'::text, null::text, null::text, null::text, 'ERROR'::text, json_build_object('sqlstate', st, 'message', left(msg, 200));
      total := total + 1;
      errs := errs + 1;
    end;
    begin
      return query select k, 'gold1h-v21'::text, x.n, x.row_type, x.instrument, x.bar_open_utc, x.side, x.verdict, x.data
        from mc.gold1h_v21(s, e) with ordinality x(row_type, instrument, bar_open_utc, side, verdict, data, n) order by x.n;
      get diagnostics c = row_count;
      total := total + c;
    exception when others then
      get stacked diagnostics st = returned_sqlstate, msg = message_text;
      return query select k, 'gold1h-v21'::text, 0::bigint, 'ERROR'::text, null::text, null::text, null::text, 'ERROR'::text, json_build_object('sqlstate', st, 'message', left(msg, 200));
      total := total + 1;
      errs := errs + 1;
    end;
    begin
      return query select k, 'stocks-v22'::text, x.n, x.row_type, x.instrument, x.bar_open_utc, x.side, x.verdict, x.data
        from mc.stocks_v22(s, e) with ordinality x(row_type, instrument, bar_open_utc, side, verdict, data, n) order by x.n;
      get diagnostics c = row_count;
      total := total + c;
    exception when others then
      get stacked diagnostics st = returned_sqlstate, msg = message_text;
      return query select k, 'stocks-v22'::text, 0::bigint, 'ERROR'::text, null::text, null::text, null::text, 'ERROR'::text, json_build_object('sqlstate', st, 'message', left(msg, 200));
      total := total + 1;
      errs := errs + 1;
    end;
    -- every MACD mail of the day by pair, chart and rule id: "in_check" the ones the three parts above read, "outside" any other
    begin
      return query select k, 'mails'::text, row_number() over (order by m.pair, m.iv, m.rule), 'MAILS'::text, m.pair, null::text, null::text,
          case when m.iv = '1h' and (m.rule = 'stockmacd_12_26_9_w600_1h_fade100of120_in_v10'
            or (m.rule = 'macdx_12_26_9_w600_1h_fade100of120_in_v16' and m.pair in ('USD/JPY', 'EUR/JPY', 'AUD/JPY', 'EUR/USD', 'AUD/USD', 'XAU/USD'))) then 'in_check' else 'outside' end,
          json_build_object('interval', m.iv, 'rule', m.rule, 'mail_rows', m.mail_rows, 'sent_rows', m.sent_rows)
        from (select a.pair, a.interval as iv, a.rule, count(*) as mail_rows, count(*) filter (where a.status = 'sent') as sent_rows
          from public.signal_alerts a
          where a.kind = 'signal' and (a.rule like 'macdx%' or a.rule like 'stockmacd%') and a.bar_time >= to_timestamp(s / 1000.0) and a.bar_time < to_timestamp(e / 1000.0)
          group by a.pair, a.interval, a.rule) m
        order by m.pair, m.iv, m.rule;
      get diagnostics c = row_count;
      total := total + c;
    exception when others then
      get stacked diagnostics st = returned_sqlstate, msg = message_text;
      return query select k, 'mails'::text, 0::bigint, 'ERROR'::text, null::text, null::text, null::text, 'ERROR'::text, json_build_object('sqlstate', st, 'message', left(msg, 200));
      total := total + 1;
      errs := errs + 1;
    end;
  end loop;
  return query select null::text, 'morning'::text, 0::bigint, 'END'::text, null::text, null::text, null::text, case when errs = 0 then 'complete' else 'errors' end,
    json_build_object('rows_before', total, 'errors', errs, 'elapsed_s', round(extract(epoch from clock_timestamp() - statement_timestamp())::numeric, 2));
end
