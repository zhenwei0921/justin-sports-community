import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Play, Maximize2 } from 'lucide-react';

/**
 * Shared two-stage video card: first tap plays a muted inline preview,
 * second tap opens the dedicated full-screen /videos/$id page.
 * Without a chosen cover, the first frame of the video is shown as the poster.
 */
export function VideoCard({ id, src, poster, alt, className = '', autoPreview = false }: { id: string; src: string; poster?: string | undefined; alt: string; className?: string; autoPreview?: boolean }) {
  // autoPreview: inside a post carousel the muted preview is already playing, so one tap opens the full-screen page.
  const [preview, setPreview] = useState(autoPreview);
  const navigate = useNavigate();
  const label = preview ? 'Open full-screen video' : 'Play muted preview';
  return <button type="button" aria-label={label} className={`plaza-media video-card ${className}`} onClick={() => { if (preview) void navigate({ to: '/videos/$id', params: { id } }); else setPreview(true); }}>
    {preview
      ? <video src={src} poster={poster} muted autoPlay loop playsInline preload="auto" aria-label={alt} />
      : poster ? <img src={poster} alt={alt} loading="lazy" /> : <video src={`${src}#t=0.1`} muted playsInline preload="metadata" aria-label={alt} />}
    <span className="plaza-play">{preview ? <Maximize2 size={20} /> : <Play size={22} fill="currentColor" />}</span>
  </button>;
}
