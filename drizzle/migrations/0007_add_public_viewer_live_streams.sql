ALTER TABLE public.live_streams
  ADD COLUMN owner_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  ADD COLUMN approval_status text NOT NULL DEFAULT 'approved',
  ADD COLUMN cloudflare_live_input_id text,
  ADD COLUMN last_publish_at timestamp with time zone;

ALTER TABLE public.live_streams
  ADD CONSTRAINT live_streams_approval_status_check CHECK (approval_status IN ('pending', 'approved', 'rejected'));

CREATE INDEX live_streams_owner_id_idx ON public.live_streams(owner_id, created_at DESC);
CREATE INDEX live_streams_public_live_idx ON public.live_streams(status, last_publish_at) WHERE owner_id IS NOT NULL;

CREATE TABLE public.live_stream_credentials (
  stream_id uuid PRIMARY KEY REFERENCES public.live_streams(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  whip_url text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT ALL ON public.live_stream_credentials TO service_role;
ALTER TABLE public.live_stream_credentials ENABLE ROW LEVEL SECURITY;

DROP POLICY "Anyone can view live streams" ON public.live_streams;
DROP POLICY "Admins can manage live streams" ON public.live_streams;

CREATE POLICY "View public and own live streams"
ON public.live_streams FOR SELECT
TO anon, authenticated
USING (
  (owner_id IS NULL AND approval_status = 'approved')
  OR (owner_id IS NOT NULL AND approval_status = 'approved' AND status = 'live' AND last_publish_at > now() - interval '2 minutes')
  OR auth.uid() = owner_id
  OR (auth.uid() IS NOT NULL AND public.is_admin(auth.uid()))
);

CREATE POLICY "Admins can manage all live streams"
ON public.live_streams FOR ALL
TO authenticated
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

COMMENT ON COLUMN public.live_streams.owner_id IS 'Viewer who owns this broadcast; NULL for admin-managed channels.';
COMMENT ON COLUMN public.live_streams.approval_status IS 'Viewer broadcasts require approval before public viewing.';
COMMENT ON COLUMN public.live_streams.last_publish_at IS 'Updated by the broadcaster heartbeat; stale viewer broadcasts are not publicly visible.';
COMMENT ON TABLE public.live_stream_credentials IS 'Private Cloudflare publishing credentials. Service role only; returned only to the authenticated owner by public-live.';