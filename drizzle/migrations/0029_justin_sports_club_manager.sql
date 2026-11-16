CREATE OR REPLACE FUNCTION public.is_club_manager_as(_club text, _key text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.can_use_chat_identity(_key) AND (
    EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid() AND _key = auth.uid()::text)
    OR (_key = 'justin-sports' AND public.has_role(auth.uid(), 'admin') AND (
      NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club)
      OR EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_key = 'justin-sports')
    ))
  )
$function$;

CREATE OR REPLACE FUNCTION public.is_club_member_as(_club text, _key text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND member_key = _key AND user_id = auth.uid() AND status = 'approved')
    OR public.is_club_manager_as(_club, _key)
$function$;