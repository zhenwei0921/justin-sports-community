import { z } from 'zod';
import { arenaEvents, merchants } from './catalog';
import { members } from './members';

/** Identities with their own separate management; never listed as JustIn Sports managed pages. */
export const SEPARATE_IDENTITIES = ['justin-sports', 'lin-yu', 'jia-xin', 'zhen-wei'];

export type ManagedPage = { id: string; name: string; kind: 'member' | 'club' | 'academy' | 'venue'; image?: string | undefined; detail: string };

/** Existing platform pages managed by JustIn Sports. Pages created by independent users are never included. */
let cache: ManagedPage[] | null = null;
export const managedPages = (): ManagedPage[] => cache ??= [
  ...members.filter(m => !SEPARATE_IDENTITIES.includes(m.id)).map(m => ({ id: m.id, name: m.name, kind: 'member' as const, image: m.avatar, detail: m.badge })),
  ...merchants.map(m => ({ id: m.id, name: m.name, kind: m.kind, image: m.image, detail: m.region })),
];

export const isManagedPage = (id?: string) => !!id && managedPages().some(p => p.id === id);

/** Inbox keys an identity reads: JustIn Sports also receives every managed page's messages and notifications. */
export const inboxKeys = (identity: string) => identity === 'justin-sports' ? [identity, ...managedPages().map(p => p.id)] : [identity];
/** Which side of a conversation the identity speaks for, or null when it may not read it. */
export function ownInboxKey(identity: string, first: string, second: string) {
  if (first === identity || second === identity) return identity;
  if (identity !== 'justin-sports') return null;
  return isManagedPage(first) ? first : isManagedPage(second) ? second : null;
}
export const pageLabel = (identity: string, key: string) => key === identity ? '' : `[${managedPages().find(p => p.id === key)?.name ?? key}] `;

export const pageProfileSchema = z.object({
  name: z.string().trim().max(80),
  headline: z.string().trim().max(80),
  bio: z.string().trim().max(1000),
});
export type PageProfile = z.infer<typeof pageProfileSchema>;
/** JustIn Sports edits plus signed URLs of the uploaded logo/avatar and cover (empty = keep original). */
export type PageOverride = PageProfile & { avatar?: string | undefined; cover?: string | undefined };
/** Applies JustIn Sports edits to a managed page; empty fields keep the original text and photo. */
export function withPageOverride<T extends { name: string; bio: string } | undefined | null>(page: T, edit?: PageOverride): T {
  if (!page || !edit) return page;
  return {
    ...page, name: edit.name || page.name, bio: edit.bio || page.bio,
    ...('badge' in page && edit.headline ? { badge: edit.headline } : {}),
    ...(edit.avatar && 'avatar' in page ? { avatar: edit.avatar } : {}),
    ...(edit.avatar && 'image' in page ? { image: edit.avatar } : {}),
  } as T;
}
/** Uploaded page photos must sit in `<uid>/managed-pages/<pageId>/<file>`. */
export function validPageImagePath(path: string, userId: string, pageId: string) {
  const parts = path.split('/');
  return path === '' || (parts.length === 4 && parts[0] === userId && parts[1] === 'managed-pages' && parts[2] === pageId && /^[A-Za-z0-9._-]{1,200}\.(jpg|jpeg|png|webp)$/i.test(parts[3] ?? ''));
}

/** Clubs and academies created while using the JustIn Sports identity join its managed pages automatically. */
export const isJustinCreatedClub = (club: { ownerKey?: string | undefined }) => club.ownerKey === 'justin-sports';

export type CatalogVisibility = 'unpublished' | 'removed';
export const catalogStateSchema = z.object({ itemKey: z.string().trim().min(1).max(100), kind: z.enum(['club', 'event']), state: z.enum(['published', 'unpublished', 'removed']) });
/** Catalogue clubs/academies, JustIn-created clubs and catalogue events JustIn Sports may publish, unpublish or remove. */
export function isManagedCatalogItem(kind: 'club' | 'event', id: string) {
  if (SEPARATE_IDENTITIES.includes(id)) return false;
  return kind === 'event' ? arenaEvents.some(e => e.id === id) : merchants.some(m => m.id === id) || /^club-[a-z0-9-]{2,74}$/.test(id);
}
