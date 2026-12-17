import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { arenaEvents, merchants, type ArenaEvent } from '@/lib/catalog';
import { recommendActivities } from '@/lib/recommendations.functions';
import type { PlacePick, Recommendation, RecommendationTab } from '@/lib/recommendations';

const tabNames: Record<RecommendationTab, [string, string]> = {
  sport: ['activities', '活动'], activity: ['activities', '活动'], tournament: ['tournaments', '比赛'], class: ['classes', '课程'], programme: ['programmes', '项目'],
  club: ['clubs', '俱乐部'], academy: ['academies', '学院'], venue: ['venues', '场地'],
};

export function ActivityRecommendations({ zh, tab = 'activity' }: { zh: boolean; tab?: RecommendationTab }) {
  const run = useServerFn(recommendActivities);
  const [picks, setPicks] = useState<Recommendation[] | null>(null);
  const [places, setPlaces] = useState<PlacePick[]>([]);
  const [events, setEvents] = useState<Record<string, ArenaEvent>>({});
  useEffect(() => { setPicks(null); setPlaces([]); setError(''); }, [tab]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const t = (en: string, ch: string) => (zh ? ch : en);
  async function go() {
    setBusy(true); setError('');
    try { const res = await run({ data: { tab } }); setPicks(res.picks); setPlaces(res.places); setEvents(res.events); } catch { setError(t('Could not load recommendations. Please try again.', '无法载入推荐，请重试。')); } finally { setBusy(false); }
  }
  return (
    <section className="phase-form mt-10" aria-label={t('Recommended for you', '为你推荐')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl uppercase">{t('Recommended for you', '为你推荐')} · {zh ? tabNames[tab][1] : tabNames[tab][0]}</h2>
        <Button variant="sport" type="button" onClick={go} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles size={16} />}{t('Get AI picks', '获取 AI 推荐')}</Button>
      </div>
      <p className="text-sm text-muted-foreground">{t('Based on your saved sports, skill levels, location and weekly availability.', '根据已保存的运动兴趣、水平、地点和每周时间。')}</p>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {picks && !picks.length && !places.length && <p className="text-sm text-muted-foreground">{t('Nothing to recommend here yet.', '这里暂时没有可推荐的内容。')}</p>}
      {places.length > 0 && <ul className="grid gap-3 sm:grid-cols-2">{places.map(p => { const m = merchants.find(x => x.id === p.merchantId); if (!m) return null; return (
        <li key={m.id} className="rounded-lg border border-border p-4">
          <p className="text-xs uppercase text-primary">{m.sport} · {m.region}</p>
          <p className="font-semibold">{m.name}</p>
          <p className="text-sm text-muted-foreground">{m.address}</p>
          <p className="text-sm mt-2">{p.reason}</p>
          <Link to="/merchants/$id" params={{ id: m.id }} className="text-sm text-primary underline mt-2 inline-block">{t('View page', '查看详情')}</Link>
        </li>); })}</ul>}
      {picks && <ul className="grid gap-3 sm:grid-cols-2">{picks.map(p => { const e = events[p.eventId] ?? arenaEvents.find(x => x.id === p.eventId); if (!e) return null; return (
        <li key={p.eventId} className="rounded-lg border border-border p-4">
          <p className="text-xs uppercase text-primary">{e.sport} · {e.region}</p>
          <p className="font-semibold">{e.title}</p>
          <p className="text-sm text-muted-foreground">{e.date} · {e.place}</p>
          <p className="text-sm mt-2">{p.reason}</p>
          <Link to="/events/$id" params={{ id: e.id }} className="text-sm text-primary underline mt-2 mr-4 inline-block">{t('View event', '查看活动')}</Link>
          {e.merchantId && <Link to="/merchants/$id" params={{ id: e.merchantId }} className="text-sm text-primary underline mt-2 inline-block">{t('View host', '查看主办方')}</Link>}
        </li>); })}</ul>}
    </section>
  );
}
