import { PublishAsSelect, usePublishAuthor } from '@/lib/publish-as';
import { canPostInCategory } from '@/lib/posts';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Film, Music2, X, Plus, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { FrameScrubber } from '@/components/frame-scrubber';
import { BgmDrawer } from '@/components/bgm-drawer';
import { useDragReorder } from '@/lib/use-drag-reorder';
import { reorder } from '@/lib/post-share';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { communityCategories, communityPostSchema, useCommunityText, type CommunityCategory, type PostTag } from '@/lib/community';
import { postBackgrounds } from '@/lib/post-backgrounds';
import { compressCommunityPhoto, readMedia, textPostCover, videoCover } from '@/lib/community-media';
import { sports } from '@/lib/catalog';
import { arenaEvents, merchants } from '@/lib/catalog';
import { findCity } from '@/lib/geo';
import { LocationPicker } from '@/components/location-picker';
import { merchantOffers, useArenaEvents } from '@/lib/phase-two';
import { useNow } from '@/hooks/use-now';
import { eventPhase } from '@/lib/club-schedule';
import { canOpenEvent } from '@/lib/event-registration';
import { MAX_POST_PHOTOS, useCommunity } from '@/lib/members';

import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';

export function CommunityComposer({ open: controlledOpen, onOpenChange, hideTrigger = false, recapEvent }: { open?: boolean; onOpenChange?: (open: boolean) => void; hideTrigger?: boolean; recapEvent?: { id: string; title: string } } = {}) {
  const t = useCommunityText();
  const zh = useLang().lang === 'zh';
  const { requireAccount, account, identity } = useAccount();
  const { addPost } = useCommunity();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => { if (controlledOpen === undefined) setInternalOpen(next); onOpenChange?.(next); };
  const [text, setText] = useState('');
  const [sport, setSport] = useState<string>('running');
  const [category, setCategory] = useState<CommunityCategory>('Lifestyle');
  const author = usePublishAuthor();
  useEffect(() => { if (!canPostInCategory(category, author)) setCategory('Lifestyle'); }, [author, category]);
  const [city, setCity] = useState('my-kl');
  const [photos, setPhotos] = useState<string[]>([]);
  const [video, setVideo] = useState<string>();
  const [cover, setCover] = useState<string>();
  const [customCover, setCustomCover] = useState(false);
  const [audio, setAudio] = useState<string>();
  const [audioName, setAudioName] = useState('');
  const [tags, setTags] = useState<PostTag[]>([]);
  const [background, setBackground] = useState<string>('photo');
  const [recapId, setRecapId] = useState('');
  const { events: allEvents } = useArenaEvents(); const nowMs = useNow();
  // Event recap (photo return): an explicit choice of one event that has already started. Nothing is matched by date.
  const recapChoices = allEvents.filter(e => canOpenEvent(e) && ['live', 'past'].includes(eventPhase(e.date, nowMs, e.endsAt)));
  const recapTag: PostTag[] = recapEvent ? [{ kind: 'recap', id: recapEvent.id }] : recapId ? [{ kind: 'recap', id: recapId }] : [];
  const [busy, setBusy] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [error, setError] = useState('');
  const movePhoto = (from: number, to: number) => setPhotos(p => reorder(p, from, to));
  const drag = useDragReorder(movePhoto);
  const choices = [
    ...merchants.map(m => ({ key: `merchant:${m.id}`, label: m.name })),
    ...arenaEvents.map(e => ({ key: `event:${e.id}`, label: e.title })),
    ...merchantOffers.filter(o => o.kind === 'product').map(o => ({ key: `product:${o.id}`, label: `${merchants.find(m => m.id === o.merchantId)?.name} · ${o.title}` })),
  ];
  async function upload(e: ChangeEvent<HTMLInputElement>, kind: 'photos' | 'video' | 'audio') {
    const files = Array.from(e.target.files ?? []); e.target.value = '';
    if (!files.length) return;
    setBusy(true); setError('');
    try {
      if (kind === 'photos') {
        const images = files.filter(f => f.type.startsWith('image/')).slice(0, MAX_POST_PHOTOS - photos.length);
        const processed = await Promise.all(images.map(compressCommunityPhoto));
        setPhotos(previous => [...previous, ...processed]);
      } else {
        const file = files[0]; if (!file || !file.type.startsWith(kind === 'audio' ? 'audio/' : 'video/')) throw new Error('Choose valid media.');
        const source = await readMedia(file);
        if (kind === 'video') { setVideo(source); setCustomCover(false); setCover(await videoCover(file)); }
        else { setAudio(source); setAudioName(file.name); }
      }
    } catch { setError(t('Could not read this media.')); }
    finally { setBusy(false); }
  }
  async function pickCover(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setBusy(true); setError('');
    try { setCover(await compressCommunityPhoto(file)); setCustomCover(true); }
    catch { setError(t('Could not read this media.')); }
    finally { setBusy(false); }
  }
  async function submit(e: FormEvent) {
    e.preventDefault(); if (!requireAccount()) return; setError('');
    if (!communityPostSchema.safeParse({ text, photos, video }).success) { setError(t('Add text, photos or a video.')); return; }
    setBusy(true);
    try {
      const image = photos[0] ?? cover ?? (!video ? await textPostCover(text.trim(), category, { background, sport }) : undefined);
      // The video cover is metadata, not an extra photo: one selected photo + one video always makes two slides.
      await addPost({ text: text.trim(), sport, category, region: findCity(city)?.name ?? city, photos: photos.length ? photos : !video && image ? [image] : [], ...(image ? { image } : {}), ...(video ? { video, ...(cover ? { videoPoster: cover } : {}) } : {}), ...(audio ? { audio, audioName } : {}), tags: [...tags, ...recapTag, ...(!photos.length && !video && background !== 'photo' ? [{ kind: 'bg' as const, id: background }] : [])] });
      setOpen(false); setText(''); setPhotos([]); setVideo(undefined); setCover(undefined); setCustomCover(false); setAudio(undefined); setAudioName(''); setTags([]); setRecapId('');
    } catch (e) { setError(e instanceof Error ? e.message : t('Could not publish. Please try again.')); }
    finally { setBusy(false); }
  }
  return <>
    {!hideTrigger && <Button variant="sport" onClick={() => { if (requireAccount()) { setOpen(true); setError(''); } }}><Plus size={18} />{t('Create post')}</Button>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="phase-dialog community-composer">
      <DialogTitle>{t('Create post')}</DialogTitle>
      <DialogDescription>{identity === 'lin-yu' || identity === 'jia-xin' || identity === 'justin-sports' ? account?.identities.find(i => i.id === identity)?.name : account?.profile.name}</DialogDescription>
      <form className="phase-form" onSubmit={submit}><PublishAsSelect />
        <label>{t('Caption')}<Textarea value={text} onChange={e => setText(e.target.value)} maxLength={1500} rows={4} placeholder={t('Share a moment…')} /></label>
        {!photos.length && !video && <div className="composer-backgrounds" role="radiogroup" aria-label={zh ? '文字背景' : 'Text background'}><span>{zh ? '文字背景（没有照片时使用）' : 'Background (used when there is no photo)'}</span><div>{postBackgrounds.map(b => <button type="button" key={b.id} role="radio" aria-checked={background === b.id} aria-label={zh ? b.zh : b.en} className={background === b.id ? 'is-active' : ''} style={{ backgroundImage: b.id === 'photo' && sports.find(s => s.id === sport)?.image ? `linear-gradient(160deg, rgb(8 16 12 / 45%), rgb(8 16 12 / 70%)), url(${sports.find(s => s.id === sport)?.image})` : `linear-gradient(150deg, ${b.colors[0]}, ${b.colors[1]})` }} onClick={() => setBackground(b.id)}><small>{zh ? b.zh : b.en}</small></button>)}</div></div>}
        <div className="phase-form-row"><label>{t('Sport')}<select value={sport} onChange={e => setSport(e.target.value)}>{sports.map(c => <option key={c.id} value={c.id}>{t(c.name)}</option>)}</select></label><label>{t('Category')}<select value={category} onChange={e => setCategory(e.target.value as CommunityCategory)}>{communityCategories.filter(c => c !== 'All' && canPostInCategory(c, author)).map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label></div>
        <label>{t('City')}<LocationPicker value={city} onChange={setCity} zh={zh} allowAnywhere={false} citiesOnly label={t('City')} /></label>
        <div className="community-upload-tools">
          <label title={t('Photos')}><ImagePlus size={20} /><span>{photos.length}/{MAX_POST_PHOTOS}</span><input type="file" multiple accept="image/*" aria-label={t('Add photos')} disabled={busy || photos.length >= MAX_POST_PHOTOS} onChange={e => upload(e, 'photos')} /></label>
          <label title={t('Video')}><Film size={20} /><span>{t('Video')}</span><input type="file" accept="video/*" aria-label={t('Video')} disabled={busy} onChange={e => upload(e, 'video')} /></label>
          <button type="button" className="composer-tool-button" title={t('Background music')} disabled={busy} onClick={() => setMusicOpen(true)}><Music2 size={20} /><span>{t('Music')}</span></button>
        </div>
        {!!photos.length && <div className="composer-photos">{photos.map((src, i) => <figure key={src.slice(-40) + i} className={drag.over === i ? 'is-drop-target' : undefined} {...drag.props(i)}><img src={src} alt="" draggable={false} /><Button type="button" variant="ghost" size="icon" aria-label={`${t('Remove photo')} ${i + 1}`} onClick={() => setPhotos(previous => previous.filter((_, j) => i !== j))}><X size={14} /></Button><span className="composer-photo-move">{i > 0 && <button type="button" aria-label={`${zh ? '前移' : 'Move earlier'} ${i + 1}`} onClick={() => movePhoto(i, i - 1)}><ChevronLeft size={14} /></button>}{i < photos.length - 1 && <button type="button" aria-label={`${zh ? '后移' : 'Move later'} ${i + 1}`} onClick={() => movePhoto(i, i + 1)}><ChevronRight size={14} /></button>}</span></figure>)}</div>}
        {video && <div className="composer-media"><video src={video} controls preload="metadata" /><FrameScrubber src={video} onCapture={frame => { setCover(frame); setCustomCover(true); }} /><div className="composer-cover">{cover && <figure><img src={cover} alt="" /><figcaption>{zh ? (customCover ? '自选封面' : '自动封面（第 1 帧）') : (customCover ? 'Your cover' : 'Auto cover (first frame)')}</figcaption></figure>}<label className="composer-cover-pick"><ImagePlus size={16} />{zh ? '选择封面' : 'Choose cover'}<input type="file" accept="image/*" className="sr-only" aria-label={zh ? '选择视频封面' : 'Choose video cover'} disabled={busy} onChange={pickCover} /></label></div><Button type="button" variant="outline" onClick={() => { setVideo(undefined); setCover(undefined); setCustomCover(false); }}>{t('Remove')} {t('Video')}</Button></div>}
        {audio && <div className="composer-media"><audio src={audio} controls preload="metadata" /><Button type="button" variant="outline" onClick={() => { setAudio(undefined); setAudioName(''); }}>{t('Remove')} {t('Music')}</Button></div>}
        {recapEvent ? <p className="post-editor-label"><CalendarDays size={14} /> {zh ? '活动返图' : 'Event recap'}: <strong>{recapEvent.title}</strong></p>
          : recapChoices.length > 0 && <label>{zh ? '关联活动（返图）' : 'Link to an event (photo recap)'}<select value={recapId} onChange={e => setRecapId(e.target.value)} aria-label={zh ? '关联活动' : 'Link to an event'}><option value="">{zh ? '不关联' : 'Not linked'}</option>{recapChoices.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select></label>}
        <label>{t('Quick tags')}<select value="" onChange={e => { const [kind, id] = e.target.value.split(':'); if (id && (kind === 'merchant' || kind === 'event' || kind === 'product') && !tags.some(tag => tag.id === id)) setTags(previous => [...previous, { kind, id }]); }}><option value="">{t('Choose a tag')}</option>{choices.map(c => <option key={c.key} value={c.key}>{t(c.label)}</option>)}</select></label>
        <div className="post-tags">{tags.map(tag => <Button type="button" variant="outline" key={tag.id} onClick={() => setTags(previous => previous.filter(x => x.id !== tag.id))}>{choices.find(c => c.key === `${tag.kind}:${tag.id}`)?.label}<X size={14} /></Button>)}</div>
        <BgmDrawer open={musicOpen} onOpenChange={setMusicOpen} onPick={(source, name) => { setAudio(source); setAudioName(name); }} />
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Button variant="sport" type="submit" disabled={busy}>{t(busy ? 'Processing…' : 'Publish')}</Button>
      </form>
    </DialogContent></Dialog>
  </>;
}