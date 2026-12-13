import { sports, sportName } from '@/lib/catalog';
import { autoTone } from '@/lib/post-backgrounds';

/** Cover for an event without its own photo: the sport's real-life photo (or a colour wash) behind the event title, always the same shape as a photo. */
export function EventAutoCover({ title, sport, label, hero = false }: { title: string; sport: string; label?: string | undefined; hero?: boolean }) {
  const image = sports.find(s => s.id === sport)?.image;
  const style = image ? { backgroundImage: `linear-gradient(160deg, oklch(0.12 0.02 140 / 55%), oklch(0.12 0.02 140 / 88%)), url(${image})` } : undefined;
  return <div className={`${hero ? '' : 'program-photo '}event-auto-cover`} data-tone={autoTone(sport)} style={style} role="img" aria-label={title}>
    <span>{label ?? sportName(sport)}</span><strong>{title}</strong>
  </div>;
}
