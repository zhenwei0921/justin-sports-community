ALTER TABLE public.member_notifications DROP CONSTRAINT member_notifications_kind_check;
ALTER TABLE public.member_notifications ADD CONSTRAINT member_notifications_kind_check CHECK (kind = ANY (ARRAY['message','like','comment','follow','post','forum','join','join_request','forum_like','forum_reply']));

CREATE OR REPLACE FUNCTION public.notify_forum_interaction()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor text; owner_key text; owner_user uuid; action text;
BEGIN
  IF TG_TABLE_NAME = 'club_post_likes' THEN actor := NEW.liker_key; action := 'forum_like';
  ELSE actor := NEW.author_key; action := 'forum_reply'; END IF;
  SELECT author_key, user_id INTO owner_key, owner_user FROM public.club_posts WHERE id = NEW.post_id;
  IF owner_key IS NOT NULL AND owner_key IS DISTINCT FROM actor THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
    VALUES (owner_user, owner_key, actor, action, NEW.club_id);
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_forum_interaction() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_forum_like AFTER INSERT ON public.club_post_likes FOR EACH ROW EXECUTE FUNCTION public.notify_forum_interaction();
CREATE TRIGGER notify_forum_reply AFTER INSERT ON public.club_post_replies FOR EACH ROW EXECUTE FUNCTION public.notify_forum_interaction();

ALTER TABLE public.club_members ADD COLUMN role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','moderator'));

CREATE OR REPLACE FUNCTION public.is_club_moderator_as(_club text, _key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_club_manager_as(_club, _key) OR EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND member_key = _key AND status = 'approved' AND role = 'moderator')
$$;
REVOKE ALL ON FUNCTION public.is_club_moderator_as(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_club_moderator_as(text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_club_moderator(_club text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND user_id = auth.uid() AND status = 'approved' AND role = 'moderator')
$$;
REVOKE ALL ON FUNCTION public.is_club_moderator(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_club_moderator(text) TO authenticated, service_role;

CREATE POLICY "Moderators moderate club forum" ON public.club_posts FOR DELETE TO authenticated USING (public.is_club_moderator(club_id));
CREATE POLICY "Moderators remove forum replies" ON public.club_post_replies FOR DELETE TO authenticated USING (public.is_club_moderator(club_id));