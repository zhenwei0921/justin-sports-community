-- 1. Joining a club never grants a role.
CREATE OR REPLACE FUNCTION public.normalize_club_member()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  NEW.joined_at := now();
  NEW.role := 'member';
  NEW.status := CASE WHEN COALESCE((SELECT join_mode FROM public.club_settings WHERE club_id = NEW.club_id), 'open') = 'approval'
    AND NOT public.is_club_manager_as(NEW.club_id, NEW.member_key)
    AND NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = NEW.club_id AND owner_id = NEW.user_id AND NEW.member_key = NEW.user_id::text)
    THEN 'pending' ELSE 'approved' END;
  RETURN NEW;
END $function$;

-- 2. Profile details: display fields through a function, rows only to their owner.
CREATE OR REPLACE FUNCTION public.public_profile_details(_key text)
 RETURNS TABLE(details jsonb, updated_at timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT d.details, d.updated_at FROM public.profile_details d WHERE d.profile_key = _key $$;
REVOKE EXECUTE ON FUNCTION public.public_profile_details(text) FROM public;
GRANT EXECUTE ON FUNCTION public.public_profile_details(text) TO anon, authenticated, service_role;
DROP POLICY "Public profile details display" ON public.profile_details;
CREATE POLICY "Owners read profile details" ON public.profile_details FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) AND (SELECT public.can_use_chat_identity(profile_key)));

-- 3. List privacy levels.
CREATE OR REPLACE FUNCTION public.profile_list_privacy(_key text)
 RETURNS TABLE(followers text, following text, sessions text, clubs text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT p.followers, p.following, p.sessions, p.clubs FROM public.profile_privacy p WHERE p.profile_key = _key $$;
REVOKE EXECUTE ON FUNCTION public.profile_list_privacy(text) FROM public;
GRANT EXECUTE ON FUNCTION public.profile_list_privacy(text) TO anon, authenticated, service_role;
DROP POLICY "Anyone reads list privacy" ON public.profile_privacy;
CREATE POLICY "Owners read list privacy" ON public.profile_privacy FOR SELECT TO authenticated
  USING (public.can_use_chat_identity(profile_key));

-- 4. Catalogue visibility.
CREATE OR REPLACE FUNCTION public.public_catalog_states()
 RETURNS TABLE(item_key text, state text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT s.item_key, s.state FROM public.catalog_item_states s $$;
REVOKE EXECUTE ON FUNCTION public.public_catalog_states() FROM public;
GRANT EXECUTE ON FUNCTION public.public_catalog_states() TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.is_catalog_item_hidden(_key text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT EXISTS (SELECT 1 FROM public.catalog_item_states s WHERE s.item_key = _key) $$;
REVOKE EXECUTE ON FUNCTION public.is_catalog_item_hidden(text) FROM public;
GRANT EXECUTE ON FUNCTION public.is_catalog_item_hidden(text) TO anon, authenticated, service_role;
DROP POLICY "Anyone views member clubs" ON public.member_clubs;
CREATE POLICY "Anyone views member clubs" ON public.member_clubs FOR SELECT TO anon, authenticated
  USING (NOT public.is_catalog_item_hidden(id) OR owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::public.app_role));
DROP POLICY "Anyone reads catalogue visibility" ON public.catalog_item_states;
CREATE POLICY "Admins read catalogue visibility" ON public.catalog_item_states FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- 5. Album and product photos are signed by the server only.
DROP POLICY "Read displayed album media" ON storage.objects;
DROP POLICY "Read listed product photos" ON storage.objects;