import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { sports } from '@/lib/catalog';
import { findCity } from '@/lib/geo';
import { LocationPicker } from '@/components/location-picker';
import { createClubSchema } from '@/lib/member-clubs';
import { createMemberClub } from '@/lib/member-clubs.functions';

export function CreateClub({ open: controlledOpen, onOpenChange, hideTrigger = false }: { open?: boolean; onOpenChange?: (open: boolean) => void; hideTrigger?: boolean } = {}) {
  const { requireAccount, actor } = useAccount();
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => { if (controlledOpen === undefined) setInternalOpen(next); onOpenChange?.(next); };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [region, setRegion] = useState('my-kl');
  const save = useServerFn(createMemberClub);
  const cache = useQueryClient();
  const navigate = useNavigate();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const result = createClubSchema.safeParse({ ...Object.fromEntries(new FormData(e.currentTarget)), region: findCity(region)?.name ?? region });
    if (!result.success) { setError(t('Please check the club details.', '请检查社团资料。')); return; }
    setBusy(true); setError('');
    try {
      const club = await save({ data: { ...result.data, ...(actor ? { identity: actor } : {}) } });
      await Promise.all([cache.invalidateQueries({ queryKey: ['member-clubs'] }), cache.invalidateQueries({ queryKey: ['my-clubs'] }), cache.invalidateQueries({ queryKey: ['profile-clubs'] })]);
      setOpen(false);
      await navigate({ to: '/merchants/$id', params: { id: club.id } });
    } catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); }
    finally { setBusy(false); }
  }
  return <>{!hideTrigger && <Button variant="sportOutline" onClick={() => { if (requireAccount()) { setError(''); setOpen(true); } }}><Users />{t('Create a club', '创建社团')}</Button>}
    <Dialog open={open} onOpenChange={v => { if (!busy) setOpen(v); }}><DialogContent className="phase-dialog"><DialogTitle>{t('Create a club', '创建社团')}</DialogTitle><DialogDescription>{t('Your club or academy', '你的社团或学院')}</DialogDescription>
      <form className="phase-form" onSubmit={submit}>
        <label>{t('Name', '名称')}<Input name="name" required minLength={2} maxLength={80} /></label>
        <div className="phase-form-row"><label>{t('Type', '类型')}<select name="kind"><option value="club">{t('Club', '社团')}</option><option value="academy">{t('Academy', '学院')}</option></select></label><label>{t('Sport', '运动')}<select name="sport">{sports.map(s => <option key={s.id} value={s.id}>{lang === 'zh' ? s.zh || s.name : s.name}</option>)}</select></label></div>
        <label>{t('Region', '地区')}<LocationPicker value={region} onChange={setRegion} zh={lang === 'zh'} allowAnywhere={false} citiesOnly label={t('Region', '地区')} /></label>
        <label>{t('Introduction', '简介')}<Textarea name="bio" maxLength={600} rows={3} /></label>
        <label>{t('Address', '地址')}<Input name="address" maxLength={160} /></label>
        <label>{t('Opening hours', '开放时间')}<Input name="hours" maxLength={120} /></label>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Button variant="sport" type="submit" disabled={busy}>{busy ? t('Creating…', '创建中…') : t('Create', '创建')}</Button>
      </form>
    </DialogContent></Dialog></>;
}