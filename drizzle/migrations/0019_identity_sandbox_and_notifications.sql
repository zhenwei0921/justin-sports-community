-- Identity-scoped actor keys: each identity (personal or managed) acts as its own user.
ALTER TABLE public.follows ADD COLUMN follower_key text;
UPDATE public.follows SET follower_key = follower_id::text;
ALTER TABLE public.follows ALTER COLUMN follower_key SET DEFAULT (auth.uid())::text, ALTER COLUMN follower_key SET NOT NULL;
ALTER TABLE public.follows DROP CONSTRAINT follows_pkey, ADD PRIMARY KEY (follower_key, followed_key);

ALTER TABLE public.post_likes ADD COLUMN actor_key text;
UPDATE public.post_likes SET actor_key = user_id::text;
ALTER TABLE public.post_likes ALTER COLUMN actor_key SET DEFAULT (auth.uid())::text, ALTER COLUMN actor_key SET NOT NULL;
ALTER TABLE public.post_likes DROP CONSTRAINT post_likes_pkey, ADD PRIMARY KEY (post_id, actor_key);

ALTER TABLE public.post_saves ADD COLUMN actor_key text;
UPDATE public.post_saves SET actor_key = user_id::text;
ALTER TABLE public.post_saves ALTER COLUMN actor_key SET DEFAULT (auth.uid())::text, ALTER COLUMN actor_key SET NOT NULL;
ALTER TABLE public.post_saves DROP CONSTRAINT post_saves_pkey, ADD PRIMARY KEY (post_id, actor_key);

ALTER TABLE public.saved_seed_posts ADD COLUMN actor_key text;
UPDATE public.saved_seed_posts SET actor_key = user_id::text;
ALTER TABLE public.saved_seed_posts ALTER COLUMN actor_key SET DEFAULT (auth.uid())::text, ALTER COLUMN actor_key SET NOT NULL;
ALTER TABLE public.saved_seed_posts DROP CONSTRAINT saved_seed_posts_pkey, ADD PRIMARY KEY (actor_key, post_key);

ALTER TABLE public.post_comments ADD COLUMN actor_key text;
UPDATE public.post_comments SET actor_key = user_id::text;
ALTER TABLE public.post_comments ALTER COLUMN actor_key SET DEFAULT (auth.uid())::text, ALTER COLUMN actor_key SET NOT NULL;

ALTER TABLE public.club_members ADD COLUMN member_key text;
UPDATE public.club_members SET member_key = user_id::text;
ALTER TABLE public.club_members ALTER COLUMN member_key SET DEFAULT (auth.uid())::text, ALTER COLUMN member_key SET NOT NULL;
ALTER TABLE public.club_members DROP CONSTRAINT club_members_pkey, ADD PRIMARY KEY (club_id, member_key);

ALTER TABLE public.club_messages ADD COLUMN sender_key text;
UPDATE public.club_messages SET sender_key = user_id::text;
ALTER TABLE public.club_messages ALTER COLUMN sender_key SET DEFAULT (auth.uid())::text, ALTER COLUMN sender_key SET NOT NULL;

ALTER TABLE public.club_posts ADD COLUMN author_key text;
UPDATE public.club_posts SET author_key = user_id::text;
ALTER TABLE public.club_posts ALTER COLUMN author_key SET DEFAULT (auth.uid())::text, ALTER COLUMN author_key SET NOT NULL;

-- Example (seed) post likes become real, shared records.
CREATE TABLE public.seed_post_likes (
  post_key text NOT NULL CHECK (char_length(post_key) BETWEEN 1 AND 100),
  author_key text NOT NULL CHECK (char_length(author_key) BETWEEN 1 AND 100),
  actor_key text NOT NULL DEFAULT (auth.uid())::text,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_key, actor_key)
);
GRANT SELECT ON public.seed_post_likes TO anon, authenticated;
GRANT INSERT, DELETE ON public.seed_post_likes TO authenticated;
GRANT ALL ON public.seed_post_likes TO service_role;
ALTER TABLE public.seed_post_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public example like counts" ON public.seed_post_likes FOR SELECT USING (true);
CREATE POLICY "Identities like example posts" ON public.seed_post_likes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(actor_key) AND actor_key <> author_key);
CREATE POLICY "Identities unlike example posts" ON public.seed_post_likes FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Identity-aware club helpers.
CREATE OR REPLACE FUNCTION public.is_club_member_as(_club text, _key text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.club_members WHERE club_id = _club AND member_key = _key AND user_id = auth.uid() AND status = 'approved')
$$;
CREATE OR REPLACE FUNCTION public.is_club_manager_as(_club text, _key text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.can_use_chat_identity(_key) AND (
    EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club AND owner_id = auth.uid() AND _key = auth.uid()::text)
    OR (_key = 'justin-sports' AND NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = _club) AND public.has_role(auth.uid(), 'admin'))
  )
