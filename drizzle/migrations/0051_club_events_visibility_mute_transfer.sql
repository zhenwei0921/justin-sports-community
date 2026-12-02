ALTER TABLE public.hosted_events ADD COLUMN club_id text, ADD COLUMN members_only boolean NOT NULL DEFAULT false;
ALTER TABLE public.hosted_events ADD CONSTRAINT hosted_events_club_id_check CHECK (club_id IS NULL OR club_id ~ '^[a-z0-9-]{2,80}$');
ALTER TABLE public.hosted_events ADD CONSTRAINT hosted_events_members_only_check CHECK (NOT members_only OR club_id IS NOT NULL);
CREATE INDEX hosted_events_club_idx ON public.hosted_events (club_id) WHERE club_id IS NOT NULL;
ALTER TABLE public.club_settings ADD COLUMN members_can_host boolean NOT NULL DEFAULT false;
ALTER TABLE public.club_members ADD COLUMN muted boolean NOT NULL DEFAULT false;

-- Club event managers: the club owner, its admins, and platform admins only for platform-run clubs.
CREATE OR REPLACE FUNCTION public.can_manage_club_events(_club text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT _club IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND user_id = auth.uid() AND status = 'approved' AND role = 'admin')
    OR (public.has_role(auth.uid(), 'admin') AND (
      NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club)
      OR EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_key = 'justin-sports')))
  )
$$;
CREATE OR REPLACE FUNCTION public.can_host_club_event(_club text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT _club IS NULL OR public.can_manage_club_events(_club)
    OR (public.is_club_member(_club) AND EXISTS (SELECT 1 FROM public.club_settings s WHERE s.club_id = _club AND s.members_can_host))
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_club_events(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.can_host_club_event(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_club_events(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_host_club_event(text) TO authenticated, service_role;

DROP POLICY "Hosted events are public" ON public.hosted_events;
CREATE POLICY "Guests see open events" ON public.hosted_events FOR SELECT TO anon USING (NOT members_only);
CREATE POLICY "Members see open and club-only events" ON public.hosted_events FOR SELECT TO authenticated
  USING (NOT members_only OR owner_id = (SELECT auth.uid()) OR public.is_club_member(club_id) OR public.can_manage_club_events(club_id));
DROP POLICY "Owners publish as their identity" ON public.hosted_events;
CREATE POLICY "Owners publish as their identity" ON public.hosted_events FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()) AND public.can_use_chat_identity(host_key) AND public.can_host_club_event(club_id));
DROP POLICY "Hosts update own events" ON public.hosted_events;
CREATE POLICY "Hosts and club managers update events" ON public.hosted_events FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR public.can_manage_club_events(club_id))
  WITH CHECK ((owner_id = (SELECT auth.uid()) AND public.can_host_club_event(club_id)) OR public.can_manage_club_events(club_id));
DROP POLICY "Owners remove their events" ON public.hosted_events;
CREATE POLICY "Hosts and club managers remove events" ON public.hosted_events FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR public.can_manage_club_events(club_id));

-- Mute: a member silences one community for the identity they joined with.
CREATE OR REPLACE FUNCTION public.set_club_mute(_club text, identity_key text, _muted boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.can_use_chat_identity(identity_key) THEN RAISE EXCEPTION 'Identity unavailable'; END IF;
  UPDATE public.club_members SET muted = _muted WHERE club_id = _club AND member_key = identity_key AND user_id = auth.uid();
END $$;
REVOKE EXECUTE ON FUNCTION public.set_club_mute(text, text, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_club_mute(text, text, boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.notify_club_forum_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  SELECT m.user_id, m.member_key, NEW.author_key,
    CASE WHEN NEW.announcement THEN 'announcement' ELSE 'forum' END,
    CASE WHEN NEW.announcement THEN NEW.club_id || '|' || NEW.id::text ELSE NEW.club_id END
  FROM public.club_members m
  WHERE m.club_id = NEW.club_id AND m.status = 'approved' AND m.member_key <> NEW.author_key AND NOT m.muted;
  RETURN NEW;
END $$;

-- Ownership transfer: owner_id stays pinned on ordinary edits and moves only inside transfer_club_ownership.
CREATE OR REPLACE FUNCTION public.normalize_member_club()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN NEW.created_at := now();
  ELSE
    NEW.created_at := OLD.created_at; NEW.id := OLD.id;
    IF coalesce(current_setting('app.club_transfer', true), '') <> 'on' THEN NEW.owner_id := OLD.owner_id; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.transfer_club_ownership(_club text, identity_key text, _new_key text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE new_owner uuid;
BEGIN
  IF identity_key <> auth.uid()::text OR NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid() AND coalesce(owner_key, owner_id::text) = identity_key) THEN
    RAISE EXCEPTION 'Only the club owner can transfer ownership';
  END IF;
  SELECT user_id INTO new_owner FROM public.club_members WHERE club_id = _club AND member_key = _new_key AND status = 'approved' AND member_key = user_id::text;
  IF new_owner IS NULL OR new_owner = auth.uid() THEN RAISE EXCEPTION 'Choose an approved member of this club'; END IF;
  PERFORM set_config('app.club_transfer', 'on', true);
  UPDATE public.member_clubs SET owner_id = new_owner, owner_key = _new_key WHERE id = _club;
  PERFORM set_config('app.club_transfer', 'off', true);
  UPDATE public.club_members SET role = 'admin' WHERE club_id = _club AND member_key = identity_key;
END $$;
REVOKE EXECUTE ON FUNCTION public.transfer_club_ownership(text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.transfer_club_ownership(text, text, text) TO authenticated, service_role;