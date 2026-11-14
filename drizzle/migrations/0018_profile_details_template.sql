CREATE TABLE public.profile_details (
  profile_key text PRIMARY KEY,
  owner_id uuid NOT NULL,
  kind text NOT NULL DEFAULT 'person',
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_details_kind CHECK (kind IN ('person','venue')),
  CONSTRAINT profile_details_size CHECK (pg_column_size(details) < 60000)
);
GRANT SELECT ON public.profile_details TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profile_details TO authenticated;
GRANT ALL ON public.profile_details TO service_role;
ALTER TABLE public.profile_details ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public profile details display" ON public.profile_details FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners create profile details" ON public.profile_details FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND (profile_key = auth.uid()::text OR (public.has_role(auth.uid(),'admin') AND EXISTS (SELECT 1 FROM public.managed_identities i WHERE i.id = profile_key AND i.owner_id = auth.uid()))));
CREATE POLICY "Owners edit profile details" ON public.profile_details FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND (profile_key = auth.uid()::text OR (public.has_role(auth.uid(),'admin') AND EXISTS (SELECT 1 FROM public.managed_identities i WHERE i.id = profile_key AND i.owner_id = auth.uid()))));