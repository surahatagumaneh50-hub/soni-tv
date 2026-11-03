import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Download, Loader2, Search } from "lucide-react";

type Item = { id: string; name: string; url: string; image: string | null; subtitle: string };

export const SpotifyImport = ({ onImported }: { onImported?: () => void }) => {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);

  const search = async () => {
    if (!q.trim()) return;
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("spotify", { body: { action: "search", type: "artist", q } });
    setBusy(false);
    if (error || data?.error) return toast.error(data?.error || error?.message || "Search failed");
    setItems(data.items || []);
    if (!data.items?.length) toast.info("No artists found");
  };

  const importArtist = async (it: Item) => {
    setImporting(it.id);
    const { data, error } = await supabase.functions.invoke("spotify", { body: { action: "import_artist", artistId: it.id } });
    setImporting(null);
    if (error || data?.error) return toast.error(data?.error || error?.message || "Import failed");
    toast.success(`${data.artist}: ${data.newAlbums} new albums, ${data.newTracks} new songs imported`);
    onImported?.();
  };

  return (
    <Card className="p-4 space-y-3">
      <div>
        <h3 className="font-semibold">Import from Spotify</h3>
        <p className="text-sm text-muted-foreground">Search an artist and import their albums, singles and songs automatically.</p>
      </div>
      <div className="flex gap-2">
        <Input placeholder="Artist name" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} />
        <Button onClick={search} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}<span className="ml-1">Search</span></Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((it) => (
          <div key={it.id} className="flex items-center gap-3 rounded-md border border-border p-2">
            {it.image ? <img src={it.image} alt={it.name} className="w-12 h-12 rounded-full object-cover" /> : <div className="w-12 h-12 rounded-full bg-muted" />}
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{it.name}</p>
              <p className="text-xs text-muted-foreground truncate">{it.subtitle || "Artist"}</p>
            </div>
            <Button size="sm" onClick={() => importArtist(it)} disabled={!!importing}>
              {importing === it.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}<span className="ml-1">Import</span>
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
};
