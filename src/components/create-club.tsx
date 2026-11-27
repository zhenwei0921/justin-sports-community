import { useState } from 'react';
import { Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useAccount } from './account-provider';
import { useLang } from '@/lib/i18n';
import { ClubProfileForm } from './club-profile-form';
export function CreateClub({ open: controlledOpen, onOpenChange, hideTrigger = false }: { open?: boolean; onOpenChange?: (open: boolean) => void; hideTrigger?: boolean } = {}) {
  const { requireAccount } = useAccount(); const zh = useLang().lang === 'zh'; const [internalOpen, setInternalOpen] = useState(false); const open = controlledOpen ?? internalOpen;
  const setOpen = (v: boolean) => { if (controlledOpen === undefined) setInternalOpen(v); onOpenChange?.(v); };
  return <>{!hideTrigger && <Button variant="sportOutline" onClick={() => { if (requireAccount()) setOpen(true); }}><Users />{zh ? '创建社团' : 'Create a club'}</Button>}<Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog"><DialogTitle>{zh ? '创建社团' : 'Create a club'}</DialogTitle>{open && <ClubProfileForm onDone={() => setOpen(false)} />}</DialogContent></Dialog></>;
}
