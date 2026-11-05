CREATE TABLE public.club_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id text NOT NULL CHECK (club_id ~ '^[a-z0-9-]{1,80}$'),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  announcement boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX club_posts_club_idx ON public.club_posts (club_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.club_posts TO authenticated;
GRANT ALL ON public.club_posts TO service_role;
ALTER TABLE public.club_posts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.normalize_club_post() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.id := gen_random_uuid();
  NEW.created_at := now();
  IF NEW.announcement AND NOT public.has_role(auth.uid(), 'admin') THEN NEW.announcement := false; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER normalize_club_post BEFORE INSERT ON public.club_posts FOR EACH ROW EXECUTE FUNCTION public.normalize_club_post();

CREATE POLICY "Members and managers read forum" ON public.club_posts FOR SELECT TO authenticated
  USING (public.is_club_member(club_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Members post to forum" ON public.club_posts FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND (public.is_club_member(club_id) OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Authors and managers delete forum posts" ON public.club_posts FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));