import { useEffect, useState, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useRouter } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAccount } from '@/components/account-provider';
import { compressCommunityPhoto } from '@/lib/community-media';
import { getCommunityBrand, saveCommunityBrand } from '@/lib/member-clubs.functions';
import { supabase } from '@/integrations/supabase/client';

/** Which clubs their owner is currently speaking for; kept for the visit so chat and posts agree. */
const speaking = new Set<string>();
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

/** The owner of a member-created club may post and chat in its community under the club's name. */
export function useClubVoice(clubId: string, allowed: boolean) {
  const on = useSyncExternalStore(subscribe, () => speaking.has(clubId), () => false);
  const set = (next: boolean) => { if (next) speaking.add(clubId); else speaking.delete(clubId); listeners.forEach(fn => fn()); };
  return { asClub: allowed && on, set };
}

export function ClubVoiceToggle({ clubId, clubName, zh }: { clubId: string; clubName: string; zh: boolean }) {
  const { asClub, set } = useClubVoice(clubId, true);
  return <div className="cc-voice" role="group" aria-label={zh ? '发言身份' : 'Post as'}>
    <span>{zh ? '发言身份' : 'Post as'}</span>
    <button type="button" aria-pressed={!asClub} onClick={() => set(false)}>{zh ? '我自己' : 'Myself'}</button>
    <button type="button" aria-pressed={asClub} onClick={() => set(true)}><span className="truncate">{clubName}</span></button>
  </div>;
}

function usePreview(file: File | null, saved: string) {
  const [url, setUrl] = useState(saved);
  useEffect(() => { if (!file) { setUrl(saved); return; } const src = URL.createObjectURL(file); setUrl(src); return () => URL.revokeObjectURL(src); }, [file, saved]);
  return url;
}

/** Community-only logo and cover: saved apart from the club's merchant page, which keeps its own pictures. */
export function CommunityBrandEditor({ clubId, zh }: { clubId: string; zh: boolean }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const { user } = useAccount();
  const load = useServerFn(getCommunityBrand), save = useServerFn(saveCommunityBrand);
  const qc = useQueryClient(); const router = useRouter();
  const brand = useQuery({ queryKey: ['community-brand', clubId], queryFn: () => load({ data: { id: clubId } }) });
  const [logo, setLogo] = useState<File | null>(null); const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false); const [note, setNote] = useState(''); const [error, setError] = useState('');
  const logoUrl = usePreview(logo, brand.data?.logo ?? ''); const coverUrl = usePreview(cover, brand.data?.cover ?? '');
  async function submit() {
    if (!user || busy || !brand.data || (!logo && !cover)) return;
    setBusy(true); setError(''); setNote(''); const uploads: string[] = []; let saved = false;
    async function photo(file: File | null, previous: string) {
      if (!file || !user) return previous;
      const blob = await (await fetch(await compressCommunityPhoto(file))).blob();
      const path = `${user.id}/clubs/${crypto.randomUUID()}.jpg`;
      const r = await supabase.storage.from('member-media').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (r.error) throw new Error(t('Photo upload failed. Please try again.', '照片上传失败，请重试。'));
      uploads.push(path); return path;
    }
    try {
      await save({ data: { clubId, logo_path: await photo(logo, brand.data.logoPath), cover_path: await photo(cover, brand.data.coverPath) } });
      saved = true; setLogo(null); setCover(null);
      await qc.invalidateQueries({ queryKey: ['community-brand', clubId] }); await router.invalidate();
      setNote(t('Community pictures updated.', '社群图片已更新。'));
    } catch (e) { setError(e instanceof Error ? e.message : t('Could not save. Please try again.', '保存失败，请重试。')); }
    finally { if (!saved && uploads.length) await supabase.storage.from('member-media').remove(uploads); setBusy(false); }
  }
  return <div className="grid gap-3">
    <h3 className="font-display text-xl">{t('Community logo & cover', '社群头像与封面')}</h3>
    <p className="text-sm text-muted-foreground">{t('Shown only on this community page. Your club page keeps its own logo and cover.', '只用于这个社群页面，俱乐部主页的 Logo 和封面保持不变。')}</p>
    {brand.error && <p role="alert" className="text-destructive">{brand.error.message}</p>}
    <label className="grid gap-2 text-sm">{t('Community logo', '社群头像')}{logoUrl && <img src={logoUrl} alt="" className="h-20 w-20 rounded-full object-cover" />}<Input aria-label={t('Community logo file', '社群头像文件')} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { setLogo(e.target.files?.[0] ?? null); setNote(''); }} /></label>
    <label className="grid gap-2 text-sm">{t('Community cover', '社群封面')}{coverUrl && <img src={coverUrl} alt="" className="aspect-[3/1] w-full rounded-md object-cover" />}<Input aria-label={t('Community cover file', '社群封面文件')} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { setCover(e.target.files?.[0] ?? null); setNote(''); }} /></label>
    {error && <p role="alert" className="text-destructive">{error}</p>}{note && <p role="status" className="text-sm text-primary">{note}</p>}
    <div><Button variant="sport" disabled={busy || !brand.data || (!logo && !cover)} onClick={() => void submit()}>{busy && <Loader2 className="animate-spin" />}{t('Save community pictures', '保存社群图片')}</Button></div>
  </div>;
}
