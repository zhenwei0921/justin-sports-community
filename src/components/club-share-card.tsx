import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUpRight, MapPin, Users } from 'lucide-react';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { sportName } from '@/lib/catalog';
import { getClubShareInfo, getClubLevel } from '@/lib/club-presentation.functions';
import { sharedClubId, levelLabels } from '@/lib/club-presentation';
export function ClubLevelBadge({ clubId }: { clubId: string }) {
  const { lang } = useLang(); const load = useServerFn(getClubLevel);
  const q = useQuery({ queryKey: ['club-level', clubId], queryFn: () => load({ data: { clubId } }) });
  return q.data ? <span className="cc-level" data-level={q.data}><span aria-hidden>◆</span>{levelLabels[q.data][lang === 'zh' ? 1 : 0]}</span> : null;
}
export function ClubShareCard({ clubId }: { clubId: string }) {
  const { actor: identity } = useAccount(); const { lang } = useLang(); const load = useServerFn(getClubShareInfo);
  const q = useQuery({ queryKey: ['club-share', clubId, identity], queryFn: () => load({ data: { clubId, identity } }), enabled: !!identity });
  const d = q.data;
  return <Link className="club-share-card" to="/communities/$id" params={{ id: clubId }} aria-label={d?.name ?? 'Club Community'}>
    {d?.cover && <img className="club-share-cover" src={d.cover} alt="" loading="lazy" />}
    <span className="club-share-body"><span className="club-share-heading">{d?.logo && <img src={d.logo} alt="" />}<strong>{d?.name ?? (q.isPending ? (lang === 'zh' ? '加载社群…' : 'Loading community…') : (lang === 'zh' ? '俱乐部社群' : 'Club Community'))}</strong></span>
    {d && <><span className="club-share-meta">{sportName(d.sport)} · <MapPin size={12} />{d.region}</span>{d.members !== null && <span className="club-share-meta"><Users size={12} />{d.members} {lang === 'zh' ? '位成员' : 'members'}</span>}</>}
    <span className="club-share-action">{lang === 'zh' ? '进入社群' : 'Open community'}<ArrowUpRight size={16} /></span></span>
  </Link>;
}
export function ChatMessageContent({ text }: { text: string }) { const id = sharedClubId(text); return id ? <ClubShareCard clubId={id} /> : <p className="whitespace-pre-wrap break-words">{text}</p>; }
