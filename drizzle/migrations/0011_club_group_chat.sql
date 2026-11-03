CREATE TABLE public.club_members (
  club_id text NOT NULL CHECK (club_id ~ '^[a-z0-9-]{2,80}$'),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.club_members TO authenticated;
GRANT ALL ON public.club_members TO service_role;
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_club_member(_club text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND user_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.is_club_member(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_club_member(text) TO authenticated;

CREATE POLICY "Members see fellow club members" ON public.club_members FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_club_member(club_id));
CREATE POLICY "Members join clubs" ON public.club_members FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Members leave clubs" ON public.club_members FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.club_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX club_messages_club_created ON public.club_messages (club_id, created_at DESC);
GRANT SELECT ON public.club_messages TO authenticated;
GRANT INSERT (club_id, user_id, content) ON public.club_messages TO authenticated;
GRANT ALL ON public.club_messages TO service_role;
ALTER TABLE public.club_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.normalize_club_message()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.id := gen_random_uuid();
  NEW.created_at := clock_timestamp();
  RETURN NEW;
END $$;
CREATE TRIGGER club_messages_normalize BEFORE INSERT ON public.club_messages FOR EACH ROW EXECUTE FUNCTION public.normalize_club_message();

CREATE POLICY "Club members read group chat" ON public.club_messages FOR SELECT TO authenticated USING (public.is_club_member(club_id));
CREATE POLICY "Club members post in group chat" ON public.club_messages FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));