import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { CheckCircle2, ClipboardList, Headset, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAccount } from '@/components/account-provider';
import { openChat } from '@/lib/inbox.functions';
import { submitTeamEnquiry } from '@/lib/lin-yu-ai.functions';
import { INTENT_TYPES, buildIntentText, intentSchema, intentTypeLabel, type IntentType } from '@/lib/lin-yu-ai';

/** Two action cards under Lin Yu's chat: talk to the management team directly, or submit a structured partnership intent. */
export function LinYuActionCards({ zh, highlight = false }: { zh: boolean; highlight?: boolean }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const { user, requireAccount } = useAccount();
  const navigate = useNavigate();
  const start = useServerFn(openChat);
  const enquire = useServerFn(submitTeamEnquiry);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [open, setOpen] = useState(false); const [thread, setThread] = useState('');
  const [type, setType] = useState<IntentType>('event'); const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [message, setMessage] = useState('');
  const toThread = (id: string) => { setOpen(false); void navigate({ to: '/inbox', search: { tab: 'messages', thread: id } }); };
  async function contact() {
    if (!requireAccount() || !user || busy) return;
    setBusy(true); setError('');
    try { const r = await start({ data: { identity: user.id, recipient: 'justin-sports' } }); toThread(r.id); }
    catch (e) { setError(e instanceof Error ? e.message : t('Chat unavailable.', '无法开启聊天。')); }
    finally { setBusy(false); }
  }
  async function submit() {
    const parsed = intentSchema.safeParse({ type, name, phone, message });
    if (!parsed.success) { setError(t('Please fill in your name, a valid phone number and a short description.', '请填写联系人、有效的电话和简短说明。')); return; }
    setBusy(true); setError('');
    try { const r = await enquire({ data: { text: buildIntentText(parsed.data) } }); setThread(r.threadId); setMessage(''); }
    catch (e) { setError(e instanceof Error ? e.message : t('Your enquiry could not be sent.', '意向提交失败，请重试。')); }
    finally { setBusy(false); }
  }
  return <div className="lin-yu-cards" aria-label={t('Contact the team', '联系团队')}>
    <button type="button" className={`lin-yu-card${highlight ? ' is-suggested' : ''}`} disabled={busy} onClick={() => void contact()}>
      <Headset size={20} aria-hidden /><span><strong>{t('Contact management', '联系管理层')}</strong><small>{t('Chat directly with the JustIn Sports team', '直接与 JustIn Sports 团队私聊')}</small></span>
    </button>
    <button type="button" className={`lin-yu-card${highlight ? ' is-suggested' : ''}`} onClick={() => { if (requireAccount()) { setThread(''); setError(''); setOpen(true); } }}>
      <ClipboardList size={20} aria-hidden /><span><strong>{t('Submit an intent', '提交意向')}</strong><small>{t('Event, sponsorship or venue partnership', '赛事、赞助或场馆合作')}</small></span>
    </button>
    {error && !open && <p role="alert" className="lin-yu-cards-error">{error}</p>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="phase-dialog">
        <DialogTitle>{t('Partnership intent', '合作意向')}</DialogTitle>
        <DialogDescription>{t('The JustIn Sports management team will see this in its enquiries and reply in your inbox.', '管理团队会在咨询列表中看到，并通过站内私信回复你。')}</DialogDescription>
        {thread ? <div className="grid gap-3 text-center"><CheckCircle2 className="mx-auto text-primary" size={36} /><p>{t('Sent. We will get back to you soon.', '已提交，我们会尽快回复你。')}</p><Button variant="sport" onClick={() => toThread(thread)}>{t('Open the conversation', '查看对话')}</Button></div> : <div className="grid gap-3">
          <div role="radiogroup" aria-label={t('Intent type', '意向类型')} className="flex flex-wrap gap-2">{INTENT_TYPES.map(v => <Button key={v} type="button" size="sm" role="radio" aria-checked={type === v} variant={type === v ? 'default' : 'outline'} onClick={() => setType(v)}>{intentTypeLabel[v][zh ? 1 : 0]}</Button>)}</div>
          <Input aria-label={t('Contact name', '联系人')} placeholder={t('Contact name', '联系人')} value={name} maxLength={80} onChange={e => setName(e.target.value)} />
          <Input aria-label={t('Phone', '电话')} placeholder={t('Phone, e.g. +60 12-345 6789', '电话，如 +60 12-345 6789')} inputMode="tel" value={phone} maxLength={30} onChange={e => setPhone(e.target.value)} />
          <Textarea aria-label={t('Details', '合作简述')} placeholder={t('Tell us what you have in mind', '简单说明你的合作想法')} rows={4} value={message} maxLength={1200} onChange={e => setMessage(e.target.value)} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button variant="sport" disabled={busy} onClick={() => void submit()}>{busy && <Loader2 className="animate-spin" />}{t('Submit', '提交')}</Button>
        </div>}
      </DialogContent>
    </Dialog>
  </div>;
}
