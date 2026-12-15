/** WhatsApp-style status of a message this member sent in a direct chat. */
export type Tick = 'sent' | 'delivered' | 'read';
export const messageTick = (m: { read_at: string | null; delivered_at: string | null }): Tick => m.read_at ? 'read' : m.delivered_at ? 'delivered' : 'sent';
/** Other group members whose read marker is at or after the message; the sender's own identities never count. */
export function readBy<T extends { you: boolean; lastReadAt: string }>(createdAt: string, members: T[]): T[] {
  const at = Date.parse(createdAt);
  return members.filter(m => !m.you && Date.parse(m.lastReadAt) >= at);
}
/** Text of an unread badge: nothing at zero, capped at 99+. */
export const tabBadge = (n: number) => n > 99 ? '99+' : n > 0 ? String(n) : '';
