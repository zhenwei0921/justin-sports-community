/** Browser-safe sign-up questions per sport, shared by the sign-up sheet, the server check and the host's attendee list. */
export type Choice = [value: string, en: string, zh: string];
export type EventField = {
  key: string; en: string; zh: string; type: 'choice' | 'text' | 'tel' | 'check';
  options?: Choice[]; required?: boolean;
  /** Shown only while another answer has this value. */
  when?: [key: string, value: string];
};
export type FieldValues = Record<string, string>;

const c = (value: string, en: string, zh: string): Choice => [value, en, zh];
const level: EventField = { key: 'level', en: 'Your level', zh: '自评水平', type: 'choice', required: true, options: [c('beginner', 'Beginner', '新手'), c('intermediate', 'Intermediate', '进阶'), c('advanced', 'Advanced', '高手')] };

const racket = (item: Choice): EventField[] => [
  { key: 'court', en: 'Preferred court', zh: '场号', type: 'choice', options: [c('1', 'Court 1', '1 号场'), c('2', 'Court 2', '2 号场'), c('3', 'Court 3', '3 号场'), c('4', 'Court 4', '4 号场')] },
  { key: 'mode', en: 'Format', zh: '比赛模式', type: 'choice', required: true, options: [c('singles', 'Singles', '单打'), c('doubles', 'Doubles', '双打')] },
  { key: 'partner', en: 'Doubles partner', zh: '双打搭档', type: 'choice', required: true, when: ['mode', 'doubles'], options: [c('own', 'I bring my partner', '自选搭档'), c('draw', 'Random draw on the day', '现场随机抽签')] },
  level,
  { key: 'supply', en: `I need ${item[1].toLowerCase()} provided`, zh: `需要提供${item[2]}`, type: 'check' },
  { key: 'rental', en: 'I need to rent a racket / paddle', zh: '需要租借球拍', type: 'check' },
];
const endurance = (paces: Choice[]): EventField[] => [
  { key: 'pace', en: 'Pace group', zh: '配速分组', type: 'choice', required: true, options: paces },
  { key: 'supply', en: 'Supplies on the route', zh: '路线补给', type: 'choice', options: [c('own', 'I bring my own', '自带补给'), c('station', 'I need the aid station', '需要补给站')] },
  { key: 'emergency_name', en: 'Emergency contact name', zh: '紧急联系人姓名', type: 'text', required: true },
  { key: 'emergency_phone', en: 'Emergency contact phone', zh: '紧急联系人电话', type: 'tel', required: true },
  { key: 'waiver', en: 'I am fit to take part and join at my own risk.', zh: '我确认身体状况适合参加，并自行承担参与风险。', type: 'check', required: true },
];
const combat: EventField[] = [
  { key: 'belt', en: 'Current belt', zh: '当前道带', type: 'choice', required: true, options: [c('white', 'White', '白带'), c('yellow', 'Yellow', '黄带'), c('green', 'Green', '绿带'), c('blue', 'Blue', '蓝带'), c('red', 'Red', '红带'), c('black', 'Black', '黑带')] },
  { key: 'age_group', en: 'Age group', zh: '年龄组别', type: 'choice', required: true, options: [c('5-8', '5–8', '5–8 岁'), c('9-12', '9–12', '9–12 岁'), c('13-17', '13–17', '13–17 岁'), c('18+', '18+', '18 岁以上')] },
  { key: 'weight', en: 'Weight (kg)', zh: '体重级别（公斤）', type: 'text' },
  { key: 'slot', en: 'Class time', zh: '班级时段', type: 'choice', options: [c('morning', 'Morning', '上午'), c('afternoon', 'Afternoon', '下午'), c('evening', 'Evening', '晚上')] },
];
const tennis: EventField[] = [
  { key: 'ntrp', en: 'NTRP level', zh: 'NTRP 等级', type: 'choice', required: true, options: ['1.5', '2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0+'].map(v => c(v, v, v)) },
  { key: 'racket', en: 'Racket', zh: '用拍', type: 'choice', required: true, options: [c('own', 'I bring my own', '自带'), c('rent', 'Rent at the venue', '现场租借')] },
];

const bySport: Record<string, EventField[]> = {
  badminton: racket(c('', 'Shuttlecocks', '用球')),
  pickleball: racket(c('', 'Balls', '用球')),
  running: endurance([c('500', '5:00 /km', '5:00 /公里'), c('530', '5:30 /km', '5:30 /公里'), c('600', '6:00 /km', '6:00 /公里'), c('630', '6:30 /km', '6:30 /公里'), c('700', '7:00+ /km', '7:00+ /公里')]),
  cycling: endurance([c('20', '20 km/h', '20 公里/小时'), c('25', '25 km/h', '25 公里/小时'), c('30', '30 km/h', '30 公里/小时'), c('35', '35+ km/h', '35+ 公里/小时')]),
  taekwondo: combat, karate: combat, boxing: combat.filter(f => f.key !== 'belt'), 'muay-thai': combat.filter(f => f.key !== 'belt'),
  tennis,
};

export const eventFields = (sport: string): EventField[] => bySport[sport] ?? [];
const visible = (f: EventField, values: FieldValues) => !f.when || values[f.when[0]] === f.when[1];
export const visibleFields = (sport: string, values: FieldValues) => eventFields(sport).filter(f => visible(f, values));

const PHONE = /^\+?[0-9][0-9 -]{6,18}$/;
/** Keeps only this sport's answers, in their allowed values; returns the first problem instead when a required answer is missing. */
export function checkFields(sport: string, input: FieldValues, lenient = false): { ok: true; values: FieldValues } | { ok: false; field: EventField } {
  const values: FieldValues = {};
  for (const f of eventFields(sport)) {
    if (!visible(f, values)) continue;
    const raw = (input[f.key] ?? '').trim().slice(0, 80);
    const good = f.type === 'choice' ? !!f.options?.some(o => o[0] === raw) : f.type === 'check' ? raw === 'yes' : f.type === 'tel' ? PHONE.test(raw) : raw.length > 0;
    if (good) values[f.key] = raw;
    else if (!lenient && (f.required || (raw && f.type === 'tel'))) return { ok: false, field: f };
  }
  return { ok: true, values };
}

/** Saved answers as label/value pairs for the ticket and the host's list. */
export function describeFields(sport: string, values: FieldValues, zh: boolean): { key: string; label: string; value: string }[] {
  return eventFields(sport).filter(f => values[f.key] && f.key !== 'waiver').map(f => {
    const o = f.options?.find(x => x[0] === values[f.key]);
    return { key: f.key, label: zh ? f.zh : f.en, value: f.type === 'check' ? (zh ? '是' : 'Yes') : o ? (zh ? o[2] : o[1]) : values[f.key] ?? '' };
  });
}
