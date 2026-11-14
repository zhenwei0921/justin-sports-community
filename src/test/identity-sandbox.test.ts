import { describe, expect, it } from 'vitest';
import { followSchema, likeSchema, commentSchema } from '@/lib/posts';
import { clubIdSchema, joinSchema } from '@/lib/club-chat';

// Zhen Wei, JustIn Sports and Lin Yu act as separate users: every social action names the acting identity.
describe('identity sandbox', () => {
  it('likes must name the acting identity', () => {
    expect(likeSchema.safeParse({ postId: 'p1', active: true }).success).toBe(false);
    expect(likeSchema.safeParse({ postId: 'p1', active: true, identity: 'lin-yu' }).success).toBe(true);
  });
  it('one identity can follow another identity on the same account', () => {
    expect(followSchema.safeParse({ key: 'lin-yu', active: true, identity: 'justin-sports' }).success).toBe(true);
  });
  it('an identity cannot follow itself', () => {
    expect(followSchema.safeParse({ key: 'lin-yu', active: true, identity: 'lin-yu' }).success).toBe(false);
  });
  it('comments must name the acting identity', () => {
    expect(commentSchema.safeParse({ postId: '6c5e1b9b-7601-4082-bec9-384ea9fdbb57', text: 'Nice' }).success).toBe(false);
  });
  it('joining a club must name the acting identity', () => {
    expect(joinSchema.safeParse({ clubId: 'smash-crew-pj', join: true }).success).toBe(false);
    expect(clubIdSchema.safeParse({ clubId: 'kheow-bin-taekwondo-academy', identity: 'lin-yu' }).success).toBe(true);
  });
});
