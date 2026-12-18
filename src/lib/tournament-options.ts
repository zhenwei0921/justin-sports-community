import { z } from 'zod';

/** Tournament options: divisions, format and rules per sport, prizes and player kit. Pure data and helpers shared by the host form, the tournament page and the server. */
export type Choice = { id: string; en: string; zh: string };
const c = (id: string, en: string, zh = en): Choice => ({ id, en, zh });

export const tiers: Choice[] = [c('club', 'Club Internal', '俱乐部内部赛'), c('community', 'Community Open', '公开业余赛'), c('state', 'State & National', '州级 / 全国赛'), c('sanctioned', 'Sanctioned (official ranking points)', '官方积分认证赛')];
export const entryTypes: Choice[] = [c('individual', 'Individual', '个人赛'), c('pair', 'Doubles / Pair', '双打组合'), c('team', 'Team / Squad', '团体赛')];
export const formats: Choice[] = [
  c('group-knockout', 'Group Stage + Knockout', '小组循环 + 淘汰赛'), c('single-elim', 'Single Elimination', '单败淘汰制'), c('double-elim', 'Double Elimination', '双败淘汰制'),
  c('swiss', 'Swiss System', '瑞士轮'), c('round-robin', 'Round Robin', '单循环赛'), c('ranking', 'Score / Time Ranking', '积分 / 计时排名制'), c('judged', 'Judged Score', '评分制'),
];
export const podiumPlaces = [c('champion', 'Champion', '冠军'), c('runner1', '1st Runner-Up', '亚军'), c('runner2', '2nd Runner-Up', '季军')] as const;
export const podiumRewards: Choice[] = [c('trophy', 'Trophy', '奖杯'), c('gold-medal', 'Gold medal', '金牌'), c('sponsor-gear', 'Sponsor gear', '赞助装备')];
export const kitItems: Choice[] = [c('jersey', 'Event T-shirt / Jersey', '赛事战袍 / 纪念衫'), c('medal', 'Finisher medal', '完赛奖牌'), c('cert', 'E-certificate', '电子证书'), c('bib', 'Bib / Athlete pass', '号码布 / 参赛证'), c('goodie', 'Goodie bag / Vouchers', '伴手礼 / 赞助商礼券'), c('meal', 'Refreshments / Meal', '赛后餐食 / 补给')];
export const dietOptions: Choice[] = [c('halal', 'Halal', '清真 (Halal)'), c('non-halal', 'Non-Halal', '非清真'), c('vegetarian', 'Vegetarian', '素食')];
/** Kit items that are clothing: picking one makes sign-up ask for a size. */
export const sizedKit = ['jersey', 'tee'];
export const kitSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
export const collections: Choice[] = [c('event-day', 'On event day', '比赛当天现场领取'), c('pre-event', 'Pre-event collection', '赛前指定地点领取')];

export type Preset = { name: string; entry: 'individual' | 'pair' | 'team'; teamSize?: number };
export type RuleField = { key: string; en: string; zh: string; options?: readonly string[] };
export type SportTournament = { presets: Preset[]; formats: string[]; rules: RuleField[] };

const P = (name: string, entry: Preset['entry'] = 'individual', teamSize?: number): Preset => ({ name, entry, ...(teamSize ? { teamSize } : {}) });
const scoring = (options: string[]): RuleField => ({ key: 'scoring', en: 'Scoring system', zh: '计分制度', options });
const ball: RuleField = { key: 'ball', en: 'Official ball / equipment brand', zh: '指定用球 / 装备品牌' };
const racketFormats = ['group-knockout', 'single-elim', 'double-elim', 'swiss', 'round-robin'];
const racketPresets = [P("Men's Doubles (Novice)", 'pair'), P("Men's Doubles (Open)", 'pair'), P("Women's Doubles (Open)", 'pair'), P('Mixed Doubles (Open)', 'pair'), P("Men's Singles (Open)"), P("Women's Singles (Open)")];
const teamFormats = ['group-knockout', 'single-elim', 'double-elim', 'round-robin'];
const rankFormats = ['ranking'];
const ageRank = [P('Open Men'), P('Open Women'), P('Under 18'), P('Masters (40+)')];

