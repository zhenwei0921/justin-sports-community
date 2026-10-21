import { describe, expect, it } from 'vitest';
import { DEFAULT_COMMUNITY_TAB, communityPostSchema, selectCommunityPosts, type CommunityPreferences } from '@/lib/community';
import { seedPosts, MAX_POST_PHOTOS } from '@/lib/members';

const preferences: CommunityPreferences = { interests: [], city: 'Kuala Lumpur', category: 'All', sport: '', sort: 'interests' };
describe('Community rules', () => {
  it('opens on Explore', () => expect(DEFAULT_COMMUNITY_TAB).toBe('Explore'));
  it('Following only includes followed authors', () => {
    const result = selectCommunityPosts(seedPosts, 'Following', ['lin-yu'], preferences);
    expect(result.map(p => p.id).sort()).toEqual(seedPosts.filter(p => p.memberId === 'lin-yu').map(p => p.id).sort());
  });
  it('Nearby only includes the selected city', () => {
    const result = selectCommunityPosts(seedPosts, 'Nearby', [], { ...preferences, city: 'Selangor' });
    expect(result.map(p => p.id).sort()).toEqual(seedPosts.filter(p => p.region === 'Selangor').map(p => p.id).sort());
  });
  it('filters by category and sport together', () => {
    expect(selectCommunityPosts(seedPosts, 'Explore', [], { ...preferences, category: 'Gear Review', sport: 'badminton' }).map(p => p.id)).toEqual(['gear-note']);
  });
  it('ranks a chosen interest before higher-liked unrelated posts', () => {
    const result = selectCommunityPosts(seedPosts, 'Explore', [], { ...preferences, interests: ['Nutrition'] });
    expect(result[0]?.id).toBe('nutrition-note');
  });
  it('accepts 20 photos but rejects 21', () => {
    expect(MAX_POST_PHOTOS).toBe(20);
    expect(communityPostSchema.safeParse({ text: '', photos: Array(20).fill('photo') }).success).toBe(true);
    expect(communityPostSchema.safeParse({ text: '', photos: Array(21).fill('photo') }).success).toBe(false);
  });
  it('allows text-only posts', () => expect(communityPostSchema.safeParse({ text: 'Join our run', photos: [] }).success).toBe(true));
  it('allows video-only posts', () => expect(communityPostSchema.safeParse({ text: '', photos: [], video: 'clip' }).success).toBe(true));
  it('rejects empty posts', () => expect(communityPostSchema.safeParse({ text: '  ', photos: [] }).success).toBe(false));
  it('starts without example videos', () => expect(seedPosts.filter(p => p.video)).toEqual([]));
});