CREATE TABLE public.club_post_likes (
  post_id uuid NOT NULL REFERENCES public.club_posts(id) ON DELETE CASCADE,
  club_id text NOT NULL,
  liker_key text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, liker_key)
);
GRANT SELECT, INSERT, DELETE ON public.club_post_likes TO authenticated;
GRANT ALL ON public.club_post_likes TO service_role;
ALTER TABLE public.club_post_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read forum likes" ON public.club_post_likes FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.club_members m WHERE m.club_id = club_post_likes.club_id AND m.user_id = auth.uid() AND m.status = 'approved'));
CREATE POLICY "Members like as own identity" ON public.club_post_likes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(liker_key) AND public.is_club_member_as(club_id, liker_key) AND EXISTS (SELECT 1 FROM public.club_posts p WHERE p.id = post_id AND p.club_id = club_post_likes.club_id));
CREATE POLICY "Members unlike own" ON public.club_post_likes FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.can_use_chat_identity(liker_key));

CREATE TABLE public.club_post_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.club_posts(id) ON DELETE CASCADE,
  club_id text NOT NULL,
  author_key text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX club_post_replies_post_idx ON public.club_post_replies (post_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.club_post_replies TO authenticated;
GRANT ALL ON public.club_post_replies TO service_role;
ALTER TABLE public.club_post_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read forum replies" ON public.club_post_replies FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.club_members m WHERE m.club_id = club_post_replies.club_id AND m.user_id = auth.uid() AND m.status = 'approved'));
CREATE POLICY "Members reply as own identity" ON public.club_post_replies FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(author_key) AND public.is_club_member_as(club_id, author_key) AND EXISTS (SELECT 1 FROM public.club_posts p WHERE p.id = post_id AND p.club_id = club_post_replies.club_id));
CREATE POLICY "Authors or managers remove replies" ON public.club_post_replies FOR DELETE TO authenticated USING ((user_id = auth.uid() AND public.can_use_chat_identity(author_key)) OR EXISTS (SELECT 1 FROM public.club_members m WHERE m.club_id = club_post_replies.club_id AND m.user_id = auth.uid() AND public.is_club_manager_as(club_id, m.member_key)));