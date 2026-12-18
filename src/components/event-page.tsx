import { activityTypesFor, ageGroups, choiceLabel, feeTypes, filledSportDetails, genderOptions, hostRoles, isPrivateEvent, levels, repeatOptions, sessionTypes } from '@/lib/event-options';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useRouter } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, CalendarDays, CheckCircle2, Copy, Hourglass, ImageDown, Lock, MessagesSquare, ScanLine, MapPin, Navigation, Phone, Share2, Ticket as TicketIcon, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { useAccount } from '@/components/account-provider';
import { QuickProfile } from '@/components/quick-profile';
import { CommunityComposer } from '@/components/community-composer';
import { useCommunity } from '@/lib/members';
import { recapPhotos } from '@/lib/event-recap';
import { PersonAvatar } from '@/components/person-link';
import { ClubLevelBadge } from '@/components/club-share-card';
import { useLang } from '@/lib/i18n';
import { sports } from '@/lib/catalog';
import { EventAutoCover } from '@/components/event-cover';
import { EventScanner, type ScanResult } from '@/components/event-scanner';
import { EventPoster } from '@/components/event-poster';
import { classAgeGroups, classFocusFor, classGearFor, classPayModes, classSpotsLabel, classTypes, tagText } from '@/lib/class-options';
import { TournamentHero, TournamentTabs, type Tab as TournamentTab } from '@/components/tournament-view';
import { PartnerFields, emptyPartner, type PartnerDraft } from '@/components/event-partners';
import { checkFields, describeFields, visibleFields, type FieldValues } from '@/lib/event-fields';
import { daysUntil } from '@/lib/club-schedule';
import { MAX_PARTY, eventKindLabel, canRegister, canWaitlist, parseTicketInput, guestNamesOf, partyOf, eventStatus, registrationSchema, type Attendee, type EventStatus, type EventView, type RosterRow, type Ticket } from '@/lib/event-registration';
import { kitNeedsDiet, kitNeedsSize, kitSizes, dietOptions, currentFee, entrySize, entryKeys, registrationClosed, startingFee, type Division } from '@/lib/tournament-options';
import { cancelRegistration, getEventPublic, listTournamentEntrants, getEventViewer, manageRegistration, registerForEvent } from '@/lib/event-registration.functions';

type PublicData = { event: EventView | null; wall: Attendee[]; taken: number; waiting: number };

