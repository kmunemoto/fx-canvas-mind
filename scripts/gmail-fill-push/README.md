# gmail-fill-push（約定メールを1分おきに fill-ingest へ送る Apps Script）

2026-12-29 のオーナーの依頼: 「常に、楽天証券の Gmail、把握しておいて、僕のポジションが、プラス5000円ごとに通知ちょうだい。」

- 動く場所: オーナーの Google アカウント（約定メールが届く受信箱）。Apps Script の1分おきの予定。
- すること: `tradesys@rakuten-sec.co.jp` からの約定メール（2日以内、未送信のもの）の件名と本文を、
  `supabase/functions/fill-ingest` に送る。メールを変えることはしない（読むだけ。`gmail.readonly`）。
- 認証: `ScriptApp.getIdentityToken()`（Google の ID トークン）。受け口は、`public.fill_ingest_clients` にある
  アドレスだけを受け、最初の1回の aud（この Apps Script の印）を覚える。別の Apps Script に替えるときは、
  その行の aud を null にする。
- 入れ方: script.google.com → 新しいプロジェクト → プロジェクトの設定で「appsscript.json マニフェスト ファイルをエディタで表示する」
  をオン → `appsscript.json` と `Code.gs` をこのフォルダの中身に置き換え → `setup` を実行して許可。
- 止め方: `stop` を実行する（または予定を消す）。
- 遅れ: メールが届いてから、この予定（1分おき。Google 側で数分遅れることがある）＋ 見張り（profit-watch、1分おき）。
