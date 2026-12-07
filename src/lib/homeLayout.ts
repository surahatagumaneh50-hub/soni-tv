import { supabase } from "@/integrations/supabase/client";

export const HOME_SECTIONS = [
  { id: "special", label: "Special links (temporary)" },
  { id: "categories", label: "Category shortcuts" },
  { id: "live", label: "Live TV card" },
  { id: "popular", label: "Popular Programs" },
  { id: "radio", label: "Soninke Radio" },
  { id: "ad1", label: "Advertisement 1" },
  { id: "movies", label: "Featured Movies" },
  { id: "recent", label: "Recently Added" },
  { id: "music", label: "Music Videos" },
  { id: "religion", label: "Islamic Content" },
  { id: "ad2", label: "Advertisement 2" },
  { id: "culture", label: "Culture & Heritage" },
  { id: "kids", label: "Kids" },
] as const;
export type SectionId = (typeof HOME_SECTIONS)[number]["id"] | `custom:${string}`;
export interface SectionCfg { id: SectionId; visible: boolean; featured: boolean }
export interface SpecialLink { id: string; title: string; text: string; button_label: string; url: string; image_url: string; starts_at: string; ends_at: string; enabled: boolean }

/** Merge saved config with known sections: keeps saved order, appends new sections, drops unknown ones. */
export function normalizeSections(saved: unknown, customIds: string[] = []): SectionCfg[] {
  const list = Array.isArray(saved) ? (saved as SectionCfg[]) : [];
  const known = new Set([...HOME_SECTIONS.map((s) => s.id as string), ...customIds]);
  const out = list.filter((s) => s && known.has(s.id)).map((s) => ({ id: s.id, visible: s.visible !== false, featured: !!s.featured }));
  for (const s of HOME_SECTIONS) if (!out.some((o) => o.id === s.id)) out.push({ id: s.id, visible: true, featured: false });
  for (const id of customIds) if (!out.some((o) => o.id === id)) out.push({ id: id as SectionId, visible: true, featured: false });
  return out;
}
/** Featured sections come first (keeping their order), hidden ones are removed. */
export function displayOrder(cfg: SectionCfg[]): SectionCfg[] {
  const v = cfg.filter((c) => c.visible);
  return [...v.filter((c) => c.featured), ...v.filter((c) => !c.featured)];
}
export function isLinkActive(l: SpecialLink, now = new Date()): boolean {
  if (!l.enabled) return false;
  if (l.starts_at && new Date(l.starts_at) > now) return false;
  if (l.ends_at && new Date(l.ends_at) <= now) return false;
  return true;
}
const db = supabase as any;
export async function loadSetting<T>(key: string): Promise<T | null> {
  const { data } = await db.from("app_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? null;
}
export async function saveSetting(key: string, value: unknown) {
  const { data: u } = await supabase.auth.getUser();
  return db.from("app_settings").upsert({ key, value, updated_by: u.user?.id, updated_at: new Date().toISOString() }, { onConflict: "key" });
}

/** Admin-built home sections from templates (shop, apps, announcements, ads, links). */
export const SECTION_TEMPLATES = [
  { type: "shop", label: "Shop products", hint: "Products with price and buy link" },
  { type: "apps", label: "Apps", hint: "Apps with download link" },
  { type: "announcements", label: "Announcements", hint: "News cards with date" },
  { type: "ads", label: "Sponsored ads", hint: "Large image ads with a link" },
  { type: "links", label: "Quick links", hint: "Small link buttons" },
] as const;
export type CustomType = (typeof SECTION_TEMPLATES)[number]["type"];
export interface CustomItem { id: string; title: string; text: string; image_url: string; url: string; price: string; button_label: string }
export interface CustomSection { id: string; type: CustomType; title: string; subtitle: string; items: CustomItem[] }
export const customKey = (c: CustomSection) => `custom:${c.id}`;
export const newItem = (p: Partial<CustomItem> = {}): CustomItem => ({ id: crypto.randomUUID(), title: "", text: "", image_url: "", url: "", price: "", button_label: "", ...p });
export function sanitizeCustom(v: unknown): CustomSection[] {
  if (!Array.isArray(v)) return [];
  const types = new Set(SECTION_TEMPLATES.map((t) => t.type as string));
  return (v as CustomSection[]).filter((c) => c && c.id && types.has(c.type)).map((c) => ({ ...c, items: Array.isArray(c.items) ? c.items : [] }));
}
