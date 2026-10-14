import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { clubs, academyPrograms, type ClubId } from '@/lib/clubs';
import { registrationSchema } from '@/lib/registration';
import { submitRegistration } from '@/lib/registration.functions';
import { useLang } from '@/lib/i18n';
import { Link } from '@tanstack/react-router';
import { saveMe } from '@/lib/members';

export function JoinButton({ sport, className }: { sport?: ClubId; className?: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useLang();
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="sport" className={className}>{t('Join us now')}<ArrowUpRight /></Button></DialogTrigger><DialogContent className="join-dialog"><RegistrationForm key={String(open)} initialSport={sport} /></DialogContent></Dialog>;
}

function RegistrationForm({ initialSport }: { initialSport?: ClubId | undefined }) {
  const { t } = useLang();
  const [sport, setSport] = useState<ClubId>(initialSport ?? 'running');
  const [programme, setProgramme] = useState('Basic');
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const submit = useServerFn(submitRegistration);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const parsed = registrationSchema.safeParse({ name: form.get('name'), email: form.get('email'), phone: form.get('phone'), sport, programme: sport === 'taekwondo' ? programme : undefined, participant_age: sport === 'taekwondo' ? Number(form.get('participant_age')) : undefined, notes: form.get('notes'), consent, website: form.get('website') });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? t('Please check your details.')); return; }
    setError(''); setPending(true);
    try {
      const result = await submit({ data: parsed.data });
      if (result.success) { saveMe({ name: parsed.data.name, sport }); setSuccess(true); } else setError(result.message);
    } catch { setError(t('Your registration could not be saved. Please try again.')); }
    finally { setPending(false); }
  }
  if (success) return <div className="join-success"><CheckCircle2 className="text-primary" size={44} /><DialogTitle>{t('YOU’RE ON THE LIST.')}</DialogTitle><DialogDescription>{t('Your interest has been registered with JustIn Sports.')}</DialogDescription><Button variant="sport" asChild><Link to="/members/$id" params={{ id: 'me' }}>{t('Go to my member page')}<ArrowUpRight /></Link></Button><Button variant="sportOutline" asChild><Link to="/community" hash="feed">{t('See the member feed')}</Link></Button></div>;
  return <><p className="section-label">JustIn Sports</p><DialogTitle className="font-display text-4xl">{t('JOIN THE COMMUNITY.')}</DialogTitle><DialogDescription>{t('Find your people. Start your next chapter.')}</DialogDescription><form onSubmit={onSubmit} className="join-fields"><label>{t('Sport')}<Select value={sport} onValueChange={value => setSport(value as ClubId)}><SelectTrigger aria-label={t('Sport')}><SelectValue /></SelectTrigger><SelectContent>{clubs.map(club => <SelectItem value={club.id} key={club.id}>{t(club.fullName)}</SelectItem>)}</SelectContent></Select></label><label>{sport === 'taekwondo' ? t('Parent / guardian name') : t('Full name')}<Input name="name" autoComplete="name" required maxLength={100} /></label><div className="join-row"><label>{t('Email')}<Input name="email" type="email" autoComplete="email" required maxLength={255} /></label><label>{t('Phone / WhatsApp')}<Input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /></label></div>{sport === 'taekwondo' && <div className="join-row"><label>{t('Participant age')}<Input name="participant_age" type="number" min={5} max={18} required /></label><label>{t('Programme')}<Select value={programme} onValueChange={setProgramme}><SelectTrigger aria-label={t('Programme')}><SelectValue /></SelectTrigger><SelectContent>{academyPrograms.map(name => <SelectItem key={name} value={name}>{t(name)}</SelectItem>)}</SelectContent></Select></label></div>}<label>{t('Notes')} <span className="text-muted-foreground">{t('(optional)')}</span><Textarea name="notes" maxLength={1000} rows={2} /></label><label className="sr-only" aria-hidden="true">Website<Input name="website" tabIndex={-1} autoComplete="off" /></label><label className="join-consent"><Checkbox checked={consent} onCheckedChange={value => setConsent(value === true)} />{t('I agree to be contacted by JustIn Sports about my registration.')}</label>{error && <p role="alert" className="text-destructive text-sm">{error}</p>}<Button variant="sport" type="submit" disabled={pending}>{pending ? <><Loader2 className="animate-spin" />{t('Submitting…')}</> : <>{t('Send registration')}<ArrowUpRight /></>}</Button></form></>;
}
