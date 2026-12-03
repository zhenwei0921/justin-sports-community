CREATE TABLE public.club_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id text NOT NULL CHECK (club_id ~ '^[a-z0-9-]{2,80}$'),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
  position integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX club_channels_club_name ON public.club_channels (club_id, lower(btrim(name)));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_channels TO authenticated;
GRANT ALL ON public.club_channels TO service_role;
ALTER TABLE public.club_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members and managers read club channels" ON public.club_channels FOR SELECT TO authenticated USING (public.is_club_member(club_id) OR public.is_club_manager(club_id));
CREATE POLICY "Managers add club channels" ON public.club_channels FOR INSERT TO authenticated WITH CHECK (public.is_club_manager(club_id));
CREATE POLICY "Managers rename club channels" ON public.club_channels FOR UPDATE TO authenticated USING (public.is_club_manager(club_id)) WITH CHECK (public.is_club_manager(club_id));
CREATE POLICY "Managers delete club channels" ON public.club_channels FOR DELETE TO authenticated USING (public.is_club_manager(club_id));

CREATE OR REPLACE FUNCTION public.limit_club_channels() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.name := btrim(NEW.name);
  IF TG_OP = 'INSERT' THEN
    IF (SELECT count(*) FROM public.club_channels WHERE club_id = NEW.club_id) >= 12 THEN RAISE EXCEPTION 'Channel limit reached'; END IF;
  ELSE
    NEW.club_id := OLD.club_id; NEW.id := OLD.id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER club_channels_limit BEFORE INSERT OR UPDATE ON public.club_channels FOR EACH ROW EXECUTE FUNCTION public.limit_club_channels();

CREATE TABLE public.club_channel_seeds (club_id text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.club_channel_seeds TO service_role;
ALTER TABLE public.club_channel_seeds ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.ensure_club_channels(_club text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_club_member(_club) OR public.is_club_manager(_club)) THEN RETURN; END IF;
  INSERT INTO public.club_channel_seeds(club_id) VALUES (_club) ON CONFLICT DO NOTHING;
  IF FOUND THEN
    INSERT INTO public.club_channels(club_id, name, position) VALUES (_club, 'Games & Events', 1), (_club, 'Gear & Market', 2);
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.ensure_club_channels(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_club_channels(text) TO authenticated, service_role;

ALTER TABLE public.club_messages ADD COLUMN channel_id uuid REFERENCES public.club_channels(id) ON DELETE CASCADE;
CREATE INDEX club_messages_channel_created ON public.club_messages (club_id, channel_id, created_at DESC);
GRANT INSERT (channel_id) ON public.club_messages TO authenticated;
DROP POLICY "Club members post in group chat" ON public.club_messages;
CREATE POLICY "Club members post in group chat" ON public.club_messages FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND public.is_club_member_as(club_id, sender_key)
    AND (channel_id IS NULL OR EXISTS (SELECT 1 FROM public.club_channels c WHERE c.id = channel_id AND c.club_id = club_messages.club_id)));

ALTER TABLE public.club_chat_reads ADD COLUMN channel text NOT NULL DEFAULT '';
ALTER TABLE public.club_chat_reads DROP CONSTRAINT club_chat_reads_pkey, ADD PRIMARY KEY (club_id, member_key, channel);

DROP FUNCTION public.mark_club_chat_read(text, text);
CREATE FUNCTION public.mark_club_chat_read(_club text, identity_key text, _channel text DEFAULT '') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.can_use_chat_identity(identity_key) THEN RAISE EXCEPTION 'Identity unavailable'; END IF;
  IF NOT public.is_club_member_as(_club, identity_key) THEN RETURN; END IF;
  IF _channel <> '' AND NOT EXISTS (SELECT 1 FROM public.club_channels WHERE club_id = _club AND id::text = _channel) THEN RETURN; END IF;
  INSERT INTO public.club_chat_reads(club_id, member_key, channel, user_id, last_read_at) VALUES (_club, identity_key, _channel, auth.uid(), now())
  ON CONFLICT (club_id, member_key, channel) DO UPDATE SET last_read_at = now(), user_id = auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.mark_club_chat_read(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_club_chat_read(text, text, text) TO authenticated;