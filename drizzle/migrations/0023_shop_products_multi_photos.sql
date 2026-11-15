ALTER TABLE public.shop_products ADD COLUMN photo_paths text[] NOT NULL DEFAULT '{}';
UPDATE public.shop_products SET photo_paths = ARRAY[photo_path] WHERE photo_path <> '';
CREATE OR REPLACE FUNCTION public.valid_product_photos(_owner uuid, _paths text[])
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT coalesce(array_length(_paths, 1), 0) <= 8
    AND NOT EXISTS (SELECT 1 FROM unnest(_paths) p WHERE p !~ ('^' || _owner::text || '/products/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'))
$$;
ALTER POLICY "Owners list products as their identity" ON public.shop_products WITH CHECK (
  owner_id = auth.uid() AND public.can_use_chat_identity(seller_key)
  AND (photo_path = '' OR photo_path = ANY(photo_paths))
  AND public.valid_product_photos(auth.uid(), photo_paths)
);
ALTER POLICY "Owners edit their products" ON public.shop_products WITH CHECK (
  owner_id = auth.uid() AND public.can_use_chat_identity(seller_key)
  AND (photo_path = '' OR photo_path = ANY(photo_paths))
  AND public.valid_product_photos(auth.uid(), photo_paths)
);
ALTER POLICY "Read listed product photos" ON storage.objects USING (
  bucket_id = 'member-media' AND EXISTS (SELECT 1 FROM public.shop_products p WHERE storage.objects.name = ANY(p.photo_paths) OR p.photo_path = storage.objects.name)
);