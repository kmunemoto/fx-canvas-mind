-- 含み益のお知らせを、メールと同じ段でプッシュ通知でも送る（Web Push）。2026-12-31。
--
-- オーナーの依頼（2026-12-31）: 「duetからmuseみたいな感じでプッシュ通知ほしい、利益の通知」→「作って」。
--
-- - push_subscriptions: 端末ごとの購読（ブラウザが返す endpoint と鍵）。書くのは web-push 関数（service role）だけ。
--   本人は自分の行を読める（設定画面に「この端末で受け取る」を出すため）。
-- - VAPID の鍵の組（送り手の証明）は Vault にだけ置く。初めて要るときに web-push 関数が作って入れる。
--   秘密鍵を読めるのは service role だけ（get_web_push_vapid_keys）。公開鍵は誰でも読める（web_push_public_key）。
-- - profit_watch_alerts.push_result: そのお知らせのプッシュの結果（"sent 1/1" など）。ほかの列の意味は変えない。

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_success_at timestamptz,
  last_error text,
  last_error_at timestamptz,
  fail_count integer not null default 0
);
comment on table public.push_subscriptions is
  '端末ごとの Web Push の購読。書き込みは web-push 関数（service role）だけ。本人は自分の行を読める。送り先が 404・410 を返した行は消す。';
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;
grant select (id, user_id, endpoint, user_agent, created_at, last_success_at, last_error_at) on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'push_subscriptions' and policyname = 'Users can read own push subscriptions') then
    create policy "Users can read own push subscriptions"
      on public.push_subscriptions for select to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end $$;

alter table public.profit_watch_alerts add column if not exists push_result text;
comment on column public.profit_watch_alerts.push_result is
  'このお知らせのプッシュ通知の結果（"sent 1/1"、"sent 0/1, failed 1" など）。この人に購読が無ければ null。メールの status とは別。';

-- VAPID の鍵の組（Vault の名前: web_push_vapid_public / web_push_vapid_private）
create or replace function public.get_web_push_vapid_keys()
returns table (public_key text, private_key text)
language sql
security definer
set search_path = ''
as $$
  select
    (select decrypted_secret from vault.decrypted_secrets where name = 'web_push_vapid_public' limit 1),
    (select decrypted_secret from vault.decrypted_secrets where name = 'web_push_vapid_private' limit 1);
$$;
revoke all on function public.get_web_push_vapid_keys() from public, anon, authenticated;
grant execute on function public.get_web_push_vapid_keys() to service_role;

-- まだ無いときだけ入れる。もうあれば、今ある公開鍵を返す（同時に2つ作られても、片方だけが残る）
create or replace function public.init_web_push_vapid_keys(p_public text, p_private text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing text;
begin
  perform pg_advisory_xact_lock(hashtext('web_push_vapid_keys'));
  select decrypted_secret into existing from vault.decrypted_secrets where name = 'web_push_vapid_public' limit 1;
  if existing is not null then return existing; end if;
  if p_public !~ '^[A-Za-z0-9_-]{80,100}$' or p_private !~ '^[A-Za-z0-9_-]{40,50}$' then
    raise exception 'bad vapid keys';
  end if;
  perform vault.create_secret(p_private, 'web_push_vapid_private', 'Web Push の VAPID 秘密鍵（profit-watch・web-push が使う）');
  perform vault.create_secret(p_public, 'web_push_vapid_public', 'Web Push の VAPID 公開鍵');
  return p_public;
end;
$$;
revoke all on function public.init_web_push_vapid_keys(text, text) from public, anon, authenticated;
grant execute on function public.init_web_push_vapid_keys(text, text) to service_role;

create or replace function public.web_push_public_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'web_push_vapid_public' limit 1;
$$;
revoke all on function public.web_push_public_key() from public;
grant execute on function public.web_push_public_key() to anon, authenticated, service_role;
