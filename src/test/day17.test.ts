import { describe, expect, it } from 'vitest';
import { clubLevels, clubShareText, sharedClubId, forumPhotoLayout, saveClubLevelSchema } from '@/lib/club-presentation';
describe('Day 17 club presentation rules', () => {
  it('offers the four requested club levels', () => { expect(clubLevels).toEqual(['beginner','all','intermediate','advanced']); expect(saveClubLevelSchema.safeParse({ clubId: 'justin-badminton', identity: 'lin-yu', level: 'invented' }).success).toBe(false); });
  it('shares a community reference without embedding private members or sender claims', () => { const text = clubShareText('kheow-bin-taekwondo-academy'); expect(sharedClubId(text)).toBe('kheow-bin-taekwondo-academy'); expect(JSON.parse(text.slice('JustIn Club · '.length))).toEqual({ clubId: 'kheow-bin-taekwondo-academy' }); });
  it('never interprets an arbitrary external link as a club card', () => { expect(sharedClubId('https://evil.example/communities/kheow-bin')).toBe(null); expect(sharedClubId('JustIn Club · {"clubId":"../../inbox"}')).toBe(null); });
  it('shows nine photos and the exact remaining count while retaining all viewer items', () => { expect(forumPhotoLayout(20)).toEqual({ visible:9, overflow:11, columns:3 }); expect(forumPhotoLayout(1)).toEqual({ visible:1, overflow:0, columns:1 }); expect(forumPhotoLayout(4)).toEqual({ visible:4, overflow:0, columns:2 }); });
});
