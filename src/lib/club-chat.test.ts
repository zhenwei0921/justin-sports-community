import { describe, expect, it } from 'vitest';

import { forumRights } from '@/lib/club-chat';
describe('forum rights by club role', () => {
  it('lets moderators remove others\' posts and announce', () => { expect(forumRights('moderator', false)).toEqual({ canDelete: true, canAnnounce: true, canAssignRoles: false }); });
  it('limits members to their own posts', () => { expect(forumRights('member', false).canDelete).toBe(false); expect(forumRights('member', true).canDelete).toBe(true); expect(forumRights('member', true).canAnnounce).toBe(false); });
  it('only managers assign roles', () => { expect(forumRights('manager', false).canAssignRoles).toBe(true); });
});
