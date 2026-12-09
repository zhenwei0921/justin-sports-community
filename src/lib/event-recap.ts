import type { Post } from '@/lib/members';

export type RecapPhoto = { src: string; caption: string; postId: string; eventId: string; date: string };

/** The post's recap tag, if it has one. A recap is an explicit choice made when posting; photos are never matched to events by date. */
export const recapEventId = (post: Pick<Post, 'tags'>): string | undefined => post.tags?.find(t => t.kind === 'recap')?.id;

/** Photos from posts that were tagged as recaps, newest first. Pass `eventId` for one event, or nothing for every recap. */
export function recapPhotos(posts: Post[], eventId?: string): RecapPhoto[] {
  return posts
    .filter(p => !p.archived && recapEventId(p) !== undefined && (!eventId || recapEventId(p) === eventId))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
    .flatMap(p => {
      const id = recapEventId(p)!; const photos = p.photos?.length ? p.photos : p.image ? [p.image] : [];
      return photos.map(src => ({ src, caption: p.text, postId: p.id, eventId: id, date: new Date(p.createdAt ?? 0).toISOString() }));
    });
}
