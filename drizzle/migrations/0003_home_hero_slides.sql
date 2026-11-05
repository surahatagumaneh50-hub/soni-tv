CREATE TABLE public.home_hero_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_url text NOT NULL,
  title text,
  subtitle text,
  button_label text,
  link_url text,
  sort_order int NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.home_hero_slides TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.home_hero_slides TO authenticated;
GRANT ALL ON public.home_hero_slides TO service_role;
ALTER TABLE public.home_hero_slides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads enabled slides" ON public.home_hero_slides FOR SELECT USING (enabled OR public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'content_admin'));
CREATE POLICY "Admins manage slides" ON public.home_hero_slides FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'content_admin'))
WITH CHECK (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'content_admin'));