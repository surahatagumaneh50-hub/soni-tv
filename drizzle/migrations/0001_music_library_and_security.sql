CREATE TABLE public.music_artists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  bio text,
  image_url text,
  spotify_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.music_albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid REFERENCES public.music_artists(id) ON DELETE CASCADE,
  title text NOT NULL,
  cover_url text,
  release_year integer,
  spotify_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.music_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id uuid REFERENCES public.music_artists(id) ON DELETE CASCADE,
  album_id uuid REFERENCES public.music_albums(id) ON DELETE SET NULL,
  title text NOT NULL,
  audio_url text,
  spotify_url text,
  cover_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.music_artists, public.music_albums, public.music_tracks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_artists, public.music_albums, public.music_tracks TO authenticated;
GRANT ALL ON public.music_artists, public.music_albums, public.music_tracks TO service_role;
ALTER TABLE public.music_artists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.music_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.music_tracks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Music artists public read" ON public.music_artists FOR SELECT USING (true);
CREATE POLICY "Music albums public read" ON public.music_albums FOR SELECT USING (true);
CREATE POLICY "Music tracks public read" ON public.music_tracks FOR SELECT USING (true);
CREATE POLICY "Admins manage artists" ON public.music_artists FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins manage albums" ON public.music_albums FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins manage tracks" ON public.music_tracks FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Creator permissions are viewable by everyone" ON public.creator_permissions;
CREATE POLICY "Users see own creator permission or admins all" ON public.creator_permissions FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Public read music-media" ON storage.objects FOR SELECT USING (bucket_id = 'music-media');
CREATE POLICY "Admins upload music-media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'music-media' AND public.is_admin(auth.uid()));
CREATE POLICY "Admins delete music-media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'music-media' AND public.is_admin(auth.uid()));