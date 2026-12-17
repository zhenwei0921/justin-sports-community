import { PublishAsSelect, usePublishAuthor } from '@/lib/publish-as';
import { useState, type FormEvent } from 'react';
import { CalendarPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { sports } from '@/lib/catalog';
import { findCity } from '@/lib/geo';
import { LocationPicker } from '@/components/location-picker';
import { useLang } from '@/lib/i18n';
import { hostedEventSchema, usePhaseTwoText, type useArenaEvents } from '@/lib/phase-two';
import { useCommunity } from '@/lib/members';

import { useAccount } from '@/components/account-provider';

export function HostEvent({ onSave, open: controlledOpen, onOpenChange, hideTrigger = false }: { onSave: ReturnType<typeof useArenaEvents>['addDraft']; open?: boolean; onOpenChange?: (open: boolean) => void; hideTrigger?: boolean }) {
  const { requireAccount } = useAccount();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => { if (controlledOpen === undefined) setInternalOpen(next); onOpenChange?.(next); };
  const t = usePhaseTwoText();
  return <>{!hideTrigger && <Button variant="sport" onClick={() => { if (requireAccount()) setOpen(true); }}><CalendarPlus />{t('Host an event')}</Button>}<Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog"><DialogTitle>{t('Host an event')}</DialogTitle><DialogDescription>{t('Your event is published to the Arena and appears on your profile.')}</DialogDescription>{open && <HostForm onSave={onSave} onClose={() => setOpen(false)} />}</DialogContent></Dialog></>;
}
function HostForm({ onSave, onClose }: { onSave: ReturnType<typeof useArenaEvents>['addDraft']; onClose: () => void }) {
  const t = usePhaseTwoText();
  const { me, findMember } = useCommunity(); const author = usePublishAuthor(); const hostName = findMember(author)?.name ?? me?.name ?? '';
  const zh = useLang().lang === 'zh';
  const [region, setRegion] = useState('my-kl');
  const [image, setImage] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function onPhoto(file?: File) {
    if (!file) return;
    setBusy(true); setError('');
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
      const context = canvas.getContext('2d'); if (!context) throw new Error('canvas');
      context.drawImage(img, 0, 0, canvas.width, canvas.height); setImage(canvas.toDataURL('image/jpeg', .7));
    } catch { setError('Choose a valid image.'); } finally { URL.revokeObjectURL(url); setBusy(false); }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError('');
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const result = hostedEventSchema.safeParse({ ...data, image, region: findCity(region)?.name ?? region });
    if (!result.success) { setError('Please check the event details.'); return; }
    setBusy(true); onSave(result.data).then(onClose, () => setError('Could not publish your event. Please try again.')).finally(() => setBusy(false));
  }
  return <form className="phase-form" onSubmit={submit}><PublishAsSelect />
    <label>{t('Event title')}<Input name="title" required maxLength={100} /></label>
    <label>{t('Host name')}<Input name="host" required maxLength={80} key={author} defaultValue={hostName} /></label>
    <div className="phase-form-row"><label>{t('Activity')}<select name="kind" aria-label={t('Activity')}><option value="activity">{t('Activity')}</option><option value="tournament">{t('Tournament')}</option><option value="class">{t('Class')}</option><option value="programme">{t('Programme')}</option></select></label><label>{t('Sport')}<select name="sport" aria-label={t('Sport')}>{sports.map(s => <option key={s.id} value={s.id}>{t(s.name)}</option>)}</select></label></div>
    <label>{t('Date and time')}<Input name="date" type="datetime-local" required /></label>
    <label>{t('End time (optional)')}<Input name="endsAt" type="datetime-local" /><small className="text-muted-foreground">{t('Leave empty to end at 23:59 that day.')}</small></label>
    <div className="phase-form-row"><label>{t('Region')}<LocationPicker value={region} onChange={setRegion} zh={zh} allowAnywhere={false} citiesOnly label={t('Region')} /></label><label>{t('Location')}<Input name="place" required maxLength={160} /></label></div>
    <div className="phase-form-row"><label>{t('Capacity')}<Input name="spots" type="number" min={1} step={1} required defaultValue={20} /></label><label>{t('Price (RM)')}<Input name="price" type="number" min={0} step="0.01" required defaultValue={0} /></label></div>
    <label>{t('Description')}<Textarea name="description" required maxLength={1500} /></label>
    <label>{t('Cover photo')}<Input type="file" accept="image/*" onChange={e => { void onPhoto(e.target.files?.[0]); }} /></label>
    {image && <img className="checkout-photo" src={image} alt={t('Cover photo')} />}
    {error && <p role="alert" className="text-destructive">{t(error)}</p>}
    <Button type="submit" disabled={busy}>{t('Save event preview')}</Button>
  </form>;
}