import { describe, expect, it } from 'vitest';
import { canUploadLibraryPhoto, includeLibraryPhoto, eventAlbums, type LibraryPhoto } from '@/lib/club-library';
import { forumPostSchema } from '@/lib/club-chat';

const photo = (src: string, date: string, eventId?: string): LibraryPhoto => ({ src, caption: '', author: '', avatar: '', date, announcement: false, eventId });
const events = [{ id: 'hosted-a', title: 'Friday Smash', date: '2026-12-04T19:00' }, { id: 'hosted-b', title: 'Sunday Open', date: '2026-12-06T09:00' }];

describe('club library event albums', () => {
  it('groups linked photos into one album per event with the newest photo as cover', () => {
    const albums = eventAlbums([photo('1', '2026-12-04T20:00:00Z', 'hosted-a'), photo('2', '2026-12-05T08:00:00Z', 'hosted-a'), photo('3', '2026-12-06T10:00:00Z', 'hosted-b')], events);
    expect(albums.map(a => [a.event.title, a.photos.length, a.cover])).toEqual([['Sunday Open', 1, '3'], ['Friday Smash', 2, '2']]);
  });
  it('leaves out photos without an event or linked to an event the club does not have', () => {
    expect(eventAlbums([photo('1', '2026-12-04T20:00:00Z'), photo('2', '2026-12-04T20:00:00Z', 'hosted-zzz')], events)).toEqual([]);
  });
});

describe('library uploads', () => {
  const base = { clubId: 'club-test-club', identity: 'zhen-wei', title: 'Library photos', body: 'Library photos' };
  it('are ordinary Feed posts unless marked library-only', () => {
    expect(forumPostSchema.parse(base).libraryOnly).toBe(false);
    expect(forumPostSchema.parse({ ...base, libraryOnly: true, eventId: 'hosted-0f8fad5b-d9cb-469f-a165-70867728950e' }).libraryOnly).toBe(true);
  });
  it('reject a malformed event link', () => { expect(forumPostSchema.safeParse({ ...base, eventId: 'bad id,club_id.eq.x' }).success).toBe(false); });
});

describe('Library upload switch',()=>{
  it('never blocks ordinary Feed photos when disabled',()=>{expect(canUploadLibraryPhoto(false,false,false)).toBe(true);});
  it('blocks ordinary direct Library uploads when disabled',()=>{expect(canUploadLibraryPhoto(true,false,false)).toBe(false);});
  it('allows managers to upload directly when disabled',()=>{expect(canUploadLibraryPhoto(true,true,false)).toBe(true);});
  it('keeps ordinary Feed photos out of Library while disabled',()=>{expect(includeLibraryPhoto(false,false,false,false)).toBe(false);expect(includeLibraryPhoto(false,false,true,false)).toBe(true);});
  it('removes hidden photos without changing Feed',()=>{expect(includeLibraryPhoto(true,true,true,true)).toBe(false);});
});
