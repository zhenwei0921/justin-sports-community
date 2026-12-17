import { usePublishAuthor } from '@/lib/publish-as';
import { eventExtrasShape } from '@/lib/event-options';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAccount } from '@/components/account-provider';
import { listHostedEvents, listMyMembersOnlyEvents, publishHostedEvent } from '@/lib/hosted-events.functions';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { clubs } from '@/lib/clubs';
import { arenaEvents, merchants, regions, sports, type ArenaEvent } from '@/lib/catalog';
import { programmePhotos } from '@/lib/programme-photos';
import { useLang } from '@/lib/i18n';
import { eventStart } from '@/lib/club-schedule';

export type Offer = { id: string; merchantId: string; title: string; description: string; price: number; image?: string | undefined; kind: 'product' | 'programme' | 'membership' | 'event'; date?: string; place?: string; spots?: number };
export function eventOffer(e: ArenaEvent): Offer {
  return { ...e, merchantId: e.merchantId ?? '', kind: 'event' };
}
export const merchantOffers: Offer[] = merchants.flatMap(m => {
  const club = clubs.find(c => c.id === m.sport);
  if (!club || m.kind === 'venue') return [];
  const programmes = club.programs.map((p, i): Offer => ({
    id: `${m.id}-programme-${i}`, merchantId: m.id, title: p.name, description: p.description,
    price: m.kind === 'academy' ? 180 : 30, image: programmePhotos[club.id][i], kind: 'programme',
  }));
  return [...programmes,
    { id: `${m.id}-membership`, merchantId: m.id, title: 'Annual membership', description: 'VIP badge in the club group, member sessions and community perks.', price: 99, image: m.image, kind: 'membership' as const },
    { id: `${m.id}-shirt`, merchantId: m.id, title: 'Club training shirt', description: 'Club training shirt. Size and availability confirmed before purchase.', price: 59, kind: 'product' as const },
  ];
});

export const programmeEvents: ArenaEvent[] = merchantOffers.filter(o => o.kind === 'programme' || o.kind === 'membership').flatMap(o => {
  const merchant = merchants.find(m => m.id === o.merchantId);
  if (!merchant) return [];
  return [{ id: o.id, title: o.title, description: o.description, sport: merchant.sport, region: merchant.region,
    merchantId: merchant.id, kind: merchant.kind === 'academy' && o.kind === 'programme' ? 'class' as const : 'programme' as const,
    price: o.price, image: o.image, date: merchant.hours, place: merchant.address, spots: 20 }];
});

export const hostedEventSchema = z.object({
  title: z.string().trim().min(1).max(100),
  host: z.string().trim().min(1).max(80),
  kind: z.enum(['activity', 'tournament', 'class', 'programme']),
  sport: z.string().refine(s => sports.some(x => x.id === s)),
  region: z.string().trim().min(2, 'Choose a location.').max(80),
  date: z.string().min(1).refine(s => Number.isFinite(Date.parse(s))),
  endsAt: z.preprocess(v => (v === '' || v === null ? undefined : v), z.string().refine(s => Number.isFinite(Date.parse(s)), 'Enter a valid end time.').optional()),
  place: z.string().trim().min(1).max(160),
  spots: z.coerce.number().int().positive(),
  price: z.coerce.number().finite().nonnegative(),
  description: z.string().trim().max(1500).default(''),
  image: z.string().optional(),
  ...eventExtrasShape,
}).refine(e => !e.endsAt || (eventStart(e.endsAt) ?? 0) > (eventStart(e.date) ?? Infinity), { message: 'The end time must be after the start.', path: ['endsAt'] });
export function filterArena<T extends { sport: string; region: string }>(items: T[], sport: string, region: string, query = ''): T[] {
  return items.filter(x => (!sport || x.sport === sport) && (!region || x.region === region) && JSON.stringify(x).toLowerCase().includes(query.trim().toLowerCase()));
}
export function checkoutTotal(price: number, quantity: number) { return Math.round(price * quantity * 100) / 100; }
const EVENT_KEY = 'justin-arena-drafts';
export function useArenaEvents() {
  const [drafts, setDrafts] = useState<ArenaEvent[]>([]);
  const actor = usePublishAuthor();
  const cache = useQueryClient();
  const hosted = useQuery({ queryKey: ['hosted-events'], queryFn: () => listHostedEvents() });
  const publish = useServerFn(publishHostedEvent);
  const { user } = useAccount(); const loadMembersOnly = useServerFn(listMyMembersOnlyEvents);
  // Members-only events for the identity in use. The server checks membership per identity, so other identities and visitors never receive them.
  const mine = useQuery({ queryKey: ['hosted-events', 'members-only', actor], queryFn: () => loadMembersOnly({ data: { identity: actor } }), enabled: !!user && !!actor, retry: false });
  useEffect(() => { try { const raw: unknown = JSON.parse(localStorage.getItem(EVENT_KEY) ?? '[]'); if (Array.isArray(raw)) setDrafts(raw.filter(x => hostedEventSchema.safeParse(x).success)); } catch { /* empty device store */ } }, []);
  async function addDraft(input: z.input<typeof hostedEventSchema>) {
    if (!actor) throw new Error('Sign in to host an event.');
    await publish({ data: { identity: actor, event: hostedEventSchema.parse(input) } });
    await cache.invalidateQueries({ queryKey: ['hosted-events'] });
  }
  const seen = new Set((hosted.data ?? []).map(e => e.id));
  return { events: [...(hosted.data ?? []), ...(mine.data ?? []).filter(e => !seen.has(e.id)), ...drafts, ...arenaEvents, ...programmeEvents], addDraft };
}
export { regions };

