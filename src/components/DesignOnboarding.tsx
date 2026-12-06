import { useState } from "react";
import { Check, LayoutGrid, Play, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Design } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

const options: { id: Design; name: string; description: string }[] = [
  { id: "classic", name: "Classic", description: "The original SONI TV entertainment layout." },
  { id: "modern", name: "Modern", description: "Premium banners, bold colour and cultural style." },
  { id: "youtube", name: "SONI TV Video", description: "A familiar video-first browsing experience." },
];

function MiniPreview({ design }: { design: Design }) {
  if (design === "modern") {
    return (
      <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-background p-2">
        <div className="mb-2 flex items-center gap-1"><span className="h-3 w-3 rounded bg-primary" /><span className="h-1.5 w-12 rounded-full bg-foreground/70" /></div>
        <div className="flex h-[45%] flex-col justify-end rounded-lg bg-gradient-to-br from-primary/70 to-accent/70 p-2"><span className="h-2 w-3/4 rounded bg-primary-foreground/90" /><span className="mt-1 h-1.5 w-1/2 rounded bg-primary-foreground/60" /></div>
        <div className="mt-2 grid grid-cols-5 gap-1">{Array.from({ length: 5 }).map((_, i) => <span key={i} className="aspect-square rounded bg-secondary" />)}</div>
        <div className="mt-2 flex gap-1"><span className="h-8 flex-1 rounded bg-card" /><span className="h-8 flex-1 rounded bg-card" /></div>
      </div>
    );
  }
  if (design === "youtube") {
    return (
      <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-background p-2">
        <div className="mb-2 flex items-center justify-between"><span className="flex items-center gap-1"><span className="h-3 w-4 rounded-sm bg-primary" /><span className="h-1.5 w-8 rounded bg-foreground/70" /></span><span className="h-3 w-10 rounded-full bg-secondary" /></div>
        <div className="mb-2 flex gap-1"><span className="h-2 w-8 rounded-full bg-foreground/70" /><span className="h-2 w-8 rounded-full bg-secondary" /><span className="h-2 w-8 rounded-full bg-secondary" /></div>
        <div className="grid grid-cols-2 gap-2">{Array.from({ length: 4 }).map((_, i) => <div key={i}><div className="aspect-video rounded bg-secondary" /><span className="mt-1 block h-1.5 w-4/5 rounded bg-foreground/50" /><span className="mt-1 block h-1 w-3/5 rounded bg-muted-foreground/40" /></div>)}</div>
      </div>
    );
  }
  return (
    <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-background p-2">
      <div className="mb-2 flex items-center gap-1"><span className="h-3 w-3 rounded-lg bg-primary" /><span className="h-1.5 w-12 rounded-full bg-foreground/70" /><span className="ml-auto h-3 w-3 rounded-full bg-secondary" /></div>
      <div className="relative flex h-[45%] items-center justify-center rounded-lg bg-gradient-to-r from-primary/60 to-accent/50"><Play className="h-7 w-7 fill-primary-foreground text-primary-foreground" /></div>
      <div className="mt-2 flex gap-1"><span className="h-2 w-10 rounded-full bg-primary" /><span className="h-2 w-10 rounded-full bg-secondary" /><span className="h-2 w-10 rounded-full bg-secondary" /></div>
      <div className="mt-2 flex gap-2"><span className="h-10 flex-1 rounded-lg bg-card" /><span className="h-10 flex-1 rounded-lg bg-card" /><span className="h-10 flex-1 rounded-lg bg-card" /></div>
    </div>
  );
}

export function DesignOnboarding({ design, onChoose, onDismiss }: { design: Design; onChoose: (design: Design) => void; onDismiss: () => void }) {
  const [selected, setSelected] = useState<Design>(design);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onDismiss(); }}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-4xl overflow-y-auto rounded-3xl p-5 sm:p-7">
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary sm:mx-0"><LayoutGrid className="h-6 w-6" /></div>
          <DialogTitle className="text-2xl">Choose your SONI TV look</DialogTitle>
          <DialogDescription>Preview all three designs. You can change your choice anytime in Settings.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-3">
          {options.map((option) => (
            <button key={option.id} type="button" onClick={() => setSelected(option.id)} className={cn("rounded-2xl border-2 bg-card p-2 text-left transition-all hover:border-primary/60", selected === option.id ? "border-primary ring-2 ring-primary/15" : "border-border")}>
              <MiniPreview design={option.id} />
              <div className="flex items-start gap-2 px-1 pb-1 pt-3">
                <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", selected === option.id ? "border-primary bg-primary text-primary-foreground" : "border-border")}><Check className="h-3 w-3" /></span>
                <span><span className="block font-semibold">{option.name}</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">{option.description}</span></span>
              </div>
            </button>
          ))}
        </div>
        <Button size="lg" className="w-full rounded-xl" onClick={() => onChoose(selected)}><Sparkles className="mr-2 h-5 w-5" />Use {options.find((option) => option.id === selected)?.name}</Button>
      </DialogContent>
    </Dialog>
  );
}
