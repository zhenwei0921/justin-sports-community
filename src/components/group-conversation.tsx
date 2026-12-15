import { ChatMessageContent } from '@/components/club-share-card';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, CalendarDays, Loader2, Lock, Paperclip, Send, Settings, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { PersonLink, PersonAvatar } from '@/components/person-link';
import { QuickProfile } from '@/components/quick-profile';
import { ChatAttachControls, ChatAttachment, chatMediaList, removeChatFile, uploadChatFile } from '@/components/chat-attachments';
import { OutboxBubbles, useOutbox } from '@/components/chat-outbox';
import { useAccount } from '@/components/account-provider';
import { GroupSettingsDialog } from '@/components/group-settings-dialog';
import { MessageTick } from '@/components/chat-ticks';
import { readBy } from '@/lib/chat-status';
import { leaveGroup, loadGroupMessages, markGroupRead, sendGroupMessage } from '@/lib/group-chat.functions';

export function GroupConversation({ groupId, identity, zh, onBack }: { groupId: string; identity: string; zh: boolean; onBack: () => void }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const { user } = useAccount(); const cache = useQueryClient();
  const load = useServerFn(loadGroupMessages); const send = useServerFn(sendGroupMessage); const read = useServerFn(markGroupRead); const leave = useServerFn(leaveGroup);
  const q = useQuery({ queryKey: ['group', identity, groupId], queryFn: () => load({ data: { identity, groupId } }), refetchInterval: 5000 });
  const [text, setText] = useState(''); const [file, setFile] = useState<File | null>(null); const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [settings, setSettings] = useState(false); const [as, setAs] = useState(''); const [readers, setReaders] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const lastId = q.data?.messages[q.data.messages.length - 1]?.id ?? '';
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [lastId]);
  useEffect(() => {
    if (!q.isSuccess || document.visibilityState !== 'visible') return;
    void read({ data: { identity, groupId } }).then(() => Promise.all([cache.invalidateQueries({ queryKey: ['groups', identity] }), cache.invalidateQueries({ queryKey: ['inbox-unread'] })])).catch(() => undefined);
  }, [lastId, q.isSuccess, identity, groupId, read, cache]);
  async function deliver({ text, file }: { text: string; file: File | null }) {
    let uploaded = '';
    try {
      let attachment;
      if (file) { if (!user) throw new Error(t('Please sign in again.', '请重新登录。')); attachment = await uploadChatFile(file, `${user.id}/group-chats/${groupId}`); uploaded = attachment.path; }
      await send({ data: { identity, groupId, text, attachment, ...(as ? { as } : {}) } }); uploaded = '';
      await Promise.all([cache.invalidateQueries({ queryKey: ['group', identity, groupId] }), cache.invalidateQueries({ queryKey: ['groups', identity] })]);
    } finally { if (uploaded) removeChatFile(uploaded); }
  }
  const outbox = useOutbox(`${identity}:${groupId}`, deliver);
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [outbox.items.length]);
  // Shown in the conversation at once; a failed message keeps a red "!" and resends with one tap.
  function submit(e: FormEvent) {
    e.preventDefault(); if (recording || (!text.trim() && !file)) return;
    outbox.send(text, file); setText(''); setFile(null); setError('');
  }
  async function exit() {
    if (!window.confirm(t('Leave this group? You will stop receiving its messages.', '确定退出此群组？你将不再收到群消息。'))) return;
    setBusy(true);
    try { await leave({ data: { identity, groupId } }); await cache.invalidateQueries({ queryKey: ['groups', identity] }); onBack(); }
    catch (err) { setError(err instanceof Error ? err.message : t('Please try again.', '请重试。')); setBusy(false); }
  }
  const media = chatMediaList((q.data?.messages ?? []).map(m => ({ url: m.attachmentUrl, kind: m.attachmentKind, name: m.attachmentName })));
  if (q.isPending) return <div className="flex flex-1 items-center justify-center"><Loader2 className="animate-spin" /></div>;
  if (q.error) return <div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground"><p>{t('This group is unavailable.', '此群组无法访问。')}</p><Button variant="outline" onClick={onBack}>{t('Back to conversations', '返回会话')}</Button></div>;
  const g = q.data;
  return <>
    <div className="flex items-center gap-3 border-b border-border p-4">
      <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('Back to conversations', '返回会话')} onClick={onBack}><ArrowLeft size={18} /></Button>
      {g.avatar ? <img src={g.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted"><Users size={18} className="text-primary" /></span>}
      <button type="button" className="min-w-0 flex-1 text-left" disabled={!!g.eventId} onClick={() => setSettings(true)}>
        <span className="block truncate font-semibold">{g.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{g.members.map(m => m.you ? t('You', '你') : m.name).join(', ')}</span>
      </button>
      {g.eventId ? <Button asChild variant="ghost" size="icon" aria-label={t('Open event', '查看活动')}><Link to="/events/$id" params={{ id: g.eventId }}><CalendarDays size={18} /></Link></Button>
        : <Button variant="ghost" size="icon" aria-label={t('Group settings', '群组设置')} onClick={() => setSettings(true)}><Settings size={18} /></Button>}
    </div>
    {settings && <GroupSettingsDialog open={settings} onOpenChange={setSettings} groupId={groupId} identity={identity} zh={zh} group={g} onLeave={() => void exit()} />}
    <div className="inbox-messages" role="log" aria-label={t('Group messages', '群聊消息')}>
      {g.messages.length ? g.messages.map((m, i) => { const first = g.messages[i - 1]?.key !== m.key; return <div key={m.id} className={`chat-row ${m.mine ? 'outgoing' : 'incoming'}`}>
        {!m.mine && (first ? <QuickProfile id={m.key} name={m.name} avatar={m.avatar} size={30} /> : <span className="w-[30px] shrink-0" />)}
        <div className={`inbox-message ${m.mine ? 'outgoing' : 'incoming'}`}>
          {!m.mine && first && <PersonLink id={m.key} name={m.name} hideAvatar />}
          {m.attachmentUrl && m.attachmentKind && <ChatAttachment url={m.attachmentUrl} kind={m.attachmentKind} name={m.attachmentName ?? 'file'} gallery={media} />}
          {!(m.attachmentUrl && m.content === `📎 ${m.attachmentName}`) && <ChatMessageContent text={m.content} />}
          <time className="mt-1 block text-right text-xs opacity-70">{new Date(m.createdAt).toLocaleTimeString(zh ? 'zh-CN' : 'en-MY', { hour: '2-digit', minute: '2-digit' })}</time>
          {m.mine && (() => { const by = readBy(m.createdAt, g.members); return <><button type="button" className="chat-readby" disabled={!by.length} aria-expanded={readers === m.id} onClick={() => setReaders(readers === m.id ? '' : m.id)}><MessageTick state={by.length ? 'read' : 'delivered'} zh={zh} />{by.length ? t(`Read by ${by.length}`, `${by.length} 人已读`) : t('Delivered', '已送达')}</button>{readers === m.id && by.length > 0 && <p className="chat-readby-list">{by.map(b => b.name).join(' · ')}</p>}</>; })()}
        </div></div>; }) : <div className="flex flex-col items-center gap-3 py-10 text-center text-sm text-muted-foreground"><div className="flex -space-x-2">{g.members.slice(0, 5).map(m => <PersonAvatar key={m.key} name={m.name} avatar={m.avatar} size={32} />)}</div><p>{t('Group created. Say hello!', '群组已创建，打个招呼吧！')}</p></div>}
      <OutboxBubbles outbox={outbox} />
      <div ref={bottom} />
    </div>
    {g.readOnly ? <p role="status" className="flex items-center justify-center gap-2 border-t border-border p-4 text-sm text-muted-foreground"><Lock size={14} />{t('This event has ended. The group is archived and read-only.', '活动已结束，群聊已归档，仅可查看历史消息。')}</p> : <form onSubmit={submit} className="border-t border-border p-4">
      {error && <p role="alert" className="mb-2 text-sm text-destructive">{error}</p>}
      {g.sendAs.length > 1 && <label className="mb-2 flex items-center gap-2 text-xs text-muted-foreground"><span className="shrink-0">{t('Send as', '发送身份')}</span><select aria-label={t('Send as', '发送身份')} className="min-w-0 flex-1 rounded-md border border-input bg-background p-1.5 text-sm text-foreground" value={as || g.own} onChange={e => setAs(e.target.value)}>{g.sendAs.map(o => <option key={o.key} value={o.key}>{o.name}</option>)}</select></label>}
      {recording && <p role="status" className="mb-2 text-sm text-primary">● {t('Recording… tap stop when done', '录音中…完成后点停止')}</p>}
      {file && <div className="mb-2 flex items-center gap-2 text-sm"><Paperclip size={14} /><span className="truncate">{file.name}</span><Button type="button" variant="ghost" size="icon" aria-label={t('Remove attachment', '移除附件')} onClick={() => setFile(null)}><X size={14} /></Button></div>}
      <div className="flex items-end gap-3">
        <ChatAttachControls zh={zh} disabled={busy} onFile={setFile} onError={setError} onRecording={setRecording} />
        <Textarea aria-label={t('Message', '消息')} value={text} onChange={e => setText(e.target.value)} maxLength={2000} rows={2} placeholder={t('Message…', '消息…')} disabled={busy} className="min-w-0 resize-none" />
        <Button variant="sport" size="icon" type="submit" aria-label={t('Send message', '发送消息')} disabled={busy || recording || (!text.trim() && !file)}>{busy ? <Loader2 className="animate-spin" /> : <Send size={18} />}</Button>
      </div>
    </form>}
  </>;
}
