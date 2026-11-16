CREATE OR REPLACE FUNCTION public.identity_owner(identity_key text) RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result uuid;
BEGIN
  SELECT id INTO result FROM public.profiles WHERE id::text = identity_key;
  IF result IS NULL THEN SELECT owner_id INTO result FROM public.managed_identities WHERE id = identity_key AND public.has_role(owner_id,'admin'); END IF;
  IF result IS NULL AND public.is_justin_managed_page(identity_key) THEN
    SELECT owner_id INTO result FROM public.managed_identities WHERE id = 'justin-sports' AND public.has_role(owner_id,'admin');
  END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.identity_owner(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.identity_owner(text) TO service_role;

CREATE OR REPLACE FUNCTION public.open_direct_thread(sender text,recipient text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE sender_owner uuid; recipient_owner uuid; result uuid; BEGIN
 IF NOT public.can_use_chat_identity(sender) OR sender=recipient THEN RAISE EXCEPTION 'Identity unavailable'; END IF;
 sender_owner := public.identity_owner(sender);
 recipient_owner := public.identity_owner(recipient);
 IF sender_owner IS NULL OR recipient_owner IS NULL THEN RAISE EXCEPTION 'Member unavailable'; END IF;
 INSERT INTO public.direct_threads(first_key,second_key,first_user,second_user) VALUES(least(sender,recipient),greatest(sender,recipient),CASE WHEN sender<recipient THEN sender_owner ELSE recipient_owner END,CASE WHEN sender<recipient THEN recipient_owner ELSE sender_owner END) ON CONFLICT(first_key,second_key) DO NOTHING;
 SELECT id INTO result FROM public.direct_threads WHERE first_key=least(sender,recipient) AND second_key=greatest(sender,recipient); RETURN result;
 END $$;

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
  owner_user := public.identity_owner(owner_key);
  IF owner_user IS NOT NULL AND owner_key IS DISTINCT FROM actor THEN
    INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id) VALUES (owner_user, owner_key, actor, action, target);
  END IF;
  RETURN NEW;
END $$;