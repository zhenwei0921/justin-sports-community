import { useRouter } from '@tanstack/react-router';

/** Back goes to the page the person was just on; with no history (a shared link opened fresh) it falls back to Community. */
export function useGoBack(fallback: '/community' = '/community') {
  const router = useRouter();
  return () => { if (window.history.length > 1) router.history.back(); else void router.navigate({ to: fallback }); };
}
