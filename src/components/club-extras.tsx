import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { CalendarDays, CalendarPlus, Globe, ImagePlus, Lock, MapPin, Pencil, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { arenaEvents, sports, type ArenaEvent } from '@/lib/catalog';
import { listClubEvents, saveClubEvent, removeClubEvent } from '@/lib/hosted-events.functions';
import { eventOffer, hostedEventSchema, type Offer } from '@/lib/phase-two';
import { findCity } from '@/lib/geo';
import { LocationPicker } from '@/components/location-picker';
import { QuickCheckout } from '@/components/quick-checkout';
import { loadClubForum } from '@/lib/club-chat.functions';
import { useAccount } from '@/components/account-provider';
import { EnlargablePhoto } from '@/components/photo-viewer';

type ClubEvent = ArenaEvent & { membersOnly?: boolean; canEdit?: boolean };
const isStamp = (d: string) => /^\d{4}-\d{2}-\d{2}T/.test(d);

async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const scale = Math.min(1, 800 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('canvas');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height); return canvas.toDataURL('image/jpeg', .7);
  } finally { URL.revokeObjectURL(url); }
}

export function ClubEvents({ clubId, clubName, zh }: { clubId: string; clubName: string; zh: boolean }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const qc = useQueryClient();
  const { actor: identity } = useAccount();
  const list = useServerFn(listClubEvents), remove = useServerFn(removeClubEvent);
  const hosted = useQuery({ queryKey: ['hosted-events', 'club', clubId, identity], queryFn: () => list({ data: { clubId, identity } }), enabled: !!identity });
  const [now] = useState(() => Date.now());
  const [detail, setDetail] = useState<ClubEvent | null>(null);
  const [form, setForm] = useState<ClubEvent | 'new' | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [error, setError] = useState('');
  const all: ClubEvent[] = [...(hosted.data?.events ?? []), ...arenaEvents.filter(e => e.merchantId === clubId)];
  const when = (e: ArenaEvent) => Date.parse(e.date);
  const show = (d: string) => isStamp(d) ? new Date(d).toLocaleString(zh ? 'zh-CN' : 'en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : d;
  const groups = [
    { title: t('Upcoming', '即将开始'), items: all.filter(e => when(e) >= now).sort((a, b) => when(a) - when(b)) },
    { title: t('Regular sessions', '固定场次'), items: all.filter(e => Number.isNaN(when(e))) },
    { title: t('Past', '已结束'), items: all.filter(e => when(e) < now).sort((a, b) => when(b) - when(a)) },
  ].filter(g => g.items.length);
  const refresh = () => qc.invalidateQueries({ queryKey: ['hosted-events'] });
  if (hosted.isLoading) return <p>{t('Loading…', '加载中…')}</p>;
  const scope = (e: ClubEvent) => e.membersOnly ? <span className="cc-scope is-private"><Lock size={11} />{t('Members only', '仅限成员')}</span> : <span className="cc-scope"><Globe size={11} />{t('Open to all', '公开')}</span>;
  return <div className="grid gap-5">
    {hosted.data?.canHost && <Button variant="sport" size="sm" className="justify-self-start" onClick={() => setForm('new')}><CalendarPlus />{t('Host an event', '发布活动')}</Button>}
    {groups.map(g => <section key={g.title} className="grid gap-2"><h3 className="cc-group-title">{g.title}<small>{g.items.length}</small></h3>
      <ul className="grid gap-2">{g.items.map(e => <li key={e.id}><button type="button" className="cc-event" onClick={() => { setError(''); setDetail(e); }}>
        {e.image ? <img src={e.image} alt="" loading="lazy" /> : <span className="cc-event-ph"><CalendarDays /></span>}
        <span className="grid min-w-0 gap-0.5 text-left"><strong className="block truncate">{e.title}</strong><span className="cc-event-line"><CalendarDays size={13} />{show(e.date)}</span><span className="cc-event-line"><MapPin size={13} /><span className="truncate">{e.place}</span></span>{scope(e)}</span>
        <span className="cc-event-price">{e.price ? `RM ${e.price}` : t('Free', '免费')}</span>
      </button></li>)}</ul></section>)}
    {!groups.length && <p className="text-muted-foreground">{t('No sessions or events scheduled yet.', '暂时没有活动或赛事安排。')}</p>}
    <Drawer open={!!detail} onOpenChange={o => !o && setDetail(null)}><DrawerContent className="cc-event-detail">{detail && <>
      {detail.image && <img src={detail.image} alt="" />}
      <DrawerTitle>{detail.title}</DrawerTitle>
      <DrawerDescription className="flex flex-wrap items-center gap-2">{scope(detail)}{detail.host && <span>{t('Hosted by', '主办')} {detail.host}</span>}</DrawerDescription>
      <ul className="cc-event-facts">
        <li><CalendarDays size={16} />{show(detail.date)}</li>
        <li><MapPin size={16} />{detail.place} · {detail.region}</li>
        <li><Users size={16} />{detail.spots} {t('spots', '个名额')} · {detail.price ? `RM ${detail.price}` : t('Free', '免费')}</li>
      </ul>
      <p className="whitespace-pre-wrap text-sm">{detail.description}</p>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button variant="sport" onClick={() => { const e = detail; setDetail(null); setOffer(eventOffer(e)); }}>{detail.price ? t('Register & pay', '报名并支付') : t('Register', '立即报名')}</Button>
      {detail.canEdit && <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => { const e = detail; setDetail(null); setForm(e); }}><Pencil />{t('Edit event', '编辑活动')}</Button>
        <Button variant="outline" className="text-destructive" onClick={() => { const e = detail; if (!window.confirm(t('Delete this event?', '确定删除这个活动？'))) return; remove({ data: { clubId, identity, id: e.id } }).then(() => { setDetail(null); return refresh(); }, () => setError(t('This event could not be deleted.', '无法删除这个活动。'))); }}><Trash2 />{t('Delete', '删除')}</Button>
      </div>}
    </>}</DrawerContent></Drawer>
    <Dialog open={!!form} onOpenChange={o => !o && setForm(null)}><DialogContent className="phase-dialog">
      <DialogTitle>{form === 'new' ? t('Host a club event', '发布俱乐部活动') : t('Edit event', '编辑活动')}</DialogTitle>
      <DialogDescription>{t('Choose who can see it: everyone, or members of this club only.', '选择谁能看到：所有人，或仅限本俱乐部成员。')}</DialogDescription>
      {form && <EventForm key={form === 'new' ? 'new' : form.id} clubId={clubId} clubName={clubName} zh={zh} event={form === 'new' ? null : form} onDone={() => { setForm(null); void refresh(); }} />}
    </DialogContent></Dialog>
    <QuickCheckout offer={offer} onClose={() => setOffer(null)} />
  </div>;
}

