import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Music, Save, Plus, Trash2, Search, ListMusic, Users, Video } from "lucide-react";
import {
  DEFAULT_MUSIC_SETTINGS,
  MUSIC_SETTINGS_KEY,
  fetchMusicSettings,
  type FeaturedItem,
  type MusicSettings,
} from "@/hooks/useMusicSettings";

const slug = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `cat-${Date.now()}`;

const MusicSettingsPage = () => {
  const [settings, setSettings] = useState<MusicSettings>(DEFAULT_MUSIC_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newCat, setNewCat] = useState({ label: "", q: "" });
  const [query, setQuery] = useState("");
  const [searchType, setSearchType] = useState<"video" | "playlist" | "channel">("video");
  const [results, setResults] = useState<FeaturedItem[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchMusicSettings().then((s) => {
      setSettings(s);
      setLoading(false);
    });
  }, []);

  const save = async (next: MusicSettings) => {
    setSaving(true);
    const { data: existing } = await supabase
      .from("app_settings")
      .select("id")
      .eq("key", MUSIC_SETTINGS_KEY)
      .maybeSingle();

    const payload = next as unknown as Record<string, unknown>;
    const { error } = existing
      ? await supabase
          .from("app_settings")
          .update({ value: payload as any, updated_at: new Date().toISOString() })
          .eq("key", MUSIC_SETTINGS_KEY)
      : await supabase.from("app_settings").insert({ key: MUSIC_SETTINGS_KEY, value: payload as any });

    setSaving(false);
    if (error) {
      toast.error("Failed to save music settings");
      return false;
    }
    toast.success("Music settings saved");
    return true;
  };

  const update = (patch: Partial<MusicSettings>) => setSettings((prev) => ({ ...prev, ...patch }));

  const runSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSelected(new Set());
    setSource(null);
    try {
      const q = query.trim();
      const vid = q.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/)?.[1];
      const pl = q.match(/[?&]list=([\w-]+)/)?.[1];
      if (/^https?:\/\//i.test(q) && (vid || pl)) {
        const isPl = !!pl && (!vid || searchType === "playlist");
        const id = isPl ? pl! : vid!;
        const oe = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(isPl ? `https://www.youtube.com/playlist?list=${id}` : `https://www.youtube.com/watch?v=${id}`)}`).then((r) => r.ok ? r.json() : null).catch(() => null);
        setSearchType(isPl ? "playlist" : "video");
        setResults([{ id, title: oe?.title || (isPl ? "YouTube playlist" : "YouTube video"), thumbnail: oe?.thumbnail_url || (vid ? `https://img.youtube.com/vi/${vid}/hqdefault.jpg` : "") }]);
        setSearching(false);
        return;
      }
      let type = searchType;
      let term = q;
      const ch = q.match(/youtube\.com\/(?:channel\/(UC[\w-]+)|(@[\w.-]+)|c\/([\w.-]+)|user\/([\w.-]+))/i);
      if (ch) { type = "channel"; setSearchType("channel"); term = ch[1] || ch[2] || ch[3] || ch[4]; }
      const { data, error } = await supabase.functions.invoke("youtube-search", {
        body: { action: "search", q: term, type, maxResults: ch ? 3 : 12 },
      });
      if (error) throw error;
      setResults(
        (data?.items || []).map((i: any) => ({ id: i.id, title: i.title, thumbnail: i.thumbnail, channelTitle: i.channelTitle }))
      );
    } catch {
      toast.error("Search failed");
      setResults([]);
    }
    setSearching(false);
  };

  const addFeatured = (item: FeaturedItem) => {
    const key = searchType === "video" ? "featured_videos" : searchType === "playlist" ? "featured_playlists" : "featured_artists";
    const list = settings[key];
    if (list.some((i) => i.id === item.id)) { toast.info("Already added"); return; }
    update({ [key]: [...list, item] } as Partial<MusicSettings>);
    toast.success("Added — press Save Changes");
  };

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [source, setSource] = useState<string | null>(null);

  const toggleSel = (id: string) =>
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const openVideos = async (r: FeaturedItem, kind: "playlist" | "channel") => {
    setSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke("youtube-search", {
        body: kind === "playlist"
          ? { action: "playlistVideos", playlistId: r.id, maxResults: 50 }
          : { action: "channelVideos", channelId: r.id, maxResults: 50 },
      });
      if (error) throw error;
      const items = (data?.items || []).map((i: any) => ({ id: i.id, title: i.title, thumbnail: i.thumbnail, channelTitle: i.channelTitle }));
      setSearchType("video");
      setResults(items);
      setSelected(new Set());
      setSource(r.title);
      if (!items.length) toast.info("No videos found");
    } catch {
      toast.error("Could not load videos");
    }
    setSearching(false);
  };

  const addSelected = () => {
    const list = settings.featured_videos;
    const toAdd = results.filter((r) => selected.has(r.id) && !list.some((i) => i.id === r.id));
    if (!toAdd.length) { toast.info("Nothing new to add"); return; }
    update({ featured_videos: [...list, ...toAdd] });
    setSelected(new Set());
    toast.success(`${toAdd.length} videos added — press Save Changes`);
  };

  const removeFeatured = (key: "featured_videos" | "featured_playlists" | "featured_artists", id: string) =>
    update({ [key]: settings[key].filter((i) => i.id !== id) } as Partial<MusicSettings>);

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-4">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6 pb-10">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
              <Music className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Music</h1>
              <p className="text-muted-foreground">Discover YouTube music and add it to SONI TV</p>
            </div>
          </div>
          <Button onClick={() => save(settings)} disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        {/* Discovery */}
        <section className="rounded-3xl border border-border bg-gradient-to-br from-primary/10 via-card to-accent/10 p-4 md:p-6 space-y-5">
          <div className="flex flex-col md:flex-row gap-3 md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runSearch()}
                placeholder="Search YouTube or paste a video, playlist or channel link"
                className="h-12 pl-12 rounded-full bg-background/80 text-base"
              />
            </div>
            <Button onClick={runSearch} disabled={searching} className="h-12 rounded-full px-6">
              {searching ? "Searching..." : "Search"}
            </Button>
          </div>
          <div className="flex gap-2 overflow-x-auto scrollbar-none">
            {(["video", "playlist", "channel"] as const).map((t) => (
              <button
                key={t}
                onClick={() => { setSearchType(t); setResults([]); }}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${searchType === t ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-muted/70"}`}
              >
                {t === "video" ? "Videos" : t === "playlist" ? "Playlists" : "Channels"}
              </button>
            ))}
            {["Soninke music", "Afrobeats", "Mandingue", "Nasheed"].map((s) => (
              <button key={s} onClick={() => { setQuery(s); setTimeout(() => document.getElementById("yt-go")?.click(), 0); }}
                className="px-4 py-1.5 rounded-full text-sm whitespace-nowrap border border-border text-muted-foreground hover:text-foreground">
                {s}
              </button>
            ))}
            <button id="yt-go" className="hidden" onClick={runSearch} />
          </div>

          {searching ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-2"><Skeleton className="aspect-video rounded-xl" /><Skeleton className="h-4 w-3/4" /></div>
              ))}
            </div>
          ) : results.length > 0 ? (
            <>
            {searchType === "video" && (
              <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-background/70 border border-border px-4 py-2.5">
                {source && <span className="text-sm font-semibold text-foreground mr-2 truncate max-w-full">From: {source}</span>}
                <span className="text-sm text-muted-foreground">{selected.size} selected</span>
                <Button size="sm" variant="outline" className="rounded-full" onClick={() =>
                  setSelected(selected.size === results.length ? new Set() : new Set(results.map((r) => r.id)))}>
                  {selected.size === results.length ? "Clear all" : "Select all"}
                </Button>
                <Button size="sm" className="rounded-full ml-auto" disabled={!selected.size} onClick={addSelected}>
                  <Plus className="w-3.5 h-3.5 mr-1" />Add selected ({selected.size})
                </Button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6">
              {results.map((r) => {
                const key = searchType === "video" ? "featured_videos" : searchType === "playlist" ? "featured_playlists" : "featured_artists";
                const added = settings[key].some((i) => i.id === r.id);
                return (
                  <div key={r.id} className="group">
                    {searchType === "channel" ? (
                      <div className="aspect-video rounded-xl bg-muted flex items-center justify-center">
                        <img src={r.thumbnail} alt={r.title} loading="lazy" className="w-24 h-24 rounded-full object-cover" />
                      </div>
                    ) : (
                      <div className={`relative aspect-video rounded-xl overflow-hidden bg-muted ${searchType === "video" ? "cursor-pointer" : ""} ${selected.has(r.id) ? "ring-4 ring-primary" : ""}`}
                        onClick={() => searchType === "video" && toggleSel(r.id)}>
                        {searchType === "video" && (
                          <span className={`absolute top-2 left-2 z-10 w-6 h-6 rounded-md border-2 flex items-center justify-center text-xs font-bold ${selected.has(r.id) ? "bg-primary border-primary text-primary-foreground" : "bg-background/80 border-border"}`}>
                            {selected.has(r.id) ? "✓" : ""}
                          </span>
                        )}
                        <img src={r.thumbnail} alt={r.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        {searchType === "playlist" && (
                          <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-background/85 px-2 py-0.5 text-xs font-medium"><ListMusic className="w-3 h-3" /> Playlist</span>
                        )}
                      </div>
                    )}
                    <div className="mt-2 flex gap-2 items-start">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold line-clamp-2 text-foreground">{r.title}</p>
                        {(r as any).channelTitle && <p className="text-xs text-muted-foreground truncate">{(r as any).channelTitle}</p>}
                      </div>
                      <Button size="sm" variant={added ? "secondary" : "default"} className="rounded-full shrink-0" disabled={added} onClick={() => addFeatured(r)}>
                        {added ? "Added" : <><Plus className="w-3.5 h-3.5 mr-1" />Add</>}
                      </Button>
                    </div>
                    {searchType !== "video" && (
                      <Button size="sm" variant="outline" className="mt-2 w-full rounded-full" onClick={() => openVideos(r, searchType)}>
                        <Video className="w-3.5 h-3.5 mr-1" />Pick videos
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Search or tap a topic above to discover music on YouTube.</p>
          )}
        </section>

        {/* Library */}
        <section className="space-y-6">
          <h2 className="text-lg font-bold text-foreground">Your music in the app</h2>
          {([
            { key: "featured_videos" as const, label: "Music videos", Icon: Video, round: false },
            { key: "featured_playlists" as const, label: "Playlists", Icon: ListMusic, round: false },
            { key: "featured_artists" as const, label: "Channels", Icon: Users, round: true },
          ]).map(({ key, label, Icon, round }) => (
            <div key={key} className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Icon className="w-4 h-4 text-primary" /> {label}
                <span className="text-xs font-normal text-muted-foreground">({settings[key].length})</span>
              </div>
              {settings[key].length === 0 ? (
                <p className="text-xs text-muted-foreground">Nothing yet.</p>
              ) : (
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-none">
                  {settings[key].map((i) => (
                    <div key={i.id} className={`relative shrink-0 group ${round ? "w-28 text-center" : "w-56"}`}>
                      <img src={i.thumbnail} alt={i.title} loading="lazy" className={round ? "w-28 h-28 rounded-full object-cover" : "w-56 aspect-video rounded-xl object-cover"} />
                      <p className="mt-1.5 text-xs font-medium line-clamp-2 text-foreground">{i.title}</p>
                      <Button size="icon" variant="destructive" className="absolute top-1.5 right-1.5 h-8 w-8 rounded-full" onClick={() => removeFeatured(key, i.id)} aria-label={`Remove ${i.title}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>

        <details className="group rounded-2xl border border-border">
          <summary className="cursor-pointer select-none px-5 py-4 font-semibold text-foreground">Music page settings</summary>
          <div className="space-y-6 p-4 pt-0">
        {/* General */}
        <Card className="p-5 space-y-5">
          <h2 className="font-semibold text-foreground">General</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="text-sm font-medium">Enable Music page</Label>
              <p className="text-xs text-muted-foreground">Hides the Music page and its navigation entry when off</p>
            </div>
            <Switch checked={settings.enabled} onCheckedChange={(v) => update({ enabled: v })} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="text-sm font-medium">Autoplay on open</Label>
              <p className="text-xs text-muted-foreground">Start playing the first track when the Music page loads</p>
            </div>
            <Switch checked={settings.autoplay} onCheckedChange={(v) => update({ autoplay: v })} />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">Recommendation search query</Label>
            <Input
              value={settings.recommendation_query}
              onChange={(e) => update({ recommendation_query: e.target.value })}
              placeholder="best music mix"
            />
            <p className="text-xs text-muted-foreground">Used for the “Recommended For You” row when a user has no favorites.</p>
          </div>
        </Card>

        {/* Background playback */}
        <Card className="p-5 space-y-5">
          <h2 className="font-semibold text-foreground">Background playback & media notification</h2>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="text-sm font-medium">Enable background playback</Label>
              <p className="text-xs text-muted-foreground">Allow music to keep playing when users leave the app or lock the screen</p>
            </div>
            <Switch
              checked={settings.background_playback_enabled}
              onCheckedChange={(v) => update({ background_playback_enabled: v })}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="text-sm font-medium">Default behaviour for new users</Label>
              <p className="text-xs text-muted-foreground">Background playback starts ON for users who have not changed it</p>
            </div>
            <Switch
              checked={settings.background_playback_default}
              onCheckedChange={(v) => update({ background_playback_default: v })}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="text-sm font-medium">Lock screen & car controls</Label>
              <p className="text-xs text-muted-foreground">Show play/pause, previous, next on lock screen, Bluetooth and car systems</p>
            </div>
            <Switch
              checked={settings.lockscreen_controls}
              onCheckedChange={(v) => update({ lockscreen_controls: v })}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="text-sm font-medium">Show album artwork in notification</Label>
              <p className="text-xs text-muted-foreground">Display the track thumbnail on the media notification</p>
            </div>
            <Switch
              checked={settings.notification_show_artwork}
              onCheckedChange={(v) => update({ notification_show_artwork: v })}
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">Notification subtitle</Label>
            <Input
              value={settings.notification_subtitle}
              onChange={(e) => update({ notification_subtitle: e.target.value })}
              placeholder="SONI TV Music"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">Streaming quality options</Label>
            <div className="flex flex-wrap gap-2">
              {["auto", "low", "medium", "high"].map((q) => {
                const on = settings.allowed_qualities.includes(q);
                return (
                  <button
                    key={q}
                    onClick={() =>
                      update({
                        allowed_qualities: on
                          ? settings.allowed_qualities.filter((x) => x !== q)
                          : [...settings.allowed_qualities, q],
                      })
                    }
                    className={`px-3 py-1.5 rounded-full text-sm capitalize border transition-colors ${
                      on ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
                    }`}
                  >
                    {q}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">Default quality: {settings.default_quality}</p>
          </div>
        </Card>


        {/* Categories */}
        <Card className="p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Recommendation categories</h2>
          <div className="space-y-2">
            {settings.categories.map((c, idx) => (
              <div key={c.id} className="flex gap-2 items-center">
                <Input
                  value={c.label}
                  onChange={(e) => {
                    const next = [...settings.categories];
                    next[idx] = { ...c, label: e.target.value };
                    update({ categories: next });
                  }}
                  className="max-w-[180px]"
                  placeholder="Label"
                />
                <Input
                  value={c.q}
                  onChange={(e) => {
                    const next = [...settings.categories];
                    next[idx] = { ...c, q: e.target.value };
                    update({ categories: next });
                  }}
                  placeholder="YouTube search query"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => update({ categories: settings.categories.filter((x) => x.id !== c.id) })}
                  aria-label={`Remove ${c.label}`}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 items-center border-t border-border pt-4">
            <Input
              value={newCat.label}
              onChange={(e) => setNewCat({ ...newCat, label: e.target.value })}
              placeholder="New category label"
              className="max-w-[180px]"
            />
            <Input
              value={newCat.q}
              onChange={(e) => setNewCat({ ...newCat, q: e.target.value })}
              placeholder="Search query"
            />
            <Button
              variant="secondary"
              onClick={() => {
                if (!newCat.label.trim()) return;
                update({
                  categories: [
                    ...settings.categories,
                    { id: slug(newCat.label), label: newCat.label.trim(), q: (newCat.q || newCat.label).trim() },
                  ],
                });
                setNewCat({ label: "", q: "" });
              }}
            >
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </div>
        </Card>

          </div>
        </details>

        <div className="flex justify-end">
          <Button onClick={() => save(settings)} disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </AdminLayout>
  );
};

export default MusicSettingsPage;
