ALTER TABLE public.club_messages
  ADD COLUMN IF NOT EXISTS attachment_path text,
  ADD COLUMN IF NOT EXISTS attachment_kind text,
  ADD COLUMN IF NOT EXISTS attachment_name text;
ALTER TABLE public.club_messages
  ADD CONSTRAINT club_messages_attachment_kind_check CHECK (attachment_kind IS NULL OR attachment_kind IN ('image','video','audio','file')),
  ADD CONSTRAINT club_messages_attachment_owner_check CHECK (attachment_path IS NULL OR (split_part(attachment_path,'/',1) = user_id::text AND split_part(attachment_path,'/',2) = 'club-chats' AND split_part(attachment_path,'/',3) = club_id)),
  ADD CONSTRAINT club_messages_attachment_name_check CHECK (attachment_name IS NULL OR char_length(attachment_name) BETWEEN 1 AND 160);
GRANT INSERT (attachment_path, attachment_kind, attachment_name), SELECT (attachment_path, attachment_kind, attachment_name) ON public.club_messages TO authenticated;
CREATE POLICY "Club members upload group chat attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'member-media'
  AND (storage.foldername(name))[1] = (auth.uid())::text
  AND (storage.foldername(name))[2] = 'club-chats'
  AND (storage.foldername(name))[3] ~ '^[a-z0-9-]{2,80}$'
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg','jpeg','png','webp','gif','heic','mp4','webm','mov','m4v','mp3','m4a','wav','ogg','aac','pdf','doc','docx','xls','xlsx','ppt','pptx','txt','zip'])
  AND (public.is_club_member((storage.foldername(name))[3]) OR public.is_club_manager((storage.foldername(name))[3]))
);