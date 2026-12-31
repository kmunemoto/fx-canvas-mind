-- 約定メールを届いて数分で見張りの表に入れる（fill-ingest）。2026-12-29。
--
-- オーナーの依頼（2026-12-29）: 「常に、楽天証券の Gmail、把握しておいて、僕のポジションが、プラス5000円ごとに通知ちょうだい。」
-- これまで public.watched_positions を書くのは、約定メールを1時間ごとに読み直す予定（この repo の外、
-- replace_watched_positions を呼ぶ）だけで、1時間より短い取引は表に入らなかった。
--
-- 書く人が2つになる:
--   (a) 1時間ごとの予定: replace_watched_positions で表を丸ごと書き直す（これまでどおり。正しさの元）。
--   (b) fill-ingest: 約定メール1通ごとに ingest_broker_fill で表を足し引きする（速さのため）。
-- ぶつからないように:
--   - どちらも同じ鍵（pg_advisory_xact_lock）を取ってから表を書く。
--   - (a) が書いた時に「どの時刻までの約定を見たか」（as_of）を watched_positions_sync に残す。
--     (b) は as_of 以前の約定は表に当てない（(a) がもう数えた）。as_of より後の約定だけ当てる。
--   - (a) が as_of を渡したとき（第3引数）は、書き直しのあと、as_of より後に (b) が受けていた約定を当て直す
--     （(a) がメールを読んでから書くまでの間の約定を落とさない）。渡さないとき（今の予定）は、as_of = 書いた時刻。

create table if not exists public.broker_fills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Gmail のメールの id。1通 = 1約定 = 1行
  message_id text not null,
  broker text not null check (broker in ('rakuten_cfd', 'rakuten_fx')),
  symbol text not null,
  -- 値段の名前。分からない銘柄は null（記録だけ）
  pair text check (pair is null or pair ~ '^[A-Z]{3}/[A-Z]{3}$'),
  action text not null check (action in ('open', 'close')),
  side text not null check (side in ('BUY', 'SELL')),
  quantity numeric not null check (quantity > 0),
  price numeric not null check (price > 0),
  executed_at timestamptz not null,
  order_no text,
  received_at timestamptz not null default now(),
  -- 表に当てた結果（opened / closed / covered_by_snapshot / already_present / unknown_symbol / closed_unmatched:数量 …）
  apply_result text,
  unique (user_id, message_id)
);
comment on table public.broker_fills is
  '楽天証券の約定メール1通 = 1行（fill-ingest が受けたもの）。service role 専用。';
create index if not exists broker_fills_user_time_idx on public.broker_fills (user_id, executed_at);
alter table public.broker_fills enable row level security;
revoke all on public.broker_fills from public, anon, authenticated;
grant all on public.broker_fills to service_role;

-- fill-ingest に送ってよい人（Google アカウントのメールアドレス）と、その Apps Script の印（ID トークンの aud。最初の1回で覚える）
create table if not exists public.fill_ingest_clients (
  email text primary key check (email = lower(email)),
  user_id uuid not null references auth.users (id) on delete cascade,
  aud text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);
comment on table public.fill_ingest_clients is
  'fill-ingest に約定メールを送ってよい Google アカウント。aud は最初に来た Apps Script の印で、以後はそれだけを受ける（null にすると、次に来たものを覚え直す）。service role 専用。';
alter table public.fill_ingest_clients enable row level security;
revoke all on public.fill_ingest_clients from public, anon, authenticated;
grant all on public.fill_ingest_clients to service_role;

-- 1時間ごとの書き直しが、どの時刻までの約定を数えたか
create table if not exists public.watched_positions_sync (
  user_id uuid primary key references auth.users (id) on delete cascade,
  as_of timestamptz not null,
  updated_at timestamptz not null default now()
);
comment on table public.watched_positions_sync is
  'replace_watched_positions が最後に書いた時の as_of（その時刻までの約定はもう表に入っている）。fill-ingest はこれより後の約定だけを表に当てる。service role 専用。';
alter table public.watched_positions_sync enable row level security;
revoke all on public.watched_positions_sync from public, anon, authenticated;
grant all on public.watched_positions_sync to service_role;

-- 今の表が書かれた時刻を、最初の as_of にする（その時までの約定は表に入っている）
insert into public.watched_positions_sync (user_id, as_of)
select user_id, max(updated_at) from public.watched_positions group by user_id
on conflict (user_id) do nothing;

