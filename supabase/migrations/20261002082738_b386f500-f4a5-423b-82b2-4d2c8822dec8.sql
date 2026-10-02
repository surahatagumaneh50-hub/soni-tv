ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'editor';

CREATE OR REPLACE FUNCTION public.tv_can(_uid uuid, _area text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles r WHERE r.user_id = _uid AND (
      r.role::text = 'super_admin'
      OR (r.role::text = 'content_admin' AND _area IN ('live','programs','schedule','ads'))
      OR (r.role::text = 'editor' AND _area IN ('programs','schedule'))
    )
  )
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id
    AND role::text IN ('super_admin','content_admin','moderator','finance_admin','editor'))
$$;

CREATE TABLE public.tv_live_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled boolean NOT NULL DEFAULT true,
  title text NOT NULL DEFAULT 'Soninke TV Live',
  description text NOT NULL DEFAULT 'Watch Soninke TV live',
  stream_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'offline' CHECK (status IN ('offline','starting','live','error')),
  thumbnail_url text NOT NULL DEFAULT '',
  cf_account_id text NOT NULL DEFAULT '',
  cf_live_input_id text NOT NULL DEFAULT '',
  cf_playback_url text NOT NULL DEFAULT '',
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tv_live_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.tv_live_settings TO authenticated;
GRANT ALL ON public.tv_live_settings TO service_role;
ALTER TABLE public.tv_live_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read live settings" ON public.tv_live_settings FOR SELECT USING (true);
CREATE POLICY "Live managers insert" ON public.tv_live_settings FOR INSERT TO authenticated WITH CHECK (public.tv_can(auth.uid(),'live'));
CREATE POLICY "Live managers update" ON public.tv_live_settings FOR UPDATE TO authenticated USING (public.tv_can(auth.uid(),'live'));
INSERT INTO public.tv_live_settings (id) VALUES (1);

CREATE TABLE public.tv_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  thumbnail_url text NOT NULL DEFAULT '',
  video_url text NOT NULL DEFAULT '',
  duration_minutes integer NOT NULL DEFAULT 30,
  category text NOT NULL DEFAULT 'Other',
  language text NOT NULL DEFAULT 'Soninke',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tv_programs TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tv_programs TO authenticated;
GRANT ALL ON public.tv_programs TO service_role;
ALTER TABLE public.tv_programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads published programs" ON public.tv_programs FOR SELECT USING (status = 'published' OR public.tv_can(auth.uid(),'programs'));
CREATE POLICY "Editors manage programs" ON public.tv_programs FOR ALL TO authenticated USING (public.tv_can(auth.uid(),'programs')) WITH CHECK (public.tv_can(auth.uid(),'programs'));
CREATE TRIGGER tv_programs_upd BEFORE UPDATE ON public.tv_programs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.tv_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.tv_programs(id) ON DELETE CASCADE,
  air_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  repeat text NOT NULL DEFAULT 'once' CHECK (repeat IN ('once','daily','weekly')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tv_schedule TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tv_schedule TO authenticated;
GRANT ALL ON public.tv_schedule TO service_role;
ALTER TABLE public.tv_schedule ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads schedule" ON public.tv_schedule FOR SELECT USING (true);
CREATE POLICY "Editors manage schedule" ON public.tv_schedule FOR ALL TO authenticated USING (public.tv_can(auth.uid(),'schedule')) WITH CHECK (public.tv_can(auth.uid(),'schedule'));

CREATE TABLE public.tv_ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  image_url text NOT NULL DEFAULT '',
  video_url text NOT NULL DEFAULT '',
  target_url text NOT NULL DEFAULT '',
  ad_type text NOT NULL DEFAULT 'banner' CHECK (ad_type IN ('banner','image','video','fullscreen','card')),
  position text NOT NULL DEFAULT 'below_player' CHECK (position IN ('above_player','below_player','above_nav','below_nav')),
  enabled boolean NOT NULL DEFAULT true,
  start_date date,
  end_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tv_ads TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tv_ads TO authenticated;
GRANT ALL ON public.tv_ads TO service_role;
ALTER TABLE public.tv_ads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads enabled ads" ON public.tv_ads FOR SELECT USING (enabled OR public.tv_can(auth.uid(),'ads'));
CREATE POLICY "Admins manage ads" ON public.tv_ads FOR ALL TO authenticated USING (public.tv_can(auth.uid(),'ads')) WITH CHECK (public.tv_can(auth.uid(),'ads'));
CREATE TRIGGER tv_ads_upd BEFORE UPDATE ON public.tv_ads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "TV staff view activity logs" ON public.activity_logs FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));