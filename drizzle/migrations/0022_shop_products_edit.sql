GRANT UPDATE ON public.shop_products TO authenticated;
CREATE POLICY "Owners edit their products" ON public.shop_products FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND public.can_use_chat_identity(seller_key));