-- 1件の約定を表に当てる（中だけで使う）。
-- 新規: 1行足す（同じ注文番号・同じ約定日時の行がもうあれば足さない）。
-- 決済: 反対向きの建玉を減らす。どの建玉を閉じたかはメールに書いていないので、
--       数量がちょうど同じ建玉を先に、その中では新しいものから。足りなければ、新しいものから順に減らす。
create or replace function public.apply_broker_fill(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.broker_fills;
  r record;
  remaining numeric;
  opp text;
  result text;
begin
  select * into f from public.broker_fills where id = p_id;
  if not found then return 'missing'; end if;
  if f.pair is null then
    result := 'unknown_symbol';
  elsif f.action = 'open' then
    if exists (
      select 1 from public.watched_positions
      where user_id = f.user_id and broker = f.broker and opened_at = f.executed_at
        and source_ref = '注文番号' || f.order_no
    ) then
      result := 'already_present';
    else
      insert into public.watched_positions
        (user_id, broker, symbol, pair, direction, quantity, multiplier, entry_price, opened_at, source_ref)
      values (f.user_id, f.broker, f.symbol, f.pair, f.side, f.quantity, 1, f.price, f.executed_at,
              case when f.order_no is null then null else '注文番号' || f.order_no end);
      result := 'opened';
    end if;
  else
    opp := case f.side when 'BUY' then 'SELL' else 'BUY' end;
    remaining := f.quantity;
    for r in
      select id, quantity from public.watched_positions
      where user_id = f.user_id and broker = f.broker and pair = f.pair and direction = opp and opened_at <= f.executed_at
      order by (quantity = f.quantity) desc, opened_at desc, id
    loop
      exit when remaining <= 0;
      if r.quantity <= remaining then
        delete from public.watched_positions where id = r.id;
        remaining := remaining - r.quantity;
      else
        update public.watched_positions set quantity = quantity - remaining, updated_at = now() where id = r.id;
        remaining := 0;
      end if;
    end loop;
    result := case when remaining > 0 then 'closed_unmatched:' || remaining else 'closed' end;
  end if;
  update public.broker_fills set apply_result = result where id = p_id;
  return result;
end;
$$;
revoke all on function public.apply_broker_fill(uuid) from public, anon, authenticated;

-- fill-ingest が1通ごとに呼ぶ
create or replace function public.ingest_broker_fill(
  p_user uuid, p_message_id text, p_broker text, p_symbol text, p_pair text, p_action text, p_side text,
  p_quantity numeric, p_price numeric, p_executed_at timestamptz, p_order_no text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  synced timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('watched_positions:' || p_user::text));
  insert into public.broker_fills
    (user_id, message_id, broker, symbol, pair, action, side, quantity, price, executed_at, order_no)
  values (p_user, p_message_id, p_broker, p_symbol, p_pair, p_action, p_side, p_quantity, p_price, p_executed_at, p_order_no)
  on conflict (user_id, message_id) do nothing
  returning id into new_id;
  if new_id is null then return 'duplicate'; end if;
  select as_of into synced from public.watched_positions_sync where user_id = p_user;
  if synced is not null and p_executed_at <= synced then
    update public.broker_fills set apply_result = 'covered_by_snapshot' where id = new_id;
    return 'covered_by_snapshot';
  end if;
  return public.apply_broker_fill(new_id);
end;
$$;
revoke all on function public.ingest_broker_fill(uuid, text, text, text, text, text, text, numeric, numeric, timestamptz, text) from public, anon, authenticated;
grant execute on function public.ingest_broker_fill(uuid, text, text, text, text, text, text, numeric, numeric, timestamptz, text) to service_role;

-- 1時間ごとの書き直し。第3引数 p_as_of（任意）: この書き直しが数えた約定の、いちばん遅い約定日時（または Gmail を
-- 読み始めた時刻）。渡すと、それより後に fill-ingest が受けていた約定を、書き直しのあとに当て直す。
-- 渡さないと、これまでどおり（as_of = 今）。
drop function if exists public.replace_watched_positions(uuid, jsonb);
create or replace function public.replace_watched_positions(p_user uuid, p_rows jsonb, p_as_of timestamptz default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
  f record;
begin
  if p_user is null then raise exception 'p_user is required'; end if;
  if jsonb_typeof(coalesce(p_rows, '[]'::jsonb)) <> 'array' then raise exception 'p_rows must be a json array'; end if;
  perform pg_advisory_xact_lock(hashtext('watched_positions:' || p_user::text));
  delete from public.watched_positions where user_id = p_user;
  insert into public.watched_positions
    (user_id, broker, symbol, pair, direction, quantity, multiplier, entry_price, opened_at, source_ref)
  select p_user, r.broker, r.symbol, upper(r.pair), upper(r.direction), r.quantity,
         coalesce(r.multiplier, 1), r.entry_price, r.opened_at, r.source_ref
  from jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb)) as r(
    broker text, symbol text, pair text, direction text, quantity numeric,
    multiplier numeric, entry_price numeric, opened_at timestamptz, source_ref text);
  get diagnostics n = row_count;
  insert into public.watched_positions_sync (user_id, as_of, updated_at)
  values (p_user, coalesce(p_as_of, now()), now())
  on conflict (user_id) do update set as_of = excluded.as_of, updated_at = now();
  if p_as_of is not null then
    for f in
      select id from public.broker_fills
      where user_id = p_user and executed_at > p_as_of
      order by executed_at, received_at, id
    loop
      perform public.apply_broker_fill(f.id);
    end loop;
  end if;
  return n;
end;
$$;
comment on function public.replace_watched_positions(uuid, jsonb, timestamptz) is
  '保有中のポジションを丸ごと書き直す（約定メールを読む1時間ごとの見張りが呼ぶ）。p_rows: [{broker, symbol, pair, direction, quantity, multiplier?, entry_price, opened_at, source_ref?}]。p_as_of: 数えた約定のいちばん遅い約定日時（任意。渡すと、その後に fill-ingest が受けた約定を当て直す）';
revoke all on function public.replace_watched_positions(uuid, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.replace_watched_positions(uuid, jsonb, timestamptz) to service_role;
