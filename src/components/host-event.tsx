import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EventComposer } from '@/components/event-composer';
import { usePhaseTwoText, type useArenaEvents } from '@/lib/phase-two';
import { useAccount } from '@/components/account-provider';

/** "Host an event": opens the full-page event form; its back arrow returns to the page the member came from. */
export function HostEvent({ onSave, open: controlledOpen, onOpenChange, hideTrigger = false }: { onSave: ReturnType<typeof useArenaEvents>['addDraft']; open?: boolean; onOpenChange?: (open: boolean) => void; hideTrigger?: boolean }) {
  const { requireAccount } = useAccount();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => { if (controlledOpen === undefined) setInternalOpen(next); onOpenChange?.(next); };
  const t = usePhaseTwoText();
  return <>{!hideTrigger && <Button variant="sport" onClick={() => { if (requireAccount()) setOpen(true); }}><CalendarPlus />{t('Host an event')}</Button>}
    {open && <EventComposer mode="arena" onSubmit={event => onSave(event)} onClose={() => setOpen(false)} />}</>;
}
