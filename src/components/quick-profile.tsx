import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { PersonAvatar, PersonLink } from '@/components/person-link';
import { useAppExperience } from '@/components/app-experience';
import { findMerchant } from '@/lib/catalog';
import { getProfileDetails } from '@/lib/profile-details.functions';
import { useLang } from '@/lib/i18n';

const levels: Record<string, [string, string]> = { beginner: ['Beginner', '初学'], intermediate: ['Intermediate', '中级'], advanced: ['Advanced', '高级'], professional: ['Pro / Coach', '专业 / 教练'] };
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** In the app, tapping a chat avatar slides up a short profile card instead of leaving the conversation. The website keeps the plain profile link. */
export function QuickProfile({ id, name, avatar, size = 32, showName = false }: { id: string; name: string; avatar?: string | undefined; size?: number; showName?: boolean }) {
  const { appMode } = useAppExperience();
  const zh = useLang().lang === 'zh';
  const [open, setOpen] = useState(false);
  const page = !!findMerchant(id) || id.startsWith('club-');
  const load = useServerFn(getProfileDetails);
  const query = useQuery({ queryKey: ['quick-profile', id], queryFn: () => load({ data: { id, kind: page ? 'venue' : 'person' } }), enabled: open, retry: false });
  if (!appMode) return <PersonLink id={id} name={name} avatar={avatar} size={size} hideName={!showName} />;
  const d = query.data?.details;
  return <>
    <button type="button" className="person-link quick-profile-trigger" aria-label={zh ? `查看 ${name} 的名片` : `Open ${name} profile card`} onClick={() => setOpen(true)}><PersonAvatar id={id} name={name} avatar={avatar} size={size} />{showName && <strong className="truncate">{name}</strong>}</button>
    <Drawer open={open} onOpenChange={setOpen}><DrawerContent className="quick-profile">
      <div className="quick-profile-head"><PersonAvatar id={id} name={name} avatar={avatar} size={64} /><div className="min-w-0"><DrawerTitle className="truncate">{name}</DrawerTitle><DrawerDescription>{page ? (zh ? '俱乐部 / 商家主页' : 'Club / business page') : (zh ? '社区成员' : 'Community member')}</DrawerDescription></div></div>
      {query.isPending ? <p className="quick-profile-note">{zh ? '加载中…' : 'Loading…'}</p> : d && (d.sports.length || d.venues.length || d.availability) ? <>
        {!!d.sports.length && <div className="quick-profile-chips">{d.sports.map(s => { const level = levels[d.skills[s] ?? '']; return <span key={s} className="details-chip">{title(s)}{level ? ` · ${level[zh ? 1 : 0]}` : ''}</span>; })}</div>}
        {!!d.venues.length && <p className="quick-profile-note">{zh ? '常去：' : 'Plays at: '}{d.venues.join(' · ')}</p>}
        {d.availability && <p className="quick-profile-note">{d.availability}</p>}
      </> : <p className="quick-profile-note">{zh ? '还没有填写运动资料。' : 'No sports details added yet.'}</p>}
      <Button asChild variant="sport" className="w-full">{page ? <Link to="/merchants/$id" params={{ id }}>{zh ? '查看主页' : 'View page'}</Link> : <Link to="/members/$id" params={{ id }}>{zh ? '查看主页' : 'View profile'}</Link>}</Button>
    </DrawerContent></Drawer>
  </>;
}
