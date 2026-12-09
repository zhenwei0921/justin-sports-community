import { useEffect, useState } from 'react';

/** The current time, refreshed every minute. Returns 0 on the server and first render so pages hydrate identically. */
export function useNow(): number {
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const id = window.setInterval(() => setNow(Date.now()), 60_000); return () => window.clearInterval(id); }, []);
  return now;
}
