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