/** What the form loads when the host picks a sport. The names of the divisions are only presets: the host can edit them or add custom ones. */
export const sportTournament: Record<string, SportTournament> = {
  badminton: { presets: racketPresets, formats: racketFormats, rules: [scoring(['21 points', '15 points', '11 points']), ball] },
  pickleball: { presets: racketPresets, formats: racketFormats, rules: [scoring(['Rally to 11', 'Rally to 15', 'Side-out to 11']), ball] },
  tennis: { presets: racketPresets, formats: racketFormats, rules: [scoring(['Best of 3 sets', 'Pro set (8 games)', 'Short sets']), ball] },
  'table-tennis': { presets: racketPresets, formats: racketFormats, rules: [scoring(['Best of 5 (11 points)', 'Best of 3 (11 points)']), ball] },
  squash: { presets: [P("Men's Singles (Open)"), P("Women's Singles (Open)"), P("Men's Doubles", 'pair'), P('Mixed Doubles', 'pair')], formats: racketFormats, rules: [scoring(['PAR 11', 'PAR 15']), ball] },
  football: { presets: [P('11v11 Open', 'team', 11), P('7v7 Open', 'team', 7), P('7v7 Under 18', 'team', 7), P("Women's 7v7", 'team', 7)], formats: teamFormats, rules: [{ key: 'matchTime', en: 'Match length', zh: '比赛时长' }, { key: 'squad', en: 'Squad size (starting + substitutes)', zh: '队员人数 (首发 + 替补)' }] },
  futsal: { presets: [P('Open 5v5', 'team', 5), P('Under 18 5v5', 'team', 5), P("Women's 5v5", 'team', 5)], formats: teamFormats, rules: [{ key: 'matchTime', en: 'Match length', zh: '比赛时长' }, ball] },
  basketball: { presets: [P('5v5 Open', 'team', 5), P('3v3 Open', 'team', 3), P('3v3 Under 18', 'team', 3)], formats: teamFormats, rules: [scoring(['FIBA 5v5', 'FIBA 3v3 (21 points)']), { key: 'matchTime', en: 'Game length', zh: '比赛时长' }] },
  volleyball: { presets: [P('6v6 Open', 'team', 6), P("Women's 6v6", 'team', 6), P('Beach 2v2', 'pair'), P('Beach 4v4', 'team', 4)], formats: teamFormats, rules: [scoring(['Best of 3 (25 points)', 'Best of 5 (25 points)', 'Beach (21 points)']), ball] },
  taekwondo: { presets: [P('Sparring -58kg'), P('Sparring -68kg'), P('Sparring -80kg'), P('Under 12 Poomsae'), P('Open Poomsae'), P('Team Poomsae', 'team', 3)], formats: ['single-elim', 'double-elim', 'round-robin', 'judged'], rules: [{ key: 'ruleset', en: 'Rule set', zh: '规则标准', options: ['WT rules', 'Club rules'] }, { key: 'gear', en: 'Protective gear', zh: '护具标准', options: ['WT electronic body protector', 'Standard hogu'] }] },
  boxing: { presets: [P('Novice -60kg'), P('Novice -70kg'), P('Open -75kg'), P('Open Heavyweight')], formats: ['single-elim', 'round-robin'], rules: [{ key: 'rounds', en: 'Rounds and length', zh: '回合与时长' }, { key: 'gloveOz', en: 'Glove weight', zh: '拳套重量', options: ['10oz', '12oz', '14oz', '16oz'] }] },
  'muay-thai': { presets: [P('Novice -60kg'), P('Novice -70kg'), P('Open -75kg'), P('Open Heavyweight')], formats: ['single-elim', 'round-robin'], rules: [{ key: 'rounds', en: 'Rounds and length', zh: '回合与时长' }, { key: 'protection', en: 'Protective gear', zh: '护具要求' }] },
  karate: { presets: [P('Kata Under 12'), P('Kata Open'), P('Kumite -60kg'), P('Kumite -75kg'), P('Team Kata', 'team', 3)], formats: ['single-elim', 'double-elim', 'judged'], rules: [{ key: 'ruleset', en: 'Rule set', zh: '规则标准', options: ['WKF rules', 'Club rules'] }] },
  running: { presets: [P('5 km Open'), P('10 km Open'), P('21.1 km Open'), P('Under 18'), P('Masters (40+)')], formats: rankFormats, rules: [{ key: 'distance', en: 'Distance (km)', zh: '距离 (公里)' }, { key: 'cutoff', en: 'Cut-off time', zh: '关门时间' }] },
  cycling: { presets: [P('40 km Open'), P('80 km Open'), P('Time Trial'), P('Under 18')], formats: rankFormats, rules: [{ key: 'distance', en: 'Distance (km)', zh: '距离 (公里)' }, { key: 'bikeRule', en: 'Bike requirement', zh: '车型要求' }] },
  swimming: { presets: [P('50 m Freestyle'), P('100 m Freestyle'), P('200 m Medley'), P('Relay 4x50 m', 'team', 4)], formats: rankFormats, rules: [{ key: 'poolType', en: 'Pool', zh: '泳池', options: ['25 m', '50 m', 'Open water'] }] },
  triathlon: { presets: [P('Sprint'), P('Olympic'), P('Relay', 'team', 3)], formats: rankFormats, rules: [{ key: 'distances', en: 'Swim / bike / run distances', zh: '游泳 / 骑行 / 跑步距离' }, { key: 'cutoff', en: 'Cut-off time', zh: '关门时间' }] },
  fitness: { presets: [P('Open Men'), P('Open Women'), P('Doubles', 'pair'), P('Team of 4', 'team', 4)], formats: rankFormats, rules: [{ key: 'workout', en: 'Workout format (e.g. HYROX)', zh: '赛事形式 (如 HYROX)' }, { key: 'weights', en: 'Weights / standards', zh: '重量 / 标准' }] },
  climbing: { presets: [P('Bouldering Novice'), P('Bouldering Open'), P('Lead Open')], formats: ['ranking', 'single-elim'], rules: [{ key: 'grades', en: 'Grade range', zh: '难度范围' }] },
  hiking: { presets: [P('Open'), P('Team of 4', 'team', 4)], formats: rankFormats, rules: [{ key: 'distance', en: 'Route distance (km)', zh: '路线距离 (公里)' }] },
  golf: { presets: [P('Men Open'), P('Women Open'), P('Seniors'), P('Team of 4 Scramble', 'team', 4)], formats: ['ranking'], rules: [{ key: 'holes', en: 'Holes', zh: '洞数', options: ['9', '18'] }, { key: 'handicap', en: 'Handicap rule', zh: '差点规则' }] },
  yoga: { presets: [P('Open'), P('Pairs', 'pair')], formats: ['judged'], rules: [{ key: 'judging', en: 'Judging criteria', zh: '评分标准' }] },
  pilates: { presets: [P('Open')], formats: ['judged'], rules: [{ key: 'judging', en: 'Judging criteria', zh: '评分标准' }] },
  dance: { presets: [P('Solo Freestyle'), P('Duo', 'pair'), P('Crew', 'team', 5), P('Under 18')], formats: ['single-elim', 'double-elim', 'judged'], rules: [{ key: 'judging', en: 'Judging criteria', zh: '评分标准' }, { key: 'music', en: 'Music rule', zh: '音乐规则' }] },
  skateboarding: { presets: [P('Street Open'), P('Park Open'), P('Under 14'), P('Best Trick')], formats: ['judged', 'single-elim'], rules: [{ key: 'judging', en: 'Judging criteria', zh: '评分标准' }] },
};
const generic: SportTournament = { presets: [P('Open'), P('Under 18')], formats: formats.map(f => f.id), rules: [] };
export const tournamentConfig = (sport: string): SportTournament => sportTournament[sport] ?? generic;
export const formatLabel = (id: string | undefined, zh: boolean) => { const f = formats.find(x => x.id === id); return f ? (zh ? f.zh : f.en) : ''; };
export const choiceText = (list: Choice[], id: string | undefined, zh: boolean) => { const f = list.find(x => x.id === id); return f ? (zh ? f.zh : f.en) : (id ?? ''); };

