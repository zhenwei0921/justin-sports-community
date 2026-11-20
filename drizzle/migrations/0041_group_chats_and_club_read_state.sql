CREATE TABLE public.group_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  created_by_key text NOT NULL,
  created_by_user uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.group_chat_members (
  chat_id uuid NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  member_key text NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (chat_id, member_key)
);
CREATE INDEX group_chat_members_user_idx ON public.group_chat_members(user_id);
CREATE TABLE public.group_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  sender_key text NOT NULL,
  sender_user uuid NOT NULL,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  attachment_path text,
  attachment_kind text CHECK (attachment_kind IS NULL OR attachment_kind IN ('image','video','audio','file')),
  attachment_name text CHECK (attachment_name IS NULL OR char_length(attachment_name) BETWEEN 1 AND 160),
  CONSTRAINT group_chat_messages_attachment_owner_check CHECK (attachment_path IS NULL OR (split_part(attachment_path,'/',1) = sender_user::text AND split_part(attachment_path,'/',2) = 'group-chats' AND split_part(attachment_path,'/',3) = chat_id::text))
);
CREATE INDEX group_chat_messages_chat_idx ON public.group_chat_messages(chat_id, created_at DESC);
CREATE TABLE public.club_chat_reads (
  club_id text NOT NULL,
  member_key text NOT NULL,
  user_id uuid NOT NULL,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, member_key)
);

GRANT SELECT ON public.group_chats TO authenticated;
GRANT SELECT ON public.group_chat_members TO authenticated;
GRANT DELETE ON public.group_chat_members TO authenticated;
GRANT SELECT ON public.group_chat_messages TO authenticated;
GRANT INSERT (chat_id, sender_key, sender_user, content, attachment_path, attachment_kind, attachment_name) ON public.group_chat_messages TO authenticated;
GRANT SELECT ON public.club_chat_reads TO authenticated;
GRANT ALL ON public.group_chats, public.group_chat_members, public.group_chat_messages, public.club_chat_reads TO service_role;

ALTER TABLE public.group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_chat_reads ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_group_chat_member(_chat uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.group_chat_members WHERE chat_id = _chat AND user_id = auth.uid())
$$;
CREATE OR REPLACE FUNCTION public.is_group_chat_member_as(_chat uuid, _key text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.group_chat_members WHERE chat_id = _chat AND member_key = _key AND user_id = auth.uid())
$$;
CREATE OR REPLACE FUNCTION public.is_group_chat_folder_member(_folder text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.group_chat_members WHERE chat_id::text = _folder AND user_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION public.is_group_chat_member(uuid), public.is_group_chat_member_as(uuid,text), public.is_group_chat_folder_member(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_group_chat_member(uuid), public.is_group_chat_member_as(uuid,text), public.is_group_chat_folder_member(text) TO authenticated;

CREATE POLICY "Members read their groups" ON public.group_chats FOR SELECT TO authenticated USING (public.is_group_chat_member(id));
CREATE POLICY "Members read group members" ON public.group_chat_members FOR SELECT TO authenticated USING (public.is_group_chat_member(chat_id));
CREATE POLICY "Members leave groups" ON public.group_chat_members FOR DELETE TO authenticated USING (user_id = auth.uid() AND public.can_use_chat_identity(member_key));
CREATE POLICY "Members read group messages" ON public.group_chat_messages FOR SELECT TO authenticated USING (public.is_group_chat_member(chat_id));
CREATE POLICY "Members send group messages" ON public.group_chat_messages FOR INSERT TO authenticated WITH CHECK (sender_user = auth.uid() AND public.can_use_chat_identity(sender_key) AND public.is_group_chat_member_as(chat_id, sender_key));
CREATE POLICY "Members read own club chat markers" ON public.club_chat_reads FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.touch_group_chat() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE public.group_chats SET updated_at = NEW.created_at WHERE id = NEW.chat_id;
  UPDATE public.group_chat_members SET last_read_at = greatest(last_read_at, NEW.created_at) WHERE chat_id = NEW.chat_id AND member_key = NEW.sender_key;
  RETURN NEW;
END $$;
CREATE TRIGGER group_chat_message_touch AFTER INSERT ON public.group_chat_messages FOR EACH ROW EXECUTE FUNCTION public.touch_group_chat();

CREATE OR REPLACE FUNCTION public.create_group_chat(creator text, title text, members text[]) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result uuid; m text; owner_user uuid; added int := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_use_chat_identity(creator) THEN RAISE EXCEPTION 'Identity unavailable'; END IF;
  IF char_length(trim(title)) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'Group name must be 1-80 characters'; END IF;
  IF coalesce(array_length(members,1),0) NOT BETWEEN 1 AND 49 THEN RAISE EXCEPTION 'Choose 1 to 49 people'; END IF;
  INSERT INTO public.group_chats(title, created_by_key, created_by_user) VALUES (trim(title), creator, auth.uid()) RETURNING id INTO result;
  INSERT INTO public.group_chat_members(chat_id, member_key, user_id, role) VALUES (result, creator, auth.uid(), 'owner');
  FOREACH m IN ARRAY members LOOP
    IF m IS NULL OR m = creator OR m !~ '^[A-Za-z0-9-]{1,100}$' THEN CONTINUE; END IF;
    owner_user := public.identity_owner(m);
    IF owner_user IS NULL THEN CONTINUE; END IF;
    INSERT INTO public.group_chat_members(chat_id, member_key, user_id) VALUES (result, m, owner_user) ON CONFLICT DO NOTHING;
    added := added + 1;
  END LOOP;
  IF added = 0 THEN RAISE EXCEPTION 'None of the selected people can receive messages yet'; END IF;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.create_group_chat(text,text,text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_group_chat(text,text,text[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_group_chat_read(chat uuid, identity_key text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.can_use_chat_identity(identity_key) THEN RAISE EXCEPTION 'Identity unavailable'; END IF;
  UPDATE public.group_chat_members SET last_read_at = now() WHERE chat_id = chat AND member_key = identity_key AND user_id = auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.mark_group_chat_read(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_group_chat_read(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_club_chat_read(_club text, identity_key text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.can_use_chat_identity(identity_key) THEN RAISE EXCEPTION 'Identity unavailable'; END IF;
  IF NOT public.is_club_member_as(_club, identity_key) THEN RETURN; END IF;
  INSERT INTO public.club_chat_reads(club_id, member_key, user_id, last_read_at) VALUES (_club, identity_key, auth.uid(), now())
  ON CONFLICT (club_id, member_key) DO UPDATE SET last_read_at = now(), user_id = auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.mark_club_chat_read(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_club_chat_read(text,text) TO authenticated;

CREATE POLICY "Group members upload group chat attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'member-media'
  AND (storage.foldername(name))[1] = (auth.uid())::text
  AND (storage.foldername(name))[2] = 'group-chats'
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg','jpeg','png','webp','gif','heic','mp4','webm','mov','m4v','mp3','m4a','wav','ogg','aac','pdf','doc','docx','xls','xlsx','ppt','pptx','txt','zip'])
  AND public.is_group_chat_folder_member((storage.foldername(name))[3])
);