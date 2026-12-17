import { z } from 'zod';

/** Event options for the six launch sports. Pure data and helpers, shared by the host form, the event page, AI picks and the server. */
export const launchSports = ['taekwondo', 'badminton', 'running', 'fitness', 'cycling', 'pickleball'] as const;
export type LaunchSport = typeof launchSports[number];
export const isLaunchSport = (sport: string): sport is LaunchSport => (launchSports as readonly string[]).includes(sport);

export type Choice = { id: string; en: string; zh: string };
const pick = (id: string, en: string, zh = en): Choice => ({ id, en, zh });

export const sessionTypes: Choice[] = [pick('social', 'Social', '社交'), pick('training', 'Training', '训练'), pick('competitive', 'Competitive', '竞技')];

/** Activity types for activity events, per sport. */
export const activityTypes: Record<LaunchSport, Choice[]> = {
  taekwondo: [pick('poomsae', 'Poomsae', '品势'), pick('sparring', 'Sparring/Kyorugi', '对练 / 竞技'), pick('tricking', 'Tricking', 'Tricking'), pick('pad-work', 'Pad Work/Conditioning', '脚靶 / 体能'), pick('grading-prep', 'Grading Prep', '升级备考')],
  badminton: [pick('singles', 'Singles', '单打'), pick('doubles', 'Doubles', '双打'), pick('round-robin', 'Round Robins', '循环赛'), pick('open-play', 'Open Plays', '开放打')],
  running: [pick('easy-run', 'Easy Run', '轻松跑'), pick('trail-run', 'Trail Run', '越野跑'), pick('lsd-run', 'LSD Run', 'LSD 长距离慢跑'), pick('pace-group', 'Pace Group Run', '配速组跑'), pick('interval-tempo', 'Interval/Tempo Run', '间歇 / 节奏跑')],
  cycling: [pick('easy-ride', 'Easy Ride', '轻松骑'), pick('trail-ride', 'Trail Ride', '越野骑'), pick('hill-ride', 'Hill Ride', '爬坡骑'), pick('peloton-tempo', 'Peloton/Tempo Ride', '车队 / 节奏骑')],
  fitness: [pick('gym-lifting', 'Gym/Lifting', '健身房 / 举铁'), pick('outdoor-hiit', 'Outdoor HIIT', '户外 HIIT'), pick('hyrox', 'HYROX/Functional Prep', 'HYROX / 功能性备赛'), pick('street-workout', 'Street Workout', '街头健身'), pick('mobility', 'Mobility & Stretch', '灵活性与拉伸')],
  pickleball: [pick('singles', 'Singles', '单打'), pick('doubles', 'Doubles', '双打'), pick('round-robin', 'Round Robins', '循环赛'), pick('open-play', 'Open Plays', '开放打')],
};
/** Activity types only exist for Activity events of the six launch sports. */
export const activityTypesFor = (sport: string, kind: string): Choice[] => (kind === 'activity' && isLaunchSport(sport) ? activityTypes[sport] : []);

export const levels: Choice[] = [pick('beginner', 'Beginner', '初学'), pick('intermediate', 'Intermediate', '中级'), pick('advanced', 'Advanced', '高级'), pick('professional', 'Professional / Coach', '专业 / 教练')];
export const feeTypes: Choice[] = [pick('free', 'Free', '免费'), pick('split', 'Split cost', '分摊费用'), pick('fixed', 'Fixed fee', '固定费用')];
export const privacyTypes: Choice[] = [pick('public', 'Public', '公开'), pick('private', 'Private', '私人')];
export const genderOptions: Choice[] = [pick('', 'No restriction', '不限'), pick('male', 'Male', '男'), pick('female', 'Female', '女')];
export const ageGroups: Choice[] = [pick('', 'No restriction', '不限'), pick('adult', 'Adult (18–55)', '成人 (18–55)'), pick('junior', 'Junior (under 18)', '青少年 (18 岁以下)'), pick('senior', 'Senior (above 55)', '长者 (55 岁以上)')];
export const repeatOptions: Choice[] = [pick('none', 'None', '不重复'), pick('1', 'Repeat for 1 week', '重复 1 周'), pick('2', 'Repeat for 2 weeks', '重复 2 周'), pick('3', 'Repeat for 3 weeks', '重复 3 周'), pick('4', 'Repeat for 4 weeks', '重复 4 周'), pick('ongoing', 'Until further action', '持续，直到主办方停止')];
export const hostRoles: Choice[] = [pick('play', 'Host and play', '主办并参加'), pick('only', 'Host only', '仅主办')];
export const freezeHours = [0, 2, 4, 6, 8, 12, 24] as const;

