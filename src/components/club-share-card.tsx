import { createPortal } from 'react-dom';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUpRight, MapPin, Users } from 'lucide-react';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { sportName } from '@/lib/catalog';
import { getClubShareInfo, listClubLevels } from '@/lib/club-presentation.functions';
import { sharedClubId, levelLabels, levelIcons } from '@/lib/club-presentation';
import { sharedPostId } from '@/lib/post-share';
import { PostShareCard } from '@/components/post-share';

/** Every club's level in one cached query. Saving a level invalidates 'club-levels', so every badge refreshes together. */
export function useClubLevels() {
  const load = useServerFn(listClubLevels);
  return useQuery({ queryKey: ['club-levels'], queryFn: () => load(), staleTime: 60_000 });
}
/** Level badge. `compact` is the small icon version for Plaza cards and the console; it renders nothing for ids that are not clubs. */
export function ClubLevelBadge({ clubId, compact = false }: { clubId: string; compact?: boolean }) {
  const { lang } = useLang(); const level = useClubLevels().data?.[clubId];
  if (!level) return null;
  const label = levelLabels[level][lang === 'zh' ? 1 : 0];
  return compact
    ? <span className="cc-level cc-level-compact" data-level={level} title={label}><span aria-hidden>{levelIcons[level]}</span>{label}</span>
    : <span className="cc-level" data-level={level}><span aria-hidden>◆</span>{label}</span>;
}
function useClubShareInfo(clubId: string) {
  const { actor: identity } = useAccount(); const load = useServerFn(getClubShareInfo);
  return useQuery({ queryKey: ['club-share', clubId, identity], queryFn: () => load({ data: { clubId, identity } }), enabled: !!identity });
}
export function ClubShareCard({ clubId }: { clubId: string }) {
  const { lang } = useLang(); const q = useClubShareInfo(clubId);
  const d = q.data;
  return <Link className="club-share-card" to="/communities/$id" params={{ id: clubId }} aria-label={d?.name ?? 'Club Community'}>
    {d?.cover && <img className="club-share-cover" src={d.cover} alt="" loading="lazy" />}
    <span className="club-share-body"><span className="club-share-heading">{d?.logo && <img src={d.logo} alt="" />}<strong>{d?.name ?? (q.isPending ? (lang === 'zh' ? '加载社群…' : 'Loading community…') : (lang === 'zh' ? '俱乐部社群' : 'Club Community'))}</strong></span>
    {d && <><span className="club-share-meta">{sportName(d.sport)} · <MapPin size={12} />{d.region}</span>{d.members !== null && <span className="club-share-meta"><Users size={12} />{d.members} {lang === 'zh' ? '位成员' : 'members'}</span>}</>}
    <span className="club-share-action">{lang === 'zh' ? '进入社群' : 'Open community'}<ArrowUpRight size={16} /></span></span>
  </Link>;
}
/** Compact 54px preview used inside the share sheet so the friends list and buttons stay on the first screen. */
export function ClubSharePill({ clubId }: { clubId: string }) {
  const { lang } = useLang(); const q = useClubShareInfo(clubId); const d = q.data;
  const name = d?.name ?? (q.isPending ? (lang === 'zh' ? '加载社群…' : 'Loading community…') : (lang === 'zh' ? '俱乐部社群' : 'Club Community'));
  return <div className="club-share-pill" aria-label={name}>
    {d?.logo ? <img src={d.logo} alt="" /> : <span className="club-share-pill-logo" aria-hidden>{name.slice(0, 1)}</span>}
    <span className="club-share-pill-text"><strong>{name}</strong><span className="club-share-pill-meta"><ClubLevelBadge clubId={clubId} compact />{d && <span><MapPin size={11} />{d.region}</span>}</span></span>
  </div>;
}
/** Volt Lime confirmation toast. Rendered in a portal so it sits above drawers and dialogs. */
export function VoltToast({ message }: { message: string }) {
  if (!message || typeof document === 'undefined') return null;
  return createPortal(<div className="volt-toast" role="status" aria-live="polite">{message}</div>, document.body);
}
export function ChatMessageContent({ text }: { text: string }) { const id = sharedClubId(text); if (id) return <ClubShareCard clubId={id} />; const post = sharedPostId(text); return post ? <PostShareCard postId={post} /> : <p className="whitespace-pre-wrap break-words">{text}</p>; }
