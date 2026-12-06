export const PUBLIC_LIVE_HEARTBEAT_WINDOW_MS = 2 * 60 * 1000;

export function validLiveTitle(title: string) {
  const length = title.trim().length;
  return length >= 3 && length <= 100;
}

export function isViewerBroadcastLive(stream: { owner_id?: string | null; status?: string | null; approval_status?: string | null; last_publish_at?: string | null }, now = Date.now()) {
  if (!stream.owner_id) return stream.status === "live";
  if (stream.status !== "live" || stream.approval_status !== "approved" || !stream.last_publish_at) return false;
  const heartbeat = new Date(stream.last_publish_at).getTime();
  return Number.isFinite(heartbeat) && now - heartbeat >= 0 && now - heartbeat < PUBLIC_LIVE_HEARTBEAT_WINDOW_MS;
}
