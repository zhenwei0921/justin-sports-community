CREATE TABLE public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL,
  attendee_key text NOT NULL,
  user_id uuid NOT NULL,
  host_key text NOT NULL DEFAULT '',
  host_user uuid,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  guests integer NOT NULL DEFAULT 1 CHECK (guests BETWEEN 1 AND 4),
  ticket_code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'going' CHECK (status IN ('going','excused')),
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, attendee_key)
);
CREATE INDEX event_registrations_user_idx ON public.event_registrations (user_id);
CREATE INDEX event_registrations_attendee_idx ON public.event_registrations (attendee_key);
GRANT SELECT ON public.event_registrations TO authenticated;
GRANT ALL ON public.event_registrations TO service_role;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Attendees read their own registrations" ON public.event_registrations FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) AND public.can_use_chat_identity(attendee_key));

CREATE OR REPLACE FUNCTION public.set_event_registration_host() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  NEW.host_user := NULL;
  IF NEW.event_id LIKE 'hosted-%' THEN
    SELECT e.owner_id, e.host_key INTO NEW.host_user, NEW.host_key FROM public.hosted_events e WHERE e.id::text = substr(NEW.event_id, 8);
    IF NEW.host_user IS NULL THEN RAISE EXCEPTION 'Unknown event'; END IF;
  ELSIF NEW.host_key <> '' THEN
    IF public.is_justin_managed_page(NEW.host_key) THEN
      SELECT i.owner_id INTO NEW.host_user FROM public.managed_identities i WHERE i.id = 'justin-sports';
      NEW.host_key := 'justin-sports';
    ELSE
      NEW.host_user := public.identity_owner(NEW.host_key);
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER event_registration_host BEFORE INSERT ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION public.set_event_registration_host();

ALTER TABLE public.member_notifications DROP CONSTRAINT member_notifications_kind_check;
ALTER TABLE public.member_notifications ADD CONSTRAINT member_notifications_kind_check CHECK (kind = ANY (ARRAY['message','like','comment','follow','post','forum','join','join_request','forum_like','forum_reply','announcement','join_approved','join_declined','enquiry','event_ticket','event_signup']));

CREATE OR REPLACE FUNCTION public.notify_event_registration() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  VALUES (NEW.user_id, NEW.attendee_key, coalesce(nullif(NEW.host_key, ''), NEW.attendee_key), 'event_ticket', NEW.event_id);
  IF NEW.host_user IS NOT NULL AND NEW.host_key <> '' AND NEW.host_key <> NEW.attendee_key THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
    VALUES (NEW.host_user, NEW.host_key, NEW.attendee_key, 'event_signup', NEW.event_id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER event_registration_notify AFTER INSERT ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION public.notify_event_registration();
REVOKE EXECUTE ON FUNCTION public.set_event_registration_host() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_event_registration() FROM public, anon, authenticated;