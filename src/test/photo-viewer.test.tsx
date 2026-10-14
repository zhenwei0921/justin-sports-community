import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PhotoViewer } from '@/components/photo-viewer';

const photos = [{ src: '/one.jpg', caption: 'One' }, { src: '/two.jpg', caption: 'Two' }];
function Viewer() {
  const [index, setIndex] = useState<number | null>(0);
  return <PhotoViewer photos={photos} index={index} onChange={setIndex} />;
}
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe('Enlarged photo navigation', () => {
  it('does not automatically change the enlarged photo after multiple 3-second intervals', () => {
    vi.useFakeTimers();
    render(<Viewer />);
    act(() => { vi.advanceTimersByTime(9000); });
    expect(screen.getByRole('img').getAttribute('src')).toBe('/one.jpg');
    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByRole('img').getAttribute('src')).toBe('/two.jpg');
  });
  it('moves next on a left swipe and previous on a right swipe', () => {
    render(<Viewer />);
    fireEvent.touchStart(screen.getByRole('img'), { touches: [{ clientX: 280, clientY: 180 }], changedTouches: [{ clientX: 280, clientY: 180 }] });
    fireEvent.touchEnd(screen.getByRole('img'), { changedTouches: [{ clientX: 80, clientY: 185 }] });
    expect(screen.getByRole('img').getAttribute('src')).toBe('/two.jpg');
    fireEvent.touchStart(screen.getByRole('img'), { touches: [{ clientX: 80, clientY: 180 }], changedTouches: [{ clientX: 80, clientY: 180 }] });
    fireEvent.touchEnd(screen.getByRole('img'), { changedTouches: [{ clientX: 280, clientY: 185 }] });
    expect(screen.getByRole('img').getAttribute('src')).toBe('/one.jpg');
  });
});