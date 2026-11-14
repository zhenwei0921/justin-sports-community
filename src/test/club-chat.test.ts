import { describe, expect, it } from 'vitest';
import { clubIdSchema, clubMessageSchema } from '@/lib/club-chat';

describe('club group chat rules', () => {
  it('rejects clubs that are not in the catalogue', () => { expect(clubIdSchema.safeParse({ clubId: 'fake-club' }).success).toBe(false); });
  it('accepts a real club', () => { expect(clubIdSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy', identity: 'lin-yu' }).success).toBe(true); });
  it('rejects blank messages', () => { expect(clubMessageSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy', content: '   ' }).success).toBe(false); });
  it('rejects messages over 2000 characters', () => { expect(clubMessageSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy', content: 'a'.repeat(2001) }).success).toBe(false); });
});

import { joinStatus, reviewMemberSchema } from '@/lib/club-chat';
import { forumPostSchema, validForumPhoto } from '@/lib/club-chat';
describe('private forum photos', () => {
  const user = '11111111-1111-4111-8111-111111111111';
  const club = 'kheow-bin-taekwondo-academy';
  const path = `${user}/club-forums/${club}/22222222-2222-4222-8222-222222222222.jpg`;
  it('accepts a photo belonging to this member and club', () => { expect(validForumPhoto(path, user, club)).toBe(true); });
  it('rejects photos belonging to another member', () => { expect(validForumPhoto(path, '33333333-3333-4333-8333-333333333333', club)).toBe(false); });
  it('rejects photos from another club', () => { expect(validForumPhoto(path, user, 'justin-running-club')).toBe(false); });
  it('rejects traversal and extra path segments', () => { expect(validForumPhoto(path.replace('/2222', '/../2222'), user, club)).toBe(false); });
  it('rejects video files in photo posts', () => { expect(validForumPhoto(path.replace('.jpg', '.mp4'), user, club)).toBe(false); });
  it('preserves existing text-only posts', () => { expect(forumPostSchema.parse({ clubId: club, identity: 'lin-yu', title: 'Training', body: 'Sunday practice' }).photos).toEqual([]); });
});
describe('club approvals', () => {
  it('open clubs approve members straight away', () => { expect(joinStatus('open', false)).toBe('approved'); });
  it('approval clubs put members on the waiting list', () => { expect(joinStatus('approval', false)).toBe('pending'); });
  it('managers always join directly', () => { expect(joinStatus('approval', true)).toBe('approved'); });
  it('reviews require a real member ID', () => { expect(reviewMemberSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy', identity: 'justin-sports', approve: true }).success).toBe(false); });
});