const words: Record<string, string> = {
  'Programme': '课程项目', 'Class': '班课', 'Minus': '减少', 'Plus': '增加',
  'Follow': '关注', 'Following': '已关注', 'Followers': '粉丝', 'Group chat': '社群聊天室', 'Our Community': '我们的社群',
  'Group chat opens in Phase 4.': '社群聊天室将在第四阶段开放。', 'Join this club to read and post in its group chat.': '加入此俱乐部即可查看并参与社群聊天。', 'Join club': '加入俱乐部', 'Leave club': '退出俱乐部', 'members': '位成员', 'No messages yet. Say hello!': '还没有消息，打个招呼吧！', 'Write to the club…': '写给俱乐部成员…', 'Send': '发送', 'Message': '消息', 'Loading…': '加载中…', 'Events': '活动', 'Products': '商品', 'Programmes': '项目', 'About': '关于',
  'End time (optional)': '结束时间（选填）', 'Leave empty to end at 23:59 that day.': '不填则当天 23:59 结束。', 'Ongoing': '进行中', 'Past': '往期', 'No past events yet.': '还没有往期活动。',
  'Members only': '仅限成员', 'Private': '私人活动',
  'View details': '查看详情', 'Buy now': '立即购买', 'Annual membership': '年度会员', 'Club training shirt': '俱乐部训练上衣',
  'VIP badge in the club group, member sessions and community perks.': '社群专属 VIP 徽章、会员聚会及会员福利。',
  'Club training shirt. Size and availability confirmed before purchase.': '俱乐部训练上衣，购买前需确认尺码和库存。',
  'Test checkout': '测试结账', 'Sample prices · No real payments': '示范价格 · 不收取真实款项', 'Quantity': '数量', 'Total': '总计',
  'Continue': '继续', 'Back': '返回', 'Confirm test order': '确认测试订单', 'Test order complete': '测试订单完成',
  'No payment taken. No booking or VIP membership activated.': '未收款，未完成正式预订，也未开通 VIP 会员。', 'Done': '完成',
  'Name': '姓名', 'Email': '电子邮箱', 'Order review': '确认订单', 'All sports': '所有运动', 'All regions': '所有地区',
  'Search Arena': '搜索运动广场', 'Sport': '运动', 'Region': '地区', 'Host an event': '主办活动', 'Save event preview': '保存活动预览',
  'Saved on this device only. Shared publishing starts with member login in Phase 4.': '仅保存在此设备。第四阶段会员登录开放后才能公开发布。',
  'Event title': '活动名称', 'Host name': '主办者姓名', 'Activity': '活动', 'Tournament': '比赛', 'Date and time': '日期和时间',
  'Location': '地点', 'Capacity': '人数', 'Price (RM)': '价格（RM）', 'Description': '详情', 'Cover photo': '封面照片',
  'Please check the event details.': '请检查活动资料。', 'Could not save. Your device storage may be full.': '无法保存，设备存储可能已满。',
  'Choose a valid image.': '请选择有效图片。', 'No results': '没有相关结果', 'Clear filters': '清除筛选', 'Free': '免费', 'View host': '查看主办方',
  'Local preview': '本地预览', 'places': '个名额', 'Sessions & packages': '聚会与配套', 'Membership': '会员',
  'Kuala Lumpur': '吉隆坡', 'Selangor': '雪兰莪', 'Penang': '槟城', 'Johor': '柔佛', 'Our location': '我们的地点',
  'Training Programme': '训练项目', 'Ages 5–18': '年龄 5–18 岁', 'Show map': '显示地图', 'Hide map': '隐藏地图',
};
export function usePhaseTwoText() {
  const { lang, t } = useLang();
  return (text: string) => lang === 'zh' ? words[text] ?? t(text) : text;
}