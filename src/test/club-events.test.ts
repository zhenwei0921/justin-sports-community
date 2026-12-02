import { describe, expect, it } from 'vitest';
import { canHostClubEvent, canSeeClubEvent } from '@/lib/club-chat';

describe('club event rules', () => {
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
