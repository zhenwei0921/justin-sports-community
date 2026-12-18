import { describe, expect, it } from 'vitest';
import { canManageEvent, canRegister, eventStatus, registrationSchema, seatsTaken, ticketCode } from '@/lib/event-registration';
import { noticeTarget } from '@/lib/notification-links';

const now = Date.parse('2026-12-09T08:00:00Z');
describe('Day 18 event registration', () => {
  it('counts companions and frees the place of an excused attendee', () => {
    expect(seatsTaken([{ guests: 2, status: 'going' }, { guests: 1, status: 'excused' }, { guests: 1, status: 'going' }])).toBe(3);
  });
  it('moves through open, few spots left, full, ongoing and ended', () => {
    const soon = '2026-12-12T10:00:00Z';
    expect(eventStatus(soon, 16, 2, now)).toBe('open');
    expect(eventStatus(soon, 16, 14, now)).toBe('few');
    expect(eventStatus(soon, 16, 16, now)).toBe('full');
    expect(eventStatus('2026-12-09T07:00:00Z', 16, 2, now)).toBe('ongoing');
    expect(eventStatus('2026-12-08T07:00:00Z', 16, 2, now)).toBe('ended');
    expect(['open', 'few', 'full', 'ongoing', 'ended'].filter(s => canRegister(s as 'open'))).toEqual(['open', 'few']);
  });
  it('issues ticket numbers as JIS-EVT-YYYYMMDD-XXXX', () => {
    expect(ticketCode('2026-12-08T10:00:00Z', now, [0, 1, 2, 3])).toBe('JIS-EVT-20261208-ABCD');
    expect(ticketCode('Sat · 6:30am', now, [0, 0, 0, 0])).toBe('JIS-EVT-20261209-AAAA');
  });
  it('keeps the roster with the identity that runs the event', () => {
    const base = { hostKey: 'justin-sports', hosted: true, clubManager: false, justinPage: false };
    expect(canManageEvent({ ...base, actor: 'justin-sports' })).toBe(true);
    expect(canManageEvent({ ...base, actor: 'lin-yu' })).toBe(false);
    expect(canManageEvent({ ...base, actor: 'zhen-wei-user-id' })).toBe(false);
    expect(canManageEvent({ ...base, actor: 'zhen-wei-user-id', clubManager: true })).toBe(true);
    expect(canManageEvent({ actor: 'justin-sports', hostKey: 'justin-badminton-club', hosted: false, clubManager: false, justinPage: true })).toBe(true);
    expect(canManageEvent({ actor: 'lin-yu', hostKey: 'justin-badminton-club', hosted: false, clubManager: false, justinPage: true })).toBe(false);
  });
  it('requires a name and phone number and caps a party at four', () => {
    const ok = { id: 'e1', identity: 'u1', name: 'Zhen Wei', phone: '+60 12-345 6789' };
    expect(registrationSchema.parse(ok).guests).toBe(1);
    expect(registrationSchema.safeParse({ ...ok, phone: 'abc' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...ok, name: ' ' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...ok, guests: 13 }).success).toBe(false);
  });
  it('opens the ticket from the attendee notice and the event from the host notice', () => {
    expect(noticeTarget('event_ticket', 'e1', 'justin-sports')).toEqual({ to: '/events/$id', id: 'e1', ticket: true });
    expect(noticeTarget('event_signup', 'hosted-1', 'u1')).toEqual({ to: '/events/$id', id: 'hosted-1' });
  });
});
