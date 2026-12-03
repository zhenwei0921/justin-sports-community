import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { Clock, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAccount } from '@/components/account-provider';
import { loadMyClubs } from '@/lib/club-chat.functions';
import { messagePreview, relativeTime } from '@/lib/group-chat';
import { useLang } from '@/lib/i18n';

export function MyCommunities() {
  const { lang } = useLang();
  const zh = lang === 'zh';
  const t = (en: string, ch: string) => (zh ? ch : en);
  const chName = (n: string) => !zh ? n : n === 'General' ? '综合大厅' : n === 'Games & Events' ? '每周约球' : n === 'Gear & Market' ? '装备二手' : n;
  const load = useServerFn(loadMyClubs);
  const { user, actor } = useAccount();
  const q = useQuery({ queryKey: ['my-clubs', actor], queryFn: () => load({ data: { identity: actor } }), enabled: !!user && !!actor, refetchInterval: 10000 });
  if (q.isLoading) return <p>{t('Loading…', '加载中…')}</p>;
  if (q.error) return <p role="alert">{q.error.message}</p>;
  const list = q.data ?? [];
  const now = new Date();
  if (!list.length) return <div className="grid justify-items-start gap-3 text-muted-foreground"><p>{t("You haven't joined a club yet.", '你还没有加入任何社团。')}</p><Button asChild variant="sportOutline"><Link to="/arena">{t('Find a club', '寻找社团')}</Link></Button></div>;
  return <ul className="grid max-w-3xl border-y border-border">{list.map(({ clubId, status, club, managed, last, unread, channels, channelCount }) => <li key={clubId} className="border-b border-border last:border-b-0">
    <Link to="/communities/$id" params={{ id: clubId }} search={{ tab: 'chat', ...(last?.channel.id ? { channel: last.channel.id } : {}) }} className="flex items-center gap-3 p-3 hover:bg-muted">
      {club.image ? <img src={club.image} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-muted"><Users className="text-primary" /></span>}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2"><span className="truncate font-semibold">{club.name}</span>{managed && <span className="text-[10px] uppercase tracking-wide text-primary">{t('Manager', '管理员')}</span>}{last && <time className={`ml-auto shrink-0 text-xs ${unread ? 'text-primary font-semibold' : 'text-muted-foreground'}`}>{relativeTime(last.createdAt, now, zh)}</time>}</span>
        <span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{status === 'pending' ? <span className="inline-flex items-center gap-1"><Clock size={14} />{t('Waiting for approval', '待审核')}</span> : last ? `${channelCount > 1 ? `#${chName(last.channel.name)} · ` : ''}${last.sender === 'You' ? t('You', '你') : last.sender}: ${messagePreview(last.content, last.kind, last.name, zh)}` : t('No messages yet — say hello', '还没有消息，打个招呼吧')}</span>{unread > 0 && <span className="shrink-0 rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground" aria-label={t(`${unread} unread`, `${unread} 条未读`)}>{unread > 99 ? '99+' : unread}</span>}</span>
      </span>
    </Link>
    {channels.length > 0 && channelCount > 1 && <div className="cc-inbox-channels">{channels.map(c => <Link key={c.id || 'general'} to="/communities/$id" params={{ id: clubId }} search={{ tab: 'chat', ...(c.id ? { channel: c.id } : {}) }} className="cc-channel" aria-label={t(`${c.name}, ${c.unread} unread`, `${chName(c.name)}，${c.unread} 条未读`)}>#{chName(c.name)}<span className="cc-count">{c.unread > 99 ? '99+' : c.unread}</span></Link>)}</div>}
  </li>)}</ul>;
}
