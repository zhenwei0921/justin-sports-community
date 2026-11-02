import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { arenaEvents } from '@/lib/catalog';
import { recommendActivities } from '@/lib/recommendations.functions';
import type { Recommendation } from '@/lib/recommendations';

export function ActivityRecommendations({ zh }: { zh: boolean }) {
  const run = useServerFn(recommendActivities);
  const [picks, setPicks] = useState<Recommendation[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = (en: string, ch: string) => (zh ? ch : en);
  async function go() {
    setBusy(true); setError('');
    try { setPicks((await run()).picks); } catch { setError(t('Could not load recommendations. Please try again.', '无法载入推荐，请重试。')); } finally { setBusy(false); }
  }
  return (
    <section className="phase-form mt-10" aria-label={t('Recommended for you', '为你推荐')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl uppercase">{t('Recommended for you', '为你推荐')}</h2>
        <Button variant="sport" type="button" onClick={go} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles size={16} />}{t('Get AI picks', '获取 AI 推荐')}</Button>
      </div>
      <p className="text-sm text-muted-foreground">{t('Based on your saved sports, skill levels, location and weekly availability.', '根据已保存的运动兴趣、水平、地点和每周时间。')}</p>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {picks && <ul className="grid gap-3 sm:grid-cols-2">{picks.map(p => { const e = arenaEvents.find(x => x.id === p.eventId); if (!e) return null; return (
        <li key={p.eventId} className="rounded-lg border border-border p-4">
          <p className="text-xs uppercase text-primary">{e.sport} · {e.region}</p>
          <p className="font-semibold">{e.title}</p>
          <p className="text-sm text-muted-foreground">{e.date} · {e.place}</p>
          <p className="text-sm mt-2">{p.reason}</p>
          {e.merchantId && <Link to="/merchants/$id" params={{ id: e.merchantId }} className="text-sm text-primary underline mt-2 inline-block">{t('View host', '查看主办方')}</Link>}
        </li>); })}</ul>}
    </section>
  );
}
