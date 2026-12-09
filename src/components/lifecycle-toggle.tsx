import type { Lifecycle } from '@/lib/club-schedule';

/** Ongoing / Past switch used by every event list on the site. */
export function LifecycleToggle({ value, onChange, zh }: { value: Lifecycle; onChange: (next: Lifecycle) => void; zh: boolean }) {
  const items: [Lifecycle, string][] = [['ongoing', zh ? '进行中' : 'Ongoing'], ['past', zh ? '往期' : 'Past']];
  return <div className="lifecycle-toggle" role="tablist" aria-label={zh ? '活动状态' : 'Event status'}>
    {items.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={value === id} className={value === id ? 'is-active' : ''} onClick={() => onChange(id)}>{label}</button>)}
  </div>;
}
