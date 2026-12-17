import { ClubLevelBadge, ClubSharePill, ChatMessageContent, VoltToast } from '@/components/club-share-card';
import { useIsMobile } from '@/hooks/use-mobile';
import { clubLevels, clubLevelSchema, clubShareText, levelLabels } from '@/lib/club-presentation';
import { getClubLevel, saveClubLevel } from '@/lib/club-presentation.functions';
import { Fragment, useEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Hash, Pencil, Plus, Trash2, Bell, BellOff, Check, Clock, Copy, Globe, LayoutGrid, List, Lock, MessageCircle, MoreHorizontal, Paperclip, Search, Send, Settings, Share2, Users, X } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { ClubEvents, ClubLibrary } from '@/components/club-extras';
import { ChatAttachControls, ChatAttachment, chatMediaList, removeChatFile, uploadChatFile } from '@/components/chat-attachments';
import { OutboxBubbles, useOutbox } from '@/components/chat-outbox';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { saveClubChannel, deleteClubChannel, markClubChatRead, loadClubChat, loadMyClubs, reviewClubMember, saveClubSettings, setClubMemberRole, setClubMemberTitle, sendClubMessage, setClubMembership, setClubMute, transferClubOwnership } from '@/lib/club-chat.functions';
import { loadInbox, sendMessage } from '@/lib/inbox.functions';
import { loadGroups, sendGroupMessage } from '@/lib/group-chat.functions';
import { isMemberClubId } from '@/lib/member-clubs';
import { canCreateChannel } from '@/lib/club-chat';
import { ClubChannelDrawer } from '@/components/club-channel-drawer';
import { useLang } from '@/lib/i18n';
import { ClubForum } from '@/components/club-forum';
import { ClubVoiceToggle, CommunityBrandEditor, useClubVoice } from '@/components/club-voice';
import { useAccount } from '@/components/account-provider';
import { PersonLink, PersonAvatar } from '@/components/person-link';
import { QuickProfile } from '@/components/quick-profile';
import { MemberTitle, TitleBadge, TITLE_STYLES, parseTitle, type TitleStyle } from '@/components/member-title';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