/** Meet length in minutes: half an hour up to seven days. */
export const durationMinutes = [30, 60, 90, 120, 150, 180, 240, 300, 360, 480, ...[1, 2, 3, 4, 5, 6, 7].map(d => d * 1440)];
export function durationLabel(minutes: number, zh = false): string {
  if (minutes >= 1440 && minutes % 1440 === 0) { const d = minutes / 1440; return zh ? `${d} 天` : `${d} day${d > 1 ? 's' : ''}`; }
  const h = minutes / 60;
  return zh ? `${h} 小时` : `${h} hr`;
}

export type DetailField = { key: string; en: string; zh: string; type: 'text' | 'select' | 'yesno'; options?: readonly string[] };
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
const courts: DetailField = { key: 'courts', en: 'Number of courts', zh: '场地片数', type: 'select', options: range(1, 12) };
const ball: DetailField = { key: 'ballBrand', en: 'Ball brand', zh: '用球品牌', type: 'text' };
const bringGear: DetailField = { key: 'bringGear', en: 'Bring your own equipment', zh: '自备装备', type: 'yesno' };
const runPace: DetailField = { key: 'pace', en: 'Target pace (min/km)', zh: '目标配速 (分钟/公里)', type: 'select', options: ['Under 4:00', '4:00–4:30', '4:30–5:00', '5:00–5:30', '5:30–6:00', '6:00–6:30', '6:30–7:00', '7:00–8:00', 'Over 8:00'] };
const ridePace: DetailField = { key: 'pace', en: 'Average speed (km/h)', zh: '均速 (公里/小时)', type: 'select', options: ['Under 15', '15–20', '20–25', '25–30', '30–35', 'Over 35'] };
const route: DetailField = { key: 'route', en: 'Route (GPX link) / starting point', zh: '路线 GPX / 起点', type: 'text' };
const focus: DetailField = { key: 'focus', en: 'Training focus / content', zh: '训练部位 / 内容', type: 'text' };
const gearRule: DetailField = { key: 'gearRule', en: 'Own equipment / protective gear required', zh: '自备装备 / 护具要求', type: 'text' };
const ticketNote: DetailField = { key: 'venueTicket', en: 'Venue ticket note', zh: '场地门票说明', type: 'text' };
export const sportDetailFields: Record<LaunchSport, DetailField[]> = {
  taekwondo: [focus, gearRule, ticketNote],
  badminton: [courts, ball, bringGear],
  running: [{ key: 'distanceKm', en: 'Distance (km)', zh: '距离 (公里)', type: 'select', options: ['3', '5', '8', '10', '15', '21.1', '30', '42.2'] }, runPace, route, bringGear],
  cycling: [{ key: 'distanceKm', en: 'Distance (km)', zh: '距离 (公里)', type: 'select', options: ['20', '40', '60', '80', '100', '150', '200'] }, ridePace, route, { key: 'bikeType', en: 'Bike type', zh: '车型', type: 'text' }, bringGear],
  fitness: [focus, gearRule, ticketNote],
  pickleball: [courts, ball, bringGear],
};
export const detailFieldsFor = (sport: string): DetailField[] => (isLaunchSport(sport) ? sportDetailFields[sport] : []);

