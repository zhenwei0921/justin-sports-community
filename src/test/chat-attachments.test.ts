import { describe, expect, it } from 'vitest';
import { clubMessageSchema, validClubAttachmentPath } from '@/lib/club-chat';
import { chatAttachmentKind, sendMessageSchema, validChatAttachmentPath } from '@/lib/inbox';

const user = '11111111-1111-4111-8111-111111111111';
const thread = '22222222-2222-4222-8222-222222222222';
const base = { identity: 'justin-sports', threadId: thread };

describe('direct chat attachments', () => {
  it('maps photo, video, audio and other files', () => {
    expect([chatAttachmentKind('image/png'), chatAttachmentKind('video/mp4'), chatAttachmentKind('audio/mpeg'), chatAttachmentKind('application/pdf')]).toEqual(['image','video','audio','file']);
  });
  it('allows only the sender folder for this conversation', () => {
    expect(validChatAttachmentPath(`${user}/direct-chats/${thread}/a1.jpg`, user, thread)).toBe(true);
    expect(validChatAttachmentPath(`${user}/direct-chats/other-thread/a1.jpg`, user, thread)).toBe(false);
    expect(validChatAttachmentPath(`someone-else/direct-chats/${thread}/a1.jpg`, user, thread)).toBe(false);
    expect(validChatAttachmentPath(`${user}/direct-chats/${thread}/../x.jpg`, user, thread)).toBe(false);
  });
  it('needs text or an attachment', () => {
    expect(sendMessageSchema.safeParse({ ...base, text: '  ' }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ ...base, text: '', attachment: { path: 'p', kind: 'audio', name: 'voice.m4a' } }).success).toBe(true);
    expect(sendMessageSchema.safeParse({ ...base, text: 'hi' }).success).toBe(true);
  });
  it('keeps group chat files inside the sender folder for that club', () => {
    expect(validClubAttachmentPath(`${user}/club-chats/smash-crew-pj/a1.webm`, user, 'smash-crew-pj')).toBe(true);
    expect(validClubAttachmentPath(`${user}/club-chats/penang-shuttlers/a1.webm`, user, 'smash-crew-pj')).toBe(false);
    expect(validClubAttachmentPath(`${user}/direct-chats/smash-crew-pj/a1.webm`, user, 'smash-crew-pj')).toBe(false);
  });
  it('lets group chat messages be text or attachment only', () => {
    const club = { clubId: 'smash-crew-pj', identity: user };
    expect(clubMessageSchema.safeParse({ ...club, content: ' ' }).success).toBe(false);
    expect(clubMessageSchema.safeParse({ ...club, content: '', attachment: { path: 'p', kind: 'image', name: 'court.jpg' } }).success).toBe(true);
  });
});
