CREATE TABLE public.managed_identity_profiles (
 identity_id text PRIMARY KEY REFERENCES public.managed_identities(id) ON DELETE CASCADE CHECK (identity_id IN ('justin-sports','lin-yu')),
 name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
 label text NOT NULL DEFAULT 'user' CHECK (label IN ('user','coach','athlete','club','academy','sports venue','merchant')),
 bio text NOT NULL DEFAULT '' CHECK (length(bio)<=1500),
 location text NOT NULL DEFAULT '' CHECK (length(location)<=150),
 avatar_path text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.managed_identity_profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.managed_identity_profiles TO authenticated;
GRANT ALL ON public.managed_identity_profiles TO service_role;
ALTER TABLE public.managed_identity_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public managed profile display" ON public.managed_identity_profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Create authorized managed profile" ON public.managed_identity_profiles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin') AND EXISTS (SELECT 1 FROM public.managed_identities i WHERE i.id=identity_id AND i.owner_id=auth.uid()) AND (avatar_path='' OR (split_part(avatar_path,'/',1)=auth.uid()::text AND split_part(avatar_path,'/',2)=identity_id)));
CREATE POLICY "Edit authorized managed profile" ON public.managed_identity_profiles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin') AND EXISTS (SELECT 1 FROM public.managed_identities i WHERE i.id=identity_id AND i.owner_id=auth.uid())) WITH CHECK (public.has_role(auth.uid(),'admin') AND EXISTS (SELECT 1 FROM public.managed_identities i WHERE i.id=identity_id AND i.owner_id=auth.uid()) AND (avatar_path='' OR (split_part(avatar_path,'/',1)=auth.uid()::text AND split_part(avatar_path,'/',2)=identity_id)));
CREATE FUNCTION public.is_displayed_managed_avatar(object_name text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS (SELECT 1 FROM public.managed_identity_profiles p JOIN public.managed_identities i ON i.id=p.identity_id WHERE p.avatar_path=object_name AND split_part(object_name,'/',1)=i.owner_id::text AND split_part(object_name,'/',2)=p.identity_id) $$;
REVOKE ALL ON FUNCTION public.is_displayed_managed_avatar(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_displayed_managed_avatar(text) TO anon,authenticated,service_role;
CREATE POLICY "Read displayed managed avatar" ON storage.objects FOR SELECT TO anon,authenticated USING (bucket_id='member-media' AND public.is_displayed_managed_avatar(storage.objects.name));