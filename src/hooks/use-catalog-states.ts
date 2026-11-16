import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { listCatalogStates } from '@/lib/catalog-states.functions';
import type { CatalogVisibility } from '@/lib/managed-pages';

export function useCatalogStates() {
  const load = useServerFn(listCatalogStates);
  const q = useQuery({ queryKey: ['catalog-states'], queryFn: () => load(), staleTime: 60_000 });
  return useMemo(() => new Map<string, CatalogVisibility>((q.data ?? []).map(s => [s.itemKey, s.state])), [q.data]);
}
/** IDs of catalogue clubs, academies and events that JustIn Sports unpublished or removed. */
export function useHiddenCatalog() {
  const states = useCatalogStates();
  return useMemo(() => new Set(states.keys()), [states]);
}
