CREATE OR REPLACE FUNCTION public.is_active_managed_identity(_identity text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$ SELECT EXISTS (SELECT 1 FROM public.managed_identities i WHERE i.id = _identity AND public.has_role(i.owner_id, 'admin')) $$;
REVOKE ALL ON FUNCTION public.is_active_managed_identity(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_managed_identity(text) TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "Public profile display" ON public.profiles;
CREATE POLICY "Public profile display" ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (onboarding_complete OR id = auth.uid());

DROP POLICY IF EXISTS "Public managed profile display" ON public.managed_identity_profiles;
CREATE POLICY "Public managed profile display" ON public.managed_identity_profiles
  FOR SELECT TO anon, authenticated
  USING (public.is_active_managed_identity(identity_id));

DROP POLICY IF EXISTS "Anyone views member clubs" ON public.member_clubs;
CREATE POLICY "Anyone views member clubs" ON public.member_clubs
  FOR SELECT TO anon, authenticated
  USING (
    NOT EXISTS (SELECT 1 FROM public.catalog_item_states s WHERE s.item_key = member_clubs.id)
    OR owner_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Read displayed profile avatar" ON storage.objects;