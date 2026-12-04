ALTER TABLE public.push_subscriptions
  ADD COLUMN IF NOT EXISTS notify_live boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_announcements boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS quiet_start smallint,
  ADD COLUMN IF NOT EXISTS quiet_end smallint,
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'UTC';

CREATE OR REPLACE FUNCTION public.get_push_preferences(_endpoint text)
RETURNS TABLE(notify_live boolean, notify_announcements boolean, quiet_start smallint, quiet_end smallint, timezone text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT notify_live, notify_announcements, quiet_start, quiet_end, timezone FROM public.push_subscriptions WHERE endpoint = _endpoint LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.set_push_preferences(_endpoint text, _notify_live boolean, _notify_announcements boolean, _quiet_start smallint, _quiet_end smallint, _timezone text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _quiet_start IS NOT NULL AND (_quiet_start < 0 OR _quiet_start > 23) THEN RAISE EXCEPTION 'bad quiet_start'; END IF;
  IF _quiet_end IS NOT NULL AND (_quiet_end < 0 OR _quiet_end > 23) THEN RAISE EXCEPTION 'bad quiet_end'; END IF;
  UPDATE public.push_subscriptions SET notify_live = _notify_live, notify_announcements = _notify_announcements,
    quiet_start = _quiet_start, quiet_end = _quiet_end, timezone = left(coalesce(_timezone,'UTC'), 64)
  WHERE endpoint = _endpoint;
  RETURN FOUND;
END $$;
GRANT EXECUTE ON FUNCTION public.get_push_preferences(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_push_preferences(text, boolean, boolean, smallint, smallint, text) TO anon, authenticated;

DROP POLICY IF EXISTS "Users can view likes" ON public.content_likes;
CREATE POLICY "Users view own likes" ON public.content_likes FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Follows are viewable by everyone" ON public.channel_followers;
CREATE POLICY "Users view own follows" ON public.channel_followers FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.owns_channel(channel_id, auth.uid()) OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can view channel logos" ON storage.objects;
CREATE POLICY "Admins can view channel logos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'channel-logos' AND public.is_admin(auth.uid()));