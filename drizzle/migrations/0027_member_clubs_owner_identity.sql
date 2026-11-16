ALTER TABLE public.member_clubs ADD COLUMN owner_key text;
UPDATE public.member_clubs SET owner_key = owner_id::text WHERE owner_key IS NULL;
ALTER TABLE public.member_clubs ALTER COLUMN owner_key SET DEFAULT (auth.uid())::text;
DROP POLICY IF EXISTS "Members create own clubs" ON public.member_clubs;
CREATE POLICY "Members create own clubs" ON public.member_clubs FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid() AND owner_key IS NOT NULL AND public.can_use_chat_identity(owner_key));

CREATE OR REPLACE FUNCTION public.is_justin_managed_page(page_key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT page_key = ANY (ARRAY['mei-chen','sophie-tan','jason-lim','emma-wong','kheow-bin-taekwondo-academy','justin-running-club','justin-badminton-club','justin-fitness-club','justin-cycling-club','justin-badminton-academy','smash-crew-pj','penang-shuttlers','jb-kickers-academy','kl-night-runners','pace-lab-academy','iron-temple','move-academy','hill-chasers','cycle-skills-academy'])
    OR EXISTS (SELECT 1 FROM public.member_clubs WHERE id = page_key AND owner_key = 'justin-sports')
$$;