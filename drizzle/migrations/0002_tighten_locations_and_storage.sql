DROP POLICY IF EXISTS "Anyone can view locations" ON public.locations;
CREATE POLICY "Signed-in users can view locations" ON public.locations FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.locations FROM anon;
DROP POLICY IF EXISTS "Public read tv-media" ON storage.objects;
DROP POLICY IF EXISTS "Public read music-media" ON storage.objects;
DROP POLICY IF EXISTS "Admins upload music-media" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete music-media" ON storage.objects;