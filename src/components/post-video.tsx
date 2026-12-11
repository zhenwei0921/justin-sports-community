import { Link } from '@tanstack/react-router';
import { Film, Play } from 'lucide-react';

/**
 * Cover for a video post in the Plaza and on profiles: a still image with a small video badge.
 * Tapping opens the post page (/posts/$id). It never plays inline and never opens the full-screen /videos reel.
 * `count` is the number of pages in a photo + video post.
 */
export function PostVideoCover({ id, src, poster, alt, count, reel = false, author }: { id: string; src: string; poster?: string | undefined; alt: string; count?: number | undefined; reel?: boolean; author?: string | undefined }) {
  const body = <>
    {poster ? <img src={poster} alt={alt} loading="lazy" /> : <video src={`${src}#t=0.1`} muted playsInline preload="metadata" aria-label={alt} />}
    <span className="plaza-media-kind"><Play size={13} fill="currentColor" /></span>
    {reel && <span className="plaza-reel-badge"><Film size={12} />Video</span>}
    {count && count > 1 ? <span className="plaza-photo-count">{count}</span> : null}
  </>;
  // Reels open the full-screen player (scoped to one author on a profile); normal video posts open the post page.
  return reel
    ? <Link to="/videos/$id" params={{ id }} search={author ? { author } : {}} className="plaza-media video-card" aria-label={alt || 'Open reel'}>{body}</Link>
    : <Link to="/posts/$id" params={{ id }} className="plaza-media video-card" aria-label={alt || 'Open video post'}>{body}</Link>;
}

/** Plays a post video in place with the native controls. Used on the post page and in the post detail dialog. */
export function PostVideoPlayer({ src, poster, alt }: { src: string; poster?: string | undefined; alt: string }) {
  return <video className="post-video-player" src={src} {...(poster ? { poster } : {})} controls playsInline preload="metadata" aria-label={alt} />;
}
