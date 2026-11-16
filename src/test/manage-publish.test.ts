import { describe, expect, it } from 'vitest';
import { catalogStateSchema, isManagedCatalogItem } from '@/lib/managed-pages';
import { arenaEvents, merchants } from '@/lib/catalog';

describe('JustIn Sports publish controls', () => {
  it('allows catalogue clubs, academies and events', () => {
    expect(isManagedCatalogItem('club', merchants[0]!.id)).toBe(true);
    expect(isManagedCatalogItem('event', arenaEvents[0]!.id)).toBe(true);
  });
  it('rejects separate identities and unknown events', () => {
    expect(isManagedCatalogItem('club', 'lin-yu')).toBe(false);
    expect(isManagedCatalogItem('club', 'zhen-wei')).toBe(false);
    expect(isManagedCatalogItem('event', 'not-an-event')).toBe(false);
  });
  it('only accepts publish, unpublish and remove', () => {
    expect(catalogStateSchema.safeParse({ itemKey: 'x', kind: 'club', state: 'deleted' }).success).toBe(false);
    expect(catalogStateSchema.safeParse({ itemKey: 'x', kind: 'event', state: 'unpublished' }).success).toBe(true);
  });
});
