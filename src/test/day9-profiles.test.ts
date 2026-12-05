import { describe, expect, it } from 'vitest';
import { merchantTabs, ownsClubProfile } from '@/lib/merchant-profile';
import { ownedPublishClubs, validClubImagePath } from '@/lib/member-clubs';
import { cleanDetails, emptyDetails, normalizeDetails } from '@/lib/profile-details';

describe('Day 9 profile rules', () => {
  it('shows only populated merchant tabs and no About or Members', () => {
    expect(merchantTabs({ feed: 0, events: 1, products: 0, programmes: 2 })).toEqual(['Events', 'Programmes']);
    expect(merchantTabs({ feed: 0, events: 0, products: 0, programmes: 0 })).toEqual([]);
  });
  it('keeps badminton intermediate and running advanced as independent levels', () => {
    const d = normalizeDetails({ sports: ['badminton', 'running'], skills: { badminton: 'intermediate', running: 'advanced' } }, 'person');
    expect(d.skills).toEqual({ badminton: 'intermediate', running: 'advanced' });
    expect(d.level).toBe('');
  });
  it('saves selected sport levels while retaining story and removing stale skills', () => {
    const d = cleanDetails({ ...emptyDetails('person'), sports: ['badminton'], skills: { badminton: 'intermediate', running: 'advanced' }, story: 'My coaching experience' }, 'person');
    expect(d.skills).toEqual({ badminton: 'intermediate' });
    expect(d.story).toBe('My coaching experience');
  });
  it('isolates personal, JustIn Sports and Lin Yu club publishing choices', () => {
    const clubs = [{ id: 'a', ownerKey: 'personal' }, { id: 'b', ownerKey: 'justin-sports' }, { id: 'c', ownerKey: 'lin-yu' }];
    expect(ownedPublishClubs(clubs, 'justin-sports').map(c => c.id)).toEqual(['b']);
    expect(ownedPublishClubs(clubs, 'personal').map(c => c.id)).toEqual(['a']);
  });
  it('does not give official management access to an independent club', () => {
    expect(ownsClubProfile({ ownerId: 'other-user', ownerKey: 'other-user' }, 'admin-user', 'admin-user')).toBe(false);
    expect(ownsClubProfile({ ownerId: 'owner', ownerKey: 'owner' }, 'owner', 'owner')).toBe(true);
    expect(ownsClubProfile({ ownerId: 'owner', ownerKey: 'owner' }, undefined, undefined)).toBe(false);
    expect(ownsClubProfile({ ownerId: 'owner', ownerKey: 'owner' }, 'owner', 'justin-sports')).toBe(false);
    expect(ownsClubProfile({ ownerId: 'owner', ownerKey: 'owner' }, 'owner', 'lin-yu')).toBe(false);
    expect(ownsClubProfile({ ownerId: 'owner', ownerKey: 'justin-sports' }, 'owner', 'owner')).toBe(false);
  });
  it('accepts only owner-scoped club branding paths', () => {
    const file = '00000000-0000-0000-0000-000000000000.jpg';
    expect(validClubImagePath(`owner/clubs/${file}`, 'owner')).toBe(true);
    expect(validClubImagePath(`other/clubs/${file}`, 'owner')).toBe(false);
    expect(validClubImagePath(`owner/posts/${file}`, 'owner')).toBe(false);
  });
});