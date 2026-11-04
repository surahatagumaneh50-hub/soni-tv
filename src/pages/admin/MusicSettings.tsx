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
        (data?.items || []).map((i: any) => ({ id: i.id, title: i.title, thumbnail: i.thumbnail }))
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
              <h1 className="text-2xl font-bold text-foreground">Music Settings</h1>
              <p className="text-muted-foreground">Control the Music page, featured content and recommendations</p>
            </div>
          </div>
          <Button onClick={() => save(settings)} disabled={saving}>
            <Save className="w-4 h-4 mr-2" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>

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

        {/* Featured */}
        <Card className="p-5 space-y-4">
          <h2 className="font-semibold text-foreground">Search YouTube Music & add to the app</h2>
          <p className="text-xs text-muted-foreground -mt-2">Click a result to add it, then press Save Changes.</p>
          <div className="flex gap-2 flex-wrap items-center">
            <div className="flex rounded-lg border border-border overflow-hidden">
              {(["video", "playlist", "channel"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setSearchType(t); setResults([]); }}
                  className={`px-3 py-2 text-sm font-medium ${searchType === t ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground"}`}
                >
                  {t === "video" ? "Music videos" : t === "playlist" ? "Playlists" : "Artists / channels"}
                </button>
              ))}
            </div>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runSearch()}
              placeholder={searchType === "video" ? "Search YouTube music videos..." : searchType === "playlist" ? "Search YouTube playlists..." : "Search YouTube artists/channels..."}
              className="flex-1 min-w-[220px]"
            />
            <Button onClick={runSearch} disabled={searching}>
              <Search className="w-4 h-4 mr-1" /> {searching ? "Searching..." : "Search"}
            </Button>
          </div>

          {results.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {results.map((r) => (
                <button
                  key={r.id}
                  onClick={() => addFeatured(r)}
                  className="text-left rounded-xl border border-border overflow-hidden hover:border-primary transition-colors"
                >
                  <img src={r.thumbnail} alt={r.title} loading="lazy" className="w-full h-24 object-cover" />
                  <p className="p-2 text-xs font-medium line-clamp-2">{r.title}</p>
                </button>
              ))}
            </div>
          )}

          <div className="grid md:grid-cols-3 gap-5 pt-2">
            {([
              { key: "featured_videos" as const, label: "Featured music videos", Icon: Video },
              { key: "featured_playlists" as const, label: "Featured playlists", Icon: ListMusic },
              { key: "featured_artists" as const, label: "Featured artists", Icon: Users },
            ]).map(({ key, label, Icon }) => (
              <div key={key} className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Icon className="w-4 h-4 text-primary" /> {label}
                </div>
                {settings[key].length === 0 ? (
                  <p className="text-xs text-muted-foreground">None yet — search above and click a result to feature it.</p>
                ) : (
                  settings[key].map((i) => (
                    <div key={i.id} className="flex items-center gap-3 p-2 rounded-xl border border-border">
                      <img src={i.thumbnail} alt={i.title} className="w-12 h-12 rounded-lg object-cover" />
                      <p className="text-xs flex-1 line-clamp-2">{i.title}</p>
                      <Button variant="ghost" size="icon" onClick={() => removeFeatured(key, i.id)} aria-label={`Remove ${i.title}`}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        </Card>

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
