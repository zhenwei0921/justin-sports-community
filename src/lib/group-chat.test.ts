import { describe, expect, it } from 'vitest';
import { createGroupSchema, messagePreview, relativeTime, validGroupAttachmentPath } from '@/lib/group-chat';

const uid = '11111111-1111-4111-8111-111111111111';
const gid = '22222222-2222-4222-8222-222222222222';

describe('group chat rules', () => {
  it('needs a name and at least one other person', () => {
    expect(createGroupSchema.safeParse({ identity: uid, title: 'Sunday Run', members: [] }).success).toBe(false);
    expect(createGroupSchema.safeParse({ identity: uid, title: '  ', members: ['justin-sports'] }).success).toBe(false);
    expect(createGroupSchema.safeParse({ identity: uid, title: 'Sunday Run', members: ['justin-sports'] }).success).toBe(true);
  });
  it('allows at most 49 invited people (50 with the creator)', () => {
    const many = Array.from({ length: 50 }, (_, i) => `member-${i}`);
    expect(createGroupSchema.safeParse({ identity: uid, title: 'Big', members: many }).success).toBe(false);
    expect(createGroupSchema.safeParse({ identity: uid, title: 'Big', members: many.slice(0, 49) }).success).toBe(true);
  });
  it('only accepts attachments in the sender folder for that group', () => {
    expect(validGroupAttachmentPath(`${uid}/group-chats/${gid}/a.jpg`, uid, gid)).toBe(true);
    expect(validGroupAttachmentPath(`${uid}/direct-chats/${gid}/a.jpg`, uid, gid)).toBe(false);
    expect(validGroupAttachmentPath(`other/group-chats/${gid}/a.jpg`, uid, gid)).toBe(false);
  });
});

describe('chat previews', () => {
  it('labels attachments by type', () => {
    expect(messagePreview('📎 pic.jpg', 'image', 'pic.jpg')).toBe('📷 Photo');
    expect(messagePreview('📎 voice-message-1.webm', 'audio', 'voice-message-1.webm')).toBe('🎤 Voice message');
    expect(messagePreview('📎 plan.pdf', 'file', 'plan.pdf')).toBe('📎 plan.pdf');
    expect(messagePreview('Look at this', 'video', 'clip.mp4')).toBe('🎬 Look at this');
    expect(messagePreview('Hello', null, null)).toBe('Hello');
  });
  it('shows short relative times', () => {
    const now = new Date(2026, 10, 21, 12, 0);
    expect(relativeTime(new Date(2026, 10, 21, 11, 55).toISOString(), now)).toBe('5m');
    expect(relativeTime(new Date(2026, 10, 20, 9, 0).toISOString(), now)).toBe('Yesterday');
  });
});

describe('group settings rights', () => {
  it('lets every member edit details and add people', async () => {
    const { groupRights } = await import('@/lib/group-chat');
    expect(groupRights('member')).toMatchObject({ editDetails: true, addMembers: true, removeMembers: false, transferOwnership: false });
  });
  it('only lets the owner remove members and transfer ownership', async () => {
    const { groupRights } = await import('@/lib/group-chat');
    expect(groupRights('owner')).toMatchObject({ removeMembers: true, transferOwnership: true });
  });
});
