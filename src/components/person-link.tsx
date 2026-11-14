import { Link } from '@tanstack/react-router';
import { findMerchant } from '@/lib/catalog';

/** Avatar + name that always opens the person's (or merchant's) page. Used in chats, forum, members, comments and Inbox. */
export function PersonAvatar({ name, avatar, size = 32 }: { name: string; avatar?: string | undefined; size?: number }) {
  return avatar ? <img src={avatar} alt="" width={size} height={size} className="feed-avatar" style={{ width: size, height: size }} /> : <span className="feed-avatar feed-avatar-initial" style={{ width: size, height: size }} aria-hidden="true">{(name || 'M').charAt(0).toUpperCase()}</span>;
}
export function PersonLink({ id, name, avatar, size = 32, hideName = false, hideAvatar = false, className = 'person-link' }: { id: string; name: string; avatar?: string | undefined; size?: number; hideName?: boolean; hideAvatar?: boolean; className?: string }) {
  const body = <>{!hideAvatar && <PersonAvatar name={name} avatar={avatar} size={size} />}{hideName ? <span className="sr-only">{name}</span> : <strong>{name}</strong>}</>;
  return findMerchant(id) ? <Link className={className} to="/merchants/$id" params={{ id }}>{body}</Link> : <Link className={className} to="/members/$id" params={{ id }}>{body}</Link>;
}
