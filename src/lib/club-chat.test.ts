import { describe, expect, it } from 'vitest';

import { forumRights, canAttachPhotos } from '@/lib/club-chat';
describe('forum rights by club role', () => {
  it('lets moderators remove others\' posts and announce', () => { expect(forumRights('moderator', false)).toEqual({ canDelete: true, canAnnounce: true, canAssignRoles: false }); });
  it('limits members to their own posts', () => { expect(forumRights('member', false).canDelete).toBe(false); expect(forumRights('member', true).canDelete).toBe(true); expect(forumRights('member', true).canAnnounce).toBe(false); });
  it('only managers assign roles', () => { expect(forumRights('manager', false).canAssignRoles).toBe(true); });
});

import { memberBadge } from '@/lib/club-chat';
describe('member list badges', () => {
  it('shows the owner as Owner regardless of stored role', () => { expect(memberBadge('justin-sports', 'justin-sports', 'member')).toBe('owner'); });
  it('shows admin and moderator roles, everything else as member', () => { expect(memberBadge('a', 'o', 'admin')).toBe('admin'); expect(memberBadge('a', 'o', 'moderator')).toBe('moderator'); expect(memberBadge('a', 'o', 'other')).toBe('member'); });
});

describe('club photo upload permission', () => {
  it('lets members add photos only while the club allows it', () => {
    expect(canAttachPhotos(false, true)).toBe(true);
    expect(canAttachPhotos(false, false)).toBe(false);
  });
  it('always lets managers and moderators add photos', () => {
    expect(canAttachPhotos(true, false)).toBe(true);
  });
});
