import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { MoreHorizontal, Pencil, Bookmark, Archive, Trash2, RotateCcw, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './ui/sheet';
import { LocationPicker } from './location-picker';
import { sports } from '@/lib/catalog';
import { postCategories } from '@/lib/posts';
import { findCity } from '@/lib/geo';
import { useLang } from '@/lib/i18n';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from './ui/dropdown-menu';
import { useAccount } from './account-provider';
import { managePost } from '@/lib/post-management.functions';
import { useOwnedPages } from '@/lib/publish-as';
import { canManagePost } from '@/lib/profile-management';
import type { Post } from '@/lib/members';
import { useCommunityText } from '@/lib/community';

export function PostSettings({ post, saved, onSave, onChanged }: { post: Post; saved: boolean; onSave: () => void; onChanged?: (() => void) | undefined }) {
  const { user, actor } = useAccount(); const t = useCommunityText(); const owned = useOwnedPages(); const client = useQueryClient(); const change = useServerFn(managePost);
  const zh = useLang().lang === 'zh'; const L = (en: string, cn: string) => zh ? cn : en;
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);
  const [sport, setSport] = useState<string>(post.sport); const [category, setCategory] = useState<string>(post.category ?? 'Lifestyle'); const [region, setRegion] = useState<string>(post.region ?? ''); const [order, setOrder] = useState<number[]>([]); const [text, setText] = useState(post.text); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const authorKey = post.cloud || post.memberId === 'lin-yu' ? post.memberId : 'justin-sports';
  // Only the identity in use manages its own posts and the pages it owns; other identities on the account see no controls.
  if (!user || !canManagePost(authorKey, actor, owned.map(p => p.id))) return null;
  // Opened after the menu has closed: opening a sheet from inside an open menu leaves the page unclickable.
  const later = (open: 'edit' | 'delete') => window.setTimeout(() => setDialog(open), 80);
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  async function submit(action: 'edit' | 'archive' | 'restore' | 'delete') {
    setBusy(true); setError('');
    const photos = post.photos ?? [];
    const rich = action === 'edit' && post.cloud ? { sport, category: category as (typeof postCategories)[number], region: findCity(region)?.name ?? region, ...(order.join() !== photos.map((_, i) => i).join() ? { photoOrder: order } : {}) } : {};
    try { await change({ data: { postId: post.id, action, ...(action === 'edit' ? { text, ...rich } : {}) } });
      await Promise.all(['cloud-posts','seed-post-states','archived-posts'].map(key => client.invalidateQueries({ queryKey: [key] })));
      setDialog(null); onChanged?.();
    } catch(e) { setError(e instanceof Error ? e.message : 'Could not update post.'); } finally { setBusy(false); }
  }
  return <><DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title="Post settings" aria-label="Post settings" disabled={busy}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    <DropdownMenuItem onSelect={() => { setText(post.text); setSport(post.sport); setCategory(post.category ?? 'Lifestyle'); setRegion(post.region ?? ''); setOrder((post.photos ?? []).map((_, i) => i)); later('edit'); }}><Pencil />{L('Edit post', '编辑贴文')}</DropdownMenuItem>
    <DropdownMenuItem onSelect={onSave}><Bookmark />{saved ? 'Unsave' : 'Save'}</DropdownMenuItem>
    <DropdownMenuItem onSelect={() => void submit(post.archived ? 'restore' : 'archive')}>{post.archived ? <RotateCcw /> : <Archive />}{post.archived ? 'Restore' : 'Archive'}</DropdownMenuItem>
    <DropdownMenuItem className="text-destructive" onSelect={() => later('delete')}><Trash2 />Delete</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>{error && <p role="alert" className="text-destructive">{error}</p>}
    <Dialog open={dialog === 'delete'} onOpenChange={open => { if (!open && !busy) setDialog(null); }}><DialogContent><DialogTitle>Permanently delete this post?</DialogTitle><DialogDescription>This removes the post from your profile, Community and Archive. This cannot be undone. To hide it instead, choose Archive.</DialogDescription>{error && <p role="alert" className="text-destructive">{error}</p>}<div className="flex gap-3"><Button variant="destructive" disabled={busy} onClick={() => void submit('delete')}>{busy ? 'Deleting…' : 'Delete permanently'}</Button><Button variant="outline" disabled={busy} onClick={() => setDialog(null)}>Cancel</Button></div></DialogContent></Dialog>
    <Sheet open={dialog === 'edit'} onOpenChange={open => { if (!open && !busy) setDialog(null); }}><SheetContent side="bottom" className="post-editor" onTouchStart={stop} onTouchEnd={stop} onClick={stop}>
      <SheetTitle>{L('Edit post', '编辑贴文')}</SheetTitle><SheetDescription>{L('Changes update your profile and Community.', '修改会同步到个人主页与广场。')}</SheetDescription>
      <div className="post-editor-body">
        {post.cloud && order.length > 0 && <div><p className="post-editor-label">{L('Photos', '照片')} · {order.length}</p><div className="post-editor-photos">{order.map((i, at) => <div className="post-editor-photo" key={i}><img src={post.photos?.[i]} alt={`Photo ${at + 1}`} />{at === 0 && <span className="post-editor-cover">{L('Cover', '封面')}</span>}
          <button type="button" className="pe-x" aria-label={`Remove photo ${at + 1}`} onClick={() => setOrder(o => o.filter(x => x !== i))}><X size={14} /></button>
          <div className="pe-move">{at > 0 && <button type="button" aria-label={`Move photo ${at + 1} left`} onClick={() => setOrder(o => { const n = [...o]; [n[at - 1], n[at]] = [n[at] as number, n[at - 1] as number]; return n; })}><ChevronLeft size={14} /></button>}{at < order.length - 1 && <button type="button" aria-label={`Move photo ${at + 1} right`} onClick={() => setOrder(o => { const n = [...o]; [n[at + 1], n[at]] = [n[at] as number, n[at + 1] as number]; return n; })}><ChevronRight size={14} /></button>}</div></div>)}</div></div>}
        <label className="post-editor-label">{L('Caption', '文案')}<Textarea aria-label="Edit caption" rows={4} maxLength={1500} value={text} onChange={e => setText(e.target.value)} /><span className="text-xs text-muted-foreground">{text.length}/1500</span></label>
        {post.cloud && <><p className="post-editor-label">{L('Category', '分类')}</p><div className="post-editor-pills">{postCategories.filter(c => c !== 'AI Ambassador' || post.memberId === 'lin-yu').map(c => <button type="button" key={c} className={c === category ? 'active' : ''} onClick={() => setCategory(c)}>{t(c)}</button>)}</div>
          <p className="post-editor-label">{L('Sport', '运动')}</p><div className="post-editor-pills">{sports.map(s => <button type="button" key={s.id} className={s.id === sport ? 'active' : ''} onClick={() => setSport(s.id)}>{zh && s.zh ? s.zh : s.name}</button>)}</div>
          <p className="post-editor-label">{L('Location', '地点')}</p><LocationPicker value={region} onChange={setRegion} zh={zh} allowAnywhere={false} citiesOnly /></>}
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="post-editor-actions"><Button variant="outline" disabled={busy} onClick={() => setDialog(null)}>{L('Cancel', '取消')}</Button><Button variant="sport" disabled={busy} onClick={() => void submit('edit')}>{busy ? L('Saving…', '保存中…') : L('Save changes', '保存修改')}</Button></div>
    </SheetContent></Sheet>
  </>;
}

/** Visible restore action for the owner's Archive view: returns the post to the profile and Community. */
export function RestorePostButton({ post }: { post: Post }) {
  const client = useQueryClient(); const change = useServerFn(managePost);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function restore() {
    setBusy(true); setError('');
    try { await change({ data: { postId: post.id, action: 'restore' } });
      await Promise.all(['cloud-posts','seed-post-states','archived-posts'].map(key => client.invalidateQueries({ queryKey: [key] })));
    } catch(e) { setError(e instanceof Error ? e.message : 'Could not restore post.'); setBusy(false); }
  }
  return <div className="mt-2 grid gap-1"><Button variant="sport" size="sm" disabled={busy} onClick={() => void restore()}><RotateCcw />{busy ? 'Restoring…' : 'Restore to profile'}</Button>{error && <p role="alert" className="text-destructive text-sm">{error}</p>}</div>;
}