function EventForm({ clubId, clubName, zh, event, onDone }: { clubId: string; clubName: string; zh: boolean; event: ClubEvent | null; onDone: () => void }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const { actor: identity } = useAccount();
  const save = useServerFn(saveClubEvent);
  const [region, setRegion] = useState(() => findCity(event?.region)?.id ?? 'my-kl');
  const [image, setImage] = useState(event?.image);
  const [membersOnly, setMembersOnly] = useState(event?.membersOnly ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError('');
    const parsed = hostedEventSchema.safeParse({ ...Object.fromEntries(new FormData(e.currentTarget)), host: clubName, ...(image ? { image } : {}), region: findCity(region)?.name ?? region });
    if (!parsed.success) { setError(t('Please check the event details.', '请检查活动资料。')); return; }
    setBusy(true);
    save({ data: { clubId, identity, ...(event ? { id: event.id } : {}), membersOnly, event: parsed.data } }).then(onDone, (err: unknown) => setError(err instanceof Error ? err.message : t('Please try again.', '请重试。'))).finally(() => setBusy(false));
  }
  return <form className="phase-form" onSubmit={submit}>
    <label>{t('Event title', '活动名称')}<Input name="title" required maxLength={100} defaultValue={event?.title} /></label>
    <div className="cc-scope-pick" role="radiogroup" aria-label={t('Who can join', '参与范围')}>
      <button type="button" role="radio" aria-checked={!membersOnly} onClick={() => setMembersOnly(false)}><Globe size={16} /><span><strong>{t('Open to all', '公开加入')}</strong><small>{t('Shown on the club page and Arena.', '显示在俱乐部主页和 Arena。')}</small></span></button>
      <button type="button" role="radio" aria-checked={membersOnly} onClick={() => setMembersOnly(true)}><Lock size={16} /><span><strong>{t('Members only', '仅限成员')}</strong><small>{t('Only joined members can see it.', '只有已加入的成员能看到。')}</small></span></button>
    </div>
    <div className="phase-form-row"><label>{t('Type', '类型')}<select name="kind" defaultValue={event?.kind === 'tournament' ? 'tournament' : 'activity'}><option value="activity">{t('Activity', '活动')}</option><option value="tournament">{t('Tournament', '比赛')}</option></select></label><label>{t('Sport', '运动')}<select name="sport" defaultValue={event?.sport ?? sports[0]?.id}>{sports.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div>
    <label>{t('Date and time', '日期与时间')}<Input name="date" type="datetime-local" required defaultValue={event && isStamp(event.date) ? event.date.slice(0, 16) : undefined} /></label>
    <div className="phase-form-row"><label>{t('City', '城市')}<LocationPicker value={region} onChange={setRegion} zh={zh} allowAnywhere={false} citiesOnly label={t('City', '城市')} /></label><label>{t('Venue', '地点')}<Input name="place" required maxLength={160} defaultValue={event?.place} /></label></div>
    <div className="phase-form-row"><label>{t('Capacity', '名额')}<Input name="spots" type="number" min={1} step={1} required defaultValue={event?.spots ?? 20} /></label><label>{t('Price (RM)', '费用 (RM)')}<Input name="price" type="number" min={0} step="0.01" required defaultValue={event?.price ?? 0} /></label></div>
    <label>{t('Description', '活动介绍')}<Textarea name="description" required maxLength={1500} defaultValue={event?.description} /></label>
    <label>{t('Cover photo', '封面图')}<Input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) { setBusy(true); shrinkPhoto(f).then(setImage, () => setError(t('Choose a valid image.', '请选择有效的图片。'))).finally(() => setBusy(false)); } }} /></label>
    {image && <img className="checkout-photo" src={image} alt="" />}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Button type="submit" variant="sport" disabled={busy}>{event ? t('Save changes', '保存修改') : t('Publish event', '发布活动')}</Button>
  </form>;
}

