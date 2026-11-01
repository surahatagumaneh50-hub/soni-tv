import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ImageField } from "@/components/admin/soni/ImageField";
import { Loader2, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { spotifyEmbedUrl, type MusicAlbum, type MusicArtist, type MusicTrack } from "@/lib/music";

const db = supabase as any;

const AudioField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (f: File) => {
    if (!f.type.startsWith("audio/")) return toast.error("Please choose an audio file");
    if (f.size > 50 * 1024 * 1024) return toast.error("Audio must be under 50 MB");
    setBusy(true);
    const path = `music/${crypto.randomUUID()}.${f.name.split(".").pop() || "mp3"}`;
    const { error } = await supabase.storage.from("ad-banners").upload(path, f, { contentType: f.type });
    setBusy(false);
    if (error) return toast.error(`Upload failed: ${error.message}`);
    onChange(supabase.storage.from("ad-banners").getPublicUrl(path).data.publicUrl);
  };
  return (
    <div className="flex gap-2">
      <Input placeholder="Audio file URL (.mp3)" value={value} onChange={(e) => onChange(e.target.value)} />
      <input ref={ref} type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()} disabled={busy}>
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}<span className="ml-1">Upload</span>
      </Button>
    </div>
  );
};

const emptyArtist = { name: "", bio: "", image_url: "", spotify_url: "" };
const emptyAlbum = { title: "", artist_id: "", cover_url: "", release_year: "", spotify_url: "" };
const emptyTrack = { title: "", artist_id: "", album_id: "", audio_url: "", spotify_url: "", cover_url: "" };

