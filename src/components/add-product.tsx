import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { PackagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAccount } from '@/components/account-provider';
import { useCommunityText } from '@/lib/community';
import { productSchema, validateProductPhoto } from '@/lib/shop-products';
import { createShopProduct } from '@/lib/shop-products.functions';

export function AddProduct() {
  const t = useCommunityText();
  const { user, actor, requireAccount } = useAccount();
  const cache = useQueryClient();
  const save = useServerFn(createShopProduct);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  async function submit(form: HTMLFormElement) {
    const f = new FormData(form);
    const parsed = productSchema.safeParse({ title: f.get('title'), price: f.get('price'), description: f.get('description') });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check the form.'); return; }
    if (!user || !actor) { setError('Sign in to list a product.'); return; }
    setBusy(true); setError('');
    let path = '';
    try {
      if (file) {
        validateProductPhoto(file);
        const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
        path = `${user.id}/products/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from('member-media').upload(path, file, { contentType: file.type, upsert: false });
        if (up.error) throw new Error('Photo upload failed. Please try again.');
      }
      await save({ data: { identity: actor, product: { ...parsed.data, photoPath: path } } });
      await cache.invalidateQueries({ queryKey: ['shop-products'] });
      setOpen(false); setFile(null);
    } catch (e) {
      if (path) await supabase.storage.from('member-media').remove([path]);
      setError(e instanceof Error ? e.message : 'Could not list your product.');
    } finally { setBusy(false); }
  }
  return <>
    <Button variant="sport" onClick={() => { if (requireAccount()) setOpen(true); }}><PackagePlus />{t('List a product')}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog">
      <DialogTitle>{t('List a product')}</DialogTitle>
      <DialogDescription>{t('Your product appears in the Store and on your profile Products tab.')}</DialogDescription>
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
        <label className="grid gap-1">{t('Product name')}<Input name="title" required maxLength={80} /></label>
        <label className="grid gap-1">{t('Price (RM)')}<Input name="price" type="number" min={0} step="0.01" required /></label>
        <label className="grid gap-1">{t('Photo')}<Input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
        <label className="grid gap-1">{t('Details')}<Textarea name="description" maxLength={1000} rows={4} /></label>
        {error && <p role="alert" className="text-destructive">{t(error)}</p>}
        <Button type="submit" variant="sport" disabled={busy}>{busy ? t('Publishing…') : t('Publish product')}</Button>
      </form>
    </DialogContent></Dialog>
  </>;
}
