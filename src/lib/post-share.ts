const PREFIX = 'JustIn Post · ';
/** The text stored in a chat message when a post is shared. Only the id travels; the card is built from the live post. */
export function postShareText(postId: string) { return `${PREFIX}${JSON.stringify({ postId })}`; }
export function sharedPostId(text: string): string | null {
  if (!text.startsWith(PREFIX)) return null;
  try { const v: unknown = JSON.parse(text.slice(PREFIX.length)); const id = typeof v === 'object' && v !== null ? (v as { postId?: unknown }).postId : undefined; return typeof id === 'string' && id.length > 0 && id.length <= 100 ? id : null; } catch { return null; }
}
/** Move one item to a new place in a list (drag-and-drop reorder). Out-of-range moves return the list unchanged. */
export function reorder<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list];
  const next = [...list]; const [item] = next.splice(from, 1); next.splice(to, 0, item as T); return next;
}
