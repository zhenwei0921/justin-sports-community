import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronDown, Globe, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LocationPicker } from '@/components/location-picker';
import { PublishAsSelect, usePublishAuthor } from '@/lib/publish-as';
import { useCommunity } from '@/lib/members';
import { useLang } from '@/lib/i18n';
import { merchants, sports } from '@/lib/catalog';
import { findCity } from '@/lib/geo';
import { hostedEventSchema } from '@/lib/phase-two';
import {
  activityTypesFor, ageGroups, detailFieldsFor, durationLabel, durationMinutes, endFromDuration, eventDefaults, feeTypes, freezeHours, genderOptions, hostRoles,
  isLaunchSport, levels, privacyTypes, repeatOptions, sessionTypes, type Choice,
} from '@/lib/event-options';
import type { ArenaEvent } from '@/lib/catalog';
import { classAgeGroups, classDurations, classFocusFor, classGearFor, classPayModes, classTypes } from '@/lib/class-options';
import { TournamentForm, emptyTournament, type TournamentDraft } from '@/components/tournament-form';
import { startingFee, totalSeats, tournamentSchema, tournamentConfig } from '@/lib/tournament-options';
import type { z } from 'zod';

export type ComposedEvent = z.output<typeof hostedEventSchema>;
const isStamp = (d: string) => /^\d{4}-\d{2}-\d{2}T/.test(d);
const eventKinds: Choice[] = [{ id: 'activity', en: 'Activity', zh: '活动' }, { id: 'tournament', en: 'Tournament', zh: '比赛' }, { id: 'class', en: 'Class', zh: '班课' }, { id: 'programme', en: 'Programme', zh: '课程项目' }];

async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const scale = Math.min(1, 800 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
    const context = canvas.getContext('2d'); if (!context) throw new Error('canvas');
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .7);
  } finally { URL.revokeObjectURL(url); }
}
function Fold({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return <details className="ec-fold"><summary><span>{title}{hint && <small>{hint}</small>}</span><ChevronDown size={18} aria-hidden="true" /></summary><div className="ec-fold-body">{children}</div></details>;
}
/** Quick tags plus the host's own words. */
function TagPicker({ label, options, value, onChange, zh }: { label: string; options: readonly (readonly [string, string])[]; value: string[]; onChange: (v: string[]) => void; zh: boolean }) {
  const [text, setText] = useState('');
  const custom = value.filter(v => !options.some(o => o[0] === v));
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter(x => x !== v) : [...value, v]);
  const add = () => { const v = text.trim().slice(0, 60); if (v && !value.includes(v)) onChange([...value, v]); setText(''); };
  return <div className="ec-tags"><span>{label}</span>
    <div className="ec-chips" role="group" aria-label={label}>{options.map(o => <button type="button" key={o[0]} aria-pressed={value.includes(o[0])} onClick={() => toggle(o[0])}>{zh ? o[1] : o[0]}</button>)}{custom.map(v => <button type="button" key={v} aria-pressed onClick={() => toggle(v)}>{v} ×</button>)}</div>
    <div className="ec-tag-add"><Input value={text} maxLength={60} placeholder={zh ? '+ 自定义' : '+ Custom'} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><Button type="button" variant="outline" size="sm" onClick={add}>{zh ? '添加' : 'Add'}</Button></div>
  </div>;
}
function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="ec-toggle"><span><strong>{label}</strong>{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} /></label>;
}
function ChoiceSelect({ label, value, onChange, list, zh, blank }: { label: string; value: string; onChange: (v: string) => void; list: Choice[]; zh: boolean; blank?: string }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>{blank !== undefined && <option value="">{blank}</option>}{list.map(c => <option key={c.id} value={c.id}>{zh ? c.zh : c.en}</option>)}</select></label>;
}

/**
 * The one event form for the Arena / profile (Host an event) and for club communities. It opens as a full page over the app;
 * the back arrow closes it and the page underneath is exactly where the member left it.
 */
