import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { findMerchant } from '@/lib/catalog';
import { isMemberClubId } from '@/lib/member-clubs';
import { defaultAvatar } from '@/lib/default-avatar';
import linYuAvatar from '@/assets/lin-yu-home-7.jpg';
import jiaXinAvatar from '@/assets/jia-xin-avatar.jpg';

/** Real-photo fallback for the ambassadors, so a missing or slow avatar never shows a bare initial. */
const knownAvatar = (name: string) => /lin\s*yu|林雨/i.test(name) ? linYuAvatar : /jia\s*xin/i.test(name) ? jiaXinAvatar : '';

/** Avatar + name that always opens the person's (or merchant's) page. Used in chats, forum, members, comments and Inbox. */
export function PersonAvatar({ name, avatar, size = 32, id = '' }: { name: string; avatar?: string | undefined; size?: number; id?: string }) {
  const [broken, setBroken] = useState(false);
  const merchant = findMerchant(id);
  const src = (!broken && avatar) || knownAvatar(name) || defaultAvatar({ id: id || name, kind: merchant || isMemberClubId(id) ? 'merchant' : 'user', sport: merchant?.sport });
  return <img src={src} alt="" width={size} height={size} className="feed-avatar" style={{ width: size, height: size }} onError={() => setBroken(true)} />;
}
export function PersonLink({ id, name, avatar, size = 32, hideName = false, hideAvatar = false, className = 'person-link' }: { id: string; name: string; avatar?: string | undefined; size?: number; hideName?: boolean; hideAvatar?: boolean; className?: string }) {
  const body = <>{!hideAvatar && <PersonAvatar id={id} name={name} avatar={avatar} size={size} />}{hideName ? <span className="sr-only">{name}</span> : <strong>{name}</strong>}</>;
  return findMerchant(id) ? <Link className={className} to="/merchants/$id" params={{ id }}>{body}</Link> : <Link className={className} to="/members/$id" params={{ id }}>{body}</Link>;
}
