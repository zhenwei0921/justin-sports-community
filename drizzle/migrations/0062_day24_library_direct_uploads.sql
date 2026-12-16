ALTER TABLE public.club_posts ADD COLUMN library_only boolean NOT NULL DEFAULT false;
ALTER TABLE public.club_posts ADD COLUMN event_id text;
ALTER TABLE public.club_posts ADD CONSTRAINT club_posts_event_id_len CHECK (event_id IS NULL OR char_length(event_id) BETWEEN 1 AND 120);

CREATE OR REPLACE FUNCTION public.notify_club_forum_post()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.library_only THEN RETURN NEW; END IF;
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  SELECT m.user_id, m.member_key, NEW.author_key,
    CASE WHEN NEW.announcement THEN 'announcement' ELSE 'forum' END,
    CASE WHEN NEW.announcement THEN NEW.club_id || '|' || NEW.id::text ELSE NEW.club_id END
  FROM public.club_members m
  WHERE m.club_id = NEW.club_id AND m.status = 'approved' AND m.member_key <> NEW.author_key AND NOT m.muted
    AND NOT (NEW.author_key = NEW.club_id AND m.user_id = NEW.user_id);
  RETURN NEW;
END $function$;