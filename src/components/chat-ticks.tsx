import { Check, CheckCheck } from 'lucide-react';
import { tabBadge, type Tick } from '@/lib/chat-status';

/** One grey tick = sent, two grey ticks = delivered, two lime ticks = read. */
export function MessageTick({ state, zh }: { state: Tick; zh: boolean }) {
  const label = state === 'read' ? (zh ? '已读' : 'Read') : state === 'delivered' ? (zh ? '已送达' : 'Delivered') : (zh ? '已发送' : 'Sent');
  return <span className={`chat-tick ${state}`} role="img" aria-label={label} title={label}>{state === 'sent' ? <Check size={14} /> : <CheckCheck size={14} />}</span>;
}
export function TabBadge({ n, zh }: { n: number; zh: boolean }) {
  const text = tabBadge(n);
  return text ? <span className="tab-badge" aria-label={zh ? `${n} 条未读` : `${n} unread`}>{text}</span> : null;
}
