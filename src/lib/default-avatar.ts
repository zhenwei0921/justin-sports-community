import { sports } from '@/lib/catalog';

export type DefaultAvatarOptions = { id: string; kind?: 'user' | 'merchant'; sport?: string | undefined; gender?: 'male' | 'female' | undefined };
const svg = (body: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${body}</svg>`)}`;
const hash = (text: string) => { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** A stable person silhouette. No gender is stored for members yet, so without one the choice is fixed per account id. */
export function personAvatar(id: string, gender?: 'male' | 'female') {
  const g = gender ?? (hash(id) % 2 === 0 ? 'male' : 'female');
  const [a, b] = g === 'male' ? ['#2f6fed', '#1b3f8f'] : ['#ec6aa6', '#9b2f6a'];
  const hair = g === 'male'
    ? '<path d="M42 50c0-14 8-22 18-22s18 8 18 22c-5-7-11-9-18-9s-13 2-18 9z" fill="#1d1d26"/>'
    : '<path d="M38 58c-2-20 8-31 22-31s24 11 22 31l2 26c-6 2-9-4-9-14-6-3-12-9-14-16-3 8-9 13-16 16 0 10-3 16-9 14z" fill="#2a1a22"/>';
  return svg(`<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><path d="M20 120c2-26 18-38 40-38s38 12 40 38z" fill="#fff" fill-opacity=".92"/><circle cx="60" cy="54" r="18" fill="#f3d2b8"/>${hair}`);
}
/** Merchants and clubs get their sport's picture; a generic sports badge when the sport is unknown. */
export function merchantAvatar(sport?: string) {
  const image = sports.find(s => s.id === sport)?.image;
  if (image) return image;
  return svg('<rect width="120" height="120" fill="#12372a"/><circle cx="60" cy="60" r="30" fill="none" stroke="#7ee2a8" stroke-width="6"/><path d="M30 60h60M60 30c14 12 14 48 0 60M60 30c-14 12-14 48 0 60" fill="none" stroke="#7ee2a8" stroke-width="5"/>');
}
export function defaultAvatar(o: DefaultAvatarOptions) { return o.kind === 'merchant' ? merchantAvatar(o.sport) : personAvatar(o.id, o.gender); }
/** The member's own picture when there is one, otherwise the default for their kind. */
export const avatarOrDefault = (src: string | undefined | null, o: DefaultAvatarOptions) => src || defaultAvatar(o);
