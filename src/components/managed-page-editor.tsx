import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, ImageIcon, Pencil, RotateCcw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAccount } from '@/components/account-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { isManagedPage, pageProfileSchema, validPageImagePath, type PageOverride, type PageProfile } from '@/lib/managed-pages';
import { useLang } from '@/lib/i18n';

type Row = { page_key: string; name: string; headline: string; bio: string; avatar_path: string; cover_path: string };

/** Public JustIn Sports edits for managed pages (text plus signed logo/cover URLs), keyed by page ID. */
export function usePageOverrides() {
  const q = useQuery({ queryKey: ['managed-page-profiles'], staleTime: 60000, queryFn: async () => {
    const { data, error } = await supabase.from('managed_page_profiles').select('page_key,name,headline,bio,avatar_path,cover_path');
    if (error) throw error;
    const rows = (data ?? []) as Row[];
    const paths = rows.flatMap(r => [r.avatar_path, r.cover_path]).filter(Boolean);
    const urls = new Map<string, string>();
    if (paths.length) {
      const signed = await supabase.storage.from('member-media').createSignedUrls(paths, 3600);
      for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
    }
    return rows.map(r => ({ ...r, avatar: urls.get(r.avatar_path) ?? '', cover: urls.get(r.cover_path) ?? '' }));
  } });
  return new Map<string, PageOverride & { avatarPath: string; coverPath: string }>((q.data ?? []).map(r => [r.page_key, { name: r.name, headline: r.headline, bio: r.bio, avatar: r.avatar, cover: r.cover, avatarPath: r.avatar_path, coverPath: r.cover_path }]));
}

const MAX = 10 * 1024 * 1024;
async function uploadPagePhoto(file: File, userId: string, pageId: string) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z]/g, '');
  const path = `${userId}/managed-pages/${pageId}/${crypto.randomUUID()}.${['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg'}`;
  const up = await supabase.storage.from('member-media').upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false });
  if (up.error) throw new Error('The photo could not be uploaded.');
  return path;
}

