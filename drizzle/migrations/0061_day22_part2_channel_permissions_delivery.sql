ALTER TABLE public.club_settings ADD COLUMN channels_disabled boolean NOT NULL DEFAULT false, ADD COLUMN members_can_create_channels boolean NOT NULL DEFAULT false;
ALTER TABLE public.club_channels ADD COLUMN private boolean NOT NULL DEFAULT false, ADD COLUMN created_by_key text NOT NULL DEFAULT '', ADD COLUMN created_by_user uuid;
ALTER TABLE public.direct_messages ADD COLUMN delivered_at timestamptz;
ALTER TABLE public.direct_messages DISABLE TRIGGER USER;
UPDATE public.direct_messages SET delivered_at = coalesce(read_at, created_at) WHERE delivered_at IS NULL;
ALTER TABLE public.direct_messages ENABLE TRIGGER USER;
CREATE INDEX direct_messages_undelivered_idx ON public.direct_messages (thread_id) WHERE delivered_at IS NULL;

CREATE TABLE public.club_channel_members (
  channel_id uuid NOT NULL REFERENCES public.club_channels(id) ON DELETE CASCADE,
  member_key text NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin','moderator','member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_id, member_key)
);
CREATE INDEX club_channel_members_user_idx ON public.club_channel_members (user_id, channel_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_channel_members TO authenticated;
GRANT ALL ON public.club_channel_members TO service_role;
ALTER TABLE public.club_channel_members ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.is_channel_member(_channel uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_channel_members WHERE channel_id = _channel AND user_id = auth.uid())
$$;
CREATE FUNCTION public.club_channel_role(_channel uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT CASE WHEN public.is_club_manager(c.club_id) OR c.created_by_user = auth.uid() THEN 'admin'
    ELSE coalesce((SELECT m.role FROM public.club_channel_members m WHERE m.channel_id = c.id AND m.user_id = auth.uid() ORDER BY (m.role = 'admin') DESC, (m.role = 'moderator') DESC LIMIT 1), '') END
    FROM public.club_channels c WHERE c.id = _channel), '')
$$;
CREATE FUNCTION public.can_read_club_channel(_channel uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_channels c WHERE c.id = _channel AND (public.is_club_manager(c.club_id)
    OR (public.is_club_member(c.club_id) AND (NOT c.private OR c.created_by_user = auth.uid() OR public.is_channel_member(c.id)))))
$$;
CREATE FUNCTION public.can_post_club_channel(_club text, _channel uuid, _key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_channels c WHERE c.id = _channel AND c.club_id = _club
    AND NOT EXISTS (SELECT 1 FROM public.club_settings s WHERE s.club_id = _club AND s.channels_disabled)
    AND (NOT c.private OR public.is_club_manager_as(_club, _key) OR (c.created_by_key = _key AND c.created_by_user = auth.uid())
      OR EXISTS (SELECT 1 FROM public.club_channel_members m WHERE m.channel_id = c.id AND m.member_key = _key AND m.user_id = auth.uid())))
$$;
CREATE FUNCTION public.valid_channel_invite(_channel uuid, _key text, _user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_channels c JOIN public.club_members cm ON cm.club_id = c.club_id
    WHERE c.id = _channel AND cm.member_key = _key AND cm.user_id = _user AND cm.status = 'approved')
$$;
CREATE FUNCTION public.mark_direct_messages_delivered() RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.direct_messages m SET delivered_at = clock_timestamp() FROM public.direct_threads t
  WHERE t.id = m.thread_id AND m.delivered_at IS NULL AND auth.uid() IN (t.first_user, t.second_user)
    AND (m.sender_user <> auth.uid() OR t.first_user = t.second_user)
