import { useRouterState } from '@tanstack/react-router';
import { ArrowLeft, X } from 'lucide-react';
import { useGoBack } from '@/hooks/use-go-back';
import { useLang } from '@/lib/i18n';

// Top-level destinations reached from the menu have nothing to go back to. Reels and event pages draw their own button.
const TOP_LEVEL = new Set(['/', '/community', '/arena', '/sports', '/store', '/auth', '/reset-password', '/about', '/taekwondo', '/badminton', '/cycling', '/running', '/fitness', '/inbox', '/my-profile']);
const OWN_BUTTON = ['/videos/', '/events/'];

/** One back button at the top left of every inner page, going to the page the person came from. Post pages show an X instead. */
export function RouteBack() {
  const path = useRouterState({ select: s => s.location.pathname }).replace(/\/+$/, '') || '/';
  const goBack = useGoBack();
  const { lang } = useLang();
  if (TOP_LEVEL.has(path) || OWN_BUTTON.some(p => path.startsWith(p))) return null;
  const close = path.startsWith('/posts/');
  const label = close ? (lang === 'zh' ? '关闭' : 'Close') : (lang === 'zh' ? '返回' : 'Back');
  return <div className="route-back"><button type="button" aria-label={label} onClick={goBack}>{close ? <X size={20} /> : <ArrowLeft size={20} />}</button></div>;
}
