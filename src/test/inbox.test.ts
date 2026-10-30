import { describe, expect, it } from 'vitest';
import { canReadChat, incomingUnreadIds, openChatSchema, readMessagesSchema, sendMessageSchema } from '@/lib/inbox';

describe('private member messaging', () => {
  it('marks only displayed incoming unread messages, not outgoing or already-read messages', () => {
    expect(incomingUnreadIds([
      {id:'incoming',sender_key:'lin-yu',read_at:null},
      {id:'outgoing',sender_key:'justin-sports',read_at:null},
      {id:'read',sender_key:'lin-yu',read_at:'2026-10-30T06:55:00Z'},
    ],'justin-sports')).toEqual(['incoming']);
  });
  it('requires explicit valid message IDs when updating receipts', () => {
    const base={identity:'justin-sports',threadId:'11111111-1111-4111-8111-111111111111'};
    expect(readMessagesSchema.safeParse({...base,messageIds:[]}).success).toBe(false);
    expect(readMessagesSchema.safeParse({...base,messageIds:['not-a-message']}).success).toBe(false);
    expect(readMessagesSchema.parse({...base,messageIds:['22222222-2222-4222-8222-222222222222']}).messageIds).toEqual(['22222222-2222-4222-8222-222222222222']);
  });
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