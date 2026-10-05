ALTER TABLE public.tv_live_settings
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'stream',
  ADD COLUMN IF NOT EXISTS playlist_started_at timestamptz NOT NULL DEFAULT now();

CREATE TABLE public.tv_playlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  video_url text NOT NULL,
  thumbnail_url text NOT NULL DEFAULT '',
  duration_seconds integer NOT NULL DEFAULT 600 CHECK (duration_seconds > 0),
  sort_order integer NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tv_playlist TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tv_playlist TO authenticated;
GRANT ALL ON public.tv_playlist TO service_role;
ALTER TABLE public.tv_playlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads enabled playlist" ON public.tv_playlist FOR SELECT USING (enabled OR public.tv_can(auth.uid(), 'live'));
CREATE POLICY "Live admins manage playlist" ON public.tv_playlist FOR ALL TO authenticated
  USING (public.tv_can(auth.uid(), 'live')) WITH CHECK (public.tv_can(auth.uid(), 'live'));

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.push_subscriptions TO anon, authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can subscribe" ON public.push_subscriptions FOR INSERT TO anon, authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

CREATE POLICY "Public read tv-media" ON storage.objects FOR SELECT USING (bucket_id = 'tv-media');
CREATE POLICY "Admins upload tv-media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'tv-media' AND public.is_admin(auth.uid()));
CREATE POLICY "Admins update tv-media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'tv-media' AND public.is_admin(auth.uid()));
CREATE POLICY "Admins delete tv-media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'tv-media' AND public.is_admin(auth.uid()));