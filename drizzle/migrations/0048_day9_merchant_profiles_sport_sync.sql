ALTER TABLE public.member_clubs ADD COLUMN logo_path text NOT NULL DEFAULT '', ADD COLUMN cover_path text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION public.can_use_chat_identity(identity_key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND (identity_key=auth.uid()::text OR EXISTS(SELECT 1 FROM public.managed_identities WHERE id=identity_key AND owner_id=auth.uid() AND public.has_role(auth.uid(),'admin')) OR (public.is_justin_managed_page(identity_key) AND EXISTS(SELECT 1 FROM public.managed_identities WHERE id='justin-sports' AND owner_id=auth.uid()) AND public.has_role(auth.uid(),'admin')) OR EXISTS(SELECT 1 FROM public.member_clubs WHERE id=identity_key AND owner_id=auth.uid()));
$$;
CREATE OR REPLACE FUNCTION public.identity_owner(identity_key text) RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE result uuid; BEGIN
 SELECT id INTO result FROM public.profiles WHERE id::text=identity_key;
 IF result IS NULL THEN SELECT owner_id INTO result FROM public.managed_identities WHERE id=identity_key AND public.has_role(owner_id,'admin'); END IF;
 IF result IS NULL THEN SELECT owner_id INTO result FROM public.member_clubs WHERE id=identity_key; END IF;
 IF result IS NULL AND public.is_justin_managed_page(identity_key) THEN SELECT owner_id INTO result FROM public.managed_identities WHERE id='justin-sports' AND public.has_role(owner_id,'admin'); END IF;
 RETURN result; END $$;
CREATE OR REPLACE FUNCTION public.is_displayed_page_image(object_name text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT object_name<>'' AND (EXISTS(SELECT 1 FROM public.managed_page_profiles WHERE avatar_path=object_name OR cover_path=object_name) OR EXISTS(SELECT 1 FROM public.member_clubs WHERE logo_path=object_name OR cover_path=object_name)); $$;
CREATE FUNCTION public.validate_club_branding() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF (NEW.logo_path<>'' AND NEW.logo_path !~ ('^'||NEW.owner_id::text||'/clubs/[0-9a-f-]{36}\.jpg$')) OR (NEW.cover_path<>'' AND NEW.cover_path !~ ('^'||NEW.owner_id::text||'/clubs/[0-9a-f-]{36}\.jpg$')) THEN RAISE EXCEPTION 'Invalid club image'; END IF; RETURN NEW; END $$;
CREATE TRIGGER validate_club_branding BEFORE INSERT OR UPDATE OF logo_path,cover_path ON public.member_clubs FOR EACH ROW EXECUTE FUNCTION public.validate_club_branding();
DROP POLICY "Owners create profile details" ON public.profile_details;
CREATE POLICY "Owners create profile details" ON public.profile_details FOR INSERT TO authenticated WITH CHECK(owner_id=(select auth.uid()) AND (select public.can_use_chat_identity(profile_key)));
DROP POLICY "Owners edit profile details" ON public.profile_details;
CREATE POLICY "Owners edit profile details" ON public.profile_details FOR UPDATE TO authenticated USING(owner_id=(select auth.uid()) AND (select public.can_use_chat_identity(profile_key))) WITH CHECK(owner_id=(select auth.uid()) AND (select public.can_use_chat_identity(profile_key)));
DROP POLICY "Owners manage album" ON public.profile_album_items;
CREATE POLICY "Owners manage album" ON public.profile_album_items FOR ALL TO authenticated USING(owner_id=(select auth.uid()) AND (select public.can_use_chat_identity(profile_key))) WITH CHECK(owner_id=(select auth.uid()) AND (select public.can_use_chat_identity(profile_key)));
CREATE FUNCTION public.sync_preferences_sports_details() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF pg_trigger_depth()>1 THEN RETURN NEW; END IF;
 INSERT INTO public.profile_details(profile_key,owner_id,kind,details,updated_at) VALUES(NEW.user_id::text,NEW.user_id,'person',jsonb_build_object('sports',to_jsonb(NEW.sports),'skills',NEW.skills,'availability',NEW.availability,'visible',jsonb_build_array('story','experience','achievements','gear')),now())
 ON CONFLICT(profile_key) DO UPDATE SET details=profile_details.details||jsonb_build_object('sports',to_jsonb(NEW.sports),'skills',NEW.skills,'level','','availability',NEW.availability),updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER sync_preferences_sports_details AFTER INSERT OR UPDATE OF sports,skills,availability ON public.member_preferences FOR EACH ROW EXECUTE FUNCTION public.sync_preferences_sports_details();
CREATE FUNCTION public.sync_details_sports_preferences() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF pg_trigger_depth()>1 OR NEW.profile_key<>NEW.owner_id::text OR NEW.kind<>'person' THEN RETURN NEW; END IF;
 UPDATE public.member_preferences SET sports=ARRAY(SELECT jsonb_array_elements_text(coalesce(NEW.details->'sports','[]'::jsonb))),skills=coalesce(NEW.details->'skills','{}'::jsonb),availability=coalesce(NEW.details->>'availability',''),updated_at=now() WHERE user_id=NEW.owner_id; RETURN NEW; END $$;
CREATE TRIGGER sync_details_sports_preferences AFTER INSERT OR UPDATE OF details ON public.profile_details FOR EACH ROW EXECUTE FUNCTION public.sync_details_sports_preferences();
INSERT INTO public.profile_details(profile_key,owner_id,kind,details,updated_at) SELECT user_id::text,user_id,'person',jsonb_build_object('sports',to_jsonb(sports),'skills',skills,'availability',availability,'visible',jsonb_build_array('story','experience','achievements','gear')),now() FROM public.member_preferences
 ON CONFLICT(profile_key) DO UPDATE SET details=profile_details.details||jsonb_build_object('sports',EXCLUDED.details->'sports','skills',EXCLUDED.details->'skills','level','','availability',EXCLUDED.details->'availability');