CREATE TABLE public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  sport text not null default '',
  category text not null default 'Lifestyle',
  region text not null default '',
  content text not null default '',
  photos text[] not null default '{}',
  tags jsonb not null default '[]',
  created_at timestamptz not null default now()
);
GRANT SELECT ON public.posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.posts TO authenticated;
GRANT ALL ON public.posts TO service_role;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public posts are visible to everyone" ON public.posts FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members publish own posts" ON public.posts FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
CREATE POLICY "Authors edit own posts" ON public.posts FOR UPDATE TO authenticated USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
CREATE POLICY "Authors delete own posts" ON public.posts FOR DELETE TO authenticated USING (author_id = auth.uid());

CREATE TABLE public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
GRANT SELECT ON public.post_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.post_likes TO authenticated;
GRANT ALL ON public.post_likes TO service_role;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public like counts" ON public.post_likes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members like posts" ON public.post_likes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Members unlike posts" ON public.post_likes FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.post_saves (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
GRANT SELECT ON public.post_saves TO anon;
GRANT SELECT, INSERT, DELETE ON public.post_saves TO authenticated;
GRANT ALL ON public.post_saves TO service_role;
ALTER TABLE public.post_saves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public save counts" ON public.post_saves FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members save posts" ON public.post_saves FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Members unsave posts" ON public.post_saves FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);
GRANT SELECT ON public.post_comments TO anon;
GRANT SELECT, INSERT, DELETE ON public.post_comments TO authenticated;
GRANT ALL ON public.post_comments TO service_role;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public comments are visible to everyone" ON public.post_comments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members comment on posts" ON public.post_comments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Members delete own comments" ON public.post_comments FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_key text not null,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_key)
);
GRANT SELECT ON public.follows TO anon;
GRANT SELECT, INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public follow counts" ON public.follows FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members follow" ON public.follows FOR INSERT TO authenticated WITH CHECK (follower_id = auth.uid());
CREATE POLICY "Members unfollow" ON public.follows FOR DELETE TO authenticated USING (follower_id = auth.uid());

CREATE FUNCTION public.is_published_post_media(object_name text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS (SELECT 1 FROM public.posts p WHERE object_name = ANY(p.photos)) $$;
REVOKE ALL ON FUNCTION public.is_published_post_media(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_published_post_media(text) TO anon, authenticated, service_role;
CREATE POLICY "Read published post media" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id='member-media' AND public.is_published_post_media(storage.objects.name));