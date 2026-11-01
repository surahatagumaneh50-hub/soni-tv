import { useEffect, useMemo, useState } from "react";
import { Play, X, Music } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { spotifyEmbedUrl, type MusicAlbum, type MusicArtist, type MusicTrack } from "@/lib/music";

const db = supabase as any;

/** Artists, albums and songs added by the admin; plays audio files or Spotify links inside the app. */
export const SoniMusicLibrary = () => {
  const [artists, setArtists] = useState<MusicArtist[]>([]);
  const [albums, setAlbums] = useState<MusicAlbum[]>([]);
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [artistId, setArtistId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<{ title: string; sub: string; spotify?: string | null; audio?: string | null; cover?: string | null } | null>(null);

  useEffect(() => {
    Promise.all([
      db.from("music_artists").select("*").order("sort_order").order("name"),
      db.from("music_albums").select("*").order("created_at", { ascending: false }),
      db.from("music_tracks").select("*").order("sort_order").order("created_at", { ascending: false }),
    ]).then(([a, b, c]: any[]) => { setArtists(a.data || []); setAlbums(b.data || []); setTracks(c.data || []); });
  }, []);

  const name = (id: string | null) => artists.find((a) => a.id === id)?.name ?? "";
  const shownAlbums = useMemo(() => albums.filter((a) => !artistId || a.artist_id === artistId), [albums, artistId]);
  const shownTracks = useMemo(() => tracks.filter((t) => !artistId || t.artist_id === artistId), [tracks, artistId]);
  const cover = (t: MusicTrack) => t.cover_url || albums.find((a) => a.id === t.album_id)?.cover_url || artists.find((a) => a.id === t.artist_id)?.image_url;

  if (!artists.length && !tracks.length) return null;
  const embed = spotifyEmbedUrl(playing?.spotify);

  return (
    <div className="mt-6">
      {artists.length > 0 && (
        <section>
          <h2 className="text-base font-bold px-4 mb-3">SONI TV Artists</h2>
          <div className="flex gap-4 overflow-x-auto px-4 pb-2 scrollbar-none">
            {artists.map((a) => (
              <button key={a.id} onClick={() => setArtistId(artistId === a.id ? null : a.id)} className="w-20 shrink-0 text-center">
                {a.image_url ? <img src={a.image_url} alt={a.name} loading="lazy" className={`w-20 h-20 rounded-full object-cover border-2 ${artistId === a.id ? "border-primary" : "border-border/60"}`} />
                  : <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center"><Music className="w-6 h-6 text-muted-foreground" /></div>}
                <p className="mt-2 text-[11px] font-medium line-clamp-2">{a.name}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {shownAlbums.length > 0 && (
        <section className="mt-5">
          <h2 className="text-base font-bold px-4 mb-3">Albums</h2>
          <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-none">
            {shownAlbums.map((al) => {
              const first = tracks.find((t) => t.album_id === al.id);
              return (
                <button key={al.id} className="w-32 shrink-0 text-left"
                  onClick={() => al.spotify_url ? setPlaying({ title: al.title, sub: name(al.artist_id), spotify: al.spotify_url, cover: al.cover_url })
                    : first && setPlaying({ title: first.title, sub: name(first.artist_id), spotify: first.spotify_url, audio: first.audio_url, cover: cover(first) })}>
                  {al.cover_url ? <img src={al.cover_url} alt={al.title} loading="lazy" className="w-32 h-32 rounded-xl object-cover" /> : <div className="w-32 h-32 rounded-xl bg-muted" />}
                  <p className="mt-2 text-xs font-semibold line-clamp-1">{al.title}</p>
                  <p className="text-[11px] text-muted-foreground line-clamp-1">{name(al.artist_id)}{al.release_year ? ` · ${al.release_year}` : ""}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {shownTracks.length > 0 && (
        <section className="mt-5 px-4 space-y-2">
          <h2 className="text-base font-bold mb-1">Songs</h2>
          {shownTracks.map((t) => (
            <button key={t.id} onClick={() => setPlaying({ title: t.title, sub: name(t.artist_id), spotify: t.spotify_url, audio: t.audio_url, cover: cover(t) })}
              className="w-full flex items-center gap-3 p-2 rounded-2xl bg-card/60 border border-border/50 hover:border-primary/50 text-left">
              {cover(t) ? <img src={cover(t)!} alt="" className="w-12 h-12 rounded-lg object-cover" /> : <div className="w-12 h-12 rounded-lg bg-muted" />}
              <div className="flex-1 min-w-0"><p className="text-sm font-semibold truncate">{t.title}</p><p className="text-xs text-muted-foreground truncate">{name(t.artist_id)}</p></div>
              <Play className="w-5 h-5 text-primary" />
            </button>
          ))}
        </section>
      )}

      {playing && (
        <div className="fixed inset-x-0 bottom-16 z-50 mx-2 rounded-2xl bg-card border border-border shadow-lg p-3">
          <div className="flex items-center gap-3 mb-2">
            {playing.cover && <img src={playing.cover} alt="" className="w-10 h-10 rounded object-cover" />}
            <div className="flex-1 min-w-0"><p className="text-sm font-semibold truncate">{playing.title}</p><p className="text-xs text-muted-foreground truncate">{playing.sub}</p></div>
            <button onClick={() => setPlaying(null)} aria-label="Close player" className="p-1"><X className="w-5 h-5" /></button>
          </div>
          {embed ? (
            <iframe key={embed} src={embed} title={playing.title} className="w-full h-[152px] rounded-xl border-0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />
          ) : playing.audio ? (
            <audio key={playing.audio} src={playing.audio} controls autoPlay className="w-full" />
          ) : null}
        </div>
      )}
    </div>
  );
};
