import { describe, expect, it } from 'vitest';
import { canReadChat, openChatSchema, sendMessageSchema } from '@/lib/inbox';

describe('private member messaging', () => {
  it('only either participant can read a conversation', () => {
    expect(canReadChat('member-a', 'member-a', 'member-b')).toBe(true);
    expect(canReadChat('member-b', 'member-a', 'member-b')).toBe(true);
    expect(canReadChat('stranger', 'member-a', 'member-b')).toBe(false);
  });
  it('does not create conversations with oneself', () => {
    expect(openChatSchema.safeParse({ identity:'justin-sports', recipient:'justin-sports' }).success).toBe(false);
    expect(openChatSchema.safeParse({ identity:'justin-sports', recipient:'lin-yu' }).success).toBe(true);
  });
  it('rejects blank messages and keeps concrete message content', () => {
    const base = { identity:'lin-yu', threadId:'11111111-1111-4111-8111-111111111111' };
    expect(sendMessageSchema.safeParse({ ...base, text:'   ' }).success).toBe(false);
    expect(sendMessageSchema.parse({ ...base, text:'  Badminton on Friday?  ' }).text).toBe('Badminton on Friday?');
  });
});