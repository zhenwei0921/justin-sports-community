import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Megaphone, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { createForumPost, deleteForumPost, loadClubForum } from '@/lib/club-chat.functions';
import { useLang } from '@/lib/i18n';

export function ClubForum({ clubId, manager }: { clubId: string; manager: boolean }) {
  const { lang } = useLang();
  const t = (en: string, zh: string) => (lang === 'zh' ? zh : en);
  const qc = useQueryClient();
  const load = useServerFn(loadClubForum), create = useServerFn(createForumPost), remove = useServerFn(deleteForumPost);
  const key = ['club-forum', clubId];
  const forum = useQuery({ queryKey: key, queryFn: () => load({ data: { clubId } }) });
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [announcement, setAnnouncement] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setError('');
    try { await fn(); await qc.invalidateQueries({ queryKey: key }); } catch (e) { setError(e instanceof Error ? e.message : t('Please try again.', '请重试。')); } finally { setBusy(false); }
  }
  return <div className="grid gap-3">
    <form className="grid gap-2" onSubmit={e => { e.preventDefault(); if (!title.trim() || !body.trim()) return; run(async () => { await create({ data: { clubId, title, body, announcement } }); setTitle(''); setBody(''); setAnnouncement(false); }); }}>
      <input className="rounded-md border border-input bg-background px-3 py-2" aria-label={t('Topic title', '主题标题')} placeholder={t('Topic title', '主题标题')} maxLength={120} value={title} onChange={e => setTitle(e.target.value)} />
      <textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2" aria-label={t('Discussion', '讨论内容')} placeholder={t('Share an update or start a discussion…', '分享动态或发起讨论…')} maxLength={4000} value={body} onChange={e => setBody(e.target.value)} />
      <div className="flex items-center justify-between gap-2">
        {manager ? <label className="flex items-center gap-2 text-sm"><Switch checked={announcement} onCheckedChange={setAnnouncement} />{t('Post as announcement', '作为公告发布')}</label> : <span />}
        <Button type="submit" disabled={busy || !title.trim() || !body.trim()}>{t('Post', '发布')}</Button>
      </div>
    </form>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {forum.isLoading ? <p>{t('Loading…', '加载中…')}</p> : forum.error ? <p role="alert">{forum.error.message}</p> : forum.data!.length ? <ul className="grid gap-2">{forum.data!.map(p => <li key={p.id} className="rounded-md border border-border p-3">
      <div className="flex items-start justify-between gap-2">
        <strong className="flex items-center gap-1">{p.announcement && <Megaphone size={15} className="text-primary" aria-label={t('Announcement', '公告')} />}{p.title}</strong>
        {p.canDelete && <Button size="icon" variant="ghost" aria-label={t('Delete post', '删除帖子')} disabled={busy} onClick={() => run(() => remove({ data: { clubId, postId: p.id } }))}><Trash2 /></Button>}
      </div>
      <p className="whitespace-pre-wrap text-sm">{p.body}</p>
      <small className="text-muted-foreground">{p.name} · {new Date(p.createdAt).toLocaleString()}</small>
    </li>)}</ul> : <p className="text-muted-foreground">{t('No topics yet. Start the first one!', '还没有主题，来发起第一个吧！')}</p>}
  </div>;
}
