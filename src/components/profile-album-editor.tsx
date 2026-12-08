import { useState, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Pencil, ImagePlus, X, Check, Loader2, Type, ArrowRight } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PhotoViewer } from './photo-viewer';
import { useAccount } from './account-provider';
import { memberGroups } from './member-album';
import { loadProfileAlbum, changeProfileAlbum } from '@/lib/profile-album.functions';
import { applyAlbumChanges, albumSourceKey } from '@/lib/profile-management';
import { compressCommunityPhoto } from '@/lib/community-media';
import { supabase } from '@/integrations/supabase/client';
import type { Member, Post } from '@/lib/members';

export function ProfileAlbumEditor({ member, posts, editable, independent = false }: { member: Member; posts: Post[]; editable?: boolean; independent?: boolean }) {
  const { user, account } = useAccount(); const client = useQueryClient();
  const own = editable ?? (!!user && (member.id === user.id || !!account?.identities.some(i => i.id === member.id)));
  const load = useServerFn(loadProfileAlbum); const change = useServerFn(changeProfileAlbum);
  const query = useQuery({ queryKey: ['profile-album', member.id], queryFn: () => load({ data: { profileKey: member.id } }) });
  const [edit, setEdit] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [open, setOpen] = useState<number | null>(null); const [captioning, setCaptioning] = useState<{ sourceKey: string; src: string } | null>(null); const [caption, setCaption] = useState(''); const input = useRef<HTMLInputElement>(null);
  const originals = Array.from(new Map(memberGroups(member, independent ? [] : posts).flatMap(g => g.slides).map(s => [albumSourceKey(s.src), { ...s, sourceKey: albumSourceKey(s.src) }])).values());
  const photos = applyAlbumChanges([...originals, ...(query.data ?? []).filter(s => s.src).map(s => ({ src: s.src, caption: s.caption, sourceKey: s.source_key }))], query.data ?? []);
  async function remove(sourceKey: string) {
    setBusy(true); setError(''); try { await change({ data: { profileKey: member.id, sourceKey, hidden: true } }); await client.invalidateQueries({ queryKey: ['profile-album', member.id] }); }
    catch(e) { setError(e instanceof Error ? e.message : 'Could not save.'); } finally { setBusy(false); }
  }
  async function saveCaption() {
    if (!captioning) return; setBusy(true); setError('');
    try { await change({ data: { profileKey: member.id, sourceKey: captioning.sourceKey, caption: caption.trim(), hidden: false } }); await client.invalidateQueries({ queryKey: ['profile-album', member.id] }); setCaptioning(null); }
    catch(e) { setError(e instanceof Error ? e.message : 'Could not save caption.'); } finally { setBusy(false); }
  }
  async function upload(files: File[]) {
    if (!user) return; setBusy(true); setError('');
    try { for (const file of files) {
      const source = await compressCommunityPhoto(file); const blob = await (await fetch(source)).blob();
      const path = `${user.id}/albums/${crypto.randomUUID()}.jpg`;
      const uploaded = await supabase.storage.from('member-media').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
      if (uploaded.error) throw new Error('Photo upload failed.');
      try { await change({ data: { profileKey: member.id, sourceKey: path, path, caption: '', hidden: false } }); }
      catch(e) { await supabase.storage.from('member-media').remove([path]); throw e; }
    } } catch(e) { setError(e instanceof Error ? e.message : 'Could not upload photos.'); }
    finally { await client.invalidateQueries({ queryKey: ['profile-album', member.id] }); setBusy(false); }
  }
  return <section className="profile-album mt-8"><div className="flex flex-wrap items-center gap-3 mb-4"><h2 className="text-xl font-bold">Album <small className="text-muted-foreground">{photos.length}</small></h2>{member.id === 'lin-yu' && <Button variant="sport" size="sm" asChild><Link to="/lin-yu">Open official album<ArrowRight /></Link></Button>}{own && <Button variant="outline" size="sm" onClick={() => setEdit(!edit)}>{edit ? <Check /> : <Pencil />}{edit ? 'Done' : 'Edit album'}</Button>}{own && edit && <><Button variant="sport" size="sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}Add photos</Button><input ref={input} className="hidden" type="file" aria-label="Add album photos" multiple accept="image/jpeg,image/png,image/webp" onChange={e => { void upload(Array.from(e.target.files ?? [])); e.target.value = ''; }} /></>}</div>
    {(error || query.error) && <p role="alert" className="text-destructive">{error || query.error?.message}</p>}
    {query.isPending ? <Loader2 className="animate-spin" /> : <div className="album-grid">{photos.map((s, i) => <div className="relative" key={s.sourceKey}><Button variant="ghost" className="member-album-photo" aria-label={`Open album photo ${i + 1}`} onClick={() => setOpen(i)}><img src={s.src} alt={s.caption} loading="lazy" /></Button>{edit && <Button variant="destructive" className="absolute top-2 right-2" size="icon" disabled={busy} title="Remove from album" aria-label={`Remove album photo ${i + 1}`} onClick={() => void remove(s.sourceKey)}><X /></Button>}{edit && <><Button variant="outline" size="sm" className="mt-2 w-full" disabled={busy} aria-label={`Edit caption for album photo ${i + 1}`} onClick={() => { setError(''); setCaption(s.caption); setCaptioning({ sourceKey: s.sourceKey, src: s.src }); }}><Type />{s.caption ? 'Edit caption' : 'Add caption'}</Button>{s.caption && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{s.caption}</p>}</>}</div>)}</div>}
    {!query.isPending && !photos.length && <p className="text-muted-foreground">No photos yet.</p>}
    <PhotoViewer photos={photos} index={open} onChange={setOpen} />
    <Dialog open={!!captioning} onOpenChange={o => { if (!o && !busy) setCaptioning(null); }}><DialogContent><DialogTitle>Photo caption</DialogTitle><DialogDescription>Shown in your album only. This does not publish a post.</DialogDescription>
      {captioning && <img src={captioning.src} alt="" className="max-h-56 w-full object-cover rounded-md" />}
      <form className="grid gap-3" onSubmit={e => { e.preventDefault(); void saveCaption(); }}><Input aria-label="Photo caption" maxLength={200} value={caption} onChange={e => setCaption(e.target.value)} placeholder="Write a caption" autoFocus /><small className="text-muted-foreground">{caption.length}/200</small>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <div className="flex gap-3"><Button type="submit" variant="sport" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Check />}Save caption</Button><Button type="button" variant="outline" disabled={busy} onClick={() => setCaptioning(null)}>Cancel</Button></div></form>
    </DialogContent></Dialog>
  </section>;
}