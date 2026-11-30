import { describe, expect, it } from 'vitest';
import { DEFAULT_COMMUNITY_TAB, communityPostSchema, selectCommunityPosts, type CommunityPreferences } from '@/lib/community';
import { canPostInCategory } from '@/lib/posts';
import { seedPosts, MAX_POST_PHOTOS, type Post } from '@/lib/members';

const preferences: CommunityPreferences = { interests: [], city: '', category: 'All', sport: '', sort: 'interests' };
const clubPosts: Post[] = [
  { id: 'club-run', memberId: 'justin-running-club', sport: 'running', text: 'Saturday 6:30am at the main gate.', time: 'now', likes: 5 },
  { id: 'club-bad', memberId: 'justin-badminton-club', sport: 'badminton', text: 'Doubles night pushed to 8:30pm.', time: 'now', likes: 9 },
  { id: 'person-run', memberId: 'lin-yu', sport: 'running', text: 'Morning run by the lake.', time: 'now', likes: 400 },
];
describe('Community rules', () => {
  it('lists every Lin Yu post under AI Ambassador as well as its own topic', () => {
    const posts: Post[] = [{ id: 'ly-life', memberId: 'lin-yu', sport: 'cycling', category: 'Lifestyle', text: 'Ride day', time: 'now', likes: 1 }, { id: 'other-life', memberId: 'someone', sport: 'cycling', category: 'Lifestyle', text: 'Ride', time: 'now', likes: 1 }];
    const any = { ...preferences, city: '' };
    expect(selectCommunityPosts(posts, 'Explore', [], { ...any, category: 'AI Ambassador' }).map(p => p.id)).toEqual(['ly-life']);
    expect(selectCommunityPosts(posts, 'Explore', [], { ...any, category: 'Lifestyle' }).map(p => p.id).sort()).toEqual(['ly-life', 'other-life']);
  });
  it('reserves the AI Ambassador topic for Lin Yu when publishing', () => {
    expect(canPostInCategory('AI Ambassador', 'lin-yu')).toBe(true);
    expect(canPostInCategory('AI Ambassador', 'justin-sports')).toBe(false);
    expect(canPostInCategory('Lifestyle', 'someone')).toBe(true);
  });
  it('opens on Explore', () => expect(DEFAULT_COMMUNITY_TAB).toBe('Explore'));
  it('Clubs only shows posts from clubs the member has joined', () => {
    const result = selectCommunityPosts(clubPosts, 'Clubs', [], { ...preferences, clubIds: ['justin-running-club'] });
    expect(result.map(p => p.id)).toEqual(['club-run']);
  });
  it('Clubs shows nothing before the member joins a club', () => {
    expect(selectCommunityPosts(clubPosts, 'Clubs', [], { ...preferences, clubIds: [] })).toEqual([]);
  });
  it('following a club is not enough to see its posts in Clubs', () => {
    const result = selectCommunityPosts(clubPosts, 'Clubs', ['justin-badminton-club'], { ...preferences, clubIds: ['justin-running-club'] });
    expect(result.map(p => p.id)).toEqual(['club-run']);
  });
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