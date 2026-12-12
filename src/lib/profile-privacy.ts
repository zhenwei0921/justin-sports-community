import { z } from 'zod';
import type { ArenaEvent } from '@/lib/catalog';

export const PRIVACY_LISTS = ['followers', 'following', 'sessions', 'clubs'] as const;
export type PrivacyList = (typeof PRIVACY_LISTS)[number];
export const PRIVACY_LEVELS = ['public', 'followers', 'private'] as const;
export type PrivacyLevel = (typeof PRIVACY_LEVELS)[number];
export type ListAccess = Record<PrivacyList, { level: PrivacyLevel; allowed: boolean }>;

export const privacyLevelLabel: Record<PrivacyLevel, [string, string]> = {
  public: ['Everyone', '所有人'],
  followers: ['Followers only', '仅粉丝'],
  private: ['Only me', '仅自己'],
};

export const setPrivacySchema = z.object({
  profileKey: z.string().trim().min(1).max(100),
  list: z.enum(PRIVACY_LISTS),
  level: z.enum(PRIVACY_LEVELS),
});

export const SESSION_FILTERS = ['all', 'host', 'joined', 'activity', 'class', 'tournament'] as const;
export type SessionFilter = (typeof SESSION_FILTERS)[number];

/** Sessions filter: Host = events this profile hosts; Joined = events it registered for; programmes count as classes. */
export function matchesSession(event: ArenaEvent, filter: SessionFilter, hostIds: ReadonlySet<string>, joinedIds: ReadonlySet<string> = new Set()): boolean {
  if (filter === 'all') return true;
  if (filter === 'host') return hostIds.has(event.id);
  if (filter === 'joined') return joinedIds.has(event.id);
  if (filter === 'class') return event.kind === 'class' || event.kind === 'programme';
  return event.kind === filter;
}
