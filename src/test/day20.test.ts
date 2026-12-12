import { describe, expect, it } from 'vitest';
import { canRegister, canWaitlist, eventChatOpen, eventStatus, parseTicketInput, seatsTaken, waitlistPosition } from '@/lib/event-registration';
import { noticeTarget } from '@/lib/notification-links';

const HOUR = 3_600_000;
describe('Day 20 waitlist', () => {
  it('a full upcoming event takes a queue instead of sign-ups', () => {
    const now = Date.parse('2026-12-20T10:00');
    const full = eventStatus('2026-12-25T18:00', 20, 20, now);
    expect(full).toBe('full');
    expect(canRegister(full)).toBe(false);
    expect(canWaitlist(full)).toBe(true);
    expect(canWaitlist(eventStatus('2026-12-25T18:00', 20, 19, now))).toBe(false);
    expect(canWaitlist(eventStatus('2026-12-25T18:00', 20, 20, Date.parse('2026-12-27T10:00')))).toBe(false);
  });
  it('queued people hold no place and are numbered in sign-up order', () => {
    const rows = [{ key: 'a', status: 'going', guests: 1 }, { key: 'b', status: 'waitlist', guests: 1 }, { key: 'c', status: 'excused', guests: 1 }, { key: 'd', status: 'waitlist', guests: 1 }];
    expect(seatsTaken(rows)).toBe(1);
    expect(waitlistPosition(rows, 'b')).toBe(1);
    expect(waitlistPosition(rows, 'd')).toBe(2);
    expect(waitlistPosition(rows, 'a')).toBe(0);
  });
  it('a promotion notice opens the ticket', () => {
    expect(noticeTarget('event_promoted', 'hosted-1', 'host')).toEqual({ to: '/events/$id', id: 'hosted-1', ticket: true });
  });
});

describe('Day 20 door check-in', () => {
  it('reads a ticket from its QR link, its full number or its last four characters', () => {
    expect(parseTicketInput('https://justin-sports-community.lovable.app/events/hosted-1?checkin=JIS-EVT-20261225-AB7K')).toEqual({ code: 'JIS-EVT-20261225-AB7K' });
    expect(parseTicketInput(' jis-evt-20261225-ab7k ')).toEqual({ code: 'JIS-EVT-20261225-AB7K' });
    expect(parseTicketInput('ab7k')).toEqual({ tail: 'AB7K' });
  });
  it('rejects anything that is not a ticket', () => {
    expect(parseTicketInput('https://example.com/')).toBeNull();
    expect(parseTicketInput('AB7')).toBeNull();
    expect(parseTicketInput('')).toBeNull();
  });
});

describe('Day 20 event group chat', () => {
  it('stays open until the event is over, then turns read-only', () => {
    const start = Date.parse('2026-12-25T18:00');
    expect(eventChatOpen('2026-12-25T18:00', start - HOUR, '2026-12-25T20:00')).toBe(true);
    expect(eventChatOpen('2026-12-25T18:00', start + HOUR, '2026-12-25T20:00')).toBe(true);
    expect(eventChatOpen('2026-12-25T18:00', start + 3 * HOUR, '2026-12-25T20:00')).toBe(false);
    expect(eventChatOpen('2026-12-25T18:00', Date.parse('2026-12-25T23:30'))).toBe(true);
    expect(eventChatOpen('2026-12-25T18:00', Date.parse('2026-12-26T00:30'))).toBe(false);
  });
});