$$;
GRANT EXECUTE ON FUNCTION public.is_club_member_as(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_club_manager_as(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.profile_clubs(profile_key text)
RETURNS TABLE(club_id text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT club_id FROM public.club_members WHERE member_key = profile_key AND status = 'approved' ORDER BY joined_at DESC LIMIT 200
$$;
GRANT EXECUTE ON FUNCTION public.profile_clubs(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.profile_follow_counts(profile_key text)
RETURNS TABLE(followers bigint, following bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (SELECT count(*) FROM public.follows WHERE followed_key = profile_key), (SELECT count(*) FROM public.follows WHERE follower_key = profile_key)
$$;

CREATE OR REPLACE FUNCTION public.add_club_owner_member()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.club_members (club_id, user_id, member_key) VALUES (NEW.id, NEW.owner_id, NEW.owner_id::text) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.normalize_club_member()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.joined_at := now();
  NEW.status := CASE WHEN COALESCE((SELECT join_mode FROM public.club_settings WHERE club_id = NEW.club_id), 'open') = 'approval'
    AND NOT public.is_club_manager_as(NEW.club_id, NEW.member_key)
    AND NOT EXISTS (SELECT 1 FROM public.member_clubs WHERE id = NEW.club_id AND owner_id = NEW.user_id AND NEW.member_key = NEW.user_id::text)
    THEN 'pending' ELSE 'approved' END;
  RETURN NEW;
END $$;

-- Policies: every write must name an identity the signed-in account may use.
DROP POLICY "Members follow" ON public.follows;
CREATE POLICY "Members follow" ON public.follows FOR INSERT WITH CHECK (follower_id = auth.uid() AND public.can_use_chat_identity(follower_key) AND follower_key <> followed_key);
DROP POLICY "Members like posts" ON public.post_likes;
CREATE POLICY "Members like posts" ON public.post_likes FOR INSERT WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(actor_key));
DROP POLICY "Members save posts" ON public.post_saves;
CREATE POLICY "Members save posts" ON public.post_saves FOR INSERT WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(actor_key));
DROP POLICY "Members manage own example saves" ON public.saved_seed_posts;
CREATE POLICY "Members manage own example saves" ON public.saved_seed_posts FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(actor_key));
DROP POLICY "Members comment on posts" ON public.post_comments;
CREATE POLICY "Members comment on posts" ON public.post_comments FOR INSERT WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(actor_key));
DROP POLICY "Members join clubs" ON public.club_members;
CREATE POLICY "Members join clubs" ON public.club_members FOR INSERT WITH CHECK (user_id = auth.uid() AND public.can_use_chat_identity(member_key));
DROP POLICY "Club members post in group chat" ON public.club_messages;
CREATE POLICY "Club members post in group chat" ON public.club_messages FOR INSERT WITH CHECK (user_id = auth.uid() AND public.is_club_member_as(club_id, sender_key));
DROP POLICY "Members post to forum" ON public.club_posts;
CREATE POLICY "Members post to forum" ON public.club_posts FOR INSERT WITH CHECK (user_id = auth.uid() AND (public.is_club_member_as(club_id, author_key) OR public.is_club_manager_as(club_id, author_key)));

-- Notifications: identity keys decide sender and recipient, so one account's identities notify each other.
ALTER TABLE public.member_notifications DROP CONSTRAINT member_notifications_kind_check;
ALTER TABLE public.member_notifications ADD CONSTRAINT member_notifications_kind_check CHECK (kind = ANY (ARRAY['message','like','comment','follow','post','forum','join','join_request']));

CREATE OR REPLACE FUNCTION public.notify_social_action()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner_user uuid; owner_key text; actor text; target text; action text;
BEGIN
  IF TG_TABLE_NAME = 'follows' THEN
    actor := NEW.follower_key; owner_key := NEW.followed_key; target := actor; action := 'follow';
  ELSIF TG_TABLE_NAME = 'seed_post_likes' THEN
    actor := NEW.actor_key; owner_key := NEW.author_key; target := NEW.post_key; action := 'like';
  ELSE
    actor := NEW.actor_key; target := NEW.post_id::text;
    action := CASE WHEN TG_TABLE_NAME = 'post_likes' THEN 'like' ELSE 'comment' END;
    SELECT coalesce(nullif(author_key, ''), author_id::text) INTO owner_key FROM public.posts WHERE id = NEW.post_id;
  END IF;
  SELECT id INTO owner_user FROM public.profiles WHERE id::text = owner_key;
  IF owner_user IS NULL THEN SELECT owner_id INTO owner_user FROM public.managed_identities WHERE id = owner_key; END IF;
  IF owner_user IS NOT NULL AND owner_key IS DISTINCT FROM actor THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id) VALUES (owner_user, owner_key, actor, action, target);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_seed_post_like AFTER INSERT ON public.seed_post_likes FOR EACH ROW EXECUTE FUNCTION public.notify_social_action();

CREATE OR REPLACE FUNCTION public.notify_followers_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE author text := coalesce(nullif(NEW.author_key, ''), NEW.author_id::text);
BEGIN
  IF NOT NEW.archived THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
    SELECT f.follower_id, f.follower_key, author, 'post', NEW.id::text FROM public.follows f WHERE f.followed_key = author AND f.follower_key <> author;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_followers_post AFTER INSERT ON public.posts FOR EACH ROW EXECUTE FUNCTION public.notify_followers_post();

CREATE OR REPLACE FUNCTION public.notify_club_forum_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  SELECT m.user_id, m.member_key, NEW.author_key, 'forum', NEW.club_id FROM public.club_members m
  WHERE m.club_id = NEW.club_id AND m.status = 'approved' AND m.member_key <> NEW.author_key;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_club_forum_post AFTER INSERT ON public.club_posts FOR EACH ROW EXECUTE FUNCTION public.notify_club_forum_post();

CREATE OR REPLACE FUNCTION public.notify_club_join()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner_user uuid; owner_key text;
BEGIN
  SELECT owner_id, owner_id::text INTO owner_user, owner_key FROM public.member_clubs WHERE id = NEW.club_id;
  IF owner_user IS NULL THEN SELECT owner_id, id INTO owner_user, owner_key FROM public.managed_identities WHERE id = 'justin-sports'; END IF;
  IF owner_user IS NOT NULL AND owner_key <> NEW.member_key THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
    VALUES (owner_user, owner_key, NEW.member_key, CASE WHEN NEW.status = 'pending' THEN 'join_request' ELSE 'join' END, NEW.club_id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notify_club_join AFTER INSERT ON public.club_members FOR EACH ROW EXECUTE FUNCTION public.notify_club_join();
