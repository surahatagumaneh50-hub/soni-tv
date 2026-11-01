export interface MusicArtist { id: string; name: string; bio: string | null; image_url: string | null; spotify_url: string | null; sort_order: number }
export interface MusicAlbum { id: string; artist_id: string | null; title: string; cover_url: string | null; release_year: number | null; spotify_url: string | null }
export interface MusicTrack { id: string; artist_id: string | null; album_id: string | null; title: string; audio_url: string | null; spotify_url: string | null; cover_url: string | null; sort_order: number }

/** Turns a Spotify link (track/album/artist/playlist/episode) into its embeddable player URL, or null. */
export const spotifyEmbedUrl = (url?: string | null): string | null => {
  if (!url) return null;
  const m = url.trim().match(/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?|spotify:)(track|album|artist|playlist|episode|show)[/:]([A-Za-z0-9]+)/);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
};
