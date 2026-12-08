// Photos Lin Yu adds on her own profile (feed posts and Details album uploads) also appear in the official /lin-yu album,
// under Others and All. Only additions sync; photos she hides on her profile stay in the official album.
import type { Slide } from '@/components/ambassador';

export const LIN_YU_KEY = 'lin-yu';

type UploadPost = { memberId: string; cloud?: boolean | undefined; archived?: boolean | undefined; photos?: string[] | undefined; image?: string | undefined; text: string };
type UploadAlbumItem = { src: string; caption: string; hidden: boolean };

const captionOf = (text: string, fallback: string) => { const clean = text.trim().replace(/\s+/g, ' '); return clean ? (clean.length > 80 ? `${clean.slice(0, 77)}…` : clean) : fallback; };

export function linYuUploads(posts: UploadPost[], album: UploadAlbumItem[]): Slide[] {
  const slides: Slide[] = [];
  for (const post of posts) {
    if (post.memberId !== LIN_YU_KEY || !post.cloud || post.archived) continue;
    const photos = post.photos?.length ? post.photos : post.image ? [post.image] : [];
    for (const src of photos) if (src) slides.push({ src, caption: captionOf(post.text, 'Lin Yu') });
  }
  for (const item of album) if (item.src && !item.hidden) slides.push({ src: item.src, caption: captionOf(item.caption, 'Lin Yu') });
  return Array.from(new Map(slides.map(s => [s.src, s])).values());
}
