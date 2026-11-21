ALTER TABLE public.managed_page_profiles
  ADD COLUMN IF NOT EXISTS avatar_path text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cover_path text NOT NULL DEFAULT '';
ALTER TABLE public.managed_page_profiles
  ADD CONSTRAINT managed_page_profiles_avatar_path_check CHECK (avatar_path = '' OR (split_part(avatar_path,'/',1) = updated_by::text AND split_part(avatar_path,'/',2) = 'managed-pages' AND split_part(avatar_path,'/',3) = page_key)),
  ADD CONSTRAINT managed_page_profiles_cover_path_check CHECK (cover_path = '' OR (split_part(cover_path,'/',1) = updated_by::text AND split_part(cover_path,'/',2) = 'managed-pages' AND split_part(cover_path,'/',3) = page_key));

CREATE OR REPLACE FUNCTION public.is_displayed_page_image(object_name text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT object_name <> '' AND EXISTS (SELECT 1 FROM public.managed_page_profiles WHERE avatar_path = object_name OR cover_path = object_name)
$$;
REVOKE ALL ON FUNCTION public.is_displayed_page_image(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_displayed_page_image(text) TO anon, authenticated, service_role;

CREATE POLICY "Read displayed managed page images" ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'member-media' AND split_part(name,'/',2) = 'managed-pages' AND public.is_displayed_page_image(name));