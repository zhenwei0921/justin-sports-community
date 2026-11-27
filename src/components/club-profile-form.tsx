import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { Pencil, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useAccount } from './account-provider';
import { LocationPicker } from './location-picker';
import { useLang } from '@/lib/i18n';
import { sports } from '@/lib/catalog';
import { findCity } from '@/lib/geo';
import { createClubSchema, type MemberClub } from '@/lib/member-clubs';
import { createMemberClub, updateMemberClub } from '@/lib/member-clubs.functions';
import { compressCommunityPhoto } from '@/lib/community-media';
import { supabase } from '@/integrations/supabase/client';

function usePhotoPreview(file: File | null, saved: string) {
  const [url, setUrl] = useState(saved);
  useEffect(() => { if (!file) { setUrl(saved); return; } const src = URL.createObjectURL(file); setUrl(src); return () => URL.revokeObjectURL(src); }, [file, saved]);
  return url;
}
export function ClubProfileForm({ club, onDone }: { club?: MemberClub; onDone: () => void }) {
  const { user, actor } = useAccount(); const zh = useLang().lang === 'zh'; const t = (en: string, cn: string) => zh ? cn : en;
  const [region, setRegion] = useState(club?.region ?? 'my-kl'); const [logo, setLogo] = useState<File | null>(null); const [cover, setCover] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false); const [removeCover, setRemoveCover] = useState(false);
  const logoPreview = usePhotoPreview(logo, removeLogo ? '' : club?.logo ?? ''); const coverPreview = usePhotoPreview(cover, removeCover ? '' : club?.cover ?? '');
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const create = useServerFn(createMemberClub); const update = useServerFn(updateMemberClub); const cache = useQueryClient(); const navigate = useNavigate(); const router = useRouter();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!user || busy) return;
    const parsed = createClubSchema.safeParse({ ...Object.fromEntries(new FormData(e.currentTarget)), region: findCity(region)?.name ?? region });
    if (!parsed.success) { setError(t('Please check the club details.', '请检查俱乐部资料。')); return; }
    setBusy(true); setError(''); const uploads: string[] = []; let saved = false;
    async function photo(file: File | null, previous: string) { if (!file || !user) return previous; const source = await compressCommunityPhoto(file); const blob = await (await fetch(source)).blob(); const path = `${user.id}/clubs/${crypto.randomUUID()}.jpg`; const r = await supabase.storage.from('member-media').upload(path, blob, { contentType: 'image/jpeg', upsert: false }); if (r.error) throw new Error('Photo upload failed.'); uploads.push(path); return path; }
    try {
      const data = { ...parsed.data, logo_path: await photo(logo, removeLogo ? '' : club?.logoPath ?? ''), cover_path: await photo(cover, removeCover ? '' : club?.coverPath ?? '') };
      const result = club ? await update({ data: { ...data, id: club.id } }) : await create({ data: { ...data, identity: actor } }); saved = true;
      await Promise.all(['member-clubs', 'member-club', 'owned-clubs', 'my-clubs', 'profile-clubs', 'cloud-posts', 'inbox', 'profile-details'].map(k => cache.invalidateQueries({ queryKey: [k] })));
      await router.invalidate(); onDone(); if (!club) await navigate({ to: '/merchants/$id', params: { id: result.id } });
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); }
    finally { if (!saved && uploads.length) await supabase.storage.from('member-media').remove(uploads); setBusy(false); }
  }
  return <form className="phase-form" onSubmit={submit}>
    <div className="grid gap-3"><label>{t('Club logo', '俱乐部 Logo')}{logoPreview && <img src={logoPreview} alt="Club logo" className="h-20 w-20 rounded-full object-cover my-2" />}<Input aria-label="Club logo file" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { setLogo(e.target.files?.[0] ?? null); setRemoveLogo(false); }} /></label>{logoPreview && <Button type="button" variant="ghost" disabled={busy} onClick={() => { setLogo(null); setRemoveLogo(true); }}>{t('Remove logo', '移除 Logo')}</Button>}
    <label>{t('Cover photo', '封面照片')}{coverPreview && <img src={coverPreview} alt="Club cover" className="aspect-[3/1] w-full object-cover my-2 rounded-md" />}<Input aria-label="Club cover file" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { setCover(e.target.files?.[0] ?? null); setRemoveCover(false); }} /></label>{coverPreview && <Button type="button" variant="ghost" disabled={busy} onClick={() => { setCover(null); setRemoveCover(true); }}>{t('Remove cover', '移除封面')}</Button>}</div>
    <label>{t('Name', '名称')}<Input name="name" required minLength={2} maxLength={80} defaultValue={club?.name} /></label>
    <div className="phase-form-row"><label>{t('Type', '类型')}<select name="kind" defaultValue={club?.kind ?? 'club'}><option value="club">Club</option><option value="academy">Academy</option></select></label><label>{t('Sport', '运动')}<select name="sport" defaultValue={club?.sport ?? 'badminton'}>{sports.map(s => <option key={s.id} value={s.id}>{zh ? s.zh || s.name : s.name}</option>)}</select></label></div>
    <label>{t('Region', '地区')}<LocationPicker value={region} onChange={setRegion} zh={zh} allowAnywhere={false} citiesOnly label={t('Region', '地区')} /></label>
    <label>{t('Introduction', '简介')}<Textarea aria-label="Club introduction" name="bio" maxLength={600} rows={3} defaultValue={club?.bio} /></label>
    <label>{t('Address', '地址')}<Input name="address" maxLength={160} defaultValue={club?.address} /></label><label>{t('Opening hours', '开放时间')}<Input name="hours" maxLength={120} defaultValue={club?.hours} /></label>
    {error && <p role="alert" className="text-destructive">{error}</p>}<div className="flex gap-3"><Button variant="sport" type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}{t(club ? 'Save club profile' : 'Create', club ? '保存俱乐部资料' : '创建')}</Button><Button type="button" variant="outline" disabled={busy} onClick={onDone}>{t('Cancel', '取消')}</Button></div>
  </form>;
}
export function EditClubButton({ club }: { club: MemberClub }) {
  const [open, setOpen] = useState(false); const zh = useLang().lang === 'zh';
  return <><Button variant="outline" onClick={() => setOpen(true)}><Pencil />{zh ? '编辑俱乐部资料' : 'Edit club profile'}</Button><Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog"><DialogTitle>{zh ? '编辑俱乐部资料' : 'Edit club profile'}</DialogTitle>{open && <ClubProfileForm club={club} onDone={() => setOpen(false)} />}</DialogContent></Dialog></>;
}