export type ClubTab = 'chat' | 'feed' | 'members' | 'events' | 'library' | 'manage';
export function ClubChat({ clubId, clubName, initialTab, initialChannel, focusPost }: { clubId: string; clubName: string; initialTab?: ClubTab | 'forum' | undefined; initialChannel?: string | undefined; focusPost?: string | undefined }) {
  const { lang } = useLang();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const roleLabel = (r: string) => r === 'owner' ? t('Owner', '创建者') : r === 'admin' ? t('Admin', '管理员') : r === 'moderator' ? t('Moderator', '版主') : t('Member', '成员');
  const qc = useQueryClient();
  const { actor: identity, user } = useAccount();
  const load = useServerFn(loadClubChat), send = useServerFn(sendClubMessage), member = useServerFn(setClubMembership), settings = useServerFn(saveClubSettings), review = useServerFn(reviewClubMember), setRole = useServerFn(setClubMemberRole), setTitle = useServerFn(setClubMemberTitle), mute = useServerFn(setClubMute), transfer = useServerFn(transferClubOwnership), inboxFn = useServerFn(loadInbox), groupsFn = useServerFn(loadGroups), dm = useServerFn(sendMessage), gm = useServerFn(sendGroupMessage), saveCh = useServerFn(saveClubChannel), delCh = useServerFn(deleteClubChannel);
  const levelLoad = useServerFn(getClubLevel), levelSave = useServerFn(saveClubLevel);
  const level = useQuery({ queryKey: ['club-level', clubId], queryFn: () => levelLoad({ data: { clubId } }) });
  const [sending, setSending] = useState<string[]>([]);
  const [shareError, setShareError] = useState('');
  const key = ['club-chat', clubId, identity];
  const [channel, setChannel] = useState(initialChannel ?? '');
  const [chan, setChan] = useState<{ id: string; name: string; private?: boolean } | null>(null);
  const [chManage, setChManage] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const chat = useQuery({ queryKey: [...key, channel], queryFn: () => load({ data: { clubId, identity, ...(channel ? { channel } : {}) } }), enabled: !!identity, refetchInterval: 8000, placeholderData: keepPreviousData });
  const [text, setText] = useState('');
  const [tab, setTab] = useState<ClubTab>(initialTab === 'forum' ? 'feed' : initialTab ?? 'feed');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'joined' | 'name' | 'role'>('joined');
  const [grid, setGrid] = useState(false);
  const [compose, setCompose] = useState(false);
  const [share, setShare] = useState('');
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  const recent = useQuery({ queryKey: ['share-targets', identity], enabled: !!share && !!identity, queryFn: async () => { const [i, g] = await Promise.all([inboxFn({ data: { identity } }), groupsFn({ data: { identity } })]); return [...i.chats.map(c => ({ id: c.id, group: false, name: c.name, avatar: c.avatar, at: c.updatedAt })), ...g.map(x => ({ id: x.id, group: true, name: x.title, avatar: x.avatar, at: x.updatedAt }))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8); } });
  const myClubs = useServerFn(loadMyClubs);
  const clubs = useQuery({ queryKey: ['my-clubs', identity], queryFn: () => myClubs({ data: { identity } }), enabled: !!identity, refetchInterval: 15000 });
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<{ key: string; name: string; text: string; style: TitleStyle } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const isMobile = useIsMobile();
  const linkInput = useRef<HTMLInputElement>(null);
  const [toastMsg, setToastMsg] = useState('');
  useEffect(() => { if (!toastMsg) return; const id = window.setTimeout(() => setToastMsg(''), 2400); return () => window.clearTimeout(id); }, [toastMsg]);
  const markRead = useServerFn(markClubChatRead);
  // Only the channel on screen is marked read, and only once its own messages (not the previous channel's) are shown.
  const lastId = chat.data?.status === 'approved' && tab === 'chat' && !chat.isPlaceholderData ? `${chat.data.channel}:${chat.data.messages[chat.data.messages.length - 1]?.id ?? 'none'}` : '';
  // A channel that no longer exists opens General on the server; follow it so the next message is not sent to a missing channel.
  const served = chat.data && !chat.isPlaceholderData ? chat.data.channel : channel;
  useEffect(() => { if (served !== channel) setChannel(served); }, [served, channel]);
  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [lastId, tab]);
  useEffect(() => {
    if (tab !== 'chat') return;
    const vv = window.visualViewport;
    const toEnd = () => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; };
    vv?.addEventListener('resize', toEnd);
    return () => vv?.removeEventListener('resize', toEnd);
  }, [tab]);
  useEffect(() => {
    if (!lastId || !identity || document.visibilityState !== 'visible') return;
    const open = lastId.split(':')[0] ?? '';
    void markRead({ data: { clubId, identity, ...(open ? { channel: open } : {}) } }).then(() => qc.invalidateQueries({ queryKey: ['my-clubs'] })).catch(() => undefined);
  }, [lastId, clubId, identity, markRead, qc]);
  async function run(fn: () => Promise<unknown>) { setBusy(true); setError(''); try { await fn(); await Promise.all([qc.invalidateQueries({ queryKey: key }), qc.invalidateQueries({ queryKey: ['my-clubs'] }), qc.invalidateQueries({ queryKey: ['profile-clubs'] })]); } catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); } finally { setBusy(false); } }
  const canVoice = isMemberClubId(clubId) && !!identity && chat.data?.ownerKey === identity;
  const voice = useClubVoice(clubId, canVoice);
  async function deliver({ text: c, file: f }: { text: string; file: File | null }) {
    if (f && !user) throw new Error(t('Please sign in again.', '请重新登录。'));
    const attachment = f && user ? await uploadChatFile(f, `${user.id}/club-chats/${clubId}`) : undefined;
    try { await send({ data: { clubId, identity: voice.asClub ? clubId : identity, content: c, attachment, ...(channel ? { channel } : {}) } }); } catch (err) { if (attachment) removeChatFile(attachment.path); throw err; }
    await Promise.all([qc.invalidateQueries({ queryKey: key }), qc.invalidateQueries({ queryKey: ['my-clubs'] })]);
  }
  const outbox = useOutbox(`${clubId}:${identity}:${channel}`, deliver);
  if (chat.isLoading) return <p>{t('Loading…', '加载中…')}</p>;
  if (chat.error) return <p role="alert">{chat.error.message}</p>;
  const d = chat.data;
  if (!d) return null;
  const media = chatMediaList(d.messages.map(m => ({ url: m.attachmentUrl, kind: m.attachmentKind, name: m.attachmentName })));
  const err = error && <p role="alert" className="text-destructive">{error}</p>;
  if (d.status === 'pending' && !d.manager) return <div className="club-chat"><p><Clock size={15} className="inline" /> {t('Your request is waiting for a club manager to approve it.', '你的入会申请正在等待管理员审核。')}</p><Button variant="outline" disabled={busy} onClick={() => run(() => member({ data: { clubId, identity, join: false } }))}>{t('Cancel request', '取消申请')}</Button>{err}</div>;
  const visitor = !d.status && !d.manager;
  if (visitor && !d.publicBrowse) return <div className="club-chat"><p className="flex items-center gap-2 text-muted-foreground"><Lock size={15} />{t('This community is private — its forum and members are visible to members only.', '这是私密社群，论坛和成员仅成员可见。')}</p><p>{d.joinMode === 'approval' ? t('This club approves new members. Send a request to join.', '此社团需审核入会，请提交申请。') : t('Join this club to read and post in its group chat.', '加入社团即可查看并参与群聊。')}</p><Button disabled={busy} onClick={() => run(() => member({ data: { clubId, identity, join: true } }))}><Users />{d.joinMode === 'approval' ? t('Request to join', '申请加入') : t('Join our club', '加入社团')}</Button>{err}</div>;
  const pending = d.people.filter(p => p.status === 'pending');
  const approved = d.people.filter(p => p.status === 'approved');
  const rank = { owner: 0, admin: 1, moderator: 2, member: 3 } as const;
  const q = search.trim().toLowerCase();
  const shown = approved.map((p, i) => ({ p, i })).filter(x => !q || x.p.name.toLowerCase().includes(q)).sort((a, b) => sort === 'name' ? a.p.name.localeCompare(b.p.name) : sort === 'role' ? rank[a.p.role] - rank[b.p.role] || a.i - b.i : a.i - b.i).map(x => x.p);
  const canMod = d.manager || d.people.some(p => p.key === identity && p.role === 'moderator');
  const canUpload = canMod || d.membersCanUpload;
  const unread = clubs.data?.find(c => c.clubId === clubId)?.unread ?? 0;
  const saveSet = (patch: { joinMode?: 'open' | 'approval'; publicBrowse?: boolean; membersCanUpload?: boolean; membersCanHost?: boolean; channelsDisabled?: boolean; membersCanCreateChannels?: boolean }) => run(() => settings({ data: { clubId, identity, joinMode: d.joinMode, membersPublic: d.membersPublic, publicBrowse: d.publicBrowse, membersCanUpload: d.membersCanUpload, membersCanHost: d.membersCanHost, channelsDisabled: d.channelsDisabled, membersCanCreateChannels: d.membersCanCreateChannels, ...patch } }));
  const join = () => run(() => member({ data: { clubId, identity, join: true } }));
  const menu = (p: (typeof d.people)[number]) => d.manager && <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" disabled={busy} aria-label={t(`Edit ${p.name}`, `编辑 ${p.name}`)}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={() => setEdit({ key: p.key, name: p.name, ...parseTitle(p.title) })}>{t('Set custom title', '设置自定义称号')}</DropdownMenuItem>
      {p.key !== identity && p.role !== 'owner' && <>{(['admin', 'moderator', 'member'] as const).filter(r => r !== p.role).map(r => <DropdownMenuItem key={r} onSelect={() => run(() => setRole({ data: { clubId, identity, memberKey: p.key, role: r } }))}>{t(`Set as ${roleLabel(r)}`, `设为${roleLabel(r)}`)}</DropdownMenuItem>)}
      {d.ownerKey === identity && isMemberClubId(clubId) && /^[0-9a-f-]{36}$/.test(p.key) && <DropdownMenuItem onSelect={() => { if (window.confirm(t(`Make ${p.name} the owner of this club? You will become an admin and cannot undo this yourself.`, `确定把创建者身份转让给 ${p.name}？你将变为管理员，且无法自行撤销。`))) run(() => transfer({ data: { clubId, identity, memberKey: p.key } })); }}>{t('Transfer ownership', '转让创建者')}</DropdownMenuItem>}
      <DropdownMenuItem className="text-destructive" onSelect={() => { if (window.confirm(t(`Remove ${p.name} from the club?`, `确定将 ${p.name} 移出社团？`))) run(() => review({ data: { clubId, identity, memberKey: p.key, approve: false } })); }}>{t('Remove from club', '移出社团')}</DropdownMenuItem></>}
    </DropdownMenuContent></DropdownMenu>;
  const chName = (n: string) => lang !== 'zh' ? n : n === 'General' ? '综合大厅' : n === 'Games & Events' ? '每周约球' : n === 'Gear & Market' ? '装备二手' : n;
  const current = d.channels.find(c => c.id === channel);
  const others = d.channels.filter(c => c.id !== '');
  const tabLabel = (k: string) => k === 'feed' ? t('Feed', '动态') : k === 'members' ? t('Members', '成员') : k === 'events' ? t('Events', '活动') : k === 'library' ? t('Library', '资料馆') : t('Manage', '管理');
  // Copy: clipboard API first, then select + execCommand as a second safety net, then a visible hint. Never silent.
  const copyLink = async () => {
    const el = linkInput.current; el?.focus(); el?.select();
    let ok = false;
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(share); ok = true; } } catch { ok = false; }
    if (!ok && el) { try { el.setSelectionRange(0, share.length); ok = document.execCommand('copy'); } catch { ok = false; } }
    if (ok) { setCopied(true); setShareError(''); setToastMsg(t('Community link copied!', '社群链接已复制！')); }
    else setShareError(t('Could not copy automatically. The link is selected: press and hold to copy.', '无法自动复制，链接已选中，请长按复制。'));
  };
  // Phones open the system share sheet first; if it is missing or fails, fall straight back to copying.
  const shareOut = async () => {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: clubName, url: share }); return; }
      catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return; }
    }
    await copyLink();
  };
  const shareBody = <>
    <ClubSharePill clubId={clubId} />{shareError && <p role="alert" className="text-destructive">{shareError}</p>}{recent.error && <p role="alert">{t('Chats could not be loaded.', '无法加载会话。')}</p>}{!!recent.data?.length && <><p className="cc-share-label">{t('Send in JustIn Sports', '站内发送')}</p><ul className="cc-share-list">{recent.data.map(c => <li key={c.id}><PersonAvatar name={c.name} avatar={c.avatar} size={36} /><span className="min-w-0 truncate">{c.name}{c.group && <small> · {t('Group', '群聊')}</small>}</span><Button size="sm" variant={sent.includes(c.id) ? 'outline' : 'sport'} disabled={sent.includes(c.id) || sending.includes(c.id)} onClick={() => { if (sending.includes(c.id)) return; setSending(s => [...s, c.id]); setShareError(''); const text = clubShareText(clubId); (c.group ? gm({ data: { identity, groupId: c.id, text } }) : dm({ data: { identity, threadId: c.id, text } })).then(async () => { setSent(s => [...s, c.id]); await Promise.all([qc.invalidateQueries({ queryKey: ['inbox'] }), qc.invalidateQueries({ queryKey: ['groups'] }), qc.invalidateQueries({ queryKey: ['chat'] }), qc.invalidateQueries({ queryKey: ['group'] })]); }, () => setShareError(t('Could not send. Please try again.', '发送失败，请重试。'))).finally(() => setSending(s => s.filter(id => id !== c.id))); }}>{sent.includes(c.id) ? <><Check />{t('Sent', '已发送')}</> : <><Send />{t('Send', '发送')}</>}</Button></li>)}</ul></>}
    {recent.isLoading && <p className="text-sm text-muted-foreground">{t('Loading your chats…', '正在加载聊天…')}</p>}
    <input ref={linkInput} className="cc-share-input" readOnly value={share} aria-label={t('Community link', '社群链接')} onFocus={e => e.currentTarget.select()} />
    <Button variant="sport" onClick={() => void copyLink()}>{copied ? <Check /> : <Copy />}{copied ? t('Link copied', '链接已复制') : t('Copy link', '复制链接')}</Button>
    {isMobile && <Button variant="outline" onClick={() => void shareOut()}><Share2 />{t('Share to other apps', '分享到其他应用')}</Button>}
  </>;
  return <div className="club-chat">
    <div className="cc-actions">
      <span className="cc-status">{d.publicBrowse ? <Globe size={14} /> : <Lock size={14} />}{d.publicBrowse ? t('Public', '公开') : t('Private', '私密')} · {d.members} {t('members', '位成员')}{d.muted && <BellOff size={13} aria-label={t('Muted', '已免打扰')} />}</span>
      <div className="cc-pills">
        <button type="button" className="cc-pill" aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}><MessageCircle size={16} />{t('Chat', '群聊')}{unread > 0 && !d.muted && tab !== 'chat' && <span className="cc-dot" aria-label={t(`${unread} unread`, `${unread} 条未读`)} />}</button>
        <button type="button" className="cc-pill" onClick={() => { setCopied(false); setSent([]); setShareError(''); setShare(`${window.location.origin}/communities/${clubId}`); }}><Share2 size={16} />{t('Share', '分享')}</button>
        <DropdownMenu><DropdownMenuTrigger asChild><button type="button" className="cc-pill" aria-label={t('Community settings', '社群设置')}><Settings size={16} /></button></DropdownMenuTrigger><DropdownMenuContent align="end">
          {d.manager && <DropdownMenuItem onSelect={() => setTab('manage')}>{t('Manage console', '管理后台')}</DropdownMenuItem>}
          <DropdownMenuItem asChild><Link to="/merchants/$id" params={{ id: clubId }}>{d.manager ? t('Edit club page', '编辑俱乐部主页') : t('View club page', '查看俱乐部主页')}</Link></DropdownMenuItem>
          {d.status === 'approved' && <DropdownMenuItem onSelect={() => run(() => mute({ data: { clubId, identity, muted: !d.muted } }))}>{d.muted ? <Bell size={15} /> : <BellOff size={15} />}{d.muted ? t('Turn notifications on', '取消免打扰') : t('Mute this community', '消息免打扰')}</DropdownMenuItem>}
          {visitor && <DropdownMenuItem onSelect={join}>{d.joinMode === 'approval' ? t('Request to join', '申请加入') : t('Join our club', '加入社团')}</DropdownMenuItem>}
          {d.status === 'approved' && <DropdownMenuItem className="text-destructive" onSelect={() => { if (window.confirm(t('Leave this club?', '确定退出这个社团？'))) run(() => member({ data: { clubId, identity, join: false } })); }}>{t('Leave club', '退出社团')}</DropdownMenuItem>}
        </DropdownMenuContent></DropdownMenu>
      </div>
    </div>
    {visitor && <div className="cc-guest"><p>{t('You are viewing this open community as a guest. Join to chat, post and reply.', '你正以访客身份浏览公开社群，加入后即可聊天、发帖和回复。')}</p><Button size="sm" variant="sport" disabled={busy} onClick={join}><Users />{d.joinMode === 'approval' ? t('Request to join', '申请加入') : t('Join', '加入')}</Button></div>}
    <div className="cc-tabs" role="tablist">
      {(['feed', 'members', 'events', 'library', ...(d.manager ? ['manage'] as const : [])] as const).map(k => <button key={k} type="button" role="tab" aria-selected={tab === k} className="cc-tab" onClick={() => setTab(k)}>{tabLabel(k)}{k === 'members' && <small>{d.members}</small>}{k === 'manage' && pending.length > 0 && <small className="cc-badge">{pending.length}</small>}</button>)}
    </div>
    {tab === 'chat' && (d.status === 'approved' ? <div className="cc-chatroom">
      <header className="cc-room-head"><button type="button" className="cc-room-back" aria-label={t('Back to community', '返回社群')} onClick={() => setTab('feed')}><ArrowLeft size={20} /></button><div className="min-w-0 flex-1"><strong className="block truncate">{clubName}</strong><small>{d.members} {t('members', '位成员')}{d.muted ? ` · ${t('Muted', '已免打扰')}` : ''}</small></div></header>
      <div className="cc-channels" role="tablist" aria-label={t('Chat channels', '聊天频道')}>
        {channel && <button type="button" className="cc-channel cc-channel-more" aria-label={t('Channel settings', '频道设置')} onClick={() => setChManage(true)}><MoreHorizontal size={16} /></button>}
        {d.channels.map(c => <button key={c.id || 'general'} type="button" role="tab" aria-selected={c.id === channel} className="cc-channel" onClick={() => setChannel(c.id)}>{c.private ? <Lock size={12} /> : <Hash size={13} />}{chName(c.name)}{c.unread > 0 && c.id !== channel && !d.muted && <span className="cc-count" aria-label={t(`${c.unread} unread`, `${c.unread} 条未读`)}>{c.unread > 99 ? '99+' : c.unread}</span>}</button>)}
        {canCreateChannel(d.manager, d.membersCanCreateChannels, d.channelsDisabled) && <button type="button" className="cc-channel" aria-label={t('Add channel', '新增频道')} onClick={() => { setError(''); setChan({ id: '', name: '' }); }}><Plus size={15} /></button>}
      </div>
      <div className="club-chat-list" aria-live="polite" aria-busy={chat.isPlaceholderData} ref={listRef}>{d.messages.length ? d.messages.map((m, i) => { const at = new Date(m.createdAt); const prev = d.messages[i - 1]; const newDay = !prev || new Date(prev.createdAt).toDateString() !== at.toDateString(); return <Fragment key={m.id}>{newDay && <p className="cc-day">{at.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>}<div className={`chat-row ${m.mine ? 'outgoing' : 'incoming'}`}>{!m.mine && <QuickProfile id={m.key} name={m.name} avatar={m.avatar} size={30} />}<div className={`inbox-message ${m.mine ? 'outgoing' : 'incoming'}`}>{m.mine && m.key === clubId && <span className="chat-sender">{m.name}</span>}{!m.mine && <span className="flex items-center gap-1"><PersonLink id={m.key} name={m.name} className="person-link chat-sender" hideAvatar /><MemberTitle title={m.title} /></span>}{m.attachmentUrl && m.attachmentKind && <ChatAttachment url={m.attachmentUrl} kind={m.attachmentKind} name={m.attachmentName ?? 'file'} gallery={media} />}{!(m.attachmentUrl && m.content === `📎 ${m.attachmentName}`) && <ChatMessageContent text={m.content} />}<small>{at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div></div></Fragment>; }) : <p className="cc-empty">{t(`No messages in #${chName(current?.name ?? 'General')} yet. Say hello!`, `#${chName(current?.name ?? 'General')} 还没有消息，打个招呼吧！`)}</p>}<OutboxBubbles outbox={outbox} /></div>
      {error && <p role="alert" className="cc-room-note text-destructive">{error}</p>}
      {recording && <p role="status" className="cc-room-note text-sm text-primary">● {t('Recording… tap stop when done', '录音中…完成后点停止')}</p>}
      {file && <p className="cc-room-note flex items-center gap-2 text-sm"><Paperclip size={14} /><span className="truncate">{file.name}</span><Button type="button" variant="ghost" size="icon" aria-label={t('Remove attachment', '移除附件')} onClick={() => setFile(null)}><X size={14} /></Button></p>}
      {d.channelsDisabled && channel ? <p role="status" className="cc-room-note flex items-center justify-center gap-2 py-3 text-sm text-muted-foreground"><Lock size={14} />{t('This channel was archived by the club team and is read-only.', '频道已由管理团队归档只读。')}</p> : <>
      {canVoice && <ClubVoiceToggle clubId={clubId} clubName={clubName} zh={lang === 'zh'} />}
      <form className="club-chat-form" onSubmit={e => { e.preventDefault(); const c = text.trim(); if ((!c && !file) || recording) return; outbox.send(c, file); setText(''); setFile(null); setError(''); }}>
        <ChatAttachControls zh={lang === 'zh'} disabled={busy} onFile={setFile} onError={setError} onRecording={setRecording} />
        <input aria-label={t('Message', '消息')} value={text} maxLength={2000} onChange={e => setText(e.target.value)} placeholder={`${t('Message', '发消息到')} #${chName(current?.name ?? 'General')}`} />
        <Button type="submit" disabled={busy || recording || (!text.trim() && !file)} aria-label={t('Send', '发送')}><Send /></Button>
      </form></>}
    </div> : <div><p>{t('Join as a member to use the group chat.', '成为成员后即可使用群聊。')}</p><Button disabled={busy} onClick={() => run(() => member({ data: { clubId, identity, join: true } }))}><Users />{t('Join our club', '加入社团')}</Button></div>)}
    {tab === 'feed' && (d.status === 'approved' || d.manager ? <ClubForum clubId={clubId} focusPost={focusPost} manager={canMod} canUpload={true} voiceName={canVoice ? clubName : undefined} composing={compose} onComposing={setCompose} /> : visitor ? <ClubForum clubId={clubId} focusPost={focusPost} manager={false} readOnly composing={false} onComposing={setCompose} /> : <p>{t('Join as a member to use the forum.', '成为成员后即可使用论坛。')}</p>)}
    {tab === 'members' && <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2"><ClubLevelBadge clubId={clubId} /></div><div className="cc-member-tools">
        <label className="cc-search"><Search size={15} /><input aria-label={t('Search members', '搜索成员')} placeholder={t('Search members', '搜索成员')} value={search} onChange={e => setSearch(e.target.value)} /></label>
        <select aria-label={t('Sort members', '成员排序')} value={sort} onChange={e => setSort(e.target.value as typeof sort)}><option value="joined">{t('Join date', '加入时间')}</option><option value="name">{t('Name A–Z', '名字 A–Z')}</option><option value="role">{t('Role', '角色')}</option></select>
        <Button size="icon" variant="outline" aria-label={grid ? t('List view', '列表视图') : t('Grid view', '网格视图')} onClick={() => setGrid(g => !g)}>{grid ? <List /> : <LayoutGrid />}</Button>
      </div>
      {d.manager && <p className="text-xs text-muted-foreground">{t('Use ⋯ beside a member to set roles, custom titles or remove them.', '点成员旁的 ⋯ 可设置角色、专属称号或移出社团。')}</p>}
      {grid ? <ul className="cc-member-grid">{shown.map(p => <li key={p.key}><QuickProfile id={p.key} name={p.name} avatar={p.avatar} size={56} /><span className="truncate">{p.name}</span>{p.role !== 'member' && <small>{roleLabel(p.role)}</small>}</li>)}</ul>
        : <ul className="grid gap-2">{shown.map(p => <li key={p.key} className="cc-member-row"><span className="flex min-w-0 flex-wrap items-center gap-2"><QuickProfile id={p.key} name={p.name} avatar={p.avatar} size={36} showName /><span className={`rounded-full px-2 py-0.5 text-xs ${p.role === 'member' ? 'bg-muted text-muted-foreground' : 'bg-primary/15 text-primary'}`}>{roleLabel(p.role)}</span><MemberTitle title={p.title} /></span>{menu(p)}</li>)}</ul>}
      {!shown.length && <p className="text-muted-foreground">{q ? t('No members match your search.', '没有找到匹配的成员。') : t('No members yet.', '暂无成员。')}</p>}
    </div>}
    {tab === 'events' && <ClubEvents clubId={clubId} clubName={clubName} zh={lang === 'zh'} />}
    {tab === 'library' && <ClubLibrary clubId={clubId} zh={lang === 'zh'} canUpload={canUpload && (d.status === 'approved' || d.manager)} manager={d.manager} />}
    {tab === 'manage' && d.manager && <div className="grid gap-4">
      {canVoice && <CommunityBrandEditor clubId={clubId} zh={lang === 'zh'} />}
      <h3 className="font-display text-xl">{t('Club level', '俱乐部段位')}</h3>
      <label className="grid gap-2 text-sm">{t('Level', '段位')}<select aria-label={t('Club level', '俱乐部段位')} className="min-h-11 rounded-md border border-input bg-background px-3" value={level.data ?? ''} disabled={busy} onChange={e => { const selected = clubLevelSchema.safeParse(e.target.value); if (selected.success) void run(async () => { await levelSave({ data: { clubId, identity, level: selected.data } }); await qc.invalidateQueries({ predicate: q => q.queryKey[0] === 'club-level' || q.queryKey[0] === 'club-levels' }); }); }}><option value="" disabled>{t('Not set', '未设置')}</option>{clubLevels.map(l => <option key={l} value={l}>{levelLabels[l][lang === 'zh' ? 1 : 0]}</option>)}</select></label>
      <h3 className="font-display text-xl">{t('Chat channels', '聊天频道')}</h3>
      <p className="text-sm text-muted-foreground">{t('Split the club chat into topics. General is always there; you can add up to 12 more.', '把群聊按话题分开。综合大厅固定存在，最多可再添加 12 个频道。')}</p>
      <ul className="grid gap-2">{others.map(c => <li key={c.id} className="cc-member-row"><span className="flex min-w-0 items-center gap-1 font-semibold"><Hash size={14} className="shrink-0 text-primary" /><span className="truncate">{chName(c.name)}</span></span><span className="flex shrink-0"><Button size="icon" variant="ghost" disabled={busy} aria-label={t(`Rename ${c.name}`, `重命名 ${c.name}`)} onClick={() => { setError(''); setChan({ id: c.id, name: c.name }); }}><Pencil /></Button><Button size="icon" variant="ghost" disabled={busy} className="text-destructive" aria-label={t(`Delete ${c.name}`, `删除 ${c.name}`)} onClick={() => { if (window.confirm(t(`Delete #${c.name}? Every message in this channel is removed for all members.`, `确定删除 #${c.name}？该频道的全部消息会对所有成员删除。`))) run(async () => { await delCh({ data: { clubId, identity, channelId: c.id } }); if (channel === c.id) setChannel(''); }); }}><Trash2 /></Button></span></li>)}</ul>
      <Button variant="outline" className="justify-self-start" disabled={busy || d.channelsDisabled || others.length >= 12} onClick={() => { setError(''); setChan({ id: '', name: '' }); }}><Plus />{t('Add channel', '新增频道')}</Button>
      <label className="flex items-center justify-between gap-3"><span>{t('Archive sub-channels (read-only)', '停用子频道（只读归档）')}<small className="block text-muted-foreground">{t('Every channel except General becomes read-only. All history and media stay.', '除综合大厅外的频道全部变为只读，历史消息和媒体全部保留。')}</small></span><Switch checked={d.channelsDisabled} disabled={busy} onCheckedChange={v => saveSet({ channelsDisabled: v })} /></label>
      <label className="flex items-center justify-between gap-3"><span>{t('Members can create channels', '允许普通成员创建子频道')}<small className="block text-muted-foreground">{t('When off, only the owner and admins can add channels.', '关闭后只有创建者和管理员可以新增频道。')}</small></span><Switch checked={d.membersCanCreateChannels} disabled={busy} onCheckedChange={v => saveSet({ membersCanCreateChannels: v })} /></label>
      <h3 className="font-display text-xl">{t('Joining & privacy', '入会与隐私')}</h3>
      <label className="flex items-center justify-between gap-3">{t('Approve new members before they join', '新成员需管理员审核')}<Switch checked={d.joinMode === 'approval'} disabled={busy} onCheckedChange={v => saveSet({ joinMode: v ? 'approval' : 'open' })} /></label>
      <label className="flex items-center justify-between gap-3"><span>{t('Open community: non-members can browse the feed and member list', '公开社群：非成员可浏览动态和成员列表')}<small className="block text-muted-foreground">{t('Group chat always stays members-only.', '群聊始终仅限成员。')}</small></span><Switch checked={d.publicBrowse} disabled={busy} onCheckedChange={v => saveSet({ publicBrowse: v })} /></label>
      <h3 className="font-display text-xl">{t('Library', '资料馆')}</h3>
      <label className="flex items-center justify-between gap-3"><span>{t('Members can add photos', '普通成员可上传照片')}<small className="block text-muted-foreground">{t('When off, member photos stay in Feed only; Library uploads are restricted.', '关闭后成员照片只留在动态；资料馆上传受限。')}</small></span><Switch checked={d.membersCanUpload} disabled={busy} onCheckedChange={v => saveSet({ membersCanUpload: v })} /></label>
      <h3 className="font-display text-xl">{t('Events', '活动')}</h3>
      <label className="flex items-center justify-between gap-3"><span>{t('Members can host events', '普通成员可发起活动')}<small className="block text-muted-foreground">{t('When off, only the owner and admins can publish club events.', '关闭后只有创建者和管理员可以发布俱乐部活动。')}</small></span><Switch checked={d.membersCanHost} disabled={busy} onCheckedChange={v => saveSet({ membersCanHost: v })} /></label>
      <div><h3 className="font-display text-xl">{t('Waiting for approval', '待审核')}</h3>{pending.length ? <ul className="grid gap-2 mt-2">{pending.map(p => <li key={p.key} className="flex items-center justify-between gap-2"><PersonLink id={p.key} name={p.name} avatar={p.avatar} size={32} /><span className="flex gap-1"><Button size="sm" disabled={busy} onClick={() => run(() => review({ data: { clubId, identity, memberKey: p.key, approve: true } }))}><Check />{t('Approve', '通过')}</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => review({ data: { clubId, identity, memberKey: p.key, approve: false } }))}><X />{t('Decline', '拒绝')}</Button></span></li>)}</ul> : <p className="text-muted-foreground">{t('No requests right now.', '暂无申请。')}</p>}</div>
      <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => setTab('members')}><Users />{t('Roles & titles', '角色与称号')}</Button><Button variant="outline" size="sm" asChild><Link to="/merchants/$id" params={{ id: clubId }}>{t('Edit club profile', '编辑俱乐部资料')}</Link></Button></div>
    </div>}
    <Drawer open={!!share && isMobile} onOpenChange={o => !o && setShare('')}><DrawerContent className="cc-share">
      <DrawerTitle>{t(`Share ${clubName}`, `分享 ${clubName}`)}</DrawerTitle><DrawerDescription>{t('Invite friends to this community.', '邀请朋友加入这个社群。')}</DrawerDescription>
      {shareBody}
    </DrawerContent></Drawer>
    <Dialog open={!!share && !isMobile} onOpenChange={o => !o && setShare('')}><DialogContent className="cc-share cc-share-dialog">
      <DialogHeader><DialogTitle>{t(`Share ${clubName}`, `分享 ${clubName}`)}</DialogTitle><DialogDescription>{t('Invite friends to this community.', '邀请朋友加入这个社群。')}</DialogDescription></DialogHeader>
      {shareBody}
    </DialogContent></Dialog>
    <VoltToast message={toastMsg} />
    <Dialog open={!!edit} onOpenChange={o => !o && setEdit(null)}><DialogContent>
      <DialogHeader><DialogTitle>{t(`Custom title for ${edit?.name}`, `为 ${edit?.name} 设置称号`)}</DialogTitle></DialogHeader>
      {edit && <div className="grid gap-3">
        <input className="rounded-md border bg-background px-3 py-2" aria-label={t('Title', '称号')} maxLength={24} value={edit.text} placeholder={t('e.g. Coach, Captain, VIP', '例如：教练、队长、VIP')} onChange={e => setEdit({ ...edit, text: e.target.value })} />
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('Badge style', '徽章样式')}>{TITLE_STYLES.map(st => <button key={st} type="button" role="radio" aria-checked={edit.style === st} className={`rounded-full p-0.5 ${edit.style === st ? 'ring-2 ring-primary' : ''}`} onClick={() => setEdit({ ...edit, style: st })}><TitleBadge style={st} text={edit.text.trim() || t('Title', '称号')} /></button>)}</div>
        <p className="text-xs text-muted-foreground">{t('Leave empty to clear the title.', '留空即清除称号。')}</p>
      </div>}
      <DialogFooter><Button variant="outline" onClick={() => setEdit(null)}>{t('Cancel', '取消')}</Button><Button disabled={busy} onClick={() => { if (!edit) return; const e = edit; setEdit(null); run(() => setTitle({ data: { clubId, identity, memberKey: e.key, title: e.text.trim().slice(0, 24), style: e.style } })); }}>{t('Save', '保存')}</Button></DialogFooter>
    </DialogContent></Dialog>
    <ClubChannelDrawer open={chManage && !!channel} onOpenChange={setChManage} clubId={clubId} identity={identity} channelId={channel} zh={lang === 'zh'} onChanged={() => { void qc.invalidateQueries({ queryKey: key }); void qc.invalidateQueries({ queryKey: ['my-clubs'] }); }} onGone={() => setChannel('')} />
    <Dialog open={!!chan} onOpenChange={o => !o && setChan(null)}><DialogContent>
      <DialogHeader><DialogTitle>{chan?.id ? t('Rename channel', '重命名频道') : t('New channel', '新增频道')}</DialogTitle></DialogHeader>
      {chan && <form className="grid gap-3" onSubmit={e => { e.preventDefault(); const c = chan; const name = c.name.trim(); if (!name) return; void run(async () => { const r = await saveCh({ data: { clubId, identity, name, ...(c.id ? { channelId: c.id } : { private: !!c.private }) } }); setChan(null); if (!c.id) { setChannel(r.id); setTab('chat'); } }); }}>
        <input className="rounded-md border bg-background px-3 py-2" autoFocus aria-label={t('Channel name', '频道名称')} maxLength={40} value={chan.name} placeholder={t('e.g. Beginners, Tournament squad', '例如：新手交流、外赛战队')} onChange={e => setChan({ ...chan, name: e.target.value })} />
        {!chan.id && <label className="flex min-h-11 items-center justify-between gap-3 text-sm"><span>{t('Private channel', '私密频道')}<small className="block text-muted-foreground">{t('Only people you invite can see it.', '只有你邀请的人能看到。')}</small></span><Switch checked={!!chan.private} onCheckedChange={v => setChan({ ...chan, private: v })} /></label>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" onClick={() => setChan(null)}>{t('Cancel', '取消')}</Button><Button type="submit" disabled={busy || !chan.name.trim()}>{t('Save', '保存')}</Button></DialogFooter>
      </form>}
    </DialogContent></Dialog>
    {tab !== 'chat' && !chan && err}
  </div>;
}
