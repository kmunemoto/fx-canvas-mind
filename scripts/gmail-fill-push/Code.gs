// 楽天証券の約定メールを、FX Tactical Analyzer の見張り（fill-ingest）へ1分おきに送る Apps Script。
// 2026-12-29 のオーナーの依頼: 「常に、楽天証券の Gmail、把握しておいて、僕のポジションが、プラス5000円ごとに通知ちょうだい。」
//
// 使い方（1回だけ）: このファイルと appsscript.json を Apps Script のプロジェクトに貼り、setup を実行して許可する。
// することは「読む」と「送る」だけ。メールを消したり、ラベルを付けたり、返信したりはしない。
// 送るのは tradesys@rakuten-sec.co.jp からの約定メールの件名と本文だけ。

const ENDPOINT = 'https://endcqzewujdvimdlazhj.supabase.co/functions/v1/fill-ingest';
const QUERY = 'from:tradesys@rakuten-sec.co.jp subject:約定 newer_than:2d';
const SENDER = /tradesys@rakuten-sec\.co\.jp/i;
const LOOKBACK_MS = 36 * 3600 * 1000;

/** 1回だけ実行する: 1分おきの予定を作り、すぐに1回送る */
function setup() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'pushFills'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pushFills').timeBased().everyMinutes(1).create();
  pushFills();
}

/** 止めるときに実行する */
function stop() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'pushFills'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

function pushFills() {
  const props = PropertiesService.getScriptProperties();
  const sent = JSON.parse(props.getProperty('sent') || '{}');
  const now = Date.now();
  const out = [];
  GmailApp.search(QUERY, 0, 30).forEach(function (thread) {
    thread.getMessages().forEach(function (m) {
      const id = m.getId();
      if (sent[id]) return;
      if (now - m.getDate().getTime() > LOOKBACK_MS) return;
      if (!SENDER.test(m.getFrom())) return;
      out.push({ id: id, subject: m.getSubject(), body: m.getPlainBody(), date: m.getDate().toISOString() });
    });
  });
  if (out.length === 0) return;
  out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  const res = UrlFetchApp.fetch(ENDPOINT, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getIdentityToken() },
    payload: JSON.stringify({ messages: out.slice(0, 60) }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    console.error('fill-ingest ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
    return; // 次の回にもう一度送る（同じメールは二度入らない）
  }
  out.slice(0, 60).forEach(function (m) { sent[m.id] = now; });
  Object.keys(sent).forEach(function (k) { if (now - sent[k] > 3 * 86400000) delete sent[k]; });
  props.setProperty('sent', JSON.stringify(sent));
}