export function ClubLibrary({ clubId, zh, canUpload, onAdd }: { clubId: string; zh: boolean; canUpload: boolean; onAdd: () => void }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const { actor: identity } = useAccount();
  const load = useServerFn(loadClubForum);
  const forum = useQuery({ queryKey: ['club-forum', clubId, identity], queryFn: () => load({ data: { clubId, identity } }), enabled: !!identity });
  const photos = (forum.data ?? []).flatMap(p => p.photos.map(src => ({ src, caption: p.title })));
  return <div className="grid gap-3">
    <div className="flex items-center justify-between gap-2"><p className="text-sm text-muted-foreground">{photos.length} {t('photos shared by the community', '张社群照片')}</p>{canUpload && <Button size="sm" variant="sport" onClick={onAdd}><ImagePlus />{t('Add photos', '上传照片')}</Button>}</div>
    {forum.isLoading ? <p>{t('Loading…', '加载中…')}</p> : forum.error ? <p className="text-muted-foreground">{t('Join this club to see its library.', '加入社团后即可查看资料馆。')}</p> : photos.length ? <div className="cc-library">{photos.map((p, i) => <EnlargablePhoto key={p.src} src={p.src} alt={`${p.caption} · ${i + 1}`} photos={photos} className="aspect-square w-full object-cover" />)}</div> : <p className="text-muted-foreground">{t('No photos yet. Photos posted in the Feed are collected here.', '还没有照片。在动态里发布的照片会自动收集到这里。')}</p>}
  </div>;
}
