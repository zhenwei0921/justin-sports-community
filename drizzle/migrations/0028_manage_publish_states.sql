ALTER TABLE public.hosted_events ADD COLUMN published boolean NOT NULL DEFAULT true;
GRANT UPDATE ON public.hosted_events TO authenticated;
CREATE POLICY "Hosts update own events" ON public.hosted_events FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

CREATE TABLE public.catalog_item_states (
  item_key text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('club', 'event')),
  state text NOT NULL CHECK (state IN ('unpublished', 'removed')),
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.catalog_item_states TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.catalog_item_states TO authenticated;
GRANT ALL ON public.catalog_item_states TO service_role;
ALTER TABLE public.catalog_item_states ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads catalogue visibility" ON public.catalog_item_states FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add catalogue visibility" ON public.catalog_item_states FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') AND updated_by = auth.uid());
CREATE POLICY "Admins change catalogue visibility" ON public.catalog_item_states FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin') AND updated_by = auth.uid());
CREATE POLICY "Admins clear catalogue visibility" ON public.catalog_item_states FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));