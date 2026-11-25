import { describe, expect, it } from 'vitest';
import { postManagementSchema, reorderPhotos } from '@/lib/profile-management';
describe('post editor', () => {
  it('reorders and removes photos by index', () => { expect(reorderPhotos(['a', 'b', 'c'], [2, 0])).toEqual(['c', 'a']); });
  it('rejects out-of-range photo indices', () => { expect(reorderPhotos(['a'], [1])).toBeNull(); });
  it('rejects duplicate photos', () => { expect(postManagementSchema.safeParse({ postId: 'x', action: 'edit', text: '', photoOrder: [0, 0] }).success).toBe(false); });
});