const money = z.coerce.number().min(0).max(100000);
export const divisionSchema = z.object({
  id: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(80),
  entry: z.enum(['individual', 'pair', 'team']),
  teamSize: z.coerce.number().int().min(3).max(12).optional(),
  max: z.coerce.number().int().min(1).max(999),
  fee: money,
  earlyFee: money.optional(),
  earlyUntil: z.string().max(20).optional(),
  clubOnly: z.boolean().optional(),
});
export type Division = z.output<typeof divisionSchema>;
export const tournamentSchema = z.object({
  tier: z.enum(['club', 'community', 'state', 'sanctioned']),
  regDeadline: z.string().max(20).optional(),
  divisions: z.array(divisionSchema).min(1).max(30),
  format: z.string().max(30).optional(),
  rules: z.record(z.string().max(30), z.string().max(160)).optional(),
  houseRules: z.string().trim().max(3000).optional(),
  rulesUrl: z.string().trim().url().max(300).optional(),
  prizePool: z.string().trim().max(60).optional(),
  podium: z.array(z.object({ place: z.enum(['champion', 'runner1', 'runner2']), cash: z.string().max(40).optional(), rewards: z.array(z.string().max(20)).max(5).optional() })).max(3).optional(),
  specials: z.array(z.object({ name: z.string().trim().min(1).max(60), prize: z.string().trim().max(80).optional() })).max(10).optional(),
  kit: z.object({ items: z.array(z.string().max(20)).max(8), collection: z.enum(['event-day', 'pre-event']).optional(), custom: z.array(z.string().trim().min(1).max(40)).max(6).optional() }).optional(),
});
export type Tournament = z.output<typeof tournamentSchema>;
/** Stored shape of a registration's choices; kept in the registration's custom fields next to the sport's own sign-up details. */
export const entryKeys = { division: 'division', team: 'teamName', size: 'kitSize', diet: 'diet' } as const;

