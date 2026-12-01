import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { CalendarDays, ImagePlus, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { arenaEvents, type ArenaEvent } from '@/lib/catalog';
import { listHostedEvents } from '@/lib/hosted-events.functions';
import { loadClubForum } from '@/lib/club-chat.functions';
import { useAccount } from '@/components/account-provider';
import { EnlargablePhoto } from '@/components/photo-viewer';

export function ClubEvents({ clubId, zh }: { clubId: string; zh: boolean }) {
  const t = (en: string, cn: string) => zh ? cn : en;
  const list = useServerFn(listHostedEvents);
  const hosted = useQuery({ queryKey: ['hosted-events', 'club-tab'], queryFn: () => list() });
  const [now] = useState(() => Date.now());
  const all: ArenaEvent[] = [...arenaEvents.filter(e => e.merchantId === clubId), ...(hosted.data ?? []).filter(e => e.hostKey === clubId || e.merchantId === clubId)];
  const when = (e: ArenaEvent) => Date.parse(e.date);
  const groups = [
    { title: t('Upcoming', '即将开始'), items: all.filter(e => when(e) >= now).sort((a, b) => when(a) - when(b)) },
    { title: t('Regular sessions', '固定场次'), items: all.filter(e => Number.isNaN(when(e))) },
    { title: t('Past', '已结束'), items: all.filter(e => when(e) < now).sort((a, b) => when(b) - when(a)) },
  ].filter(g => g.items.length);
  if (hosted.isLoading) return <p>{t('Loading…', '加载中…')}</p>;
  return <div className="grid gap-5">
    {groups.map(g => <section key={g.title} className="grid gap-2"><h3 className="cc-group-title">{g.title}<small>{g.items.length}</small></h3>
      <ul className="grid gap-2">{g.items.map(e => <li key={e.id} className="cc-event">
        {e.image ? <img src={e.image} alt="" loading="lazy" /> : <span className="cc-event-ph"><CalendarDays /></span>}
        <div className="min-w-0"><strong className="block truncate">{e.title}</strong><p><CalendarDays size={13} />{e.date}</p><p><MapPin size={13} /><span className="truncate">{e.place}</span></p></div>
        <span className="cc-event-price">{e.price ? `RM ${e.price}` : t('Free', '免费')}</span>
      </li>)}</ul></section>)}
    {!groups.length && <p className="text-muted-foreground">{t('No sessions or events scheduled yet.', '暂时没有活动或赛事安排。')}</p>}
    <Button variant="outline" size="sm" className="justify-self-start" asChild><Link to="/merchants/$id" params={{ id: clubId }}>{t('Open club page to book', '前往俱乐部主页报名')}</Link></Button>
  </div>;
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