export function EventComposer({ mode, clubName, initial, onSubmit, onClose }: {
  mode: 'arena' | 'club'; clubName?: string; initial?: ArenaEvent | null;
  onSubmit: (event: ComposedEvent, options: { membersOnly: boolean }) => Promise<void>; onClose: () => void;
}) {
  const zh = useLang().lang === 'zh';
  const t = (en: string, cn: string) => (zh ? cn : en);
  const { me, findMember } = useCommunity(); const author = usePublishAuthor();
  const hostName = mode === 'club' ? (clubName ?? '') : (findMember(author)?.name ?? me?.name ?? '');
  const x = initial;
  const [kind, setKind] = useState<string>(x?.kind ?? 'activity');
  const [sport, setSport] = useState(x?.sport ?? 'taekwondo');
  const [sessionType, setSessionType] = useState(x?.sessionType ?? '');
  const [activityType, setActivityType] = useState(x?.activityType ?? '');
  const [title, setTitle] = useState(x?.title ?? '');
  const [description, setDescription] = useState(x?.description ?? '');
  const [image, setImage] = useState<string | undefined>(x?.image);
  const [date, setDate] = useState(x && isStamp(x.date) ? x.date.slice(0, 16) : '');
  const [duration, setDuration] = useState(x?.duration ? String(x.duration) : '');
  const [region, setRegion] = useState(() => findCity(x?.region)?.id ?? 'my-kl');
  const venues = useMemo(() => merchants.filter(m => m.kind === 'venue'), []);
  const [venueId, setVenueId] = useState(x?.venueId ?? (x ? 'own' : ''));
  const [place, setPlace] = useState(x?.venueId ? '' : (x?.place ?? ''));
  const [spots, setSpots] = useState(String(x?.spots ?? 12));
  const [privacy, setPrivacy] = useState<string>(x?.privacy ?? eventDefaults.privacy);
  const [feeType, setFeeType] = useState<string>(x?.feeType ?? (x && x.price > 0 ? 'fixed' : 'free'));
  const [fee, setFee] = useState(String(x?.price ?? 0));
  const [level, setLevel] = useState(x?.level ?? '');
  const [details, setDetails] = useState<Record<string, string>>(x?.sportDetails ?? {});
  const [gender, setGender] = useState<string>(x?.gender ?? '');
  const [ageGroup, setAgeGroup] = useState<string>(x?.ageGroup ?? '');
  const [repeat, setRepeat] = useState(x?.repeat ?? 'none');
  const [hostRole, setHostRole] = useState<string>(x?.hostRole ?? eventDefaults.hostRole);
  const [freeze, setFreeze] = useState(String(x?.cancelFreeze ?? 0));
  const [autoApprove, setAutoApprove] = useState(x?.autoApprove ?? true);
  const [plusOne, setPlusOne] = useState(x?.allowPlusOne ?? true);
  const [chat, setChat] = useState(x?.eventChat ?? true);
  const [invite, setInvite] = useState(x?.allowInvite ?? true);
  const [membersOnly, setMembersOnly] = useState(x?.membersOnly ?? false);
  const [tour, setTour] = useState<TournamentDraft>(() => x?.tournament ?? emptyTournament());
  const ci = x?.classInfo;
  const [instructor, setInstructor] = useState(ci?.instructor ?? '');
  const [instructorTitle, setInstructorTitle] = useState(ci?.instructorTitle ?? '');
  const [classType, setClassType] = useState<string>(ci?.classType ?? 'group');
  const [pay, setPay] = useState<string>(ci?.pay ?? 'dropin');
  const [minStudents, setMinStudents] = useState(ci?.minStudents ? String(ci.minStudents) : '');
  const [focus, setFocus] = useState<string[]>(ci?.focus ?? []);
  const [provided, setProvided] = useState<string[]>(ci?.provided ?? []);
  const [bring, setBring] = useState<string[]>(ci?.bring ?? []);
  const isClass = kind === 'class';
  const isTournament = kind === 'tournament';
  // A tournament host organises by default: they don't take a player seat.
  useEffect(() => { if (!x && (isTournament || isClass)) setHostRole('only'); else if (!x) setHostRole(eventDefaults.hostRole); }, [isTournament, isClass, x]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = prev; }; }, []);
  const activityList = activityTypesFor(sport, kind);
  const detailFields = detailFieldsFor(sport);
  useEffect(() => { if (!activityList.some(a => a.id === activityType)) setActivityType(''); }, [sport, kind]);   // eslint-disable-line react-hooks/exhaustive-deps
  const launch = isLaunchSport(sport) && kind === 'activity';
  // A sport change reloads that sport's formats: keep the chosen one only if the new sport offers it.
  useEffect(() => { if (tour.format && !tournamentConfig(sport).formats.includes(tour.format)) { const { format: _f, ...rest } = tour; setTour(rest); } }, [sport]);   // eslint-disable-line react-hooks/exhaustive-deps
  const venueChoices = [...venues.filter(v => v.region === (findCity(region)?.name ?? region)), ...venues.filter(v => v.region !== (findCity(region)?.name ?? region))];

  function changePrivacy(value: string) { setPrivacy(value); if (!x) setAutoApprove(value !== 'private'); }
  async function onPhoto(file?: File) { if (!file) return; try { setImage(await shrinkPhoto(file)); } catch { setError(t('Choose a valid image.', '请选择有效的图片。')); } }
  function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    const venue = venues.find(v => v.id === venueId);
    const missing = !title.trim() || !date || !(venue || place.trim()) || (isTournament ? false : (!spots || !level || (feeType !== 'free' && !(Number(fee) > 0)) || (isClass && pay !== 'trial' && !(Number(fee) > 0)))) || (launch && (!sessionType || !activityType));
    if (isTournament) {
      const bad = tournamentSchema.safeParse(tour);
      if (!bad.success || !tour.format || !tour.regDeadline || tour.divisions.some(d => !d.name.trim())) { setError(t('Add at least one named division, a format and the registration deadline.', '请至少添加一个有名称的组别，并选择赛制和报名截止日期。')); return; }
      if (tour.regDeadline > date.slice(0, 10)) { setError(t('Registration must close on or before the event date.', '报名截止日期不能晚于比赛日。')); return; }
    }
    if (missing) { setError(t('Please fill in every required field.', '请填写所有必填项目。')); return; }
    const cleaned = Object.fromEntries(Object.entries(details).filter(([k, v]) => v.trim() && detailFields.some(f => f.key === k)));
    const parsed = hostedEventSchema.safeParse({
      title, host: hostName || 'Host', kind, sport, region: findCity(region)?.name ?? region, date, endsAt: endFromDuration(date, duration ? Number(duration) : undefined),
      place: venue ? venue.name : place.trim(),
      spots: isTournament ? totalSeats(tour) : spots, price: isTournament ? startingFee(tour, Date.now()) : isClass ? (pay === 'trial' ? 0 : fee) : feeType === 'free' ? 0 : fee, description, ...(image ? { image } : {}),
      ...(isTournament ? { tournament: tour } : {}),
      ...(isClass ? { classInfo: { classType, pay, ...(instructor.trim() ? { instructor: instructor.trim() } : {}), ...(instructorTitle.trim() ? { instructorTitle: instructorTitle.trim() } : {}), ...(Number(minStudents) > 0 ? { minStudents: Number(minStudents) } : {}), ...(focus.length ? { focus } : {}), ...(provided.length ? { provided } : {}), ...(bring.length ? { bring } : {}) } } : {}),
      ...(venue ? { venueId: venue.id } : {}), ...(duration ? { duration: Number(duration) } : {}),
      ...(launch ? { sessionType, activityType } : {}), privacy, feeType: isTournament ? (startingFee(tour, Date.now()) > 0 ? 'fixed' : 'free') : isClass ? (pay === 'trial' ? 'free' : 'fixed') : feeType, ...(level ? { level } : {}),
      ...(Object.keys(cleaned).length ? { sportDetails: cleaned } : {}), ...(gender ? { gender } : {}), ...(ageGroup ? { ageGroup } : {}),
      ...(repeat !== 'none' && !isTournament ? { repeat } : {}), hostRole: isClass ? 'only' : hostRole, cancelFreeze: Number(freeze), autoApprove, allowPlusOne: isTournament || isClass ? false : plusOne, eventChat: chat, allowInvite: invite,
    });
    if (!parsed.success) { setError(t('Please check the event details.', '请检查活动资料。')); return; }
    setBusy(true);
    onSubmit(parsed.data, { membersOnly }).then(onClose, (err: unknown) => setError(err instanceof Error && err.message ? err.message : t('Could not publish your event. Please try again.', '无法发布活动，请重试。'))).finally(() => setBusy(false));
  }

  const page = <div className="ec-page" role="dialog" aria-modal="true" aria-label={t('Host an event', '主办活动')}>
    <header className="ec-head"><button type="button" className="ec-back" aria-label={t('Back', '返回')} onClick={onClose}><ArrowLeft size={22} /></button><h1>{x ? t('Edit event', '编辑活动') : mode === 'club' ? t('Host a club event', '发布俱乐部活动') : t('Host an event', '主办活动')}</h1></header>
    <form className="ec-form" onSubmit={submit}>
      {mode === 'arena' ? <><PublishAsSelect />{hostName && <p className="ec-hostline">{t('Hosted by', '主办方')}: <strong>{hostName}</strong></p>}</>
        : <div className="cc-scope-pick" role="radiogroup" aria-label={t('Who can join', '参与范围')}>
          <button type="button" role="radio" aria-checked={!membersOnly} onClick={() => setMembersOnly(false)}><Globe size={16} /><span><strong>{t('Open to all', '公开加入')}</strong><small>{t('Shown on the club page and Arena.', '显示在俱乐部主页和 Arena。')}</small></span></button>
          <button type="button" role="radio" aria-checked={membersOnly} onClick={() => setMembersOnly(true)}><Lock size={16} /><span><strong>{t('Members only', '仅限成员')}</strong><small>{t('Only joined members can see it.', '只有已加入的成员能看到。')}</small></span></button>
        </div>}

      <section className="ec-block"><h2>{t('Sport and event type', '运动与活动类型')}</h2>
        <div className="phase-form-row">
          <label>{t('Sport', '运动')} *<select value={sport} onChange={e => setSport(e.target.value)}>{sports.map(s => <option key={s.id} value={s.id}>{zh ? (s.zh ?? s.name) : s.name}</option>)}</select></label>
          <ChoiceSelect label={`${t('Event type', '活动类型')} *`} value={kind} onChange={setKind} list={eventKinds} zh={zh} />
        </div>
        {isClass && <>
          <ChoiceSelect label={`${t('Class type', '课程形式')} *`} value={classType} onChange={setClassType} list={classTypes} zh={zh} />
          <div className="phase-form-row"><label>{t('Instructor / Coach', '授课教练')}<Input value={instructor} maxLength={80} placeholder={mode === 'arena' && !hostName ? '' : t(`Default: ${hostName || 'you'}`, `默认：${hostName || '本人'}`)} onChange={e => setInstructor(e.target.value)} /></label>
            <label>{t('Title / grade', '头衔 / 段位')}<Input value={instructorTitle} maxLength={80} placeholder={t('e.g. Black Belt 4th Dan', '如：黑带四段')} onChange={e => setInstructorTitle(e.target.value)} /></label></div>
        </>}
        {launch && <>
          <ChoiceSelect label={`${t('Sessions', '场次类型')} *`} value={sessionType} onChange={setSessionType} list={sessionTypes} zh={zh} blank={t('Choose…', '请选择…')} />
          <ChoiceSelect label={`${t('Activity', '活动项目')} *`} value={activityType} onChange={setActivityType} list={activityList} zh={zh} blank={t('Choose…', '请选择…')} />
        </>}
      </section>

      <section className="ec-block"><h2>{t('Meet', '聚会资料')}</h2>
        <label>{t('Event title', '活动名称')} *<Input value={title} onChange={e => setTitle(e.target.value)} maxLength={100} required /></label>
        <label>{t('Description', '活动介绍')}<Textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={1500} /></label>
        <label>{isTournament ? t('Banner (landscape poster)', '赛事主视觉海报 (横版)') : t('Cover photo', '封面图')}<Input type="file" accept="image/*" onChange={e => { void onPhoto(e.target.files?.[0]); }} /></label>
        {image && <img className="checkout-photo" src={image} alt={t('Cover photo', '封面图')} />}
        <label>{t('Date and time', '日期与时间')} *<Input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} required /></label>
        <label>{t('Duration', '时长')}<select value={duration} onChange={e => setDuration(e.target.value)}><option value="">{t('Not set — ends at 23:59 that day', '不选择 — 当天 23:59 结束')}</option>{(isClass ? classDurations : durationMinutes).map(m => <option key={m} value={m}>{durationLabel(m, zh)}</option>)}</select></label>
        {isClass && !x && <ChoiceSelect label={t('Repeat this class weekly', '每周重复排课')} value={repeat} onChange={setRepeat} list={repeatOptions} zh={zh} />}
        <label>{t('Region', '地区')} *<LocationPicker value={region} onChange={setRegion} zh={zh} allowAnywhere={false} citiesOnly label={t('Region', '地区')} /></label>
        <label>{t('Venue', '场地')} *<select value={venueId} onChange={e => setVenueId(e.target.value)}><option value="">{t('Choose a venue…', '选择场地…')}</option>{venueChoices.map(v => <option key={v.id} value={v.id}>{v.name} · {v.region}</option>)}<option value="own">{t('Add my own venue', '自行添加场地')}</option></select></label>
        {venueId === 'own' && <label>{t('Venue name and address', '场地名称与地址')} *<Input value={place} onChange={e => setPlace(e.target.value)} maxLength={160} /></label>}
      </section>

      <section className="ec-block"><h2>{isTournament ? t('Privacy', '隐私') : t('Meet setting', '聚会设置')}</h2>
        {isTournament ? <ChoiceSelect label={`${t('Privacy', '隐私')} *`} value={privacy} onChange={changePrivacy} list={privacyTypes} zh={zh} /> : <>
          <div className="phase-form-row">
            <label>{isClass ? t('Class capacity', '班级人数上限') : t('Number of players', '参加人数')} *<Input type="number" min={1} step={1} value={spots} onChange={e => setSpots(e.target.value)} required /></label>
            <ChoiceSelect label={`${t('Privacy', '隐私')} *`} value={privacy} onChange={changePrivacy} list={privacyTypes} zh={zh} />
          </div>
          {isClass ? <>
            <label>{t('Min students to run (optional)', '最低开班人数 (选填)')}<Input type="number" min={1} step={1} value={minStudents} onChange={e => setMinStudents(e.target.value)} /></label>
            <div className="phase-form-row">
              <ChoiceSelect label={`${t('Fee type', '收费模式')} *`} value={pay} onChange={setPay} list={classPayModes} zh={zh} />
              <label>{t('Price per session (RM)', '单节价格 (RM)')}{pay !== 'trial' && ' *'}<Input type="number" min={0} step="0.01" value={pay === 'trial' ? '0' : fee} disabled={pay === 'trial'} onChange={e => setFee(e.target.value)} /></label>
            </div>
            {pay === 'credit' && <p className="ec-hostline">{t('Students see "1 Credit" and the price. Package credits are settled with you directly for now.', '学员会看到「1 课时」和单节价格。课时包目前由你与学员线下核销。')}</p>}
          </> : <div className="phase-form-row">
            <ChoiceSelect label={`${t('Fee type', '费用类型')} *`} value={feeType} onChange={setFeeType} list={feeTypes} zh={zh} />
            <label>{t('Meet fee (RM)', '聚会费用 (RM)')}{feeType !== 'free' && ' *'}<Input type="number" min={0} step="0.01" value={feeType === 'free' ? '0' : fee} disabled={feeType === 'free'} onChange={e => setFee(e.target.value)} /></label>
          </div>}
          <ChoiceSelect label={`${t('Sport level', '运动水平')} *`} value={level} onChange={setLevel} list={levels} zh={zh} blank={t('Choose…', '请选择…')} />
        </>}
      </section>

      {isTournament && <TournamentForm sport={sport} zh={zh} value={tour} onChange={setTour} />}

      {isClass && <Fold title={t('Class details', '课程内容与器材')} hint={t('Optional', '选填')}>
        <TagPicker label={t('Class focus / syllabus', '本节教学重点')} options={classFocusFor(sport)} value={focus} onChange={setFocus} zh={zh} />
        <TagPicker label={t('Equipment provided', '场地 / 教练提供器材')} options={classGearFor(sport).provided} value={provided} onChange={setProvided} zh={zh} />
        <TagPicker label={t('Student must bring', '学员自备装备')} options={classGearFor(sport).bring} value={bring} onChange={setBring} zh={zh} />
      </Fold>}

      {!isTournament && !isClass && detailFields.length > 0 && <Fold title={t('Sport details', '运动详情')} hint={t('Optional', '选填')}>
        {detailFields.map(f => <label key={f.key}>{zh ? f.zh : f.en}
          {f.type === 'text' ? <Input value={details[f.key] ?? ''} maxLength={300} onChange={e => setDetails(d => ({ ...d, [f.key]: e.target.value }))} />
            : <select value={details[f.key] ?? ''} onChange={e => setDetails(d => ({ ...d, [f.key]: e.target.value }))}><option value="">–</option>{f.type === 'yesno' ? <><option value="yes">{t('Yes', '是')}</option><option value="no">{t('No', '否')}</option></> : f.options?.map(o => <option key={o} value={o}>{o}</option>)}</select>}
        </label>)}
      </Fold>}

      <Fold title={t('Advanced options', '进阶选项')} hint={t('Optional', '选填')}>
        <div className="phase-form-row"><ChoiceSelect label={t('Gender', '性别')} value={gender} onChange={setGender} list={genderOptions.slice(1)} zh={zh} blank={t('No restriction', '不限')} /><ChoiceSelect label={t('Age group', '年龄层')} value={ageGroup} onChange={setAgeGroup} list={isClass ? [...classAgeGroups, ...ageGroups.slice(1)] : ageGroups.slice(1)} zh={zh} blank={t('No restriction', '不限')} /></div>
        {!x && !isTournament && !isClass && <ChoiceSelect label={t('Regular event', '定期活动')} value={repeat} onChange={setRepeat} list={repeatOptions} zh={zh} />}
        <div className="phase-form-row">{isClass ? <label>{t('Host role', '主办角色')}<Input value={t('Coach / Instructor (no student seat)', '教练 / 授课 (不占学员名额)')} disabled readOnly /></label> : <ChoiceSelect label={t('Host role', '主办角色')} value={hostRole} onChange={setHostRole} list={hostRoles} zh={zh} />}
          <label>{t('Cancellation freeze', '取消冻结')}<select value={freeze} onChange={e => setFreeze(e.target.value)}>{freezeHours.map(h => <option key={h} value={h}>{h === 0 ? t('None', '无') : t(`${h} hours before`, `开始前 ${h} 小时`)}</option>)}</select></label></div>
        <Toggle label={t('Auto approve', '自动批准')} hint={t('Off: you approve each person before they can join.', '关闭后需主办方批准才能加入。')} checked={autoApprove} onChange={setAutoApprove} />
        {!isTournament && !isClass && <Toggle label={t('Allow +1 requests', '允许 +1 邀请')} checked={plusOne} onChange={setPlusOne} />}
        <Toggle label={t('Event chat', '活动群聊')} checked={chat} onChange={setChat} />
        <Toggle label={t('Members can invite friends', '允许成员邀请朋友')} checked={invite} onChange={setInvite} />
      </Fold>

      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button type="submit" variant="sport" className="ec-submit" disabled={busy}>{x ? t('Save changes', '保存修改') : t('Publish event', '发布活动')}</Button>
    </form>
  </div>;
  return typeof document === 'undefined' ? null : createPortal(page, document.body);
}
