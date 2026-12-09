import { useRef, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/lib/i18n';
import { frameAt } from '@/lib/reel-edit';

/** Slide through the video to preview any frame, then lock it as the cover (like picking a cover on Instagram). */
export function FrameScrubber({ src, onCapture, remote = false }: { src: string; onCapture: (cover: string) => void; remote?: boolean }) {
  const zh = useLang().lang === 'zh'; const L = (en: string, cn: string) => zh ? cn : en;
  const video = useRef<HTMLVideoElement>(null); const [duration, setDuration] = useState(0); const [at, setAt] = useState(0); const [error, setError] = useState(''); const [done, setDone] = useState(false);
  function seek(t: number) { setAt(t); setDone(false); if (video.current) { video.current.pause(); video.current.currentTime = t; } }
  async function lock() {
    const v = video.current; if (!v) return; setError('');
    const frame = await frameAt(v, at);
    if (frame) { onCapture(frame); setDone(true); } else setError(remote ? L('This frame cannot be read from the stored video. Choose a cover photo instead.', '无法从已上传的视频取帧，请改用封面照片。') : L('Could not capture this frame.', '无法截取这一帧。'));
  }
  return <div className="frame-scrubber">
    <video ref={video} src={src} playsInline muted preload="auto" {...(remote ? { crossOrigin: 'anonymous' as const } : {})} onLoadedMetadata={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)} />
    {duration > 0 && <><input type="range" min={0} max={duration} step={0.05} value={at} aria-label={L('Scrub to choose a cover frame', '拖动选择封面帧')} onChange={e => seek(Number(e.target.value))} />
      <div className="frame-scrubber-row"><small>{at.toFixed(1)}s / {duration.toFixed(1)}s</small><Button type="button" size="sm" variant={done ? 'outline' : 'sport'} onClick={() => void lock()}><Crosshair size={14} />{done ? L('Cover set', '已设为封面') : L('Use this frame', '设为封面')}</Button></div></>}
    {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
  </div>;
}
