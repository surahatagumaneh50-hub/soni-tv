import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Star, Save, Plus, Trash2, Sparkles, Loader2 } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { ImageField } from "@/components/admin/soni/ImageField";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { CustomSectionsEditor } from "@/components/admin/CustomSectionsEditor";
import { HOME_SECTIONS, normalizeSections, sanitizeCustom, customKey, type CustomSection, loadSetting, saveSetting, isLinkActive, type SectionCfg, type SpecialLink } from "@/lib/homeLayout";

const toLocal = (iso: string) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");

export default function HomeLayoutAdmin() {
  const [cfg, setCfg] = useState<SectionCfg[]>(normalizeSections(null));
  const [links, setLinks] = useState<SpecialLink[]>([]);
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState<CustomSection[]>([]);
  const label = (id: string) => HOME_SECTIONS.find((s) => s.id === id)?.label ?? (custom.find((c) => customKey(c) === id)?.title || "Custom section") + " (custom)";
  const changeCustom = (next: CustomSection[]) => { setCustom(next); setCfg((c) => normalizeSections(c, next.map(customKey))); };
  const saveCustom = async () => {
    const r1 = await saveSetting("custom_sections", custom); const r2 = await saveSetting("home_sections", cfg);
    const error = r1.error || r2.error;
    toast(error ? { title: "Save failed", description: error.message, variant: "destructive" } : { title: "Sections saved" });
  };

  useEffect(() => {
    Promise.all([loadSetting("home_sections"), loadSetting("custom_sections")]).then(([v, c]) => { const cs = sanitizeCustom(c); setCustom(cs); setCfg(normalizeSections(v, cs.map(customKey))); });
    loadSetting<SpecialLink[]>("special_links").then((v) => setLinks(Array.isArray(v) ? v : []));
  }, []);

  const move = (i: number, d: -1 | 1) => setCfg((c) => { const n = [...c]; const j = i + d; if (!n[j]) return c; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const patch = (i: number, p: Partial<SectionCfg>) => setCfg((c) => c.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const saveLayout = async () => { const { error } = await saveSetting("home_sections", cfg); toast(error ? { title: "Save failed", description: error.message, variant: "destructive" } : { title: "Home page updated" }); };

  const newLink = (p: Partial<SpecialLink> = {}) => setLinks((l) => [{ id: crypto.randomUUID(), title: "", text: "", button_label: "Open", url: "", image_url: "", starts_at: "", ends_at: new Date(Date.now() + 7 * 864e5).toISOString(), enabled: true, ...p }, ...l]);
  const updLink = (id: string, p: Partial<SpecialLink>) => setLinks((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const saveLinks = async () => {
    if (links.some((l) => !l.title || !l.url)) return toast({ title: "Each special link needs a title and a link", variant: "destructive" });
    const { error } = await saveSetting("special_links", links);
    toast(error ? { title: "Save failed", description: error.message, variant: "destructive" } : { title: "Special links saved" });
  };
  const aiWrite = async () => {
    if (idea.trim().length < 3) return toast({ title: "Describe your idea first" });
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("admin-ai", { body: { idea } });
    setBusy(false);
    if (error || data?.error) return toast({ title: data?.error || "AI could not write this right now", variant: "destructive" });
    newLink({ title: data.title, text: data.text, button_label: data.button_label });
    toast({ title: "AI wrote a draft — add the link and save" });
  };

  return (
    <AdminLayout>
      <div className="space-y-8 max-w-3xl">
        <section>
          <h1 className="text-2xl font-bold">Home page sections</h1>
          <p className="text-sm text-muted-foreground">Change the order, star a section to show it at the top, or hide it. Then press Save. (Modern design)</p>
          <div className="mt-4 space-y-2">
            {cfg.map((s, i) => (
              <Card key={s.id} className={cn("flex items-center gap-2 p-3", !s.visible && "opacity-50", s.featured && "ring-2 ring-accent")}>
                <div className="flex flex-col">
                  <button aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp className="h-4 w-4" /></button>
                  <button aria-label="Move down" onClick={() => move(i, 1)} disabled={i === cfg.length - 1}><ArrowDown className="h-4 w-4" /></button>
                </div>
                <span className="flex-1 font-medium">{label(s.id)}</span>
                <Button size="sm" variant={s.featured ? "default" : "outline"} onClick={() => patch(i, { featured: !s.featured })}><Star className={cn("h-4 w-4", s.featured && "fill-current")} /></Button>
                <Button size="sm" variant="outline" onClick={() => patch(i, { visible: !s.visible })}>{s.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Button>
              </Card>
            ))}
          </div>
          <Button className="mt-4" onClick={saveLayout}><Save className="mr-2 h-4 w-4" />Save layout</Button>
        </section>

        <section>
          <h2 className="text-xl font-bold">Section templates</h2>
          <p className="text-sm text-muted-foreground">Add shop, apps, announcements, sponsored ads or quick links to the home page. New sections also appear in the order list above.</p>
          <div className="mt-4"><CustomSectionsEditor sections={custom} onChange={changeCustom} /></div>
          <Button className="mt-4" onClick={saveCustom}><Save className="mr-2 h-4 w-4" />Save sections</Button>
        </section>

        <section>
          <h2 className="text-xl font-bold">Special links</h2>
          <p className="text-sm text-muted-foreground">Temporary promo cards on the home page. They disappear on their own after the end date.</p>
          <Card className="mt-4 p-4 space-y-2 bg-gradient-to-br from-primary/10 to-accent/10">
            <p className="font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-accent" />Write with AI</p>
            <Textarea value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="e.g. Promote our Eid special concert this Friday at 8pm" />
            <Button onClick={aiWrite} disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}Create with AI</Button>
          </Card>
          <Button variant="outline" className="mt-3" onClick={() => newLink()}><Plus className="mr-2 h-4 w-4" />Add special link</Button>
          <div className="mt-3 space-y-3">
            {links.map((l) => (
              <Card key={l.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={cn("rounded-full px-2 py-0.5 font-bold", isLinkActive(l) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{isLinkActive(l) ? "SHOWING" : "NOT SHOWING"}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => updLink(l.id, { enabled: !l.enabled })}>{l.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</Button>
                    <Button size="sm" variant="destructive" onClick={() => setLinks((x) => x.filter((y) => y.id !== l.id))}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                <Input placeholder="Title" value={l.title} onChange={(e) => updLink(l.id, { title: e.target.value })} />
                <Input placeholder="Short text" value={l.text} onChange={(e) => updLink(l.id, { text: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Button text" value={l.button_label} onChange={(e) => updLink(l.id, { button_label: e.target.value })} />
                  <Input placeholder="Link (/live or https://…)" value={l.url} onChange={(e) => updLink(l.id, { url: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label>Starts<Input type="datetime-local" value={toLocal(l.starts_at)} onChange={(e) => updLink(l.id, { starts_at: e.target.value ? new Date(e.target.value).toISOString() : "" })} /></label>
                  <label>Ends<Input type="datetime-local" value={toLocal(l.ends_at)} onChange={(e) => updLink(l.id, { ends_at: e.target.value ? new Date(e.target.value).toISOString() : "" })} /></label>
                </div>
                <ImageField value={l.image_url} onChange={(v: string) => updLink(l.id, { image_url: v })} />
              </Card>
            ))}
          </div>
          {links.length > 0 && <Button className="mt-4" onClick={saveLinks}><Save className="mr-2 h-4 w-4" />Save special links</Button>}
        </section>
      </div>
    </AdminLayout>
  );
}
