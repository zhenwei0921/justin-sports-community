import type { Post } from '@/lib/members';

export type ReelMode = 'foryou' | 'nearby';
type Near = (region: string | null | undefined, selected: string) => boolean;

/** Short videos published before reels were tagged. Only these count as reels; every other older video is a normal post. */
export const LEGACY_REEL_IDS: readonly string[] = ['66ff28e8-d632-48eb-bb4f-67aefff15b0c'];

/** A reel is a video made with the Reels publisher (tagged 'reel'). Normal posts with a video are never reels. */
export const isReel = (p: Pick<Post, 'id' | 'video' | 'tags'>): boolean =>
  Boolean(p.video) && (LEGACY_REEL_IDS.includes(p.id) || Boolean(p.tags?.some(t => t.kind === 'reel')));

/**
 * The Reels feed: reels only, so normal video posts never appear in it.
 * For you: the opened reel first, then followed authors, then the rest by likes. Nearby: only the chosen city (all when none is chosen).
 * With `author`, only that person's reels, which is how a profile plays its own reels.
 */
export function reelFeed(posts: Post[], o: { mode: ReelMode; openId: string; city: string; followed: string[]; near: Near; author?: string | undefined }): Post[] {
  const videos = posts.filter(p => isReel(p) && !p.archived && (!o.author || p.memberId === o.author));
  const pool = o.mode === 'nearby' && o.city ? videos.filter(p => o.near(p.region, o.city)) : videos;
  const rank = (p: Post) => (p.id === o.openId ? 2 : 0) + (o.mode === 'foryou' && o.followed.includes(p.memberId) ? 1 : 0);
  return [...pool].sort((a, b) => rank(b) - rank(a) || b.likes - a.likes || (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

/** Shared player values keep drag/keyboard seeking finite and bounded. */
export function reelSeekTime(fraction: number, duration: number): number {
  if (!Number.isFinite(fraction) || !Number.isFinite(duration) || duration <= 0) return 0;
  return Math.min(1, Math.max(0, fraction)) * duration;
}
export function reelTime(seconds: number): string {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(value / 60).toString().padStart(2, '0')}:${(value % 60).toString().padStart(2, '0')}`;
}
export const reelSpeedLocked = (startY: number, currentY: number): boolean => startY - currentY >= 30;
