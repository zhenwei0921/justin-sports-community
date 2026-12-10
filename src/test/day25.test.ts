import { describe, it, expect } from 'vitest';
import { postShareText, sharedPostId, reorder } from '@/lib/post-share';
import { bgmTracks, renderTrack, encodeWav, bgmMoods } from '@/lib/bgm';

describe('Day 25: post card sharing', () => {
  it('round-trips a post id and rejects other text', () => {
    expect(sharedPostId(postShareText('abc-123'))).toBe('abc-123');
    expect(sharedPostId('hello')).toBeNull();
    expect(sharedPostId('JustIn Post · not json')).toBeNull();
    expect(sharedPostId('JustIn Post · {"postId":42}')).toBeNull();
    expect(sharedPostId('JustIn Post · {"postId":""}')).toBeNull();
  });
});
describe('Day 25: drag reorder', () => {
  it('moves items forward and backward', () => {
    expect(reorder(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(reorder(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  });
  it('ignores no-op and out-of-range moves without mutating', () => {
    const list = ['a', 'b'];
    expect(reorder(list, 0, 0)).toEqual(['a', 'b']); expect(reorder(list, 0, 5)).toEqual(['a', 'b']); expect(reorder(list, -1, 1)).toEqual(['a', 'b']);
    expect(list).toEqual(['a', 'b']);
  });
});
describe('Day 25: sports music library', () => {
  it('has 16 unique tracks across the four moods, running tracks at 140–170 BPM', () => {
    expect(bgmTracks.length).toBeGreaterThanOrEqual(15); expect(bgmTracks.length).toBeLessThanOrEqual(20);
    expect(new Set(bgmTracks.map(t => t.id)).size).toBe(bgmTracks.length);
    for (const mood of Object.keys(bgmMoods)) expect(bgmTracks.some(t => t.mood === mood), mood).toBe(true);
    for (const t of bgmTracks.filter(t => t.mood === 'run')) { expect(t.bpm).toBeGreaterThanOrEqual(140); expect(t.bpm).toBeLessThanOrEqual(170); }
  });
  it('renders audible, bounded audio and a valid WAV header', async () => {
    for (const t of bgmTracks) {
      const samples = renderTrack(t, 2); expect(samples.length).toBe(44100);
      let peak = 0; for (const v of samples) { expect(Number.isFinite(v)).toBe(true); peak = Math.max(peak, Math.abs(v)); }
      expect(peak, t.id).toBeGreaterThan(0.3); expect(peak).toBeLessThanOrEqual(0.86);
    }
    const blob = encodeWav(renderTrack(bgmTracks[0]!, 1)); expect(blob.type).toBe('audio/wav'); expect(blob.size).toBe(44 + 22050 * 2);
    const buf = await new Promise<ArrayBuffer>(res => { const r = new FileReader(); r.onload = () => res(r.result as ArrayBuffer); r.readAsArrayBuffer(blob); }); const head = new TextDecoder().decode(new Uint8Array(buf).slice(0, 12)); expect(head.startsWith('RIFF')).toBe(true); expect(head.endsWith('WAVE')).toBe(true);
  }, 30000);
});
