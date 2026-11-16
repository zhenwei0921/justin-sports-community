import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAccount } from '@/components/account-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { isManagedPage, pageProfileSchema, type PageProfile } from '@/lib/managed-pages';
import { useLang } from '@/lib/i18n';

/** Public JustIn Sports edits for managed pages, keyed by page ID. */
export function usePageOverrides() {
  const q = useQuery({ queryKey: ['managed-page-profiles'], staleTime: 60000, queryFn: async () => {
    const { data, error } = await supabase.from('managed_page_profiles').select('page_key,name,headline,bio');
    if (error) throw error;
    return data ?? [];
  } });
  return new Map<string, PageProfile>((q.data ?? []).map(r => [r.page_key, { name: r.name, headline: r.headline, bio: r.bio }]));
}

export function EditManagedPageButton({ id, current, showHeadline = true }: { id: string; current: PageProfile; showHeadline?: boolean }) {
  const { identity } = useAccount();
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const cache = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (identity !== 'justin-sports' || !isManagedPage(id)) return null;
  async function submit(form: HTMLFormElement) {
    const f = new FormData(form);
    const parsed = pageProfileSchema.safeParse({ name: f.get('name') ?? '', headline: f.get('headline') ?? '', bio: f.get('bio') ?? '' });
    if (!parsed.success) { setError(t('Please shorten the text.', '文字太长，请缩短。')); return; }
    setBusy(true); setError('');
    const { data: auth } = await supabase.auth.getUser();
    const { error: e } = await supabase.from('managed_page_profiles').upsert({ page_key: id, ...parsed.data, updated_by: auth.user?.id ?? '', updated_at: new Date().toISOString() });
    setBusy(false);
    if (e) { setError(t('Changes could not be saved.', '无法保存修改。')); return; }
    await cache.invalidateQueries({ queryKey: ['managed-page-profiles'] });
    setOpen(false);
  }
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}><Pencil size={17} />{t('Edit page', '编辑主页')}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog">
      <DialogTitle>{t('Edit page', '编辑主页')}</DialogTitle>
      <DialogDescription>{t('Changes appear everywhere this page is shown.', '修改会同步到所有显示此主页的地方。')}</DialogDescription>
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
        <label className="grid gap-1 text-sm font-semibold">{t('Name', '名称')}<Input name="name" maxLength={80} defaultValue={current.name} /></label>
        {showHeadline && <label className="grid gap-1 text-sm font-semibold">{t('Headline', '身份标签')}<Input name="headline" maxLength={80} defaultValue={current.headline} /></label>}
        <label className="grid gap-1 text-sm font-semibold">{t('Bio', '简介')}<Textarea name="bio" maxLength={1000} rows={5} defaultValue={current.bio} /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" variant="sport" disabled={busy}>{busy ? t('Saving…', '保存中…') : t('Save', '保存')}</Button>
      </form>
    </DialogContent></Dialog>
  </>;
}
