ALTER TABLE public.club_members DROP CONSTRAINT IF EXISTS club_members_role_check;
ALTER TABLE public.club_members ADD CONSTRAINT club_members_role_check CHECK (role IN ('member','moderator','admin'));

CREATE OR REPLACE FUNCTION public.is_club_manager_as(_club text, _key text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.can_use_chat_identity(_key) AND (
    EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid() AND _key = auth.uid()::text)
    OR (_key = 'justin-sports' AND public.has_role(auth.uid(), 'admin') AND (
      NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club)
      OR EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_key = 'justin-sports')
    ))
    OR EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND member_key = _key AND user_id = auth.uid() AND status = 'approved' AND role = 'admin')
  )
$function$;

CREATE OR REPLACE FUNCTION public.is_club_manager(_club text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.has_role(auth.uid(),'admin')
    OR EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND user_id = auth.uid() AND status = 'approved' AND role = 'admin')
$function$;