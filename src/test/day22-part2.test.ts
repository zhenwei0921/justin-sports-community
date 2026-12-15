import { describe, expect, it } from 'vitest';
import { messageTick, readBy, tabBadge } from '@/lib/chat-status';
import { canCreateChannel, canPostChannel, canSeeChannel, channelRole } from '@/lib/club-chat';

describe('Direct message status', () => {
  it('goes from sent to delivered to read', () => {
    expect(messageTick({ read_at: null, delivered_at: null })).toBe('sent');
    expect(messageTick({ read_at: null, delivered_at: '2026-12-15T05:00:00Z' })).toBe('delivered');
    expect(messageTick({ read_at: '2026-12-15T05:01:00Z', delivered_at: null })).toBe('read');
  });
});

describe('Group read-by count', () => {
  const members = [
    { name: 'Me', you: true, lastReadAt: '2026-12-15T06:00:00+00:00' },
    { name: 'Ana', you: false, lastReadAt: '2026-12-15T05:30:00.123456+00:00' },
    { name: 'Ben', you: false, lastReadAt: '2026-12-15T04:00:00+00:00' },
  ];
  it('counts other members who opened the group after the message, never the sender', () => {
    expect(readBy('2026-12-15T05:00:00+00:00', members).map(m => m.name)).toEqual(['Ana']);
    expect(readBy('2026-12-15T07:00:00+00:00', members)).toEqual([]);
  });
});

describe('Inbox tab badge', () => {
  it('is hidden at zero and capped at 99+', () => {
    expect(tabBadge(0)).toBe('');
    expect(tabBadge(7)).toBe('7');
    expect(tabBadge(120)).toBe('99+');
  });
});

describe('Channel permissions', () => {
  it('makes club managers and the creator channel admins', () => {
    expect(channelRole('me', { manager: true, createdByKey: '' })).toBe('admin');
    expect(channelRole('me', { manager: false, createdByKey: 'me' })).toBe('admin');
    expect(channelRole('me', { manager: false, createdByKey: 'other', role: 'moderator' })).toBe('moderator');
    expect(channelRole('me', { manager: false, createdByKey: '', role: undefined })).toBe('');
  });
  it('shows private channels only to people with a channel role', () => {
    expect(canSeeChannel(false, '')).toBe(true);
    expect(canSeeChannel(true, '')).toBe(false);
    expect(canSeeChannel(true, 'member')).toBe(true);
  });
  it('keeps General open and makes sub-channels read-only when channels are archived', () => {
    expect(canPostChannel('', true, false, '')).toBe(true);
    expect(canPostChannel('c1', true, false, 'admin')).toBe(false);
    expect(canPostChannel('c1', false, true, '')).toBe(false);
    expect(canPostChannel('c1', false, true, 'member')).toBe(true);
  });
  it('lets ordinary members add channels only when the club allows it and channels are active', () => {
    expect(canCreateChannel(false, false, false)).toBe(false);
    expect(canCreateChannel(false, true, false)).toBe(true);
    expect(canCreateChannel(true, false, true)).toBe(false);
  });
});
