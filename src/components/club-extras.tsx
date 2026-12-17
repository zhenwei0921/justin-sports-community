import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, CalendarDays, CalendarPlus, ChevronDown, Film, Play, X, Copy, Globe, ImagePlus, Lock, MapPin, Navigation, Pencil, Radio, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { arenaEvents, sports, type ArenaEvent } from '@/lib/catalog';
import { listClubEvents, saveClubEvent, removeClubEvent } from '@/lib/hosted-events.functions';
import { canOpenEvent } from '@/lib/event-registration';
import { Link } from '@tanstack/react-router';
import { eventOffer, hostedEventSchema, type Offer } from '@/lib/phase-two';
import { findCity } from '@/lib/geo';
import { LocationPicker } from '@/components/location-picker';
import { QuickCheckout } from '@/components/quick-checkout';
import { createForumPost, loadClubForum, loadLibraryAlbums, saveLibraryAlbum, saveLibraryPhoto } from '@/lib/club-chat.functions';
import { supabase } from '@/integrations/supabase/client';
import { compressCommunityPhoto } from '@/lib/community-media';
import { VideoCard } from '@/components/video-card';
import { eventAlbums, type LibraryPhoto } from '@/lib/club-library';
import { useAccount } from '@/components/account-provider';
import { PhotoViewer } from '@/components/photo-viewer';
import { dayKey, dayStrip, daysUntil, eventPhase, groupByMonth } from '@/lib/club-schedule';
import { recapEventId, recapPhotos } from '@/lib/event-recap';
import { useCommunity } from '@/lib/members';

type ClubEvent = ArenaEvent & { canEdit?: boolean | undefined };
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

type ClubPhoto = LibraryPhoto;

/** Real club photos (from Feed posts) and events, shared by the Events and Library tabs through one cache. */
function useClubMedia(clubId: string) {
  const { actor: identity } = useAccount();
  const load = useServerFn(loadClubForum), list = useServerFn(listClubEvents);
  const forum = useQuery({ queryKey: ['club-forum', clubId, identity], queryFn: () => load({ data: { clubId, identity } }), enabled: !!identity });
  const hosted = useQuery({ queryKey: ['hosted-events', 'club', clubId, identity], queryFn: () => list({ data: { clubId, identity } }), enabled: !!identity });
  const photos = useMemo<ClubPhoto[]>(() => (forum.data ?? []).flatMap(p => p.libraryPhotos.filter(photo => photo.libraryVisible).map(photo => ({ ...photo, caption: p.title, author: p.name, avatar: p.avatar, date: p.createdAt, announcement: p.announcement, eventId: photo.eventId }))), [forum.data]);
  return { identity, forum, hosted, photos };
}

