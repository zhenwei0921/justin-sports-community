import { describe, expect, it } from 'vitest';
import { selectCommunityPosts, type CommunityPreferences } from '@/lib/community';
import type { Post } from '@/lib/members';
const posts = [{ id: 'a', memberId: 'm', region: 'Penang', likes: 1 }, { id: 'b', memberId: 'm', region: 'Kuala Lumpur', likes: 2 }] as unknown as Post[];
const prefs = (city: string): CommunityPreferences => ({ interests: [], city, category: 'All', sport: '', sort: 'popular' });
describe('community location filter', () => {
  it('applies to Explore and Following, not only Nearby', () => {
    expect(selectCommunityPosts(posts, 'Explore', [], prefs('my-penang')).map(p => p.id)).toEqual(['a']);
    expect(selectCommunityPosts(posts, 'Following', ['m'], prefs('my-kl')).map(p => p.id)).toEqual(['b']);
  });
  it('shows every place when Anywhere is chosen', () => {
    expect(selectCommunityPosts(posts, 'Explore', [], prefs('')).length).toBe(2);
  });
});
