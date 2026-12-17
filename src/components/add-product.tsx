import { PublishAsSelect, usePublishAuthor } from '@/lib/publish-as';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { PackagePlus, Pencil, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAccount } from '@/components/account-provider';
import { useCommunityText } from '@/lib/community';
import { productSchema, validateProductPhoto, PRODUCT_PHOTO_LIMIT, type ShopProduct, type ProductPhoto } from '@/lib/shop-products';
import { createShopProduct, updateShopProduct, deleteShopProduct } from '@/lib/shop-products.functions';

async function uploadPhotos(userId: string, files: File[]) {
  const paths: string[] = [];
  try {
    for (const file of files) {
      validateProductPhoto(file);
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${userId}/products/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from('member-media').upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw new Error('Photo upload failed. Please try again.');
      paths.push(path);
    }
    return paths;
  } catch (e) { if (paths.length) await supabase.storage.from('member-media').remove(paths); throw e; }
}

/** Product photo strip shown under a product card when it has more than one photo. */
export function ProductPhotos({ product }: { product: ShopProduct }) {
  if (product.photos.length < 2) return null;
  return <div className="flex gap-1 mt-2 overflow-x-auto">{product.photos.map(p => <img key={p.path} src={p.url} alt={product.title} loading="lazy" className="w-14 h-14 rounded object-cover shrink-0" />)}</div>;
}

export function AddProduct({ open: controlledOpen, onOpenChange, hideTrigger = false }: { open?: boolean; onOpenChange?: (open: boolean) => void; hideTrigger?: boolean } = {}) {
  const t = useCommunityText();
  const { user, actor, requireAccount } = useAccount();
  const author = usePublishAuthor();
  const cache = useQueryClient();
  const save = useServerFn(createShopProduct);
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => { if (controlledOpen === undefined) setInternalOpen(next); onOpenChange?.(next); };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  async function submit(form: HTMLFormElement) {
    const f = new FormData(form);
    const parsed = productSchema.safeParse({ title: f.get('title'), price: f.get('price'), stockQuantity: f.get('stockQuantity') ? Number(f.get('stockQuantity')) : null, description: f.get('description') });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check the form.'); return; }
    if (!user || !actor) { setError('Sign in to list a product.'); return; }
    setBusy(true); setError('');
    let paths: string[] = [];
    try {
      if (files.length > PRODUCT_PHOTO_LIMIT) throw new Error('Up to 8 photos per product.');
      paths = await uploadPhotos(user.id, files);
      await save({ data: { identity: author ?? actor, product: { ...parsed.data, photoPaths: paths } } });
      await Promise.all([cache.invalidateQueries({ queryKey: ['shop-products'] }), cache.invalidateQueries({ queryKey: ['my-shop-products'] })]);
      setOpen(false); setFiles([]);
    } catch (e) {
      if (paths.length) await supabase.storage.from('member-media').remove(paths);
      setError(e instanceof Error ? e.message : 'Could not list your product.');
    } finally { setBusy(false); }
  }
  return <>
    {!hideTrigger && <Button variant="sport" onClick={() => { if (requireAccount()) setOpen(true); }}><PackagePlus />{t('List a product')}</Button>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog">
      <DialogTitle>{t('List a product')}</DialogTitle>
      <DialogDescription>{t('Your product appears in the Store and on your profile Products tab.')}</DialogDescription>
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}><PublishAsSelect />
        <label className="grid gap-1">{t('Product name')}<Input name="title" required maxLength={80} /></label>
        <label className="grid gap-1">{t('Price (RM)')}<Input name="price" type="number" min={0} step="0.01" required /></label>
        <label className="grid gap-1">库存数量（留空代表不限库存）<Input name="stockQuantity" type="number" min={0} max={1000000} step="1" placeholder="不限库存" /></label>
        <label className="grid gap-1">{t('Photos (up to 8)')}<Input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e => setFiles(Array.from(e.target.files ?? []))} /></label>
        <label className="grid gap-1">{t('Details')}<Textarea name="description" maxLength={1000} rows={4} /></label>
        {error && <p role="alert" className="text-destructive">{t(error)}</p>}
        <Button type="submit" variant="sport" disabled={busy}>{busy ? t('Publishing…') : t('Publish product')}</Button>
      </form>
    </DialogContent></Dialog>
  </>;
}

