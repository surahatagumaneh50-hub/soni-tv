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
export type SectionId = (typeof HOME_SECTIONS)[number]["id"];
export interface SectionCfg { id: SectionId; visible: boolean; featured: boolean }
export interface SpecialLink { id: string; title: string; text: string; button_label: string; url: string; image_url: string; starts_at: string; ends_at: string; enabled: boolean }

/** Merge saved config with known sections: keeps saved order, appends new sections, drops unknown ones. */
export function normalizeSections(saved: unknown): SectionCfg[] {
  const list = Array.isArray(saved) ? (saved as SectionCfg[]) : [];
  const known = new Set(HOME_SECTIONS.map((s) => s.id as string));
  const out = list.filter((s) => s && known.has(s.id)).map((s) => ({ id: s.id, visible: s.visible !== false, featured: !!s.featured }));
  for (const s of HOME_SECTIONS) if (!out.some((o) => o.id === s.id)) out.push({ id: s.id, visible: true, featured: false });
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
