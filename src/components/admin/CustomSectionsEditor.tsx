import { useState } from "react";
import { Plus, Trash2, Sparkles, Loader2, ShoppingBag, AppWindow, Megaphone, Image, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { ImageField } from "@/components/admin/soni/ImageField";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { SECTION_TEMPLATES, newItem, type CustomSection, type CustomItem, type CustomType } from "@/lib/homeLayout";

const ICONS: Record<CustomType, any> = { shop: ShoppingBag, apps: AppWindow, announcements: Megaphone, ads: Image, links: Link2 };

export function CustomSectionsEditor({ sections, onChange }: { sections: CustomSection[]; onChange: (s: CustomSection[]) => void }) {
  const [idea, setIdea] = useState("");
  const [aiType, setAiType] = useState<CustomType>("shop");
  const [busy, setBusy] = useState(false);
  const upd = (id: string, p: Partial<CustomSection>) => onChange(sections.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const updItem = (s: CustomSection, iid: string, p: Partial<CustomItem>) => upd(s.id, { items: s.items.map((i) => (i.id === iid ? { ...i, ...p } : i)) });
  const add = (type: CustomType, p: Partial<CustomSection> = {}) => {
    const t = SECTION_TEMPLATES.find((x) => x.type === type)!;
    onChange([{ id: crypto.randomUUID().slice(0, 8), type, title: t.label, subtitle: "", items: [newItem()], ...p }, ...sections]);
  };
  const aiCreate = async () => {
    if (idea.trim().length < 3) return toast({ title: "Describe the section first" });
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("admin-ai", { body: { idea, mode: "section", type: aiType } });
    setBusy(false);
    if (error || data?.error) return toast({ title: data?.error || "AI could not write this right now", variant: "destructive" });
    add(aiType, { title: data.title, subtitle: data.subtitle, items: (data.items || []).map((i: any) => newItem({ title: i.title, text: i.text, button_label: i.button_label, price: i.price || "" })) });
    toast({ title: "AI drafted a section — add images and links, then save" });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {SECTION_TEMPLATES.map((t) => { const I = ICONS[t.type]; return (
          <button key={t.type} onClick={() => add(t.type)} className="rounded-xl border border-border bg-card p-3 text-left hover:border-primary transition">
            <I className="h-5 w-5 text-primary" /><p className="mt-1 text-sm font-semibold">{t.label}</p><p className="text-[11px] text-muted-foreground">{t.hint}</p>
          </button>); })}
      </div>
      <Card className="p-4 space-y-2 bg-gradient-to-br from-primary/10 to-accent/10">
        <p className="font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-accent" />Build a section with AI</p>
        <select value={aiType} onChange={(e) => setAiType(e.target.value as CustomType)} className="w-full rounded-md border border-input bg-background p-2 text-sm">
          {SECTION_TEMPLATES.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
        </select>
        <Textarea value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="e.g. Shop with 4 traditional Soninke clothes for Eid" />
        <Button onClick={aiCreate} disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}Create with AI</Button>
      </Card>
      {sections.map((s) => { const I = ICONS[s.type]; return (
        <Card key={s.id} className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-bold uppercase text-primary"><I className="h-4 w-4" />{SECTION_TEMPLATES.find((t) => t.type === s.type)?.label}</span>
            <Button size="sm" variant="destructive" aria-label="Delete section" onClick={() => onChange(sections.filter((x) => x.id !== s.id))}><Trash2 className="h-4 w-4" /></Button>
          </div>
          <Input placeholder="Section title" value={s.title} onChange={(e) => upd(s.id, { title: e.target.value })} />
          <Input placeholder="Subtitle (optional)" value={s.subtitle} onChange={(e) => upd(s.id, { subtitle: e.target.value })} />
          <div className="space-y-2 border-l-2 border-primary/30 pl-3">
            {s.items.map((i) => (
              <div key={i.id} className="space-y-2 rounded-lg bg-muted/40 p-2">
                <div className="flex gap-2">
                  <Input placeholder="Title" value={i.title} onChange={(e) => updItem(s, i.id, { title: e.target.value })} />
                  <Button size="icon" variant="ghost" aria-label="Remove item" onClick={() => upd(s.id, { items: s.items.filter((x) => x.id !== i.id) })}><Trash2 className="h-4 w-4" /></Button>
                </div>
                {s.type !== "links" && <Input placeholder="Short text" value={i.text} onChange={(e) => updItem(s, i.id, { text: e.target.value })} />}
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Link (/live or https://…)" value={i.url} onChange={(e) => updItem(s, i.id, { url: e.target.value })} />
                  {s.type === "shop" ? <Input placeholder="Price (e.g. 25 €)" value={i.price} onChange={(e) => updItem(s, i.id, { price: e.target.value })} />
                    : <Input placeholder="Button text" value={i.button_label} onChange={(e) => updItem(s, i.id, { button_label: e.target.value })} />}
                </div>
                {s.type !== "links" && <ImageField value={i.image_url} onChange={(v: string) => updItem(s, i.id, { image_url: v })} />}
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => upd(s.id, { items: [...s.items, newItem()] })}><Plus className="mr-1 h-4 w-4" />Add item</Button>
          </div>
        </Card>); })}
    </div>
  );
}
