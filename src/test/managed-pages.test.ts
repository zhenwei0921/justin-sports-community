import { describe, expect, it } from 'vitest';
import { isManagedPage, managedPages } from '@/lib/managed-pages';

describe('JustIn Sports managed pages', () => {
  it('includes existing member, club and academy pages', () => {
    for (const id of ['emma-wong', 'jason-lim', 'sophie-tan', 'smash-crew-pj', 'penang-shuttlers', 'jb-kickers-academy', 'pace-lab-academy']) expect(isManagedPage(id)).toBe(true);
  });
  it('excludes Zhen Wei, Lin Yu and JustIn Sports itself', () => {
    for (const id of ['zhen-wei', 'lin-yu', 'justin-sports']) expect(isManagedPage(id)).toBe(false);
  });
  it('never includes clubs created by independent users', () => {
    expect(isManagedPage('mc-1234-my-club')).toBe(false);
    expect(managedPages().every(p => !p.id.startsWith('mc-'))).toBe(true);
  });
});

describe('managed page Inbox routing', () => {
  it('JustIn Sports reads managed page conversations, others do not', async () => {
    const { inboxKeys, ownInboxKey } = await import('@/lib/managed-pages');
    expect(inboxKeys('justin-sports')).toContain('emma-wong');
    expect(inboxKeys('lin-yu')).toEqual(['lin-yu']);
    expect(ownInboxKey('justin-sports', 'emma-wong', 'user-1')).toBe('emma-wong');
    expect(ownInboxKey('lin-yu', 'emma-wong', 'user-1')).toBeNull();
    expect(ownInboxKey('justin-sports', 'lin-yu', 'user-1')).toBeNull();
  });
});

describe('managed page profile edits', () => {
  it('limits names to 80 and bios to 1000 characters', async () => {
    const { pageProfileSchema } = await import('@/lib/managed-pages');
    expect(pageProfileSchema.safeParse({ name: 'a'.repeat(80), headline: '', bio: 'b'.repeat(1000) }).success).toBe(true);
    expect(pageProfileSchema.safeParse({ name: 'a'.repeat(81), headline: '', bio: '' }).success).toBe(false);
    expect(pageProfileSchema.safeParse({ name: '', headline: '', bio: 'b'.repeat(1001) }).success).toBe(false);
  });
  it('keeps original text for empty fields', async () => {
    const { withPageOverride } = await import('@/lib/managed-pages');
    const page = { name: 'Emma Wong', bio: 'Old bio', badge: 'Black Belt' };
    expect(withPageOverride(page, { name: '', headline: 'Coach', bio: 'New bio' })).toEqual({ name: 'Emma Wong', bio: 'New bio', badge: 'Coach' });
  });
});

describe('JustIn-created clubs', () => {
  it('joins managed pages only when created as JustIn Sports', async () => {
    const { isJustinCreatedClub } = await import('@/lib/managed-pages');
    expect(isJustinCreatedClub({ ownerKey: 'justin-sports' })).toBe(true);
    expect(isJustinCreatedClub({ ownerKey: '6f1c-user-uuid' })).toBe(false);
    expect(isJustinCreatedClub({ ownerKey: 'lin-yu' })).toBe(false);
  });
});