/** Registrants first, each followed by the people they signed up with. */
const groupRoster = (rows: RosterRow[]): RosterRow[] => rows.filter(r => !partyOf(r.fields)).flatMap(r => [r, ...rows.filter(x => partyOf(x.fields) === r.key)]).concat(rows.filter(x => partyOf(x.fields) && !rows.some(r => r.key === partyOf(x.fields))));
export function EventPage({ id, initial, checkin, openTicket }: { id: string; initial: PublicData; checkin: string; openTicket: boolean }) {
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const locale = lang === 'zh' ? 'zh-CN' : 'en-MY';
  const router = useRouter();
  const qc = useQueryClient();
  const { user, actor, loading } = useAccount();
  const loadViewer = useServerFn(getEventViewer), signUp = useServerFn(registerForEvent), cancel = useServerFn(cancelRegistration), roster = useServerFn(manageRegistration);
  const pub = useQuery({ queryKey: ['event', id, 'public'], queryFn: () => getEventPublic({ data: { id } }), initialData: initial });
  const viewer = useQuery({ queryKey: ['event', id, 'viewer', actor], queryFn: () => loadViewer({ data: { id, identity: actor } }), enabled: !!user && !!actor });
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const timer = window.setInterval(() => setNow(Date.now()), 60_000); return () => window.clearInterval(timer); }, []);
  const [formOpen, setFormOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', note: '', guests: 1 });
  const [partners, setPartners] = useState<PartnerDraft[]>([]);
  const [fields, setFields] = useState<FieldValues>({});
  const [scan, setScan] = useState(checkin);
  const [tnTab, setTnTab] = useState<TournamentTab>('overview');
  const [division, setDivision] = useState<Division | null>(null);
  const [teamName, setTeamName] = useState('');
  const [kitSize, setKitSize] = useState('');
  const [diet, setDiet] = useState('');
  const [recapOpen, setRecapOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const { posts } = useCommunity(); const recap = recapPhotos(posts, id);

  const event = viewer.data?.event ?? pub.data.event;
  const wall = viewer.data?.event ? viewer.data.wall : pub.data.wall;
  const taken = viewer.data?.event ? viewer.data.taken : pub.data.taken;
  const waiting = viewer.data?.event ? viewer.data.waiting : pub.data.waiting;
  const tour = event?.kind === 'tournament' ? event.tournament : undefined;
  const entrantsQ = useQuery({ queryKey: ['event', id, 'entrants'], queryFn: () => listTournamentEntrants({ data: { id } }), enabled: !!tour });
  const mine = viewer.data?.mine ?? null;
  const queued = mine?.status === 'waitlist';
  const waitPosition = viewer.data?.waitPosition ?? 0;
  const chatId = viewer.data?.chatId ?? null;
  const manage = viewer.data?.manage ?? false;
  useEffect(() => { if (openTicket && mine) setTicketOpen(true); }, [openTicket, mine]);
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 2600); return () => window.clearTimeout(timer); }, [notice]);

  if (!event) {
    const waiting = loading || (!!user && viewer.isLoading);
    return <section className="site-container section ev-missing">
      <h1 className="section-heading">{waiting ? t('Loading event…', '正在加载活动…') : t('This event is not available', '无法查看这个活动')}</h1>
      {!waiting && <p className="text-muted-foreground">{user ? t('It may have been removed, or it is open to club members only.', '活动可能已下架，或仅限俱乐部成员查看。') : t('It may have been removed, or it is for club members only. Sign in to check.', '活动可能已下架，或仅限俱乐部成员。登录后再试。')}</p>}
      {!waiting && <div className="flex gap-2 flex-wrap">{!user && <Button asChild variant="sport"><Link to="/auth" search={{ mode: 'signin', redirect: `/events/${id}` }}>{t('Sign in', '登录')}</Link></Button>}<Button asChild variant="outline"><Link to="/arena" search={{ tab: 'activity' }}>{t('Back to Arena', '返回 Arena')}</Link></Button></div>}
    </section>;
  }

  const status: EventStatus = eventStatus(event.date, event.spots, taken, now ?? 0, event.endsAt);
  const fixedDate = !Number.isNaN(Date.parse(event.date));
  const left = Math.max(0, event.spots - taken);
  const days = now === null ? null : daysUntil(event.date, now);
  const statusText: Record<EventStatus, string> = { open: t('Open', '报名中'), few: t('Few spots left', '名额紧张'), full: t('Full', '已满员'), ongoing: t('Happening now', '进行中'), ended: t('Ended', '已结束') };
  const sportName = sports.find(s => s.id === event.sport)?.name ?? event.sport;
  const address = `${event.place}, ${event.region}`;
  const fee = event.price ? `RM ${event.price}` : t('Free', '免费');
  const cls = event.kind === 'class' ? event.classInfo : undefined;
  const isClassEvent = event.kind === 'class';
  const classFee = !cls ? fee : cls.pay === 'trial' ? t('Free trial', '免费体验') : cls.pay === 'credit' ? `${t('1 Credit', '1 课时')} · RM ${event.price}` : `RM ${event.price} ${t('/ session', '/ 节')}`;
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['event', id] }), qc.invalidateQueries({ queryKey: ['event-counts'] }), qc.invalidateQueries({ queryKey: ['profile-sessions'] })]);
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : t('Something went wrong. Please try again.', '出错了，请重试。'));

  async function share() {
    const url = window.location.origin + `/events/${id}`;
    try { if (navigator.share) { await navigator.share({ title: event?.title ?? '', url }); return; } } catch { /* closed or unavailable: fall back to copying */ }
    try { await navigator.clipboard.writeText(url); setNotice(t('Event link copied', '活动链接已复制')); } catch { window.prompt(t('Copy this link', '复制这个链接'), url); }
  }
  function openForm() {
    if (!user) { void router.navigate({ to: '/auth', search: { mode: 'signin', redirect: `/events/${id}` } }); return; }
    setError(''); setForm(f => ({ ...f, name: f.name || viewer.data?.prefill.name || '', phone: f.phone || viewer.data?.prefill.phone || '' })); setFormOpen(true);
  }
  function startEntry(d: Division) {
    setDivision(d); setTeamName(''); setKitSize(''); setDiet('');
    setPartners(Array.from({ length: entrySize(d) - 1 }, () => emptyPartner()));
    setForm(f => ({ ...f, guests: entrySize(d) })); openForm();
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    const extra = checkFields(event?.sport ?? '', fields);
    if (!extra.ok) { setError(t(`Please complete: ${extra.field.en}`, `请填写：${extra.field.zh}`)); return; }
    if (tour && !division) { setError(t('Choose a division first.', '请先选择组别。')); return; }
    const size = division ? entrySize(division) : form.guests;
    const parsed = registrationSchema.safeParse({ id, identity: actor, ...form, guests: size, fields: extra.values, ...(tour && division ? { division: division.id, ...(teamName ? { teamName } : {}), ...(kitSize ? { kitSize } : {}), ...(diet ? { diet } : {}) } : {}), partners: partners.slice(0, size - 1).map(p => ({ name: p.name, phone: p.phone, fields: p.fields, ...(p.userKey ? { userKey: p.userKey } : {}) })) });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? ''); return; }
    setBusy(true);
    try { const made = await signUp({ data: parsed.data }); await refresh(); setFormOpen(false); setPartners([]); setDivision(null); setForm(f => ({ ...f, guests: 1 })); if (made.status === 'waitlist') setNotice(t('You are on the waitlist', '已加入候补队列')); else setTicketOpen(true); } catch (err) { fail(err); } finally { setBusy(false); }
  }
  async function cancelMine() {
    if (!window.confirm(queued ? t('Leave the waitlist for this event?', '确定退出候补队列？') : t('Cancel your place at this event?', '确定取消报名？'))) return;
    setBusy(true);
    try { await cancel({ data: { id, identity: actor } }); await refresh(); setTicketOpen(false); setNotice(queued ? t('You left the waitlist', '已退出候补队列') : t('Registration cancelled', '已取消报名')); } catch (err) { fail(err); } finally { setBusy(false); }
  }
  async function act(action: 'checkin' | 'undo_checkin' | 'excuse' | 'restore' | 'remove', target: { registrationId: string } | { code: string }) {
    setError('');
    try { const r = await roster({ data: { id, identity: actor, action, ...target } }); await refresh(); if (action === 'checkin') setNotice(`${r.name} · ${t('checked in', '已签到')}`); return true; } catch (err) { fail(err); return false; }
  }

  async function scanTicket(text: string): Promise<ScanResult> {
    const parsed = parseTicketInput(text);
    if (!parsed) return { ok: false, message: t('This is not a JustIn Sports ticket.', '这不是有效的电子票。') };
    try {
      const r = await roster({ data: { id, identity: actor, action: 'checkin', code: 'code' in parsed ? parsed.code : parsed.tail } });
      await refresh();
      return r.already ? { ok: false, message: `${r.name} · ${t('already checked in', '此前已签到')}` } : { ok: true, message: `${r.name} · ${t('checked in', '已签到')}` };
    } catch (err) { return { ok: false, message: err instanceof Error ? err.message : t('Please try again.', '请重试。') }; }
  }
  const rosterRows = viewer.data?.roster ?? [];
  const goingRows = rosterRows.filter(r => r.status === 'going');
  const checkedCount = goingRows.filter(r => r.checkedInAt).length;
  const waitlistOpen = !tour && canWaitlist(status);
  const tourClosed = !!tour && now !== null && registrationClosed(tour, now);
  const extraFields = visibleFields(event.sport, fields);
  const hostTo = event.clubId ?? event.merchantId;
  const zhUi = lang === 'zh';
  const hasExtras = !!(cls || event.sessionType || event.feeType || event.level || event.hostRole);
  const detailRows = !hasExtras ? [] : [
    cls ? { label: t('Class type', '课程形式'), value: choiceLabel(classTypes, cls.classType, zhUi) } : null,
    cls ? { label: t('Fee type', '收费模式'), value: choiceLabel(classPayModes, cls.pay, zhUi) } : null,
    cls?.minStudents ? { label: t('Min students to run', '最低开班人数'), value: String(cls.minStudents) } : null,
    event.sessionType ? { label: t('Sessions', '场次类型'), value: choiceLabel(sessionTypes, event.sessionType, zhUi) } : null,
    event.activityType ? { label: t('Activity', '活动项目'), value: choiceLabel(activityTypesFor(event.sport, event.kind), event.activityType, zhUi) || event.activityType } : null,
    event.feeType && !isClassEvent ? { label: t('Fee type', '费用类型'), value: choiceLabel(feeTypes, event.feeType, zhUi) } : null,
    event.feeType && event.feeType !== 'free' && !isClassEvent ? { label: t('Meet fee', '聚会费用'), value: `RM ${event.price}` } : null,
    event.level ? { label: t('Sport level', '运动水平'), value: choiceLabel(levels, event.level, zhUi) } : null,
    ...filledSportDetails(event.sport, event.sportDetails, zhUi),
    event.gender ? { label: t('Gender', '性别'), value: choiceLabel(genderOptions, event.gender, zhUi) } : null,
    event.ageGroup ? { label: t('Age group', '年龄层'), value: choiceLabel([...classAgeGroups, ...ageGroups], event.ageGroup, zhUi) } : null,
    event.repeat && event.repeat !== 'none' ? { label: t('Regular event', '定期活动'), value: choiceLabel(repeatOptions, event.repeat, zhUi) } : null,
    isClassEvent ? null : { label: t('Host role', '主办角色'), value: choiceLabel(hostRoles, event.hostRole ?? 'play', zhUi) },
  ].filter((r): r is { label: string; value: string } => r !== null);
  const learn = event.kind === 'class' || event.kind === 'programme';
  return <section className="event-page">
    <div className="ev-cover">
      {event.image ? <img src={event.image} alt={event.title} /> : <EventAutoCover hero title={event.title} sport={event.sport} label={sportName} />}
      <button type="button" className="ev-round ev-back" aria-label={t('Back', '返回')} onClick={() => { if (window.history.length > 1) router.history.back(); else void router.navigate({ to: '/arena', search: { tab: 'activity' } }); }}><ArrowLeft size={20} /></button>
      <button type="button" className="ev-round ev-share" aria-label={t('Share', '分享')} onClick={() => void share()}><Share2 size={19} /></button>
      <button type="button" className="ev-round ev-poster-open" aria-label={t('Share poster', '分享海报')} onClick={() => setPosterOpen(true)}><ImageDown size={19} /></button>
    </div>
    <div className="ev-body">
      <div className="ev-tags"><span>{sportName}</span><span>{eventKindLabel(event.kind, lang === 'zh')}</span>{event.clubId && <ClubLevelBadge clubId={event.clubId} compact />}{event.membersOnly && <span className="ev-lock"><Lock size={12} />{t('Members only', '仅限成员')}</span>}{isPrivateEvent(event) && <span className="ev-lock"><Lock size={12} />{t('Private', '私人活动')}</span>}{event.sessionType && <span>{choiceLabel(sessionTypes, event.sessionType, lang === 'zh')}</span>}{cls && <span>{choiceLabel(classTypes, cls.classType, lang === 'zh')}</span>}{isClassEvent && event.level && <span>{choiceLabel(levels, event.level, lang === 'zh')}</span>}</div>
      <h1>{event.title}</h1>
      <p className={`ev-status is-${status}`}>{statusText[status]}</p>
      {tour && <TournamentHero tour={tour} zh={zhUi} now={now} />}

      <div className="ev-host">
        {hostTo ? <Link to="/merchants/$id" params={{ id: hostTo }} className="ev-host-main"><PersonAvatar id={hostTo ?? event.hostKey ?? ''} name={event.host ?? ''} avatar={event.hostAvatar} size={44} /><span><small>{t('Hosted by', '主办方')}</small><strong>{event.host}</strong></span></Link>
          : <Link to="/members/$id" params={{ id: event.hostKey }} className="ev-host-main"><PersonAvatar id={hostTo ?? event.hostKey ?? ''} name={event.host ?? ''} avatar={event.hostAvatar} size={44} /><span><small>{t('Hosted by', '主办方')}</small><strong>{event.host}</strong></span></Link>}
        {event.clubId && <Button asChild variant="outline" size="sm"><Link to="/communities/$id" params={{ id: event.clubId }} search={{ tab: 'events' }}>{t('Club community', '俱乐部社群')}</Link></Button>}
      </div>
      {isClassEvent && (cls?.instructor || cls?.instructorTitle) && <section className="ev-instructor" aria-label={t('Instructor', '授课教练')}>
        <PersonAvatar id={hostTo ?? event.hostKey ?? ''} name={cls?.instructor ?? event.host ?? ''} avatar={event.hostAvatar} size={52} />
        <div><small>{t('Instructor', '授课教练')}</small><strong>{cls?.instructor ?? event.host}</strong>{cls?.instructorTitle && <span>{cls.instructorTitle}</span>}</div>
      </section>}
      {chatId && <Button asChild variant="sportOutline" className="ev-chat-link"><Link to="/inbox" search={{ tab: 'messages', group: chatId }}><MessagesSquare />{status === 'ended' ? t('Event group chat (archived)', '活动群聊（已归档）') : t('Event group chat', '活动群聊')}</Link></Button>}

      <div className="ev-cards">
        <div className="ev-card"><CalendarDays size={18} /><div>{learn && <small>{event.kind === 'class' ? t('Class schedule', '上课时间') : t('Programme start', '开课时间')}</small>}<strong suppressHydrationWarning>{fixedDate ? new Date(event.date).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : event.date}</strong>
          {days !== null && status !== 'ended' && status !== 'ongoing' && <small className="ev-count">{days === 0 ? t('Starts today', '今天开始') : days === 1 ? t('Starts tomorrow', '明天开始') : t(`Starts in ${days} days`, `${days} 天后开始`)}</small>}</div></div>
        <div className="ev-card"><MapPin size={18} /><div><strong>{event.place}</strong><small>{event.region}</small>{event.venueId && <Link to="/merchants/$id" params={{ id: event.venueId }} className="ev-venue-link">{t('View venue page', '查看场地主页')}</Link>}
          <div className="ev-card-actions"><Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(address).then(() => setNotice(t('Address copied', '地址已复制')), () => window.prompt(t('Copy this address', '复制这个地址'), address)); }}><Copy />{t('Copy address', '复制地址')}</Button>
            <Button variant="outline" size="sm" asChild><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer"><Navigation />{t('Directions', '导航')}</a></Button></div></div></div>
      </div>

      {tour && <TournamentTabs event={event} tour={tour} zh={zhUi} now={now} entrants={entrantsQ.data ?? []} mineDivision={mine ? (mine.fields[entryKeys.division] ?? '') || null : null} tab={tnTab} onTab={setTnTab} canEnter={canRegister(status) && !tourClosed} onRegister={startEntry} />}
      {!tour && event.description && <p className="ev-desc">{event.description}</p>}
      {!tour && detailRows.length > 0 && <section className="ev-details" aria-label={t('Details', '活动详情')}><h2>{t('Details', '活动详情')}</h2><dl>{detailRows.map(r => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl></section>}
      {cls && ((cls.focus?.length ?? 0) + (cls.provided?.length ?? 0) + (cls.bring?.length ?? 0) > 0) && <section className="ev-gear" aria-label={t("What you'll learn", '课程内容')}>
        <h2>{t("What you'll learn & gear", '课程内容与器材')}</h2>
        {(cls.focus?.length ?? 0) > 0 && <div><h3>{t('Class focus', '教学重点')}</h3><ul className="ev-gear-tags">{cls.focus?.map(f => <li key={f}>{tagText(classFocusFor(event.sport), f, zhUi)}</li>)}</ul></div>}
        {(cls.provided?.length ?? 0) > 0 && <div><h3>{t('Provided for you', '教练 / 场地提供')}</h3><ul className="ev-gear-tags">{cls.provided?.map(f => <li key={f}>{tagText(classGearFor(event.sport).provided, f, zhUi)}</li>)}</ul></div>}
        {(cls.bring?.length ?? 0) > 0 && <div><h3>{t('Please bring', '学员自备')}</h3><ul className="ev-gear-tags">{cls.bring?.map(f => <li key={f}>{tagText(classGearFor(event.sport).bring, f, zhUi)}</li>)}</ul></div>}
      </section>}
      {learn && <section className="ev-how" aria-label={t('How it works', '报名流程')}>
        <h2>{event.kind === 'class' ? t('About this class', '关于这个班课') : t('About this programme', '关于这个课程项目')}</h2>
        <ul>
          <li><Users size={16} /><span>{event.kind === 'class' ? t('A regular class with a fixed weekly slot — enrol to hold your seat.', '固定时段的常规班课，报名即占位。') : t('A coached programme that runs over several sessions — enrol once for the whole programme.', '由教练带领、分多次进行的课程项目，一次报名涵盖整个项目。')}</span></li>
          <li><CalendarDays size={16} /><span>{event.kind === 'class' ? t('Class times are shown above; the host confirms any changes in the group chat.', '上课时间见上方，如有调整由主办方在群聊通知。') : t('The start date is shown above; the host shares the full session plan in the group chat.', '开课时间见上方，完整课表由主办方在群聊发布。')}</span></li>
          <li><TicketIcon size={16} /><span>{t('Fees are paid to the host directly. You get an e-ticket to check in at each session.', '费用直接交给主办方，每次上课凭电子票签到。')}</span></li>
        </ul>
      </section>}

      <section className="ev-wall" aria-label={t('Attendees', '参加名单')}>
        <header><h2><Users size={17} />{learn ? (isClassEvent ? t('Students enrolled', '已报名学员') : t('Enrolled', '已报名学员')) : t('Who is going', '参加名单')}</h2><span>{isClassEvent ? classSpotsLabel(taken, event.spots, zhUi) : `${taken} / ${event.spots} ${t('joined', '人已报名')}`}{left > 0 && status !== 'ended' ? ` · ${t(`${left} left`, `仅剩 ${left} 席`)}` : ''}{waiting > 0 ? ` · ${t(`${waiting} on waitlist`, `${waiting} 人候补`)}` : ''}</span></header>
        <div className="ev-progress" role="progressbar" aria-valuemin={0} aria-valuemax={event.spots} aria-valuenow={Math.min(taken, event.spots)}><i style={{ width: `${Math.min(100, (taken / event.spots) * 100)}%` }} /></div>
        {wall.length ? <ul className="ev-people">{wall.map(p => <li key={p.key}>{p.guest ? <PersonAvatar id={p.key} name={p.name} avatar={p.avatar} size={48} /> : <QuickProfile id={p.key} name={p.name} avatar={p.avatar} size={48} />}<span>{p.name}</span></li>)}</ul>
          : <p className="text-muted-foreground text-sm">{t('No one has signed up yet. Be the first.', '还没有人报名，来做第一个吧。')}</p>}
      </section>

      <section className="ev-recap" aria-label={t('Event photos', '活动返图')}>
        <header><h2>{learn ? (event.kind === 'class' ? t('Class photos', '班课返图') : t('Programme photos', '课程返图')) : t('Event photos', '活动返图')}{recap.length > 0 && <small> · {recap.length}</small>}</h2>{!!user && (status === 'ongoing' || status === 'ended') && <Button size="sm" variant="sport" onClick={() => setRecapOpen(true)}>{t('Upload photos', '上传返图')}</Button>}</header>
        {recap.length ? <ul className="ev-recap-grid">{recap.map(p => <li key={p.src}><Link to="/posts/$id" params={{ id: p.postId }} aria-label={p.caption || t('Open post', '查看贴文')}><img src={p.src} alt="" loading="lazy" /></Link></li>)}</ul>
          : <p className="text-muted-foreground text-sm">{t('No photos from this event yet.', '还没有这场活动的返图。')}</p>}
        {recapOpen && <CommunityComposer open onOpenChange={setRecapOpen} hideTrigger recapEvent={{ id, title: event.title }} />}
      </section>

      {manage && <section className="ev-roster" aria-label={t('Attendee list for the host', '主办方名单管理')}>
        <header><h2>{t('Manage attendees', '名单管理')}</h2><span>{checkedCount} / {goingRows.length} {t('checked in', '已签到')}</span></header>
        <Button variant="sport" className="ev-scan-open" onClick={() => setScanOpen(true)}><ScanLine />{t('Scan tickets', '扫码核销')}</Button>
        {scan && <div className="ev-scan"><p>{t('Check in ticket', '核销电子票')} <strong>{scan}</strong>?</p><div><Button variant="sport" size="sm" onClick={() => { void act('checkin', { code: scan }).then(ok => { if (ok) setScan(''); }); }}>{t('Confirm check-in', '确认签到')}</Button><Button variant="ghost" size="sm" onClick={() => setScan('')}>{t('Dismiss', '忽略')}</Button></div></div>}
        {(viewer.data?.roster ?? []).length === 0 && <p className="text-muted-foreground text-sm">{t('Sign-ups will appear here with their contact details.', '报名者及其联系方式会显示在这里。')}</p>}
        <ul>{groupRoster(viewer.data?.roster ?? []).map((r: RosterRow) => <li key={r.id} className={`${r.status !== 'going' ? 'is-excused' : ''}${partyOf(r.fields) ? ' is-partner' : ''}`}>
          <PersonAvatar name={r.name} avatar={r.avatar} size={40} />
          <div className="ev-roster-info"><strong>{r.name}</strong>{partyOf(r.fields) && <small>{t('Partner of', '同行于')} {(viewer.data?.roster ?? []).find((x: RosterRow) => x.key === partyOf(r.fields))?.name ?? ''}</small>}{r.guests > 1 && <ul className="ev-roster-guests">{guestNamesOf(r.fields, r.guests).map((n, i) => <li key={i}><small>+{i + 1} · {n || `${r.name} +${i + 1}`}</small></li>)}</ul>}<a href={`tel:${r.phone.replace(/[^+0-9]/g, '')}`}><Phone size={13} />{r.phone}</a><FieldChips sport={event.sport} values={r.fields} zh={lang === 'zh'} />{r.note && <small>{r.note}</small>}<small>{r.code}{r.status === 'waitlist' ? ` · ${t('Waitlist', '候补中')}` : r.status === 'excused' ? ` · ${t('On leave', '已请假')}` : r.checkedInAt ? ` · ${t('Checked in', '已签到')}` : ''}</small></div>
          <div className="ev-roster-actions">
            {r.status === 'going' && <Button size="sm" variant={r.checkedInAt ? 'outline' : 'sport'} onClick={() => void act(r.checkedInAt ? 'undo_checkin' : 'checkin', { registrationId: r.id })}>{r.checkedInAt ? t('Undo', '撤销签到') : t('Check in', '签到')}</Button>}
            {r.status !== 'waitlist' && <Button size="sm" variant="ghost" onClick={() => void act(r.status === 'excused' ? 'restore' : 'excuse', { registrationId: r.id })}>{r.status === 'excused' ? t('Restore', '恢复') : t('Mark leave', '标记请假')}</Button>}
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (window.confirm(t(`Remove ${r.name} from this event?`, `确定移除 ${r.name}？`))) void act('remove', { registrationId: r.id }); }}>{t('Remove', '移除')}</Button>
          </div></li>)}</ul>
      </section>}
      {error && !formOpen && <p role="alert" className="text-destructive text-sm">{error}</p>}
    </div>

    <div className="ev-bar">
      {tour ? <div><strong>{t('From', '低至')} RM {startingFee(tour, now ?? 0)} {t('/ entry', '/ 报名')}</strong><small>{t(`${left} places left`, `剩余 ${left} 个名额`)} · {t('pay the host directly', '费用直接交给主办方')}</small></div>
      : <div><strong>{isClassEvent ? classFee : fee}</strong><small>{isClassEvent ? t('per session · pay the coach directly', '每节 · 费用直接交给教练') : event.price ? t('per person · your place is held; pay the host directly', '每人 · 报名即占位，费用直接交给主办方') : t('per person', '每人')}</small></div>}
      {isClassEvent && manage ? <Button variant="sport" onClick={() => setScanOpen(true)}><ScanLine />{t('Manage Class', '管理班课')}</Button>
        : mine ? <Button variant="sport" onClick={() => setTicketOpen(true)}>{queued ? <Hourglass /> : <TicketIcon />}{queued ? (waitPosition ? t(`Waitlist #${waitPosition}`, `候补第 ${waitPosition} 位`) : t('On the waitlist', '候补中')) : mine.status === 'excused' ? t('On leave · My ticket', '已请假 · 查看电子票') : t('Registered · My ticket', '已报名 · 查看电子票')}</Button>
        : tour && canRegister(status) && !tourClosed ? <Button variant="sport" onClick={() => { setTnTab('categories'); window.setTimeout(() => document.getElementById('tn-categories')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); }}>{t('Select category to register', '选择组别报名')}</Button>
        : tour ? <Button variant="outline" disabled>{tourClosed ? t('Registration closed', '报名已截止') : status === 'full' ? t('Full', '已满员') : t('Event ended', '活动已结束')}</Button>
        : canRegister(status) ? <Button variant="sport" disabled={!!user && viewer.isLoading} onClick={openForm}>{user ? (learn ? (isClassEvent ? t('Book Class', '预约班课') : t('Enrol now', '立即报名上课')) : t('Join now', '立即报名')) : t('Sign in to join', '登录后报名')}</Button>
          : waitlistOpen ? <Button variant="sportOutline" disabled={!!user && viewer.isLoading} onClick={openForm}><Hourglass />{user ? t('Join waitlist', '加入候补队列') : t('Sign in to join waitlist', '登录后加入候补')}</Button>
          : <Button variant="outline" disabled>{status === 'ongoing' ? t('Registration closed', '报名已截止') : t('Event ended', '活动已结束')}</Button>}
    </div>
    {notice && <div className="ev-toast" role="status">{notice}</div>}

    <Drawer open={formOpen} onOpenChange={setFormOpen}><DrawerContent className="ev-sheet">
      <DrawerTitle>{waitlistOpen ? t('Join the waitlist', '加入候补队列') : tour ? t('Register', '赛事报名') : t('Join this event', '报名参加')}</DrawerTitle>
      <DrawerDescription>{waitlistOpen ? t('This event is full. When a place frees up, the next person in line gets it automatically and is notified.', '活动已满员。有人取消时，会按排队顺序自动递补并通知你。') : tour && division ? `${division.name} · RM ${currentFee(division, now ?? 0)}` : `${event.title} · ${fee}`}</DrawerDescription>
      <form onSubmit={e => void submit(e)} className="ev-form">
        <label>{t('Name', '姓名')}<Input value={form.name} maxLength={80} autoComplete="name" onChange={e => setForm({ ...form, name: e.target.value })} required /></label>
        <label>{t('Phone number', '联系电话')}<Input value={form.phone} type="tel" inputMode="tel" autoComplete="tel" placeholder="+60 12-345 6789" onChange={e => setForm({ ...form, phone: e.target.value })} required /></label>
        {!waitlistOpen && !tour && <div className="ev-party"><span>{t('Places', '人数')}</span><div role="group" aria-label={t('Places', '人数')}>{Array.from({ length: Math.min(MAX_PARTY, Math.max(1, left)) }, (_, i) => i + 1).map(n => <button type="button" key={n} aria-pressed={form.guests === n} onClick={() => { setForm({ ...form, guests: n }); setPartners(prev => Array.from({ length: n - 1 }, (_, i) => prev[i] ?? emptyPartner())); }}>{n}</button>)}</div></div>}
        {tour && division?.entry === 'team' && <label>{t('Team name', '队名')}<Input value={teamName} maxLength={40} onChange={e => setTeamName(e.target.value)} required /></label>}
        {tour && division && division.entry !== 'individual' && <strong>{division.entry === 'pair' ? t('Your partner', '你的搭档') : t('Team members', '队员')}</strong>}
        {!waitlistOpen && partners.slice(0, tour && division ? entrySize(division) - 1 : form.guests - 1).map((p, i) => <PartnerFields key={i} index={i} value={p} sport={event.sport} identity={actor} zh={lang === 'zh'} taken={partners.flatMap(x => x.userKey ? [x.userKey] : [])} onChange={v => setPartners(prev => prev.map((x, k) => k === i ? v : x))} />)}
        {tour && kitNeedsSize(tour) && <div className="ev-field"><span>{t('Jersey / T-shirt size', '衣服尺码')}</span><div role="group" aria-label={t('Size', '尺码')}>{kitSizes.map(z => <button type="button" key={z} aria-pressed={kitSize === z} onClick={() => setKitSize(z)}>{z}</button>)}</div></div>}
        {tour && kitNeedsDiet(tour) && <div className="ev-field"><span>{t('Meal preference', '饮食忌口')}</span><div role="group" aria-label={t('Meal preference', '饮食忌口')}>{dietOptions.map(d => <button type="button" key={d.id} aria-pressed={diet === d.id} onClick={() => setDiet(d.id)}>{zhUi ? d.zh : d.en}</button>)}</div></div>}
        {extraFields.length > 0 && <fieldset className="ev-fields"><strong>{sportName} · {t('Sign-up details', '报名信息')}</strong>
          {extraFields.map(f => f.type === 'choice' ? <div key={f.key} className="ev-field"><span>{t(f.en, f.zh)}{!f.required && ` (${t('optional', '选填')})`}</span><div role="group" aria-label={t(f.en, f.zh)}>{(f.options ?? []).map(o => <button type="button" key={o[0]} aria-pressed={fields[f.key] === o[0]} onClick={() => setFields({ ...fields, [f.key]: fields[f.key] === o[0] && !f.required ? '' : o[0] })}>{t(o[1], o[2])}</button>)}</div></div>
            : f.type === 'check' ? <label key={f.key} className="ev-check"><input type="checkbox" checked={fields[f.key] === 'yes'} onChange={e => setFields({ ...fields, [f.key]: e.target.checked ? 'yes' : '' })} /><span>{t(f.en, f.zh)}</span></label>
              : <label key={f.key}>{t(f.en, f.zh)}{!f.required && ` (${t('optional', '选填')})`}<Input value={fields[f.key] ?? ''} maxLength={80} {...(f.type === 'tel' ? { type: 'tel', inputMode: 'tel' as const, placeholder: '+60 12-345 6789' } : {})} onChange={e => setFields({ ...fields, [f.key]: e.target.value })} /></label>)}
        </fieldset>}
        <label>{t('Note for the host (optional)', '给主办方的备注（选填）')}<Textarea value={form.note} maxLength={300} rows={2} placeholder={t('Your level, or anything the host should know', '你的水平，或想让主办方知道的事')} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
        {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
        <Button type="submit" variant="sport" disabled={busy}>{busy ? t('Saving…', '提交中…') : waitlistOpen ? t('Join waitlist', '加入候补队列') : t('Confirm registration', '确认报名')}</Button>
      </form>
    </DrawerContent></Drawer>

    <Dialog open={ticketOpen && !!mine} onOpenChange={setTicketOpen}><DialogContent className="ev-ticket-dialog">
      {mine && queued && <article className="ev-waitcard"><Hourglass size={30} /><DialogTitle>{waitPosition ? t(`Waitlist #${waitPosition}`, `候补第 ${waitPosition} 位`) : t('On the waitlist', '候补中')}</DialogTitle><DialogDescription>{t('You do not have a place yet. If someone cancels, places are handed out in queue order and you will get a notification with your ticket.', '你目前还没有名额。有人取消时会按排队顺序自动递补，届时你会收到通知和电子票。')}</DialogDescription><p>{event.title}</p></article>}
      {mine && !queued && <TicketCard ticket={mine} partners={viewer.data?.partners ?? []} event={event} zh={lang === 'zh'} locale={locale} fixedDate={fixedDate} />}
      {mine && !queued && <FieldChips sport={event.sport} values={mine.fields} zh={lang === 'zh'} />}
      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
      {mine && !mine.checkedInAt && status !== 'ended' && <Button variant="ghost" className="text-destructive" disabled={busy} onClick={() => void cancelMine()}>{queued ? t('Leave waitlist', '退出候补') : t('Cancel my registration', '取消报名')}</Button>}
    </DialogContent></Dialog>
    {manage && <EventScanner open={scanOpen} onOpenChange={setScanOpen} zh={lang === 'zh'} checked={checkedCount} total={goingRows.length} onCode={scanTicket} />}
    {posterOpen && <EventPoster open onOpenChange={setPosterOpen} zh={lang === 'zh'} info={{ title: event.title, tags: `${sportName} · ${eventKindLabel(event.kind, false)}`, when: fixedDate ? new Date(event.date).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : event.date, venue: `${event.place} · ${event.region}`, host: event.host ?? '', fee, image: event.image ?? '', url: `${window.location.origin}/events/${id}` }} />}
  </section>;
}