export const divisionEntryLabel = (d: Pick<Division, 'entry' | 'teamSize'>, zh: boolean) => d.entry === 'individual' ? (zh ? '个人' : 'Individual') : d.entry === 'pair' ? (zh ? '双打' : 'Pair') : (zh ? `团队 (${d.teamSize ?? 3} 人)` : `Team of ${d.teamSize ?? 3}`);
/** People needed to sign up for one entry in this division. */
export const entrySize = (d: Pick<Division, 'entry' | 'teamSize'>) => d.entry === 'individual' ? 1 : d.entry === 'pair' ? 2 : (d.teamSize ?? 3);
/** Entry fee at this moment: the early-bird price until its date, then the normal fee. */
export function currentFee(d: Pick<Division, 'fee' | 'earlyFee' | 'earlyUntil'>, now: number): number {
  if (d.earlyFee !== undefined && d.earlyUntil) { const until = Date.parse(`${d.earlyUntil.slice(0, 10)}T23:59:59+08:00`); if (!Number.isNaN(until) && now <= until) return d.earlyFee; }
  return d.fee;
}
export const earlyBirdActive = (d: Pick<Division, 'fee' | 'earlyFee' | 'earlyUntil'>, now: number) => currentFee(d, now) !== d.fee;
/** The registration deadline passes at the end of that day (Malaysia time). */
export function registrationClosed(t: Pick<Tournament, 'regDeadline'> | undefined, now: number): boolean {
  if (!t?.regDeadline) return false;
  const end = Date.parse(`${t.regDeadline.slice(0, 10)}T23:59:59+08:00`);
  return !Number.isNaN(end) && now > end;
}
export const totalEntries = (t: Pick<Tournament, 'divisions'>) => t.divisions.reduce((n, d) => n + d.max, 0);
export const totalSeats = (t: Pick<Tournament, 'divisions'>) => t.divisions.reduce((n, d) => n + d.max * entrySize(d), 0);
export const startingFee = (t: Pick<Tournament, 'divisions'>, now: number) => Math.min(...t.divisions.map(d => currentFee(d, now)));
export const newDivisionId = () => `d${Math.random().toString(36).slice(2, 8)}`;
export const divisionFromPreset = (p: Preset): Division => ({ id: newDivisionId(), name: p.name, entry: p.entry, ...(p.teamSize ? { teamSize: p.teamSize } : {}), max: p.entry === 'individual' ? 32 : 16, fee: 0 });

/** Entries (a pair or team counts once) already signed up per division, from registration rows. */
export function entriesPerDivision(rows: { fields: Record<string, string>; status: string }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) { if (r.status !== 'going') continue; const d = r.fields[entryKeys.division]; if (d && !r.fields['party']) out[d] = (out[d] ?? 0) + 1; }
  return out;
}
export const kitNeedsSize = (t: Pick<Tournament, 'kit'> | undefined) => !!t?.kit?.items.some(i => sizedKit.includes(i));

/** Meal in the kit: sign-up asks for Halal / Non-Halal / Vegetarian. */
export const kitNeedsDiet = (t: Pick<Tournament, 'kit'> | undefined) => !!t?.kit?.items.includes('meal');
