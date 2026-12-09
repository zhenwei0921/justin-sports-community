import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Music2, Pause, Play, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useLang } from '@/lib/i18n';
import { readMedia } from '@/lib/community-media';
import { bgmMoods, bgmTracks, renderTrackWav, type BgmMood, type BgmTrack } from '@/lib/bgm';

const PREVIEW_SECONDS = 12; const CLIP_SECONDS = 40;

/** Pick background music: tap a track to hear a 12 s preview, tap Use to attach it, or upload your own file. */
export function BgmDrawer({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (open: boolean) => void; onPick: (source: string, name: string) => void }) {
  const zh = useLang().lang === 'zh'; const L = (en: string, cn: string) => zh ? cn : en;
  const audio = useRef<HTMLAudioElement | null>(null); const urls = useRef(new Map<string, string>());
  const [playing, setPlaying] = useState(''); const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [mood, setMood] = useState<BgmMood | 'all'>('all');
  const stop = () => { audio.current?.pause(); audio.current = null; setPlaying(''); };
  useEffect(() => { if (!open) stop(); }, [open]);
  useEffect(() => () => { audio.current?.pause(); urls.current.forEach(u => URL.revokeObjectURL(u)); }, []);
  function preview(t: BgmTrack) {
    if (playing === t.id) { stop(); return; } stop();
    let url = urls.current.get(t.id); if (!url) { url = URL.createObjectURL(renderTrackWav(t, PREVIEW_SECONDS)); urls.current.set(t.id, url); }
    const a = new Audio(url); audio.current = a; a.onended = () => setPlaying(''); setPlaying(t.id); void a.play().catch(() => { setPlaying(''); setError(L('Could not play audio on this device.', '此设备无法播放音频。')); });
  }
  async function use(t: BgmTrack) {
    stop(); setBusy(t.id); setError('');
    try { const blob = renderTrackWav(t, CLIP_SECONDS); const source = await readMedia(new File([blob], `${t.id}.wav`, { type: 'audio/wav' })); onPick(source, t.name[zh ? 1 : 0]); onOpenChange(false); }
    catch { setError(L('Could not prepare this track.', '无法生成这首曲子。')); } finally { setBusy(''); }
  }
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    if (!f.type.startsWith('audio/')) { setError(L('Choose a valid audio file.', '请选择有效的音频文件。')); return; }
    try { onPick(await readMedia(f), f.name); onOpenChange(false); } catch { setError(L('Could not read this music.', '无法读取这段音乐。')); }
  }
  const shown = bgmTracks.filter(t => mood === 'all' || t.mood === mood);
  return <Sheet open={open} onOpenChange={onOpenChange}><SheetContent side="bottom" className="bgm-drawer">
    <SheetTitle><Music2 size={18} /> {L('Sports music', '运动曲库')}</SheetTitle><SheetDescription>{L('Tap play to preview 12 seconds, then Use.', '点播放试听 12 秒，再点「使用」。')}</SheetDescription>
    <div className="bgm-moods" role="tablist">{(['all', 'burst', 'run', 'ball', 'stretch'] as const).map(m => <button key={m} type="button" role="tab" aria-selected={mood === m} className={mood === m ? 'is-active' : ''} onClick={() => setMood(m)}>{m === 'all' ? L('All', '全部') : bgmMoods[m][zh ? 1 : 0]}</button>)}</div>
    <ul className="bgm-list">{shown.map(t => <li key={t.id}>
      <Button type="button" size="icon" variant="outline" aria-label={`${playing === t.id ? L('Stop', '停止') : L('Preview', '试听')} ${t.name[zh ? 1 : 0]}`} onClick={() => preview(t)}>{playing === t.id ? <Pause size={16} /> : <Play size={16} />}</Button>
      <span className="bgm-name"><strong>{t.name[zh ? 1 : 0]}</strong><small>{bgmMoods[t.mood][zh ? 1 : 0]} · {t.bpm} BPM</small></span>
      <Button type="button" size="sm" variant="sport" disabled={!!busy} onClick={() => void use(t)}>{busy === t.id ? '…' : L('Use', '使用')}</Button></li>)}</ul>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <label className="bgm-upload"><Upload size={16} />{L('Upload your own music', '上传本地音乐')}<input type="file" accept="audio/*" aria-label={L('Upload your own music', '上传本地音乐')} onChange={e => void upload(e)} /></label>
  </SheetContent></Sheet>;
}
