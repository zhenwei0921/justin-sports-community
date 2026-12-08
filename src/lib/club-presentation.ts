import { z } from 'zod';
import { clubIdSchema } from '@/lib/club-chat';
export const clubLevels = ['beginner', 'all', 'intermediate', 'advanced'] as const;
export const clubLevelSchema = z.enum(clubLevels);
export const saveClubLevelSchema = clubIdSchema.extend({ level: clubLevelSchema });
export const levelLabels = { beginner: ['Beginner Friendly', '新手友好'], all: ['All Levels Welcome', '全段位欢迎'], intermediate: ['Intermediate / Competitive', '进阶 / 竞技'], advanced: ['Advanced / Pro Elite', '高阶 / 专业'] } as const;
export type ClubLevel = z.infer<typeof clubLevelSchema>;
/** Icons for the compact level badge on Plaza cards and the management console. */
export const levelIcons: Record<ClubLevel, string> = { beginner: '🔰', all: '⚡', intermediate: '🏆', advanced: '🔥' };
/** Turns stored rows into a club id -> level map; rows with an unknown level are ignored rather than shown. */
export function clubLevelMap(rows: { club_id: unknown; level: unknown }[]): Record<string, ClubLevel> {
  const out: Record<string, ClubLevel> = {};
  for (const row of rows) { const level = clubLevelSchema.safeParse(row.level); if (typeof row.club_id === 'string' && level.success) out[row.club_id] = level.data; }
  return out;
}
export function clubShareText(clubId: string) { return `JustIn Club · ${JSON.stringify({ clubId })}`; }
export function sharedClubId(text: string): string | null {
  if (!text.startsWith('JustIn Club · ')) return null;
  try { const value: unknown = JSON.parse(text.slice('JustIn Club · '.length)); const parsed = clubIdSchema.pick({ clubId: true }).safeParse(value); return parsed.success ? parsed.data.clubId : null; } catch { return null; }
}
export function forumPhotoLayout(count: number) { return { visible: Math.min(count, 9), overflow: Math.max(0, count - 9), columns: count === 1 ? 1 : count <= 4 ? 2 : 3 }; }
