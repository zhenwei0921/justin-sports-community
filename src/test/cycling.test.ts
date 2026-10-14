import { describe, expect, it } from 'vitest';
import { clubs } from '@/lib/clubs';
import { members, seedPosts } from '@/lib/members';
import { sportSlides } from '@/components/ambassador';
import { albumGroups } from '@/components/lin-yu-album';
import { registrationSchema } from '@/lib/registration';

describe('Cycling community', () => {
  it('includes Cycling in the shared sports catalogue and Lin Yu clubs', () => {
    expect(clubs.find(c => c.id === 'cycling')?.path).toBe('/cycling');
    expect(members.find(m => m.id === 'lin-yu')?.clubs).toContain('cycling');
  });
  it('includes exactly two new Lin Yu cycling photos in the album', () => {
    expect(sportSlides.cycling).toHaveLength(2);
    expect(new Set(sportSlides.cycling.map(s => s.src)).size).toBe(2);
    expect(albumGroups.find(g => g.id === 'cycling')?.slides).toEqual(sportSlides.cycling);
  });
  it('gives Lin Yu a Cycling post containing both photos in order', () => {
    const post = seedPosts.find(p => p.memberId === 'lin-yu' && p.sport === 'cycling');
    expect(post?.photos).toEqual(sportSlides.cycling.map(s => s.src));
    expect(post?.photos).toHaveLength(2);
  });
  it('accepts Cycling in the existing sports selector validation', () => {
    expect(registrationSchema.safeParse({ name: 'Test Rider', email: 'rider@example.com', phone: '+60123456789', sport: 'cycling', consent: true }).success).toBe(true);
  });
});