DROP POLICY "Anyone can view settings" ON public.app_settings;
DROP POLICY "Super admins can update settings" ON public.app_settings;

CREATE POLICY "Public can read viewer safe settings"
ON public.app_settings FOR SELECT
TO anon, authenticated
USING (key IN ('app_logo', 'social_links', 'soni_tv', 'music_settings', 'radio_stream_url', 'home_sections', 'special_links'));

CREATE POLICY "Super admins manage all app settings"
ON public.app_settings FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

DROP POLICY "Anyone can read live settings" ON public.tv_live_settings;

CREATE POLICY "Live managers can read private live settings"
ON public.tv_live_settings FOR SELECT
TO authenticated
USING (public.tv_can(auth.uid(), 'live'));

CREATE OR REPLACE FUNCTION public.get_public_live_settings()
RETURNS TABLE (
  id integer,
  enabled boolean,
  title text,
  description text,
  stream_url text,
  status text,
  thumbnail_url text,
  cf_playback_url text,
  updated_at timestamp with time zone,
  mode text,
  playlist_started_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.id, s.enabled, s.title, s.description, s.stream_url, s.status, s.thumbnail_url, s.cf_playback_url, s.updated_at, s.mode, s.playlist_started_at
  FROM public.tv_live_settings AS s
  WHERE s.id = 1;
$$;

REVOKE EXECUTE ON FUNCTION public.get_public_live_settings() FROM public;
GRANT EXECUTE ON FUNCTION public.get_public_live_settings() TO anon, authenticated, service_role;

COMMENT ON FUNCTION public.get_public_live_settings() IS 'Returns viewer-safe live playback settings only; Cloudflare account and input identifiers remain restricted to live managers.';