function FieldChips({ sport, values, zh }: { sport: string; values: FieldValues; zh: boolean }) {
  const items = describeFields(sport, values, zh);
  return items.length ? <ul className="ev-extra">{items.map(i => <li key={i.key}><b>{i.label}</b>{i.value}</li>)}</ul> : null;
}

function TicketCard({ ticket, partners, event, zh, locale, fixedDate }: { ticket: Ticket; partners: string[]; event: EventView; zh: boolean; locale: string; fixedDate: boolean }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);
  return <article className="ev-ticket">
    <header><small>JustIn Sports · {t('Event pass', '电子票')}</small><DialogTitle>{event.title}</DialogTitle><DialogDescription>{t('Show this code to the host at the venue.', '到场时向主办方出示此二维码。')}</DialogDescription></header>
    <dl>
      <div><dt>{t('Holder', '持票人')}</dt><dd>{ticket.name}{ticket.guests > 1 ? ` +${ticket.guests - 1}` : ''}{partners.map((n, i) => <small key={i} className="block">+{i + 1} · {n}</small>)}</dd></div>
      <div><dt>{t('When', '时间')}</dt><dd>{fixedDate ? new Date(event.date).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : event.date}</dd></div>
      <div><dt>{t('Venue', '场地')}</dt><dd>{event.place}</dd></div>
      <div><dt>{t('Ticket no.', '票号')}</dt><dd className="ev-code">{ticket.code}</dd></div>
    </dl>
    <div className="ev-qr">{origin && <QRCodeSVG value={`${origin}/events/${event.id}?checkin=${ticket.code}`} size={168} marginSize={2} />}
      {ticket.checkedInAt ? <p className="ev-checked"><CheckCircle2 size={16} />{t('Checked in', '已签到')}</p> : ticket.status === 'excused' ? <p>{t('Marked on leave by the host', '主办方已标记请假')}</p> : <p>{t('Not checked in yet', '尚未签到')}</p>}</div>
  </article>;
}
