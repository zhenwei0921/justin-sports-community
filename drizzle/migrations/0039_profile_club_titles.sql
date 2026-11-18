CREATE OR REPLACE FUNCTION public.profile_club_titles(profile_key text)
RETURNS TABLE(club_id text, title text, title_style text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT club_id, title, title_style FROM public.club_members WHERE member_key = profile_key AND status = 'approved' AND title <> '' LIMIT 200
$$;
REVOKE ALL ON FUNCTION public.profile_club_titles(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.profile_club_titles(text) TO anon, authenticated;