/** Owner-only Edit and Remove controls for a listed product. */
export function ManageProduct({ product }: { product: ShopProduct }) {
  const t = useCommunityText();
  const cache = useQueryClient();
  const update = useServerFn(updateShopProduct);
  const remove = useServerFn(deleteShopProduct);
  const { user } = useAccount();
  const [mode, setMode] = useState<'edit' | 'remove' | null>(null);
  const [kept, setKept] = useState<ProductPhoto[]>(product.photos);
  const [added, setAdded] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(task: () => Promise<unknown>) {
    setBusy(true); setError('');
    try { await task(); await cache.invalidateQueries({ queryKey: ['shop-products'] }); setMode(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }
  function submit(form: HTMLFormElement) {
    const f = new FormData(form);
    const parsed = productSchema.safeParse({ title: f.get('title'), price: f.get('price'), stockQuantity: f.get('stockQuantity') ? Number(f.get('stockQuantity')) : null, description: f.get('description'), photoPaths: kept.map(p => p.path) });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check the form.'); return; }
    if (kept.length + added.length > PRODUCT_PHOTO_LIMIT) { setError('Up to 8 photos per product.'); return; }
    if (!user) { setError('Sign in to edit this product.'); return; }
    void run(async () => {
      const fresh = await uploadPhotos(user.id, added);
      try { await update({ data: { id: product.id, product: { ...parsed.data, photoPaths: [...parsed.data.photoPaths, ...fresh] } } }); setAdded([]); }
      catch (e) { if (fresh.length) await supabase.storage.from('member-media').remove(fresh); throw e; }
    });
  }
  return <div className="flex gap-2 mt-2">
    <Button variant="outline" size="sm" onClick={() => { setError(''); setKept(product.photos); setAdded([]); setMode('edit'); }}><Pencil />{t('Edit')}</Button>
    <Button variant="outline" size="sm" onClick={() => { setError(''); setMode('remove'); }}><Trash2 />{t('Remove')}</Button>
    <Dialog open={mode !== null} onOpenChange={o => { if (!o) setMode(null); }}><DialogContent className="phase-dialog">
      {mode === 'edit' ? <>
        <DialogTitle>{t('Edit product')}</DialogTitle>
        <DialogDescription>{t('Changes show everywhere this product appears.')}</DialogDescription>
        <form className="grid gap-3" onSubmit={e => { e.preventDefault(); submit(e.currentTarget); }}>
          <label className="grid gap-1">{t('Product name')}<Input name="title" required maxLength={80} defaultValue={product.title} /></label>
          <label className="grid gap-1">{t('Price (RM)')}<Input name="price" type="number" min={0} step="0.01" required defaultValue={product.price} /></label>
          <label className="grid gap-1">库存数量（留空代表不限库存）<Input name="stockQuantity" type="number" min={0} max={1000000} step="1" placeholder="不限库存" defaultValue={product.stockQuantity ?? ''} /></label>
          <label className="grid gap-1">{t('Details')}<Textarea name="description" maxLength={1000} rows={4} defaultValue={product.description} /></label>
          <div className="grid gap-1"><span>{t('Photos')} ({kept.length + added.length}/8)</span>
            <div className="flex flex-wrap gap-2">{kept.map((p, i) => <div key={p.path} className="relative"><img src={p.url} alt={product.title} className="w-16 h-16 rounded object-cover" />{i === 0 && <span className="absolute bottom-0 left-0 text-[10px] bg-primary text-primary-foreground px-1 rounded">{t('Cover')}</span>}<button type="button" aria-label={t('Remove photo')} className="absolute -top-2 -right-2 rounded-full bg-destructive text-destructive-foreground p-0.5" onClick={() => setKept(kept.filter(k => k.path !== p.path))}><X size={12} /></button></div>)}
            {added.map((f, i) => <span key={i} className="w-16 h-16 rounded border border-dashed grid place-items-center text-[10px] text-muted-foreground px-1 text-center">{f.name.slice(0, 14)}</span>)}</div>
            <Input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label={t('Add or change photos')} onChange={e => { setAdded([...added, ...Array.from(e.target.files ?? [])]); e.target.value = ''; }} />
          </div>
          {error && <p role="alert" className="text-destructive">{t(error)}</p>}
          <Button type="submit" variant="sport" disabled={busy}>{busy ? t('Saving…') : t('Save changes')}</Button>
        </form>
      </> : <>
        <DialogTitle>{t('Remove this product?')}</DialogTitle>
        <DialogDescription>{t('It will disappear from the Store and your profile. This cannot be undone.')}</DialogDescription>
        {error && <p role="alert" className="text-destructive">{t(error)}</p>}
        <div className="flex gap-2 justify-end"><Button variant="outline" onClick={() => setMode(null)}>{t('Cancel')}</Button><Button variant="destructive" disabled={busy} onClick={() => void run(() => remove({ data: { id: product.id } }))}>{busy ? t('Removing…') : t('Remove product')}</Button></div>
      </>}
    </DialogContent></Dialog>
  </div>;
}
