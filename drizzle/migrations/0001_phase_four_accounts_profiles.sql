CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 name text NOT NULL DEFAULT 'Member',
 label text NOT NULL DEFAULT 'user' CHECK (label IN ('user','coach','athlete','club','academy','sports venue','merchant')),
 bio text NOT NULL DEFAULT '',
 location text NOT NULL DEFAULT '',
 avatar_path text NOT NULL DEFAULT '',
 onboarding_complete boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public profile display" ON public.profiles FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Edit own profile" ON public.profiles FOR UPDATE TO authenticated USING (id=auth.uid()) WITH CHECK (id=auth.uid() AND (avatar_path='' OR split_part(avatar_path,'/',1)=auth.uid()::text));
CREATE TABLE public.member_preferences (
 user_id uuid PRIMARY KEY,
 sports text[] NOT NULL DEFAULT '{}',
 content_interests text[] NOT NULL DEFAULT '{}',
 skills jsonb NOT NULL DEFAULT '{}',
 availability text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.member_preferences TO authenticated;
GRANT ALL ON public.member_preferences TO service_role;
ALTER TABLE public.member_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own preferences" ON public.member_preferences FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY "Create own preferences" ON public.member_preferences FOR INSERT TO authenticated WITH CHECK (user_id=auth.uid());
CREATE POLICY "Update own preferences" ON public.member_preferences FOR UPDATE TO authenticated USING (user_id=auth.uid()) WITH CHECK (user_id=auth.uid());
CREATE TYPE public.app_role AS ENUM ('admin','user');
CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 role public.app_role NOT NULL,
 UNIQUE(user_id,role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated, service_role;
CREATE TABLE public.managed_identities (
 id text PRIMARY KEY CHECK (id IN ('zhen-wei','justin-sports','lin-yu')),
 owner_id uuid NOT NULL,
 name text NOT NULL,
 site_management boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.managed_identities TO authenticated;
GRANT ALL ON public.managed_identities TO service_role;
ALTER TABLE public.managed_identities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read authorized identities" ON public.managed_identities FOR SELECT TO authenticated USING (owner_id=auth.uid() AND public.has_role(auth.uid(),'admin'));
CREATE FUNCTION public.initialize_member_account() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.profiles(id,name) VALUES(NEW.id, left(coalesce(nullif(NEW.raw_user_meta_data->>'name',''),nullif(NEW.raw_user_meta_data->>'full_name',''),'Member'),100)) ON CONFLICT(id) DO NOTHING;
 INSERT INTO public.member_preferences(user_id) VALUES(NEW.id) ON CONFLICT(user_id) DO NOTHING;
 IF lower(NEW.email)='zhenwei0921@gmail.com' AND NEW.email_confirmed_at IS NOT NULL THEN
  INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT DO NOTHING;
  INSERT INTO public.managed_identities(id,owner_id,name,site_management) VALUES ('zhen-wei',NEW.id,'Zhen Wei',false),('justin-sports',NEW.id,'JustIn Sports',true),('lin-yu',NEW.id,'Lin Yu 林雨',false) ON CONFLICT(id) DO UPDATE SET owner_id=EXCLUDED.owner_id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.initialize_member_account() FROM PUBLIC;
CREATE TRIGGER initialize_member_account AFTER INSERT OR UPDATE OF email_confirmed_at,email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.initialize_member_account();
INSERT INTO public.profiles(id,name) SELECT id,left(coalesce(nullif(raw_user_meta_data->>'name',''),nullif(raw_user_meta_data->>'full_name',''),'Member'),100) FROM auth.users ON CONFLICT DO NOTHING;
INSERT INTO public.member_preferences(user_id) SELECT id FROM auth.users ON CONFLICT DO NOTHING;
INSERT INTO public.user_roles(user_id,role) SELECT id,'admin'::public.app_role FROM auth.users WHERE lower(email)='zhenwei0921@gmail.com' AND email_confirmed_at IS NOT NULL ON CONFLICT DO NOTHING;
INSERT INTO public.managed_identities(id,owner_id,name,site_management) SELECT v.id,u.id,v.name,v.site_management FROM auth.users u CROSS JOIN (VALUES ('zhen-wei','Zhen Wei',false),('justin-sports','JustIn Sports',true),('lin-yu','Lin Yu 林雨',false)) AS v(id,name,site_management) WHERE lower(u.email)='zhenwei0921@gmail.com' AND u.email_confirmed_at IS NOT NULL ON CONFLICT DO NOTHING;
CREATE POLICY "Upload own member media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='member-media' AND (storage.foldername(name))[1]=auth.uid()::text AND lower(storage.extension(name)) IN ('jpg','jpeg','png','webp'));
CREATE POLICY "Read own member media" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='member-media' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY "Read displayed profile avatar" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id='member-media' AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.avatar_path=name AND p.id::text=(storage.foldername(name))[1]));
CREATE POLICY "Delete own member media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='member-media' AND (storage.foldername(name))[1]=auth.uid()::text);