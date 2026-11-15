CREATE TABLE public.shop_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  seller_key text NOT NULL CHECK (char_length(seller_key) BETWEEN 1 AND 100),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 80),
  price numeric(10,2) NOT NULL CHECK (price >= 0 AND price <= 100000),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  photo_path text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shop_products TO anon;
GRANT SELECT, INSERT, DELETE ON public.shop_products TO authenticated;
GRANT ALL ON public.shop_products TO service_role;
ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Products are public" ON public.shop_products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owners list products as their identity" ON public.shop_products FOR INSERT TO authenticated WITH CHECK (
  owner_id = auth.uid() AND public.can_use_chat_identity(seller_key)
  AND (photo_path = '' OR photo_path ~ ('^' || auth.uid()::text || '/products/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'))
);
CREATE POLICY "Owners remove their products" ON public.shop_products FOR DELETE TO authenticated USING (owner_id = auth.uid());
CREATE INDEX shop_products_seller_idx ON public.shop_products (seller_key, created_at DESC);
CREATE POLICY "Read listed product photos" ON storage.objects FOR SELECT TO anon, authenticated USING (
  bucket_id = 'member-media' AND EXISTS (SELECT 1 FROM public.shop_products p WHERE p.photo_path = storage.objects.name)
);