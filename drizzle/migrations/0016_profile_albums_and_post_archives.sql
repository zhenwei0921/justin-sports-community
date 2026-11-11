ALTER TABLE public.posts ADD COLUMN archived boolean NOT NULL DEFAULT false;
DROP POLICY "Public posts are visible to everyone" ON public.posts;
CREATE POLICY "Visible posts" ON public.posts FOR SELECT TO anon, authenticated USING (NOT archived);
CREATE POLICY "Authors read own hidden posts" ON public.posts FOR SELECT TO authenticated USING (author_id = auth.uid());
CREATE OR REPLACE FUNCTION public.is_published_post_media(object_name text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.posts p WHERE NOT p.archived AND (object_name = ANY(p.photos) OR object_name = p.video_path OR object_name = p.audio_path)) $$;
CREATE TABLE public.profile_album_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid NOT NULL, profile_key text NOT NULL, source_key text NOT NULL, path text NOT NULL DEFAULT '', caption text NOT NULL DEFAULT '', hidden boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(profile_key, source_key), CHECK (char_length(source_key) BETWEEN 1 AND 500), CHECK (char_length(caption) <= 200), CHECK (path = '' OR path ~ ('^' || owner_id::text || '/albums/[0-9a-f-]{36}\.jpg$'))
);
GRANT SELECT ON public.profile_album_items TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.profile_album_items TO authenticated;
GRANT ALL ON public.profile_album_items TO service_role;
ALTER TABLE public.profile_album_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Album display rows" ON public.profile_album_items FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY "Owners manage album" ON public.profile_album_items FOR ALL TO authenticated USING (owner_id=auth.uid() AND (profile_key=auth.uid()::text OR (public.has_role(auth.uid(),'admin') AND EXISTS(SELECT 1 FROM public.managed_identities i WHERE i.id=profile_key AND i.owner_id=auth.uid())))) WITH CHECK (owner_id=auth.uid() AND (profile_key=auth.uid()::text OR (public.has_role(auth.uid(),'admin') AND EXISTS(SELECT 1 FROM public.managed_identities i WHERE i.id=profile_key AND i.owner_id=auth.uid()))));
CREATE POLICY "Read displayed album media" ON storage.objects FOR SELECT TO anon,authenticated USING (bucket_id='member-media' AND EXISTS(SELECT 1 FROM public.profile_album_items a WHERE a.path=objects.name AND NOT a.hidden));
CREATE TABLE public.seed_post_overrides (post_key text PRIMARY KEY, owner_id uuid NOT NULL, author_key text NOT NULL, content text, archived boolean NOT NULL DEFAULT false, deleted boolean NOT NULL DEFAULT false, CHECK (content IS NULL OR char_length(content)<=1500));
GRANT SELECT,INSERT,UPDATE,DELETE ON public.seed_post_overrides TO authenticated;
GRANT ALL ON public.seed_post_overrides TO service_role;
ALTER TABLE public.seed_post_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers read overrides" ON public.seed_post_overrides FOR SELECT TO authenticated USING (owner_id=auth.uid() AND public.has_role(auth.uid(),'admin') AND EXISTS(SELECT 1 FROM public.managed_identities i WHERE i.id=author_key AND i.owner_id=auth.uid()));
CREATE POLICY "Managers write overrides" ON public.seed_post_overrides FOR ALL TO authenticated USING (owner_id=auth.uid() AND public.has_role(auth.uid(),'admin') AND EXISTS(SELECT 1 FROM public.managed_identities i WHERE i.id=author_key AND i.owner_id=auth.uid())) WITH CHECK (owner_id=auth.uid() AND public.has_role(auth.uid(),'admin') AND EXISTS(SELECT 1 FROM public.managed_identities i WHERE i.id=author_key AND i.owner_id=auth.uid()));
CREATE FUNCTION public.public_seed_post_states() RETURNS TABLE(post_key text, hidden boolean, content text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT s.post_key, s.archived OR s.deleted, CASE WHEN s.archived OR s.deleted THEN NULL ELSE s.content END FROM public.seed_post_overrides s $$;
REVOKE ALL ON FUNCTION public.public_seed_post_states() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_seed_post_states() TO anon,authenticated,service_role;