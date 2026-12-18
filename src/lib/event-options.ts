import { classSchema, type ClassInfo } from '@/lib/class-options';
import { z } from 'zod';
import { tournamentSchema, type Tournament } from '@/lib/tournament-options';

/** Event options for every supported sport. Pure data and helpers, shared by the host form, the event page, AI picks and the server. */
export const launchSports = [
  'taekwondo', 'badminton', 'running', 'fitness', 'cycling', 'pickleball',
  'tennis', 'table-tennis', 'squash', 'football', 'futsal', 'basketball', 'volleyball', 'boxing', 'muay-thai', 'karate',
  'yoga', 'pilates', 'dance', 'swimming', 'triathlon', 'climbing', 'hiking', 'golf', 'skateboarding',
] as const;
export type LaunchSport = typeof launchSports[number];
export const isLaunchSport = (sport: string): sport is LaunchSport => (launchSports as readonly string[]).includes(sport);

export type Choice = { id: string; en: string; zh: string };
const pick = (id: string, en: string, zh = en): Choice => ({ id, en, zh });

export const sessionTypes: Choice[] = [pick('social', 'Social', '社交'), pick('training', 'Training', '训练'), pick('competitive', 'Competitive', '竞技')];

/** Activity types for activity events, per sport. */
export const activityTypes: Record<string, Choice[]> = {
  taekwondo: [pick('poomsae', 'Poomsae', '品势'), pick('sparring', 'Sparring/Kyorugi', '对练 / 竞技'), pick('tricking', 'Tricking', 'Tricking'), pick('pad-work', 'Pad Work/Conditioning', '脚靶 / 体能'), pick('grading-prep', 'Grading Prep', '升级备考')],
  badminton: [pick('singles', 'Singles', '单打'), pick('doubles', 'Doubles', '双打'), pick('round-robin', 'Round Robins', '循环赛'), pick('open-play', 'Open Plays', '开放打')],
  running: [pick('easy-run', 'Easy Run', '轻松跑'), pick('trail-run', 'Trail Run', '越野跑'), pick('lsd-run', 'LSD Run', 'LSD 长距离慢跑'), pick('pace-group', 'Pace Group Run', '配速组跑'), pick('interval-tempo', 'Interval/Tempo Run', '间歇 / 节奏跑')],
  cycling: [pick('easy-ride', 'Easy Ride', '轻松骑'), pick('trail-ride', 'Trail Ride', '越野骑'), pick('hill-ride', 'Hill Ride', '爬坡骑'), pick('peloton-tempo', 'Peloton/Tempo Ride', '车队 / 节奏骑')],
  fitness: [pick('gym-lifting', 'Gym/Lifting', '健身房 / 举铁'), pick('outdoor-hiit', 'Outdoor HIIT', '户外 HIIT'), pick('hyrox', 'HYROX/Functional Prep', 'HYROX / 功能性备赛'), pick('street-workout', 'Street Workout', '街头健身'), pick('mobility', 'Mobility & Stretch', '灵活性与拉伸')],
  pickleball: [pick('singles', 'Singles', '单打'), pick('doubles', 'Doubles', '双打'), pick('round-robin', 'Round Robins', '循环赛'), pick('open-play', 'Open Plays', '开放打')],
};
const list = (...items: [string, string, string?][]): Choice[] => items.map(([id, en, zh]) => pick(id, en, zh ?? en));
const racketPlay = list(['singles', 'Singles', '单打'], ['doubles', 'Doubles', '双打'], ['round-robin', 'Round Robins', '循环赛'], ['open-play', 'Open Plays', '开放打']);
Object.assign(activityTypes, {
  tennis: [...racketPlay, ...list(['rally-drills', 'Rally/Drills', '对拉 / 练习'])],
  'table-tennis': [...racketPlay, ...list(['multi-ball', 'Multi-ball Drills', '多球练习'])],
  squash: [...list(['singles', 'Singles', '单打'], ['doubles', 'Doubles', '双打'], ['round-robin', 'Round Robins', '循环赛'], ['king-of-court', 'King of the Court', '擂台赛'], ['solo-drills', 'Solo/Ghosting Drills', '单人 / 影子练习'])],
  football: list(['11v11', '11v11 Full Pitch', '11 人制全场'], ['small-sided', '7v7/8v8 Small-Sided', '7 人 / 8 人制小场'], ['pickup', 'Pickup/Friendly Match', '自由 / 友谊赛'], ['drills-scrimmage', 'Drills & Scrimmage', '练习与分队赛']),
  futsal: list(['5v5-pickup', '5v5 Pickup', '5 人制自由踢'], ['round-robin', 'Round Robins', '循环赛'], ['king-of-court', 'King of the Court', '擂台赛'], ['technical-drills', 'Technical Drills', '技术练习']),
  basketball: list(['5v5', '5v5 Full Court', '5 对 5 全场'], ['3v3', '3v3 Half Court', '3 对 3 半场'], ['pickup', 'Pickup/Open Run', '自由 / 开放打'], ['shooting-skills', 'Shooting/Skills Drills', '投篮 / 技术练习']),
  volleyball: list(['6v6-indoor', '6v6 Indoor', '室内 6 人制'], ['beach', '2v2/4v4 Beach', '沙滩 2 人 / 4 人制'], ['open-play', 'Open Plays', '开放打'], ['pepper-skills', 'Pepper/Skills Drills', '对垫 / 技术练习']),
  boxing: list(['sparring', 'Sparring', '实战对练'], ['pad-work', 'Pad Work/Mitt Drills', '手靶练习'], ['heavy-bag', 'Heavy Bag & Conditioning', '沙包与体能'], ['shadowboxing', 'Shadowboxing/Footwork', '空击 / 步法']),
  'muay-thai': list(['sparring', 'Sparring', '实战对练'], ['pad-work', 'Pad Work', '脚靶练习'], ['clinch-knees', 'Clinch & Knees', '缠抱与膝击'], ['conditioning-bag', 'Conditioning & Bag Work', '体能与沙包']),
  karate: list(['kata', 'Kata', '型'], ['kumite', 'Kumite (Sparring)', '组手'], ['bunkai', 'Bunkai/Drills', '分解 / 练习'], ['grading-prep', 'Grading Prep', '升级备考'], ['pad-work', 'Pad Work/Conditioning', '脚靶 / 体能']),
  yoga: list(['vinyasa', 'Vinyasa Flow', '流瑜伽'], ['hatha', 'Hatha', '哈他'], ['yin', 'Yin/Restorative', '阴 / 修复瑜伽'], ['ashtanga', 'Ashtanga', '阿斯汤加'], ['outdoor', 'Outdoor/Park Yoga', '户外 / 公园瑜伽']),
  pilates: list(['mat', 'Mat Pilates', '垫上普拉提'], ['reformer', 'Reformer Group', '核心床团课'], ['core-mobility', 'Core & Mobility', '核心与灵活性'], ['stretch-recovery', 'Stretch & Recovery', '拉伸与恢复']),
  dance: list(['open-class', 'Open Class/Choreo', '公开课 / 编舞'], ['freestyle-jam', 'Freestyle Jam', '自由舞 Jam'], ['cypher-battle', 'Cypher/Battle', 'Cypher / Battle'], ['cover', 'K-Pop/Street Cover', 'K-Pop / 街舞翻跳'], ['partner-social', 'Partner Social', '双人社交舞']),
  swimming: list(['lap-endurance', 'Lap Swim/Endurance', '划水 / 耐力'], ['sprint-interval', 'Sprint/Interval Sets', '冲刺 / 间歇组'], ['open-water', 'Open Water Swim', '公开水域'], ['technique', 'Technique Drills', '技术练习']),
  triathlon: list(['brick', 'Brick Workout (Bike+Run)', '铁人转换训练 (骑 + 跑)'], ['open-water-run', 'Open Water + Run', '公开水域 + 跑步'], ['sim', 'Sprint/Olympic Sim', '短距 / 奥运距离模拟'], ['transition', 'Transition Drills', '换项练习']),
  climbing: list(['bouldering', 'Bouldering Session', '抱石'], ['top-rope', 'Top Rope', '顶绳'], ['lead', 'Lead Climbing', '先锋攀登'], ['outdoor-crag', 'Outdoor Crag Trip', '户外岩场']),
  hiking: list(['scenic', 'Leisure/Scenic Trail', '休闲 / 风景步道'], ['summit', 'Hill/Summit Push', '登山 / 登顶'], ['night', 'Night Hike', '夜间徒步'], ['trail-conditioning', 'Trail Conditioning', '山径体能']),
  golf: list(['18-hole', '18-Hole Flight', '18 洞'], ['9-hole', '9-Hole Casual', '9 洞休闲'], ['driving-range', 'Driving Range Practice', '练习场'], ['putting', 'Putting/Short Game', '推杆 / 短杆']),
  skateboarding: list(['street', 'Street Session', '街区滑行'], ['skatepark', 'Skatepark/Bowl Jam', '滑板场 / 碗池'], ['flatground', 'Flatground/Game of SKATE', '平地 / Game of SKATE'], ['cruiser', 'Cruiser/Longboard Ride', '巡航 / 长板骑行']),
});

