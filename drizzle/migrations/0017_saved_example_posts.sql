CREATE TABLE public.saved_seed_posts (user_id uuid NOT NULL, post_key text NOT NULL, PRIMARY KEY(user_id,post_key));
GRANT SELECT,INSERT,DELETE ON public.saved_seed_posts TO authenticated;
GRANT ALL ON public.saved_seed_posts TO service_role;
ALTER TABLE public.saved_seed_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members manage own example saves" ON public.saved_seed_posts FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());