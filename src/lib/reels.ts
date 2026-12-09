import type { Post } from '@/lib/members';

export type ReelMode = 'foryou' | 'nearby';
type Near = (region: string | null | undefined, selected: string) => boolean;

/**
 * The Reels feed. Every video post appears here, so Community, profile Entertainment and Reels stay one set.
 * For you: the opened video first, then followed authors, then the rest by likes. Nearby: only the chosen city (all when none is chosen).
 */
export function reelFeed(posts: Post[], o: { mode: ReelMode; openId: string; city: string; followed: string[]; near: Near }): Post[] {
  const videos = posts.filter(p => p.video && !p.archived);
  const pool = o.mode === 'nearby' && o.city ? videos.filter(p => o.near(p.region, o.city)) : videos;
  const rank = (p: Post) => (p.id === o.openId ? 2 : 0) + (o.mode === 'foryou' && o.followed.includes(p.memberId) ? 1 : 0);
  return [...pool].sort((a, b) => rank(b) - rank(a) || b.likes - a.likes || (b.createdAt ?? 0) - (a.createdAt ?? 0));
}