/** Activity types only exist for Activity events of the supported sports. */
export const activityTypesFor = (sport: string, kind: string): Choice[] => (kind === 'activity' ? (activityTypes[sport] ?? []) : []);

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
export const sportDetailFields: Record<string, DetailField[]> = {
  taekwondo: [focus, gearRule, ticketNote],
  badminton: [courts, ball, bringGear],
  running: [{ key: 'distanceKm', en: 'Distance (km)', zh: '距离 (公里)', type: 'select', options: ['3', '5', '8', '10', '15', '21.1', '30', '42.2'] }, runPace, route, bringGear],
  cycling: [{ key: 'distanceKm', en: 'Distance (km)', zh: '距离 (公里)', type: 'select', options: ['20', '40', '60', '80', '100', '150', '200'] }, ridePace, route, { key: 'bikeType', en: 'Bike type', zh: '车型', type: 'text' }, bringGear],
  fitness: [focus, gearRule, ticketNote],
  pickleball: [courts, ball, bringGear],
};
const txt = (key: string, en: string, zh: string): DetailField => ({ key, en, zh, type: 'text' });
const sel = (key: string, en: string, zh: string, options: readonly string[]): DetailField => ({ key, en, zh, type: 'select', options });
const yn = (key: string, en: string, zh: string): DetailField => ({ key, en, zh, type: 'yesno' });
const trainingFocus = txt('focus', 'Training focus / content', '训练内容');
const venueTicket = ticketNote;
const gear = (extraEn: string, extraZh: string) => yn('bringGear', `Bring your own equipment (${extraEn})`, `自备装备 (${extraZh})`);
const protect = (extraEn: string, extraZh: string) => yn('bringProtection', `Bring your own protective gear (${extraEn})`, `自备护具 (${extraZh})`);
Object.assign(sportDetailFields, {
  tennis: [courts, sel('courtType', 'Court type', '场地类型', ['Hard', 'Clay']), txt('ballRule', 'Ball requirement', '用球要求'), bringGear],
  'table-tennis': [sel('tables', 'Number of tables', '球台数量', range(1, 12)), sel('ballStar', 'Ball star rating', '用球星级', ['1 star', '2 star', '3 star']), gear('racket', '球拍')],
  squash: [courts, sel('dotLevel', 'Ball dot level', '用球点级', ['Single yellow dot', 'Double yellow dot']), gear('non-marking shoes / eye protection', '无痕鞋 / 护目镜')],
  football: [txt('format', 'Players per side (e.g. 7v7)', '赛制人数 (如 7v7)'), sel('surface', 'Pitch type', '场地类型', ['Grass', 'Artificial turf']), sel('boots', 'Boot restriction', '球鞋限制', ['FG', 'AG', 'TF']), gear('shin guards / team bibs', '护腿板 / 分队背心')],
  futsal: [courts, sel('boots', 'Shoe restriction', '球鞋限制', ['Flat-soled indoor (IC)']), gear('shin guards / team bibs', '护腿板 / 分队背心')],
  basketball: [sel('surface', 'Court type', '场地类型', ['Indoor hardwood', 'Outdoor']), sel('format', 'Game format', '比赛形式', ['Half court', 'Full court']), gear('team bibs', '分队背心')],
  volleyball: [sel('surface', 'Court type', '场地类型', ['Indoor', 'Beach']), txt('netHeight', 'Net height note', '网高说明'), gear('knee pads', '护膝')],
  boxing: [trainingFocus, sel('gloveOz', 'Glove weight limit', '拳套盎司限制', ['10oz', '12oz', '14oz', '16oz']), protect('mouthguard / hand wraps', '护齿 / 缠手带'), venueTicket],
  'muay-thai': [trainingFocus, protect('gloves / shin guards / mouthguard', '拳套 / 护胫 / 护齿'), venueTicket],
  karate: [trainingFocus, txt('uniformRule', 'Gi / belt requirement', '道服 / 腰带要求'), protect('gloves / leg guards', '拳套 / 护腿'), venueTicket],
  yoga: [txt('style', 'Yoga style / level', '瑜伽流派 / 难度'), sel('venueType', 'Venue type', '场地类型', ['Indoor', 'Outdoor grass']), gear('yoga mat / blocks', '瑜伽垫 / 瑜伽砖'), venueTicket],
  pilates: [sel('apparatus', 'Equipment', '器械要求', ['Mat', 'Reformer']), yn('grippySocks', 'Grip socks required', '需要防滑袜'), bringGear, venueTicket],
  dance: [txt('style', 'Dance style / song note', '舞种 / 曲目说明'), sel('danceLevel', 'Difficulty level', '难度级别', ['Beginner', 'Intermediate', 'Advanced', 'All levels']), txt('shoeRule', 'Shoe restriction (e.g. clean indoor sneakers)', '鞋子限制 (室内干净运动鞋)'), txt('mirrorTicket', 'Mirror room / ticket note', '场地镜面 / 门票说明')],
  swimming: [sel('poolType', 'Pool type', '泳池类型', ['Indoor', 'Outdoor', 'Open water']), txt('distanceM', 'Target distance (m)', '目标距离 (米)'), gear('goggles / pull buoy / paddles', '泳镜 / 浮标 / 划水掌'), txt('poolTicket', 'Pool ticket note', '泳池门票说明')],
  triathlon: [txt('combo', 'Disciplines and distances (e.g. bike 20 km + run 5 km)', '组合项目与距离 (如 骑行 20KM + 跑步 5KM)'), route, txt('transition', 'Transition area note', '换项区说明'), bringGear],
  climbing: [sel('climbType', 'Climbing type', '攀爬类型', ['Bouldering', 'Top rope', 'Lead']), txt('gradeRange', 'Grade range (e.g. V2–V5)', '难度范围 (如 V2-V5)'), gear('climbing shoes / chalk bag / harness', '攀岩鞋 / 粉袋 / 安全带'), txt('gymTicket', 'Gym ticket note', '岩馆门票说明')],
  hiking: [txt('distanceKm', 'Route distance (km)', '路线距离 (公里)'), txt('elevation', 'Total elevation gain (m)', '累计爬升高度 (米)'), txt('duration', 'Estimated duration', '预计耗时'), txt('route', 'Route (GPX link) / meeting point', '路线 GPX / 集合点'), gear('hiking shoes / headlamp / water', '登山鞋 / 头灯 / 补水')],
  golf: [sel('holes', 'Number of holes', '洞数', ['9', '18']), txt('handicap', 'Handicap requirement', '差点要求'), txt('courseFees', 'Course fees (green fee / caddie / cart)', '球场费用说明 (果岭费 / 球童 / 球车)'), txt('dressCode', 'Dress code', '着装要求')],
  skateboarding: [sel('venueType', 'Venue type', '场地类型', ['Skatepark', 'Street / flatground']), sel('boardType', 'Board type', '板型要求', ['Popsicle deck', 'Surf skate', 'Longboard']), protect('helmet / knee pads', '头盔 / 护膝')],
});

