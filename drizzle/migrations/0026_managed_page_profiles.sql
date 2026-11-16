CREATE TABLE public.managed_page_profiles (
  page_key text PRIMARY KEY CHECK (public.is_justin_managed_page(page_key)),
  name text NOT NULL DEFAULT '' CHECK (char_length(name) <= 80),
  headline text NOT NULL DEFAULT '' CHECK (char_length(headline) <= 80),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 1000),
  updated_by uuid NOT NULL DEFAULT auth.uid(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.managed_page_profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.managed_page_profiles TO authenticated;
GRANT ALL ON public.managed_page_profiles TO service_role;
ALTER TABLE public.managed_page_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads managed page profiles" ON public.managed_page_profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "JustIn Sports admin adds managed page profiles" ON public.managed_page_profiles FOR INSERT TO authenticated WITH CHECK (updated_by = auth.uid() AND public.is_justin_managed_page(page_key) AND public.can_use_chat_identity(page_key));
CREATE POLICY "JustIn Sports admin edits managed page profiles" ON public.managed_page_profiles FOR UPDATE TO authenticated USING (public.is_justin_managed_page(page_key) AND public.can_use_chat_identity(page_key)) WITH CHECK (updated_by = auth.uid() AND public.is_justin_managed_page(page_key) AND public.can_use_chat_identity(page_key));