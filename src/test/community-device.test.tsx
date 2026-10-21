import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useDeviceState, type PostInteraction } from '@/lib/community';

afterEach(() => { cleanup(); localStorage.clear(); });
describe('Device-only social state', () => {
  it('shares followed authors between profile and Community and retains them after reopening', async () => {
    const profile = renderHook(() => useDeviceState<string[]>('justin-followed-members', []));
    const feed = renderHook(() => useDeviceState<string[]>('justin-followed-members', []));
    act(() => profile.result.current[1](['lin-yu']));
    await waitFor(() => expect(feed.result.current[0]).toEqual(['lin-yu']));
    profile.unmount(); feed.unmount();
    const reopened = renderHook(() => useDeviceState<string[]>('justin-followed-members', []));
    await waitFor(() => expect(reopened.result.current[0]).toEqual(['lin-yu']));
    act(() => reopened.result.current[1]([]));
    expect(JSON.parse(localStorage.getItem('justin-followed-members') ?? 'null')).toEqual([]);
  });
  it('retains likes, saves and comments on the device', async () => {
    const state: PostInteraction = { liked: true, saved: true, comments: [{ name: 'Runner', text: 'See you there!' }] };
    const card = renderHook(() => useDeviceState<PostInteraction>('justin-post-actions-test', {}));
    act(() => card.result.current[1](state));
    card.unmount();
    const reopened = renderHook(() => useDeviceState<PostInteraction>('justin-post-actions-test', {}));
    await waitFor(() => expect(reopened.result.current[0]).toEqual(state));
  });
});