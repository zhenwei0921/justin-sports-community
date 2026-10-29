CREATE FUNCTION public.can_use_chat_identity(identity_key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT auth.uid() IS NOT NULL AND (identity_key=auth.uid()::text OR EXISTS(SELECT 1 FROM public.managed_identities WHERE id=identity_key AND owner_id=auth.uid() AND public.has_role(auth.uid(),'admin'))) $$;
REVOKE ALL ON FUNCTION public.can_use_chat_identity(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_use_chat_identity(text) TO authenticated,service_role;
CREATE TABLE public.direct_threads(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), first_key text NOT NULL, second_key text NOT NULL, first_user uuid NOT NULL, second_user uuid NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(first_key,second_key), CHECK(first_key < second_key));
GRANT SELECT ON public.direct_threads TO authenticated;
GRANT ALL ON public.direct_threads TO service_role;
ALTER TABLE public.direct_threads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only participants read direct threads" ON public.direct_threads FOR SELECT TO authenticated USING (public.can_use_chat_identity(first_key) OR public.can_use_chat_identity(second_key));
CREATE INDEX direct_threads_first_user ON public.direct_threads(first_user,updated_at DESC);
CREATE INDEX direct_threads_second_user ON public.direct_threads(second_user,updated_at DESC);
CREATE TABLE public.direct_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), thread_id uuid NOT NULL REFERENCES public.direct_threads(id) ON DELETE CASCADE, sender_key text NOT NULL, sender_user uuid NOT NULL, content text NOT NULL CHECK(char_length(btrim(content)) BETWEEN 1 AND 2000), created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz);
GRANT SELECT,INSERT ON public.direct_messages TO authenticated;
GRANT ALL ON public.direct_messages TO service_role;
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only participants read messages" ON public.direct_messages FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.direct_threads t WHERE t.id=thread_id AND (public.can_use_chat_identity(t.first_key) OR public.can_use_chat_identity(t.second_key))));
CREATE POLICY "Only authorized senders write messages" ON public.direct_messages FOR INSERT TO authenticated WITH CHECK(sender_user=auth.uid() AND read_at IS NULL AND public.can_use_chat_identity(sender_key) AND EXISTS(SELECT 1 FROM public.direct_threads t WHERE t.id=thread_id AND sender_key IN(t.first_key,t.second_key)));
CREATE INDEX direct_messages_thread_time ON public.direct_messages(thread_id,created_at DESC);
CREATE TABLE public.member_notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), recipient_user uuid NOT NULL, recipient_key text NOT NULL, actor_key text NOT NULL, kind text NOT NULL CHECK(kind IN('message','like','comment','follow')), target_id text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz);
GRANT SELECT ON public.member_notifications TO authenticated;
GRANT ALL ON public.member_notifications TO service_role;
ALTER TABLE public.member_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only recipient reads notifications" ON public.member_notifications FOR SELECT TO authenticated USING(recipient_user=auth.uid() AND public.can_use_chat_identity(recipient_key));
CREATE INDEX member_notifications_recipient ON public.member_notifications(recipient_user,created_at DESC);
CREATE FUNCTION public.open_direct_thread(sender text,recipient text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE sender_owner uuid; recipient_owner uuid; result uuid; BEGIN
 IF NOT public.can_use_chat_identity(sender) OR sender=recipient THEN RAISE EXCEPTION 'Identity unavailable'; END IF;
 SELECT id INTO sender_owner FROM public.profiles WHERE id::text=sender; IF sender_owner IS NULL THEN SELECT owner_id INTO sender_owner FROM public.managed_identities WHERE id=sender AND public.has_role(owner_id,'admin'); END IF;
 SELECT id INTO recipient_owner FROM public.profiles WHERE id::text=recipient; IF recipient_owner IS NULL THEN SELECT owner_id INTO recipient_owner FROM public.managed_identities WHERE id=recipient AND public.has_role(owner_id,'admin'); END IF;
 IF sender_owner IS NULL OR recipient_owner IS NULL THEN RAISE EXCEPTION 'Member unavailable'; END IF;
 INSERT INTO public.direct_threads(first_key,second_key,first_user,second_user) VALUES(least(sender,recipient),greatest(sender,recipient),CASE WHEN sender<recipient THEN sender_owner ELSE recipient_owner END,CASE WHEN sender<recipient THEN recipient_owner ELSE sender_owner END) ON CONFLICT(first_key,second_key) DO NOTHING;
 SELECT id INTO result FROM public.direct_threads WHERE first_key=least(sender,recipient) AND second_key=greatest(sender,recipient); RETURN result;
 END $$;
REVOKE ALL ON FUNCTION public.open_direct_thread(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.open_direct_thread(text,text) TO authenticated;
CREATE FUNCTION public.mark_direct_thread_read(thread uuid,identity_key text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT public.can_use_chat_identity(identity_key) OR NOT EXISTS(SELECT 1 FROM public.direct_threads WHERE id=thread AND identity_key IN(first_key,second_key)) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 UPDATE public.direct_messages SET read_at=now() WHERE thread_id=thread AND sender_key<>identity_key AND read_at IS NULL;
 UPDATE public.member_notifications SET read_at=now() WHERE recipient_user=auth.uid() AND recipient_key=identity_key AND kind='message' AND target_id=thread::text AND read_at IS NULL;
 END $$;
REVOKE ALL ON FUNCTION public.mark_direct_thread_read(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_direct_thread_read(uuid,text) TO authenticated;
CREATE FUNCTION public.read_member_notifications(identity_key text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT public.can_use_chat_identity(identity_key) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 UPDATE public.member_notifications SET read_at=now() WHERE recipient_user=auth.uid() AND recipient_key=identity_key AND read_at IS NULL;
 END $$;
REVOKE ALL ON FUNCTION public.read_member_notifications(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_member_notifications(text) TO authenticated;
CREATE FUNCTION public.notify_direct_message() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE t public.direct_threads; BEGIN
 SELECT * INTO t FROM public.direct_threads WHERE id=NEW.thread_id;
 UPDATE public.direct_threads SET updated_at=NEW.created_at WHERE id=NEW.thread_id;
 INSERT INTO public.member_notifications(recipient_user,recipient_key,actor_key,kind,target_id) VALUES(CASE WHEN NEW.sender_key=t.first_key THEN t.second_user ELSE t.first_user END,CASE WHEN NEW.sender_key=t.first_key THEN t.second_key ELSE t.first_key END,NEW.sender_key,'message',NEW.thread_id::text); RETURN NEW;
 END $$;
REVOKE ALL ON FUNCTION public.notify_direct_message() FROM PUBLIC;
CREATE TRIGGER notify_direct_message AFTER INSERT ON public.direct_messages FOR EACH ROW EXECUTE FUNCTION public.notify_direct_message();
CREATE FUNCTION public.notify_social_action() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE owner_user uuid; owner_key text; actor text; target text; action text; BEGIN
 IF TG_TABLE_NAME='follows' THEN
 actor=NEW.follower_id::text; owner_key=NEW.followed_key; target=actor; action='follow';
 SELECT id INTO owner_user FROM public.profiles WHERE id::text=owner_key; IF owner_user IS NULL THEN SELECT owner_id INTO owner_user FROM public.managed_identities WHERE id=owner_key; END IF;
 ELSE
 actor=NEW.user_id::text; target=NEW.post_id::text; action=CASE WHEN TG_TABLE_NAME='post_likes' THEN 'like' ELSE 'comment' END;
 SELECT author_id,coalesce(nullif(author_key,''),author_id::text) INTO owner_user,owner_key FROM public.posts WHERE id=NEW.post_id;
 END IF;
 IF owner_user IS NOT NULL AND owner_user<>actor::uuid THEN INSERT INTO public.member_notifications(recipient_user,recipient_key,actor_key,kind,target_id) VALUES(owner_user,owner_key,actor,action,target); END IF; RETURN NEW;
 END $$;
REVOKE ALL ON FUNCTION public.notify_social_action() FROM PUBLIC;
CREATE TRIGGER notify_post_like AFTER INSERT ON public.post_likes FOR EACH ROW EXECUTE FUNCTION public.notify_social_action();
CREATE TRIGGER notify_post_comment AFTER INSERT ON public.post_comments FOR EACH ROW EXECUTE FUNCTION public.notify_social_action();
CREATE TRIGGER notify_member_follow AFTER INSERT ON public.follows FOR EACH ROW EXECUTE FUNCTION public.notify_social_action();