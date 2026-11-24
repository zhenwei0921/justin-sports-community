ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_author_identity;
DROP POLICY IF EXISTS "Members publish own posts" ON public.posts;
CREATE POLICY "Members publish own posts" ON public.posts FOR INSERT TO authenticated
WITH CHECK (author_id = auth.uid() AND (author_key = '' OR public.can_use_chat_identity(author_key)));
DROP POLICY IF EXISTS "Authors edit own posts" ON public.posts;
CREATE POLICY "Authors edit own posts" ON public.posts FOR UPDATE TO authenticated
USING (author_id = auth.uid())
WITH CHECK (author_id = auth.uid() AND (author_key = '' OR public.can_use_chat_identity(author_key)));