/** Browser-safe rules for the club Library: which photos belong to which event album. Photos are linked to an event only by an explicit choice, never by date. */
export type LibraryPhoto = { src: string; caption: string; author: string; avatar: string; date: string; announcement: boolean; eventId?: string | undefined; postId?: string | undefined; path?: string | undefined; canManage?: boolean | undefined; libraryVisible?: boolean | undefined };
export type LibraryEvent = { id: string; title: string; date: string };
export type EventAlbum = { event: LibraryEvent; cover: string; photos: LibraryPhoto[] };

/** One album per event that has photos; newest photo is the cover and albums with the newest photos come first. Photos linked to an event this club does not have are left out. */
export function eventAlbums(photos: LibraryPhoto[], events: LibraryEvent[]): EventAlbum[] {
  const byId = new Map(events.map(e => [e.id, e]));
  const groups = new Map<string, LibraryPhoto[]>();
  for (const p of [...photos].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))) {
    if (!p.eventId || !byId.has(p.eventId)) continue;
    groups.set(p.eventId, [...(groups.get(p.eventId) ?? []), p]);
  }
  return [...groups].flatMap(([id, list]) => { const event = byId.get(id); const first = list[0]; return event && first ? [{ event, cover: first.src, photos: list }] : []; });
}

/** Feed uploads are unrestricted; only direct Library uploads depend on this switch. */
export const canUploadLibraryPhoto = (libraryOnly: boolean, privileged: boolean, enabled: boolean) => !libraryOnly || privileged || enabled;
export const includeLibraryPhoto = (direct: boolean, privileged: boolean, enabled: boolean, hidden: boolean) => !hidden && (direct || privileged || enabled);
