CREATE OR REPLACE FUNCTION public.is_justin_managed_page(page_key text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  SELECT page_key = ANY (ARRAY['mei-chen','sophie-tan','jason-lim','emma-wong','kheow-bin-taekwondo-academy','justin-running-club','justin-badminton-club','justin-fitness-club','justin-cycling-club','justin-badminton-academy','smash-crew-pj','penang-shuttlers','jb-kickers-academy','kl-night-runners','pace-lab-academy','iron-temple','move-academy','hill-chasers','cycle-skills-academy'])
$$;
GRANT EXECUTE ON FUNCTION public.is_justin_managed_page(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.can_use_chat_identity(identity_key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT auth.uid() IS NOT NULL AND (
    identity_key = auth.uid()::text
    OR EXISTS(SELECT 1 FROM public.managed_identities WHERE id=identity_key AND owner_id=auth.uid() AND public.has_role(auth.uid(),'admin'))
    OR (public.is_justin_managed_page(identity_key) AND EXISTS(SELECT 1 FROM public.managed_identities WHERE id='justin-sports' AND owner_id=auth.uid()) AND public.has_role(auth.uid(),'admin'))
  )
$$;