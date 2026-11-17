ALTER TABLE public.direct_messages
  ADD COLUMN IF NOT EXISTS attachment_path text,
  ADD COLUMN IF NOT EXISTS attachment_kind text,
  ADD COLUMN IF NOT EXISTS attachment_name text;
ALTER TABLE public.direct_messages
  ADD CONSTRAINT direct_messages_attachment_kind_check CHECK (attachment_kind IS NULL OR attachment_kind IN ('image','video','audio','file')),
  ADD CONSTRAINT direct_messages_attachment_owner_check CHECK (attachment_path IS NULL OR (split_part(attachment_path,'/',1) = sender_user::text AND split_part(attachment_path,'/',2) = 'direct-chats' AND split_part(attachment_path,'/',3) = thread_id::text)),
  ADD CONSTRAINT direct_messages_attachment_name_check CHECK (attachment_name IS NULL OR char_length(attachment_name) BETWEEN 1 AND 160);