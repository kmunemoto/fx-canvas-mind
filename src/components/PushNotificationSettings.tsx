import { useCallback, useEffect, useState } from "react";
import { BellRing, Loader2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";

// Push notifications for the profit watch (2026-12-31, the owner's ask: 「duetからmuseみたいな感じでプッシュ通知ほしい、利益の通知」).
// profit-watch sends one on each +5,000 yen step, to every device turned on here. Mail keeps going as before.
// iPhone: Web Push works only from the app added to the Home Screen (iOS 16.4+), and permission is asked from a tap.

export const WEB_PUSH_URL = "https://endcqzewujdvimdlazhj.supabase.co/functions/v1/web-push";

type State = "loading" | "unsupported" | "needs-home-screen" | "denied" | "off" | "on";

const callWebPush = async (body: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("login_required");
  const res = await fetch(WEB_PUSH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.ok !== true) throw new Error(data && typeof data.error === "string" ? data.error : `http_${res.status}`);
  return data as Record<string, unknown>;
};

const urlB64ToBytes = (s: string): Uint8Array<ArrayBuffer> => {
  const b64 = (s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches === true ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const registration = async (): Promise<ServiceWorkerRegistration> => {
  const had = await navigator.serviceWorker.getRegistration("/");
  if (!had) await navigator.serviceWorker.register("/sw.js");
  return navigator.serviceWorker.ready;
};

const PushNotificationSettings = () => {
  const { locale } = useLocale();
  const ja = locale === "ja";
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!supported()) {
      setState(isIos() && !isStandalone() ? "needs-home-screen" : "unsupported");
      return;
    }
    if (isIos() && !isStandalone()) {
      setState("needs-home-screen");
      return;
    }
    if (Notification.permission === "denied") {
      setState("denied");
      return;
    }
    try {
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      if (!sub) {
        setState("off");
        return;
      }
      const st = await callWebPush({ action: "status", endpoint: sub.endpoint });
      setState(st.thisDevice === true ? "on" : "off");
    } catch {
      setState("off");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const turnOn = async () => {
    setBusy(true);
    try {
      // Must run from the tap: iOS asks only then
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "denied" : "off");
        toast.error(ja ? "通知が許可されませんでした" : "Notifications were not allowed");
        return;
      }
      const { publicKey } = await callWebPush({ action: "public-key" });
      if (typeof publicKey !== "string") throw new Error("keys_unavailable");
      const reg = await registration();
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToBytes(publicKey) });
      await callWebPush({ action: "subscribe", subscription: sub.toJSON() });
      setState("on");
      toast.success(ja ? "この端末で通知を受け取ります" : "This device will get notifications");
    } catch (e) {
      toast.error(ja ? `通知をオンにできませんでした（${(e as Error).message}）` : `Could not turn on notifications (${(e as Error).message})`);
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    try {
      const reg = await registration();
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await callWebPush({ action: "unsubscribe", endpoint: sub.endpoint }).catch(() => {});
        await sub.unsubscribe().catch(() => false);
      }
      setState("off");
      toast.success(ja ? "この端末の通知をオフにしました" : "Notifications are off on this device");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setBusy(true);
    try {
      const r = await callWebPush({ action: "test" });
      if (Number(r.sent) > 0) toast.success(ja ? "テスト通知を送りました" : "Test notification sent");
      else toast.error(ja ? "送れませんでした。もう一度オンにしてみてください" : "Could not send. Try turning it on again");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 rounded-lg bg-secondary border border-border space-y-3">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <BellRing className="h-4 w-4" />
        {ja ? "含み益のプッシュ通知" : "Profit push notifications"}
      </h3>
      <p className="text-xs text-muted-foreground">
        {ja
          ? "含み益が 5,000円増えるごとに、この端末に通知します（メールも今までどおり届きます）。"
          : "Get a notification on this device each time open profit rises by 5,000 yen (emails continue as before)."}
      </p>

      {state === "loading" && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}

      {state === "needs-home-screen" && (
        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <Smartphone className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>
            {ja
              ? "iPhone では、Safari の共有ボタンから「ホーム画面に追加」をして、ホーム画面のアイコンから開いたときだけ通知をオンにできます。"
              : "On iPhone, add this site to the Home Screen (Safari's Share button → Add to Home Screen) and open it from there to turn notifications on."}
          </span>
        </div>
      )}

      {state === "unsupported" && (
        <p className="text-xs text-muted-foreground">
          {ja ? "このブラウザはプッシュ通知に対応していません。" : "This browser does not support push notifications."}
        </p>
      )}

      {state === "denied" && (
        <p className="text-xs text-muted-foreground">
          {ja
            ? "通知がブロックされています。端末の設定でこのアプリの通知を許可してから、もう一度開いてください。"
            : "Notifications are blocked. Allow them for this app in your device settings, then reopen it."}
        </p>
      )}

      {state === "off" && (
        <button
          onClick={turnOn}
          disabled={busy}
          className="w-full px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : ja ? "この端末で通知を受け取る" : "Get notifications on this device"}
        </button>
      )}

      {state === "on" && (
        <div className="space-y-2">
          <p className="text-xs text-foreground">{ja ? "この端末で受け取っています。" : "This device is getting notifications."}</p>
          <div className="flex gap-2">
            <button
              onClick={sendTest}
              disabled={busy}
              className="flex-1 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 disabled:opacity-50"
            >
              {ja ? "テスト送信" : "Send a test"}
            </button>
            <button
              onClick={turnOff}
              disabled={busy}
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-transparent text-muted-foreground text-xs font-medium hover:bg-accent hover:text-foreground disabled:opacity-50"
            >
              {ja ? "オフにする" : "Turn off"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PushNotificationSettings;
