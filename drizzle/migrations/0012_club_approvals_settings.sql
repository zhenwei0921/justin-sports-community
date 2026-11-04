CREATE TABLE public.club_settings (
  club_id text PRIMARY KEY CHECK (club_id ~ '^[a-z0-9-]{2,80}$'),
  join_mode text NOT NULL DEFAULT 'open' CHECK (join_mode IN ('open','approval')),
  members_public boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.club_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.club_settings TO authenticated;
GRANT ALL ON public.club_settings TO service_role;
ALTER TABLE public.club_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads club settings" ON public.club_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Managers create club settings" ON public.club_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Managers edit club settings" ON public.club_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.club_members ADD COLUMN status text NOT NULL DEFAULT 'approved' CHECK (status IN ('approved','pending'));
GRANT UPDATE (status) ON public.club_members TO authenticated;

CREATE OR REPLACE FUNCTION public.normalize_club_member()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.joined_at := now();
  NEW.status := CASE WHEN COALESCE((SELECT join_mode FROM public.club_settings WHERE club_id = NEW.club_id),'open') = 'approval' AND NOT public.has_role(auth.uid(),'admin') THEN 'pending' ELSE 'approved' END;
  RETURN NEW;
END $$;
CREATE TRIGGER club_members_normalize BEFORE INSERT ON public.club_members FOR EACH ROW EXECUTE FUNCTION public.normalize_club_member();

CREATE OR REPLACE FUNCTION public.is_club_member(_club text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND user_id = auth.uid() AND status = 'approved')
$$;

CREATE POLICY "Managers see club members" ON public.club_members FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Managers approve members" ON public.club_members FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Managers remove members" ON public.club_members FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));