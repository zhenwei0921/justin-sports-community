import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { CalendarDays } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/community-post';
import { useCommunityText } from '@/lib/community';
import { usePhaseTwoText } from '@/lib/phase-two';
import { findMerchant, type ArenaEvent } from '@/lib/catalog';
import { useCommunity } from '@/lib/members';
import { getFollowList, type FollowPerson, type ProfileClub } from '@/lib/follow-list.functions';

export type StatKind = 'followers' | 'following' | 'clubs' | 'sessions';
const titles: Record<StatKind, string> = { followers: 'Followers', following: 'Following', clubs: 'Clubs', sessions: 'Sessions' };

export function ProfileStatList({ kind, profileKey, name, clubs, events, onClose, onEvent }: { kind: StatKind | null; profileKey: string; name: string; clubs: ProfileClub[]; events: ArenaEvent[]; onClose: () => void; onEvent: (e: ArenaEvent) => void }) {
  const t = useCommunityText();
  return <Dialog open={!!kind} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="phase-dialog stat-list-dialog">
      <DialogTitle>{kind ? t(titles[kind]) : ''}</DialogTitle><DialogDescription>{name}</DialogDescription>
      {(kind === 'followers' || kind === 'following') && <PeopleList profileKey={profileKey} direction={kind} onClose={onClose} />}
      {kind === 'clubs' && <ClubList clubs={clubs} onClose={onClose} />}
      {kind === 'sessions' && <EventList events={events} onEvent={e => { onClose(); onEvent(e); }} />}
    </DialogContent>
  </Dialog>;
}

function PeopleList({ profileKey, direction, onClose }: { profileKey: string; direction: 'followers' | 'following'; onClose: () => void }) {
  const t = useCommunityText(); const load = useServerFn(getFollowList); const { findMember } = useCommunity();
  const query = useQuery({ queryKey: ['follow-list', profileKey, direction], queryFn: () => load({ data: { key: profileKey, direction } }) });
  if (query.isPending) return <p role="status">{t('Loading…')}</p>;
  if (query.error) return <p role="alert" className="text-destructive">{query.error.message}</p>;
  const people = query.data.map((p: FollowPerson) => {
    const merchant = findMerchant(p.key); const example = findMember(p.key);
    return { key: p.key, merchant: !!merchant, name: p.name || merchant?.name || example?.name || 'Member', badge: p.badge || (merchant ? merchant.kind : example?.badge ?? ''), avatar: p.avatar || merchant?.image || example?.avatar || '' };
  });
  if (!people.length) return <p className="text-muted-foreground">{t(direction === 'followers' ? 'No followers yet.' : 'Not following anyone yet.')}</p>;
  return <ul className="stat-list">{people.map(p => {
    const body = <><Avatar member={{ id: p.key, name: p.name, avatar: p.avatar, handle: '', badge: p.badge, bio: '', clubs: [], sessions: 0, followers: 0, following: 0 }} size={44} /><span><strong>{p.name}</strong>{p.badge && <small>{t(p.badge)}</small>}</span></>;
    return <li key={p.key}>{p.merchant ? <Link to="/merchants/$id" params={{ id: p.key }} onClick={onClose}>{body}</Link> : <Link to="/members/$id" params={{ id: p.key }} onClick={onClose}>{body}</Link>}</li>;
  })}</ul>;
}

function ClubList({ clubs, onClose }: { clubs: ProfileClub[]; onClose: () => void }) {
  const t = useCommunityText();
  if (!clubs.length) return <p className="text-muted-foreground">{t('No clubs yet.')}</p>;
  return <ul className="stat-list">{clubs.map(c => <li key={c.id}><Link to="/merchants/$id" params={{ id: c.id }} onClick={onClose}>{c.image ? <img src={c.image} alt="" className="feed-avatar" style={{ width: 44, height: 44 }} /> : <span className="feed-avatar feed-avatar-initial" style={{ width: 44, height: 44 }}>{c.name.charAt(0)}</span>}<span><strong>{c.name}</strong><small>{t(c.kind === 'academy' ? 'Academy' : 'Club')} · {t(c.region)}</small></span></Link></li>)}</ul>;
}

function EventList({ events, onEvent }: { events: ArenaEvent[]; onEvent: (e: ArenaEvent) => void }) {
  const t = useCommunityText(); const pt = usePhaseTwoText();
  if (!events.length) return <p className="text-muted-foreground">{t('No events yet.')}</p>;
  return <ul className="stat-list">{events.map(e => <li key={e.id}><Button variant="ghost" onClick={() => onEvent(e)}>{e.image ? <img src={e.image} alt="" className="feed-avatar" style={{ width: 44, height: 44 }} /> : <CalendarDays size={28} />}<span><strong>{pt(e.title)}</strong><small>{e.date} · {e.place}</small></span></Button></li>)}</ul>;
}
