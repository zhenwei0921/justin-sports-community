CREATE TABLE public.hosted_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  host_key text NOT NULL CHECK (char_length(host_key) BETWEEN 1 AND 100),
  details jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hosted_events TO anon;
GRANT SELECT, INSERT, DELETE ON public.hosted_events TO authenticated;
GRANT ALL ON public.hosted_events TO service_role;
ALTER TABLE public.hosted_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosted events are public" ON public.hosted_events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners publish as their identity" ON public.hosted_events FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid() AND public.can_use_chat_identity(host_key));
CREATE POLICY "Owners remove their events" ON public.hosted_events FOR DELETE TO authenticated USING (owner_id = auth.uid());
CREATE INDEX hosted_events_host_idx ON public.hosted_events (host_key, created_at DESC);