/** The optional event settings stored with a hosted event. Every field is optional so events saved earlier keep working. */
export const eventExtrasShape = {
  sessionType: z.enum(['social', 'training', 'competitive']).optional(),
  activityType: z.string().trim().max(40).optional(),
  duration: z.coerce.number().int().min(30).max(7 * 1440).optional(),
  venueId: z.string().trim().max(80).optional(),
  privacy: z.enum(['public', 'private']).optional(),
  feeType: z.enum(['free', 'split', 'fixed']).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced', 'professional']).optional(),
  sportDetails: z.record(z.string().max(40), z.string().max(300)).optional(),
  gender: z.enum(['male', 'female']).optional(),
  ageGroup: z.enum(['adult', 'junior', 'senior']).optional(),
  repeat: z.enum(['none', '1', '2', '3', '4', 'ongoing']).optional(),
  hostRole: z.enum(['play', 'only']).optional(),
  cancelFreeze: z.coerce.number().int().refine(n => (freezeHours as readonly number[]).includes(n)).optional(),
  autoApprove: z.boolean().optional(),
  allowPlusOne: z.boolean().optional(),
  eventChat: z.boolean().optional(),
  allowInvite: z.boolean().optional(),
};
export type EventExtras = {
  sessionType?: 'social' | 'training' | 'competitive' | undefined; activityType?: string | undefined; duration?: number | undefined; venueId?: string | undefined;
  privacy?: 'public' | 'private' | undefined; feeType?: 'free' | 'split' | 'fixed' | undefined; level?: string | undefined; sportDetails?: Record<string, string> | undefined;
  gender?: 'male' | 'female' | undefined; ageGroup?: 'adult' | 'junior' | 'senior' | undefined; repeat?: string | undefined; hostRole?: 'play' | 'only' | undefined;
  cancelFreeze?: number | undefined; autoApprove?: boolean | undefined; allowPlusOne?: boolean | undefined; eventChat?: boolean | undefined; allowInvite?: boolean | undefined;
};

/** Defaults the host did not change. */
export const eventDefaults = { autoApprove: true, allowPlusOne: true, eventChat: true, allowInvite: true, hostRole: 'play', privacy: 'public', cancelFreeze: 0 } as const;
export const isPrivateEvent = (e: Pick<EventExtras, 'privacy'>) => e.privacy === 'private';
export const needsApproval = (e: Pick<EventExtras, 'autoApprove' | 'privacy'>) => e.autoApprove === false;
export const choiceLabel = (list: Choice[], id: string | undefined, zh: boolean) => { const c = list.find(x => x.id === id); return c ? (zh ? c.zh : c.en) : ''; };

/** Fields that are filled in become lines on the event page; empty ones are left out. */
export function filledSportDetails(sport: string, values: Record<string, string> | undefined, zh: boolean): { label: string; value: string }[] {
  return detailFieldsFor(sport).flatMap(f => {
    const raw = values?.[f.key]?.trim(); if (!raw) return [];
    const value = f.type === 'yesno' ? (raw === 'yes' ? (zh ? '是' : 'Yes') : (zh ? '否' : 'No')) : raw;
    return [{ label: zh ? f.zh : f.en, value }];
  });
}

/** `2026-12-20T18:00` plus minutes, as the same wall-clock format (the site keeps one shared offset). Empty when no duration was chosen. */
export function endFromDuration(date: string, minutes: number | undefined): string {
  if (!minutes || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(date)) return '';
  const [d, t] = date.split('T') as [string, string];
  const [y, mo, da] = d.split('-').map(Number) as [number, number, number]; const [h, mi] = t.split(':').map(Number) as [number, number];
  const end = new Date(Date.UTC(y, mo - 1, da, h, mi) + minutes * 60_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${end.getUTCFullYear()}-${p(end.getUTCMonth() + 1)}-${p(end.getUTCDate())}T${p(end.getUTCHours())}:${p(end.getUTCMinutes())}`;
}
/** Dates of the repeat copies after the first one: weekly for 1–4 weeks, or eight weeks ahead for "until further action". */
export function repeatDates(date: string, repeat: string | undefined): string[] {
  const n = repeat === 'ongoing' ? 8 : Number(repeat ?? 0);
  if (!n || !Number.isFinite(n)) return [];
  return Array.from({ length: n }, (_, i) => endFromDuration(date, (i + 1) * 7 * 1440)).filter(Boolean);
}
/** Hours left before the start; a registration cannot be cancelled once less than the freeze window remains. */
export function cancellationLocked(startMs: number | null, now: number, freezeHoursBefore: number | undefined): boolean {
  if (!freezeHoursBefore || startMs === null) return false;
  return startMs - now < freezeHoursBefore * 3_600_000;
}
