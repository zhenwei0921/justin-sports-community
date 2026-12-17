/** Where an Inbox notification opens. Browser-safe so the routing rule is testable. */
export type NoticeTarget =
  | { to: '/members/$id'; id: string }
  | { to: '/posts/$id'; id: string }
  | { to: '/merchants/$id'; id: string }
  | { to: '/communities/$id'; id: string; tab?: 'forum' | 'manage'; post?: string }
  | { to: '/events/$id'; id: string; ticket?: true }
  | { to: '/inbox'; tab: 'enquiries' }
  | { to: '/store/'; section: 'orders'; id: string };

/** Announcement targets are stored as "clubId|postId"; every other club notice stores the club id. */
export function noticeClubId(kind: string, target: string) {
  return kind === 'announcement' ? target.split('|')[0] ?? target : target;
}

export function noticeTarget(kind: string, target: string, actor: string): NoticeTarget {
  if (kind === 'store_order') return { to: '/store/', section: 'orders', id: target };
  if (kind === 'follow') return { to: '/members/$id', id: actor };
  if (kind === 'event_ticket' || kind === 'event_promoted') return { to: '/events/$id', id: target, ticket: true };
  if (kind === 'event_signup') return { to: '/events/$id', id: target };
  if (kind === 'enquiry') return { to: '/inbox', tab: 'enquiries' };
  if (kind === 'announcement') { const [club = target, post] = target.split('|'); return post ? { to: '/communities/$id', id: club, tab: 'forum', post } : { to: '/communities/$id', id: club, tab: 'forum' }; }
  if (kind === 'forum' || kind === 'forum_like' || kind === 'forum_reply') return { to: '/communities/$id', id: target, tab: 'forum' };
  if (kind === 'join_request') return { to: '/communities/$id', id: target, tab: 'manage' };
  if (kind === 'join' || kind === 'join_approved') return { to: '/communities/$id', id: target };
  if (kind === 'join_declined') return { to: '/merchants/$id', id: target };
  return { to: '/posts/$id', id: target };
}
