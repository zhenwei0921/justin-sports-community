import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Check, Clock, Lock, MoreHorizontal, Paperclip, Send, Users, X } from 'lucide-react';
import { ChatAttachControls, ChatAttachment, removeChatFile, uploadChatFile } from '@/components/chat-attachments';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { markClubChatRead, loadClubChat, reviewClubMember, saveClubSettings, setClubMemberRole, setClubMemberTitle, sendClubMessage, setClubMembership } from '@/lib/club-chat.functions';
import { useLang } from '@/lib/i18n';
import { ClubForum } from '@/components/club-forum';
import { useAccount } from '@/components/account-provider';
import { PersonLink, PersonAvatar } from '@/components/person-link';
import { QuickProfile } from '@/components/quick-profile';
import { MemberTitle, TitleBadge, TITLE_STYLES, parseTitle, type TitleStyle } from '@/components/member-title';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

export function ClubChat({ clubId, initialTab, focusPost }: { clubId: string; initialTab?: 'forum' | 'manage' | undefined; focusPost?: string | undefined }) {
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const roleLabel = (r: string) => r === 'owner' ? t('Owner', '创建者') : r === 'admin' ? t('Admin', '管理员') : r === 'moderator' ? t('Moderator', '版主') : t('Member', '成员');
  const qc = useQueryClient();
  const { actor: identity, user } = useAccount();
  const load = useServerFn(loadClubChat), send = useServerFn(sendClubMessage), member = useServerFn(setClubMembership), settings = useServerFn(saveClubSettings), review = useServerFn(reviewClubMember), setRole = useServerFn(setClubMemberRole), setTitle = useServerFn(setClubMemberTitle);
  const key = ['club-chat', clubId, identity];
  const chat = useQuery({ queryKey: key, queryFn: () => load({ data: { clubId, identity } }), enabled: !!identity, refetchInterval: 8000 });
  const [text, setText] = useState('');
  const [tab, setTab] = useState<'chat' | 'forum' | 'members' | 'manage'>(initialTab ?? 'chat');
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<{ key: string; name: string; text: string; style: TitleStyle } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const markRead = useServerFn(markClubChatRead);
  const lastId = chat.data?.status === 'approved' && tab === 'chat' ? chat.data.messages[chat.data.messages.length - 1]?.id ?? 'none' : '';
  useEffect(() => {
    if (!lastId || !identity || document.visibilityState !== 'visible') return;
    void markRead({ data: { clubId, identity } }).then(() => qc.invalidateQueries({ queryKey: ['my-clubs'] })).catch(() => undefined);
  }, [lastId, clubId, identity, markRead, qc]);
  async function run(fn: () => Promise<unknown>) { setBusy(true); setError(''); try { await fn(); await Promise.all([qc.invalidateQueries({ queryKey: key }), qc.invalidateQueries({ queryKey: ['my-clubs'] }), qc.invalidateQueries({ queryKey: ['profile-clubs'] })]); } catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); } finally { setBusy(false); } }
  if (chat.isLoading) return <p>{t('Loading…', '加载中…')}</p>;
  if (chat.error) return <p role="alert">{chat.error.message}</p>;
  const d = chat.data;
  if (!d) return null;
  const err = error && <p role="alert" className="text-destructive">{error}</p>;
  if (d.status === 'pending' && !d.manager) return <div className="club-chat"><p><Clock size={15} className="inline" /> {t('Your request is waiting for a club manager to approve it.', '你的入会申请正在等待管理员审核。')}</p><Button variant="outline" disabled={busy} onClick={() => run(() => member({ data: { clubId, identity, join: false } }))}>{t('Cancel request', '取消申请')}</Button>{err}</div>;
  const visitor = !d.status && !d.manager;
  if (visitor && !d.publicBrowse) return <div className="club-chat"><p className="flex items-center gap-2 text-muted-foreground"><Lock size={15} />{t('This community is private — its forum and members are visible to members only.', '这是私密社群，论坛和成员仅成员可见。')}</p><p>{d.joinMode === 'approval' ? t('This club approves new members. Send a request to join.', '此社团需审核入会，请提交申请。') : t('Join this club to read and post in its group chat.', '加入社团即可查看并参与群聊。')}</p><Button disabled={busy} onClick={() => run(() => member({ data: { clubId, identity, join: true } }))}><Users />{d.joinMode === 'approval' ? t('Request to join', '申请加入') : t('Join our club', '加入社团')}</Button>{err}</div>;
  const pending = d.people.filter(p => p.status === 'pending');
  return <div className="club-chat">
    {visitor && <p className="text-sm text-muted-foreground">{t('You are viewing this open community as a guest. Join to chat, post and reply.', '你正以访客身份浏览公开社群，加入后即可聊天、发帖和回复。')}</p>}
    <div className="flex flex-wrap gap-2" role="tablist">
      {(['chat', 'forum', 'members', ...(d.manager ? ['manage'] as const : [])] as const).map(k => <Button key={k} size="sm" role="tab" aria-selected={tab === k} variant={tab === k ? 'default' : 'outline'} onClick={() => setTab(k)}>{k === 'chat' ? t('Group chat', '群聊') : k === 'forum' ? t('Forum', '论坛') : k === 'members' ? `${t('Members', '成员')} (${d.members})` : `${t('Manage', '管理')}${pending.length ? ` · ${pending.length}` : ''}`}</Button>)}
    </div>
    {tab === 'chat' && (d.status === 'approved' ? <>
      <p className="club-chat-meta"><Users size={15} /> {d.members} {t('members', '位成员')} · <button type="button" className="club-chat-leave" disabled={busy} onClick={() => run(() => member({ data: { clubId, identity, join: false } }))}>{t('Leave club', '退出社团')}</button></p>
      <div className="club-chat-list" aria-live="polite">{d.messages.length ? d.messages.map(m => <div key={m.id} className={`chat-row ${m.mine ? 'outgoing' : 'incoming'}`}>{!m.mine && <QuickProfile id={m.key} name={m.name} avatar={m.avatar} size={30} />}<div className={`inbox-message ${m.mine ? 'outgoing' : 'incoming'}`}>{!m.mine && <span className="flex items-center gap-1"><PersonLink id={m.key} name={m.name} className="person-link chat-sender" hideAvatar /><MemberTitle title={m.title} /></span>}{m.attachmentUrl && m.attachmentKind && <ChatAttachment url={m.attachmentUrl} kind={m.attachmentKind} name={m.attachmentName ?? 'file'} />}{!(m.attachmentUrl && m.content === `📎 ${m.attachmentName}`) && <p>{m.content}</p>}<small>{new Date(m.createdAt).toLocaleString()}</small></div>{m.mine && <PersonAvatar name={m.name} avatar={m.avatar} size={30} />}</div>) : <p>{t('No messages yet. Say hello!', '还没有消息，打个招呼吧！')}</p>}</div>
      {recording && <p role="status" className="text-sm text-primary">● {t('Recording… tap stop when done', '录音中…完成后点停止')}</p>}
      {file && <p className="flex items-center gap-2 text-sm"><Paperclip size={14} /><span className="truncate">{file.name}</span><Button type="button" variant="ghost" size="icon" aria-label={t('Remove attachment', '移除附件')} onClick={() => setFile(null)}><X size={14} /></Button></p>}
      <form className="club-chat-form" onSubmit={e => { e.preventDefault(); const c = text.trim(); if ((!c && !file) || recording) return; run(async () => { if (file && !user) throw new Error(t('Please sign in again.', '请重新登录。')); const attachment = file && user ? await uploadChatFile(file, `${user.id}/club-chats/${clubId}`) : undefined; try { await send({ data: { clubId, identity, content: c, attachment } }); } catch (err) { if (attachment) removeChatFile(attachment.path); throw err; } setText(''); setFile(null); }); }}>
        <ChatAttachControls zh={lang === 'zh'} disabled={busy} onFile={setFile} onError={setError} onRecording={setRecording} />
        <input aria-label={t('Message', '消息')} value={text} maxLength={2000} onChange={e => setText(e.target.value)} placeholder={t('Write to the club…', '写给社团…')} />
        <Button type="submit" disabled={busy || recording || (!text.trim() && !file)} aria-label={t('Send', '发送')}><Send /></Button>
      </form>
    </> : <div><p>{t('Join as a member to use the group chat.', '成为成员后即可使用群聊。')}</p><Button disabled={busy} onClick={() => run(() => member({ data: { clubId, identity, join: true } }))}><Users />{t('Join our club', '加入社团')}</Button></div>)}
    {tab === 'forum' && (d.status === 'approved' || d.manager ? <ClubForum clubId={clubId} focusPost={focusPost} manager={d.manager || d.people.some(p => p.key === identity && p.role === 'moderator')} /> : visitor ? <ClubForum clubId={clubId} focusPost={focusPost} manager={false} readOnly /> : <p>{t('Join as a member to use the forum.', '成为成员后即可使用论坛。')}</p>)}
    {tab === 'members' && <ul className="grid gap-2">{d.people.filter(p => p.status === 'approved').map(p => <li key={p.key} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><PersonLink id={p.key} name={p.name} avatar={p.avatar} size={36} /><span className={`rounded-full px-2 py-0.5 text-xs ${p.role === 'member' ? 'bg-muted text-muted-foreground' : 'bg-primary/15 text-primary'}`}>{roleLabel(p.role)}</span><MemberTitle title={p.title} /></span>{d.manager && <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" disabled={busy} aria-label={t(`Edit ${p.name}`, `编辑 ${p.name}`)}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={() => setEdit({ key: p.key, name: p.name, ...parseTitle(p.title) })}>{t('Set custom title', '设置自定义称号')}</DropdownMenuItem>
      {p.key !== identity && p.role !== 'owner' && <>{(['admin', 'moderator', 'member'] as const).filter(r => r !== p.role).map(r => <DropdownMenuItem key={r} onSelect={() => run(() => setRole({ data: { clubId, identity, memberKey: p.key, role: r } }))}>{t(`Set as ${roleLabel(r)}`, `设为${roleLabel(r)}`)}</DropdownMenuItem>)}
      <DropdownMenuItem className="text-destructive" onSelect={() => { if (window.confirm(t(`Remove ${p.name} from the club?`, `确定将 ${p.name} 移出社团？`))) run(() => review({ data: { clubId, identity, memberKey: p.key, approve: false } })); }}>{t('Remove from club', '移出社团')}</DropdownMenuItem></>}
    </DropdownMenuContent></DropdownMenu>}</li>)}{!d.members && <li>{t('No members yet.', '暂无成员。')}</li>}</ul>}
    {tab === 'manage' && d.manager && <div className="grid gap-4">
      <label className="flex items-center justify-between gap-3">{t('Approve new members before they join', '新成员需管理员审核')}<Switch checked={d.joinMode === 'approval'} disabled={busy} onCheckedChange={v => run(() => settings({ data: { clubId, identity, joinMode: v ? 'approval' : 'open', membersPublic: d.membersPublic, publicBrowse: d.publicBrowse } }))} /></label>
      <label className="flex items-center justify-between gap-3"><span>{t('Open community: non-members can browse the forum and member list', '公开社群：非成员可浏览论坛和成员列表')}<small className="block text-muted-foreground">{t('Group chat always stays members-only.', '群聊始终仅限成员。')}</small></span><Switch checked={d.publicBrowse} disabled={busy} onCheckedChange={v => run(() => settings({ data: { clubId, identity, joinMode: d.joinMode, membersPublic: d.membersPublic, publicBrowse: v } }))} /></label>
      <div><h3 className="font-display text-xl">{t('Waiting for approval', '待审核')}</h3>{pending.length ? <ul className="grid gap-2 mt-2">{pending.map(p => <li key={p.key} className="flex items-center justify-between gap-2"><PersonLink id={p.key} name={p.name} avatar={p.avatar} size={32} /><span className="flex gap-1"><Button size="sm" disabled={busy} onClick={() => run(() => review({ data: { clubId, identity, memberKey: p.key, approve: true } }))}><Check />{t('Approve', '通过')}</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => review({ data: { clubId, identity, memberKey: p.key, approve: false } }))}><X />{t('Decline', '拒绝')}</Button></span></li>)}</ul> : <p className="text-muted-foreground">{t('No requests right now.', '暂无申请。')}</p>}</div>
    </div>}
    <Dialog open={!!edit} onOpenChange={o => !o && setEdit(null)}><DialogContent>
      <DialogHeader><DialogTitle>{t(`Custom title for ${edit?.name}`, `为 ${edit?.name} 设置称号`)}</DialogTitle></DialogHeader>
      {edit && <div className="grid gap-3">
        <input className="rounded-md border bg-background px-3 py-2" aria-label={t('Title', '称号')} maxLength={24} value={edit.text} placeholder={t('e.g. Coach, Captain, VIP', '例如：教练、队长、VIP')} onChange={e => setEdit({ ...edit, text: e.target.value })} />
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('Badge style', '徽章样式')}>{TITLE_STYLES.map(st => <button key={st} type="button" role="radio" aria-checked={edit.style === st} className={`rounded-full p-0.5 ${edit.style === st ? 'ring-2 ring-primary' : ''}`} onClick={() => setEdit({ ...edit, style: st })}><TitleBadge style={st} text={edit.text.trim() || t('Title', '称号')} /></button>)}</div>
        <p className="text-xs text-muted-foreground">{t('Leave empty to clear the title.', '留空即清除称号。')}</p>
      </div>}
      <DialogFooter><Button variant="outline" onClick={() => setEdit(null)}>{t('Cancel', '取消')}</Button><Button disabled={busy} onClick={() => { if (!edit) return; const e = edit; setEdit(null); run(() => setTitle({ data: { clubId, identity, memberKey: e.key, title: e.text.trim().slice(0, 24), style: e.style } })); }}>{t('Save', '保存')}</Button></DialogFooter>
    </DialogContent></Dialog>
    {err}
  </div>;
}
