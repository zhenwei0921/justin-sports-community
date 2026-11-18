export const TITLE_STYLES = ['lime', 'gold', 'blue', 'red', 'purple', 'silver'] as const;
export type TitleStyle = typeof TITLE_STYLES[number];
const ICON: Record<TitleStyle, string> = { lime: '⚡', gold: '★', blue: '◆', red: '🔥', purple: '♛', silver: '✦' };
/** Splits the server's "style|text" title encoding. */
export function parseTitle(raw?: string): { style: TitleStyle; text: string } {
  if (!raw) return { style: 'lime', text: '' };
  const i = raw.indexOf('|'); const s = raw.slice(0, i) as TitleStyle;
  return i > 0 && TITLE_STYLES.includes(s) ? { style: s, text: raw.slice(i + 1) } : { style: 'lime', text: raw };
}
export function TitleBadge({ style, text }: { style: TitleStyle; text: string }) {
  return <span className={`title-badge title-${style}`}>{ICON[style]} {text}</span>;
}
/** Display-only custom community title (e.g. Coach, Captain) set by club admins. */
export function MemberTitle({ title }: { title?: string }) {
  const p = parseTitle(title);
  return p.text ? <TitleBadge {...p} /> : null;
}
