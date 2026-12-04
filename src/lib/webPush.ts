import { supabase } from "@/integrations/supabase/client";

// Public VAPID key (safe to ship in the browser; the private key lives only on the server).
export const VAPID_PUBLIC_KEY = "BE6_132yWTH_pwbJy272Udg0u-nWVxKbRWw00hyP82PWiV-OJtlsBHCyV7UKjQsCsWeY8BIQabNbhqYqQNFlyS4";

export type PushResult = "registered" | "unsupported" | "open-in-new-tab" | "denied" | "error";

const toBytes = (b64: string) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Call from a button click. */
export async function enablePush(): Promise<PushResult> {
  if (!pushSupported()) return "unsupported";
  if (window.top !== window.self) return "open-in-new-tab";
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") return "denied";
  try {
    const reg = await navigator.serviceWorker.register("/push-sw.js", { scope: "/push/" });
    await navigator.serviceWorker.ready.catch(() => undefined);
    const sub = (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(VAPID_PUBLIC_KEY) }));
    const j = sub.toJSON();
    const { data: u } = await supabase.auth.getUser();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("push_subscriptions").insert({ endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, user_id: u.user?.id ?? null });
    if (error && error.code !== "23505") throw error;
    localStorage.setItem("pushEnabled", "1");
    return "registered";
  } catch (e) {
    console.error("enablePush failed", e);
    return "error";
  }
}

/** Admin only: sends a pop-up to every subscribed phone/browser. */
export async function sendPush(title: string, body: string, url = "/", category: "live" | "announcements" = "announcements") {
  const { data, error } = await supabase.functions.invoke("send-push", { body: { title, body, url, category } });
  if (error) console.error("send-push failed", error);
  return { data, error };
}

export type PushPrefs = { notify_live: boolean; notify_announcements: boolean; quiet_start: number | null; quiet_end: number | null; timezone: string };

/** Endpoint of this device's subscription, or null when not subscribed. */
export async function currentEndpoint(): Promise<string | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/push/");
  const sub = await reg?.pushManager.getSubscription();
  return sub?.endpoint ?? null;
}

export async function getPushPrefs(endpoint: string): Promise<PushPrefs | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase as any).rpc("get_push_preferences", { _endpoint: endpoint });
  return (data?.[0] as PushPrefs) ?? null;
}

export async function savePushPrefs(endpoint: string, p: PushPrefs) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (supabase as any).rpc("set_push_preferences", { _endpoint: endpoint, _notify_live: p.notify_live, _notify_announcements: p.notify_announcements, _quiet_start: p.quiet_start, _quiet_end: p.quiet_end, _timezone: p.timezone });
}