export function ClubEvents({ clubId, clubName, zh }: { clubId: string; clubName: string; zh: boolean }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const locale = zh ? 'zh-CN' : 'en-MY';
  const qc = useQueryClient();
  const { identity, hosted, photos } = useClubMedia(clubId);
  const { posts } = useCommunity();
  const remove = useServerFn(removeClubEvent);
  const [now] = useState(() => Date.now());
  const [detail, setDetail] = useState<ClubEvent | null>(null);
  const [form, setForm] = useState<ClubEvent | 'new' | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [error, setError] = useState('');
  const [day, setDay] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const all: ClubEvent[] = [...(hosted.data?.events ?? []), ...arenaEvents.filter(e => e.merchantId === clubId)];
  const when = (e: ArenaEvent) => Date.parse(e.date);
  const show = (d: string) => isStamp(d) ? new Date(d).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : d;
  const phase = (e: ArenaEvent) => eventPhase(e.date, now, e.endsAt);
  const strip = dayStrip(now);
  const busy = new Set(all.map(e => dayKey(e.date)));
  const live = all.filter(e => phase(e) === 'live');
  const past = all.filter(e => phase(e) === 'past').sort((a, b) => when(b) - when(a));
  const groups = day
    ? [{ title: new Date(`${day}T00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }), items: all.filter(e => dayKey(e.date) === day).sort((a, b) => when(a) - when(b)) }]
    : [
      { title: t('Upcoming', '即将开始'), items: all.filter(e => phase(e) === 'upcoming').sort((a, b) => when(a) - when(b)) },
      { title: t('Regular sessions', '固定场次'), items: all.filter(e => phase(e) === 'regular') },
    ].filter(g => g.items.length);
  const refresh = () => qc.invalidateQueries({ queryKey: ['hosted-events'] });
  if (hosted.isLoading) return <p>{t('Loading…', '加载中…')}</p>;
  const scope = (e: ClubEvent) => e.membersOnly ? <span className="cc-scope is-private"><Lock size={11} />{t('Members only', '仅限成员')}</span> : <span className="cc-scope"><Globe size={11} />{t('Open to all', '公开')}</span>;
  const chip = (e: ClubEvent) => {
    const p = phase(e);
    if (p === 'live') return <span className="cc-chip is-live"><Radio size={11} />{t('Happening now', '进行中')}</span>;
    if (p === 'past') return <span className="cc-chip">{t('Ended', '已结束')}</span>;
    const days = daysUntil(e.date, now);
    if (days === null) return null;
    const time = new Date(e.date).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
    return <span className="cc-chip is-soon">{days === 0 ? `${t('Today', '今天')} ${time}` : days === 1 ? `${t('Tomorrow', '明天')} ${time}` : t(`In ${days} days`, `${days} 天后`)}</span>;
  };
  const card = (e: ClubEvent) => <li key={e.id}><button type="button" className="cc-event" onClick={() => { setError(''); setCopied(false); setDetail(e); }}>
    {e.image ? <img src={e.image} alt="" loading="lazy" /> : <span className="cc-event-ph"><CalendarDays /></span>}
    <span className="grid min-w-0 gap-0.5 text-left"><strong className="block truncate">{e.title}</strong><span className="cc-event-line"><CalendarDays size={13} />{show(e.date)}</span><span className="cc-event-line"><MapPin size={13} /><span className="truncate">{e.place}</span></span><span className="flex flex-wrap gap-1">{chip(e)}{scope(e)}</span></span>
    <span className="cc-event-price">{e.price ? `RM ${e.price}` : t('Free', '免费')}</span>
  </button></li>;
  const recap = detail ? recapPhotos(posts, detail.id) : [];
  const ended = detail ? phase(detail) === 'past' : false;
  return <div className="grid gap-5">
    <div className="cc-strip" role="group" aria-label={t('Calendar', '日历')}>
      <button type="button" className="cc-day is-all" aria-pressed={!day} onClick={() => setDay(null)}><small>{t('All', '全部')}</small><strong><CalendarDays size={16} /></strong></button>
      {strip.map((d, i) => <button key={d.key} type="button" className="cc-day" aria-pressed={day === d.key} data-today={i === 0 || undefined} aria-label={d.date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => setDay(day === d.key ? null : d.key)}>
        <small>{i === 0 ? t('Today', '今天') : d.date.toLocaleDateString(locale, { weekday: 'short' })}</small><strong>{d.date.getDate()}</strong>{busy.has(d.key) && <i aria-hidden />}
      </button>)}
    </div>
    {!day && live.map(e => <button key={e.id} type="button" className="cc-live" onClick={() => { setError(''); setCopied(false); setDetail(e); }}><Radio size={18} /><span className="grid min-w-0 text-left"><small>{t('Happening now', '正在进行')}</small><strong className="truncate">{e.title}</strong><span className="truncate">{e.place}</span></span></button>)}
    {hosted.data?.canHost && <Button variant="sport" size="sm" className="justify-self-start" onClick={() => setForm('new')}><CalendarPlus />{t('Host an event', '发布活动')}</Button>}
    {groups.map(g => <section key={g.title} className="grid gap-2"><h3 className="cc-group-title">{g.title}<small>{g.items.length}</small></h3>
      {g.items.length ? <ul className="grid gap-2">{g.items.map(card)}</ul> : <p className="text-sm text-muted-foreground">{t('Nothing scheduled on this day.', '这一天没有活动安排。')}</p>}</section>)}
    {!day && past.length > 0 && <section className="grid gap-2">
      <button type="button" className="cc-group-title cc-fold" aria-expanded={showPast} onClick={() => setShowPast(v => !v)}>{t('Past events', '往期活动')}<small>{past.length}</small><ChevronDown size={14} /></button>
      {showPast && <ul className="grid gap-2">{past.map(card)}</ul>}
    </section>}
    {!day && !groups.length && !past.length && !live.length && <p className="text-muted-foreground">{t('No sessions or events scheduled yet.', '暂时没有活动或赛事安排。')}</p>}
    <Drawer open={!!detail} onOpenChange={o => !o && setDetail(null)}><DrawerContent className="cc-event-detail">{detail && <>
      {detail.image && <img src={detail.image} alt="" />}
      <DrawerTitle>{detail.title}</DrawerTitle>
      <DrawerDescription className="flex flex-wrap items-center gap-2">{chip(detail)}{scope(detail)}{detail.host && <span className="inline-flex items-center gap-1.5">{detail.hostAvatar && <img className="size-5 rounded-full object-cover" src={detail.hostAvatar} alt="" />}{t('Hosted by', '主办')} {detail.host}</span>}</DrawerDescription>
      <ul className="cc-event-facts">
        <li><CalendarDays size={16} />{show(detail.date)}</li>
        <li><MapPin size={16} />{detail.place} · {detail.region}</li>
        <li><Users size={16} />{detail.spots} {t('spots', '个名额')} · {detail.price ? `RM ${detail.price}` : t('Free', '免费')}</li>
      </ul>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={() => { void navigator.clipboard?.writeText(`${detail.place}, ${detail.region}`).then(() => setCopied(true), () => setError(t('The address could not be copied.', '无法复制地址。'))); }}><Copy />{copied ? t('Copied', '已复制') : t('Copy address', '复制地址')}</Button>
        <Button variant="outline" size="sm" asChild><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${detail.place}, ${detail.region}`)}`} target="_blank" rel="noreferrer"><Navigation />{t('Directions', '导航')}</a></Button>
      </div>
      <p className="whitespace-pre-wrap text-sm">{detail.description}</p>
      {recap.length > 0 && <section className="grid gap-2"><h4 className="cc-group-title">{t('Photos from this event', '活动返图')}<small>{recap.length}</small></h4>
        <div className="cc-recap">{recap.map((p, i) => <button key={p.src} type="button" aria-label={`${t('Open', '放大')} ${p.caption} · ${i + 1}`} onClick={() => setViewer(i)}><img src={p.src} alt="" loading="lazy" /></button>)}</div></section>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {ended && <p className="cc-ended">{t('This event has ended.', '活动已结束。')}</p>}
      {canOpenEvent(detail) ? <Button variant="sport" asChild><Link to="/events/$id" params={{ id: detail.id }}>{ended ? t('Open event page', '打开活动页') : t('Event page & sign-up', '活动页与报名')}</Link></Button> : !ended && <Button variant="sport" onClick={() => { const e = detail; setDetail(null); setOffer(eventOffer(e)); }}>{detail.price ? t('Register & pay', '报名并支付') : t('Register', '立即报名')}</Button>}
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
    <PhotoViewer photos={recap} index={viewer} onChange={setViewer} />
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
    <div className="phase-form-row"><label>{t('Type', '类型')}<select name="kind" defaultValue={event?.kind ?? 'activity'}><option value="activity">{t('Activity', '活动')}</option><option value="tournament">{t('Tournament', '比赛')}</option><option value="class">{t('Class', '班课')}</option><option value="programme">{t('Programme', '课程项目')}</option></select></label><label>{t('Sport', '运动')}<select name="sport" defaultValue={event?.sport ?? sports[0]?.id}>{sports.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div>
    <label>{t('Date and time', '日期与时间')}<Input name="date" type="datetime-local" required defaultValue={event && isStamp(event.date) ? event.date.slice(0, 16) : undefined} /></label>
    <label>{t('End time (optional)', '结束时间（选填）')}<Input name="endsAt" type="datetime-local" defaultValue={event?.endsAt && isStamp(event.endsAt) ? event.endsAt.slice(0, 16) : undefined} /><small className="text-muted-foreground">{t('Leave empty to end at 23:59 that day.', '不填则当天 23:59 结束。')}</small></label>
    <div className="phase-form-row"><label>{t('City', '城市')}<LocationPicker value={region} onChange={setRegion} zh={zh} allowAnywhere={false} citiesOnly label={t('City', '城市')} /></label><label>{t('Venue', '地点')}<Input name="place" required maxLength={160} defaultValue={event?.place} /></label></div>
    <div className="phase-form-row"><label>{t('Capacity', '名额')}<Input name="spots" type="number" min={1} step={1} required defaultValue={event?.spots ?? 20} /></label><label>{t('Price (RM)', '费用 (RM)')}<Input name="price" type="number" min={0} step="0.01" required defaultValue={event?.price ?? 0} /></label></div>
    <label>{t('Description', '活动介绍')}<Textarea name="description" required maxLength={1500} defaultValue={event?.description} /></label>
    <label>{t('Cover photo', '封面图')}<Input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) { setBusy(true); shrinkPhoto(f).then(setImage, () => setError(t('Choose a valid image.', '请选择有效的图片。'))).finally(() => setBusy(false)); } }} /></label>
    {image && <img className="checkout-photo" src={image} alt="" />}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Button type="submit" variant="sport" disabled={busy}>{event ? t('Save changes', '保存修改') : t('Publish event', '发布活动')}</Button>
  </form>;
}

export function ClubLibrary({ clubId, zh, canUpload, manager = false }: { clubId: string; zh: boolean; canUpload: boolean; manager?: boolean }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const locale = zh ? 'zh-CN' : 'en-MY';
  const { identity, forum, hosted, photos } = useClubMedia(clubId);
  const [kind, setKind] = useState<'photos' | 'videos'>('photos');
  const [filter, setFilter] = useState<'all' | 'events' | 'news'>('all');
  const [album, setAlbum] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const qc = useQueryClient();
  const loadAlbums = useServerFn(loadLibraryAlbums), savePhoto = useServerFn(saveLibraryPhoto), saveAlbum = useServerFn(saveLibraryAlbum);
  const settings = useQuery({queryKey:['club-library-albums',clubId,identity],queryFn:()=>loadAlbums({data:{clubId,identity}}),enabled:!!identity});
  const [editing, setEditing] = useState<ClubPhoto | 'album' | null>(null);
  const [editEvent, setEditEvent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editCover, setEditCover] = useState('');
  const refreshLibrary = async () => { await qc.invalidateQueries({queryKey:['club-forum',clubId]}); await qc.invalidateQueries({queryKey:['club-library-albums',clubId]}); };
  const photoMutation = useMutation({mutationFn:savePhoto,onSuccess:async()=>{setEditing(null);await refreshLibrary();}});
  const albumMutation = useMutation({mutationFn:saveAlbum,onSuccess:async()=>{setEditing(null);await refreshLibrary();}});

  const events = useMemo(() => [...(hosted.data?.events ?? []), ...arenaEvents.filter(e => e.merchantId === clubId)], [hosted.data, clubId]);
  const { posts } = useCommunity();
  // A photo belongs to an event only when it was linked on purpose: a recap post, or an event chosen while uploading here. Nothing is matched by date.
  const tagged = useMemo<ClubPhoto[]>(() => {
    const ids = new Set(events.map(e => e.id));
    const recaps: ClubPhoto[] = recapPhotos(posts).filter(r => ids.has(r.eventId)).map(r => ({ src: r.src, caption: r.caption, author: '', avatar: '', date: r.date, announcement: false, eventId: r.eventId }));
    const known = new Set(recaps.map(r => r.src));
    return [...recaps, ...photos.filter(p => !known.has(p.src))];
  }, [photos, events, posts]);
  const titles = useMemo(() => new Map(events.map(e => [e.id, e.title])), [events]);
  const albums = useMemo(() => eventAlbums(tagged, events).flatMap(a => {
    const setting = settings.data?.find(v => v.event_id === a.event.id);
    if (setting?.hidden) return [];
    return [{...a, event:{...a.event,title:setting?.title || a.event.title},cover:a.photos.find(p=>p.path===setting?.cover_path)?.src || a.cover}];
  }), [tagged, events, settings.data]);
  const current = filter === 'events' ? albums.find(a => a.event.id === album) : undefined;
  const videos = useMemo(() => posts.filter(p => !!p.video && !p.archived && (p.memberId === clubId || titles.has(recapEventId(p) ?? ''))).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)), [posts, clubId, titles]);
  const months = groupByMonth(tagged.filter(p => filter === 'all' || p.announcement));
  const shown = current ? current.photos : months.flatMap(m => m.items);
  const day = (d: string) => isStamp(d) ? new Date(d).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : d;
  const tabs = [['all', t('All photos', '全部照片')], ['events', t('Event albums', '活动相册')], ['news', t('Announcements', '公告')]] as const;
  const selectedPhoto = open === null ? undefined : shown[open];
  const grid = (items: ClubPhoto[], badge: boolean) => <div className="cc-library">{items.map(p => <div key={p.src} className="relative"><button type="button" className="w-full h-full" aria-label={`${t('Open', '放大')} ${p.caption}`} onClick={() => setOpen(shown.indexOf(p))}><img src={p.src} alt="" loading="lazy" />{badge && p.eventId && titles.has(p.eventId) && <span><CalendarDays size={10} />{titles.get(p.eventId)}</span>}</button></div>)}</div>;
  return <div className="grid gap-3">
    <div className="flex items-center justify-between gap-2">
      <div className="cc-lib-kind" role="group" aria-label={t('Library section', '资料库分类')}>
        <button type="button" aria-pressed={kind === 'photos'} onClick={() => setKind('photos')}><ImagePlus size={14} />{t('Photos', '照片')}<small>{tagged.length}</small></button>
        <button type="button" aria-pressed={kind === 'videos'} onClick={() => { setKind('videos'); setOpen(null); }}><Film size={14} />{t('Videos', '视频')}<small>{videos.length}</small></button>
      </div>
      {canUpload && <Button size="sm" variant="sport" onClick={() => setAdding(true)}><ImagePlus />{t('Add photos', '上传照片')}</Button>}
    </div>
    {kind === 'videos' ? (videos.length ? <div className="cc-lib-videos">{videos.map(v => <div key={v.id} className="cc-lib-video"><VideoCard id={v.id} src={v.video ?? ''} poster={v.videoPoster} alt={v.text || t('Club video', '社群视频')} /><span aria-hidden="true"><Play size={12} /></span></div>)}</div> : <p className="text-muted-foreground">{t('No videos yet. Videos posted by this club or as an event recap appear here.', '还没有视频。社群发布的视频和活动返图视频会出现在这里。')}</p>) : <>
      <div className="cc-lib-tabs" role="group" aria-label={t('Filter photos', '筛选照片')}>{tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => { setFilter(id); setAlbum(null); setOpen(null); }}>{label}</button>)}</div>
      {forum.isLoading ? <p>{t('Loading…', '加载中…')}</p> : forum.error ? <p className="text-muted-foreground">{t('Join this club to see its library.', '加入社团后即可查看资料馆。')}</p>
        : current ? <section className="grid gap-3">
          <button type="button" className="cc-album-back" onClick={() => { setAlbum(null); setOpen(null); }}><ArrowLeft size={16} />{t('All event albums', '全部活动相册')}</button>
          <header className="cc-album-head"><h3>{current.event.title}</h3><p><CalendarDays size={13} />{day(current.event.date)} · {current.photos.length} {t('photos', '张照片')}</p></header>
          {canUpload && <Button variant="sport" onClick={()=>setAdding(true)}><ImagePlus />{t('Upload event highlights', '上传活动精彩返图')}</Button>}
          {manager && <Button variant="outline" onClick={()=>{setEditing('album');setEditTitle(current.event.title);setEditCover(settings.data?.find(v=>v.event_id===current.event.id)?.cover_path ?? '');albumMutation.reset();}}>{t('Album settings', '相册设置')}</Button>}
          {grid(current.photos, false)}
        </section>
        : filter === 'events' ? (albums.length ? <div className="cc-albums">{albums.map(a => <button key={a.event.id} type="button" className="cc-album" aria-label={`${t('Open album', '打开相册')} ${a.event.title}`} onClick={() => { setAlbum(a.event.id); setOpen(null); }}>
          <img src={a.cover} alt="" loading="lazy" /><span><b>{a.event.title}</b><small>{day(a.event.date)} · {a.photos.length} {t('photos', '张')}</small></span>
        </button>)}</div> : <p className="text-muted-foreground">{t('No event albums yet. Choose an event when you add photos, or post an event recap.', '还没有活动相册。上传照片时选择关联活动，或发布活动返图即可生成。')}</p>)
        : !tagged.length ? <p className="text-muted-foreground">{t('No photos yet. Add photos here, or post them in the Feed.', '还没有照片。可在这里直接上传，或在动态里发布。')}</p>
        : !shown.length ? <p className="text-muted-foreground">{t('No announcement photos yet.', '还没有公告照片。')}</p>
        : months.map(m => <section key={m.month} className="grid gap-2">
          <h3 className="cc-group-title">{new Date(`${m.month}-01T00:00`).toLocaleDateString(locale, { year: 'numeric', month: 'long' })}<small>{m.items.length}</small></h3>
          {grid(m.items, true)}
        </section>)}
    </>}
    <PhotoViewer photos={shown} index={open} onChange={setOpen} {...(selectedPhoto?.canManage && selectedPhoto.path && selectedPhoto.postId ? { onEdit: () => { setOpen(null); setEditing(selectedPhoto); setEditEvent(selectedPhoto.eventId ?? ''); photoMutation.reset(); } } : {})} />
    <Dialog open={editing!==null} onOpenChange={v=>{if(!v && !photoMutation.isPending && !albumMutation.isPending)setEditing(null);}}><DialogContent>
      <DialogTitle>{editing==='album' ? t('Album settings','相册设置') : t('Photo settings','照片设置')}</DialogTitle>
      <DialogDescription>{t('Library changes never modify the original Feed post. Removing an album leaves its photos in All photos.','资料馆操作不改变原动态。移除相册后照片仍保留在全部照片。')}</DialogDescription>
      {editing==='album' && current ? <>
        <label>{t('Album name','相册名称')}<Input value={editTitle} maxLength={120} onChange={e=>setEditTitle(e.target.value)} /></label>
        <label>{t('Cover photo','封面照片')}<select value={editCover} onChange={e=>setEditCover(e.target.value)}><option value="">{t('Newest photo','最新照片')}</option>{current.photos.filter(p=>p.path).map((p,i)=><option key={p.path} value={p.path}>{i+1}. {p.caption}</option>)}</select></label>
        <Button disabled={albumMutation.isPending} onClick={()=>albumMutation.mutate({data:{clubId,identity,eventId:current.event.id,title:editTitle,coverPath:editCover,hidden:false}})}>{t('Save album','保存相册')}</Button>
        <Button variant="destructive" disabled={albumMutation.isPending} onClick={()=>{if(window.confirm(t('Remove this album? Photos stay in All photos.','移除相册？照片仍保留在全部照片。')))albumMutation.mutate({data:{clubId,identity,eventId:current.event.id,title:editTitle,coverPath:editCover,hidden:true}});}}>{t('Remove album','移除相册')}</Button>
      </> : editing && editing!=='album' && <>
        <label>{t('Linked event','关联活动')}<select value={editEvent} onChange={e=>setEditEvent(e.target.value)}><option value="">{t('No event','不关联活动')}</option>{events.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></label>
        <Button disabled={photoMutation.isPending} onClick={()=>{if(editing.postId && editing.path)photoMutation.mutate({data:{clubId,identity,postId:editing.postId,path:editing.path,eventId:editEvent || null,hidden:false}});}}>{t('Save photo','保存照片')}</Button>
        {manager && editEvent && <Button disabled={albumMutation.isPending} onClick={()=>albumMutation.mutate({data:{clubId,identity,eventId:editEvent,title:settings.data?.find(v=>v.event_id===editEvent)?.title ?? '',coverPath:editing.path ?? '',hidden:false}})}>{t('Use as album cover','设为相册封面')}</Button>}
        <Button variant="destructive" disabled={photoMutation.isPending} onClick={()=>{if(editing.postId && editing.path && window.confirm(t('Remove from Library? The Feed post is unchanged.','从资料馆移出？原动态不会改变。')))photoMutation.mutate({data:{clubId,identity,postId:editing.postId,path:editing.path,eventId:editEvent || null,hidden:true}});}}>{t('Remove from Library','从资料馆移出')}</Button>
      </>}
      {(photoMutation.error || albumMutation.error) && <p role="alert">{(photoMutation.error || albumMutation.error)?.message}</p>}
    </DialogContent></Dialog>
    <LibraryUpload key={current?.event.id ?? 'all'} initialEventId={current?.event.id ?? ''} clubId={clubId} zh={zh} events={events} open={adding} onOpenChange={setAdding} />
  </div>;
}

/** Uploads straight into the Library from a drawer: the photos never become a Feed post and nobody is notified. */
function LibraryUpload({ clubId, zh, events, open, onOpenChange, initialEventId = '' }: { initialEventId?: string; clubId: string; zh: boolean; events: ArenaEvent[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const qc = useQueryClient();
  const { user, actor: identity } = useAccount();
  const create = useServerFn(createForumPost);
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [eventId, setEventId] = useState(initialEventId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function pick(files: File[]) {
    setError('');
    try {
      if (files.length + picked.length > 20) throw new Error(t('Choose up to 20 photos.', '最多选择20张照片。'));
      const next: string[] = [];
      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error(t('Choose JPG, PNG or WebP photos under 10 MB.', '请选择小于10 MB的JPG、PNG或WebP照片。'));
        next.push(await compressCommunityPhoto(file));
      }
      setPicked(current => [...current, ...next]);
    } catch (e) { setError(e instanceof Error ? e.message : t('Photo could not be added.', '无法添加照片。')); }
  }
  async function upload() {
    if (!user || !identity || !picked.length || busy) return;
    setBusy(true); setError('');
    const uploaded: string[] = []; let saved = false;
    try {
      for (const source of picked) {
        const blob = await (await fetch(source)).blob();
        const path = `${user.id}/club-forums/${clubId}/${crypto.randomUUID()}.jpg`;
        const result = await supabase.storage.from('member-media').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (result.error) throw new Error(t('Photo upload failed. Please try again.', '照片上传失败，请重试。'));
        uploaded.push(path);
      }
      const title = (events.find(e => e.id === eventId)?.title || 'Library photos').slice(0, 120);
      await create({ data: { clubId, identity, title, body: title, announcement: false, photos: uploaded, libraryOnly: true, ...(eventId ? { eventId } : {}) } });
      saved = true; setPicked([]); setEventId(initialEventId); onOpenChange(false);
      await qc.invalidateQueries({ queryKey: ['club-forum', clubId] });
    } catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); }
    finally { if (!saved && uploaded.length) await supabase.storage.from('member-media').remove(uploaded); setBusy(false); }
  }
  return <Drawer open={open} onOpenChange={o => { if (!busy) onOpenChange(o); }}><DrawerContent className="cc-lib-upload">
    <DrawerTitle>{t('Add photos to the Library', '上传照片到资料库')}</DrawerTitle>
    <DrawerDescription>{t('Saved straight to the Library. They are not posted in the Feed.', '直接存入资料库，不会发布到动态。')}</DrawerDescription>
    <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" aria-label={t('Library photos', '资料库照片')} onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ''; void pick(files); }} />
    <div className="cc-lib-picked">
      {picked.map((src, i) => <div key={src}><img src={src} alt={t(`Selected photo ${i + 1}`, `已选照片 ${i + 1}`)} /><button type="button" disabled={busy} aria-label={t(`Remove photo ${i + 1}`, `移除照片 ${i + 1}`)} onClick={() => setPicked(c => c.filter((_, n) => n !== i))}><X size={14} /></button></div>)}
      {picked.length < 20 && <button type="button" className="cc-lib-pick" disabled={busy} onClick={() => input.current?.click()}><ImagePlus />{picked.length ? `${picked.length}/20` : t('Choose photos', '选择照片')}</button>}
    </div>
    <label className="grid gap-1 text-sm">{t('Event (optional)', '关联活动（可选）')}
      <select value={eventId} disabled={busy} onChange={e => setEventId(e.target.value)}><option value="">{t('No event', '不关联活动')}</option>{events.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
    </label>
    {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
    <Button type="button" variant="sport" disabled={busy || !picked.length} onClick={() => void upload()}>{busy ? t('Uploading…', '上传中…') : t('Save to Library', '存入资料库')}</Button>
  </DrawerContent></Drawer>;
}
