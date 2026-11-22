CREATE TABLE public.profile_privacy (
  profile_key text PRIMARY KEY,
  owner_id uuid NOT NULL,
  followers text NOT NULL DEFAULT 'public' CHECK (followers IN ('public','followers','private')),
  following text NOT NULL DEFAULT 'public' CHECK (following IN ('public','followers','private')),
  sessions text NOT NULL DEFAULT 'public' CHECK (sessions IN ('public','followers','private')),
  clubs text NOT NULL DEFAULT 'public' CHECK (clubs IN ('public','followers','private')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profile_privacy TO anon, authenticated;
GRANT INSERT, UPDATE ON public.profile_privacy TO authenticated;
GRANT ALL ON public.profile_privacy TO service_role;
ALTER TABLE public.profile_privacy ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads list privacy" ON public.profile_privacy FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners create list privacy" ON public.profile_privacy FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND public.can_use_chat_identity(profile_key));
CREATE POLICY "Owners update list privacy" ON public.profile_privacy FOR UPDATE TO authenticated
  USING (public.can_use_chat_identity(profile_key))
  WITH CHECK (owner_id = auth.uid() AND public.can_use_chat_identity(profile_key));

CREATE OR REPLACE FUNCTION public.can_view_profile_list(_profile text, _list text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE setting text;
BEGIN
  SELECT CASE _list WHEN 'followers' THEN p.followers WHEN 'following' THEN p.following WHEN 'sessions' THEN p.sessions WHEN 'clubs' THEN p.clubs END
    INTO setting FROM public.profile_privacy p WHERE p.profile_key = _profile;
  setting := coalesce(setting, 'public');
  IF setting = 'public' THEN RETURN true; END IF;
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  IF public.can_use_chat_identity(_profile) THEN RETURN true; END IF;
  RETURN setting = 'followers' AND EXISTS (SELECT 1 FROM public.follows f WHERE f.followed_key = _profile AND f.follower_id = auth.uid());
END $$;
GRANT EXECUTE ON FUNCTION public.can_view_profile_list(text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.profile_follow_keys(profile_key text, direction text)
RETURNS TABLE(key text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN direction = 'followers' THEN f.follower_key ELSE f.followed_key END
  FROM public.follows f
  WHERE direction IN ('followers','following')
    AND public.can_view_profile_list(profile_key, direction)
    AND ((direction = 'followers' AND f.followed_key = profile_key) OR (direction = 'following' AND f.follower_key = profile_key))
  ORDER BY f.created_at DESC LIMIT 200
$$;
GRANT EXECUTE ON FUNCTION public.profile_follow_keys(text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.profile_clubs(profile_key text)
RETURNS TABLE(club_id text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.club_id FROM public.club_members m
  WHERE m.member_key = profile_key AND m.status = 'approved' AND public.can_view_profile_list(profile_key, 'clubs')
  ORDER BY m.joined_at DESC LIMIT 200
$$;

CREATE OR REPLACE FUNCTION public.profile_club_titles(profile_key text)
RETURNS TABLE(club_id text, title text, title_style text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.club_id, m.title, m.title_style FROM public.club_members m
  WHERE m.member_key = profile_key AND m.status = 'approved' AND m.title <> '' AND public.can_view_profile_list(profile_key, 'clubs')
  LIMIT 200
$$;

DROP POLICY IF EXISTS "Public follow counts" ON public.follows;
CREATE POLICY "Users read own and incoming follows" ON public.follows FOR SELECT TO authenticated
  USING (follower_id = auth.uid() OR public.can_use_chat_identity(followed_key));

ALTER TABLE public.club_settings ADD COLUMN public_browse boolean NOT NULL DEFAULT false;
GRANT INSERT (public_browse), UPDATE (public_browse) ON public.club_settings TO authenticated;

CREATE OR REPLACE FUNCTION public.club_is_browsable(_club text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT s.public_browse FROM public.club_settings s WHERE s.club_id = _club), false)
$$;
GRANT EXECUTE ON FUNCTION public.club_is_browsable(text) TO authenticated;

CREATE POLICY "Signed-in visitors read open club forums" ON public.club_posts FOR SELECT TO authenticated USING (public.club_is_browsable(club_id));
CREATE POLICY "Signed-in visitors read open club replies" ON public.club_post_replies FOR SELECT TO authenticated USING (public.club_is_browsable(club_id));
CREATE POLICY "Signed-in visitors read open club likes" ON public.club_post_likes FOR SELECT TO authenticated USING (public.club_is_browsable(club_id));
CREATE POLICY "Signed-in visitors see open club members" ON public.club_members FOR SELECT TO authenticated USING (status = 'approved' AND public.club_is_browsable(club_id));