export const MusicLibraryAdmin = () => {
  const [artists, setArtists] = useState<MusicArtist[]>([]);
  const [albums, setAlbums] = useState<MusicAlbum[]>([]);
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [artist, setArtist] = useState<any>(emptyArtist);
  const [album, setAlbum] = useState<any>(emptyAlbum);
  const [track, setTrack] = useState<any>(emptyTrack);

  const load = async () => {
    const [a, b, c] = await Promise.all([
      db.from("music_artists").select("*").order("sort_order").order("name"),
      db.from("music_albums").select("*").order("created_at", { ascending: false }),
      db.from("music_tracks").select("*").order("created_at", { ascending: false }),
    ]);
    setArtists(a.data || []); setAlbums(b.data || []); setTracks(c.data || []);
  };
  useEffect(() => { load(); }, []);

  const n = (v: string) => (v?.toString().trim() ? v.toString().trim() : null);
  const checkSpotify = (u: string) => { if (n(u) && !spotifyEmbedUrl(u)) { toast.error("That is not a valid Spotify link"); return false; } return true; };

  const saveRow = async (table: string, row: any, payload: any, reset: () => void) => {
    const { error } = row.id ? await db.from(table).update(payload).eq("id", row.id) : await db.from(table).insert(payload);
    if (error) return toast.error(error.message);
    toast.success("Saved"); reset(); load();
  };
  const del = async (table: string, id: string) => {
    if (!confirm("Delete this item?")) return;
    const { error } = await db.from(table).delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
  };

  const saveArtist = () => {
    if (!artist.name.trim()) return toast.error("Artist name is required");
    if (!checkSpotify(artist.spotify_url)) return;
    saveRow("music_artists", artist, { name: artist.name.trim(), bio: n(artist.bio), image_url: n(artist.image_url), spotify_url: n(artist.spotify_url) }, () => setArtist(emptyArtist));
  };
  const saveAlbum = () => {
    if (!album.title.trim()) return toast.error("Album title is required");
    if (!checkSpotify(album.spotify_url)) return;
    saveRow("music_albums", album, { title: album.title.trim(), artist_id: n(album.artist_id), cover_url: n(album.cover_url), release_year: album.release_year ? Number(album.release_year) : null, spotify_url: n(album.spotify_url) }, () => setAlbum(emptyAlbum));
  };
  const saveTrack = () => {
    if (!track.title.trim()) return toast.error("Song title is required");
    if (!n(track.audio_url) && !n(track.spotify_url)) return toast.error("Add an audio file or a Spotify link");
    if (!checkSpotify(track.spotify_url)) return;
    saveRow("music_tracks", track, { title: track.title.trim(), artist_id: n(track.artist_id), album_id: n(track.album_id), audio_url: n(track.audio_url), spotify_url: n(track.spotify_url), cover_url: n(track.cover_url) }, () => setTrack(emptyTrack));
  };

  const artistName = (id: string | null) => artists.find((a) => a.id === id)?.name ?? "—";
  const sel = "w-full h-10 rounded-md border border-input bg-background px-3 text-sm";

  return (
    <div className="space-y-6">
      {/* Artists */}
      <Card className="p-5 space-y-3">
        <h2 className="text-lg font-bold">Artists</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Name</Label><Input value={artist.name} onChange={(e) => setArtist({ ...artist, name: e.target.value })} /></div>
          <div><Label>Spotify artist link (optional)</Label><Input value={artist.spotify_url} onChange={(e) => setArtist({ ...artist, spotify_url: e.target.value })} placeholder="https://open.spotify.com/artist/..." /></div>
          <div className="md:col-span-2"><Label>Photo</Label><ImageField value={artist.image_url} onChange={(v) => setArtist({ ...artist, image_url: v })} /></div>
          <div className="md:col-span-2"><Label>Bio</Label><Textarea value={artist.bio} onChange={(e) => setArtist({ ...artist, bio: e.target.value })} /></div>
        </div>
        <div className="flex gap-2"><Button onClick={saveArtist}><Plus className="w-4 h-4 mr-1" />{artist.id ? "Update artist" : "Add artist"}</Button>{artist.id && <Button variant="ghost" onClick={() => setArtist(emptyArtist)}><X className="w-4 h-4" /></Button>}</div>
        <div className="divide-y divide-border">
          {artists.map((a) => (
            <div key={a.id} className="flex items-center gap-3 py-2">
              {a.image_url ? <img src={a.image_url} alt="" className="w-10 h-10 rounded-full object-cover" /> : <div className="w-10 h-10 rounded-full bg-muted" />}
              <span className="flex-1 font-medium">{a.name}</span>
              <Button size="icon" variant="ghost" onClick={() => setArtist({ ...a, bio: a.bio ?? "", image_url: a.image_url ?? "", spotify_url: a.spotify_url ?? "" })}><Pencil className="w-4 h-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => del("music_artists", a.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Albums */}
      <Card className="p-5 space-y-3">
        <h2 className="text-lg font-bold">Albums</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Title</Label><Input value={album.title} onChange={(e) => setAlbum({ ...album, title: e.target.value })} /></div>
          <div><Label>Artist</Label><select className={sel} value={album.artist_id} onChange={(e) => setAlbum({ ...album, artist_id: e.target.value })}><option value="">— choose —</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div><Label>Year</Label><Input type="number" value={album.release_year} onChange={(e) => setAlbum({ ...album, release_year: e.target.value })} /></div>
          <div><Label>Spotify album link (optional)</Label><Input value={album.spotify_url} onChange={(e) => setAlbum({ ...album, spotify_url: e.target.value })} placeholder="https://open.spotify.com/album/..." /></div>
          <div className="md:col-span-2"><Label>Cover</Label><ImageField value={album.cover_url} onChange={(v) => setAlbum({ ...album, cover_url: v })} /></div>
        </div>
        <div className="flex gap-2"><Button onClick={saveAlbum}><Plus className="w-4 h-4 mr-1" />{album.id ? "Update album" : "Add album"}</Button>{album.id && <Button variant="ghost" onClick={() => setAlbum(emptyAlbum)}><X className="w-4 h-4" /></Button>}</div>
        <div className="divide-y divide-border">
          {albums.map((a) => (
            <div key={a.id} className="flex items-center gap-3 py-2">
              {a.cover_url ? <img src={a.cover_url} alt="" className="w-10 h-10 rounded object-cover" /> : <div className="w-10 h-10 rounded bg-muted" />}
              <span className="flex-1"><span className="font-medium">{a.title}</span> <span className="text-xs text-muted-foreground">· {artistName(a.artist_id)}</span></span>
              <Button size="icon" variant="ghost" onClick={() => setAlbum({ ...a, artist_id: a.artist_id ?? "", cover_url: a.cover_url ?? "", release_year: a.release_year ?? "", spotify_url: a.spotify_url ?? "" })}><Pencil className="w-4 h-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => del("music_albums", a.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
            </div>
          ))}
        </div>
      </Card>

      {/* Songs */}
      <Card className="p-5 space-y-3">
        <h2 className="text-lg font-bold">Songs</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label>Title</Label><Input value={track.title} onChange={(e) => setTrack({ ...track, title: e.target.value })} /></div>
          <div><Label>Artist</Label><select className={sel} value={track.artist_id} onChange={(e) => setTrack({ ...track, artist_id: e.target.value, album_id: "" })}><option value="">— choose —</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div><Label>Album (optional)</Label><select className={sel} value={track.album_id} onChange={(e) => setTrack({ ...track, album_id: e.target.value })}><option value="">— none —</option>{albums.filter((a) => !track.artist_id || a.artist_id === track.artist_id).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></div>
          <div><Label>Spotify song link</Label><Input value={track.spotify_url} onChange={(e) => setTrack({ ...track, spotify_url: e.target.value })} placeholder="https://open.spotify.com/track/..." /></div>
          <div className="md:col-span-2"><Label>Or audio file</Label><AudioField value={track.audio_url} onChange={(v) => setTrack({ ...track, audio_url: v })} /></div>
          <div className="md:col-span-2"><Label>Cover (optional)</Label><ImageField value={track.cover_url} onChange={(v) => setTrack({ ...track, cover_url: v })} /></div>
        </div>
        <div className="flex gap-2"><Button onClick={saveTrack}><Plus className="w-4 h-4 mr-1" />{track.id ? "Update song" : "Add song"}</Button>{track.id && <Button variant="ghost" onClick={() => setTrack(emptyTrack)}><X className="w-4 h-4" /></Button>}</div>
        <div className="divide-y divide-border">
          {tracks.map((t) => (
            <div key={t.id} className="flex items-center gap-3 py-2">
              <span className="flex-1"><span className="font-medium">{t.title}</span> <span className="text-xs text-muted-foreground">· {artistName(t.artist_id)} · {t.spotify_url ? "Spotify" : "Audio"}</span></span>
              <Button size="icon" variant="ghost" onClick={() => setTrack({ ...t, artist_id: t.artist_id ?? "", album_id: t.album_id ?? "", audio_url: t.audio_url ?? "", spotify_url: t.spotify_url ?? "", cover_url: t.cover_url ?? "" })}><Pencil className="w-4 h-4" /></Button>
              <Button size="icon" variant="ghost" onClick={() => del("music_tracks", t.id)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
