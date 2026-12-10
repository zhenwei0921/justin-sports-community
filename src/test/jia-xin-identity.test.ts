import { describe, expect, it } from 'vitest';
import { canPostInCategory, isAmbassador, listedInCategory } from '@/lib/posts';
import { managedIdentityIds, validateManagedAvatarPath } from '@/lib/account';
import { SEPARATE_IDENTITIES } from '@/lib/managed-pages';

describe('Jia Xin identity', () => {
  it('is a managed identity kept apart from the others', () => {
    expect(managedIdentityIds).toContain('jia-xin');
    expect(SEPARATE_IDENTITIES).toEqual(expect.arrayContaining(['zhen-wei', 'justin-sports', 'lin-yu', 'jia-xin']));
    expect(validateManagedAvatarPath('u1/jia-xin/a.jpg', 'u1', 'jia-xin')).toBe(true);
    expect(validateManagedAvatarPath('u1/lin-yu/a.jpg', 'u1', 'jia-xin')).toBe(false);
  });
  it('only ambassadors may post in AI Ambassador', () => {
    expect(canPostInCategory('AI Ambassador', 'jia-xin')).toBe(true);
    expect(canPostInCategory('AI Ambassador', 'lin-yu')).toBe(true);
    expect(canPostInCategory('AI Ambassador', 'justin-sports')).toBe(false);
    expect(canPostInCategory('AI Ambassador', 'zhen-wei')).toBe(false);
    expect(isAmbassador('justin-sports')).toBe(false);
  });
  it('lists ambassador posts under AI Ambassador only', () => {
    expect(listedInCategory({ memberId: 'jia-xin', category: 'Running' }, 'AI Ambassador')).toBe(true);
    expect(listedInCategory({ memberId: 'zhen-wei', category: 'Running' }, 'AI Ambassador')).toBe(false);
  });
});
