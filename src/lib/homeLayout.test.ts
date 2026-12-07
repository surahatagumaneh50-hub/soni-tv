import { describe, it, expect } from "vitest";
import { normalizeSections, displayOrder, isLinkActive, sanitizeCustom } from "./homeLayout";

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
  it("custom sections join the order and can be hidden", () => {
    const cfg = normalizeSections([{ id: "custom:a", visible: false, featured: false }], ["custom:a", "custom:b"]);
    const shown = displayOrder(cfg).map((c) => c.id);
    expect(shown).toContain("custom:b");
    expect(shown).not.toContain("custom:a");
  });
  it("deleted custom sections disappear from the order", () => {
    expect(normalizeSections([{ id: "custom:gone", visible: true, featured: false }], []).some((c) => c.id === "custom:gone")).toBe(false);
  });
  it("unknown section templates are dropped", () => {
    expect(sanitizeCustom([{ id: "x", type: "weird", title: "", subtitle: "", items: [] }])).toHaveLength(0);
  });
});
