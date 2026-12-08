import { describe, expect, it } from 'vitest';
import { canHostClubEvent, canSeeClubEvent, isPublicClubEvent } from '@/lib/club-chat';

describe('club event rules', () => {
  it('keeps members-only events out of the public Arena and merchant feed', () => {
    expect(isPublicClubEvent(false)).toBe(true);
    expect(isPublicClubEvent(true)).toBe(false);
  });
  it('treats the public feed as a viewer with no membership, management or hosting rights', () => {
    for (const membersOnly of [true, false]) expect(isPublicClubEvent(membersOnly)).toBe(canSeeClubEvent(membersOnly, { member: false, manager: false, host: false }));
  });
  it('shows open events to everyone', () => {
    expect(canSeeClubEvent(false, { member: false, manager: false, host: false })).toBe(true);
  });
  it('shows members-only events only to joined members, managers and the host', () => {
    expect(canSeeClubEvent(true, { member: false, manager: false, host: false })).toBe(false);
    expect(canSeeClubEvent(true, { member: true, manager: false, host: false })).toBe(true);
    expect(canSeeClubEvent(true, { member: false, manager: true, host: false })).toBe(true);
  });
  it('lets ordinary members host only while the club switch is on', () => {
    expect(canHostClubEvent(false, true, false)).toBe(false);
    expect(canHostClubEvent(false, true, true)).toBe(true);
    expect(canHostClubEvent(true, false, false)).toBe(true);
    expect(canHostClubEvent(false, false, true)).toBe(false);
  });
});