export function EditManagedPageButton({ id, current, showHeadline = true, image = '' }: { id: string; current: PageProfile; showHeadline?: boolean; image?: string }) {
  const { identity, user } = useAccount();
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const cache = useQueryClient();
  const saved = usePageOverrides().get(id);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [avatar, setAvatar] = useState<File | null | 'reset'>(null);
  const [cover, setCover] = useState<File | null | 'reset'>(null);
  if (identity !== 'justin-sports' || !isManagedPage(id)) return null;
  const preview = (f: File | null | 'reset', savedUrl: string | undefined, original: string) => f === 'reset' ? original : f ? URL.createObjectURL(f) : savedUrl || original;
  const pick = (set: (f: File) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (!f.type.startsWith('image/') || f.size > MAX) { setError(t('Choose a JPG, PNG or WebP photo up to 10 MB.', '请选择 10 MB 以内的 JPG、PNG 或 WebP 照片。')); return; } setError(''); set(f); };
  async function submit(form: HTMLFormElement) {
    const f = new FormData(form);
    const parsed = pageProfileSchema.safeParse({ name: f.get('name') ?? '', headline: f.get('headline') ?? '', bio: f.get('bio') ?? '' });
    if (!parsed.success) { setError(t('Please shorten the text.', '文字太长，请缩短。')); return; }
    if (!user) { setError(t('Please sign in again.', '请重新登录。')); return; }
    setBusy(true); setError('');
    const uploaded: string[] = [];
    try {
      const avatarPath = avatar === 'reset' ? '' : avatar ? (uploaded[uploaded.push(await uploadPagePhoto(avatar, user.id, id)) - 1] ?? '') : saved?.avatarPath ?? '';
      const coverPath = cover === 'reset' ? '' : cover ? (uploaded[uploaded.push(await uploadPagePhoto(cover, user.id, id)) - 1] ?? '') : saved?.coverPath ?? '';
      // Photos uploaded by another admin stay in place unless replaced.
      if (avatar && avatar !== 'reset' && !validPageImagePath(avatarPath, user.id, id)) throw new Error('This photo is not allowed.');
      const { error: e } = await supabase.from('managed_page_profiles').upsert({ page_key: id, ...parsed.data, avatar_path: avatarPath, cover_path: coverPath, updated_by: user.id, updated_at: new Date().toISOString() });
      if (e) throw new Error(t('Changes could not be saved.', '无法保存修改。'));
      uploaded.length = 0;
      await Promise.all([cache.invalidateQueries({ queryKey: ['managed-page-profiles'] }), cache.invalidateQueries({ queryKey: ['inbox'] }), cache.invalidateQueries({ queryKey: ['groups'] })]);
      setAvatar(null); setCover(null); setOpen(false);
    } catch (err) { setError(err instanceof Error ? err.message : t('Changes could not be saved.', '无法保存修改。')); }
    finally { if (uploaded.length) void supabase.storage.from('member-media').remove(uploaded); setBusy(false); }
  }
  const avatarUrl = preview(avatar, saved?.avatar, image);
  const coverUrl = preview(cover, saved?.cover, '');
  return <>
    <Button variant="outline" onClick={() => setOpen(true)}><Pencil size={17} />{t('Edit page', '编辑主页')}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog max-h-[90dvh] overflow-y-auto">
      <DialogTitle>{t('Edit page', '编辑主页')}</DialogTitle>
      <DialogDescription>{t('Changes appear everywhere this page is shown.', '修改会同步到所有显示此主页的地方。')}</DialogDescription>
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
        <div className="grid gap-2">
          <span className="text-sm font-semibold">{t('Cover photo', '封面照片')}</span>
          <label className="relative grid aspect-[3/1] cursor-pointer place-items-center overflow-hidden rounded-md border border-dashed border-border bg-muted">
            {coverUrl ? <img src={coverUrl} alt="" className="h-full w-full object-cover" /> : <span className="flex items-center gap-2 text-sm text-muted-foreground"><ImageIcon size={18} />{t('Add a cover photo', '添加封面照片')}</span>}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={t('Cover photo file', '封面照片文件')} onChange={pick(setCover)} />
          </label>
          {(saved?.coverPath || cover) && cover !== 'reset' && <Button type="button" size="sm" variant="ghost" className="justify-self-start" onClick={() => setCover('reset')}><RotateCcw size={14} />{t('Remove cover', '移除封面')}</Button>}
        </div>
        <div className="flex items-center gap-4">
          <label className="relative grid h-20 w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full bg-muted">
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : <Camera className="text-primary" />}
            <span className="absolute bottom-0 right-0 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground"><Camera size={14} /></span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={t('Logo or avatar file', 'Logo 或头像文件')} onChange={pick(setAvatar)} />
          </label>
          <div className="grid gap-1 text-sm"><span className="font-semibold">{t('Logo / avatar', 'Logo / 头像')}</span><span className="text-muted-foreground">{t('JPG, PNG or WebP, up to 10 MB.', 'JPG、PNG 或 WebP，最大 10 MB。')}</span>
            {(saved?.avatarPath || avatar) && avatar !== 'reset' && <Button type="button" size="sm" variant="ghost" className="justify-self-start px-0" onClick={() => setAvatar('reset')}><RotateCcw size={14} />{t('Restore original', '恢复原图')}</Button>}
          </div>
        </div>
        <label className="grid gap-1 text-sm font-semibold">{t('Name', '名称')}<Input name="name" maxLength={80} defaultValue={current.name} /></label>
        {showHeadline && <label className="grid gap-1 text-sm font-semibold">{t('Headline', '身份标签')}<Input name="headline" maxLength={80} defaultValue={current.headline} /></label>}
        <label className="grid gap-1 text-sm font-semibold">{t('Bio', '简介')}<Textarea name="bio" maxLength={1000} rows={5} defaultValue={current.bio} /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" variant="sport" disabled={busy}>{busy ? t('Saving…', '保存中…') : t('Save', '保存')}</Button>
      </form>
    </DialogContent></Dialog>
  </>;
}
