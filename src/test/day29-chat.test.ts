import { describe, expect, it } from 'vitest';
import { buildIntentText, intentSchema } from '@/lib/lin-yu-ai';
import { chatMediaList } from '@/components/chat-attachments';

describe('Lin Yu partnership intent', () => {
  const ok = { type: 'sponsor' as const, name: 'Aisha', phone: '+60 12-345 6789', message: 'We would like to sponsor the KL 10K.' };
  it('builds one structured enquiry for the management inbox', () => {
    const text = buildIntentText(ok);
    expect(text).toContain('赞助招商');
    expect(text).toContain('Aisha');
    expect(text).toContain('+60 12-345 6789');
    expect(text.length).toBeLessThanOrEqual(2000);
  });
  it('rejects missing contact details and bad phone numbers', () => {
    expect(intentSchema.safeParse({ ...ok, name: ' ' }).success).toBe(false);
    expect(intentSchema.safeParse({ ...ok, phone: 'call me' }).success).toBe(false);
    expect(intentSchema.safeParse({ ...ok, message: '' }).success).toBe(false);
  });
});

describe('chat media gallery', () => {
  it('keeps photos and videos in order and skips audio and files', () => {
    const list = chatMediaList([{ url: 'a', kind: 'image', name: 'a.jpg' }, { url: 'b', kind: 'audio', name: 'b.webm' }, { url: 'c', kind: 'video', name: 'c.mp4' }, { url: null, kind: 'image' }, { url: 'd', kind: 'file', name: 'd.pdf' }]);
    expect(list.map(m => m.url)).toEqual(['a', 'c']);
  });
});