$$;
REVOKE EXECUTE ON FUNCTION public.is_channel_member(uuid), public.club_channel_role(uuid), public.can_read_club_channel(uuid), public.can_post_club_channel(text, uuid, text), public.valid_channel_invite(uuid, text, uuid), public.mark_direct_messages_delivered() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_channel_member(uuid), public.club_channel_role(uuid), public.can_read_club_channel(uuid), public.can_post_club_channel(text, uuid, text), public.valid_channel_invite(uuid, text, uuid), public.mark_direct_messages_delivered() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.limit_club_channels() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  NEW.name := btrim(NEW.name);
  IF TG_OP = 'INSERT' THEN
    IF (SELECT count(*) FROM public.club_channels WHERE club_id = NEW.club_id) >= 12 THEN RAISE EXCEPTION 'Channel limit reached'; END IF;
  ELSE
    NEW.club_id := OLD.club_id; NEW.id := OLD.id;
    IF (NEW.created_by_user IS DISTINCT FROM OLD.created_by_user OR NEW.created_by_key IS DISTINCT FROM OLD.created_by_key)
      AND NOT public.valid_channel_invite(NEW.id, NEW.created_by_key, NEW.created_by_user) THEN RAISE EXCEPTION 'New channel owner must be a club member'; END IF;
  END IF;
  RETURN NEW;
END $function$;

DROP POLICY "Members and managers read club channels" ON public.club_channels;
CREATE POLICY "Members read permitted club channels" ON public.club_channels FOR SELECT TO authenticated
  USING (public.is_club_manager(club_id) OR (public.is_club_member(club_id) AND (NOT private OR created_by_user = (SELECT auth.uid()) OR public.is_channel_member(id))));
DROP POLICY "Managers add club channels" ON public.club_channels;
CREATE POLICY "Managers and permitted members add club channels" ON public.club_channels FOR INSERT TO authenticated
  WITH CHECK (created_by_user = (SELECT auth.uid()) AND public.can_use_chat_identity(created_by_key) AND (public.is_club_manager(club_id)
    OR (public.is_club_member(club_id) AND EXISTS (SELECT 1 FROM public.club_settings s WHERE s.club_id = club_channels.club_id AND s.members_can_create_channels AND NOT s.channels_disabled))));
DROP POLICY "Managers rename club channels" ON public.club_channels;
CREATE POLICY "Channel admins edit club channels" ON public.club_channels FOR UPDATE TO authenticated
  USING (public.club_channel_role(id) = 'admin') WITH CHECK (public.club_channel_role(id) = 'admin');
DROP POLICY "Managers delete club channels" ON public.club_channels;
CREATE POLICY "Channel admins delete club channels" ON public.club_channels FOR DELETE TO authenticated USING (public.club_channel_role(id) = 'admin');

DROP POLICY "Club members read group chat" ON public.club_messages;
CREATE POLICY "Club members read group chat" ON public.club_messages FOR SELECT TO authenticated
  USING (public.is_club_member(club_id) AND (channel_id IS NULL OR public.can_read_club_channel(channel_id)));
DROP POLICY "Club members post in group chat" ON public.club_messages;
CREATE POLICY "Club members post in group chat" ON public.club_messages FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.is_club_member_as(club_id, sender_key) AND (channel_id IS NULL OR public.can_post_club_channel(club_id, channel_id, sender_key)));

CREATE POLICY "Permitted members read channel members" ON public.club_channel_members FOR SELECT TO authenticated USING (public.can_read_club_channel(channel_id));
CREATE POLICY "Channel staff invite members" ON public.club_channel_members FOR INSERT TO authenticated
  WITH CHECK (public.club_channel_role(channel_id) IN ('admin','moderator') AND (role = 'member' OR public.club_channel_role(channel_id) = 'admin') AND public.valid_channel_invite(channel_id, member_key, user_id));
CREATE POLICY "Channel admins change member roles" ON public.club_channel_members FOR UPDATE TO authenticated
  USING (public.club_channel_role(channel_id) = 'admin') WITH CHECK (public.club_channel_role(channel_id) = 'admin' AND public.valid_channel_invite(channel_id, member_key, user_id));
CREATE POLICY "Channel staff remove members or members leave" ON public.club_channel_members FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.club_channel_role(channel_id) = 'admin' OR (role = 'member' AND public.club_channel_role(channel_id) = 'moderator'));