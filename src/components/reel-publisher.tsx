import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Film, Music2, X, Scissors, ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PublishAsSelect, usePublishAuthor } from '@/lib/publish-as';
import { canPostInCategory } from '@/lib/posts';
import { sports } from '@/lib/catalog';
import { findCity } from '@/lib/geo';
import { LocationPicker } from '@/components/location-picker';
import { useCommunity } from '@/lib/members';
import { useAccount } from '@/components/account-provider';
import { useLang } from '@/lib/i18n';
import { readMedia, videoCover } from '@/lib/community-media';
import { MAX_REEL_BYTES, MAX_REEL_SECONDS, clampTrim, frameAt, needsTrim, pickRecorderType, trimVideo } from '@/lib/reel-edit';

/** The dedicated Reels publisher: pick a video, trim it, choose a cover frame, add music and caption, publish. */
export function ReelPublisher({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const zh = useLang().lang === 'zh'; const L = (en: string, cn: string) => zh ? cn : en;
  const { requireAccount, account, identity } = useAccount();
  const { addPost } = useCommunity(); const author = usePublishAuthor();
  const preview = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File>(); const [src, setSrc] = useState('');
  const [duration, setDuration] = useState(0); const [start, setStart] = useState(0); const [end, setEnd] = useState(0);
  const [cover, setCover] = useState<string>(); const [coverAt, setCoverAt] = useState(0);
  const [audio, setAudio] = useState<string>(); const [audioName, setAudioName] = useState('');
  const [text, setText] = useState(''); const [sport, setSport] = useState<string>('running'); const [city, setCity] = useState('my-kl');
  const [busy, setBusy] = useState(false); const [progress, setProgress] = useState(0); const [stage, setStage] = useState(''); const [error, setError] = useState('');
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  const reset = () => { setFile(undefined); setSrc(''); setDuration(0); setStart(0); setEnd(0); setCover(undefined); setCoverAt(0); setAudio(undefined); setAudioName(''); setText(''); setProgress(0); setStage(''); setError(''); };
  const close = (next: boolean) => { if (busy) return; if (!next) reset(); onOpenChange(next); };
  async function pickVideo(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    if (!f.type.startsWith('video/')) { setError(L('Choose a video file.', '请选择视频文件。')); return; }
    if (f.size > MAX_REEL_BYTES) { setError(L('This video is over 200 MB. Please choose a smaller one.', '视频超过 200 MB，请选择更小的视频。')); return; }
    setError(''); setFile(f); setSrc(URL.createObjectURL(f)); setCover(await videoCover(f));
  }
  function loaded() {
    const v = preview.current; if (!v) return; const d = v.duration;
    if (!Number.isFinite(d)) { setError(L('Could not read this video.', '无法读取这个视频。')); return; }
    setDuration(d); setStart(0); setEnd(Math.min(d, MAX_REEL_SECONDS)); setCoverAt(0);
  }
  const setRange = (s: number, e: number) => { const r = clampTrim(s, e, duration); setStart(r.start); setEnd(r.end); if (preview.current) preview.current.currentTime = r.start; };
  async function grabCover(time: number) { setCoverAt(time); const v = preview.current; if (!v) return; const frame = await frameAt(v, time); if (frame) setCover(frame); }
  async function pickAudio(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    if (!f.type.startsWith('audio/')) { setError(L('Choose a valid audio file.', '请选择有效的音频文件。')); return; }
    try { setAudio(await readMedia(f)); setAudioName(f.name); } catch { setError(L('Could not read this music.', '无法读取这段音乐。')); }
  }
  async function submit(ev: FormEvent) {
    ev.preventDefault(); if (!file || busy || !requireAccount()) return; setError('');
    const trim = needsTrim(start, end, duration);
    if (trim && !pickRecorderType()) { setError(L('This browser cannot trim videos. Reset the range to publish the full video, or use Chrome or Safari 16+.', '此浏览器不支持裁切。请恢复完整时长再发布，或使用 Chrome / Safari 16+。')); return; }
    if (!trim && duration > MAX_REEL_SECONDS + 0.5) { setError(L(`Reels can be up to ${MAX_REEL_SECONDS} seconds. Trim the video first.`, `Reels 最长 ${MAX_REEL_SECONDS} 秒，请先裁切。`)); return; }
    setBusy(true);
    try {
      setStage(L('Preparing video…', '处理视频中…'));
      const video = trim ? await trimVideo(file, start, end, setProgress) : await readMedia(file);
      setStage(L('Publishing…', '发布中…')); setProgress(1);
      const category = canPostInCategory('Lifestyle', author) ? 'Lifestyle' : 'Training';
      await addPost({ text: text.trim(), sport, category, region: findCity(city)?.name ?? city, photos: [], ...(cover ? { image: cover, videoPoster: cover } : {}), video, ...(audio ? { audio, audioName } : {}), tags: [{ kind: 'reel', id: 'reel' }] });
      reset(); onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error && e.message === 'unsupported' ? L('This browser cannot trim videos.', '此浏览器不支持裁切。') : e instanceof Error && e.message ? e.message : L('Could not publish. Please try again.', '发布失败，请重试。'));
    } finally { setBusy(false); setStage(''); }
  }
  const name = identity === 'lin-yu' || identity === 'jia-xin' || identity === 'justin-sports' ? account?.identities.find(i => i.id === identity)?.name : account?.profile.name;
  const trimmed = duration > 0 && needsTrim(start, end, duration);
  return <Dialog open={open} onOpenChange={close}><DialogContent className="phase-dialog community-composer reel-publisher">
    <DialogTitle>{L('Publish a Reel', '发布 Reels')}</DialogTitle>
    <DialogDescription>{name}</DialogDescription>
    <form className="phase-form" onSubmit={submit}><PublishAsSelect />
      {!file ? <label className="reel-pick"><Film size={28} /><strong>{L('Choose a video', '选择视频')}</strong><small>{L(`Up to ${MAX_REEL_SECONDS}s · 200 MB`, `最长 ${MAX_REEL_SECONDS} 秒 · 200 MB`)}</small><input type="file" accept="video/*" aria-label={L('Choose a video', '选择视频')} onChange={pickVideo} /></label> : <>
        <video ref={preview} className="reel-preview" src={src} controls playsInline preload="auto" onLoadedMetadata={loaded}
          onTimeUpdate={e => { if (end && e.currentTarget.currentTime >= end) { e.currentTarget.pause(); e.currentTarget.currentTime = start; } }} />
        {duration > 0 && <>
          <div className="reel-trim"><p className="post-editor-label"><Scissors size={14} /> {L('Trim', '裁切')} · {(end - start).toFixed(1)}s{trimmed ? ` (${L('from', '原')} ${duration.toFixed(1)}s)` : ''}</p>
            <label>{L('Start', '开始')} {start.toFixed(1)}s<input type="range" min={0} max={Math.max(0, duration - 1)} step={0.1} value={start} aria-label={L('Trim start', '裁切开始')} onChange={e => setRange(Number(e.target.value), end)} /></label>
            <label>{L('End', '结束')} {end.toFixed(1)}s<input type="range" min={1} max={duration} step={0.1} value={end} aria-label={L('Trim end', '裁切结束')} onChange={e => setRange(start, Number(e.target.value))} /></label></div>
          <div className="reel-trim"><p className="post-editor-label"><ImageIcon size={14} /> {L('Cover frame', '封面截帧')}</p>
            <div className="composer-cover">{cover && <figure><img src={cover} alt={L('Cover', '封面')} /></figure>}</div>
            <input type="range" min={0} max={duration} step={0.1} value={coverAt} aria-label={L('Cover frame time', '封面时间点')} onChange={e => void grabCover(Number(e.target.value))} /></div></>}
      </>}
      <label>{L('Caption', '文案')}<Textarea value={text} onChange={e => setText(e.target.value)} maxLength={1500} rows={3} placeholder={L('Say something about this clip…', '说点什么…')} /></label>
      <div className="phase-form-row"><label>{L('Sport', '运动')}<select value={sport} onChange={e => setSport(e.target.value)}>{sports.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>{L('Location', '地点')}<LocationPicker value={city} onChange={setCity} zh={zh} allowAnywhere={false} citiesOnly label={L('City', '城市')} /></label></div>
      <div className="community-upload-tools"><label title={L('Music', '音乐')}><Music2 size={20} /><span>{audioName || L('Add music', '添加音乐')}</span><input type="file" accept="audio/*" aria-label={L('Background music', '背景音乐')} disabled={busy} onChange={pickAudio} /></label></div>
      {audio && <div className="composer-media"><audio src={audio} controls preload="metadata" /><Button type="button" variant="outline" onClick={() => { setAudio(undefined); setAudioName(''); }}><X size={14} />{L('Remove music', '移除音乐')}</Button></div>}
      {busy && <div className="reel-progress" role="status"><span style={{ width: `${Math.round(progress * 100)}%` }} /><small>{stage} {Math.round(progress * 100)}%</small></div>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button variant="sport" type="submit" disabled={busy || !file || duration === 0}>{busy ? stage || L('Processing…', '处理中…') : L('Publish Reel', '发布 Reel')}</Button>
    </form>
  </DialogContent></Dialog>;
}
