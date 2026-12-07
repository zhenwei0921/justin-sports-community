ALTER TABLE public.posts ADD COLUMN video_poster_path text NOT NULL DEFAULT '';

UPDATE public.posts
SET video_poster_path = photos[1]
WHERE video_path <> '' AND video_poster_path = '' AND cardinality(photos) > 0;

CREATE OR REPLACE FUNCTION public.is_published_post_media(object_name text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$ SELECT EXISTS (SELECT 1 FROM public.posts p WHERE NOT p.archived AND (object_name = ANY(p.photos) OR object_name = p.video_path OR object_name = p.audio_path OR object_name = p.video_poster_path)) $$;

CREATE OR REPLACE FUNCTION public.validate_post_video_poster()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.video_poster_path <> '' AND (
    split_part(NEW.video_poster_path, '/', 1) <> NEW.author_id::text
    OR split_part(NEW.video_poster_path, '/', 2) <> 'posts'
    OR NEW.video_poster_path ~ '(^|/)\.\.?(/|$)'
    OR NEW.video_poster_path !~* '\.(jpe?g|png|webp)$'
  ) THEN
    RAISE EXCEPTION 'Invalid video poster path';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_post_video_poster
BEFORE INSERT OR UPDATE OF video_poster_path ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.validate_post_video_poster();