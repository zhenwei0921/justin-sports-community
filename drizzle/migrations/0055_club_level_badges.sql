CREATE TABLE public.club_levels (club_id text PRIMARY KEY, level text NOT NULL CHECK (level IN ('beginner','all','intermediate','advanced')));
GRANT SELECT ON public.club_levels TO anon, authenticated;
GRANT INSERT, UPDATE ON public.club_levels TO authenticated;
GRANT ALL ON public.club_levels TO service_role;
ALTER TABLE public.club_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public club level" ON public.club_levels FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Club manager sets level" ON public.club_levels FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.club_members m WHERE m.club_id = club_levels.club_id AND public.can_use_chat_identity(m.member_key) AND public.is_club_manager_as(m.club_id,m.member_key)));
CREATE POLICY "Club manager updates level" ON public.club_levels FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.club_members m WHERE m.club_id = club_levels.club_id AND public.can_use_chat_identity(m.member_key) AND public.is_club_manager_as(m.club_id,m.member_key))) WITH CHECK (EXISTS (SELECT 1 FROM public.club_members m WHERE m.club_id = club_levels.club_id AND public.can_use_chat_identity(m.member_key) AND public.is_club_manager_as(m.club_id,m.member_key)));