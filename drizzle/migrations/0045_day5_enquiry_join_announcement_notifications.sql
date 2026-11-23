ALTER TABLE public.member_notifications DROP CONSTRAINT member_notifications_kind_check;
ALTER TABLE public.member_notifications ADD CONSTRAINT member_notifications_kind_check CHECK (kind = ANY (ARRAY['message','like','comment','follow','post','forum','join','join_request','forum_like','forum_reply','announcement','join_approved','join_declined','enquiry']));

-- Announcements carry club|post so the notification deep-links to the topic.
CREATE OR REPLACE FUNCTION public.notify_club_forum_post() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  SELECT m.user_id, m.member_key, NEW.author_key,
    CASE WHEN NEW.announcement THEN 'announcement' ELSE 'forum' END,
    CASE WHEN NEW.announcement THEN NEW.club_id || '|' || NEW.id::text ELSE NEW.club_id END
  FROM public.club_members m
  WHERE m.club_id = NEW.club_id AND m.status = 'approved' AND m.member_key <> NEW.author_key;
  RETURN NEW;
END $$;

-- Join requests reach the owner plus every club admin.
CREATE OR REPLACE FUNCTION public.notify_club_join() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner_user uuid; owner_key text;
BEGIN
  SELECT owner_id, coalesce(nullif(owner_key, ''), owner_id::text) INTO owner_user, owner_key FROM public.member_clubs WHERE id = NEW.club_id;
  IF owner_user IS NULL THEN SELECT owner_id, id INTO owner_user, owner_key FROM public.managed_identities WHERE id = 'justin-sports'; END IF;
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  SELECT DISTINCT r.u, r.k, NEW.member_key, CASE WHEN NEW.status = 'pending' THEN 'join_request' ELSE 'join' END, NEW.club_id
  FROM (
    SELECT owner_user AS u, owner_key AS k
    UNION
    SELECT m.user_id, m.member_key FROM public.club_members m
    WHERE m.club_id = NEW.club_id AND m.status = 'approved' AND m.role = 'admin'
  ) r
  WHERE r.u IS NOT NULL AND r.k IS NOT NULL AND r.k <> NEW.member_key;
  RETURN NEW;
END $$;

-- Applicant hears the outcome; a self-cancelled request sends nothing.
CREATE OR REPLACE FUNCTION public.notify_club_review() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'pending' AND NEW.status = 'approved' THEN
      INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
      VALUES (NEW.user_id, NEW.member_key, NEW.club_id, 'join_approved', NEW.club_id);
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.status = 'pending' AND auth.uid() IS DISTINCT FROM OLD.user_id THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
    VALUES (OLD.user_id, OLD.member_key, OLD.club_id, 'join_declined', OLD.club_id);
  END IF;
  RETURN OLD;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_club_review() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_club_review_update AFTER UPDATE OF status ON public.club_members FOR EACH ROW EXECUTE FUNCTION public.notify_club_review();
CREATE TRIGGER notify_club_review_delete AFTER DELETE ON public.club_members FOR EACH ROW EXECUTE FUNCTION public.notify_club_review();

-- Lin Yu AI enquiries to JustIn Sports also alert its owner's personal account.
CREATE OR REPLACE FUNCTION public.notify_team_enquiry() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.direct_threads; boss uuid;
BEGIN
  IF NEW.content NOT LIKE '[Lin Yu AI enquiry]%' THEN RETURN NEW; END IF;
  SELECT * INTO t FROM public.direct_threads WHERE id = NEW.thread_id;
  IF NOT ('justin-sports' IN (t.first_key, t.second_key)) OR NEW.sender_key = 'justin-sports' THEN RETURN NEW; END IF;
  SELECT owner_id INTO boss FROM public.managed_identities WHERE id = 'justin-sports';
  IF boss IS NOT NULL AND boss::text <> NEW.sender_key THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
    VALUES (boss, boss::text, NEW.sender_key, 'enquiry', NEW.thread_id::text);
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_team_enquiry() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_team_enquiry AFTER INSERT ON public.direct_messages FOR EACH ROW EXECUTE FUNCTION public.notify_team_enquiry();