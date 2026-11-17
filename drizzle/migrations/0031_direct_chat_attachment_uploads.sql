CREATE POLICY "Chat participants upload direct chat attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'member-media'
  AND (storage.foldername(name))[1] = (auth.uid())::text
  AND (storage.foldername(name))[2] = 'direct-chats'
  AND (storage.foldername(name))[3] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND lower(storage.extension(name)) = ANY (ARRAY['jpg','jpeg','png','webp','gif','heic','mp4','webm','mov','m4v','mp3','m4a','wav','ogg','aac','pdf','doc','docx','xls','xlsx','ppt','pptx','txt','zip'])
  AND EXISTS (
    SELECT 1 FROM public.direct_threads t
    WHERE t.id = ((storage.foldername(name))[3])::uuid
      AND (public.can_use_chat_identity(t.first_key) OR public.can_use_chat_identity(t.second_key))
  )
);