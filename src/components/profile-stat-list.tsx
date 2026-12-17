import { merchantAvatar } from '@/lib/default-avatar';
import { useClubAvatar } from '@/lib/club-avatar';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Lock } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useAccount } from '@/components/account-provider';
import { getProfileListAccess, setProfileListPrivacy } from '@/lib/follow-list.functions';
import { PRIVACY_LEVELS, privacyLevelLabel, SESSION_FILTERS, matchesSession, type PrivacyLevel, type SessionFilter } from '@/lib/profile-privacy';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/community-post';
import { MemberTitle } from '@/components/member-title';
import { useCommunityText } from '@/lib/community';
import { usePhaseTwoText } from '@/lib/phase-two';
import { findMerchant, type ArenaEvent } from '@/lib/catalog';
import { useCommunity } from '@/lib/members';
import { getFollowList, type FollowPerson, type ProfileClub } from '@/lib/follow-list.functions';

export type StatKind = 'followers' | 'following' | 'clubs' | 'sessions';
const titles: Record<StatKind, string> = { followers: 'Followers', following: 'Following', clubs: 'Clubs', sessions: 'Sessions' };

export function ProfileStatList({ kind, profileKey, name, clubs, events, hostIds, joinedIds, owner, onClose, onEvent }: { kind: StatKind | null; profileKey: string; name: string; clubs: ProfileClub[]; events: ArenaEvent[]; hostIds: ReadonlySet<string>; joinedIds: ReadonlySet<string>; owner: boolean; onClose: () => void; onEvent: (e: ArenaEvent) => void }) {
  const t = useCommunityText(); const { lang } = useLang(); const tr = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const { user } = useAccount(); const qc = useQueryClient();
  const loadAccess = useServerFn(getProfileListAccess); const save = useServerFn(setProfileListPrivacy);
  const accessKey = ['list-access', profileKey, user?.id ?? 'visitor'];
  const access = useQuery({ queryKey: accessKey, queryFn: () => loadAccess({ data: { key: profileKey } }), enabled: !!kind });
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  const current = kind ? access.data?.[kind] : undefined;
  async function choose(level: PrivacyLevel) {
    if (!kind) return; setSaving(true); setError('');
    try { await save({ data: { profileKey, list: kind, level } }); await qc.invalidateQueries({ queryKey: ['list-access', profileKey] }); }
    catch (e) { setError(e instanceof Error ? e.message : tr('Please try again.', '请重试。')); } finally { setSaving(false); }
  }
  return <Dialog open={!!kind} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="phase-dialog stat-list-dialog">
      <DialogTitle>{kind ? t(titles[kind]) : ''}</DialogTitle><DialogDescription>{name}</DialogDescription>
      {owner && current && <div className="flex flex-wrap items-center gap-2 text-sm" role="radiogroup" aria-label={tr('Who can see this list', '谁可以查看此列表')}><Lock size={14} aria-hidden />{tr('Who can see this', '谁可以查看')}:{PRIVACY_LEVELS.map(level => <Button key={level} type="button" size="sm" role="radio" aria-checked={current.level === level} variant={current.level === level ? 'default' : 'outline'} disabled={saving} onClick={() => void choose(level)}>{tr(...privacyLevelLabel[level])}</Button>)}</div>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {kind && (access.isPending ? <p role="status">{t('Loading…')}</p> : access.error ? <p role="alert" className="text-destructive">{access.error.message}</p> : !current?.allowed ? <p className="flex items-center gap-2 text-muted-foreground"><Lock size={16} />{current?.level === 'followers' ? tr(`Only followers of ${name} can see this list.`, `只有 ${name} 的粉丝可以查看此列表。`) : tr(`${name} keeps this list private.`, `${name} 已将此列表设为私密。`)}</p> : <>
        {(kind === 'followers' || kind === 'following') && <PeopleList profileKey={profileKey} direction={kind} onClose={onClose} />}
        {kind === 'clubs' && <ClubList clubs={clubs} onClose={onClose} />}
        {kind === 'sessions' && <EventList events={events} hostIds={hostIds} joinedIds={joinedIds} onEvent={e => { onClose(); onEvent(e); }} />}
      </>)}
    </DialogContent>
  </Dialog>;
}

function PeopleList({ profileKey, direction, onClose }: { profileKey: string; direction: 'followers' | 'following'; onClose: () => void }) {
  const t = useCommunityText(); const load = useServerFn(getFollowList); const { findMember } = useCommunity();
  const { user } = useAccount();
  const query = useQuery({ queryKey: ['follow-list', profileKey, direction, user?.id ?? 'visitor'], queryFn: () => load({ data: { key: profileKey, direction } }) });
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

const roleLabel: Record<NonNullable<ProfileClub['role']>, string> = { owner: 'Owner', admin: 'Admin', moderator: 'Moderator', member: 'Member' };

/** "Official" sits next to the club name; the profile's real role in that club sits under it. */
export function OfficialTag({ club }: { club: ProfileClub }) { return club.official ? <em className="club-role club-role-official">Official</em> : null; }
export function ClubRoleTags({ club }: { club: ProfileClub }) {
  return <>{club.title && <MemberTitle title={club.title} />}{club.role && <em className={`club-role club-role-${club.role}`}>{roleLabel[club.role]}</em>}</>;
}

function ClubList({ clubs, onClose }: { clubs: ProfileClub[]; onClose: () => void }) {
  const t = useCommunityText();
  const clubAvatar = useClubAvatar();
  if (!clubs.length) return <p className="text-muted-foreground">{t('No clubs yet.')}</p>;
  return <ul className="stat-list">{clubs.map(c => <li key={c.id}><Link to="/merchants/$id" params={{ id: c.id }} onClick={onClose}><img src={clubAvatar(c.id, c.image, c.sport)} alt="" className="feed-avatar" style={{ width: 44, height: 44 }} /><span><span className="club-name-row"><strong>{c.name}</strong><OfficialTag club={c} /></span><span className="club-tags"><ClubRoleTags club={c} /></span><small>{t(c.kind === 'academy' ? 'Academy' : 'Club')} · {t(c.region)}</small></span></Link></li>)}</ul>;
}

const sessionLabels: Record<SessionFilter, [string, string]> = { all: ['All', '全部'], host: ['Host', '主办'], joined: ['Joined', '已报名'], activity: ['Activity', '活动'], class: ['Class', '课程'], tournament: ['Tournament', '赛事'] };

function EventList({ events, hostIds, joinedIds, onEvent }: { events: ArenaEvent[]; hostIds: ReadonlySet<string>; joinedIds: ReadonlySet<string>; onEvent: (e: ArenaEvent) => void }) {
  const t = useCommunityText(); const pt = usePhaseTwoText(); const { lang } = useLang();
  const [filter, setFilter] = useState<SessionFilter>('all');
  const shown = events.filter(e => matchesSession(e, filter, hostIds, joinedIds));
  const tabs = <div className="flex flex-wrap gap-2" role="tablist" aria-label="Sessions">{SESSION_FILTERS.map(f => <Button key={f} type="button" size="sm" role="tab" aria-selected={filter === f} variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>{sessionLabels[f][lang === 'zh' ? 1 : 0]} ({events.filter(e => matchesSession(e, f, hostIds, joinedIds)).length})</Button>)}</div>;
  if (!shown.length) return <>{tabs}<p className="text-muted-foreground">{t('No events yet.')}</p></>;
  return <>{tabs}<ul className="stat-list">{shown.map(e => <li key={e.id}><Button variant="ghost" onClick={() => onEvent(e)}><img src={e.image || merchantAvatar(e.sport)} alt="" className="feed-avatar" style={{ width: 44, height: 44 }} /><span><strong>{pt(e.title)}</strong><small>{e.date} · {e.place}</small></span></Button></li>)}</ul></>;
}
