import { describe, it, expect } from "vitest";
import { normalizeSections, displayOrder, isLinkActive } from "./homeLayout";

describe("home layout", () => {
  it("hidden sections are not shown", () => {
    const cfg = normalizeSections([{ id: "radio", visible: false, featured: false }]);
    expect(displayOrder(cfg).some((c) => c.id === "radio")).toBe(false);
  });
  it("featured sections show first", () => {
    const cfg = normalizeSections([{ id: "categories", visible: true, featured: false }, { id: "kids", visible: true, featured: true }]);
    expect(displayOrder(cfg)[0].id).toBe("kids");
  });
  it("expired special links are not shown", () => {
    const base = { id: "1", title: "", text: "", button_label: "", url: "/", image_url: "", starts_at: "", enabled: true };
    const now = new Date("2026-12-02T12:00:00Z");
    expect(isLinkActive({ ...base, ends_at: "2026-12-01T12:00:00Z" }, now)).toBe(false);
    expect(isLinkActive({ ...base, ends_at: "2026-12-05T12:00:00Z" }, now)).toBe(true);
  });
});
