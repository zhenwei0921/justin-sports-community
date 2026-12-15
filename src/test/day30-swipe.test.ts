import { describe, expect, it } from 'vitest';
import { neighbourTab, swipeDirection } from '@/lib/swipe-tabs';

describe('swipe between main tabs', () => {
  const tabs = ['Explore', 'Following', 'Clubs', 'Nearby', 'Store'] as const;
  it('moves to the next tab when the finger moves left and back when it moves right', () => {
    expect(swipeDirection({ x: 300, y: 100 }, { x: 180, y: 110 })).toBe(-1);
    expect(swipeDirection({ x: 100, y: 100 }, { x: 230, y: 95 })).toBe(1);
    expect(neighbourTab(tabs, 'Clubs', -1)).toBe('Nearby');
    expect(neighbourTab(tabs, 'Clubs', 1)).toBe('Following');
  });
  it('ignores short or mostly vertical gestures (normal scrolling)', () => {
    expect(swipeDirection({ x: 100, y: 100 }, { x: 140, y: 100 })).toBe(0);
    expect(swipeDirection({ x: 100, y: 100 }, { x: 190, y: 260 })).toBe(0);
  });
  it('stops at both ends instead of wrapping', () => {
    expect(neighbourTab(tabs, 'Store', -1)).toBeUndefined();
    expect(neighbourTab(tabs, 'Explore', 1)).toBeUndefined();
  });
});
