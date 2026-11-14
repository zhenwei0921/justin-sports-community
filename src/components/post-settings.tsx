import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { MoreHorizontal, Pencil, Bookmark, Archive, Trash2, RotateCcw } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from './ui/dropdown-menu';
import { useAccount } from './account-provider';
import { managePost } from '@/lib/post-management.functions';
import { canManagePost } from '@/lib/profile-management';
import type { Post } from '@/lib/members';

export function PostSettings({ post, saved, onSave, onChanged }: { post: Post; saved: boolean; onSave: () => void; onChanged?: (() => void) | undefined }) {
  const { user, actor } = useAccount(); const client = useQueryClient(); const change = useServerFn(managePost);
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null); const [text, setText] = useState(post.text); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const authorKey = post.cloud || post.memberId === 'lin-yu' ? post.memberId : 'justin-sports';
  // Only the identity in use manages its own posts; other identities on the same account are separate users.
  if (!user || authorKey !== actor || !canManagePost(authorKey, user.id, [actor])) return null;
  async function submit(action: 'edit' | 'archive' | 'restore' | 'delete') {
    setBusy(true); setError('');
    try { await change({ data: { postId: post.id, action, ...(action === 'edit' ? { text } : {}) } });
      await Promise.all(['cloud-posts','seed-post-states','archived-posts'].map(key => client.invalidateQueries({ queryKey: [key] })));
      setDialog(null); onChanged?.();
    } catch(e) { setError(e instanceof Error ? e.message : 'Could not update post.'); } finally { setBusy(false); }
  }
  return <><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title="Post settings" aria-label="Post settings" disabled={busy}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    <DropdownMenuItem onSelect={() => { setText(post.text); setDialog('edit'); }}><Pencil />Edit caption</DropdownMenuItem>
    <DropdownMenuItem onSelect={onSave}><Bookmark />{saved ? 'Unsave' : 'Save'}</DropdownMenuItem>
    <DropdownMenuItem onSelect={() => void submit(post.archived ? 'restore' : 'archive')}>{post.archived ? <RotateCcw /> : <Archive />}{post.archived ? 'Restore' : 'Archive'}</DropdownMenuItem>
    <DropdownMenuItem className="text-destructive" onSelect={() => setDialog('delete')}><Trash2 />Delete</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>{error && <p role="alert" className="text-destructive">{error}</p>}
    <Dialog open={!!dialog} onOpenChange={open => { if (!open && !busy) setDialog(null); }}><DialogContent><DialogTitle>{dialog === 'edit' ? 'Edit caption' : 'Permanently delete this post?'}</DialogTitle><DialogDescription>{dialog === 'edit' ? 'Caption' : 'This removes the post from your profile, Community and Archive. This cannot be undone. To hide it instead, choose Archive.'}</DialogDescription>{dialog === 'edit' && <Textarea aria-label="Edit caption" rows={5} maxLength={1500} value={text} onChange={e => setText(e.target.value)} />}{error && <p role="alert" className="text-destructive">{error}</p>}<div className="flex gap-3"><Button variant={dialog === 'delete' ? 'destructive' : 'sport'} disabled={busy} onClick={() => void submit(dialog === 'delete' ? 'delete' : 'edit')}>{dialog === 'delete' ? (busy ? 'Deleting…' : 'Delete permanently') : 'Save changes'}</Button><Button variant="outline" disabled={busy} onClick={() => setDialog(null)}>Cancel</Button></div></DialogContent></Dialog>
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
