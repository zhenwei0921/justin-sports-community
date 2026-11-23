CREATE OR REPLACE FUNCTION public.notify_club_join() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid; v_key text;
BEGIN
  SELECT c.owner_id, coalesce(nullif(c.owner_key, ''), c.owner_id::text) INTO v_user, v_key FROM public.member_clubs c WHERE c.id = NEW.club_id;
  IF v_user IS NULL THEN SELECT i.owner_id, i.id INTO v_user, v_key FROM public.managed_identities i WHERE i.id = 'justin-sports'; END IF;
  INSERT INTO public.member_notifications (recipient_user, recipient_key, actor_key, kind, target_id)
  SELECT DISTINCT r.u, r.k, NEW.member_key, CASE WHEN NEW.status = 'pending' THEN 'join_request' ELSE 'join' END, NEW.club_id
  FROM (
    SELECT v_user AS u, v_key AS k
    UNION
    SELECT m.user_id, m.member_key FROM public.club_members m
    WHERE m.club_id = NEW.club_id AND m.status = 'approved' AND m.role = 'admin'
  ) r
  WHERE r.u IS NOT NULL AND r.k IS NOT NULL AND r.k <> NEW.member_key;
  RETURN NEW;
END $$;