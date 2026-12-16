import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Heart, ImagePlus, Megaphone, MessageCircle, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { addForumReply, createForumPost, deleteForumPost, deleteForumReply, loadClubForum, toggleForumLike } from '@/lib/club-chat.functions';
import { useLang } from '@/lib/i18n';
import { useAccount } from '@/components/account-provider';
import { compressCommunityPhoto } from '@/lib/community-media';
import { supabase } from '@/integrations/supabase/client';
import { ForumPhotoGrid } from '@/components/forum-photo-grid';
import { PersonLink } from '@/components/person-link';
import { MemberTitle } from '@/components/member-title';
import { ClubVoiceToggle, useClubVoice } from '@/components/club-voice';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export function ClubForum({ clubId, manager, readOnly = false, focusPost, canUpload = true, composing, onComposing, voiceName }: { clubId: string; voiceName?: string | undefined; manager: boolean; readOnly?: boolean; focusPost?: string | undefined; canUpload?: boolean; composing: boolean; onComposing: (open: boolean) => void }) {
  const { lang } = useLang();
  const t = (en: string, zh: string) => (lang === 'zh' ? zh : en);
  const qc = useQueryClient();
  const { user, actor: identity } = useAccount();
  const voice = useClubVoice(clubId, !!voiceName);
  const input = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const load = useServerFn(loadClubForum), create = useServerFn(createForumPost), remove = useServerFn(deleteForumPost), like = useServerFn(toggleForumLike), reply = useServerFn(addForumReply), removeReply = useServerFn(deleteForumReply);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const key = ['club-forum', clubId, identity];
  const forum = useQuery({ queryKey: key, queryFn: () => load({ data: { clubId, identity } }), enabled: !!identity, refetchInterval: 240000 });
  // Photos uploaded straight to the Library never show as Feed posts.
  const feed = (forum.data ?? []).filter(p => !p.libraryOnly);
  const focusFound = !!focusPost && !!forum.data?.some(p => p.id === focusPost);
  // Notification deep link: scroll the linked announcement into view once it has loaded.
  useEffect(() => { if (focusFound) document.getElementById(`forum-${focusPost}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [focusFound, focusPost]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [announcement, setAnnouncement] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setError('');
    try { await fn(); await qc.invalidateQueries({ queryKey: key }); } catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); } finally { setBusy(false); }
  }
  async function addPhotos(files: File[]) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      if (files.length + photos.length > 20) throw new Error(t('Choose up to 20 photos.', '最多选择20张照片。'));
      const next: string[] = [];
      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error(t('Choose JPG, PNG or WebP photos under 10 MB.', '请选择小于10 MB的JPG、PNG或WebP照片。'));
        next.push(await compressCommunityPhoto(file));
      }
      setPhotos(current => [...current, ...next]);
    } catch (e) { setError(e instanceof Error ? e.message : t('Photo could not be added.', '无法添加照片。')); }
    finally { setBusy(false); }
  }
  async function publish() {
    if (!user) return;
    const uploaded: string[] = [];
    let published = false;
    try {
      for (const source of photos) {
        const blob = await (await fetch(source)).blob();
        const path = `${user.id}/club-forums/${clubId}/${crypto.randomUUID()}.jpg`;
        const result = await supabase.storage.from('member-media').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (result.error) throw new Error(t('Photo upload failed. Please try again.', '照片上传失败，请重试。'));
        uploaded.push(path);
      }
      await create({ data: { clubId, identity: voice.asClub ? clubId : identity, title, body, announcement, photos: uploaded } });
      published = true;
      setTitle(''); setBody(''); setAnnouncement(false); setPhotos([]); onComposing(false);
    } finally { if (!published && uploaded.length) await supabase.storage.from('member-media').remove(uploaded); }
  }
  return <div className="grid gap-3">
    {!readOnly && <button type="button" className="cc-fab" aria-label={t('New post', '发布新帖')} onClick={() => onComposing(true)}><Plus /></button>}
    {!readOnly && <Dialog open={composing} onOpenChange={onComposing}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{t('New club post', '发布社群帖子')}</DialogTitle></DialogHeader><form className="grid gap-2" onSubmit={e => { e.preventDefault(); if (busy || !title.trim() || !body.trim()) return; run(publish); }}>
      {voiceName && <ClubVoiceToggle clubId={clubId} clubName={voiceName} zh={lang === 'zh'} />}
      <input disabled={busy} className="rounded-md border border-input bg-background px-3 py-2" aria-label={t('Topic title', '主题标题')} placeholder={t('Topic title', '主题标题')} maxLength={120} value={title} onChange={e => setTitle(e.target.value)} />
      <textarea disabled={busy} className="min-h-20 rounded-md border border-input bg-background px-3 py-2" aria-label={t('Discussion', '讨论内容')} placeholder={t('Share an update or start a discussion…', '分享动态或发起讨论…')} maxLength={4000} value={body} onChange={e => setBody(e.target.value)} />
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" aria-label={t('Forum photos', 'Forum照片')} onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ''; void addPhotos(files); }} />
      {photos.length > 0 && <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">{photos.map((src, i) => <div key={src} className="relative aspect-square overflow-hidden rounded-md"><img src={src} alt={t(`Selected photo ${i + 1}`, `已选照片 ${i + 1}`)} className="h-full w-full object-cover" /><Button type="button" size="icon" variant="secondary" disabled={busy} className="absolute top-1 right-1" aria-label={t(`Remove photo ${i + 1}`, `移除照片 ${i + 1}`)} onClick={() => setPhotos(current => current.filter((_, index) => index !== i))}><X /></Button></div>)}</div>}
      {canUpload && <div><Button type="button" variant="outline" size="sm" disabled={busy || photos.length >= 20} onClick={() => input.current?.click()}><ImagePlus />{t('Add photos', '添加照片')}{photos.length > 0 && ` (${photos.length}/20)`}</Button></div>}
      <div className="flex items-center justify-between gap-2">
        {manager ? <label className="flex items-center gap-2 text-sm"><Switch checked={announcement} onCheckedChange={setAnnouncement} />{t('Club Announcement', '社群公告')}</label> : <span />}
        <Button type="submit" disabled={busy || !title.trim() || !body.trim()}>{t('Post', '发布')}</Button>
      </div>
    </form></DialogContent></Dialog>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {forum.isLoading ? <p>{t('Loading…', '加载中…')}</p> : forum.error ? <p role="alert">{forum.error.message}</p> : feed.length ? <ul className="grid gap-3">{[...feed].sort((a, b) => Number(b.announcement) - Number(a.announcement)).map(p => <li key={p.id} id={`forum-${p.id}`} className={`cc-post ${p.announcement ? 'cc-announce' : ''} ${p.id === focusPost ? 'border-primary ring-2 ring-primary/40' : 'border-border'}`}>
      <div className="flex items-start justify-between gap-2">
        <strong className="flex flex-wrap items-center gap-2">{p.announcement && <span className="cc-announce-badge"><Megaphone size={12} />{t('Pinned · Announcement', '置顶 · 公告')}</span>}{p.title}</strong>
        {p.canDelete && <Button size="icon" variant="ghost" aria-label={t('Delete post', '删除帖子')} disabled={busy} onClick={() => run(() => remove({ data: { clubId, identity, postId: p.id } }))}><Trash2 /></Button>}
      </div>
      <p className="whitespace-pre-wrap text-sm">{p.body}</p>
      {p.photos.length > 0 && <ForumPhotoGrid photos={p.photos} caption={p.title} author={p.name} avatar={p.avatar} date={p.createdAt} />}
      <div className="flex flex-wrap items-center gap-2 text-muted-foreground"><PersonLink id={p.key} name={p.name} avatar={p.avatar} size={28} /><MemberTitle title={p.memberTitle} /><small>· {new Date(p.createdAt).toLocaleString()}</small></div>
      <div className="cc-post-interactions mt-2 flex items-center gap-3 text-sm">
        <Button size="sm" variant="ghost" disabled={busy || readOnly} aria-pressed={p.liked} aria-label={t('Like topic', '点赞主题')} onClick={() => run(() => like({ data: { clubId, identity, postId: p.id } }))}><Heart className={p.liked ? 'fill-primary text-primary' : ''} />{p.likeCount}</Button>
        <span className="flex items-center gap-1 text-muted-foreground"><MessageCircle size={16} />{p.replies.length}</span>
      </div>
      {p.replies.length > 0 && <ul className="mt-2 grid gap-2 border-l-2 border-border pl-3">{p.replies.map(r => <li key={r.id} className="text-sm">
        <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1"><PersonLink id={r.key} name={r.name} avatar={r.avatar} size={22} /><MemberTitle title={r.title} /></span>{r.canDelete && <Button size="icon" variant="ghost" className="h-7 w-7" disabled={busy} aria-label={t('Delete reply', '删除回复')} onClick={() => run(() => removeReply({ data: { clubId, identity, replyId: r.id } }))}><Trash2 size={14} /></Button>}</div>
        <p className="whitespace-pre-wrap">{r.body}</p>
      </li>)}</ul>}
      {!readOnly && <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); const body = (drafts[p.id] ?? '').trim(); if (!body || busy) return; run(async () => { await reply({ data: { clubId, identity, postId: p.id, body } }); setDrafts(d => ({ ...d, [p.id]: '' })); }); }}>
        <input disabled={busy} maxLength={1000} className="flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm" aria-label={t('Write a reply', '写回复')} placeholder={t('Write a reply…', '写回复…')} value={drafts[p.id] ?? ''} onChange={e => setDrafts(d => ({ ...d, [p.id]: e.target.value }))} />
        <Button type="submit" size="sm" variant="outline" disabled={busy || !(drafts[p.id] ?? '').trim()}>{t('Reply', '回复')}</Button>
      </form>}
    </li>)}</ul> : <p className="text-muted-foreground">{t('No topics yet. Start the first one!', '还没有主题，来发起第一个吧！')}</p>}
  </div>;
}
