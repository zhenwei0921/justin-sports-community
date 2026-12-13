ALTER TABLE public.managed_identities DROP CONSTRAINT managed_identities_id_check;
ALTER TABLE public.managed_identities ADD CONSTRAINT managed_identities_id_check CHECK (id = ANY (ARRAY['zhen-wei'::text, 'justin-sports'::text, 'lin-yu'::text, 'jia-xin'::text]));
ALTER TABLE public.managed_identity_profiles DROP CONSTRAINT managed_identity_profiles_identity_id_check;
ALTER TABLE public.managed_identity_profiles ADD CONSTRAINT managed_identity_profiles_identity_id_check CHECK (identity_id = ANY (ARRAY['justin-sports'::text, 'lin-yu'::text, 'jia-xin'::text]));

CREATE OR REPLACE FUNCTION public.initialize_member_account()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 INSERT INTO public.profiles(id,name) VALUES(NEW.id, left(coalesce(nullif(NEW.raw_user_meta_data->>'name',''),nullif(NEW.raw_user_meta_data->>'full_name',''),'Member'),100)) ON CONFLICT(id) DO NOTHING;
 INSERT INTO public.member_preferences(user_id) VALUES(NEW.id) ON CONFLICT(user_id) DO NOTHING;
 IF lower(NEW.email)='zhenwei0921@gmail.com' AND NEW.email_confirmed_at IS NOT NULL THEN
  INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT DO NOTHING;
  INSERT INTO public.managed_identities(id,owner_id,name,site_management) VALUES ('zhen-wei',NEW.id,'Zhen Wei',false),('justin-sports',NEW.id,'JustIn Sports',true),('lin-yu',NEW.id,'Lin Yu 林雨',false),('jia-xin',NEW.id,'Jia Xin',false) ON CONFLICT(id) DO UPDATE SET owner_id=EXCLUDED.owner_id;
 END IF;
 RETURN NEW;
END $function$;

ALTER TABLE public.member_preferences ADD COLUMN sport_survey_dismissed boolean NOT NULL DEFAULT false;

ALTER TABLE public.club_settings ADD COLUMN community_logo_path text NOT NULL DEFAULT '';
ALTER TABLE public.club_settings ADD COLUMN community_cover_path text NOT NULL DEFAULT '';
INSERT INTO public.club_settings (club_id, community_logo_path, community_cover_path)
  SELECT id, logo_path, cover_path FROM public.member_clubs
  ON CONFLICT (club_id) DO UPDATE SET community_logo_path = EXCLUDED.community_logo_path, community_cover_path = EXCLUDED.community_cover_path;

CREATE OR REPLACE FUNCTION public.copy_club_brand_to_community()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ BEGIN
  INSERT INTO public.club_settings (club_id, community_logo_path, community_cover_path) VALUES (NEW.id, NEW.logo_path, NEW.cover_path)
  ON CONFLICT (club_id) DO UPDATE SET community_logo_path = EXCLUDED.community_logo_path, community_cover_path = EXCLUDED.community_cover_path;
  RETURN NEW;
END $function$;
CREATE TRIGGER member_clubs_community_brand AFTER INSERT ON public.member_clubs FOR EACH ROW EXECUTE FUNCTION public.copy_club_brand_to_community();

CREATE OR REPLACE FUNCTION public.validate_community_branding()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$ DECLARE owner uuid; BEGIN
  IF NEW.community_logo_path = '' AND NEW.community_cover_path = '' THEN RETURN NEW; END IF;
  SELECT owner_id INTO owner FROM public.member_clubs WHERE id = NEW.club_id;
  IF owner IS NULL
    OR (NEW.community_logo_path <> '' AND NEW.community_logo_path !~ ('^'||owner::text||'/clubs/[0-9a-f-]{36}\.jpg$'))
    OR (NEW.community_cover_path <> '' AND NEW.community_cover_path !~ ('^'||owner::text||'/clubs/[0-9a-f-]{36}\.jpg$'))
  THEN RAISE EXCEPTION 'Invalid community image'; END IF;
  RETURN NEW;
END $function$;
CREATE TRIGGER validate_community_branding BEFORE INSERT OR UPDATE OF community_logo_path, community_cover_path ON public.club_settings FOR EACH ROW EXECUTE FUNCTION public.validate_community_branding();

CREATE OR REPLACE FUNCTION public.is_displayed_page_image(object_name text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
 SELECT object_name<>'' AND (EXISTS(SELECT 1 FROM public.managed_page_profiles WHERE avatar_path=object_name OR cover_path=object_name) OR EXISTS(SELECT 1 FROM public.member_clubs WHERE logo_path=object_name OR cover_path=object_name) OR EXISTS(SELECT 1 FROM public.club_settings WHERE community_logo_path=object_name OR community_cover_path=object_name)); $function$;

CREATE OR REPLACE FUNCTION public.is_club_manager_as(_club text, _key text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.can_use_chat_identity(_key) AND (
    EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid() AND (_key = auth.uid()::text OR _key = _club))
    OR (_key = 'justin-sports' AND public.has_role(auth.uid(), 'admin') AND (
      NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club)
      OR EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_key = 'justin-sports')
    ))
    OR EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND member_key = _key AND user_id = auth.uid() AND status = 'approved' AND role = 'admin')
  )
$function$;

CREATE OR REPLACE FUNCTION public.notify_club_forum_post()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  SELECT m.user_id, m.member_key, NEW.author_key,
    CASE WHEN NEW.announcement THEN 'announcement' ELSE 'forum' END,
    CASE WHEN NEW.announcement THEN NEW.club_id || '|' || NEW.id::text ELSE NEW.club_id END
  FROM public.club_members m
  WHERE m.club_id = NEW.club_id AND m.status = 'approved' AND m.member_key <> NEW.author_key AND NOT m.muted
    AND NOT (NEW.author_key = NEW.club_id AND m.user_id = NEW.user_id);
  RETURN NEW;
END $function$;