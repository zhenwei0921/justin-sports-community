import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Loader2, Send } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PersonLink } from '@/components/person-link';
import { useAccount } from '@/components/account-provider';
import { addComment, listComments } from '@/lib/posts.functions';
import { useCommunityText, useDeviceState, type PostInteraction } from '@/lib/community';
import type { Member, Post } from '@/lib/members';

/** One comments surface for post cards and the Reels bottom drawer; cloud comments always use the active identity. */
export function PostComments({ post, member, open, onOpenChange, sheet = false, inline = false }: { post: Post; member: Member; open: boolean; onOpenChange: (open: boolean) => void; sheet?: boolean; inline?: boolean }) {
  const t = useCommunityText();
  const { requireAccount, account, actor } = useAccount();
  const [interaction, setInteraction] = useDeviceState<PostInteraction>(`justin-post-actions-${post.id}`, {});
  const [comment, setComment] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const client = useQueryClient(); const submit = useServerFn(addComment); const load = useServerFn(listComments);
  const comments = useQuery({ queryKey: ['post-comments', post.id], queryFn: () => load({ data: { postId: post.id } }), enabled: !!post.cloud && (open || inline) });
  async function postComment() {
    if (!requireAccount() || !account || !comment.trim() || busy) return;
    setBusy(true); setError('');
    try {
      if (post.cloud) {
        await submit({ data: { postId: post.id, text: comment.trim(), identity: actor } });
        await Promise.all([client.invalidateQueries({ queryKey: ['post-comments', post.id] }), client.invalidateQueries({ queryKey: ['cloud-posts'] })]);
      } else {
        setInteraction({ ...interaction, comments: [...interaction.comments ?? [], { name: account.profile.name, text: comment.trim() }] });
      }
      setComment('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : t('Please try again.')); }
    finally { setBusy(false); }
  }
  const body = <>
    <div className={`post-comments${sheet ? ' reel-comments-list' : ''}`}>
      {comments.isFetching && post.cloud && <p role="status">{t('Loading…')}</p>}
      {post.cloud ? comments.data?.map(item => <div key={item.id} className="post-comment"><PersonLink id={item.key} name={item.name} avatar={item.avatar} size={32} /><p>{item.text}</p></div>)
        : interaction.comments?.map((item, index) => <p key={index}><strong>{item.name}</strong> {item.text}</p>)}
      {!(post.cloud ? comments.data?.length : interaction.comments?.length) && <p className="text-muted-foreground">{t('No comments yet.')}</p>}
    </div>
    {(error || comments.error) && <p role="alert" className="text-destructive">{error || comments.error?.message}</p>}
    <form className={sheet ? 'reel-comment-form' : 'phase-form'} onSubmit={event => { event.preventDefault(); void postComment(); }}>
      <Input aria-label={t('Write a comment…')} placeholder={t('Write a comment…')} required maxLength={500} value={comment} onChange={event => setComment(event.target.value)} onFocus={event => { if (sheet) window.setTimeout(() => event.currentTarget.scrollIntoView({ block: 'nearest' }), 250); }} />
      <Button type="submit" variant="sport" disabled={busy} aria-label={t('Add comment')}>{busy ? <Loader2 className="animate-spin" /> : <Send />}<span>{t('Add comment')}</span></Button>
    </form>
  </>;
  if (inline) return <section className="post-comments-inline" aria-label={t('Comments')}><h2>{t('Comments')}</h2>{body}</section>;
  if (sheet) return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent side="bottom" className="reel-comments" overlayClassName="reel-comments-overlay"><SheetTitle>{t('Comments')}</SheetTitle><SheetDescription>{member.name}</SheetDescription>{body}</SheetContent></Sheet>;
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="phase-dialog"><DialogTitle>{t('Comments')}</DialogTitle><DialogDescription>{post.cloud ? member.name : t('Local preview')}</DialogDescription>{body}</DialogContent></Dialog>;
}
