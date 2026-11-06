CREATE TABLE public.member_clubs (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{2,80}$'),
  owner_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  kind text NOT NULL CHECK (kind IN ('club','academy')),
  sport text NOT NULL CHECK (sport ~ '^[a-z0-9-]{2,40}$'),
  region text NOT NULL CHECK (char_length(region) BETWEEN 2 AND 60),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 600),
  address text NOT NULL DEFAULT '' CHECK (char_length(address) <= 160),
  hours text NOT NULL DEFAULT '' CHECK (char_length(hours) <= 120),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.member_clubs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_clubs TO authenticated;
GRANT ALL ON public.member_clubs TO service_role;
ALTER TABLE public.member_clubs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone views member clubs" ON public.member_clubs FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members create own clubs" ON public.member_clubs FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners edit clubs" ON public.member_clubs FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners delete clubs" ON public.member_clubs FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE OR REPLACE FUNCTION public.normalize_member_club() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; NEW.owner_id := OLD.owner_id; NEW.id := OLD.id; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER member_clubs_normalize BEFORE INSERT OR UPDATE ON public.member_clubs FOR EACH ROW EXECUTE FUNCTION public.normalize_member_club();

CREATE OR REPLACE FUNCTION public.is_club_manager(_club text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.is_club_manager(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_club_manager(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.normalize_club_member()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.joined_at := now();
  NEW.status := CASE WHEN COALESCE((SELECT join_mode FROM public.club_settings WHERE club_id = NEW.club_id),'open') = 'approval' AND NOT public.is_club_manager(NEW.club_id) THEN 'pending' ELSE 'approved' END;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.add_club_owner_member() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.club_members (club_id, user_id) VALUES (NEW.id, NEW.owner_id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER member_clubs_owner_member AFTER INSERT ON public.member_clubs FOR EACH ROW EXECUTE FUNCTION public.add_club_owner_member();

CREATE POLICY "Owners create club settings" ON public.club_settings FOR INSERT TO authenticated WITH CHECK (public.is_club_manager(club_id));
CREATE POLICY "Owners edit club settings" ON public.club_settings FOR UPDATE TO authenticated USING (public.is_club_manager(club_id)) WITH CHECK (public.is_club_manager(club_id));
CREATE POLICY "Owners see club members" ON public.club_members FOR SELECT TO authenticated USING (public.is_club_manager(club_id));
CREATE POLICY "Owners approve members" ON public.club_members FOR UPDATE TO authenticated USING (public.is_club_manager(club_id)) WITH CHECK (public.is_club_manager(club_id));
CREATE POLICY "Owners remove members" ON public.club_members FOR DELETE TO authenticated USING (public.is_club_manager(club_id));

CREATE OR REPLACE FUNCTION public.normalize_club_post() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.id := gen_random_uuid(); NEW.created_at := now();
  IF NEW.announcement AND NOT public.is_club_manager(NEW.club_id) THEN NEW.announcement := false; END IF;
  RETURN NEW;
END $$;
CREATE POLICY "Owners read club forum" ON public.club_posts FOR SELECT TO authenticated USING (public.is_club_manager(club_id));
CREATE POLICY "Owners moderate club forum" ON public.club_posts FOR DELETE TO authenticated USING (public.is_club_manager(club_id));