export const detailFieldsFor = (sport: string): DetailField[] => (sportDetailFields[sport] ?? []);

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
  ageGroup: z.enum(['adult', 'junior', 'senior', 'kids', 'teen']).optional(),
  repeat: z.enum(['none', '1', '2', '3', '4', 'ongoing']).optional(),
  hostRole: z.enum(['play', 'only']).optional(),
  cancelFreeze: z.coerce.number().int().refine(n => (freezeHours as readonly number[]).includes(n)).optional(),
  autoApprove: z.boolean().optional(),
  allowPlusOne: z.boolean().optional(),
  eventChat: z.boolean().optional(),
  allowInvite: z.boolean().optional(),
  tournament: tournamentSchema.optional(),
  classInfo: classSchema.optional(),
};
export type EventExtras = {
  sessionType?: 'social' | 'training' | 'competitive' | undefined; activityType?: string | undefined; duration?: number | undefined; venueId?: string | undefined;
  privacy?: 'public' | 'private' | undefined; feeType?: 'free' | 'split' | 'fixed' | undefined; level?: string | undefined; sportDetails?: Record<string, string> | undefined;
  gender?: 'male' | 'female' | undefined; ageGroup?: 'adult' | 'junior' | 'senior' | 'kids' | 'teen' | undefined; repeat?: string | undefined; hostRole?: 'play' | 'only' | undefined;
  cancelFreeze?: number | undefined; autoApprove?: boolean | undefined; allowPlusOne?: boolean | undefined; eventChat?: boolean | undefined; allowInvite?: boolean | undefined;
  tournament?: Tournament | undefined; classInfo?: ClassInfo | undefined;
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
