-- 含み益の見張り（profit-watch）。楽天証券の約定メールから読んだ保有中のポジションを
-- 1分おきに今の値段で評価し、含み益が閾値（既定 5000 円）以上になったらメールで知らせる。
-- 既存の positions（アプリのプランから入った建玉）とは別の表。既存の表・関数は変えない。

create table if not exists public.watched_positions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  broker text not null check (broker in ('rakuten_cfd', 'rakuten_fx')),
  -- 楽天のメールに書かれた銘柄名（「金」「豪ドル/ドル」）
  symbol text not null,
  -- 値段を取る名前（XAU/USD, AUD/USD, EUR/JPY ...）。後ろが決済通貨。
  pair text not null check (pair ~ '^[A-Z]{3}/[A-Z]{3}$'),
  direction text not null check (direction in ('BUY', 'SELL')),
  -- 楽天CFD は枚数（Lot）、楽天FX は通貨数（10000 など）
  quantity numeric not null check (quantity > 0),
  -- 値段 1 動いたときの、数量 1 あたりの損益（決済通貨建て）。楽天CFD 金 = 1、楽天FX = 1
  multiplier numeric not null default 1 check (multiplier > 0),
  entry_price numeric not null check (entry_price > 0),
  opened_at timestamptz not null,
  -- 注文番号など、出どころの印（任意）
  source_ref text,
  updated_at timestamptz not null default now()
);

comment on table public.watched_positions is
  '含み益の見張り（profit-watch）が評価する、楽天証券で保有中のポジション。約定メールを読む1時間ごとの見張りが replace_watched_positions で丸ごと書き直す。service role 専用。';

create index if not exists watched_positions_user_idx on public.watched_positions (user_id);

alter table public.watched_positions enable row level security;
revoke all on public.watched_positions from public, anon, authenticated;
grant all on public.watched_positions to service_role;

-- 通知の記録。同じポジション（key）について「下回るまで」は 1 通だけ。
create table if not exists public.profit_watch_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- broker|pair|direction|entry_price|opened_at|quantity。表の書き直しで id が変わっても同じ建玉は同じ key
  position_key text not null,
  pair text not null,
  direction text not null,
  quantity numeric not null,
  entry_price numeric not null,
  price numeric not null,
  usdjpy numeric,
  pnl_yen numeric not null,
  threshold_yen numeric not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  mail_id text,
  error text,
  created_at timestamptz not null default now(),
  -- 含み益が閾値を下回った時刻。null の間は、同じ key に次の通知を出さない
  rearmed_at timestamptz
);

comment on table public.profit_watch_alerts is
  '含み益の見張りが出した通知。rearmed_at が null の行がある key には次を出さない（閾値を下回ると rearmed_at が入る）。service role 専用。';

create unique index if not exists profit_watch_alerts_one_armed
  on public.profit_watch_alerts (position_key) where rearmed_at is null;

alter table public.profit_watch_alerts enable row level security;
revoke all on public.profit_watch_alerts from public, anon, authenticated;
grant all on public.profit_watch_alerts to service_role;

-- 保有中のポジションを丸ごと書き直す（1時間ごとの見張りが呼ぶ）。
-- p_rows: [{broker, symbol, pair, direction, quantity, multiplier?, entry_price, opened_at, source_ref?}, ...]
create or replace function public.replace_watched_positions(p_user uuid, p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if p_user is null then raise exception 'p_user is required'; end if;
  if jsonb_typeof(coalesce(p_rows, '[]'::jsonb)) <> 'array' then raise exception 'p_rows must be a json array'; end if;
  delete from public.watched_positions where user_id = p_user;
  insert into public.watched_positions
    (user_id, broker, symbol, pair, direction, quantity, multiplier, entry_price, opened_at, source_ref)
  select p_user, r.broker, r.symbol, upper(r.pair), upper(r.direction), r.quantity,
         coalesce(r.multiplier, 1), r.entry_price, r.opened_at, r.source_ref
  from jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb)) as r(
    broker text, symbol text, pair text, direction text, quantity numeric,
    multiplier numeric, entry_price numeric, opened_at timestamptz, source_ref text);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.replace_watched_positions(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.replace_watched_positions(uuid, jsonb) to service_role;

-- 本番では、この後 pg_cron に次のジョブを足した（2026-12-19 06:25 UTC ごろ）:
-- select cron.schedule('profit-watch', '* * * * *', $cmd$
--   select net.http_post(
--     url := 'https://endcqzewujdvimdlazhj.supabase.co/functions/v1/profit-watch',
--     headers := jsonb_build_object('Content-Type', 'application/json',
--       'x-sweep-token', (select decrypted_secret from vault.decrypted_secrets where name = 'track_outcomes_sweep_token')),
--     body := '{"mode":"watch"}'::jsonb, timeout_milliseconds := 60000);
-- $cmd$);
