import { describe, expect, it } from 'vitest';
import { appCreateActions, arenaTabs, defaultArenaTab, shouldOpenCommunity } from '@/lib/app-navigation';

describe('Day 8 app navigation', () => {
  it('offers the four existing creation workflows in one hub', () => {
    expect(appCreateActions).toEqual(['post', 'reel', 'event', 'club', 'product']);
  });
  it('opens Arena on Activities and exposes all eight content tabs', () => {
    expect(defaultArenaTab).toBe('activity');
    expect(arenaTabs).toEqual(['sport', 'club', 'academy', 'activity', 'tournament', 'class', 'programme', 'venue', 'store']);
  });
  it('skips only the desktop landing page when App mode is active', () => {
    expect(shouldOpenCommunity('/', true)).toBe(true);
    expect(shouldOpenCommunity('/arena', true)).toBe(false);
    expect(shouldOpenCommunity('/', false)).toBe(false);
  });
});
