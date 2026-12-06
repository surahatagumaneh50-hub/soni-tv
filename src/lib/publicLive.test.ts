import { describe, expect, it } from "vitest";
import { isViewerBroadcastLive, PUBLIC_LIVE_HEARTBEAT_WINDOW_MS, validLiveTitle } from "./publicLive";

describe("viewer live rules", () => {
  it("requires admin approval before a viewer broadcast is publicly live", () => {
    const now = Date.now();
    expect(isViewerBroadcastLive({ owner_id: "viewer", status: "live", approval_status: "pending", last_publish_at: new Date(now).toISOString() }, now)).toBe(false);
    expect(isViewerBroadcastLive({ owner_id: "viewer", status: "live", approval_status: "approved", last_publish_at: new Date(now).toISOString() }, now)).toBe(true);
  });

  it("hides a viewer broadcast when its publishing heartbeat is stale", () => {
    const now = Date.now();
    const stale = new Date(now - PUBLIC_LIVE_HEARTBEAT_WINDOW_MS).toISOString();
    expect(isViewerBroadcastLive({ owner_id: "viewer", status: "live", approval_status: "approved", last_publish_at: stale }, now)).toBe(false);
  });

  it("accepts titles from 3 through 100 characters", () => {
    expect(validLiveTitle("ab")).toBe(false);
    expect(validLiveTitle("  Soninke live  ")).toBe(true);
    expect(validLiveTitle("x".repeat(101))).toBe(false);
  });
});
