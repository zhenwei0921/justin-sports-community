import { useRef, useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { FrameScrubber } from './frame-scrubber';
import { BgmDrawer } from './bgm-drawer';
import { useDragReorder } from '@/lib/use-drag-reorder';
import { reorder } from '@/lib/post-share';
import { MoreHorizontal, Pencil, Bookmark, Archive, Trash2, RotateCcw, X, ChevronLeft, ChevronRight, ImagePlus, Music2 } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './ui/sheet';
import { LocationPicker } from './location-picker';
import { sports } from '@/lib/catalog';
import { postBackgrounds } from '@/lib/post-backgrounds';
import { useArenaEvents } from '@/lib/phase-two';
import { useNow } from '@/hooks/use-now';
import { eventPhase } from '@/lib/club-schedule';
import { canOpenEvent } from '@/lib/event-registration';
import { isAmbassador, postCategories } from '@/lib/posts';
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
import { MAX_POST_PHOTOS, type Post } from '@/lib/members';
import { useCommunityText, type PostTag } from '@/lib/community';
import { compressCommunityPhoto, readMedia, textPostCover } from '@/lib/community-media';
import { supabase } from '@/integrations/supabase/client';

type EditPhoto = { key: string; src: string; source: 'existing' | 'new'; index?: number };
const initialPhotos = (post: Post): EditPhoto[] => (post.photos ?? []).map((src, index) => ({ key: `existing-${index}`, src, source: 'existing', index }));
const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm' };

export function PostSettings({ post, saved, onSave, onChanged }: { post: Post; saved: boolean; onSave: () => void; onChanged?: (() => void) | undefined }) {
  const { user, actor } = useAccount(); const t = useCommunityText(); const owned = useOwnedPages(); const client = useQueryClient(); const change = useServerFn(managePost);
  const zh = useLang().lang === 'zh'; const L = (en: string, cn: string) => zh ? cn : en;
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null);
  const [sport, setSport] = useState<string>(post.sport); const [category, setCategory] = useState<string>(post.category ?? 'Lifestyle'); const [region, setRegion] = useState<string>(post.region ?? '');
  const [photos, setPhotos] = useState<EditPhoto[]>(() => initialPhotos(post)); const [text, setText] = useState(post.text); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [poster, setPoster] = useState(post.videoPoster ?? ''); const [posterChanged, setPosterChanged] = useState(false);
  const [audio, setAudio] = useState(post.audio ?? ''); const [audioName, setAudioName] = useState(post.audioName ?? ''); const [audioChanged, setAudioChanged] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [background, setBackground] = useState(''); const [recapId, setRecapId] = useState(() => post.tags?.find(x => x.kind === 'recap')?.id ?? '');
  const { events: allEvents } = useArenaEvents(); const nowMs = useNow();
  const drag = useDragReorder((from, to) => setPhotos(current => reorder(current, from, to)));
  const addPhotos = useRef<HTMLInputElement>(null); const replacePhoto = useRef<HTMLInputElement>(null); const replaceAt = useRef<number | null>(null);
  const pickPoster = useRef<HTMLInputElement>(null); const pickAudio = useRef<HTMLInputElement>(null);
  const recapChoices = allEvents.filter(e => e.id === recapId || (canOpenEvent(e) && ['live', 'past'].includes(eventPhase(e.date, nowMs, e.endsAt))));
  const authorKey = post.cloud || isAmbassador(post.memberId) ? post.memberId : 'justin-sports';
  // Only the identity in use manages its own posts and the pages it owns; other identities on the account see no controls.
  if (!user || !canManagePost(authorKey, actor, owned.map(p => p.id))) return null;
  // Opened after the menu has closed: opening a sheet from inside an open menu leaves the page unclickable.
  const later = (open: 'edit' | 'delete') => window.setTimeout(() => setDialog(open), 80);
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  function openEdit() {
    setText(post.text); setSport(post.sport); setCategory(post.category ?? 'Lifestyle'); setRegion(post.region ?? ''); setPhotos(initialPhotos(post));
    setPoster(post.videoPoster ?? ''); setPosterChanged(false); setAudio(post.audio ?? ''); setAudioName(post.audioName ?? ''); setAudioChanged(false); setBackground(''); setRecapId(post.tags?.find(x => x.kind === 'recap')?.id ?? ''); setError(''); later('edit');
  }
  function move(at: number, to: number) {
    setPhotos(current => { const next = [...current]; const [item] = next.splice(at, 1); if (!item) return current; next.splice(to, 0, item); return next; });
  }
  async function upload(source: string, kind: 'photo' | 'audio', uploaded: string[]) {
    if (!user) throw new Error('Sign in to update this post.');
    const blob = await (await fetch(source)).blob(); const extension = extensions[blob.type];
    if (!extension || !blob.type.startsWith(kind === 'photo' ? 'image/' : 'audio/')) throw new Error('Unsupported media format.');
    const path = `${user.id}/posts/${crypto.randomUUID()}.${extension}`;
    const result = await supabase.storage.from('member-media').upload(path, blob, { contentType: blob.type, upsert: false });
    if (result.error) throw new Error('Media upload failed. Please try again.');
    uploaded.push(path); return path;
  }
  async function submit(action: 'edit' | 'archive' | 'restore' | 'delete') {
    setBusy(true); setError(''); const uploaded: string[] = []; let savedSuccessfully = false;
    try {
      let rich = {};
      if (action === 'edit' && post.cloud) {
        const photoItems = [];
        const textOnly = !post.video && photos.length <= 1;
        // A newly chosen text background replaces the generated cover (or creates one when the photo was removed).
        const generated = textOnly && background && text.trim() ? await textPostCover(text.trim(), category, { background, sport }) : '';
        const sourcePhotos: EditPhoto[] = generated ? [{ key: 'bg', src: generated, source: 'new' }] : photos;
        for (const photo of sourcePhotos) {
          if (photo.source === 'existing' && photo.index !== undefined) photoItems.push({ source: 'existing' as const, index: photo.index });
          else photoItems.push({ source: 'new' as const, path: await upload(photo.src, 'photo', uploaded) });
        }
        const videoPoster = posterChanged ? (poster ? await upload(poster, 'photo', uploaded) : '') : undefined;
        const audioPath = audioChanged ? (audio ? await upload(audio, 'audio', uploaded) : '') : undefined;
        const otherTags = (post.tags ?? []).filter(x => x.kind !== 'recap' && !(generated && x.kind === 'bg'));
        const tags: PostTag[] = [...otherTags, ...(recapId ? [{ kind: 'recap' as const, id: recapId }] : []), ...(generated ? [{ kind: 'bg' as const, id: background }] : [])];
        rich = { sport, category: category as (typeof postCategories)[number], region: findCity(region)?.name ?? region, photoItems, tags,
          ...(videoPoster !== undefined ? { videoPoster } : {}), ...(audioPath !== undefined ? { audio: audioPath, audioName: audioPath ? audioName : '' } : {}) };
      }
      await change({ data: { postId: post.id, action, ...(action === 'edit' ? { text, ...rich } : {}) } });
      savedSuccessfully = true;
      await Promise.all(['cloud-posts','seed-post-states','archived-posts'].map(key => client.invalidateQueries({ queryKey: [key] })));
      setDialog(null); onChanged?.();
    } catch(e) { setError(e instanceof Error ? e.message : 'Could not update post.'); }
    finally { if (!savedSuccessfully && uploaded.length) await supabase.storage.from('member-media').remove(uploaded); setBusy(false); }
  }
  async function photoFiles(event: ChangeEvent<HTMLInputElement>, replacing: boolean) {
    const files = Array.from(event.target.files ?? []); event.target.value = '';
    const at = replaceAt.current; replaceAt.current = null;
    if (!files.length || (replacing && (at === null || !photos[at]))) return;
    setBusy(true); setError('');
    try {
      if (replacing && at !== null) {
        const src = await compressCommunityPhoto(files[0] as File);
        setPhotos(current => current.map((photo, index) => index === at ? { key: crypto.randomUUID(), src, source: 'new' } : photo));
      } else {
        const available = Math.max(0, MAX_POST_PHOTOS - photos.length);
        const added = await Promise.all(files.filter(file => file.type.startsWith('image/')).slice(0, available).map(compressCommunityPhoto));
        setPhotos(current => [...current, ...added.map(src => ({ key: crypto.randomUUID(), src, source: 'new' as const }))]);
      }
    } catch { setError(L('Could not read this photo.', '无法读取这张照片。')); }
    finally { setBusy(false); }
  }
  async function posterFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    setBusy(true); setError('');
    try { setPoster(await compressCommunityPhoto(file)); setPosterChanged(true); }
    catch { setError(L('Could not read this cover.', '无法读取这张封面。')); }
    finally { setBusy(false); }
  }
  async function audioFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    if (!file.type.startsWith('audio/')) { setError(L('Choose a valid audio file.', '请选择有效的音频文件。')); return; }
    setBusy(true); setError('');
    try { setAudio(await readMedia(file)); setAudioName(file.name); setAudioChanged(true); }
    catch { setError(L('Could not read this music.', '无法读取这段音乐。')); }
    finally { setBusy(false); }
  }
  const focusField = (element: HTMLElement) => window.setTimeout(() => element.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250);
  return <><DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title="Post settings" aria-label="Post settings" disabled={busy}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
    <DropdownMenuItem onSelect={openEdit}><Pencil />{L('Edit post', '编辑贴文')}</DropdownMenuItem>
    <DropdownMenuItem onSelect={onSave}><Bookmark />{saved ? 'Unsave' : 'Save'}</DropdownMenuItem>
    <DropdownMenuItem onSelect={() => void submit(post.archived ? 'restore' : 'archive')}>{post.archived ? <RotateCcw /> : <Archive />}{post.archived ? 'Restore' : 'Archive'}</DropdownMenuItem>
    <DropdownMenuItem className="text-destructive" onSelect={() => later('delete')}><Trash2 />Delete</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>{error && !dialog && <p role="alert" className="text-destructive">{error}</p>}
    <Dialog open={dialog === 'delete'} onOpenChange={open => { if (!open && !busy) setDialog(null); }}><DialogContent><DialogTitle>Permanently delete this post?</DialogTitle><DialogDescription>This removes the post from your profile, Community and Archive. This cannot be undone. To hide it instead, choose Archive.</DialogDescription>{error && <p role="alert" className="text-destructive">{error}</p>}<div className="flex gap-3"><Button variant="destructive" disabled={busy} onClick={() => void submit('delete')}>{busy ? 'Deleting…' : 'Delete permanently'}</Button><Button variant="outline" disabled={busy} onClick={() => setDialog(null)}>Cancel</Button></div></DialogContent></Dialog>
    <Sheet open={dialog === 'edit'} onOpenChange={open => { if (!open && !busy) setDialog(null); }}><SheetContent side="bottom" className="post-editor" onClick={stop}>
      <SheetTitle>{L('Edit post', '编辑贴文')}</SheetTitle><SheetDescription>{L('Changes update your profile and Community.', '修改会同步到个人主页与广场。')}</SheetDescription>
      <div className="post-editor-body">
        {post.cloud && <div><div className="post-editor-section-head"><p className="post-editor-label">{L('Photos', '照片')} · {photos.length}/{MAX_POST_PHOTOS}</p><Button type="button" variant="outline" size="sm" disabled={busy || photos.length >= MAX_POST_PHOTOS} onClick={() => addPhotos.current?.click()}><ImagePlus />{L('Add photos', '补发照片')}</Button></div>
          <input ref={addPhotos} className="hidden" type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label={L('Add photos to post', '为贴文补发照片')} onChange={e => void photoFiles(e, false)} />
          <input ref={replacePhoto} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" aria-label={L('Replace photo', '更换照片')} onChange={e => void photoFiles(e, true)} />
          {!!photos.length && <div className="post-editor-photos">{photos.map((photo, at) => <div className={`post-editor-photo${drag.over === at ? ' is-drop-target' : ''}`} key={photo.key} {...drag.props(at)}><img src={photo.src} alt={`Photo ${at + 1}`} />{at === 0 && <span className="post-editor-cover">{L('Cover', '封面')}</span>}
            <button type="button" className="pe-replace" aria-label={`Replace photo ${at + 1}`} disabled={busy} onClick={() => { replaceAt.current = at; replacePhoto.current?.click(); }}><ImagePlus size={14} /><span>{L('Replace', '换图')}</span></button>
            <button type="button" className="pe-x" aria-label={`Remove photo ${at + 1}`} disabled={busy} onClick={() => setPhotos(current => current.filter((_, index) => index !== at))}><X size={14} /></button>
            <div className="pe-move">{at > 0 && <button type="button" aria-label={`Move photo ${at + 1} left`} onClick={() => move(at, at - 1)}><ChevronLeft size={14} /></button>}{at < photos.length - 1 && <button type="button" aria-label={`Move photo ${at + 1} right`} onClick={() => move(at, at + 1)}><ChevronRight size={14} /></button>}</div></div>)}</div>}
        </div>}
        {post.cloud && post.video && <div className="post-editor-media"><p className="post-editor-label">{L('Video cover', '视频封面')}</p><video src={post.video} poster={poster || undefined} controls playsInline preload="metadata" /><FrameScrubber src={post.video} remote onCapture={frame => { setPoster(frame); setPosterChanged(true); }} />
          <div className="post-editor-cover-row">{poster ? <img src={poster} alt={L('Selected video cover', '已选视频封面')} /> : <span>{L('First frame will be used automatically.', '将自动使用视频第一帧。')}</span>}<Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => pickPoster.current?.click()}><ImagePlus />{L(poster ? 'Replace cover' : 'Choose cover', poster ? '更换封面' : '选择封面')}</Button>{poster && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setPoster(''); setPosterChanged(true); }}>{L('Use first frame', '使用第一帧')}</Button>}</div>
          <input ref={pickPoster} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" aria-label={L('Choose video cover', '选择视频封面')} onChange={e => void posterFile(e)} />
        </div>}
        <label className="post-editor-label">{L('Caption', '文案')}<Textarea aria-label="Edit caption" rows={4} maxLength={1500} value={text} onChange={e => setText(e.target.value)} onFocus={e => focusField(e.currentTarget)} /><span className="text-xs text-muted-foreground">{text.length}/1500</span></label>
        {post.cloud && <><div className="phase-form-row post-editor-selects"><label className="post-editor-label">{L('Sport', '运动')}<select value={sport} onChange={e => setSport(e.target.value)}>{sports.map(s => <option key={s.id} value={s.id}>{zh && s.zh ? s.zh : s.name}</option>)}</select></label>
            <label className="post-editor-label">{L('Category', '分类')}<select value={category} onChange={e => setCategory(e.target.value)}>{postCategories.filter(c => c !== 'AI Ambassador' || isAmbassador(post.memberId)).map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label></div>
          {!post.video && photos.length <= 1 && <div className="composer-backgrounds" role="radiogroup" aria-label={L('Text background', '文字背景')}><span>{L('Text background (replaces the generated cover)', '文字背景（会替换自动生成的封面）')}</span><div>{postBackgrounds.map(b => <button type="button" key={b.id} role="radio" aria-checked={background === b.id} aria-label={zh ? b.zh : b.en} className={background === b.id ? 'is-active' : ''} style={{ backgroundImage: b.id === 'photo' && sports.find(x => x.id === sport)?.image ? `linear-gradient(160deg, rgb(8 16 12 / 45%), rgb(8 16 12 / 70%)), url(${sports.find(x => x.id === sport)?.image})` : `linear-gradient(150deg, ${b.colors[0]}, ${b.colors[1]})` }} onClick={() => setBackground(b.id)}><small>{zh ? b.zh : b.en}</small></button>)}</div></div>}
          {(recapChoices.length > 0 || recapId) && <label className="post-editor-label">{L('Link to an event (photo recap)', '关联活动（返图）')}<select value={recapId} onChange={e => setRecapId(e.target.value)} aria-label={L('Link to an event', '关联活动')}><option value="">{L('Not linked', '不关联')}</option>{recapChoices.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select></label>}
          <p className="post-editor-label">{L('Location', '地点')}</p><LocationPicker value={region} onChange={setRegion} zh={zh} allowAnywhere={false} citiesOnly />
          <div className="post-editor-media"><div className="post-editor-section-head"><p className="post-editor-label">{L('Background music', '背景音乐')}</p><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setMusicOpen(true)}><Music2 />{L(audio ? 'Replace music' : 'Add music', audio ? '更换音乐' : '添加音乐')}</Button></div>
            {audio && <><audio className="post-editor-audio" src={audio} controls preload="metadata" /><div className="post-editor-audio-name"><span>{audioName || L('Current music', '当前音乐')}</span><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => { setAudio(''); setAudioName(''); setAudioChanged(true); }}>{L('Remove music', '移除音乐')}</Button></div></>}
            <input ref={pickAudio} className="hidden" type="file" accept="audio/*" aria-label={L('Choose background music', '选择背景音乐')} onChange={e => void audioFile(e)} />
          </div></>}
      </div>
      <BgmDrawer open={musicOpen} onOpenChange={setMusicOpen} onPick={(source, name) => { setAudio(source); setAudioName(name); setAudioChanged(true); }} />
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
