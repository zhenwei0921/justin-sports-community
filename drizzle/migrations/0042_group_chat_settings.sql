ALTER TABLE public.group_chats ADD COLUMN IF NOT EXISTS avatar_path text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.group_role_as(_chat uuid, _key text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT role FROM public.group_chat_members WHERE chat_id = _chat AND member_key = _key AND user_id = auth.uid() AND public.can_use_chat_identity(_key)
$$;
REVOKE ALL ON FUNCTION public.group_role_as(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.group_role_as(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_group_chat(chat uuid, identity_key text, new_title text, new_avatar text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF public.group_role_as(chat, identity_key) IS NULL THEN RAISE EXCEPTION 'This group is private'; END IF;
  IF char_length(trim(new_title)) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'Group name must be 1-80 characters'; END IF;
  IF new_avatar <> '' AND NOT (split_part(new_avatar,'/',1) = auth.uid()::text AND split_part(new_avatar,'/',2) = 'group-chats' AND split_part(new_avatar,'/',3) = chat::text AND split_part(new_avatar,'/',4) ~ '^[A-Za-z0-9._-]{1,200}\.(jpg|jpeg|png|webp)$') THEN
    SELECT avatar_path INTO new_avatar FROM public.group_chats WHERE id = chat AND avatar_path = new_avatar;
    IF new_avatar IS NULL THEN RAISE EXCEPTION 'This photo is not allowed'; END IF;
  END IF;
  UPDATE public.group_chats SET title = trim(new_title), avatar_path = new_avatar WHERE id = chat;
END $$;

CREATE OR REPLACE FUNCTION public.add_group_members(chat uuid, identity_key text, members text[]) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE m text; owner_user uuid; added int := 0; total int;
BEGIN
  IF public.group_role_as(chat, identity_key) IS NULL THEN RAISE EXCEPTION 'This group is private'; END IF;
  SELECT count(*) INTO total FROM public.group_chat_members WHERE chat_id = chat;
  FOREACH m IN ARRAY coalesce(members, ARRAY[]::text[]) LOOP
    IF total + added >= 50 THEN EXIT; END IF;
    IF m IS NULL OR m !~ '^[A-Za-z0-9-]{1,100}$' THEN CONTINUE; END IF;
    owner_user := public.identity_owner(m);
    IF owner_user IS NULL THEN CONTINUE; END IF;
    INSERT INTO public.group_chat_members(chat_id, member_key, user_id) VALUES (chat, m, owner_user) ON CONFLICT DO NOTHING;
    IF FOUND THEN added := added + 1; END IF;
  END LOOP;
  RETURN added;
END $$;

CREATE OR REPLACE FUNCTION public.remove_group_member(chat uuid, identity_key text, member text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF public.group_role_as(chat, identity_key) IS DISTINCT FROM 'owner' THEN RAISE EXCEPTION 'Only the group owner can remove members'; END IF;
  IF member = identity_key THEN RAISE EXCEPTION 'Use Leave group instead'; END IF;
  DELETE FROM public.group_chat_members WHERE chat_id = chat AND member_key = member;
END $$;

CREATE OR REPLACE FUNCTION public.transfer_group_ownership(chat uuid, identity_key text, new_owner text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF public.group_role_as(chat, identity_key) IS DISTINCT FROM 'owner' THEN RAISE EXCEPTION 'Only the group owner can transfer ownership'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.group_chat_members WHERE chat_id = chat AND member_key = new_owner) OR new_owner = identity_key THEN RAISE EXCEPTION 'Choose another group member'; END IF;
  UPDATE public.group_chat_members SET role = 'member' WHERE chat_id = chat AND member_key = identity_key;
  UPDATE public.group_chat_members SET role = 'owner' WHERE chat_id = chat AND member_key = new_owner;
END $$;

REVOKE ALL ON FUNCTION public.update_group_chat(uuid,text,text,text), public.add_group_members(uuid,text,text[]), public.remove_group_member(uuid,text,text), public.transfer_group_ownership(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_group_chat(uuid,text,text,text), public.add_group_members(uuid,text,text[]), public.remove_group_member(uuid,text,text), public.transfer_group_ownership(uuid,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.promote_group_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF OLD.role = 'owner' AND NOT EXISTS (SELECT 1 FROM public.group_chat_members WHERE chat_id = OLD.chat_id AND role = 'owner') THEN
    UPDATE public.group_chat_members SET role = 'owner' WHERE chat_id = OLD.chat_id AND member_key = (SELECT member_key FROM public.group_chat_members WHERE chat_id = OLD.chat_id ORDER BY joined_at, member_key LIMIT 1);
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER group_chat_member_promote AFTER DELETE ON public.group_chat_members FOR EACH ROW EXECUTE FUNCTION public.promote_group_owner();