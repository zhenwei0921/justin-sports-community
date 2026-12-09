import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Check, Copy, Play, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { PersonAvatar } from '@/components/person-link';
import { useAccount } from '@/components/account-provider';
import { useIsMobile } from '@/hooks/use-mobile';
import { useLang } from '@/lib/i18n';
import { useCommunity, type Post } from '@/lib/members';
import { loadInbox, sendMessage } from '@/lib/inbox.functions';
import { loadGroups, sendGroupMessage } from '@/lib/group-chat.functions';
import { postShareText } from '@/lib/post-share';

/** A shared post inside a chat: cover, caption and author. Tapping it opens the post. */
export function PostShareCard({ postId }: { postId: string }) {
  const { lang } = useLang(); const { posts, findMember } = useCommunity();
  const post = posts.find(p => p.id === postId); const author = post ? findMember(post.memberId) : undefined;
  if (!post) return <Link className="post-share-card" to="/posts/$id" params={{ id: postId }}><span className="post-share-body"><strong>{lang === 'zh' ? '查看贴文' : 'View post'}</strong></span></Link>;
  const cover = post.videoPoster || post.photos?.[0] || post.image;
  return <Link className="post-share-card" to="/posts/$id" params={{ id: postId }} aria-label={post.text || author?.name}>
    {cover && <span className="post-share-cover"><img src={cover} alt="" loading="lazy" />{post.video && <Play size={22} fill="currentColor" aria-hidden />}</span>}
    <span className="post-share-body"><strong>{post.text || (lang === 'zh' ? '分享了一条贴文' : 'Shared a post')}</strong><small>{author?.name ?? ''}</small></span>
  </Link>;
}

/** Friend list for sending a post card straight into a private or group chat, with a copy-link fallback. */
export function SharePostSheet({ post, open, onOpenChange }: { post: Post; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { lang } = useLang(); const zh = lang === 'zh'; const L = (en: string, cn: string) => zh ? cn : en;
  const { identity } = useAccount(); const isMobile = useIsMobile(); const qc = useQueryClient();
  const inboxFn = useServerFn(loadInbox), groupsFn = useServerFn(loadGroups), dm = useServerFn(sendMessage), gm = useServerFn(sendGroupMessage);
  const [sent, setSent] = useState<string[]>([]); const [sending, setSending] = useState<string[]>([]); const [error, setError] = useState(''); const [copied, setCopied] = useState(false);
  const targets = useQuery({ queryKey: ['share-targets', identity], enabled: open && !!identity, queryFn: async () => { const [i, g] = await Promise.all([inboxFn({ data: { identity } }), groupsFn({ data: { identity } })]); return [...i.chats.map(c => ({ id: c.id, group: false, name: c.name, avatar: c.avatar, at: c.updatedAt })), ...g.map(x => ({ id: x.id, group: true, name: x.title, avatar: x.avatar, at: x.updatedAt }))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12); } });
  const url = `${typeof location === 'undefined' ? '' : location.origin}/posts/${post.id}`;
  function send(c: { id: string; group: boolean }) {
    if (sending.includes(c.id)) return; setSending(s => [...s, c.id]); setError('');
    const text = postShareText(post.id);
    (c.group ? gm({ data: { identity, groupId: c.id, text } }) : dm({ data: { identity, threadId: c.id, text } }))
      .then(async () => { setSent(s => [...s, c.id]); await Promise.all(['inbox', 'groups', 'chat', 'group'].map(k => qc.invalidateQueries({ queryKey: [k] }))); }, () => setError(L('Could not send. Please try again.', '发送失败，请重试。')))
      .finally(() => setSending(s => s.filter(id => id !== c.id)));
  }
  async function copy() { try { await navigator.clipboard.writeText(url); setCopied(true); setError(''); } catch { setError(L(`Copy this link: ${url}`, `请手动复制链接：${url}`)); } }
  const body = <div className="post-share-sheet">
    <PostShareCard postId={post.id} />
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {targets.isLoading && <p className="text-sm text-muted-foreground">{L('Loading your chats…', '正在加载聊天…')}</p>}
    {!!targets.data?.length && <ul className="cc-share-list">{targets.data.map(c => <li key={c.id}><PersonAvatar name={c.name} avatar={c.avatar} size={36} /><span className="min-w-0 truncate">{c.name}{c.group && <small> · {L('Group', '群聊')}</small>}</span>
      <Button size="sm" variant={sent.includes(c.id) ? 'outline' : 'sport'} disabled={sent.includes(c.id) || sending.includes(c.id)} onClick={() => send(c)}>{sent.includes(c.id) ? <><Check />{L('Sent', '已发送')}</> : <><Send />{L('Send', '发送')}</>}</Button></li>)}</ul>}
    {targets.isSuccess && !targets.data.length && <p className="text-sm text-muted-foreground">{L('No chats yet. Copy the link instead.', '还没有会话，可以复制链接分享。')}</p>}
    <Button variant="outline" onClick={() => void copy()}>{copied ? <Check /> : <Copy />}{copied ? L('Link copied', '链接已复制') : L('Copy link', '复制链接')}</Button>
  </div>;
  const title = L('Share post', '分享贴文'); const desc = L('Send it to a friend in JustIn Sports.', '发送给站内好友。');
  return isMobile
    ? <Drawer open={open} onOpenChange={onOpenChange}><DrawerContent className="cc-share"><DrawerTitle>{title}</DrawerTitle><DrawerDescription>{desc}</DrawerDescription>{body}</DrawerContent></Drawer>
    : <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="cc-share cc-share-dialog"><DialogTitle>{title}</DialogTitle><DialogDescription>{desc}</DialogDescription>{body}</DialogContent></Dialog>;
}
