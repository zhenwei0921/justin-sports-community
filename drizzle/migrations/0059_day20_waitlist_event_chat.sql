ALTER TABLE public.event_registrations DROP CONSTRAINT event_registrations_status_check;
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_status_check CHECK (status = ANY (ARRAY['going'::text, 'excused'::text, 'waitlist'::text]));
CREATE INDEX IF NOT EXISTS event_registrations_event_status_idx ON public.event_registrations (event_id, status, created_at);

ALTER TABLE public.member_notifications DROP CONSTRAINT member_notifications_kind_check;
ALTER TABLE public.member_notifications ADD CONSTRAINT member_notifications_kind_check CHECK (kind = ANY (ARRAY['message'::text, 'like'::text, 'comment'::text, 'follow'::text, 'post'::text, 'forum'::text, 'join'::text, 'join_request'::text, 'forum_like'::text, 'forum_reply'::text, 'announcement'::text, 'join_approved'::text, 'join_declined'::text, 'enquiry'::text, 'event_ticket'::text, 'event_signup'::text, 'event_promoted'::text]));

ALTER TABLE public.group_chats ADD COLUMN event_id text UNIQUE;

-- Tickets and host notices go out only for confirmed places: at sign-up, or when a waitlisted place is promoted.
CREATE OR REPLACE FUNCTION public.notify_event_registration()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status <> 'going' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NOT (OLD.status = 'waitlist' AND NEW.status = 'going') THEN RETURN NEW; END IF;
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  VALUES (NEW.user_id, NEW.attendee_key, coalesce(nullif(NEW.host_key, ''), NEW.attendee_key), CASE WHEN TG_OP = 'UPDATE' THEN 'event_promoted' ELSE 'event_ticket' END, NEW.event_id);
  IF NEW.host_user IS NOT NULL AND NEW.host_key <> '' AND NEW.host_key <> NEW.attendee_key THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
    VALUES (NEW.host_user, NEW.host_key, NEW.attendee_key, 'event_signup', NEW.event_id);
  END IF;
  RETURN NEW;
END $function$;
DROP TRIGGER event_registration_notify ON public.event_registrations;
CREATE TRIGGER event_registration_notify AFTER INSERT OR UPDATE OF status ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION public.notify_event_registration();

-- Freed places go to the waitlist in sign-up order; one lock per event keeps two releases from promoting the same place twice.
CREATE OR REPLACE FUNCTION public.promote_event_waitlist(_event text, _spots integer)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE taken int; r record; promoted int := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('event:' || _event));
  SELECT coalesce(sum(guests), 0) INTO taken FROM public.event_registrations WHERE event_id = _event AND status = 'going';
  FOR r IN SELECT id, guests FROM public.event_registrations WHERE event_id = _event AND status = 'waitlist' ORDER BY created_at, id LOOP
    EXIT WHEN taken + r.guests > _spots;
    UPDATE public.event_registrations SET status = 'going' WHERE id = r.id;
    taken := taken + r.guests; promoted := promoted + 1;
  END LOOP;
  RETURN promoted;
END $function$;
REVOKE ALL ON FUNCTION public.promote_event_waitlist(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.promote_event_waitlist(text, integer) TO service_role;

-- One chat per event, opened for the people who signed themselves up and hold a confirmed place.
CREATE OR REPLACE FUNCTION public.ensure_event_chat(_event text, _title text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c uuid; host text; owner uuid;
BEGIN
  SELECT id INTO c FROM public.group_chats WHERE event_id = _event;
  IF c IS NOT NULL THEN RETURN c; END IF;
  IF _event LIKE 'hosted-%' THEN
    SELECT e.owner_id, e.host_key INTO owner, host FROM public.hosted_events e WHERE e.id::text = substr(_event, 8);
  ELSE
    host := 'justin-sports';
    SELECT i.owner_id INTO owner FROM public.managed_identities i WHERE i.id = 'justin-sports';
  END IF;
  IF owner IS NULL OR char_length(trim(coalesce(_title, ''))) = 0 THEN RETURN NULL; END IF;
  INSERT INTO public.group_chats (title, created_by_key, created_by_user, event_id) VALUES (left(trim(_title), 80), host, owner, _event)
  ON CONFLICT (event_id) DO NOTHING RETURNING id INTO c;
  IF c IS NULL THEN SELECT id INTO c FROM public.group_chats WHERE event_id = _event; RETURN c; END IF;
  INSERT INTO public.group_chat_members (chat_id, member_key, user_id)
  SELECT c, r.attendee_key, r.user_id FROM public.event_registrations r
  WHERE r.event_id = _event AND r.status = 'going' AND r.custom_fields->>'party' IS NULL AND position('#' in r.attendee_key) = 0
  ON CONFLICT DO NOTHING;
  RETURN c;
END $function$;
REVOKE ALL ON FUNCTION public.ensure_event_chat(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_event_chat(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.sync_event_chat_member()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c uuid; ev text; who text;
BEGIN
  IF TG_OP = 'DELETE' THEN ev := OLD.event_id; who := OLD.attendee_key; ELSE ev := NEW.event_id; who := NEW.attendee_key; END IF;
  SELECT id INTO c FROM public.group_chats WHERE event_id = ev;
  IF c IS NULL THEN RETURN NULL; END IF;
  IF TG_OP <> 'DELETE' AND NEW.status = 'going' AND NEW.custom_fields->>'party' IS NULL AND position('#' in NEW.attendee_key) = 0 THEN
    INSERT INTO public.group_chat_members (chat_id, member_key, user_id) VALUES (c, NEW.attendee_key, NEW.user_id) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.group_chat_members WHERE chat_id = c AND member_key = who AND role <> 'owner';
  END IF;
  RETURN NULL;
END $function$;
CREATE TRIGGER event_registration_chat AFTER INSERT OR UPDATE OF status OR DELETE ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION public.sync_event_chat_member();