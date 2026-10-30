REVOKE INSERT ON public.direct_messages FROM authenticated;
GRANT INSERT (thread_id,sender_key,sender_user,content) ON public.direct_messages TO authenticated;
CREATE FUNCTION public.normalize_direct_message() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.id=gen_random_uuid(); NEW.created_at=clock_timestamp(); NEW.read_at=NULL; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.normalize_direct_message() FROM PUBLIC;
CREATE TRIGGER normalize_direct_message BEFORE INSERT ON public.direct_messages FOR EACH ROW EXECUTE FUNCTION public.normalize_direct_message();
CREATE FUNCTION public.mark_visible_direct_messages_read(thread uuid,identity_key text,message_ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT public.can_use_chat_identity(identity_key) OR NOT EXISTS(SELECT 1 FROM public.direct_threads WHERE id=thread AND identity_key IN(first_key,second_key)) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 UPDATE public.direct_messages SET read_at=clock_timestamp() WHERE thread_id=thread AND id=ANY(message_ids) AND sender_key<>identity_key AND read_at IS NULL;
 IF NOT EXISTS(SELECT 1 FROM public.direct_messages WHERE thread_id=thread AND sender_key<>identity_key AND read_at IS NULL) THEN
 UPDATE public.member_notifications SET read_at=clock_timestamp() WHERE recipient_user=auth.uid() AND recipient_key=identity_key AND kind='message' AND target_id=thread::text AND read_at IS NULL;
 END IF;
 END $$;
REVOKE ALL ON FUNCTION public.mark_visible_direct_messages_read(uuid,text,uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_visible_direct_messages_read(uuid,text,uuid[]) TO authenticated;
CREATE FUNCTION public.read_member_notification(identity_key text,notification_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT public.can_use_chat_identity(identity_key) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 UPDATE public.member_notifications SET read_at=clock_timestamp() WHERE id=notification_id AND recipient_user=auth.uid() AND recipient_key=identity_key AND kind<>'message' AND read_at IS NULL;
 END $$;
REVOKE ALL ON FUNCTION public.read_member_notification(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_member_notification(text,uuid) TO authenticated;